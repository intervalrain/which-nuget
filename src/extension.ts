import * as vscode from 'vscode';
import { NuGetSearchProvider } from './nugetSearchProvider';
import { SearchResultsProvider } from './searchResultsProvider';

export function activate(context: vscode.ExtensionContext) {
    console.log('WhichNuget is now active!');

    const nugetSearchProvider = new NuGetSearchProvider();
    const searchResultsProvider = new SearchResultsProvider();
    searchResultsProvider.setSearchProvider(nugetSearchProvider);

    // Command to search for a method by input
    let searchMethodCommand = vscode.commands.registerCommand('whichnuget.searchMethod', async () => {
        const methodName = await vscode.window.showInputBox({
            prompt: 'Enter the method name to search for',
            placeHolder: 'e.g., GetAsync, ToString, Parse'
        });

        if (methodName) {
            await searchAndShowResults(methodName, nugetSearchProvider, searchResultsProvider);
        }
    });

    // Command to search for selected text
    let searchSelectedMethodCommand = vscode.commands.registerCommand('whichnuget.searchSelectedMethod', async () => {
        const editor = vscode.window.activeTextEditor;
        if (!editor) {
            vscode.window.showErrorMessage('No active editor found');
            return;
        }

        const selection = editor.selection;
        const methodName = editor.document.getText(selection);

        if (!methodName) {
            vscode.window.showWarningMessage('Please select a method name first');
            return;
        }

        await searchAndShowResults(methodName, nugetSearchProvider, searchResultsProvider);
    });

    // Command to open the Which NuGet search
    let openSearchCommand = vscode.commands.registerCommand('whichnuget.openSearch', async () => {
        const methodName = await vscode.window.showInputBox({
            prompt: 'Enter the method name to search for',
            placeHolder: 'e.g., GetAsync, ToString, Parse'
        });

        if (methodName) {
            await searchAndShowResults(methodName, nugetSearchProvider, searchResultsProvider);
        }
    });

    context.subscriptions.push(searchMethodCommand);
    context.subscriptions.push(searchSelectedMethodCommand);
    context.subscriptions.push(openSearchCommand);
}

async function searchAndShowResults(
    methodName: string,
    searchProvider: NuGetSearchProvider,
    resultsProvider: SearchResultsProvider
) {
    try {
        await vscode.window.withProgress({
            location: vscode.ProgressLocation.Notification,
            title: `Searching NuGet packages for method: ${methodName}`,
            cancellable: true
        }, async (progress, token) => {
            progress.report({ increment: 0 });

            const results = await searchProvider.searchByMethod(methodName, token);
            
            if (results.length === 0) {
                vscode.window.showInformationMessage(`No NuGet packages found containing method: ${methodName}`);
                return;
            }

            progress.report({ increment: 100 });
            await resultsProvider.showResults(methodName, results);
        });
    } catch (error) {
        vscode.window.showErrorMessage(`Error searching for method: ${error}`);
    }
}

export function deactivate() {}