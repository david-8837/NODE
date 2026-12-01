import type { PresetCatalogEntry } from './types';

export const PRODUCTIVITY_PRESETS: readonly PresetCatalogEntry[] = [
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
  }
];
