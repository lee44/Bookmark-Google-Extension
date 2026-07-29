
import { PencilRuler, X } from 'lucide-react'
import Button from '../ui/Button'

interface RenameAllBookmarksProps {
    setOpenRenameAllBookmarks: React.Dispatch<React.SetStateAction<boolean>>;
    renameAllBookmarks: () => void;
}

const RenameAllBookmarks = ({ setOpenRenameAllBookmarks, renameAllBookmarks }: RenameAllBookmarksProps) => {
    return (

        <div className="flex flex-col gap-6">
            <h2 className="text-xl font-bold text-base-content">Rename All Bookmarks</h2>
            <p className="text-sm text-base-content/80">Are you sure you want to rename all bookmarks?</p>
            <div className="flex gap-2">
                <Button className="btn-secondary grow" icon={X} onClick={() => setOpenRenameAllBookmarks(false)}>Cancel</Button>
                <Button className="btn-primary grow" icon={PencilRuler} onClick={() => { renameAllBookmarks(); setOpenRenameAllBookmarks(false); }}>Rename</Button>
            </div>
        </div>
    )
}

export default RenameAllBookmarks
