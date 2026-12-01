'use strict';

const fs = require('node:fs');
const path = require('node:path');

const BLOCKED_COMMANDS = new Set([
  'cmd', 'cmd.exe', 'command.com', 'powershell', 'powershell.exe', 'pwsh', 'pwsh.exe',
  'wscript', 'wscript.exe', 'cscript', 'cscript.exe', 'rundll32', 'rundll32.exe',
  'reg', 'reg.exe', 'regedit', 'regedit.exe', 'diskpart', 'diskpart.exe', 'format', 'format.com',
  'shutdown', 'shutdown.exe', 'restart-computer', 'stop-computer', 'remove-item', 'del', 'erase',
  'rmdir', 'rd', 'bcdedit', 'bcdedit.exe', 'taskkill', 'taskkill.exe', 'wmic', 'wmic.exe',
]);

/**
 * Commands that may run through cmd.exe. Deliberately limited to read-only /
 * informational tools: nothing here can modify the registry, disks, services,
 * boot config, or other processes. Interpreters and destructive tools stay in
 * BLOCKED_COMMANDS and are rejected even when nested inside `cmd /c`.
 */
const SAFE_SHELL_COMMANDS = new Set([
  'ipconfig', 'systeminfo', 'whoami', 'hostname', 'ver', 'echo', 'ping',
  'tracert', 'nslookup', 'getmac', 'netstat', 'tasklist', 'driverquery', 'where',
]);

/** Windows shell builtins that have no .exe and therefore cannot be spawned. */
const SHELL_BUILTINS = new Set([
  'start', 'dir', 'copy', 'xcopy', 'move', 'ren', 'rename', 'md', 'mkdir',
  'type', 'set', 'cd', 'chdir', 'cls', 'title', 'assoc', 'ftype', 'call', 'exit',
]);

function tokenizeCommandLine(value) {
  if (typeof value !== 'string' || !value.trim()) throw new Error('Empty command');
  if (value.length > 4096) throw new Error('Command line is too long');
  if (/[\u0000-\u001f\u007f;&|<>`$%]/.test(value)) {
    throw new Error('Command contains restricted control or shell characters');
  }

  const parts = [];
  let current = '';
  let quote = null;
  let tokenStarted = false;
  const text = value.trim();
  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];
    const next = text[index + 1];
    if (character === '\\' && quote === '"' && (next === '"' || next === '\\')) {
      current += next;
      index += 1;
      tokenStarted = true;
      continue;
    }
    if ((character === '"' || character === "'") && (!quote || quote === character)) {
      quote = quote ? null : character;
      tokenStarted = true;
      continue;
    }
    if (/\s/.test(character) && !quote) {
      if (tokenStarted) {
        parts.push(current);
        current = '';
        tokenStarted = false;
      }
      continue;
    }
    current += character;
    tokenStarted = true;
  }
  if (quote) throw new Error('Command contains an unmatched quote');
  if (tokenStarted) parts.push(current);
  if (parts.length === 0) throw new Error('Empty command');
  return parts;
}

function assertCommandNotBlocked(name, platform = process.platform) {
  const pathApi = platform === 'win32' ? path.win32 : path;
  const executable = String(name).toLowerCase();
  if (BLOCKED_COMMANDS.has(executable) || BLOCKED_COMMANDS.has(pathApi.basename(executable).toLowerCase())) {
    throw new Error(`Command "${name}" is blocked for safety`);
  }
}

function parseCommandLine(value, platform = process.platform) {
  const parts = tokenizeCommandLine(value);
  assertCommandNotBlocked(parts[0], platform);
  return parts;
}

/**
 * Translate `start <target>` into a direct executable launch.
 *
 * `start` is a cmd.exe builtin with no .exe on disk, so spawning it directly
 * fails with ENOENT. Rather than opening a shell, resolve the target with the
 * same validated resolver the App action uses and launch it without a shell.
 */
function resolveStartInvocation(args, platform, options) {
  let target = args[0];
  // `start "" calc` passes an empty window title first; drop it.
  if (target === '' && args.length > 1) target = args[1];
  if (!target || !String(target).trim()) {
    throw new Error('Usage: start <application>. Example: start calc');
  }
  if (/^https?:\/\//i.test(target)) {
    throw new Error('Use a Website Smart Action to open URLs, not "start".');
  }
  const executable = resolveApplicationPath(target, { platform, ...options });
  assertCommandNotBlocked(executable, platform);
  return { kind: 'launch', command: executable, args: [] };
}

/**
 * Decide how a Cmd Smart Action should run, without ever handing an arbitrary
 * string to a shell. Returns a launch, a direct exec, or a tightly scoped
 * `cmd.exe /d /c` invocation limited to SAFE_SHELL_COMMANDS.
 */
function resolveCommandInvocation(value, platform = process.platform, options = {}) {
  const parts = tokenizeCommandLine(value);
  const pathApi = platform === 'win32' ? path.win32 : path;
  const head = pathApi.basename(String(parts[0])).toLowerCase().replace(/\.exe$/, '');

  if (head === 'start') {
    return resolveStartInvocation(parts.slice(1), platform, options);
  }

  if (head === 'cmd') {
    const switchArg = String(parts[1] || '').toLowerCase();
    if (switchArg !== '/c' && switchArg !== '/k') {
      throw new Error('Only "cmd /c <command>" is supported. Example: cmd /c ipconfig');
    }
    if (switchArg === '/k') {
      throw new Error('Use "cmd /c" instead of "cmd /k" so the command can finish and report output.');
    }
    const inner = parts.slice(2);
    if (inner.length === 0) throw new Error('Usage: cmd /c <command>. Example: cmd /c ipconfig');
    const innerHead = pathApi.basename(String(inner[0])).toLowerCase().replace(/\.exe$/, '');

    if (innerHead === 'start') {
      return resolveStartInvocation(inner.slice(1), platform, options);
    }
    assertCommandNotBlocked(inner[0], platform);
    if (!SAFE_SHELL_COMMANDS.has(innerHead)) {
      throw new Error(
        `Command "${inner[0]}" is not permitted through cmd. ` +
        `Allowed: ${[...SAFE_SHELL_COMMANDS].join(', ')}, start <app>. ` +
        'To run other programs, use an App Smart Action with the full .exe path.'
      );
    }
    // /d disables AutoRun registry scripts, so nothing extra executes on startup.
    return { kind: 'exec', command: 'cmd.exe', args: ['/d', '/c', ...inner] };
  }

  assertCommandNotBlocked(parts[0], platform);
  if (SHELL_BUILTINS.has(head)) {
    throw new Error(
      `"${parts[0]}" is a cmd.exe builtin, not a program. ` +
      `Use "cmd /c ${parts[0]}" if it is supported, or an App Smart Action to launch a program.`
    );
  }
  return { kind: 'exec', command: parts[0], args: parts.slice(1) };
}

function safePathExists(filePath, fsModule = fs) {
  try {
    return fsModule.statSync(filePath).isFile();
  } catch {
    return false;
  }
}

function resolveApplicationPath(value, {
  platform = process.platform,
  env = process.env,
  fsModule = fs,
} = {}) {
  const raw = String(value || '').trim();
  if (!raw) throw new Error('Application target is empty');
  if (raw.length > 2048) throw new Error('Application path is too long');
  if (/[\u0000-\u001f\u007f]/.test(raw)) throw new Error('Application path contains control characters');

  const pathApi = platform === 'win32' ? path.win32 : path;
  const programFiles = env.PROGRAMFILES || 'C:\\Program Files';
  const programFilesX86 = env['PROGRAMFILES(X86)'] || 'C:\\Program Files (x86)';
  const localAppData = env.LOCALAPPDATA || '';
  const candidates = {
    calculator: ['calc.exe'],
    calc: ['calc.exe'],
    notepad: ['notepad.exe'],
    explorer: ['explorer.exe'],
    'file explorer': ['explorer.exe'],
    'task manager': ['taskmgr.exe'],
    taskmgr: ['taskmgr.exe'],
    chrome: [
      pathApi.join(programFiles, 'Google', 'Chrome', 'Application', 'chrome.exe'),
      pathApi.join(programFilesX86, 'Google', 'Chrome', 'Application', 'chrome.exe'),
      pathApi.join(localAppData, 'Google', 'Chrome', 'Application', 'chrome.exe'),
    ],
    'google chrome': [
      pathApi.join(programFiles, 'Google', 'Chrome', 'Application', 'chrome.exe'),
      pathApi.join(programFilesX86, 'Google', 'Chrome', 'Application', 'chrome.exe'),
      pathApi.join(localAppData, 'Google', 'Chrome', 'Application', 'chrome.exe'),
    ],
    edge: [
      pathApi.join(programFiles, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
      pathApi.join(programFilesX86, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
    ],
    firefox: [
      pathApi.join(programFiles, 'Mozilla Firefox', 'firefox.exe'),
      pathApi.join(programFilesX86, 'Mozilla Firefox', 'firefox.exe'),
    ],
    'visual studio code': [
      pathApi.join(localAppData, 'Programs', 'Microsoft VS Code', 'Code.exe'),
      pathApi.join(programFiles, 'Microsoft VS Code', 'Code.exe'),
    ],
    'vs code': [
      pathApi.join(localAppData, 'Programs', 'Microsoft VS Code', 'Code.exe'),
      pathApi.join(programFiles, 'Microsoft VS Code', 'Code.exe'),
    ],
    code: [
      pathApi.join(localAppData, 'Programs', 'Microsoft VS Code', 'Code.exe'),
      pathApi.join(programFiles, 'Microsoft VS Code', 'Code.exe'),
    ],
    spotify: [
      pathApi.join(env.APPDATA || '', 'Spotify', 'Spotify.exe'),
      pathApi.join(localAppData, 'Microsoft', 'WindowsApps', 'Spotify.exe'),
    ],
  };

  if (pathApi.isAbsolute(raw)) {
    if (pathApi.extname(raw).toLowerCase() !== '.exe') {
      throw new Error('Application path must point to an .exe file');
    }
    if (!safePathExists(raw, fsModule)) throw new Error(`Application was not found: ${raw}`);
    return raw;
  }

  const alias = raw.toLowerCase().replace(/\.exe$/i, '').trim();
  const systemAliases = {
    calc: 'calc.exe', calculator: 'calc.exe', notepad: 'notepad.exe',
    explorer: 'explorer.exe', 'file explorer': 'explorer.exe',
    taskmgr: 'taskmgr.exe', 'task manager': 'taskmgr.exe',
  };
  if (platform === 'win32' && systemAliases[alias]) return systemAliases[alias];
  const paths = candidates[alias];
  if (!paths) {
    throw new Error(`Application "${raw}" is not a supported alias. Enter the full path to its .exe file.`);
  }
  const found = paths.find((candidate) => candidate && safePathExists(candidate, fsModule));
  if (!found) throw new Error(`Could not find an installed application for "${raw}"`);
  return found;
}

function resolveApplicationShortcutPath(value, {
  platform = process.platform,
  fsModule = fs,
} = {}) {
  if (platform !== 'win32') {
    throw new Error('Installed application shortcuts are only supported on Windows');
  }

  const raw = String(value || '').trim();
  const pathApi = path.win32;
  if (!raw) throw new Error('Application shortcut path is empty');
  if (raw.length > 2048) throw new Error('Application shortcut path is too long');
  if (/[\u0000-\u001f\u007f]/.test(raw)) {
    throw new Error('Application shortcut path contains control characters');
  }
  if (/^shell:AppsFolder\\[A-Za-z0-9._!{}\-\\() ]+$/i.test(raw) && !raw.includes('..')) {
    return raw;
  }
  const ext = pathApi.extname(raw).toLowerCase();
  if (!pathApi.isAbsolute(raw) || (ext !== '.lnk' && ext !== '.url')) {
    throw new Error('Application shortcut path must point to an absolute .lnk/.url file or shell:AppsFolder app ID');
  }
  if (!safePathExists(raw, fsModule)) throw new Error(`Application shortcut was not found: ${raw}`);
  return pathApi.normalize(raw);
}

function validateUrl(value) {
  if (typeof value !== 'string' || !value.trim() || value.length > 4096) {
    throw new Error('URL is empty or too long');
  }
  const trimmed = value.trim();

  // Reject local/UNC paths explicitly. Prefixing them with https:// used to turn
  // "C:\Users\me" into "https://c/Users/me" and "\\server\share" into
  // "https://server/share", silently opening a browser at a bogus host instead
  // of telling the user they picked the wrong action type.
  if (/^[a-z]:[\\/]/i.test(trimmed) || trimmed.startsWith('\\\\')) {
    throw new Error('This is a local file path, not a website. Use an App action to open files or programs.');
  }

  const hasExplicitScheme = /^https?:\/\//i.test(trimmed);
  if (!hasExplicitScheme) {
    // An explicit non-web scheme must be rejected, not rewritten. "host:8080"
    // is a port, not a scheme, so it still gets the https:// default.
    const schemeMatch = trimmed.match(/^([a-z][a-z0-9+.-]*):(.*)$/i);
    if (schemeMatch && !/^\d+(?:[/?#]|$)/.test(schemeMatch[2])) {
      throw new Error(
        `Only HTTP and HTTPS URLs are supported (got "${schemeMatch[1].toLowerCase()}://"). `
        + 'Use an App action for local files or programs.'
      );
    }
  }

  let url;
  try {
    url = new URL(hasExplicitScheme ? trimmed : `https://${trimmed}`);
  } catch {
    throw new Error('Invalid website URL');
  }
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) {
    throw new Error('Only HTTP and HTTPS URLs without credentials are allowed');
  }
  if (!url.hostname || /[\u0000-\u0020\u007f]/.test(url.hostname)) {
    throw new Error('Website URL has an invalid host');
  }
  return url.href;
}


module.exports = {
  BLOCKED_COMMANDS,
  SAFE_SHELL_COMMANDS,
  SHELL_BUILTINS,
  tokenizeCommandLine,
  assertCommandNotBlocked,
  parseCommandLine,
  resolveStartInvocation,
  resolveCommandInvocation,
  safePathExists,
  resolveApplicationPath,
  resolveApplicationShortcutPath,
  validateUrl,
};
