import type { PresetCatalogEntry } from './types';

export const CREATIVE_PRESETS: readonly PresetCatalogEntry[] = [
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
  }
];
