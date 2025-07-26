import React from 'react';
import Button from '../ui/Button';

interface FooterProps {
    isLoading: boolean;
    setOpenRemoveEmptyFolders: React.Dispatch<React.SetStateAction<boolean>>;
    setOpenCleanFolders: React.Dispatch<React.SetStateAction<boolean>>;
    setOpenRemoveDuplicates: React.Dispatch<React.SetStateAction<boolean>>;
    setOpenRenameAll: React.Dispatch<React.SetStateAction<boolean>>;
    onSaveSettings: () => void;
}

const Footer: React.FC<FooterProps> = ({
    isLoading,
    setOpenRemoveEmptyFolders,
    setOpenCleanFolders,
    setOpenRemoveDuplicates,
    setOpenRenameAll,
    onSaveSettings,
}) => {
    return (
        <div className="w-full flex justify-end gap-2">
            <Button className="btn-primary" onClick={() => setOpenRemoveEmptyFolders((prev) => !prev)}>Remove Empty Folders</Button>
            <Button className="btn-secondary" onClick={() => setOpenRemoveDuplicates((prev) => !prev)}>Remove Duplicate Bookmarks</Button>
            <Button className="btn-accent" onClick={() => setOpenCleanFolders((prev) => !prev)}>Clean Folder</Button>
            <Button
                className="btn-neutral"
                onClick={() => setOpenRenameAll((prev) => !prev)}
                disabled={isLoading}>
                {isLoading && <span className="loading loading-spinner"></span>}
                {isLoading ? 'Processing...' : 'Rename All Bookmarks'}
            </Button>
            <Button
                className="btn-primary"
                onClick={onSaveSettings}>Save Settings
            </Button>
        </div>
    );
};

export default Footer;