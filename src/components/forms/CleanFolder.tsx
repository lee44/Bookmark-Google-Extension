import React, { useState, useEffect, type JSX } from 'react';

// Background script for the Chrome extension
// Import HMR client for development
if (process.env.NODE_ENV === 'development') {
    import('../../../scripts/hmr-client');
}

interface BookmarkFolder {
    id: string;
    title: string;
    children?: BookmarkFolder[];
}

const CleanFolderForm = () => {
    const [folders, setFolders] = useState<BookmarkFolder[]>([]);
    const [selectedFolder, setSelectedFolder] = useState<string>('');
    const [isDeleting, setIsDeleting] = useState(false);
    const [message, setMessage] = useState<string>('');
    const [messageType, setMessageType] = useState<'success' | 'error' | ''>('');

    useEffect(() => {
        loadBookmarkFolders();
    }, []);

    const loadBookmarkFolders = async () => {
        try {
            const bookmarkTree = await chrome.bookmarks.getTree();
            const folders = extractFolders(bookmarkTree);
            setFolders(folders);
        } catch (error) {
            console.error('Error loading bookmarks:', error);
            showMessage('Error loading bookmarks', 'error');
        }
    };

    const extractFolders = (nodes: chrome.bookmarks.BookmarkTreeNode[]): BookmarkFolder[] => {
        const folders: BookmarkFolder[] = [];

        for (const node of nodes) {
            if (!node.url) { // It's a folder
                const folder: BookmarkFolder = {
                    id: node.id,
                    title: node.title || 'Untitled Folder'
                };

                if (node.children) {
                    const subFolders = extractFolders(node.children);
                    if (subFolders.length > 0) {
                        folder.children = subFolders;
                    }
                }

                folders.push(folder);
            }
        }

        return folders;
    };

    const renderFolderOptions = (folders: BookmarkFolder[], depth = 0): JSX.Element[] => {
        const options: JSX.Element[] = [];

        for (const folder of folders) {
            const indent = '  '.repeat(depth);
            const prefix = depth > 0 ? '└─ ' : '';
            options.push(
                <option key={folder.id} value={folder.id} className="text-gray-900">
                    {indent}{prefix}{folder.title}
                </option>
            );

            if (folder.children) {
                options.push(...renderFolderOptions(folder.children, depth + 1));
            }
        }

        return options;
    };

    const handleDeleteBookmarks = async () => {
        if (!selectedFolder) {
            showMessage('Please select a folder', 'error');
            return;
        }

        setIsDeleting(true);
        setMessage('');

        try {
            const response = await new Promise<{ success: boolean; deletedCount?: number; error?: string }>((resolve) => {
                chrome.runtime.sendMessage(
                    { action: 'deleteBookmarksInFolder', folderId: selectedFolder },
                    resolve
                );
            });

            if (response.success) {
                showMessage(`Successfully deleted ${response.deletedCount} bookmarks`, 'success');
                // Reload the folders to reflect changes
                await loadBookmarkFolders();
                setSelectedFolder('');
            } else {
                showMessage(`Error: ${response.error}`, 'error');
            }
        } catch (error) {
            showMessage('Error deleting bookmarks', 'error');
            console.error('Error:', error);
        } finally {
            setIsDeleting(false);
        }
    };

    const showMessage = (msg: string, type: 'success' | 'error') => {
        setMessage(msg);
        setMessageType(type);
        setTimeout(() => {
            setMessage('');
            setMessageType('');
        }, 3000);
    };

    const getSelectedFolderName = () => {
        const findFolder = (folders: BookmarkFolder[], id: string): string | null => {
            for (const folder of folders) {
                if (folder.id === id) {
                    return folder.title;
                }
                if (folder.children) {
                    const found = findFolder(folder.children, id);
                    if (found) return found;
                }
            }
            return null;
        };

        return findFolder(folders, selectedFolder);
    };

    return (
        <div className="w-full flex flex-col gap-4">
            <div className="flex items-center gap-2 justify-center">
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" className="lucide lucide-trash2-icon lucide-trash-2 fill-primary"><path d="M10 11v6" /><path d="M14 11v6" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" /><path d="M3 6h18" /><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /></svg>
                <h1 className="text-xl font-bold text-gray-800">
                    Bookmark Folder Cleaner
                </h1>
            </div>

            <div className="space-y-4">
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                        Select a folder to clean:
                    </label>
                    <select
                        value={selectedFolder}
                        onChange={(e) => setSelectedFolder(e.target.value)}
                        className="cursor-pointer w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors bg-white text-gray-900 max-h-32 overflow-y-auto"
                    >
                        <option value="" className="text-gray-500">Choose a folder...</option>
                        {renderFolderOptions(folders)}
                    </select>
                </div>

                {selectedFolder && (
                    <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                        <div className="flex items-start gap-3">
                            <div className="flex-shrink-0 mt-0.5">
                                <svg className="w-5 h-5 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                                </svg>
                            </div>
                            <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium text-amber-800">
                                    Warning: Permanent Action
                                </p>
                                <p className="text-sm text-amber-700 mt-1">
                                    This will permanently delete all bookmarks in <span className="font-semibold">"{getSelectedFolderName()}"</span> and all its subfolders. This action cannot be undone.
                                </p>
                            </div>
                        </div>
                    </div>
                )}

                <button
                    onClick={handleDeleteBookmarks}
                    disabled={!selectedFolder || isDeleting}
                    className={`w-full p-3 rounded-lg font-medium text-white transition-all duration-200 ${selectedFolder && !isDeleting
                        ? 'bg-red-600 hover:bg-red-700 active:bg-red-800 transform hover:scale-[1.02] active:scale-[0.98]'
                        : 'bg-gray-400 cursor-not-allowed'
                        }`}
                >
                    {isDeleting ? (
                        <div className="flex items-center justify-center gap-2">
                            <svg className="w-5 h-5 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                            </svg>
                            Deleting...
                        </div>
                    ) : (
                        'Delete All Bookmarks in Folder'
                    )}
                </button>

                {message && (
                    <div className={`rounded-lg p-4 border ${messageType === 'success'
                        ? 'bg-green-50 border-green-200 text-green-800'
                        : 'bg-red-50 border-red-200 text-red-800'
                        }`}>
                        <div className="flex items-start gap-3">
                            <div className="flex-shrink-0 mt-0.5">
                                {messageType === 'success' ? (
                                    <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                    </svg>
                                ) : (
                                    <svg className="w-5 h-5 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                    </svg>
                                )}
                            </div>
                            <p className="text-sm font-medium">
                                {message}
                            </p>
                        </div>
                    </div>
                )}
            </div>
        </div>
    )
}


export default CleanFolderForm;