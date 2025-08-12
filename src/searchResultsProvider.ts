import * as vscode from 'vscode';
import { NuGetPackage, NuGetSearchProvider } from './nugetSearchProvider';
import * as path from 'path';
import * as fs from 'fs';

export class SearchResultsProvider {
    private panel: vscode.WebviewPanel | undefined;
    private nugetSearchProvider: NuGetSearchProvider | undefined;

    setSearchProvider(provider: NuGetSearchProvider) {
        this.nugetSearchProvider = provider;
    }

    async showResults(methodName: string, packages: NuGetPackage[]) {
        // Create or reveal webview panel
        if (this.panel) {
            this.panel.reveal(vscode.ViewColumn.One);
        } else {
            this.panel = vscode.window.createWebviewPanel(
                'whichnugetResults',
                `WhichNuget: Results for "${methodName}"`,
                vscode.ViewColumn.One,
                {
                    enableScripts: true,
                    retainContextWhenHidden: true
                }
            );

            this.panel.onDidDispose(() => {
                this.panel = undefined;
            });
        }

        this.panel.title = `WhichNuget: Results for "${methodName}"`;
        this.panel.webview.html = this.getWebviewContent(methodName, packages);

        // Handle messages from the webview
        this.panel.webview.onDidReceiveMessage(
            async message => {
                switch (message.command) {
                    case 'install':
                        await this.installPackage(message.packageId, message.version);
                        break;
                    case 'copyInstallCommand':
                        await this.copyInstallCommand(message.packageId, message.version);
                        break;
                    case 'executeInstallCommand':
                        await this.executeInstallCommand(message.packageId, message.version);
                        break;
                    case 'openUrl':
                        vscode.env.openExternal(vscode.Uri.parse(message.url));
                        break;
                    case 'newSearch':
                        await this.performNewSearch(message.methodName);
                        break;
                }
            }
        );
    }

    private getWebviewContent(methodName: string, packages: NuGetPackage[]): string {
        const packageCards = packages.map(pkg => this.createPackageCard(pkg)).join('');

        return `<!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>WhichNuGet Results</title>
            <style>
                body {
                    font-family: var(--vscode-font-family);
                    padding: 20px;
                    color: var(--vscode-foreground);
                    background-color: var(--vscode-editor-background);
                }
                h1 {
                    color: var(--vscode-foreground);
                    border-bottom: 2px solid var(--vscode-panel-border);
                    padding-bottom: 10px;
                }
                .search-bar-container {
                    margin: 20px 0;
                    display: flex;
                    gap: 10px;
                }
                .search-input {
                    flex: 1;
                    padding: 8px 12px;
                    border: 1px solid var(--vscode-input-border);
                    background-color: var(--vscode-input-background);
                    color: var(--vscode-input-foreground);
                    border-radius: 4px;
                    font-size: 14px;
                }
                .search-input:focus {
                    outline: 1px solid var(--vscode-focusBorder);
                    border-color: var(--vscode-focusBorder);
                }
                .search-button {
                    padding: 8px 20px;
                    background-color: var(--vscode-button-background);
                    color: var(--vscode-button-foreground);
                    border: none;
                    border-radius: 4px;
                    cursor: pointer;
                    font-size: 14px;
                    transition: background-color 0.2s;
                }
                .search-button:hover {
                    background-color: var(--vscode-button-hoverBackground);
                }
                .search-button:disabled {
                    opacity: 0.5;
                    cursor: not-allowed;
                }
                .search-info {
                    margin-bottom: 20px;
                    padding: 10px;
                    background-color: var(--vscode-editor-inactiveSelectionBackground);
                    border-radius: 4px;
                }
                .package-grid {
                    display: grid;
                    gap: 15px;
                }
                .package-card {
                    border: 1px solid var(--vscode-panel-border);
                    border-radius: 6px;
                    padding: 15px;
                    background-color: var(--vscode-editor-background);
                    transition: all 0.3s ease;
                }
                .package-card:hover {
                    border-color: var(--vscode-focusBorder);
                    box-shadow: 0 2px 8px rgba(0,0,0,0.1);
                }
                .package-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: start;
                    margin-bottom: 10px;
                }
                .package-title {
                    font-size: 1.2em;
                    font-weight: bold;
                    color: var(--vscode-textLink-foreground);
                    text-decoration: none;
                    cursor: pointer;
                }
                .package-title:hover {
                    text-decoration: underline;
                }
                .package-version {
                    font-size: 0.9em;
                    color: var(--vscode-descriptionForeground);
                    background-color: var(--vscode-badge-background);
                    color: var(--vscode-badge-foreground);
                    padding: 2px 6px;
                    border-radius: 3px;
                }
                .package-description {
                    margin: 10px 0;
                    color: var(--vscode-descriptionForeground);
                    line-height: 1.4;
                }
                .package-meta {
                    display: flex;
                    gap: 15px;
                    margin: 10px 0;
                    font-size: 0.9em;
                    color: var(--vscode-descriptionForeground);
                }
                .package-meta-item {
                    display: flex;
                    align-items: center;
                    gap: 5px;
                }
                .package-actions {
                    display: flex;
                    gap: 10px;
                    margin-top: 15px;
                }
                button {
                    background-color: var(--vscode-button-background);
                    color: var(--vscode-button-foreground);
                    border: none;
                    padding: 6px 12px;
                    border-radius: 4px;
                    cursor: pointer;
                    font-size: 0.9em;
                    transition: background-color 0.2s;
                }
                button:hover {
                    background-color: var(--vscode-button-hoverBackground);
                }
                button.secondary {
                    background-color: var(--vscode-button-secondaryBackground);
                    color: var(--vscode-button-secondaryForeground);
                }
                button.secondary:hover {
                    background-color: var(--vscode-button-secondaryHoverBackground);
                }
                button.primary {
                    background-color: var(--vscode-testing-runAction);
                    color: var(--vscode-button-foreground);
                }
                button.primary:hover {
                    background-color: var(--vscode-testing-iconPassed);
                }
                .verified-badge {
                    color: var(--vscode-charts-green);
                    font-size: 0.9em;
                }
                .icon {
                    width: 16px;
                    height: 16px;
                    vertical-align: middle;
                }
                .no-results {
                    text-align: center;
                    padding: 40px;
                    color: var(--vscode-descriptionForeground);
                }
                .tags {
                    display: flex;
                    flex-wrap: wrap;
                    gap: 5px;
                    margin-top: 10px;
                }
                .tag {
                    background-color: var(--vscode-badge-background);
                    color: var(--vscode-badge-foreground);
                    padding: 2px 8px;
                    border-radius: 10px;
                    font-size: 0.85em;
                }
            </style>
        </head>
        <body>
            <h1>🔍 WhichNuget Search Results</h1>
            
            <div class="search-bar-container">
                <input 
                    type="text" 
                    class="search-input" 
                    id="searchInput" 
                    placeholder="Search for another method..." 
                    value="${methodName}"
                />
                <button class="search-button" id="searchBtn" onclick="performSearch()">
                    Search
                </button>
            </div>
            
            <div class="search-info">
                <strong>Method searched:</strong> "${methodName}"<br>
                <strong>Packages found:</strong> ${packages.length}
            </div>
            <div id="resultsContainer" class="package-grid">
                ${packageCards || '<div class="no-results">No packages found</div>'}
            </div>
            <script>
                const vscode = acquireVsCodeApi();
                let isSearching = false;
                
                function performSearch() {
                    const searchInput = document.getElementById('searchInput');
                    const searchBtn = document.getElementById('searchBtn');
                    const methodName = searchInput.value.trim();
                    
                    if (!methodName || isSearching) {
                        return;
                    }
                    
                    isSearching = true;
                    searchBtn.disabled = true;
                    searchBtn.textContent = 'Searching...';
                    
                    vscode.postMessage({
                        command: 'newSearch',
                        methodName: methodName
                    });
                }
                
                // Allow Enter key to trigger search
                document.getElementById('searchInput').addEventListener('keypress', function(e) {
                    if (e.key === 'Enter') {
                        performSearch();
                    }
                });
                
                function installPackage(packageId, version) {
                    vscode.postMessage({
                        command: 'install',
                        packageId: packageId,
                        version: version
                    });
                }
                
                function copyInstallCommand(packageId, version) {
                    vscode.postMessage({
                        command: 'copyInstallCommand',
                        packageId: packageId,
                        version: version
                    });
                }
                
                function executeInstallCommand(packageId, version) {
                    vscode.postMessage({
                        command: 'executeInstallCommand',
                        packageId: packageId,
                        version: version
                    });
                }
                
                function openUrl(url) {
                    vscode.postMessage({
                        command: 'openUrl',
                        url: url
                    });
                }
            </script>
        </body>
        </html>`;
    }

    private createPackageCard(pkg: NuGetPackage): string {
        const downloads = pkg.totalDownloads ? 
            `<div class="package-meta-item">
                📥 ${this.formatNumber(pkg.totalDownloads)} downloads
            </div>` : '';
        
        const verified = pkg.verified ? 
            '<span class="verified-badge">✓ Verified</span>' : '';

        const tags = pkg.tags && pkg.tags.length > 0 ? 
            `<div class="tags">
                ${pkg.tags.slice(0, 5).map(tag => `<span class="tag">${tag}</span>`).join('')}
            </div>` : '';

        const projectUrl = pkg.projectUrl ? 
            `onclick="openUrl('${pkg.projectUrl}')"` : '';

        return `
            <div class="package-card">
                <div class="package-header">
                    <div>
                        <a class="package-title" ${projectUrl}>
                            ${pkg.id}
                        </a>
                        ${verified}
                    </div>
                    <span class="package-version">v${pkg.version}</span>
                </div>
                <div class="package-description">
                    ${pkg.description || 'No description available'}
                </div>
                <div class="package-meta">
                    ${downloads}
                    <div class="package-meta-item">
                        👤 ${pkg.authors?.join(', ') || 'Unknown'}
                    </div>
                </div>
                ${tags}
                <div class="package-actions">
                    <button onclick="copyInstallCommand('${pkg.id}', '${pkg.version}')">
                        📋 Copy Install Command
                    </button>
                    <button class="secondary" onclick="installPackage('${pkg.id}', '${pkg.version}')">
                        ⬇️ Install Package
                    </button>
                    <button class="primary" onclick="executeInstallCommand('${pkg.id}', '${pkg.version}')">
                        ▶️ Execute in Terminal
                    </button>
                </div>
            </div>
        `;
    }

    private formatNumber(num: number): string {
        if (num >= 1000000) {
            return (num / 1000000).toFixed(1) + 'M';
        } else if (num >= 1000) {
            return (num / 1000).toFixed(1) + 'K';
        }
        return num.toString();
    }

    private async installPackage(packageId: string, version: string) {
        // Try to detect project type and install accordingly
        const workspaceFolders = vscode.workspace.workspaceFolders;
        if (!workspaceFolders) {
            vscode.window.showErrorMessage('No workspace folder open');
            return;
        }

        const rootPath = workspaceFolders[0].uri.fsPath;
        
        // Check for .csproj files
        const csprojFiles = await vscode.workspace.findFiles('**/*.csproj', '**/node_modules/**', 1);
        
        if (csprojFiles.length > 0) {
            // .NET project - use dotnet add package
            const terminal = vscode.window.createTerminal('WhichNuget Install');
            terminal.show();
            terminal.sendText(`dotnet add package ${packageId} --version ${version}`);
            vscode.window.showInformationMessage(`Installing ${packageId} v${version}...`);
        } else {
            // Show install command for user to run manually
            const installCmd = `dotnet add package ${packageId} --version ${version}`;
            vscode.window.showInformationMessage(
                `To install: ${installCmd}`,
                'Copy Command'
            ).then(selection => {
                if (selection === 'Copy Command') {
                    vscode.env.clipboard.writeText(installCmd);
                }
            });
        }
    }

    private async copyInstallCommand(packageId: string, version: string) {
        const installCmd = `dotnet add package ${packageId} --version ${version}`;
        await vscode.env.clipboard.writeText(installCmd);
        vscode.window.showInformationMessage(`Install command copied to clipboard: ${installCmd}`);
    }

    private async executeInstallCommand(packageId: string, version: string) {
        const workspaceFolders = vscode.workspace.workspaceFolders;
        if (!workspaceFolders) {
            vscode.window.showErrorMessage('No workspace folder open');
            return;
        }

        // Create or reuse a terminal for WhichNuget
        let terminal = vscode.window.terminals.find(t => t.name === 'WhichNuget');
        if (!terminal) {
            terminal = vscode.window.createTerminal('WhichNuget');
        }

        // Show the terminal and execute the command
        terminal.show();
        
        const installCmd = `dotnet add package ${packageId} --version ${version}`;
        terminal.sendText(installCmd);
        
        vscode.window.showInformationMessage(`Executing: ${installCmd}`);
    }

    private async performNewSearch(methodName: string) {
        if (!this.nugetSearchProvider) {
            vscode.window.showErrorMessage('Search provider not initialized');
            return;
        }

        try {
            await vscode.window.withProgress({
                location: vscode.ProgressLocation.Notification,
                title: `Searching NuGet packages for method: ${methodName}`,
                cancellable: true
            }, async (progress, token) => {
                progress.report({ increment: 0 });

                const results = await this.nugetSearchProvider!.searchByMethod(methodName, token);
                
                if (results.length === 0) {
                    vscode.window.showInformationMessage(`No NuGet packages found containing method: ${methodName}`);
                    // Update the webview to show no results
                    if (this.panel) {
                        this.panel.title = `WhichNuget: Results for "${methodName}"`;
                        this.panel.webview.html = this.getWebviewContent(methodName, []);
                    }
                    return;
                }

                progress.report({ increment: 100 });
                
                // Update the existing panel with new results
                if (this.panel) {
                    this.panel.title = `WhichNuget: Results for "${methodName}"`;
                    this.panel.webview.html = this.getWebviewContent(methodName, results);
                }
            });
        } catch (error) {
            vscode.window.showErrorMessage(`Error searching for method: ${error}`);
        }
    }
}