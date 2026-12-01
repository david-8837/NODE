import type { PresetCatalogEntry } from './types';

export const SYSTEM_AND_AI_PRESETS: readonly PresetCatalogEntry[] = [
  {
    "id": "windows",
    "title": "System Essentials",
    "description": "Multitasking essentials: quick link, task manager, snip, virtual desktops and system volume on the dial.",
    "author": "Node",
    "hasPreview": true,
    "color": "#0078d4",
    "keys": [
      {
        "name": "App Search",
        "keys": "Win+Space",
        "description": "Opens Windows Search.",
        "iconId": "power",
        "macKeys": "Mod+Space"
      },
      {
        "name": "Task Manager",
        "keys": "Ctrl+Shift+Esc",
        "description": "Opens Task Manager.",
        "iconId": "gauge",
        "macKeys": "Mod+Option+Escape"
      },
      {
        "name": "Screen Snip",
        "keys": "Win+Shift+S",
        "description": "Opens Snipping Tool.",
        "iconId": "camera",
        "macKeys": "Shift+Mod+5"
      },
      {
        "name": "File Explorer",
        "keys": "Win+E",
        "description": "Opens File Explorer on Windows; in Finder, Command+N opens a new window on Mac.",
        "iconId": "folder",
        "macKeys": "Mod+N"
      },
      {
        "name": "Run or Spotlight",
        "keys": "Win+R",
        "description": "Opens the Windows Run dialog.",
        "iconId": "command",
        "macKeys": "Mod+Space"
      },
      {
        "name": "Lock Screen",
        "keys": "Win+L",
        "description": "Locks the screen (Windows+L on Windows, Control+Command+Q on Mac).",
        "iconId": "settings",
        "macKeys": "Ctrl+Mod+Q"
      },
      {
        "name": "Show Desktop",
        "keys": "Win+D",
        "description": "Minimizes all windows to desktop.",
        "iconId": "home",
        "macKeys": "F11"
      },
      {
        "name": "Next Desktop",
        "keys": "Ctrl+Win+Right",
        "description": "Switches to next virtual desktop.",
        "iconId": "player-skip-forward",
        "macKeys": "Ctrl+Right"
      },
      {
        "name": "Prev Desktop",
        "keys": "Ctrl+Win+Left",
        "description": "Switches to previous virtual desktop.",
        "iconId": "player-skip-back",
        "macKeys": "Ctrl+Left"
      }
    ],
    "dial": {
      "cw": {
        "name": "Volume Up",
        "keys": "Volume Up",
        "description": "Raises system volume.",
        "iconId": "volume"
      },
      "press": {
        "name": "Mute Audio",
        "keys": "Media Mute",
        "description": "Toggles master audio mute.",
        "iconId": "volume-off"
      },
      "ccw": {
        "name": "Volume Down",
        "keys": "Volume Down",
        "description": "Lowers system volume.",
        "iconId": "volume-off"
      }
    }
  },
  {
    "id": "chatgpt",
    "title": "ChatGPT",
    "description": "Chat faster: new chats, search, copy replies and scroll with the dial.",
    "author": "Node",
    "hasPreview": true,
    "color": "#10a37f",
    "keys": [
      {
        "name": "New Chat",
        "keys": "Mod+Shift+O",
        "description": "Starts a fresh conversation.",
        "iconId": "sparkles"
      },
      {
        "name": "Search",
        "keys": "Mod+K",
        "description": "Searches your chats and history.",
        "iconId": "search"
      },
      {
        "name": "Focus Input",
        "keys": "Shift+Esc",
        "description": "Jumps the cursor to the message box.",
        "iconId": "pointer"
      },
      {
        "name": "Copy Reply",
        "keys": "Mod+Shift+C",
        "description": "Copies the last response.",
        "iconId": "copy"
      },
      {
        "name": "Copy Code",
        "keys": "Mod+Shift+;",
        "description": "Copies the last code block.",
        "iconId": "code"
      },
      {
        "name": "Sidebar",
        "keys": "Mod+Shift+S",
        "description": "Shows or hides the chat sidebar.",
        "iconId": "layout-columns"
      },
      {
        "name": "Instructions",
        "keys": "Mod+Shift+I",
        "description": "Opens your custom instructions.",
        "iconId": "settings"
      },
      {
        "name": "Delete Chat",
        "keys": "Mod+Shift+Backspace",
        "description": "Deletes the current chat.",
        "iconId": "trash"
      },
      {
        "name": "Shortcuts",
        "keys": "Mod+/",
        "description": "Shows every ChatGPT shortcut.",
        "iconId": "command"
      }
    ],
    "dial": {
      "cw": {
        "name": "Scroll Down",
        "keys": "Page Down",
        "description": "Scrolls down the conversation.",
        "iconId": "player-skip-forward"
      },
      "press": {
        "name": "Latest",
        "keys": "End",
        "description": "Jumps to the newest message.",
        "iconId": "arrow-down"
      },
      "ccw": {
        "name": "Scroll Up",
        "keys": "Page Up",
        "description": "Scrolls up the conversation.",
        "iconId": "player-skip-back"
      }
    }
  },
  {
    "id": "codex",
    "title": "Codex",
    "description": "Move through Codex chats, search project files, open review, and control the integrated terminal and panels.",
    "author": "Node",
    "hasPreview": true,
    "color": "#6e56cf",
    "keys": [
      {
        "name": "New Chat",
        "keys": "Ctrl+Shift+O",
        "description": "Starts a new Codex chat.",
        "iconId": "sparkles",
        "winKeys": "Ctrl+Shift+O",
        "macKeys": "Mod+Shift+O"
      },
      {
        "name": "New Standalone",
        "keys": "Ctrl+Alt+O",
        "macKeys": "Mod+Option+O",
        "description": "Opens a new standalone Codex chat.",
        "iconId": "file-plus",
        "winKeys": "Ctrl+Alt+O"
      },
      {
        "name": "Command Menu",
        "keys": "Ctrl+K",
        "description": "Opens the command menu.",
        "iconId": "command",
        "winKeys": "Ctrl+K",
        "macKeys": "Mod+K"
      },
      {
        "name": "Model Picker",
        "keys": "Ctrl+Shift+M",
        "description": "Opens the model picker.",
        "iconId": "settings",
        "winKeys": "Ctrl+Shift+M",
        "macKeys": "Ctrl+Shift+M"
      },
      {
        "name": "Terminal",
        "keys": "Ctrl+Tilde",
        "description": "Shows or hides the integrated terminal.",
        "iconId": "terminal-2",
        "winKeys": "Ctrl+Tilde",
        "macKeys": "Ctrl+Tilde"
      },
      {
        "name": "Bottom Panel",
        "keys": "Ctrl+J",
        "description": "Shows or hides the bottom panel.",
        "iconId": "layout-columns",
        "winKeys": "Ctrl+J",
        "macKeys": "Mod+J"
      },
      {
        "name": "Search Files",
        "keys": "Ctrl+P",
        "description": "Searches files in the active Codex workspace.",
        "iconId": "file-search",
        "winKeys": "Ctrl+P",
        "macKeys": "Mod+P"
      },
      {
        "name": "File Tree",
        "keys": "Ctrl+Shift+E",
        "description": "Shows or hides the workspace file tree.",
        "iconId": "folders",
        "winKeys": "Ctrl+Shift+E",
        "macKeys": "Mod+Shift+E"
      },
      {
        "name": "Review Tab",
        "keys": "Ctrl+Shift+G",
        "description": "Opens the Codex review tab.",
        "iconId": "git-pull-request",
        "winKeys": "Ctrl+Shift+G",
        "macKeys": "Ctrl+Shift+G"
      }
    ],
    "dial": {
      "cw": {
        "name": "Next Chat",
        "keys": "Ctrl+Tab",
        "description": "Switches to the next chat or tab.",
        "iconId": "player-skip-forward",
        "winKeys": "Ctrl+Tab",
        "macKeys": "Ctrl+Tab"
      },
      "press": {
        "name": "Toggle Terminal",
        "keys": "Ctrl+Tilde",
        "description": "Shows or hides the integrated terminal.",
        "iconId": "terminal-2",
        "winKeys": "Ctrl+Tilde",
        "macKeys": "Ctrl+Tilde"
      },
      "ccw": {
        "name": "Previous Chat",
        "keys": "Ctrl+Shift+Tab",
        "description": "Switches to the previous chat or tab.",
        "iconId": "player-skip-back",
        "winKeys": "Ctrl+Shift+Tab",
        "macKeys": "Ctrl+Shift+Tab"
      }
    }
  }
];
