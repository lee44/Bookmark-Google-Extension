import React from 'react';
import { BookMarked, BrushCleaning, PencilRuler, Sparkles, Trash2 } from 'lucide-react';
import Button from '../ui/Button';

interface FooterProps {
    isLoading: boolean;
    setOpenRemoveEmptyFolders: React.Dispatch<React.SetStateAction<boolean>>;
    setOpenCleanFolders: React.Dispatch<React.SetStateAction<boolean>>;
    setOpenRemoveDuplicates: React.Dispatch<React.SetStateAction<boolean>>;
    setOpenRenameAll: React.Dispatch<React.SetStateAction<boolean>>;
    setOpenMaintenanceCenter: React.Dispatch<React.SetStateAction<boolean>>;
}

const Footer: React.FC<FooterProps> = ({
    isLoading,
    setOpenRemoveEmptyFolders,
    setOpenCleanFolders,
    setOpenRemoveDuplicates,
    setOpenRenameAll,
    setOpenMaintenanceCenter,
}) => {
    return (
        <div className="grid w-full grid-cols-1 gap-2 sm:grid-cols-2">
            <Button className="btn-primary w-full px-5 py-4 sm:col-span-2" icon={Sparkles} onClick={() => setOpenMaintenanceCenter(true)}>Open Maintenance Center</Button>
            <Button className="btn-primary w-full px-5 py-4" icon={Trash2} onClick={() => setOpenRemoveEmptyFolders((prev) => !prev)}>Remove Empty Folders</Button>
            <Button className="btn-secondary w-full px-5 py-4" icon={BookMarked} onClick={() => setOpenRemoveDuplicates((prev) => !prev)}>Remove Duplicate Bookmarks</Button>
            <Button className="btn-accent w-full px-5 py-4" icon={BrushCleaning} onClick={() => setOpenCleanFolders((prev) => !prev)}>Clean Folder</Button>
            <Button
                className="btn-neutral w-full px-5 py-4"
                icon={PencilRuler}
                onClick={() => !isLoading && setOpenRenameAll((prev) => !prev)}
            >
                {isLoading && <span className="loading loading-spinner"></span>}
                {isLoading ? 'Processing...' : 'Rename All Bookmarks'}
            </Button>
        </div>
    );
};

export default Footer;
