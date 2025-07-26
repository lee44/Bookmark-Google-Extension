import React, { useState, useEffect } from 'react';
import type { BookmarkSettings, CustomRule, RenameAllResponse } from './types/types';
import CustomRulesSection from './components/CustomRules/CustomRulesSection';
import defaultRules from './test/defaultRules';
import CleanFolderForm from './components/forms/CleanFolder';
import RenameAllBookmarksForm from './components/forms/RenameAll';
import Footer from './components/layout/Footer';
import Nav from './components/layout/Nav';
import DuplicateRemover from './components/forms/DuplicateRemover';
import EmptyFolderRemover from './components/forms/EmptyFolderRemover';
import Modal from './components/ui/Modal';
import StatusMessage from './components/ui/StatusMessage';

// Background script for the Chrome extension
// Import HMR client for development
if (import.meta.env.MODE === 'development') {
  import('../scripts/hmr-client');
}

const App: React.FC = () => {
  const [showStatusMessage, setShowStatusMessage] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [openRemoveDuplicates, setOpenRemoveDuplicates] = useState(false);
  const [openRemoveEmptyFolders, setOpenRemoveEmptyFolders] = useState(false);
  const [openCleanFolders, setOpenCleanFolders] = React.useState(false);
  const [openRenameAll, setOpenRenameAll] = useState(false);
  const [settings, setSettings] = useState<BookmarkSettings>({
    autoRename: true,
    renamePattern: '{title}',
    customRules: []
  });
  const [statusMessage, setStatusMessage] = useState<{
    message: string;
    type: 'success' | 'error';
  } | null>(null);

  const loadSettings = async () => {
    try {
      const result = await chrome.storage.sync.get(['autoRename', 'renamePattern', 'customRules']);
      setSettings({
        autoRename: result.autoRename ?? true,
        renamePattern: '{title}',
        customRules: import.meta.env.MODE === 'development' ? defaultRules : result.customRules
      });
    } catch (error) {
      showStatus('Error loading settings: ' + (error as Error).message, 'error');
    }
  };

  const saveSettings = async () => {
    try {
      if (!settings.renamePattern.trim()) {
        showStatus('Please enter a rename pattern', 'error');
        return;
      }

      await chrome.storage.sync.set({
        autoRename: settings.autoRename,
        renamePattern: settings.renamePattern,
        customRules: settings.customRules
      });

      showStatus('Settings saved successfully!', 'success');
      setShowStatusMessage(true);

    } catch (error) {
      showStatus('Error saving settings: ' + (error as Error).message, 'error');
    }
  };

  const renameAllBookmarks = async () => {
    setIsLoading(true);

    try {
      const response: RenameAllResponse = await chrome.runtime.sendMessage({ action: 'renameAll' });

      if (response.success) {
        showStatus(`Successfully renamed ${response.count} bookmarks!`, 'success');
      } else {
        showStatus('Error renaming bookmarks: ' + response.error, 'error');
      }
    } catch (error) {
      showStatus('Error renaming bookmarks: ' + (error as Error).message, 'error');
    } finally {
      setIsLoading(false);
    }

  };

  const showStatus = (message: string, type: 'success' | 'error') => {
    setStatusMessage({ message, type });
    setTimeout(() => { setShowStatusMessage(false); }, 5000);
  };

  const updateSettings = (updates: Partial<BookmarkSettings>) => {
    setSettings(prev => ({ ...prev, ...updates }));
  };

  const addCustomRule = (rule: CustomRule) => {
    const newRules = [...settings.customRules, rule];
    updateSettings({ customRules: newRules });
  };

  const updateCustomRule = (index: number | number[], updates: Partial<CustomRule>) => {
    let newRules;

    if (typeof index === 'number') {
      index = [index];
      newRules = settings.customRules.map((rule, i) =>
        i === index ? { ...rule, ...updates } : rule
      );
    } else {
      newRules = settings.customRules.map((rule, i) =>
        Array.isArray(index) && index.includes(i) ? { ...rule, ...updates } : rule
      );
    }

    updateSettings({ customRules: newRules });
  };

  const deleteCustomRule = (index: number | number[]) => {
    let newRules;

    if (typeof index === 'number') {
      newRules = settings.customRules.filter((_, i) => i !== index);
    } else {
      newRules = settings.customRules.filter((_, i) => !Array.isArray(index) || !index.includes(i));
    }

    updateSettings({ customRules: newRules });
  };

  // Load settings on component mount
  useEffect(() => {
    loadSettings();
  }, []);

  return (
    <>
      <Nav settings={settings} onSettingsChange={updateSettings} />
      <div className="w-full p-4 h-[calc(100vh-64px)] flex flex-col gap-4">

        <StatusMessage
          showStatusMessage={showStatusMessage}
          message={statusMessage?.message || ''}
          type={statusMessage?.type || 'success'}
        />

        <CustomRulesSection
          rules={settings.customRules}
          onAddRule={addCustomRule}
          onUpdateRule={updateCustomRule}
          onDeleteRule={deleteCustomRule}
        />

        <Modal openModal={openRemoveEmptyFolders} setOpenModal={setOpenRemoveEmptyFolders}><EmptyFolderRemover /></Modal>
        <Modal openModal={openRemoveDuplicates} setOpenModal={setOpenRemoveDuplicates}><DuplicateRemover /></Modal>
        <Modal openModal={openRenameAll} setOpenModal={setOpenRenameAll}><RenameAllBookmarksForm setOpenRenameAllBookmarks={setOpenRenameAll} renameAllBookmarks={renameAllBookmarks} /> </Modal>
        <Modal openModal={openCleanFolders} setOpenModal={setOpenCleanFolders}><CleanFolderForm /> </Modal>

        <Footer
          isLoading={isLoading}
          setOpenRemoveEmptyFolders={setOpenRemoveEmptyFolders}
          setOpenRemoveDuplicates={setOpenRemoveDuplicates}
          setOpenCleanFolders={setOpenCleanFolders}
          setOpenRenameAll={setOpenRenameAll}
          onSaveSettings={saveSettings}
        />


      </div>
    </>
  );
};

export default App;