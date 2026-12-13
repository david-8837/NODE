import type { PresetCatalogEntry } from './types';

export const CODING_PRESETS: readonly PresetCatalogEntry[] = [
  {
    "id": "vscode",
    "title": "VS Code",
    "description": "Code with speed: command palette, quick open, terminal, file explorer and tab navigation on the dial.",
    "author": "Node",
    "hasPreview": true,
    "color": "#007acc",
    "keys": [
      {
        "name": "Palette",
        "keys": "Mod+Shift+P",
        "description": "Opens VS Code command palette.",
        "iconId": "command"
      },
      {
        "name": "Quick Open",
        "keys": "Mod+P",
        "description": "Quickly opens any file.",
        "iconId": "file-search"
      },
      {
        "name": "Terminal",
        "keys": "Ctrl+Tilde",
        "description": "Toggles integrated terminal.",
        "iconId": "terminal-2",
        "macKeys": "Ctrl+Tilde",
        "winKeys": "Ctrl+Tilde"
      },
      {
        "name": "Explorer",
        "keys": "Mod+Shift+E",
        "description": "Focuses side file explorer.",
        "iconId": "folders"
      },
      {
        "name": "Search Files",
        "keys": "Mod+Shift+F",
        "description": "Searches across workspace files.",
        "iconId": "search"
      },
      {
        "name": "Format Code",
        "keys": "Shift+Alt+F",
        "description": "Auto-formats current document.",
        "iconId": "wand"
      },
      {
        "name": "Comment",
        "keys": "Mod+/",
        "description": "Toggles line comment.",
        "iconId": "code"
      },
      {
        "name": "Split Editor",
        "keys": "Mod+Backslash",
        "description": "Splits active editor window.",
        "iconId": "layout-columns"
      },
      {
        "name": "Run Code",
        "keys": "F5",
        "description": "Starts debugging or run.",
        "iconId": "bug"
      }
    ],
    "dial": {
      "cw": {
        "name": "Next Tab",
        "keys": "Ctrl+Page Down",
        "description": "Switches to the next editor tab.",
        "iconId": "player-skip-forward",
        "macKeys": "Ctrl+Page Down"
      },
      "press": {
        "name": "Close Tab",
        "keys": "Mod+W",
        "description": "Closes active editor tab.",
        "iconId": "trash"
      },
      "ccw": {
        "name": "Prev Tab",
        "keys": "Ctrl+Page Up",
        "description": "Switches to the previous editor tab.",
        "iconId": "player-skip-back",
        "macKeys": "Ctrl+Page Up"
      }
    }
  },
  {
    "id": "antigravity",
    "title": "Antigravity IDE",
    "description": "AI-first coding flow: agent chat, inline edits, quick open, diff accept, and tab navigation on the dial.",
    "author": "Node",
    "hasPreview": true,
    "color": "#3b82f6",
    "keys": [
      {
        "name": "Agent Chat",
        "keys": "Mod+L",
        "description": "Opens or focuses the Antigravity AI agent chat panel.",
        "iconId": "sparkles"
      },
      {
        "name": "Inline Edit",
        "keys": "Mod+I",
        "description": "Triggers inline AI code generation or edit at the cursor.",
        "iconId": "wand"
      },
      {
        "name": "Palette",
        "keys": "Mod+Shift+P",
        "description": "Opens the command palette.",
        "iconId": "command"
      },
      {
        "name": "Quick Open",
        "keys": "Mod+P",
        "description": "Quickly opens any file in the workspace.",
        "iconId": "file-search"
      },
      {
        "name": "Search Files",
        "keys": "Mod+Shift+F",
        "description": "Searches across all project files.",
        "iconId": "search"
      },
      {
        "name": "Terminal",
        "keys": "Ctrl+Tilde",
        "description": "Toggles the integrated terminal.",
        "iconId": "terminal-2",
        "macKeys": "Ctrl+Tilde",
        "winKeys": "Ctrl+Tilde"
      },
      {
        "name": "Accept Diff",
        "keys": "Mod+Enter",
        "description": "Accepts the active AI suggestion or diff.",
        "iconId": "check"
      },
      {
        "name": "Split Editor",
        "keys": "Mod+Backslash",
        "description": "Splits the active editor pane.",
        "iconId": "layout-columns"
      },
      {
        "name": "Format Code",
        "keys": "Shift+Alt+F",
        "description": "Formats the current document.",
        "iconId": "code"
      }
    ],
    "dial": {
      "cw": {
        "name": "Next Tab",
        "keys": "Ctrl+Page Down",
        "description": "Switches to the next editor tab.",
        "iconId": "player-skip-forward",
        "macKeys": "Ctrl+Page Down"
      },
      "press": {
        "name": "Close Tab",
        "keys": "Mod+W",
        "description": "Closes active editor tab.",
        "iconId": "trash"
      },
      "ccw": {
        "name": "Prev Tab",
        "keys": "Ctrl+Page Up",
        "description": "Switches to the previous editor tab.",
        "iconId": "player-skip-back",
        "macKeys": "Ctrl+Page Up"
      }
    }
  },
  {
    "id": "github",
    "title": "Git Terminal Workflow",
    "description": "Useful Git commands ready to type in a focused terminal. Review each command and press Enter to run.",
    "author": "Node",
    "hasPreview": true,
    "color": "#6e40c9",
    "keys": [
      {
        "name": "Commit",
        "keys": "git status",
        "description": "Types `git status` in the focused terminal; review and press Enter to run.",
        "iconId": "git-commit",
        "inputText": true
      },
      {
        "name": "Push",
        "keys": "git push",
        "description": "Types `git push` in the focused terminal; review and press Enter to run.",
        "iconId": "arrow-up",
        "inputText": true
      },
      {
        "name": "Pull",
        "keys": "git pull --rebase",
        "description": "Types `git pull --rebase` in the focused terminal; review and press Enter to run.",
        "iconId": "arrow-down",
        "inputText": true
      },
      {
        "name": "Git Diff",
        "keys": "git diff",
        "description": "Types `git diff` in the focused terminal; review and press Enter to run.",
        "iconId": "git-compare",
        "inputText": true
      },
      {
        "name": "New Branch",
        "keys": "git switch -c ",
        "description": "Types `git switch -c ` in the focused terminal; review and press Enter to run.",
        "iconId": "git-branch",
        "inputText": true
      },
      {
        "name": "Pull Request",
        "keys": "gh pr create",
        "description": "Types `gh pr create`; GitHub CLI must be installed and authenticated.",
        "iconId": "git-pull-request",
        "inputText": true
      },
      {
        "name": "Git Stash",
        "keys": "git stash push",
        "description": "Types `git stash push` in the focused terminal; review and press Enter to run.",
        "iconId": "archive",
        "inputText": true
      },
      {
        "name": "Git History",
        "keys": "git log --oneline --graph -20",
        "description": "Types `git log --oneline --graph -20` in the focused terminal; review and press Enter to run.",
        "iconId": "history",
        "inputText": true
      },
      {
        "name": "Checkout",
        "keys": "git switch ",
        "description": "Types `git switch ` in the focused terminal; review and press Enter to run.",
        "iconId": "check",
        "inputText": true
      }
    ],
    "dial": {
      "cw": {
        "name": "Next Command",
        "keys": "Down",
        "description": "Moves through shell command history when the terminal prompt is focused.",
        "iconId": "player-skip-forward"
      },
      "press": {
        "name": "Cancel Command",
        "keys": "Ctrl+C",
        "description": "Cancels the current shell input or running command.",
        "iconId": "refresh"
      },
      "ccw": {
        "name": "Previous Command",
        "keys": "Up",
        "description": "Moves through shell command history when the terminal prompt is focused.",
        "iconId": "player-skip-back"
      }
    }
  },
  {
    "id": "terminal",
    "title": "Terminal & CLI",
    "description": "Command line power tools: clear, SIGINT Ctrl+C, background Ctrl+Z, piping, sudo, and grep search.",
    "author": "Node",
    "hasPreview": true,
    "color": "#22c55e",
    "keys": [
      {
        "name": "Clear",
        "keys": "Ctrl+L",
        "description": "Clears terminal screen buffer.",
        "iconId": "brush"
      },
      {
        "name": "Interrupt",
        "keys": "Ctrl+C",
        "description": "Sends SIGINT interrupt to process.",
        "iconId": "player-stop"
      },
      {
        "name": "Background",
        "keys": "Ctrl+Z",
        "description": "Suspends process to background.",
        "iconId": "minimize"
      },
      {
        "name": "Pipe",
        "keys": " | ",
        "description": "Types `|` at the terminal cursor.",
        "iconId": "arrows-split",
        "inputText": true
      },
      {
        "name": "Sudo",
        "keys": "sudo ",
        "description": "Types `sudo` at the terminal cursor.",
        "iconId": "shield-lock",
        "inputText": true
      },
      {
        "name": "History",
        "keys": "Ctrl+R",
        "description": "Reverse search through command history.",
        "iconId": "history"
      },
      {
        "name": "Grep Search",
        "keys": "grep -Rni ",
        "description": "Types `grep -Rni` at the terminal cursor.",
        "iconId": "search",
        "inputText": true
      },
      {
        "name": "SSH Template",
        "keys": "ssh ",
        "description": "Types `ssh` at the terminal cursor.",
        "iconId": "server",
        "inputText": true
      },
      {
        "name": "Exit Shell",
        "keys": "Ctrl+D",
        "description": "Closes shell session gracefully.",
        "iconId": "logout"
      }
    ],
    "dial": {
      "cw": {
        "name": "Next Command",
        "keys": "Down",
        "description": "Scrolls forward through bash history.",
        "iconId": "player-skip-forward"
      },
      "press": {
        "name": "Execute",
        "keys": "Enter",
        "description": "Executes active shell command.",
        "iconId": "check"
      },
      "ccw": {
        "name": "Prev Command",
        "keys": "Up",
        "description": "Recalls previous bash command.",
        "iconId": "player-skip-back"
      }
    }
  },
  {
    "id": "docker",
    "title": "Docker DevOps",
    "description": "Docker CLI commands typed into the focused terminal. Review commands and press Enter to run; prune may remove unused Docker data.",
    "author": "Node",
    "hasPreview": true,
    "color": "#2496ed",
    "keys": [
      {
        "name": "Container PS",
        "keys": "docker ps",
        "description": "Types `docker ps` in the focused terminal; review and press Enter to run.",
        "iconId": "list",
        "inputText": true
      },
      {
        "name": "Compose Up",
        "keys": "docker compose up -d",
        "description": "Types `docker compose up -d` in the focused terminal; review and press Enter to run.",
        "iconId": "player-play",
        "inputText": true
      },
      {
        "name": "Compose Down",
        "keys": "docker compose down",
        "description": "Types `docker compose down` in the focused terminal; review and press Enter to run.",
        "iconId": "player-stop",
        "inputText": true
      },
      {
        "name": "Stream Logs",
        "keys": "docker compose logs -f",
        "description": "Types `docker compose logs -f` in the focused terminal; review and press Enter to run.",
        "iconId": "file-text",
        "inputText": true
      },
      {
        "name": "Docker Build",
        "keys": "docker build -t app .",
        "description": "Types `docker build -t app .` in the focused terminal; review and press Enter to run.",
        "iconId": "tool",
        "inputText": true
      },
      {
        "name": "Exec Shell",
        "keys": "docker exec -it ",
        "description": "Types `docker exec -it ` in the focused terminal; review and press Enter to run.",
        "iconId": "terminal-2",
        "inputText": true
      },
      {
        "name": "Stop All",
        "keys": "docker stop $(docker ps -q)",
        "description": "Types `docker stop $(docker ps -q)` in the focused terminal; review and press Enter to run.",
        "iconId": "power",
        "inputText": true
      },
      {
        "name": "System Prune",
        "keys": "docker system prune",
        "description": "Types `docker system prune` in the focused terminal; review and press Enter to run.",
        "iconId": "trash",
        "inputText": true
      },
      {
        "name": "Restart Stack",
        "keys": "docker compose restart",
        "description": "Types `docker compose restart` in the focused terminal; review and press Enter to run.",
        "iconId": "refresh",
        "inputText": true
      }
    ],
    "dial": {
      "cw": {
        "name": "Scroll Logs Dn",
        "keys": "Page Down",
        "description": "Scrolls down container output.",
        "iconId": "player-skip-forward"
      },
      "press": {
        "name": "Clear Terminal",
        "keys": "Ctrl+L",
        "description": "Clears the focused terminal screen.",
        "iconId": "search"
      },
      "ccw": {
        "name": "Scroll Logs Up",
        "keys": "Page Up",
        "description": "Scrolls up container output.",
        "iconId": "player-skip-back"
      }
    }
  },
  {
    "id": "chrome_devtools",
    "title": "Chrome DevTools",
    "description": "Web developer tools: inspect element, console, network tab, device toolbar, and hard cache reload.",
    "author": "Node",
    "hasPreview": true,
    "color": "#4285f4",
    "keys": [
      {
        "name": "Inspect",
        "keys": "Ctrl+Shift+C",
        "description": "Activates element inspector picker.",
        "iconId": "pointer",
        "macKeys": "Mod+Shift+C"
      },
      {
        "name": "Console",
        "keys": "Ctrl+Shift+J",
        "description": "Jumps straight to DevTools console.",
        "iconId": "terminal-2",
        "macKeys": "Mod+Option+J"
      },
      {
        "name": "Network Tab",
        "keys": "Ctrl+Shift+E",
        "description": "Opens the Network panel in DevTools.",
        "iconId": "network",
        "macKeys": "Mod+Option+E"
      },
      {
        "name": "Responsive",
        "keys": "Ctrl+Shift+M",
        "description": "Toggles mobile device emulation.",
        "iconId": "devices",
        "macKeys": "Mod+Shift+M"
      },
      {
        "name": "Hard Reload",
        "keys": "Ctrl+Shift+R",
        "description": "Bypasses cache and hard reloads page.",
        "iconId": "refresh",
        "macKeys": "Mod+Shift+R"
      },
      {
        "name": "Clear Browsing Data",
        "keys": "Ctrl+Shift+Delete",
        "description": "Opens browser clear cache dialogue.",
        "iconId": "trash",
        "macKeys": "Mod+Shift+Delete"
      },
      {
        "name": "Open Source File",
        "keys": "Ctrl+P",
        "description": "Opens the file picker when DevTools is focused.",
        "iconId": "code",
        "macKeys": "Mod+P"
      },
      {
        "name": "Performance Recording",
        "keys": "Ctrl+E",
        "description": "Starts or stops recording while the Performance panel is focused.",
        "iconId": "gauge",
        "macKeys": "Mod+E"
      },
      {
        "name": "Toggle DevTools",
        "keys": "F12",
        "description": "Opens or closes DevTools.",
        "iconId": "device-tablet",
        "macKeys": "Mod+Option+I"
      }
    ],
    "dial": {
      "cw": {
        "name": "Next Panel",
        "keys": "Mod+]",
        "description": "Switches to next DevTools tab.",
        "iconId": "player-skip-forward"
      },
      "press": {
        "name": "Reload",
        "keys": "Mod+R",
        "description": "Refreshes active browser page.",
        "iconId": "refresh"
      },
      "ccw": {
        "name": "Prev Panel",
        "keys": "Mod+[",
        "description": "Switches to previous DevTools tab.",
        "iconId": "player-skip-back"
      }
    }
  }
];
