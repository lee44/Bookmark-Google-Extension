import { useState, useEffect } from 'react';
import { Search, Trash2 } from 'lucide-react';
import Button from '../ui/Button';

interface BookmarkNode {
    id: string;
    title: string;
    url?: string;
    children?: BookmarkNode[];
    parentId?: string;
}

const EmptyFolderRemover = () => {
    const [emptyFolders, setEmptyFolders] = useState<BookmarkNode[]>([]);
    const [isScanning, setIsScanning] = useState(false);
    const [isRemoving, setIsRemoving] = useState(false);
    const [removedCount, setRemovedCount] = useState(0);
    const [lastScanTime, setLastScanTime] = useState<string | null>(null);

    const scanForEmptyFolders = async () => {
        setIsScanning(true);
        try {
            const bookmarkTree = await chrome.bookmarks.getTree();
            const emptyFoldersList: BookmarkNode[] = [];

            const findEmptyFolders = (nodes: BookmarkNode[]) => {
                nodes.forEach(node => {
                    if (!node.url && node.children) {
                        // Check if folder is truly empty (no bookmarks or non-empty subfolders)
                        const hasBookmarks = node.children.some(child => child.url);
                        const hasNonEmptySubfolders = node.children.some(child =>
                            !child.url && child.children && child.children.length > 0
                        );

                        if (!hasBookmarks && !hasNonEmptySubfolders && node.children.length === 0 && node.title !== 'Other bookmarks') {
                            emptyFoldersList.push(node);
                        } else if (node.children.length > 0) {
                            findEmptyFolders(node.children);
                        }
                    }
                });
            };

            findEmptyFolders(bookmarkTree);
            setEmptyFolders(emptyFoldersList);
            setLastScanTime(new Date().toLocaleTimeString());
        } catch (error) {
            console.error('Error scanning bookmarks:', error);
        }
        setIsScanning(false);
    };

    const removeEmptyFolders = async () => {
        setIsRemoving(true);
        let removed = 0;

        try {
            // Sort by depth (deepest first) to avoid issues with parent-child relationships
            const sortedFolders = [...emptyFolders].sort((a, b) => {
                const aDepth = a.id.split('-').length;
                const bDepth = b.id.split('-').length;
                return bDepth - aDepth;
            });

            for (const folder of sortedFolders) {
                try {
                    await chrome.bookmarks.remove(folder.id);
                    removed++;
                } catch (error) {
                    console.error(`Error removing folder ${folder.title}:`, error);
                }
            }

            setRemovedCount(removed);
            setEmptyFolders([]);

            // Rescan after removal to catch any newly empty parent folders
            setTimeout(() => {
                scanForEmptyFolders();
            }, 500);
        } catch (error) {
            console.error('Error removing folders:', error);
        }
        setIsRemoving(false);
    };

    useEffect(() => {
        scanForEmptyFolders();
    }, []);

    return (
        <>
            <div className="flex items-center justify-center mb-4 gap-2">
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" className="lucide lucide-trash2-icon lucide-trash-2 fill-primary"><path d="M10 11v6" /><path d="M14 11v6" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" /><path d="M3 6h18" /><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /></svg>
                <h1 className="text-xl font-bold text-base-content">Empty Folder Remover</h1>
            </div>

            <div className="mb-4 rounded-lg bg-base-200 p-3">
                <div className="flex justify-between items-center mb-2">
                    <span className="text-sm font-medium text-base-content/80">Empty Folders Found:</span>
                    <span className="text-lg font-bold text-red-600">{emptyFolders.length}</span>
                </div>
                {lastScanTime && (
                    <div className="text-xs text-base-content/60">
                        Last scan: {lastScanTime}
                    </div>
                )}
            </div>

            <div className="space-y-3">
                <Button
                    onClick={scanForEmptyFolders}
                    disabled={isScanning}
                    className="btn-secondary w-full disabled:bg-base-300 disabled:text-base-content/50"
                    icon={!isScanning ? Search : undefined}
                >
                    {isScanning ? (
                        <>
                            <svg className="animate-spin -ml-1 mr-3 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                            </svg>
                            Scanning...
                        </>
                    ) : (
                        'Scan for Empty Folders'
                    )}
                </Button>

                <Button
                    onClick={removeEmptyFolders}
                    disabled={emptyFolders.length === 0 || isRemoving}
                    className="btn-primary w-full disabled:bg-base-300 disabled:text-base-content/50"
                    icon={!isRemoving ? Trash2 : undefined}
                >
                    {isRemoving ? (
                        <>
                            <svg className="animate-spin -ml-1 mr-3 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                            </svg>
                            Removing...
                        </>
                    ) : (
                        `Remove ${emptyFolders.length} Empty Folders`
                    )}
                </Button>
            </div>

            {removedCount > 0 && (
                <div className="mt-4 rounded-lg border border-success/30 bg-success/15 p-3">
                    <div className="flex items-center">
                        <svg className="w-5 h-5 text-green-600 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                        <span className="font-medium text-success">
                            Successfully removed {removedCount} empty folder{removedCount !== 1 ? 's' : ''}!
                        </span>
                    </div>
                </div>
            )}

            {emptyFolders.length > 0 && (
                <div className="mt-4">
                    <h3 className="mb-2 text-sm font-medium text-base-content/80">Empty folders to remove:</h3>
                    <div className="max-h-32 overflow-y-auto rounded-lg bg-base-200 p-2">
                        {emptyFolders.map((folder) => (
                            <div key={folder.id} className="border-b border-base-300 py-1 text-xs text-base-content/70 last:border-b-0">
                                📁 {folder.title || 'Untitled Folder'}
                            </div>
                        ))}
                    </div>
                </div>
            )}

            <div className="mt-4 text-center text-xs text-base-content/60">
                This only removes completely empty bookmark folders.
                Folders with bookmarks or non-empty subfolders are preserved.
            </div>
        </>



    );
};

export default EmptyFolderRemover;
