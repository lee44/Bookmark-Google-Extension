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
                    <label htmlFor="autoRename" className="flex cursor-pointer items-center justify-center gap-2">
                        <input
                            className="toggle toggle-sm toggle-primary"
                            type="checkbox"
                            id="autoRename"
                            checked={settings.autoRename}
                            onChange={(e) => onSettingsChange({ autoRename: e.target.checked })}
                        />
                        <span className='text-sm font-semibold'>
                            Auto Rename: {settings.autoRename ? 'On' : 'Off'}
                        </span>
                    </label>
                    <ThemeSwitcher />
                </div>
            </div>

        </>
    );
};

export default Nav;
