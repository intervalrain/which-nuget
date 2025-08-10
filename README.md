# WhichNuget

Find which NuGet package contains the method you need! A VS Code extension that helps .NET developers quickly discover NuGet packages by searching for method names.

## Features

- 🔍 **Search by Method Name**: Enter any method name to find NuGet packages that contain it
- 🖱️ **Context Menu Search**: Right-click on selected text to search for packages
- 📦 **Smart Search**: Searches across method names, class names, and namespaces
- 💻 **Beautiful Results**: Clean, organized display of search results with package information
- ⚡ **Quick Actions**: Copy install commands or execute them directly in the terminal

## Usage

### Search by Input
1. Open Command Palette (`Ctrl+Shift+P` or `Cmd+Shift+P`)
2. Type "WhichNuget: Search by Method Name"
3. Enter the method name you're looking for
4. View results in the results panel

### Search Selected Text
1. Select a method name in your code
2. Right-click to open context menu
3. Choose "WhichNuget: Search for Selected Method"
4. View results in the results panel

### Install Packages
From the search results, you can:
- 📋 **Copy Install Command**: Copy the `dotnet add package` command to clipboard
- ⬇️ **Install Package**: Auto-detect project type and install
- ▶️ **Execute in Terminal**: Run the install command directly in VS Code terminal

## Example Searches

- `GetAsync` - Find HTTP client packages
- `Parse` - Find parsing libraries
- `ToJson` - Find JSON serialization packages
- `SendAsync` - Find messaging/HTTP packages
- `LogInformation` - Find logging packages

## Requirements

- VS Code 1.74.0 or higher
- .NET SDK (for package installation features)

## Extension Settings

This extension contributes the following settings:

* `whichnuget.maxResults`: Maximum number of search results to display (default: 20)

## Screenshots

### Search Results
The extension displays package information including:
- Package name and version
- Description
- Download count
- Authors
- Tags
- Verification status

### Quick Actions
Each package has three action buttons for easy installation.

## Known Issues

- Search results are limited to packages indexed by NuGet.org
- Some packages may not be found if they don't have proper metadata

## Release Notes

### 0.0.1

Initial release of WhichNuget:
- Basic method search functionality
- Context menu integration
- Terminal execution of install commands
- Beautiful results display

## Contributing

Found a bug or have a feature request? Please open an issue on [GitHub](https://github.com/your-username/which-nuget/issues).

## License

MIT

---

**Enjoy finding your NuGet packages faster!** 🚀