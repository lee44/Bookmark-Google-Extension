
interface RenameAllBookmarksProps {
    setOpenRenameAllBookmarks: React.Dispatch<React.SetStateAction<boolean>>;
    renameAllBookmarks: () => void;
}

const RenameAllBookmarks = ({ setOpenRenameAllBookmarks, renameAllBookmarks }: RenameAllBookmarksProps) => {
    return (

        <div className="flex flex-col gap-6">
            <h2 className="text-xl font-bold text-gray-800">Rename All Bookmarks</h2>
            <p className="text-black text-sm">Are you sure you want to rename all bookmarks?</p>
            <div className="flex gap-2">
                <button className="btn btn-secondary grow" onClick={() => setOpenRenameAllBookmarks(false)}>Cancel</button>
                <button className="btn btn-primary grow" onClick={() => { renameAllBookmarks(); setOpenRenameAllBookmarks(false); }}>Rename</button>
            </div>
        </div>
    )
}

export default RenameAllBookmarks