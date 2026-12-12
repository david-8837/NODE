'use strict';

const { execFile } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const MAX_SCAN_DEPTH = 8;
const MAX_SHORTCUTS_TO_INSPECT = 10000;

function getWindowsApplicationRoots(env, pathApi = path.win32) {
  const roots = [
    env.APPDATA && pathApi.join(env.APPDATA, 'Microsoft', 'Windows', 'Start Menu', 'Programs'),
    (env.PROGRAMDATA || env.ProgramData) && pathApi.join(
      env.PROGRAMDATA || env.ProgramData,
      'Microsoft',
      'Windows',
      'Start Menu',
      'Programs',
    ),
    env.USERPROFILE && pathApi.join(env.USERPROFILE, 'Desktop'),
    env.OneDrive && pathApi.join(env.OneDrive, 'Desktop'),
    env.OneDriveConsumer && pathApi.join(env.OneDriveConsumer, 'Desktop'),
    env.OneDriveCommercial && pathApi.join(env.OneDriveCommercial, 'Desktop'),
    env.USERPROFILE && pathApi.join(env.USERPROFILE, 'OneDrive', 'Desktop'),
    env.PUBLIC && pathApi.join(env.PUBLIC, 'Desktop'),
  ];
  return [...new Set(roots.filter((root) => typeof root === 'string' && root.trim()))];
}

function isFile(filePath, fsModule) {
  try {
    return fsModule.statSync(filePath).isFile();
  } catch (error) {
    // Protected install directories (notably WindowsApps) may deny stat access
    // even though Windows can still launch their registered shortcut.
    return error?.code === 'EACCES' || error?.code === 'EPERM';
  }
}

function normalizeName(shortcutPath, pathApi) {
  return pathApi.basename(shortcutPath)
    .replace(/\.(lnk|url)$/i, '')
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 120);
}

const SAFE_START_APP_ID_RE = /^[A-Za-z0-9._!{}\-\\() ]+$/;
const SAFE_URL_SHORTCUT_SCHEME_RE = /^URL=(https?:\/\/|steam:\/\/|com\.epicgames\.launcher:\/\/|xbox:\/\/|ms-windows-store:\/\/)/im;

/**
 * Find launchable Windows applications from the user's and machine's Start Menu
 * and Desktop shortcuts. App package IDs are accepted for Store apps whose
 * protected executable cannot be inspected, while ordinary links still need an
 * existing executable target. Launching always goes through the original .lnk.
 */
function listInstalledApplications({
  platform = process.platform,
  env = process.env,
  fsModule = fs,
  readShortcutLink,
  roots,
  excludedExecutables = [],
  pathApi = platform === 'win32' ? path.win32 : path,
} = {}) {
  if (platform !== 'win32') {
    return {
      ok: false,
      apps: [],
      error: 'Installed app search is available in the Windows desktop app.',
    };
  }
  if (typeof readShortcutLink !== 'function') {
    return { ok: false, apps: [], error: 'Windows shortcut discovery is unavailable.' };
  }

  const searchRoots = Array.isArray(roots) ? roots : getWindowsApplicationRoots(env, pathApi);
  const excludedTargets = new Set(excludedExecutables
    .filter((target) => typeof target === 'string' && target.trim())
    .map((target) => pathApi.normalize(target).toLowerCase()));
  const applications = [];
  const seenLaunchers = new Set();
  let inspectedShortcuts = 0;

  const walk = (directory, depth) => {
    if (depth > MAX_SCAN_DEPTH || inspectedShortcuts >= MAX_SHORTCUTS_TO_INSPECT) return;

    let entries;
    try {
      entries = fsModule.readdirSync(directory, { withFileTypes: true });
    } catch {
      return;
    }

    for (const entry of entries) {
      if (inspectedShortcuts >= MAX_SHORTCUTS_TO_INSPECT) return;
      if (!entry || typeof entry.name !== 'string' || !entry.name || entry.name === '.' || entry.name === '..') continue;

      const entryPath = pathApi.join(directory, entry.name);
      if (typeof entry.isDirectory === 'function' && entry.isDirectory()) {
        if (depth < MAX_SCAN_DEPTH) walk(entryPath, depth + 1);
        continue;
      }
      if (typeof entry.isFile !== 'function' || !entry.isFile()) continue;
      const ext = pathApi.extname(entry.name).toLowerCase();
      if (ext !== '.lnk' && ext !== '.url') continue;

      inspectedShortcuts += 1;
      try {
        if (ext === '.url') {
          let content = '';
          try {
            content = typeof fsModule.readFileSync === 'function'
              ? fsModule.readFileSync(entryPath, 'utf8')
              : '';
          } catch {
            continue;
          }
          if (!SAFE_URL_SHORTCUT_SCHEME_RE.test(content)) continue;
          const name = normalizeName(entryPath, pathApi);
          if (!name) continue;
          const urlKey = `url:${name.toLowerCase()}`;
          if (seenLaunchers.has(urlKey)) continue;
          seenLaunchers.add(urlKey);
          applications.push({
            name,
            shortcutPath: pathApi.resolve(entryPath),
          });
          continue;
        }

        const details = readShortcutLink(entryPath);
        if (!details || typeof details !== 'object') continue;

        const target = typeof details.target === 'string' && details.target.trim()
          ? pathApi.normalize(details.target.trim())
          : '';
        const appUserModelId = typeof details.appUserModelId === 'string'
          ? details.appUserModelId.trim()
          : '';
        const hasExecutableTarget = Boolean(
          target && pathApi.isAbsolute(target) && pathApi.extname(target).toLowerCase() === '.exe'
        );
        if (!appUserModelId && !hasExecutableTarget) continue;
        if (hasExecutableTarget && excludedTargets.has(target.toLowerCase())) continue;
        if (hasExecutableTarget && !appUserModelId && !isFile(target, fsModule)) continue;

        const name = normalizeName(entryPath, pathApi);
        if (!name) continue;
        const argumentsKey = typeof details.args === 'string' ? details.args.trim().toLowerCase() : '';
        const launcherKey = appUserModelId
          ? `app:${appUserModelId.toLowerCase()}`
          : `${target.toLowerCase()}\u0000${argumentsKey}`;
        if (seenLaunchers.has(launcherKey)) continue;
        seenLaunchers.add(launcherKey);

        applications.push({
          name,
          shortcutPath: pathApi.resolve(entryPath),
        });
      } catch {
        // Individual Start Menu shortcuts may be damaged or inaccessible. Keep
        // scanning so one bad entry cannot hide the rest of the installed apps.
      }
    }
  };

  for (const root of searchRoots) {
    if (typeof root === 'string' && root.trim()) walk(root, 0);
    if (inspectedShortcuts >= MAX_SHORTCUTS_TO_INSPECT) break;
  }

  applications.sort((left, right) =>
    left.name.localeCompare(right.name, undefined, { sensitivity: 'base' })
  );
  return { ok: true, apps: applications };
}

function parseStartAppsJson(rawStdout) {
  if (typeof rawStdout !== 'string' || !rawStdout.trim()) return [];
  const parsed = JSON.parse(rawStdout.trim());
  const items = Array.isArray(parsed) ? parsed : [parsed];
  const results = [];
  for (const item of items) {
    if (!item || typeof item !== 'object') continue;
    const name = typeof item.Name === 'string'
      ? item.Name.replace(/[\u0000-\u001f\u007f]/g, '').replace(/\s+/g, ' ').trim().slice(0, 120)
      : '';
    const appId = typeof item.AppID === 'string' ? item.AppID.trim() : '';
    if (!name || !appId || appId.includes('..') || !SAFE_START_APP_ID_RE.test(appId)) continue;
    results.push({ name, shortcutPath: `shell:AppsFolder\\${appId}` });
  }
  return results;
}

function listWindowsStartApps({ execFileFn = execFile, timeoutMs = 4000 } = {}) {
  return new Promise((resolve) => {
    try {
      execFileFn(
        'powershell.exe',
        ['-NoProfile', '-NonInteractive', '-Command', '[Console]::OutputEncoding = [System.Text.Encoding]::UTF8; Get-StartApps | Select-Object Name, AppID | ConvertTo-Json -Compress'],
        { windowsHide: true, timeout: timeoutMs, maxBuffer: 2 * 1024 * 1024 },
        (error, stdout) => {
          if (error || !stdout) {
            resolve([]);
            return;
          }
          try {
            resolve(parseStartAppsJson(stdout));
          } catch {
            resolve([]);
          }
        }
      );
    } catch {
      resolve([]);
    }
  });
}

async function listAllInstalledApplications(options = {}) {
  const baseResult = listInstalledApplications(options);
  if (!baseResult.ok || options.platform !== 'win32') return baseResult;

  const startApps = await listWindowsStartApps({
    execFileFn: options.execFileFn || execFile,
  });
  if (startApps.length === 0) return baseResult;

  const seenNames = new Set(baseResult.apps.map((entry) => entry.name.toLowerCase()));
  const seenShortcuts = new Set(baseResult.apps.map((entry) => entry.shortcutPath.toLowerCase()));
  const merged = [...baseResult.apps];

  for (const appEntry of startApps) {
    const nameKey = appEntry.name.toLowerCase();
    const shortcutKey = appEntry.shortcutPath.toLowerCase();
    if (seenNames.has(nameKey) || seenShortcuts.has(shortcutKey)) continue;
    if (nameKey.includes('node studio') || nameKey.includes('uninstall')) continue;
    seenNames.add(nameKey);
    seenShortcuts.add(shortcutKey);
    merged.push(appEntry);
  }

  merged.sort((left, right) =>
    left.name.localeCompare(right.name, undefined, { sensitivity: 'base' })
  );
  return { ok: true, apps: merged };
}

module.exports = {
  getWindowsApplicationRoots,
  listInstalledApplications,
  listAllInstalledApplications,
  listWindowsStartApps,
  parseStartAppsJson,
};
