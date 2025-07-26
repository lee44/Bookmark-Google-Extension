import type { BookmarkSettings } from "../../types/types";
import ThemeSwitcher from "../ui/ThemeSwitcher";

interface NavProps {
    settings: BookmarkSettings;
    onSettingsChange: (updates: Partial<BookmarkSettings>) => void;
}

const Nav = ({ settings, onSettingsChange }: NavProps) => {
    return (
        <>
            <div className="navbar bg-base-100 shadow-sm px-4 flex justify-between items-center">
                <h1>Bookmark Manager</h1>
                <div className="flex gap-4">
                    <div className="flex gap-2 justify-center items-center">
                        <input
                            className="checkbox checkbox-primary"
                            type="checkbox"
                            id="autoRename"
                            checked={settings.autoRename}
                            onChange={(e) => onSettingsChange({ autoRename: e.target.checked })}
                        />
                        <label htmlFor="autoRename" className='text-base font-semibold'>Rename New Bookmarks</label>
                    </div>
                    <ThemeSwitcher />
                </div>
            </div>

        </>
    );
};

export default Nav;