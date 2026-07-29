import React, { useState, useCallback } from 'react';
import { Bookmark, CircleCheckBig, LoaderCircle, ScanSearch } from 'lucide-react';

// Types
interface BookmarkItem {
    id: string;
    url?: string;
    title: string;
    parentId?: string;
    children?: BookmarkItem[];
}

interface DuplicateGroup {
    url: string;
    bookmarks: BookmarkItem[];
}

interface LogEntry {
    id: string;
    timestamp: string;
    message: string;
    type: 'info' | 'success' | 'error' | 'warning';
}

interface ProgressState {
    current: number;
    total: number;
    percentage: number;
    action: string;
    isVisible: boolean;
}

interface Stats {
    totalBookmarks: number;
    duplicatesFound: number;
    duplicatesRemoved: number;
}

const DuplicateBookmarkRemover = () => {
    const [isRunning, setIsRunning] = useState(false);
    const [progress, setProgress] = useState<ProgressState>({
        current: 0,
        total: 100,
        percentage: 0,
        action: 'Ready to start...',
        isVisible: false
    });
    const [stats, setStats] = useState<Stats>({
        totalBookmarks: 0,
        duplicatesFound: 0,
        duplicatesRemoved: 0
    });
    const [logs, setLogs] = useState<LogEntry[]>([]);
    const [statusMessage, setStatusMessage] = useState({
        text: "Click \"Scan & Remove\" to find and remove duplicate bookmarks",
        type: 'info' as 'info' | 'success' | 'error',
        isVisible: true
    });
    const [completionMessage, setCompletionMessage] = useState({
        text: "",
        type: 'success' as 'success' | 'info',
        isVisible: false
    });

    const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

    const addLog = useCallback((message: string, type: LogEntry['type'] = 'info') => {
        const entry: LogEntry = {
            id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
            timestamp: new Date().toLocaleTimeString(),
            message,
            type
        };
        setLogs(prev => [...prev.slice(-49), entry]);
    }, []);

    const clearLogs = useCallback(() => {
        setLogs([]);
    }, []);

    const updateProgress = useCallback((current: number, total: number, action: string) => {
        const percentage = Math.round((current / total) * 100);
        setProgress({
            current,
            total,
            percentage,
            action,
            isVisible: true
        });
    }, []);

    /**
     * Normalize a URL to be used as a key in a Map.
     * The normalized URL is the origin, path, and query string sorted by key.
     * @param {string} url The URL to normalize.
     * @return {string} The normalized URL.
     */
    const normalizeUrl = (url: string): string => {
        try {
            const urlObj = new URL(url);
            let normalized = urlObj.origin + urlObj.pathname.replace(/\/$/, '');

            // Sort the query string parameters by key
            const searchParams = new URLSearchParams(urlObj.search);
            const sortedParams = Array.from(searchParams.entries()).sort((a, b) => a[0].localeCompare(b[0]));

            // If there are query string parameters, add them to the normalized URL
            if (sortedParams.length > 0) {
                normalized += '?' + new URLSearchParams(sortedParams).toString();
            }

            // Return the normalized URL in lowercase
            return normalized.toLowerCase();
        } catch {
            // If the URL is invalid, return it as is in lowercase
            return url.toLowerCase();
        }
    };

    /**
     * Get all bookmarks in the Chrome bookmarks tree.
     * @returns A promise that resolves with an array of all bookmarks.
     */
    const getAllBookmarks = (): Promise<BookmarkItem[]> => {
        return new Promise((resolve) => {
            chrome.bookmarks.getTree((bookmarkTree) => {
                const flatBookmarks: BookmarkItem[] = [];
                const flatten = (nodes: BookmarkItem[]) => {
                    nodes.forEach(node => {
                        if (node.url) {
                            // Only add nodes with URLs to the list
                            flatBookmarks.push(node);
                        }
                        if (node.children) {
                            // Recursively flatten the children
                            flatten(node.children);
                        }
                    });
                };

                // Flatten the top-level nodes
                flatten(bookmarkTree);

                // Resolve the promise with the flattened list of bookmarks
                resolve(flatBookmarks);
            });
        });
    };

    /**
     * Finds all duplicate bookmarks in the given list.
     * @param {BookmarkItem[]} bookmarks The list of bookmarks to search for duplicates.
     * @return {DuplicateGroup[]} A list of groups of duplicate bookmarks.
     */
    const findDuplicates = (bookmarks: BookmarkItem[]): DuplicateGroup[] => {
        const urlMap = new Map<string, BookmarkItem[]>();

        bookmarks.forEach(bookmark => {
            if (bookmark.url) {
                const normalizedUrl = normalizeUrl(bookmark.url);

                if (!urlMap.has(normalizedUrl)) {
                    urlMap.set(normalizedUrl, []);
                }

                urlMap.get(normalizedUrl)!.push(bookmark);
            }
        });

        const duplicateGroups: DuplicateGroup[] = [];
        urlMap.forEach((group, url) => {
            if (group.length > 1) {
                duplicateGroups.push({ url, bookmarks: group });
            }
        });

        return duplicateGroups;
    };

    const removeDuplicatesWithProgress = async (duplicateGroups: DuplicateGroup[]) => {
        const totalToRemove = duplicateGroups.reduce((sum, group) => sum + (group.bookmarks.length - 1), 0);
        let removedCount = 0;
        let currentProgress = 40;

        for (const group of duplicateGroups) {
            const [keep, ...toRemove] = group.bookmarks;

            addLog(`Found ${group.bookmarks.length} duplicates of: ${keep.title}`, 'info');
            addLog(`↳ Keeping: ${keep.title} (ID: ${keep.id})`, 'info');

            for (const bookmark of toRemove) {
                try {
                    await new Promise<void>((resolve) => {
                        chrome.bookmarks.remove(bookmark.id, () => {
                            resolve();
                        });
                    });

                    removedCount++;
                    currentProgress = 40 + (removedCount / totalToRemove) * 55;

                    updateProgress(
                        currentProgress,
                        100,
                        `Removing duplicates... (${removedCount}/${totalToRemove})`
                    );

                    addLog(`↳ Removed: ${bookmark.title} (ID: ${bookmark.id})`, 'success');

                    await sleep(50);

                } catch (error) {
                    addLog(`↳ Failed to remove: ${bookmark.title} - ${error}`, 'error');
                }
            }
        }

        setStats(prev => ({ ...prev, duplicatesRemoved: removedCount }));
    };

    // Progress Bar Component
    const ProgressBar = ({ progress }: { progress: ProgressState }) => {
        if (!progress.isVisible) return null;

        return (
            <div className="">
                <div className="mb-2 flex justify-between text-sm text-base-content/70">
                    <span>Progress</span>
                    <span>{progress.percentage}%</span>
                </div>
                <div className="h-3 w-full rounded-full bg-base-300">
                    <div
                        className="bg-gradient-to-r from-primary to-secondary h-3 rounded-full transition-all duration-300"
                        style={{ width: `${progress.percentage}%` }}
                    />
                </div>
                <div className="mt-1 text-xs text-base-content/60">{progress.action}</div>
            </div>
        );
    };

    // Stats Component
    const StatsDisplay = ({ stats, isVisible }: { stats: Stats; isVisible: boolean }) => {
        if (!isVisible) return null;

        return (
            <div className="mb-4 grid grid-cols-2 gap-4">
                <div className="rounded-lg bg-base-200 p-3 text-center">
                    <div className="text-2xl font-bold text-base-content">{stats.totalBookmarks}</div>
                    <div className="text-xs text-base-content/60">Total Bookmarks</div>
                </div>
                <div className="rounded-lg bg-error/15 p-3 text-center">
                    <div className="text-2xl font-bold text-red-600">{stats.duplicatesFound}</div>
                    <div className="text-xs text-error">Duplicates Found</div>
                </div>
            </div>
        );
    };

    // Log Entry Component
    const LogEntryItem = ({ entry }: { entry: LogEntry }) => {
        const getIcon = () => {
            switch (entry.type) {
                case 'success': return '✅';
                case 'error': return '❌';
                case 'warning': return '⚠️';
                case 'info': return '🔍';
                default: return 'ℹ️';
            }
        };

        return (
            <div className="mb-1 text-xs font-mono text-secondary">
                <span className="text-base-content/50">[{entry.timestamp}]</span> {getIcon()} {entry.message}
            </div>
        );
    };

    // Log Section Component
    const LogSection = ({ logs, isVisible }: {
        logs: LogEntry[];
        isVisible: boolean;
    }) => {
        if (!isVisible) return null;

        return (
            <div className="">
                <div className="flex justify-between items-center mb-2">
                    <h3 className="text-sm font-medium text-base-content/80">Removal Log</h3>
                </div>
                <div className="max-h-40 overflow-y-auto rounded-lg bg-base-200 p-3">
                    {logs.length === 0 ? (
                        <div className="text-xs text-base-content/45">No logs yet...</div>
                    ) : (
                        logs.map(entry => <LogEntryItem key={entry.id} entry={entry} />)
                    )}
                </div>
            </div>
        );
    };

    const StatusMessage = ({ message, type, isVisible }: {
        message: string;
        type: 'info' | 'success' | 'error';
        isVisible: boolean;
    }) => {
        if (!isVisible) return null;

        const baseClasses = "p-3 rounded-lg text-sm";
        const typeClasses = {
            info: "bg-info text-info-content",
            success: "bg-success text-success-content",
            error: "bg-error text-error-content"
        };

        return (
            <div className={`${baseClasses} ${typeClasses[type]}`}>
                <div className="flex items-center">
                    {type === 'success' && <CircleCheckBig />}
                    <span className={type === 'success' ? 'ml-2' : ''}>{message}</span>
                </div>
            </div>
        );
    };

    const startScanAndRemove = async () => {
        if (isRunning) return;

        try {
            setIsRunning(true);
            setStatusMessage({ text: "", type: 'info', isVisible: false });
            setCompletionMessage({ text: "", type: 'success', isVisible: false });
            clearLogs();

            updateProgress(0, 100, 'Fetching all bookmarks...');
            const allBookmarks = await getAllBookmarks();

            updateProgress(20, 100, 'Analyzing bookmarks...');
            await sleep(200);

            const duplicateGroups = findDuplicates(allBookmarks);
            const totalDuplicates = duplicateGroups.reduce((sum, group) => sum + (group.bookmarks.length - 1), 0);

            setStats({
                totalBookmarks: allBookmarks.length,
                duplicatesFound: totalDuplicates,
                duplicatesRemoved: 0
            });

            if (totalDuplicates === 0) {
                updateProgress(100, 100, 'No duplicates found!');
                setCompletionMessage({
                    text: 'No duplicate bookmarks found!',
                    type: 'info',
                    isVisible: true
                });
                addLog('Scan completed - No duplicates found', 'success');
                return;
            }

            await removeDuplicatesWithProgress(duplicateGroups);

            updateProgress(100, 100, 'Cleanup completed!');
            setCompletionMessage({
                text: `Successfully removed ${totalDuplicates} duplicate bookmarks!`,
                type: 'success',
                isVisible: true
            });
            addLog(`Cleanup completed - Removed ${totalDuplicates} duplicates`, 'success');

        } catch (error) {
            console.error('Error during scan and remove:', error);
            setStatusMessage({
                text: 'Error occurred during scan and remove',
                type: 'error',
                isVisible: true
            });
            addLog(`Error: ${error instanceof Error ? error.message : 'Unknown error'}`, 'error');
        } finally {
            setIsRunning(false);
        }
    };

    return (
        <>
            {/* Header */}
            <div className="flex items-center justify-center">
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" className="lucide lucide-bookmark-icon lucide-bookmark fill-primary"><path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z" /></svg>
                <h1 className="ml-2 text-xl font-bold text-base-content">Duplicate Bookmark Remover</h1>
            </div>

            {/* Status Message */}
            <StatusMessage
                message={statusMessage.text}
                type={statusMessage.type}
                isVisible={statusMessage.isVisible}
            />

            {/* Progress Bar */}
            <ProgressBar progress={progress} />

            {/* Stats */}
            <StatsDisplay stats={stats} isVisible={stats.totalBookmarks > 0} />

            {/* Main Action Button */}
            <button
                onClick={startScanAndRemove}
                disabled={isRunning}
                className="flex w-full items-center justify-center gap-2 bg-gradient-to-r from-primary to-secondary disabled:opacity-50 disabled:cursor-not-allowed text-white font-medium py-3 px-4 rounded-lg transition duration-200 transform focus:outline-none focus:ring-2 focus:ring-primary focus:ring-opacity-50 cursor-pointer"
            >
                {isRunning ? <LoaderCircle className="animate-spin" /> : <ScanSearch size={18} />}
                <span>{isRunning ? 'Processing...' : 'Scan & Remove Duplicates'}</span>
            </button>

            {/* Log Section */}
            <LogSection
                logs={logs}
                isVisible={logs.length > 0}
            />

            {/* Completion Message */}
            <StatusMessage
                message={completionMessage.text}
                type={completionMessage.type}
                isVisible={completionMessage.isVisible}
            />
        </>
    );
};

export default DuplicateBookmarkRemover;
