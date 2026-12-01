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
            <Button className="btn-primary h-auto min-h-12 w-full whitespace-normal px-5 py-4 text-center leading-tight sm:col-span-2" icon={Sparkles} iconClassName="size-5" onClick={() => setOpenMaintenanceCenter(true)}>Open Maintenance Center</Button>
            <Button className="btn-primary h-auto min-h-12 w-full whitespace-normal px-5 py-4 text-center leading-tight" icon={Trash2} iconClassName="size-5" onClick={() => setOpenRemoveEmptyFolders((prev) => !prev)}>Remove Empty Folders</Button>
            <Button className="btn-secondary h-auto min-h-12 w-full whitespace-normal px-5 py-4 text-center leading-tight" icon={BookMarked} iconClassName="size-5" onClick={() => setOpenRemoveDuplicates((prev) => !prev)}>Remove Duplicate Bookmarks</Button>
            <Button className="btn-accent h-auto min-h-12 w-full whitespace-normal px-5 py-4 text-center leading-tight" icon={BrushCleaning} iconClassName="size-5" onClick={() => setOpenCleanFolders((prev) => !prev)}>Clean Folder</Button>
            <Button
                className="btn-neutral h-auto min-h-12 w-full whitespace-normal px-5 py-4 text-center leading-tight"
                icon={PencilRuler}
                iconClassName="size-5"
                onClick={() => !isLoading && setOpenRenameAll((prev) => !prev)}
            >
                {isLoading && <span className="loading loading-spinner"></span>}
                {isLoading ? 'Processing...' : 'Rename All Bookmarks'}
            </Button>
        </div>
    );
};

export default Footer;
