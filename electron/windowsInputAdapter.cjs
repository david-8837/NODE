'use strict';

const { spawn: nodeSpawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const readline = require('node:readline');
const {
  estimateOperationDuration,
  MAX_SEQUENCE_DURATION_MS,
} = require('./keyComboParser.cjs');

const MAX_WORKER_COMMAND_LINE = 8192;

const POWERSHELL_WORKER_SCRIPT = String.raw`
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
Add-Type -TypeDefinition @'
using System;
using System.Collections.Concurrent;
using System.Collections.Generic;
using System.ComponentModel;
using System.Globalization;
using System.IO;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;

public static class NodeStudioNativeInput {
    [StructLayout(LayoutKind.Sequential)]
    private struct KEYBDINPUT {
        public ushort wVk;
        public ushort wScan;
        public uint dwFlags;
        public uint time;
        public UIntPtr dwExtraInfo;
    }

    [StructLayout(LayoutKind.Sequential)]
    private struct MOUSEINPUT {
        public int dx;
        public int dy;
        public uint mouseData;
        public uint dwFlags;
        public uint time;
        public UIntPtr dwExtraInfo;
    }

    [StructLayout(LayoutKind.Sequential)]
    private struct HARDWAREINPUT {
        public uint uMsg;
        public ushort wParamL;
        public ushort wParamH;
    }

    [StructLayout(LayoutKind.Explicit)]
    private struct INPUTUNION {
        [FieldOffset(0)] public KEYBDINPUT ki;
        [FieldOffset(0)] public MOUSEINPUT mi;
        [FieldOffset(0)] public HARDWAREINPUT hi;
    }

    [StructLayout(LayoutKind.Sequential)]
    private struct INPUT {
        public uint type;
        public INPUTUNION U;
    }

    [DllImport("user32.dll", SetLastError = true)]
    private static extern uint SendInput(uint nInputs, INPUT[] pInputs, int cbSize);

    public static void SendKey(int virtualKey, bool keyUp, bool extended) {
        if (virtualKey < 1 || virtualKey > 255) throw new ArgumentOutOfRangeException("virtualKey");
        uint flags = keyUp ? 0x0002u : 0u;
        if (extended) flags |= 0x0001u;
        INPUT input = new INPUT();
        input.type = 1;
        input.U.ki = new KEYBDINPUT {
            wVk = (ushort)virtualKey,
            wScan = 0,
            dwFlags = flags,
            time = 0,
            dwExtraInfo = UIntPtr.Zero
        };
        INPUT[] inputs = new INPUT[] { input };
        uint sent = SendInput(1, inputs, Marshal.SizeOf(typeof(INPUT)));
        if (sent != 1) {
            int error = Marshal.GetLastWin32Error();
            throw new Win32Exception(error, "Windows SendInput rejected a keyboard event. The target may be elevated or the input desktop may be unavailable.");
        }
    }

    private static void AppendVirtualKey(List<INPUT> inputs, ushort virtualKey) {
        INPUT down = new INPUT();
        down.type = 1;
        down.U.ki = new KEYBDINPUT { wVk = virtualKey, wScan = 0, dwFlags = 0u, time = 0, dwExtraInfo = UIntPtr.Zero };
        INPUT up = new INPUT();
        up.type = 1;
        up.U.ki = new KEYBDINPUT { wVk = virtualKey, wScan = 0, dwFlags = 0x0002u, time = 0, dwExtraInfo = UIntPtr.Zero };
        inputs.Add(down);
        inputs.Add(up);
    }

    private static void AppendUnicodeUnit(List<INPUT> inputs, ushort codeUnit) {
        INPUT down = new INPUT();
        down.type = 1;
        down.U.ki = new KEYBDINPUT { wVk = 0, wScan = codeUnit, dwFlags = 0x0004u, time = 0, dwExtraInfo = UIntPtr.Zero };
        INPUT up = new INPUT();
        up.type = 1;
        up.U.ki = new KEYBDINPUT { wVk = 0, wScan = codeUnit, dwFlags = 0x0006u, time = 0, dwExtraInfo = UIntPtr.Zero };
        inputs.Add(down);
        inputs.Add(up);
    }

    private static void FlushInputs(List<INPUT> inputs) {
        if (inputs.Count == 0) return;
        INPUT[] array = inputs.ToArray();
        inputs.Clear();
        uint sent = SendInput((uint)array.Length, array, Marshal.SizeOf(typeof(INPUT)));
        if (sent != (uint)array.Length) {
            int error = Marshal.GetLastWin32Error();
            throw new Win32Exception(error, "Windows SendInput rejected Unicode text. The target may be elevated or the input desktop may be unavailable.");
        }
    }

    /// <summary>
    /// Split into user-perceived characters so surrogate pairs are never separated.
    /// Used by the paced path; the default path sends the whole string at once.
    /// </summary>
    public static string[] SplitCodePoints(string text) {
        var parts = new List<string>();
        if (string.IsNullOrEmpty(text)) return parts.ToArray();
        var enumerator = StringInfo.GetTextElementEnumerator(text);
        while (enumerator.MoveNext()) parts.Add((string)enumerator.Current);
        return parts.ToArray();
    }

    /// <summary>
    /// Insert a whole string as ONE SendInput call.
    ///
    /// SendInput guarantees no other input is inserted between the events of a
    /// single call. The previous implementation issued one SendInput per
    /// character, so events from another press (or the physical keyboard) could
    /// interleave mid-string, which is what mixed and duplicated the text during
    /// rapid repeated presses. Batching removes that window without adding delay.
    ///
    /// Newlines and tabs must be real virtual keys: injecting U+000A/U+0009 as
    /// Unicode does not produce a line break or tab in many editors.
    /// </summary>
    public static void SendUnicodeText(string text) {
        if (string.IsNullOrEmpty(text)) return;
        var inputs = new List<INPUT>(text.Length * 2);
        for (int i = 0; i < text.Length; i++) {
            char c = text[i];
            if (c == '\r') {
                if (i + 1 < text.Length && text[i + 1] == '\n') i++;
                AppendVirtualKey(inputs, 0x0D);
                continue;
            }
            if (c == '\n') { AppendVirtualKey(inputs, 0x0D); continue; }
            if (c == '\t') { AppendVirtualKey(inputs, 0x09); continue; }
            // Surrogate halves are appended adjacently inside the same call so
            // Windows reassembles them into one non-BMP character.
            AppendUnicodeUnit(inputs, c);
            if (char.IsHighSurrogate(c) && i + 1 < text.Length && char.IsLowSurrogate(text[i + 1])) {
                i++;
                AppendUnicodeUnit(inputs, text[i]);
            }
        }
        FlushInputs(inputs);
    }

}

public sealed class NodeStudioInputReader {
    private readonly ConcurrentQueue<string> lines = new ConcurrentQueue<string>();
    private readonly AutoResetEvent available = new AutoResetEvent(false);
    private volatile bool ended;

    public NodeStudioInputReader() {
        Thread readerThread = new Thread(() => {
            try {
                using (StreamReader reader = new StreamReader(Console.OpenStandardInput(), Encoding.UTF8, false)) {
                    string line;
                    while ((line = reader.ReadLine()) != null) {
                        lines.Enqueue(line);
                        available.Set();
                    }
                }
            } catch {}
            ended = true;
            available.Set();
        });
        readerThread.IsBackground = true;
        readerThread.Start();
    }

    public string TryRead() {
        string line;
        return lines.TryDequeue(out line) ? line : null;
    }

    public string Read() {
        while (true) {
            string line;
            if (lines.TryDequeue(out line)) return line;
            if (ended) return null;
            available.WaitOne();
        }
    }
}
'@ | Out-Null

$script:inputReader = New-Object NodeStudioInputReader
$script:pressed = @{}
$script:busy = $false
$script:cancelRequested = $false
$script:deferredLines = New-Object 'System.Collections.Generic.Queue[string]'

function Release-AllKeys {
    foreach ($entry in @($script:pressed.GetEnumerator())) {
        try { [NodeStudioNativeInput]::SendKey([int]$entry.Key, $true, [bool]$entry.Value) } catch {}
    }
    $script:pressed.Clear()
}

function Read-ControlLines {
    while ($true) {
        $line = $script:inputReader.TryRead()
        if ($null -eq $line) { break }
        if ([string]::IsNullOrWhiteSpace($line)) { continue }
        try {
            $message = ConvertFrom-Json -InputObject $line -ErrorAction Stop
            if ([string]$message.kind -eq 'cancel') {
                $script:cancelRequested = $true
            } else {
                $script:deferredLines.Enqueue($line)
            }
        } catch {}
    }
    if ($script:cancelRequested) {
        throw [System.OperationCanceledException]::new('Desktop input was cancelled because Simulation was disabled')
    }
}

function Wait-Cancelable([int]$durationMs) {
    $remaining = [Math]::Max(0, $durationMs)
    while ($remaining -gt 0) {
        Read-ControlLines
        $slice = [Math]::Min(15, $remaining)
        [System.Threading.Thread]::Sleep($slice)
        $remaining -= $slice
    }
    Read-ControlLines
}

function Set-DisplayBrightness([string]$direction) {
    if ($direction -ne 'up' -and $direction -ne 'down') {
        throw 'Unsupported display brightness direction'
    }

    $monitors = @(Get-CimInstance -Namespace 'root/WMI' -ClassName 'WmiMonitorBrightness' -ErrorAction Stop)
    $methods = @(Get-CimInstance -Namespace 'root/WMI' -ClassName 'WmiMonitorBrightnessMethods' -ErrorAction Stop)
    $controllableDisplays = 0
    $step = 10

    foreach ($method in $methods) {
        $monitor = $monitors | Where-Object { [string]$_.InstanceName -eq [string]$method.InstanceName } | Select-Object -First 1
        if ($null -eq $monitor -or $null -eq $monitor.CurrentBrightness) { continue }

        $controllableDisplays += 1
        $current = [Math]::Max(0, [Math]::Min(100, [int]$monitor.CurrentBrightness))
        if ($direction -eq 'up') {
            $target = [Math]::Min(100, $current + $step)
        } else {
            $target = [Math]::Max(0, $current - $step)
        }
        if ($target -eq $current) { continue }

        $result = Invoke-CimMethod -InputObject $method -MethodName 'WmiSetBrightness' -Arguments @{
            Timeout = [uint32]1
            Brightness = [byte]$target
        } -ErrorAction Stop
        if ([int]$result.ReturnValue -ne 0) {
            throw "Windows rejected the display brightness change (WMI code $($result.ReturnValue))"
        }
    }

    if ($controllableDisplays -eq 0) {
        throw 'No WMI brightness-controllable display is available on this PC'
    }
}

[Console]::Out.WriteLine('{"id":"ready","ok":true}')
while ($true) {
    if ($script:deferredLines.Count -gt 0) {
        $line = $script:deferredLines.Dequeue()
    } else {
        $line = $script:inputReader.Read()
    }
    if ($null -eq $line) { break }
    if ([string]::IsNullOrWhiteSpace($line)) { continue }

    $request = $null
    try { $request = ConvertFrom-Json -InputObject $line -ErrorAction Stop } catch { continue }
    $kind = [string]$request.kind
    if ($kind -eq 'cancel') {
        if (-not $script:busy) { Release-AllKeys }
        continue
    }
    if ($kind -eq 'releaseAll') {
        Release-AllKeys
        [Console]::Out.WriteLine((ConvertTo-Json -InputObject @{ id = [string]$request.id; ok = $true } -Compress))
        continue
    }

    $script:busy = $true
    $script:cancelRequested = $false
    try {
        foreach ($op in @($request.operations)) {
            Read-ControlLines
            $opKind = [string]$op.kind
            if ($opKind -eq 'keys') {
                foreach ($key in @($op.events)) {
                    Read-ControlLines
                    $vk = [int]$key.vk
                    $extended = [bool]$key.extended
                    $mode = [string]$key.mode
                    $keyId = [string]$vk
                    if ($mode -eq 'down') {
                        if (-not $script:pressed.ContainsKey($keyId)) {
                            [NodeStudioNativeInput]::SendKey($vk, $false, $extended)
                        }
                        $script:pressed[$keyId] = $extended
                    } elseif ($mode -eq 'up') {
                        [NodeStudioNativeInput]::SendKey($vk, $true, $extended)
                        $script:pressed.Remove($keyId)
                    } else {
                        throw "Unsupported native key event mode: $mode"
                    }
                }
            } elseif ($opKind -eq 'text') {
                $text = [string]$op.text
                $interval = [int]$op.interKeyDelayMs
                if ($interval -gt 0) {
                    # Explicit user pacing: send one whole character at a time so
                    # surrogate pairs stay intact, checking for cancel between them.
                    foreach ($element in [NodeStudioNativeInput]::SplitCodePoints($text)) {
                        Read-ControlLines
                        [NodeStudioNativeInput]::SendUnicodeText([string]$element)
                        Wait-Cancelable $interval
                    }
                } else {
                    # Default: one atomic SendInput for the entire string, so no
                    # other input can interleave between its characters.
                    Read-ControlLines
                    [NodeStudioNativeInput]::SendUnicodeText($text)
                }
            } elseif ($opKind -eq 'wait') {
                Wait-Cancelable ([int]$op.durationMs)
            } elseif ($opKind -eq 'brightness') {
                Set-DisplayBrightness ([string]$op.direction)
            } else {
                throw "Unsupported native input operation: $opKind"
            }
            $delay = [int]$op.delayAfterMs
            if ($delay -gt 0) { Wait-Cancelable $delay }
        }
        [Console]::Out.WriteLine((ConvertTo-Json -InputObject @{ id = [string]$request.id; ok = $true } -Compress))
    } catch {
        Release-AllKeys
        [Console]::Out.WriteLine((ConvertTo-Json -InputObject @{ id = [string]$request.id; ok = $false; error = [string]$_.Exception.Message } -Compress))
    } finally {
        $script:busy = $false
        $script:cancelRequested = $false
    }
}

Release-AllKeys
`;

function createWindowsInputAdapter({
  platform = process.platform,
  spawnProcess = nodeSpawn,
  requestTimeoutMs = 30_000,
} = {}) {
  let child = null;
  let lineReader = null;
  let workerReady = null;
  let nextRequestId = 1;
  let inputQueue = Promise.resolve();
  let generation = 0;
  let closed = false;
  let recentStderr = '';
  let workerScriptDir = null;
  let workerScriptPath = null;
  const pending = new Map();
  const heldKeys = new Map();

  /**
   * The worker script used to be passed inline via -EncodedCommand. UTF-16LE plus
   * base64 inflates it ~2.67x, and once the atomic-text fix grew the script the
   * command line reached 37,210 characters -- past the 32,767 CreateProcess cap.
   * libuv then failed the spawn with ENAMETOOLONG, which broke *every* keystroke
   * and text action while execFile-based App/Web/CMD actions kept working.
   *
   * Delivering the script as a file keeps the command line a few hundred
   * characters no matter how large the script grows. mkdtemp gives a private,
   * unpredictable directory so the path cannot be pre-created or symlinked by
   * another local user.
   */
  const ensureWorkerScriptFile = () => {
    if (workerScriptPath) return workerScriptPath;
    workerScriptDir = fs.mkdtempSync(path.join(os.tmpdir(), 'node-studio-input-'));
    const file = path.join(workerScriptDir, 'worker.ps1');
    // BOM so Windows PowerShell 5.1 reads UTF-8 rather than the ANSI code page.
    fs.writeFileSync(file, `\ufeff${POWERSHELL_WORKER_SCRIPT}`, { encoding: 'utf8', mode: 0o600 });
    workerScriptPath = file;
    return file;
  };

  const cleanupWorkerScript = () => {
    if (!workerScriptDir) return;
    const dir = workerScriptDir;
    workerScriptDir = null;
    workerScriptPath = null;
    try { fs.rmSync(dir, { recursive: true, force: true }); } catch {}
  };

  const buildWorkerArgs = (scriptFile) => {
    const args = ['-NoLogo', '-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', scriptFile];
    const length = ['powershell.exe', ...args].join(' ').length;
    if (length > MAX_WORKER_COMMAND_LINE) {
      throw new Error(`The Windows input worker command line is too long (${length} characters)`);
    }
    return args;
  };

  const rejectPending = (error) => {
    for (const request of pending.values()) {
      clearTimeout(request.timer);
      request.reject(error);
    }
    pending.clear();
  };

  const disposeWorker = (error) => {
    const oldChild = child;
    child = null;
    workerReady = null;
    if (lineReader) {
      lineReader.close();
      lineReader = null;
    }
    rejectPending(error || new Error('The Windows input worker stopped'));
    if (oldChild && oldChild.exitCode === null && !oldChild.killed) {
      try { oldChild.kill(); } catch {}
    }
  };

  const processWorkerLine = (line) => {
    let message;
    try { message = JSON.parse(line); } catch { return; }
    if (message?.id === 'ready') return;
    const id = String(message?.id ?? '');
    const request = pending.get(id);
    if (!request) return;
    pending.delete(id);
    clearTimeout(request.timer);
    if (message.ok === true) request.resolve({ success: true });
    else request.reject(new Error(String(message.error || 'Windows input failed')));
  };

  const ensureWorker = () => {
    if (closed) return Promise.reject(new Error('The Windows input worker is closed'));
    if (platform !== 'win32') {
      return Promise.reject(new Error('Windows desktop input is only available on Windows'));
    }
    if (workerReady) return workerReady;

    let resolveReady;
    let rejectReady;
    const readyPromise = new Promise((resolve, reject) => {
      resolveReady = resolve;
      rejectReady = reject;
    });
    workerReady = readyPromise;

    let settled = false;
    let startupTimer;
    try {
      child = spawnProcess(
        'powershell.exe',
        buildWorkerArgs(ensureWorkerScriptFile()),
        { stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true }
      );
    } catch (error) {
      workerReady = null;
      rejectReady(error);
      return readyPromise;
    }

    const currentChild = child;
    lineReader = readline.createInterface({ input: currentChild.stdout });
    lineReader.on('line', (line) => {
      let message;
      try { message = JSON.parse(line); } catch { return; }
      if (message?.id === 'ready') {
        if (!settled) {
          settled = true;
          clearTimeout(startupTimer);
          resolveReady();
        }
        return;
      }
      processWorkerLine(line);
    });

    currentChild.stderr.on('data', (chunk) => {
      recentStderr = `${recentStderr}${chunk.toString('utf8')}`.slice(-4000);
    });
    currentChild.once('error', (error) => {
      clearTimeout(startupTimer);
      if (!settled) {
        settled = true;
        rejectReady(error);
      }
      if (child === currentChild) disposeWorker(error);
    });
    currentChild.once('exit', (code, signal) => {
      clearTimeout(startupTimer);
      const codeText = signal || (code ?? 'unknown');
      const error = new Error(
        `The Windows input worker exited (${codeText})${recentStderr.trim() ? `: ${recentStderr.trim()}` : ''}`
      );
      if (!settled) {
        settled = true;
        rejectReady(error);
      }
      if (child === currentChild) disposeWorker(error);
    });

    startupTimer = setTimeout(() => {
      if (settled) return;
      settled = true;
      const error = new Error('The Windows input worker did not start in time');
      rejectReady(error);
      if (child === currentChild) disposeWorker(error);
    }, requestTimeoutMs);
    return readyPromise;
  };

  const writeWorkerMessage = (message, timeoutMs = requestTimeoutMs) => {
    const currentChild = child;
    if (!currentChild || !currentChild.stdin || currentChild.stdin.destroyed) {
      return Promise.reject(new Error('The Windows input worker is not available'));
    }
    const id = String(message.id ?? nextRequestId++);
    const serialized = JSON.stringify({ ...message, id });
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        pending.delete(id);
        const error = new Error('Timed out waiting for Windows to execute the input sequence');
        reject(error);
        if (child === currentChild) disposeWorker(error);
      }, Math.min(Math.max(timeoutMs, 1000), 120_000));
      pending.set(id, { resolve, reject, timer });
      currentChild.stdin.write(`${serialized}\n`, (error) => {
        if (!error) return;
        const request = pending.get(id);
        if (!request) return;
        pending.delete(id);
        clearTimeout(request.timer);
        request.reject(error);
      });
    });
  };

  const updateHeldKeyEstimate = (operations) => {
    for (const operation of operations) {
      if (operation.kind !== 'keys') continue;
      for (const event of operation.events) {
        const key = `${event.vk}`;
        if (event.mode === 'down') heldKeys.set(key, Boolean(event.extended));
        if (event.mode === 'up') heldKeys.delete(key);
      }
    }
  };

  const sendOperations = (operations) => {
    if (!Array.isArray(operations) || operations.length === 0) {
      return Promise.reject(new Error('There are no native input operations to send'));
    }
    const expectedGeneration = generation;
    const run = inputQueue.then(async () => {
      if (closed || expectedGeneration !== generation) {
        throw new Error('Desktop input was cancelled because Simulation was disabled');
      }
      await ensureWorker();
      if (closed || expectedGeneration !== generation) {
        throw new Error('Desktop input was cancelled because Simulation was disabled');
      }
      const estimate = estimateOperationDuration(operations);
      if (estimate > MAX_SEQUENCE_DURATION_MS) {
        throw new Error(`A sequence cannot exceed ${MAX_SEQUENCE_DURATION_MS} milliseconds`);
      }
      const result = await writeWorkerMessage({ kind: 'action', operations }, Math.max(requestTimeoutMs, estimate + 10_000));
      updateHeldKeyEstimate(operations);
      return result;
    });
    inputQueue = run.catch(() => undefined);
    return run;
  };

  const cancelAll = () => {
    generation += 1;
    if (!child || !child.stdin || child.stdin.destroyed) {
      heldKeys.clear();
      return Promise.resolve({ success: true });
    }
    try {
      child.stdin.write(`${JSON.stringify({ kind: 'cancel' })}\n`);
    } catch {}

    const queued = inputQueue.then(async () => {
      if (closed) return { success: true };
      if (!child) {
        heldKeys.clear();
        return { success: true };
      }
      await ensureWorker();
      const response = await writeWorkerMessage({ kind: 'releaseAll' });
      heldKeys.clear();
      return response;
    });
    inputQueue = queued.catch(() => undefined);
    return queued;
  };

  const close = async () => {
    if (closed) return;
    try { await cancelAll(); } catch {}
    closed = true;
    generation += 1;
    const currentChild = child;
    child = null;
    workerReady = null;
    rejectPending(new Error('Windows input worker closed'));
    if (lineReader) {
      lineReader.close();
      lineReader = null;
    }
    if (currentChild) {
      try { currentChild.stdin?.end(); } catch {}
      try { currentChild.kill(); } catch {}
    }
    await inputQueue.catch(() => undefined);
    cleanupWorkerScript();
  };

  // Start the persistent PowerShell worker ahead of the first keystroke. Without
  // this, the first Multi-Action after enabling simulation pays the interpreter
  // startup cost (hundreds of ms) on top of the gesture time.
  const prewarm = () => ensureWorker().then(() => ({ success: true }), (error) => ({
    success: false,
    error: String(error?.message || error),
  }));

  return { sendOperations, cancelAll, close, prewarm };
}


module.exports = {
  MAX_WORKER_COMMAND_LINE,
  POWERSHELL_WORKER_SCRIPT,
  createWindowsInputAdapter,
};
