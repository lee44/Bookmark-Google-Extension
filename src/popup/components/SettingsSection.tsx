import React from 'react';
import type { BookmarkSettings } from '../../types/types';

interface SettingsSectionProps {
    settings: BookmarkSettings;
    onSettingsChange: (updates: Partial<BookmarkSettings>) => void;
}

const SettingsSection: React.FC<SettingsSectionProps> = ({ settings, onSettingsChange }) => {
    return (
        <div className="">
            <div className="form-group">
                <div className="checkbox-group">
                    <input
                        type="checkbox"
                        id="autoRename"
                        checked={settings.autoRename}
                        onChange={(e) => onSettingsChange({ autoRename: e.target.checked })}
                    />
                    <label htmlFor="autoRename">Auto-rename new bookmarks</label>
                </div>
            </div>

            <div className="form-group">
                <label htmlFor="renamePattern">Default Rename Pattern:</label>
                <input
                    type="text"
                    id="renamePattern"
                    value={settings.renamePattern}
                    onChange={(e) => onSettingsChange({ renamePattern: e.target.value })}
                    placeholder="e.g., {title} - {domain}"
                />
                <div className="help-text">
                    Available variables: {'{title}'}, {'{domain}'}, {'{url}'}
                </div>
            </div>
        </div>
    );
};

export default SettingsSection;