# Zen Split Pins

**Edge-like pinned sites panel for Zen Browser**

> This mod + extension combo brings Edge's right-side pinned sites functionality to Zen Browser, since Edge is removing this feature in upcoming patches.

## What is this?

Zen Split Pins is a two-part solution:

1. **Zen Mod (CSS)**: Styles and integrates the pins panel with Zen Browser's UI, including compact mode hover behavior
2. **Firefox Extension**: Provides the actual functionality - pins panel, context menus, split screen integration

## Features

- **Pins on the opposite side**: Just like Edge, your pinned sites appear on the right side (opposite to vertical tabs)
- **Compact mode support**: When Zen's compact mode is active, the pins panel hides and slides out on hover
- **Always visible**: When compact mode is off, pins are always visible
- **Context menus**: 
  - Right-click on any page → "📌 Pin page"
  - Right-click on a pin → "Unpin"
- **Split screen integration**: Open pins in Zen's split view mode
- **Drag & drop**: Reorder your pins
- **Active tab indicator**: See which pin is currently open

## Installation

### Step 1: Install the Zen Mod

1. Download the `[Mod] Zen Split Pins` folder
2. Copy the CSS into your Zen Browser's `userChrome.css` or install via Zen Mods store (when published)

### Step 2: Install the Extension

1. Open Zen Browser
2. Go to `about:debugging`
3. Click "This Zen" / "Load Temporary Add-on"
4. Select the `manifest.json` from the `ZenSplitPins-Extension` folder

**Note**: For permanent installation, you'll need to sign the extension or load it as a temporary add-on each time you restart Zen.

### Step 3: Enable the Sidebar

1. After installing the extension, click the pins icon in Zen's toolbar
2. The sidebar will open on the right side (opposite to your tabs)
3. Pin it to keep it always visible, or let it auto-hide in compact mode

## How to Use

### Pinning Pages

**Method 1 - Context Menu:**
1. Right-click anywhere on a webpage
2. Select "📌 Pin page"

**Method 2 - From Sidebar:**
1. Open the Pins sidebar
2. Click the `+` button to pin the current page

**Method 3 - Keyboard:**
- Use Zen's native pin tab feature (the extension will sync it)

### Unpinning

1. Right-click on any pin in the sidebar
2. Select "Unpin"

### Split Screen

1. Open a pin normally (click on it)
2. Click the split view button (⬌) in the sidebar footer
3. The pin will open in Zen's native split view mode

### Compact Mode

When Zen's compact mode is enabled (`zen.view.compact`):
- The pins panel auto-hides
- Move your mouse to the right edge to slide it out
- Move away to hide it again

When compact mode is disabled:
- Pins panel is always visible

## Customization

You can customize the appearance by editing CSS variables in the mod:

```css
:root {
  --zsp-sidebar-width: 48px;      /* Width of the pins panel */
  --zsp-sidebar-hover-width: 48px; /* Width on hover (compact mode) */
  --zsp-sidebar-gap: 4px;         /* Gap between pins */
  --zsp-sidebar-padding: 6px;     /* Panel padding */
}
```

## Files Structure

```
[Mod] Zen Split Pins/
├── chrome.css          # Zen Mod styles
├── theme.json          # Mod metadata
└── readme.md           # This file

ZenSplitPins-Extension/
├── manifest.json       # Extension manifest
├── background.js       # Background script (menus, storage)
├── sidebar/
│   ├── sidebar.html    # Sidebar panel HTML
│   ├── sidebar.css     # Sidebar styles
│   └── sidebar.js      # Sidebar logic
└── icons/
    └── icon.svg        # Extension icon
```

## Compatibility

- Zen Browser 1.0+
- Firefox-based browsers (for the extension)
- Works with both left and right vertical tabs

## Known Limitations

- The extension needs to be loaded as a temporary add-on unless signed
- Zen's native pinned tabs are hidden when using this (to avoid duplication)
- Split screen integration relies on Zen's internal APIs and may need updates

## Credits

Created by [KiKaraage](https://github.com/KiKaraage)
Inspired by Microsoft Edge's sidebar pins feature.
