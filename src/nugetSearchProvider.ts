import axios from 'axios';
import * as vscode from 'vscode';

export interface NuGetPackage {
    id: string;
    version: string;
    description: string;
    authors: string[];
    projectUrl?: string;
    licenseUrl?: string;
    iconUrl?: string;
    tags: string[];
    totalDownloads?: number;
    verified?: boolean;
}

export class NuGetSearchProvider {
    private readonly baseUrl = 'https://api.nuget.org/v3-flatcontainer/';
    private readonly searchUrl = 'https://azuresearch-usnc.nuget.org/query';
    private readonly indexUrl = 'https://api.nuget.org/v3/index.json';

    async searchByMethod(methodName: string, cancellationToken?: vscode.CancellationToken): Promise<NuGetPackage[]> {
        try {
            // Search using multiple strategies
            const results = await Promise.all([
                this.searchByQuery(methodName, cancellationToken),
                this.searchByClassName(methodName, cancellationToken),
                this.searchByNamespace(methodName, cancellationToken)
            ]);

            // Combine and deduplicate results
            const combinedResults = new Map<string, NuGetPackage>();
            results.flat().forEach(pkg => {
                if (!combinedResults.has(pkg.id)) {
                    combinedResults.set(pkg.id, pkg);
                }
            });

            // Sort by relevance (downloads)
            return Array.from(combinedResults.values())
                .sort((a, b) => (b.totalDownloads || 0) - (a.totalDownloads || 0))
                .slice(0, this.getMaxResults());
        } catch (error) {
            console.error('Error searching NuGet packages:', error);
            throw error;
        }
    }

    private async searchByQuery(query: string, cancellationToken?: vscode.CancellationToken): Promise<NuGetPackage[]> {
        const params = {
            q: query,
            skip: 0,
            take: this.getMaxResults(),
            prerelease: false,
            semVerLevel: '2.0.0'
        };

        try {
            const response = await axios.get(this.searchUrl, {
                params,
                cancelToken: cancellationToken ? this.createAxiosCancelToken(cancellationToken) : undefined
            });

            if (response.data && response.data.data) {
                return response.data.data.map((item: any) => this.mapToPackage(item));
            }
            return [];
        } catch (error) {
            if (axios.isCancel(error)) {
                throw new Error('Search cancelled');
            }
            throw error;
        }
    }

    private async searchByClassName(methodName: string, cancellationToken?: vscode.CancellationToken): Promise<NuGetPackage[]> {
        // Try to find packages by common class patterns
        const classPatterns = [
            `${methodName}Client`,
            `${methodName}Service`,
            `${methodName}Helper`,
            `${methodName}Extensions`,
            `${methodName}Utils`
        ];

        const searchPromises = classPatterns.map(pattern => 
            this.searchByQuery(pattern, cancellationToken)
        );

        const results = await Promise.all(searchPromises);
        return results.flat();
    }

    private async searchByNamespace(methodName: string, cancellationToken?: vscode.CancellationToken): Promise<NuGetPackage[]> {
        // Search for common .NET namespaces that might contain the method
        const namespacePatterns = [
            `System ${methodName}`,
            `Microsoft ${methodName}`,
            `Extensions ${methodName}`,
            methodName
        ];

        const searchPromises = namespacePatterns.map(pattern => 
            this.searchByQuery(pattern, cancellationToken)
        );

        const results = await Promise.all(searchPromises);
        return results.flat();
    }

    private mapToPackage(item: any): NuGetPackage {
        return {
            id: item.id || '',
            version: item.version || item.versions?.[item.versions.length - 1]?.version || '',
            description: item.description || '',
            authors: item.authors || [],
            projectUrl: item.projectUrl,
            licenseUrl: item.licenseUrl,
            iconUrl: item.iconUrl,
            tags: item.tags || [],
            totalDownloads: item.totalDownloads || 0,
            verified: item.verified || false
        };
    }

    private createAxiosCancelToken(cancellationToken: vscode.CancellationToken): any {
        const source = axios.CancelToken.source();
        
        cancellationToken.onCancellationRequested(() => {
            source.cancel('Operation cancelled by user');
        });

        return source.token;
    }

    private getMaxResults(): number {
        const config = vscode.workspace.getConfiguration('whichnuget');
        return config.get<number>('maxResults', 20);
    }
}