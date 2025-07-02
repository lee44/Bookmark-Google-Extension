import React from 'react';

interface ActionsSectionProps {
    onRenameAll: () => void;
    onSaveSettings: () => void;
    isLoading: boolean;
}

const ActionsSection: React.FC<ActionsSectionProps> = ({
    onRenameAll,
    onSaveSettings,
    isLoading
}) => {
    return (
        <div className="w-full flex flex-col gap-2">
            <button
                className="btn-primary w-full"
                onClick={onRenameAll}
                disabled={isLoading}
            >
                {isLoading ? 'Processing...' : 'Rename All Existing Bookmarks'}
            </button>

            <button
                className="btn-secondary w-full"
                onClick={onSaveSettings}
            >
                Save Settings
            </button>
        </div>
    );
};

export default ActionsSection;