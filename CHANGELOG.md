# Change Log

All notable changes to the "WhichNuget" extension will be documented in this file.

## [0.0.2] - 2025-08-12

### Added
- VS Code Activity Bar integration with dedicated Which NuGet sidebar panel
- Real-time search functionality in the results page with an embedded search bar
- "Open Which NuGet" command in the Command Palette for quick access
- Persistent search interface through the sidebar view
- Search history preserved during the session in the sidebar

### Improved
- User experience with multiple entry points for searching
- Results page now allows immediate new searches without navigating away
- Better integration with VS Code's native UI patterns

## [0.0.1] - 2025-08-10

### Added
- Initial release of WhichNuget
- Search NuGet packages by method name
- Context menu integration for selected text search
- Beautiful webview-based results display
- Three action buttons per package:
  - Copy install command to clipboard
  - Auto-detect and install package
  - Execute install command in terminal
- Smart search across method names, class names, and namespaces
- Configurable maximum search results
- Package metadata display (downloads, authors, tags, verification status)