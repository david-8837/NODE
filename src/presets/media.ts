import type { PresetCatalogEntry } from './types';

export const MEDIA_PRESETS: readonly PresetCatalogEntry[] = [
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
    "id": "youtube",
    "title": "YouTube",
    "description": "YouTube playback, seeking, captions, and view mode controls.",
    "author": "Node",
    "hasPreview": true,
    "color": "#ff0000",
    "keys": [
      {
        "name": "Prev Video",
        "keys": "Shift+P",
        "description": "Previous video in playlist or queue (Shift+P).",
        "iconId": "player-track-prev"
      },
      {
        "name": "Play / Pause",
        "keys": "K",
        "description": "Toggle play/pause (k).",
        "iconId": "player-play"
      },
      {
        "name": "Next Video",
        "keys": "Shift+N",
        "description": "Next video in playlist or queue (Shift+N).",
        "iconId": "player-track-next"
      },
      {
        "name": "Rewind 10s",
        "keys": "J",
        "description": "Rewind 10 seconds (j).",
        "iconId": "rewind-backward-10"
      },
      {
        "name": "Captions",
        "keys": "C",
        "description": "Toggle subtitles and closed captions on/off (c).",
        "iconId": "subtitles"
      },
      {
        "name": "Forward 10s",
        "keys": "L",
        "description": "Fast forward 10 seconds (l).",
        "iconId": "rewind-forward-10"
      },
      {
        "name": "Miniplayer",
        "keys": "I",
        "description": "Toggle miniplayer (i).",
        "iconId": "picture-in-picture"
      },
      {
        "name": "Theatre",
        "keys": "T",
        "description": "Toggle theatre mode (t).",
        "iconId": "layout-columns"
      },
      {
        "name": "Fullscreen",
        "keys": "F",
        "description": "Toggle full screen (f).",
        "iconId": "maximize"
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
        "name": "Toggle Mute",
        "keys": "M",
        "description": "Toggle mute (m).",
        "iconId": "volume-off"
      },
      "ccw": {
        "name": "Volume Down",
        "keys": "Volume Down",
        "description": "Decreases volume.",
        "iconId": "volume-off"
      }
    }
  }
];
