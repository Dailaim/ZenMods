# Zen Split Pins - Firefox Extension

Companion extension for the Zen Split Pins mod. Provides the actual pins functionality for Zen Browser.

## Features

- **Pins panel**: Sidebar panel showing all your pinned sites
- **Context menus**: Right-click to pin/unpin pages
- **Split screen**: Integration with Zen's split view
- **Drag & drop**: Reorder pins
- **Auto-sync**: Updates when you pin/unpin native tabs

## Installation

### Temporary Load (Development)

1. Open Zen Browser
2. Navigate to `about:debugging`
3. Click "This Zen" (or "This Firefox")
4. Click "Load Temporary Add-on"
5. Select the `manifest.json` file in this folder

### Permanent Install

For permanent installation, the extension needs to be signed by Mozilla or installed via Zen's extension store (when available).

## Development

### File Structure

```
ZenSplitPins-Extension/
├── manifest.json          # Extension manifest (Manifest V2)
├── background.js          # Background script
├── sidebar/
│   ├── sidebar.html      # Sidebar panel markup
│   ├── sidebar.css       # Sidebar styles
│   └── sidebar.js        # Sidebar logic
└── icons/
    └── icon.svg          # Extension icon
```

### Architecture

**Background Script (`background.js`)**:
- Creates context menu items
- Manages pin storage (browser.storage.local)
- Handles pin/unpin logic
- Communicates with sidebar

**Sidebar (`sidebar/`)**:
- Displays list of pins
- Handles user interactions (click, drag, context menu)
- Opens pins in tabs or split view
- Syncs with background script

### APIs Used

- `browser.tabs` - Tab management
- `browser.storage` - Persistent storage
- `browser.contextMenus` - Context menus
- `browser.sidebarAction` - Sidebar panel
- `browser.runtime` - Messaging between components

## Building

No build step required. This is a vanilla JavaScript extension.

To package for distribution:
```bash
zip -r zensplitpins.zip manifest.json background.js sidebar/ icons/
```

## License

MIT - See parent repository for details.
