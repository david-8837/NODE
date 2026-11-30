export interface PresetCatalogAction {
  name: string;
  keys: string;
  description: string;
  iconId?: string;
  macName?: string;
  macKeys?: string;
  winKeys?: string;
  inputText?: boolean;
  multi?: {
    onTap: string;
    doubleTap: string;
    macOnTap?: string;
    macDoubleTap?: string;
    winOnTap?: string;
    winDoubleTap?: string;
  };
}

export interface PresetCatalogEntry {
  id: string;
  title: string;
  description: string;
  author: string;
  hasPreview: boolean;
  color: string;
  keys: readonly PresetCatalogAction[];
  dial: { cw: PresetCatalogAction; press: PresetCatalogAction; ccw: PresetCatalogAction };
}

// Shared source data for the 27 preset cards and their installed key bindings.
export const PRESET_CATALOG: readonly PresetCatalogEntry[] = [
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
  },
  {
    "id": "photoshop",
    "title": "Photoshop",
    "description": "Retouch and paint: core tools, layers, transform, and brush size on the dial.",
    "author": "Node",
    "hasPreview": true,
    "color": "#31a8ff",
    "keys": [
      {
        "name": "Move",
        "keys": "V",
        "description": "Moves layers and selections.",
        "iconId": "pointer"
      },
      {
        "name": "Brush",
        "keys": "B",
        "description": "Paints soft or hard strokes.",
        "iconId": "brush"
      },
      {
        "name": "Eraser",
        "keys": "E",
        "description": "Erases parts of a layer.",
        "iconId": "trash"
      },
      {
        "name": "Lasso",
        "keys": "L",
        "description": "Draws a free-form selection.",
        "iconId": "crop"
      },
      {
        "name": "Eyedropper",
        "keys": "I",
        "description": "Picks a color from the image.",
        "iconId": "palette"
      },
      {
        "name": "Transform",
        "keys": "Mod+T",
        "description": "Scales, rotates or skews a layer.",
        "iconId": "maximize"
      },
      {
        "name": "Duplicate",
        "keys": "Mod+J",
        "description": "Duplicates the layer.",
        "iconId": "copy"
      },
      {
        "name": "Merge Down",
        "keys": "Mod+E",
        "description": "Merges into the layer below.",
        "iconId": "layers-intersect"
      },
      {
        "name": "Undo / Redo",
        "keys": "Mod+Z",
        "description": "Tap to undo, double tap to redo.",
        "multi": {
          "onTap": "Ctrl+Z",
          "doubleTap": "Ctrl+Shift+Z",
          "macOnTap": "Mod+Z",
          "macDoubleTap": "Mod+Shift+Z",
          "winOnTap": "Ctrl+Z",
          "winDoubleTap": "Ctrl+Shift+Z"
        },
        "iconId": "arrow-back-up"
      }
    ],
    "dial": {
      "cw": {
        "name": "Brush +",
        "keys": "]",
        "description": "Makes the brush bigger.",
        "iconId": "circle-dot"
      },
      "press": {
        "name": "Fit Screen",
        "keys": "Mod+0",
        "description": "Fits the image on screen.",
        "iconId": "maximize"
      },
      "ccw": {
        "name": "Brush -",
        "keys": "[",
        "description": "Makes the brush smaller.",
        "iconId": "circle-dot"
      }
    }
  },
  {
    "id": "illustrator",
    "title": "Illustrator",
    "description": "Vector essentials: selection, pen, shapes, grouping and zoom on the dial.",
    "author": "Node",
    "hasPreview": true,
    "color": "#ff9a00",
    "keys": [
      {
        "name": "Select",
        "keys": "V",
        "description": "Selects and moves whole objects.",
        "iconId": "pointer"
      },
      {
        "name": "Direct Select",
        "keys": "A",
        "description": "Selects single points and paths.",
        "iconId": "pointer"
      },
      {
        "name": "Pen",
        "keys": "P",
        "description": "Draws precise paths.",
        "iconId": "vector-bezier"
      },
      {
        "name": "Type",
        "keys": "T",
        "description": "Adds editable text.",
        "iconId": "typography"
      },
      {
        "name": "Rectangle",
        "keys": "M",
        "description": "Draws rectangles.",
        "iconId": "shape"
      },
      {
        "name": "Eyedropper",
        "keys": "I",
        "description": "Copies colors and styles.",
        "iconId": "palette"
      },
      {
        "name": "Group",
        "keys": "Mod+G",
        "description": "Groups the selected objects.",
        "iconId": "box-multiple"
      },
      {
        "name": "Outline",
        "keys": "Mod+Y",
        "description": "Switches outline view on or off.",
        "iconId": "eye"
      },
      {
        "name": "Undo / Redo",
        "keys": "Mod+Z",
        "description": "Tap to undo, double tap to redo.",
        "multi": {
          "onTap": "Ctrl+Z",
          "doubleTap": "Ctrl+Shift+Z",
          "macOnTap": "Mod+Z",
          "macDoubleTap": "Mod+Shift+Z",
          "winOnTap": "Ctrl+Z",
          "winDoubleTap": "Ctrl+Shift+Z"
        },
        "iconId": "arrow-back-up"
      }
    ],
    "dial": {
      "cw": {
        "name": "Zoom In",
        "keys": "Mod+=",
        "description": "Zooms in on the artboard.",
        "iconId": "maximize"
      },
      "press": {
        "name": "Fit",
        "keys": "Mod+0",
        "description": "Fits the artboard on screen.",
        "iconId": "maximize"
      },
      "ccw": {
        "name": "Zoom Out",
        "keys": "Mod+-",
        "description": "Zooms out of the artboard.",
        "iconId": "minimize"
      }
    }
  },
  {
    "id": "premiere",
    "title": "Premiere Pro",
    "description": "Cut video fast: razor, marks, ripple delete and frame stepping on the dial.",
    "author": "Node",
    "hasPreview": true,
    "color": "#9999ff",
    "keys": [
      {
        "name": "Select",
        "keys": "V",
        "description": "Switches to the selection tool.",
        "iconId": "pointer"
      },
      {
        "name": "Razor",
        "keys": "C",
        "description": "Cuts clips on the timeline.",
        "iconId": "scissors"
      },
      {
        "name": "Add Edit",
        "keys": "Mod+K",
        "description": "Cuts the clip at the playhead.",
        "iconId": "scissors"
      },
      {
        "name": "Ripple Del",
        "keys": "Shift+Del",
        "description": "Deletes and closes the gap.",
        "iconId": "trash"
      },
      {
        "name": "Mark In",
        "keys": "I",
        "description": "Sets the start of a selection.",
        "iconId": "bookmark"
      },
      {
        "name": "Mark Out",
        "keys": "O",
        "description": "Sets the end of a selection.",
        "iconId": "bookmark"
      },
      {
        "name": "Match Frame",
        "keys": "F",
        "description": "Finds the source clip in the bin.",
        "iconId": "search"
      },
      {
        "name": "Export",
        "keys": "Mod+M",
        "description": "Opens the export settings.",
        "iconId": "device-floppy"
      },
      {
        "name": "Play / Pause",
        "keys": "Space",
        "description": "Starts or stops playback.",
        "iconId": "player-play"
      }
    ],
    "dial": {
      "cw": {
        "name": "Step Fwd",
        "keys": "Right",
        "description": "Steps one frame forward.",
        "iconId": "player-skip-forward"
      },
      "press": {
        "name": "Play",
        "keys": "Space",
        "description": "Plays or pauses playback.",
        "iconId": "player-play"
      },
      "ccw": {
        "name": "Step Back",
        "keys": "Left",
        "description": "Steps one frame backward.",
        "iconId": "player-skip-back"
      }
    }
  },
  {
    "id": "aftereffects",
    "title": "After Effects",
    "description": "Motion graphics powerhouse: keyframes, RAM preview, easy ease, pre-compose, and graph editor.",
    "author": "Node",
    "hasPreview": true,
    "color": "#d291ff",
    "keys": [
      {
        "name": "Keyframe",
        "keys": "Alt+Shift+P",
        "description": "Adds position keyframe at playhead.",
        "iconId": "diamond"
      },
      {
        "name": "RAM Preview",
        "keys": "Space",
        "description": "Pre-renders and plays preview.",
        "iconId": "player-play"
      },
      {
        "name": "Easy Ease",
        "keys": "F9",
        "description": "Smoothes keyframe bezier interpolation.",
        "iconId": "vector-bezier"
      },
      {
        "name": "Trim Layer Start",
        "keys": "Alt+[",
        "description": "Trims the layer start to the current time.",
        "iconId": "arrows-left-right"
      },
      {
        "name": "Split Layer",
        "keys": "Mod+Shift+D",
        "description": "Splits selected layer into two.",
        "iconId": "scissors"
      },
      {
        "name": "Graph Editor",
        "keys": "Shift+F3",
        "description": "Toggles velocity speed graph curve.",
        "iconId": "chart-line"
      },
      {
        "name": "Render Queue",
        "keys": "Mod+M",
        "description": "Sends composition to render queue.",
        "iconId": "movie"
      },
      {
        "name": "Pre-compose",
        "keys": "Mod+Shift+C",
        "description": "Nests layers into pre-composition.",
        "iconId": "box"
      },
      {
        "name": "Null Object",
        "keys": "Mod+Alt+Shift+Y",
        "description": "Spawns new parent tracking Null.",
        "iconId": "crosshair"
      }
    ],
    "dial": {
      "cw": {
        "name": "Next Keyframe",
        "keys": "K",
        "description": "Jumps forward to next keyframe.",
        "iconId": "player-skip-forward"
      },
      "press": {
        "name": "Play / Stop",
        "keys": "Space",
        "description": "Toggles timeline playback.",
        "iconId": "player-play"
      },
      "ccw": {
        "name": "Prev Keyframe",
        "keys": "J",
        "description": "Jumps backward to previous keyframe.",
        "iconId": "player-skip-back"
      }
    }
  },
  {
    "id": "davinci",
    "title": "DaVinci Resolve",
    "description": "Edit and color: blade, ripples, transition, color wheels, and frame jog on the dial.",
    "author": "Node",
    "hasPreview": true,
    "color": "#29b6f6",
    "keys": [
      {
        "name": "Blade",
        "keys": "B",
        "description": "Selects the blade cut tool.",
        "iconId": "scissors"
      },
      {
        "name": "Cut Selection",
        "keys": "Ctrl+X",
        "description": "Cuts clip and ripples timeline.",
        "iconId": "scissors",
        "macKeys": "Mod+X"
      },
      {
        "name": "Transition",
        "keys": "Ctrl+T",
        "description": "Applies standard cross dissolve.",
        "iconId": "sparkles",
        "macKeys": "Mod+T"
      },
      {
        "name": "Color Page",
        "keys": "Shift+6",
        "description": "Switches directly to color wheels page.",
        "iconId": "palette"
      },
      {
        "name": "Inspector",
        "keys": "Shift+4",
        "description": "Opens clip video/audio inspector.",
        "iconId": "adjustments-horizontal"
      },
      {
        "name": "Timeline Zoom",
        "keys": "Shift+Z",
        "description": "Toggles full timeline overview zoom.",
        "iconId": "maximize"
      },
      {
        "name": "Marker",
        "keys": "M",
        "description": "Drops an edit marker point.",
        "iconId": "bookmark"
      },
      {
        "name": "Play / Stop",
        "keys": "Space",
        "description": "Toggles timeline playback.",
        "iconId": "player-play"
      },
      {
        "name": "Deliver Page",
        "keys": "Shift+8",
        "description": "Opens the Deliver page.",
        "iconId": "device-floppy"
      }
    ],
    "dial": {
      "cw": {
        "name": "Jog Fwd",
        "keys": "Right",
        "description": "Steps playhead forward one frame.",
        "iconId": "player-skip-forward"
      },
      "press": {
        "name": "Play",
        "keys": "Space",
        "description": "Plays or pauses playback.",
        "iconId": "player-play"
      },
      "ccw": {
        "name": "Jog Back",
        "keys": "Left",
        "description": "Steps playhead backward one frame.",
        "iconId": "player-skip-back"
      }
    }
  },
  {
    "id": "blender",
    "title": "Blender 3D",
    "description": "Model and sculpt: extrude, inset, bevel, loop cuts, F12 render, and viewport orbit on the dial.",
    "author": "Node",
    "hasPreview": true,
    "color": "#f5792a",
    "keys": [
      {
        "name": "Extrude",
        "keys": "E",
        "description": "Extrudes faces or vertices.",
        "iconId": "maximize"
      },
      {
        "name": "Inset",
        "keys": "I",
        "description": "Insets boundary faces.",
        "iconId": "minimize"
      },
      {
        "name": "Bevel",
        "keys": "Ctrl+B",
        "description": "Bevels edges smoothly.",
        "iconId": "vector-bezier",
        "macKeys": "Mod+B"
      },
      {
        "name": "Loop Cut",
        "keys": "Ctrl+R",
        "description": "Cuts edge loop ring.",
        "iconId": "scissors",
        "macKeys": "Mod+R"
      },
      {
        "name": "Render",
        "keys": "F12",
        "description": "Renders active scene camera.",
        "iconId": "camera"
      },
      {
        "name": "Operator Search",
        "keys": "F3",
        "description": "Opens Blender operator search; type the operation you need.",
        "iconId": "sparkles"
      },
      {
        "name": "X-Ray",
        "keys": "Alt+Z",
        "description": "Toggles transparent see-through view.",
        "iconId": "eye"
      },
      {
        "name": "Camera View",
        "keys": "Numpad 0",
        "description": "Snaps view directly to camera.",
        "iconId": "video"
      },
      {
        "name": "Viewport Shading Pie",
        "keys": "Z",
        "description": "Opens the viewport shading pie menu.",
        "iconId": "box"
      }
    ],
    "dial": {
      "cw": {
        "name": "Orbit Right",
        "keys": "Numpad 6",
        "description": "Orbits viewport turntable right.",
        "iconId": "player-skip-forward"
      },
      "press": {
        "name": "View Selected",
        "keys": "Numpad .",
        "description": "Centers view on active object.",
        "iconId": "crosshair"
      },
      "ccw": {
        "name": "Orbit Left",
        "keys": "Numpad 4",
        "description": "Orbits viewport turntable left.",
        "iconId": "player-skip-back"
      }
    }
  },
  {
    "id": "figma",
    "title": "Figma",
    "description": "Design tools at your fingertips: frames, shapes, auto layout, component creation, and zoom.",
    "author": "Node",
    "hasPreview": true,
    "color": "#f24e1e",
    "keys": [
      {
        "name": "Frame",
        "keys": "F",
        "description": "Draws a new frame.",
        "iconId": "layout-columns"
      },
      {
        "name": "Rectangle",
        "keys": "R",
        "description": "Draws a rectangle.",
        "iconId": "shape"
      },
      {
        "name": "Text",
        "keys": "T",
        "description": "Adds a text layer.",
        "iconId": "typography"
      },
      {
        "name": "Pen",
        "keys": "P",
        "description": "Draws precise vector paths.",
        "iconId": "vector-bezier"
      },
      {
        "name": "Auto Layout",
        "keys": "Shift+A",
        "description": "Adds auto layout to the selection.",
        "iconId": "layout-columns"
      },
      {
        "name": "Component",
        "keys": "Ctrl+Alt+K",
        "description": "Turns the selection into a component.",
        "iconId": "box-multiple",
        "macKeys": "Mod+Option+K"
      },
      {
        "name": "Comment",
        "keys": "C",
        "description": "Drops a comment on the canvas.",
        "iconId": "message"
      },
      {
        "name": "Duplicate",
        "keys": "Mod+D",
        "description": "Duplicates the selection.",
        "iconId": "copy"
      },
      {
        "name": "Actions",
        "keys": "Mod+/",
        "description": "Searches tools and commands.",
        "iconId": "command"
      }
    ],
    "dial": {
      "cw": {
        "name": "Zoom In",
        "keys": "Mod+=",
        "description": "Zooms in on the canvas.",
        "iconId": "maximize"
      },
      "press": {
        "name": "Zoom Fit",
        "keys": "Shift+1",
        "description": "Fits everything on screen.",
        "iconId": "maximize"
      },
      "ccw": {
        "name": "Zoom Out",
        "keys": "Mod+-",
        "description": "Zooms out of the canvas.",
        "iconId": "minimize"
      }
    }
  },
  {
    "id": "framer",
    "title": "Framer",
    "description": "Build pages quickly: frames, text, insert menu, live preview, and canvas zoom on the dial.",
    "author": "Node",
    "hasPreview": true,
    "color": "#0055ff",
    "keys": [
      {
        "name": "Frame",
        "keys": "F",
        "description": "Draws a new frame.",
        "iconId": "layout-columns"
      },
      {
        "name": "Text",
        "keys": "T",
        "description": "Adds a text layer.",
        "iconId": "typography"
      },
      {
        "name": "Rectangle",
        "keys": "R",
        "description": "Draws a rectangle.",
        "iconId": "shape"
      },
      {
        "name": "Insert",
        "keys": "I",
        "description": "Opens the insert menu.",
        "iconId": "box-multiple"
      },
      {
        "name": "Preview",
        "keys": "Mod+P",
        "description": "Opens a live preview of your site.",
        "iconId": "eye"
      },
      {
        "name": "Quick Actions",
        "keys": "Mod+K",
        "description": "Searches every command.",
        "iconId": "command"
      },
      {
        "name": "Duplicate",
        "keys": "Mod+D",
        "description": "Duplicates the selection.",
        "iconId": "copy"
      },
      {
        "name": "Group",
        "keys": "Mod+G",
        "description": "Groups the selected layers.",
        "iconId": "box"
      },
      {
        "name": "Undo",
        "keys": "Mod+Z",
        "description": "Undoes your last change.",
        "iconId": "arrow-back-up"
      }
    ],
    "dial": {
      "cw": {
        "name": "Zoom In",
        "keys": "Mod+=",
        "description": "Zooms in on the canvas.",
        "iconId": "maximize"
      },
      "press": {
        "name": "Zoom Fit",
        "keys": "Shift+1",
        "description": "Fits everything on screen.",
        "iconId": "maximize"
      },
      "ccw": {
        "name": "Zoom Out",
        "keys": "Mod+-",
        "description": "Zooms out of the canvas.",
        "iconId": "minimize"
      }
    }
  },
  {
    "id": "canva",
    "title": "Canva Design",
    "description": "Canvas shortcuts for adding and editing design elements. Some actions depend on the canvas or an element being focused.",
    "author": "Node",
    "hasPreview": true,
    "color": "#00c4cc",
    "keys": [
      {
        "name": "Add Text",
        "keys": "T",
        "description": "Adds text box to design canvas.",
        "iconId": "typography"
      },
      {
        "name": "Add Circle",
        "keys": "C",
        "description": "Adds a circle to the design.",
        "iconId": "shape"
      },
      {
        "name": "Quick Actions",
        "keys": "/",
        "description": "Opens Canva quick actions.",
        "iconId": "cloud-upload"
      },
      {
        "name": "Duplicate",
        "keys": "Mod+D",
        "description": "Duplicates selected element.",
        "iconId": "copy"
      },
      {
        "name": "Group",
        "keys": "Mod+G",
        "description": "Groups elements together.",
        "iconId": "box-multiple"
      },
      {
        "name": "Toggle Side Panel",
        "keys": "Mod+/",
        "description": "Opens or closes the side panel.",
        "iconId": "lock"
      },
      {
        "name": "Undo",
        "keys": "Mod+Z",
        "description": "Undoes the last design change.",
        "iconId": "layout-columns"
      },
      {
        "name": "Redo",
        "keys": "Mod+Shift+Z",
        "description": "Redoes the last undone design change.",
        "iconId": "download"
      },
      {
        "name": "Paste",
        "keys": "Mod+V",
        "description": "Pastes the current clipboard item into the design.",
        "iconId": "maximize"
      }
    ],
    "dial": {
      "cw": {
        "name": "Zoom In",
        "keys": "Mod+=",
        "description": "Zooms in on Canva canvas.",
        "iconId": "maximize"
      },
      "press": {
        "name": "Reset View",
        "keys": "Mod+0",
        "description": "Resets canvas zoom to 100%.",
        "iconId": "maximize"
      },
      "ccw": {
        "name": "Zoom Out",
        "keys": "Mod+-",
        "description": "Zooms out of Canva canvas.",
        "iconId": "minimize"
      }
    }
  },
  {
    "id": "audacity",
    "title": "Audacity Audio",
    "description": "Audacity editing controls using built-in shortcuts. Effect-specific commands can be assigned separately in Audacity preferences.",
    "author": "Node",
    "hasPreview": true,
    "color": "#2b5cff",
    "keys": [
      {
        "name": "Record",
        "keys": "R",
        "description": "Begins audio capture on active mic.",
        "iconId": "circle-dot"
      },
      {
        "name": "Stop / Play",
        "keys": "Space",
        "description": "Starts or stops playback.",
        "iconId": "player-play"
      },
      {
        "name": "Cut Audio",
        "keys": "Ctrl+X",
        "description": "Cuts highlighted audio waveform.",
        "iconId": "scissors"
      },
      {
        "name": "Undo",
        "keys": "Ctrl+Z",
        "description": "Applies learned noise reduction.",
        "iconId": "waveform",
        "macKeys": "Mod+Z"
      },
      {
        "name": "Redo",
        "keys": "Ctrl+Y",
        "description": "Boosts selected audio decibels.",
        "iconId": "volume",
        "macKeys": "Mod+Shift+Z"
      },
      {
        "name": "Select All",
        "keys": "Ctrl+A",
        "description": "Evens dynamic volume range.",
        "iconId": "arrows-split",
        "macKeys": "Mod+A"
      },
      {
        "name": "Split Clip",
        "keys": "Ctrl+I",
        "description": "Splits track at cursor playhead.",
        "iconId": "scissors",
        "macKeys": "Mod+I"
      },
      {
        "name": "Repeat Last Effect",
        "keys": "Ctrl+R",
        "description": "Normalizes peak volume to -1 dB.",
        "iconId": "adjustments-horizontal",
        "macKeys": "Mod+R"
      },
      {
        "name": "Export Audio",
        "keys": "Ctrl+Shift+E",
        "description": "Opens Audacity’s Export Audio dialog.",
        "iconId": "file-export",
        "macKeys": "Mod+Shift+E"
      }
    ],
    "dial": {
      "cw": {
        "name": "Zoom Wave In",
        "keys": "Mod+1",
        "description": "Zooms in on audio sample peaks.",
        "iconId": "maximize"
      },
      "press": {
        "name": "Play / Stop",
        "keys": "Space",
        "description": "Toggles audio playback.",
        "iconId": "player-play"
      },
      "ccw": {
        "name": "Zoom Wave Out",
        "keys": "Mod+3",
        "description": "Zooms out across full track length.",
        "iconId": "minimize"
      }
    }
  },
  {
    "id": "affinity",
    "title": "Affinity Designer",
    "description": "Precision vector creation: node tool, pen, artistic text, vector fill, and persona switching.",
    "author": "Node",
    "hasPreview": true,
    "color": "#75d957",
    "keys": [
      {
        "name": "Move Tool",
        "keys": "V",
        "description": "Moves and transforms active layers.",
        "iconId": "pointer"
      },
      {
        "name": "Node Tool",
        "keys": "A",
        "description": "Edits vector anchor nodes and curves.",
        "iconId": "pointer"
      },
      {
        "name": "Pen Tool",
        "keys": "P",
        "description": "Plots clean Bezier vector contours.",
        "iconId": "vector-bezier"
      },
      {
        "name": "Art Text",
        "keys": "T",
        "description": "Adds headline artistic typography.",
        "iconId": "typography"
      },
      {
        "name": "Rectangle",
        "keys": "M",
        "description": "Draws shapes and rounded rectangles.",
        "iconId": "shape"
      },
      {
        "name": "Vector Fill",
        "keys": "G",
        "description": "Applies smooth gradient shading.",
        "iconId": "palette"
      },
      {
        "name": "Group Layers",
        "keys": "Mod+G",
        "description": "Groups selected vector objects.",
        "iconId": "box-multiple"
      },
      {
        "name": "Pixel Persona",
        "keys": "Mod+Alt+2",
        "description": "Toggles raster brush pixel workspace.",
        "iconId": "brush"
      },
      {
        "name": "Undo / Redo",
        "keys": "Mod+Z",
        "description": "Tap to undo, double tap to redo.",
        "multi": {
          "onTap": "Ctrl+Z",
          "doubleTap": "Ctrl+Shift+Z"
        },
        "iconId": "arrow-back-up"
      }
    ],
    "dial": {
      "cw": {
        "name": "Zoom In",
        "keys": "Mod+=",
        "description": "Zooms into vector artwork.",
        "iconId": "maximize"
      },
      "press": {
        "name": "Zoom 100%",
        "keys": "Mod+1",
        "description": "Snaps zoom to pixel-perfect 100%.",
        "iconId": "maximize"
      },
      "ccw": {
        "name": "Zoom Out",
        "keys": "Mod+-",
        "description": "Zooms out of vector artwork.",
        "iconId": "minimize"
      }
    }
  },
  {
    "id": "excel",
    "title": "Microsoft Excel",
    "description": "Spreadsheet mastery: AutoSum, currency format, filter/sort, freeze panes, row insert, and charts.",
    "author": "Node",
    "hasPreview": true,
    "color": "#107c41",
    "keys": [
      {
        "name": "AutoSum",
        "keys": "Alt+=",
        "description": "Inserts automatic SUM calculation formula.",
        "iconId": "sum",
        "macKeys": "Mod+Shift+T"
      },
      {
        "name": "Currency",
        "keys": "Mod+Shift+$",
        "description": "Formats cell as local currency currency.",
        "iconId": "currency-dollar"
      },
      {
        "name": "Toggle Filter",
        "keys": "Ctrl+Shift+L",
        "description": "Turns AutoFilter on or off.",
        "iconId": "filter",
        "macKeys": "Ctrl+Shift+L"
      },
      {
        "name": "Undo",
        "keys": "Mod+Z",
        "description": "Undoes the last workbook change.",
        "iconId": "pin",
        "macKeys": "Ctrl+Shift+L"
      },
      {
        "name": "Insert Cells or Row",
        "keys": "Ctrl+Shift+Plus",
        "description": "Opens the insert cells dialog; select a full row first to insert a row.",
        "iconId": "table-plus",
        "macKeys": "Ctrl+Shift+Plus"
      },
      {
        "name": "Delete Cells or Row",
        "keys": "Ctrl+Minus",
        "description": "Opens the delete cells dialog; select a full row first to delete a row.",
        "iconId": "table-minus",
        "macKeys": "Ctrl+Minus"
      },
      {
        "name": "Repeat Last Action",
        "keys": "F4",
        "description": "Repeats the last action when not editing a formula.",
        "iconId": "search",
        "macKeys": "Mod+F"
      },
      {
        "name": "New Sheet",
        "keys": "Shift+F11",
        "description": "Adds a new blank worksheet tab.",
        "iconId": "file-plus"
      },
      {
        "name": "Chart Sheet",
        "keys": "F11",
        "description": "Generates embedded column chart.",
        "iconId": "chart-bar"
      }
    ],
    "dial": {
      "cw": {
        "name": "Next Sheet",
        "keys": "Ctrl+Page Down",
        "description": "Switches to the next worksheet.",
        "iconId": "player-skip-forward",
        "macKeys": "Ctrl+Page Down"
      },
      "press": {
        "name": "Recalculate",
        "keys": "F9",
        "description": "Forces full workbook recalculation.",
        "iconId": "refresh"
      },
      "ccw": {
        "name": "Prev Sheet",
        "keys": "Ctrl+Page Up",
        "description": "Switches to the previous worksheet.",
        "iconId": "player-skip-back",
        "macKeys": "Ctrl+Page Up"
      }
    }
  },
  {
    "id": "word",
    "title": "Microsoft Word",
    "description": "Document drafting: bold, italic, H1 heading, bullet list, tables, page breaks, and word count.",
    "author": "Node",
    "hasPreview": true,
    "color": "#185abd",
    "keys": [
      {
        "name": "Bold Text",
        "keys": "Mod+B",
        "description": "Toggles bold text weighting.",
        "iconId": "bold"
      },
      {
        "name": "Italic Text",
        "keys": "Mod+I",
        "description": "Toggles italic font style.",
        "iconId": "italic"
      },
      {
        "name": "Heading 1",
        "keys": "Ctrl+Alt+1",
        "description": "Applies primary Heading 1 style.",
        "iconId": "heading",
        "macKeys": "Mod+Option+1"
      },
      {
        "name": "Bullet List",
        "keys": "Mod+Shift+L",
        "description": "Creates bulleted list item.",
        "iconId": "list"
      },
      {
        "name": "Insert Table",
        "keys": "Alt+N+T+I",
        "description": "Inserts a table with the Windows ribbon sequence; saves the document on Mac.",
        "iconId": "table",
        "macKeys": "Mod+S",
        "macName": "Save Document"
      },
      {
        "name": "Find/Replace",
        "keys": "Mod+H",
        "description": "Opens Find & Replace dialog.",
        "iconId": "replace"
      },
      {
        "name": "Page Break",
        "keys": "Mod+Enter",
        "description": "Inserts hard page break.",
        "iconId": "page-break"
      },
      {
        "name": "Add Comment",
        "keys": "Mod+Alt+M",
        "description": "Inserts revision comment balloon.",
        "iconId": "message-plus"
      },
      {
        "name": "Word Count",
        "keys": "Mod+Shift+G",
        "description": "Displays live document word count.",
        "iconId": "notes"
      }
    ],
    "dial": {
      "cw": {
        "name": "Zoom In",
        "keys": "Mod+WheelUp",
        "description": "Enlarges document view zoom.",
        "iconId": "maximize"
      },
      "press": {
        "name": "100% View",
        "keys": "Alt+W+1",
        "description": "Resets document to 100% scale.",
        "iconId": "maximize"
      },
      "ccw": {
        "name": "Zoom Out",
        "keys": "Mod+WheelDown",
        "description": "Reduces document view zoom.",
        "iconId": "minimize"
      }
    }
  },
  {
    "id": "powerpoint",
    "title": "PowerPoint",
    "description": "Presentation builder: new slide, F5 slideshow, duplicate, grouping, shape tools, and slide sorter.",
    "author": "Node",
    "hasPreview": true,
    "color": "#c43e1c",
    "keys": [
      {
        "name": "New Slide",
        "keys": "Mod+M",
        "description": "Inserts a new presentation slide.",
        "iconId": "presentation",
        "macKeys": "Mod+Shift+N"
      },
      {
        "name": "Present F5",
        "keys": "F5",
        "description": "Begins slideshow from first slide.",
        "iconId": "slideshow",
        "macKeys": "Mod+Shift+Return"
      },
      {
        "name": "Duplicate",
        "keys": "Mod+D",
        "description": "Duplicates selected shape or slide.",
        "iconId": "copy"
      },
      {
        "name": "Group Shapes",
        "keys": "Mod+G",
        "description": "Groups selected slide elements.",
        "iconId": "box-multiple"
      },
      {
        "name": "Bring Forward",
        "keys": "Mod+Shift+]",
        "description": "Brings shape in front of layers.",
        "iconId": "layers-intersect",
        "macKeys": "Option+Shift+Mod+F"
      },
      {
        "name": "Center Align",
        "keys": "Ctrl+E",
        "description": "Centers object on presentation slide.",
        "iconId": "layout-align-center",
        "macKeys": "Mod+E"
      },
      {
        "name": "Insert Shape Search",
        "keys": "Alt+Q",
        "description": "Inserts a shape using the Windows ribbon sequence; undoes the last change on Mac.",
        "iconId": "shape",
        "macKeys": "Mod+Z",
        "macName": "Undo"
      },
      {
        "name": "Text Box",
        "keys": "Alt+N+X",
        "description": "Inserts a text box using the Windows ribbon sequence; saves the presentation on Mac.",
        "iconId": "letter-t",
        "macKeys": "Mod+S",
        "macName": "Save Presentation"
      },
      {
        "name": "Slide Sorter",
        "keys": "Alt+W+L",
        "description": "Switches to overview slide sorter.",
        "iconId": "layout-grid"
      }
    ],
    "dial": {
      "cw": {
        "name": "Next Slide",
        "keys": "Right",
        "description": "Advances to next slide in deck.",
        "iconId": "player-skip-forward"
      },
      "press": {
        "name": "Current Slide",
        "keys": "Shift+F5",
        "description": "Presents from current active slide.",
        "iconId": "player-play"
      },
      "ccw": {
        "name": "Prev Slide",
        "keys": "Left",
        "description": "Returns to previous slide in deck.",
        "iconId": "player-skip-back"
      }
    }
  },
  {
    "id": "notion",
    "title": "Notion Workspace",
    "description": "Productivity hub: search Cmd+P, new subpage, task checkbox, toggle lists, tables, and AI assistant.",
    "author": "Node",
    "hasPreview": true,
    "color": "#37352f",
    "keys": [
      {
        "name": "Quick Search",
        "keys": "Mod+P",
        "description": "Quickly jumps to any page or note.",
        "iconId": "search"
      },
      {
        "name": "New Page",
        "keys": "Mod+N",
        "description": "Spawns new blank Notion document.",
        "iconId": "file-plus"
      },
      {
        "name": "To-Do Box",
        "keys": "[] ",
        "description": "Types [] in the focused Notion page to trigger its slash/Markdown shortcut.",
        "iconId": "square-check",
        "inputText": true
      },
      {
        "name": "Toggle List",
        "keys": "> ",
        "description": "Types > in the focused Notion page to trigger its slash/Markdown shortcut.",
        "iconId": "chevron-right",
        "inputText": true
      },
      {
        "name": "Callout Box",
        "keys": "/callout",
        "description": "Types /callout in the focused Notion page to trigger its slash/Markdown shortcut.",
        "iconId": "bulb",
        "inputText": true
      },
      {
        "name": "Data Table",
        "keys": "/table",
        "description": "Types /table in the focused Notion page to trigger its slash/Markdown shortcut.",
        "iconId": "table",
        "inputText": true
      },
      {
        "name": "Code Block",
        "keys": "/code",
        "description": "Types /code in the focused Notion page to trigger its slash/Markdown shortcut.",
        "iconId": "code",
        "inputText": true
      },
      {
        "name": "Notion AI",
        "keys": "Ctrl+Shift+J",
        "description": "Prompts Notion AI writer.",
        "iconId": "sparkles",
        "macKeys": "Mod+Shift+J"
      },
      {
        "name": "Dark Mode",
        "keys": "Mod+Shift+L",
        "description": "Toggles dark and light mode themes.",
        "iconId": "moon"
      }
    ],
    "dial": {
      "cw": {
        "name": "Scroll Down",
        "keys": "Page Down",
        "description": "Scrolls down long document.",
        "iconId": "player-skip-forward"
      },
      "press": {
        "name": "Top of Page",
        "keys": "Home",
        "description": "Scrolls straight back to page top.",
        "iconId": "arrow-up"
      },
      "ccw": {
        "name": "Scroll Up",
        "keys": "Page Up",
        "description": "Scrolls up long document.",
        "iconId": "player-skip-back"
      }
    }
  },
  {
    "id": "slack",
    "title": "Slack Team Chat",
    "description": "Workplace messaging: quick switcher Cmd+K, mute channel, @mention, threads, and huddle toggle.",
    "author": "Node",
    "hasPreview": true,
    "color": "#4a154b",
    "keys": [
      {
        "name": "Quick Switch",
        "keys": "Mod+K",
        "description": "Finds channels, direct messages, files.",
        "iconId": "search"
      },
      {
        "name": "Mute Huddle",
        "keys": "Ctrl+Shift+Space",
        "description": "Toggles mute while in a Slack huddle.",
        "iconId": "bell-off",
        "macKeys": "Mod+Shift+Space"
      },
      {
        "name": "Mention @",
        "keys": "@",
        "description": "Opens member mention auto-complete.",
        "iconId": "at"
      },
      {
        "name": "Thread Reply",
        "keys": "T",
        "description": "Opens thread discussion sidebar.",
        "iconId": "message-dots"
      },
      {
        "name": "Code Snippet",
        "keys": "Mod+Shift+Enter",
        "description": "Creates code and text snippet.",
        "iconId": "code"
      },
      {
        "name": "Search Slack",
        "keys": "Mod+F",
        "description": "Searches conversation history.",
        "iconId": "search"
      },
      {
        "name": "Emoji React",
        "keys": "Mod+Shift+\\",
        "description": "Opens emoji reaction palette.",
        "iconId": "mood-smile"
      },
      {
        "name": "Join Huddle",
        "keys": "Mod+Shift+H",
        "description": "Toggles live team voice huddle.",
        "iconId": "headphones"
      },
      {
        "name": "Set Status",
        "keys": "Mod+Shift+Y",
        "description": "Sets working status message.",
        "iconId": "user-check"
      }
    ],
    "dial": {
      "cw": {
        "name": "Next Channel",
        "keys": "Alt+Down",
        "description": "Jumps down to next unread channel.",
        "iconId": "player-skip-forward"
      },
      "press": {
        "name": "Jump Unread",
        "keys": "Alt+Shift+Down",
        "description": "Jumps to newest unread message.",
        "iconId": "check"
      },
      "ccw": {
        "name": "Prev Channel",
        "keys": "Alt+Up",
        "description": "Jumps up to previous channel.",
        "iconId": "player-skip-back"
      }
    }
  },
  {
    "id": "zoom",
    "title": "Zoom Meeting",
    "description": "Zoom meeting controls. Shortcuts work while Zoom is focused; recording controls may depend on host permissions.",
    "author": "Node",
    "hasPreview": true,
    "color": "#2d8cff",
    "keys": [
      {
        "name": "Mute Mic",
        "keys": "Alt+A",
        "description": "Zoom meeting shortcut (Alt+A on Windows).",
        "iconId": "microphone-off",
        "macKeys": "Mod+Shift+A"
      },
      {
        "name": "Video Cam",
        "keys": "Alt+V",
        "description": "Zoom meeting shortcut (Alt+V on Windows).",
        "iconId": "video-off",
        "macKeys": "Mod+Shift+V"
      },
      {
        "name": "Share Screen",
        "keys": "Alt+S",
        "description": "Zoom meeting shortcut (Alt+S on Windows).",
        "iconId": "screen-share",
        "macKeys": "Mod+Shift+S"
      },
      {
        "name": "Gallery View",
        "keys": "Alt+F1",
        "description": "Zoom meeting shortcut (Alt+F1 on Windows).",
        "iconId": "layout-grid",
        "macKeys": "Mod+Shift+W"
      },
      {
        "name": "Meeting Chat",
        "keys": "Alt+H",
        "description": "Zoom meeting shortcut (Alt+H on Windows).",
        "iconId": "message",
        "macKeys": "Mod+Shift+H"
      },
      {
        "name": "Participants",
        "keys": "Alt+U",
        "description": "Zoom meeting shortcut (Alt+U on Windows).",
        "iconId": "users",
        "macKeys": "Mod+U"
      },
      {
        "name": "Raise Hand",
        "keys": "Alt+Y",
        "description": "Zoom meeting shortcut (Alt+Y on Windows).",
        "iconId": "hand-stop",
        "macKeys": "Option+Y"
      },
      {
        "name": "Record Call",
        "keys": "Alt+R",
        "description": "Zoom meeting shortcut (Alt+R on Windows).",
        "iconId": "disc",
        "macKeys": "Mod+Shift+R"
      },
      {
        "name": "Leave Meeting",
        "keys": "Alt+Q",
        "description": "Zoom meeting shortcut (Alt+Q on Windows).",
        "iconId": "phone-off",
        "macKeys": "Mod+W"
      }
    ],
    "dial": {
      "cw": {
        "name": "Speaker Vol +",
        "keys": "Volume Up",
        "description": "Increases meeting audio output.",
        "iconId": "volume"
      },
      "press": {
        "name": "Mute Mic",
        "keys": "Alt+A",
        "description": "Toggles microphone mute.",
        "iconId": "microphone-off",
        "macKeys": "Mod+Shift+A"
      },
      "ccw": {
        "name": "Speaker Vol -",
        "keys": "Volume Down",
        "description": "Lowers meeting audio output.",
        "iconId": "volume-off"
      }
    }
  },
  {
    "id": "obs",
    "title": "OBS Studio",
    "description": "OBS hotkey layout. These controls work only after matching bindings are assigned in OBS Settings > Hotkeys.",
    "author": "Node",
    "hasPreview": true,
    "color": "#2a2e33",
    "keys": [
      {
        "name": "Start Stream",
        "keys": "Ctrl+F1",
        "description": "Assign Ctrl+F1 to “Start Stream” in OBS Settings > Hotkeys before use.",
        "iconId": "wifi"
      },
      {
        "name": "Record Call",
        "keys": "Ctrl+F2",
        "description": "Assign Ctrl+F2 to “Record Call” in OBS Settings > Hotkeys before use.",
        "iconId": "disc"
      },
      {
        "name": "Scene 1",
        "keys": "Ctrl+Shift+1",
        "description": "Assign Ctrl+Shift+1 to “Scene 1” in OBS Settings > Hotkeys before use.",
        "iconId": "device-desktop"
      },
      {
        "name": "Scene 2",
        "keys": "Ctrl+Shift+2",
        "description": "Assign Ctrl+Shift+2 to “Scene 2” in OBS Settings > Hotkeys before use.",
        "iconId": "video"
      },
      {
        "name": "Scene 3",
        "keys": "Ctrl+Shift+3",
        "description": "Assign Ctrl+Shift+3 to “Scene 3” in OBS Settings > Hotkeys before use.",
        "iconId": "presentation"
      },
      {
        "name": "Screenshot",
        "keys": "Ctrl+Alt+F12",
        "description": "Assign Win+Shift+S to “Screenshot” in OBS Settings > Hotkeys before use.",
        "iconId": "camera",
        "macKeys": "Ctrl+Option+F12"
      },
      {
        "name": "Studio Mode",
        "keys": "Ctrl+Shift+S",
        "description": "Assign Ctrl+Shift+S to “Studio Mode” in OBS Settings > Hotkeys before use.",
        "iconId": "layout-columns"
      },
      {
        "name": "Mute Audio",
        "keys": "Ctrl+Shift+D",
        "description": "Assign Ctrl+Shift+D to “Mute Audio” in OBS Settings > Hotkeys before use.",
        "iconId": "volume-off"
      },
      {
        "name": "Virtual Cam",
        "keys": "Ctrl+Shift+V",
        "description": "Assign Ctrl+Shift+V to “Virtual Cam” in OBS Settings > Hotkeys before use.",
        "iconId": "video"
      }
    ],
    "dial": {
      "cw": {
        "name": "Volume Up",
        "keys": "Volume Up",
        "description": "Raises monitor volume.",
        "iconId": "volume"
      },
      "press": {
        "name": "Audio Mute",
        "keys": "Media Mute",
        "description": "Toggles audio mute.",
        "iconId": "volume-off"
      },
      "ccw": {
        "name": "Volume Down",
        "keys": "Volume Down",
        "description": "Lowers monitor volume.",
        "iconId": "volume-off"
      }
    }
  },
  {
    "id": "discord",
    "title": "Discord",
    "description": "Voice chat & gaming: mute mic, deafen, screen share, push to talk, and server switching on the dial.",
    "author": "Node",
    "hasPreview": true,
    "color": "#5865f2",
    "keys": [
      {
        "name": "Mute Mic",
        "keys": "Ctrl+Shift+M",
        "description": "Toggles microphone mute.",
        "iconId": "microphone-off",
        "macKeys": "Mod+Shift+M"
      },
      {
        "name": "Deafen",
        "keys": "Ctrl+Shift+D",
        "description": "Deafens audio output.",
        "iconId": "headphones-off",
        "macKeys": "Mod+Shift+D"
      },
      {
        "name": "Screen Share",
        "keys": "Ctrl+Shift+S",
        "description": "Example hotkey; assign the same binding to Screen Share in Discord Keybinds first.",
        "iconId": "screen-share",
        "macKeys": "Mod+Shift+S"
      },
      {
        "name": "Quick Switch",
        "keys": "Ctrl+K",
        "description": "Opens search & channel switcher.",
        "iconId": "search",
        "macKeys": "Mod+K"
      },
      {
        "name": "Toggle Video",
        "keys": "Ctrl+Shift+V",
        "description": "Example hotkey; assign the same binding to Toggle Video in Discord Keybinds first.",
        "iconId": "video-off",
        "macKeys": "Mod+Shift+V"
      },
      {
        "name": "Emoji Picker",
        "keys": "Ctrl+E",
        "description": "Opens emoji and gif selector.",
        "iconId": "mood-smile",
        "macKeys": "Mod+E"
      },
      {
        "name": "Search",
        "keys": "Ctrl+F",
        "description": "Searches channel messages.",
        "iconId": "search",
        "macKeys": "Mod+F"
      },
      {
        "name": "Settings",
        "keys": "Ctrl+,",
        "description": "Opens Discord user settings.",
        "iconId": "settings",
        "macKeys": "Mod+,"
      },
      {
        "name": "Push to Talk",
        "keys": "Ctrl+Shift+P",
        "description": "Example keybind; assign the same binding to Push to Talk in Discord settings first.",
        "iconId": "microphone",
        "macKeys": "Mod+Shift+P"
      }
    ],
    "dial": {
      "cw": {
        "name": "Next Server",
        "keys": "Alt+Down",
        "description": "Jumps to next server down.",
        "iconId": "player-skip-forward"
      },
      "press": {
        "name": "Mute Mic",
        "keys": "Mod+Shift+M",
        "description": "Toggles mic mute.",
        "iconId": "microphone-off"
      },
      "ccw": {
        "name": "Prev Server",
        "keys": "Alt+Up",
        "description": "Jumps to previous server up.",
        "iconId": "player-skip-back"
      }
    }
  },
  {
    "id": "spotify",
    "title": "Spotify",
    "description": "Music playback & queues: play, skip, shuffle, like song, and master audio gain on the dial.",
    "author": "Node",
    "hasPreview": true,
    "color": "#1db954",
    "keys": [
      {
        "name": "Play / Pause",
        "keys": "Space",
        "description": "Toggles music playback.",
        "iconId": "player-play"
      },
      {
        "name": "Next Track",
        "keys": "Down",
        "description": "Skips to next song.",
        "iconId": "player-skip-forward"
      },
      {
        "name": "Prev Track",
        "keys": "Up",
        "description": "Returns to previous song.",
        "iconId": "player-skip-back"
      },
      {
        "name": "Like Song",
        "keys": "Alt+Shift+B",
        "description": "Saves song to library.",
        "iconId": "heart"
      },
      {
        "name": "Shuffle",
        "keys": "Ctrl+S",
        "description": "Toggles shuffle mode.",
        "iconId": "arrows-split",
        "macKeys": "Alt+S"
      },
      {
        "name": "Repeat",
        "keys": "Ctrl+R",
        "description": "Toggles repeat mode.",
        "iconId": "refresh",
        "macKeys": "Alt+R"
      },
      {
        "name": "Search",
        "keys": "Ctrl+K",
        "description": "Focuses Spotify search bar.",
        "iconId": "search",
        "macKeys": "Mod+K"
      },
      {
        "name": "Queue",
        "keys": "Alt+Shift+Q",
        "description": "Opens upcoming play queue.",
        "iconId": "list"
      },
      {
        "name": "Mute Audio",
        "keys": "M",
        "description": "Mutes Spotify volume.",
        "iconId": "volume-off"
      }
    ],
    "dial": {
      "cw": {
        "name": "Volume Up",
        "keys": "Volume Up",
        "description": "Increases volume.",
        "iconId": "volume"
      },
      "press": {
        "name": "Play / Pause",
        "keys": "Media Play / Pause",
        "description": "Plays or pauses.",
        "iconId": "player-play"
      },
      "ccw": {
        "name": "Volume Down",
        "keys": "Volume Down",
        "description": "Decreases volume.",
        "iconId": "volume-off"
      }
    }
  },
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
