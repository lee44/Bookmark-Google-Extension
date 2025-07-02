import React, { useState, useEffect } from 'react';
import type { BookmarkSettings, CustomRule, RenameAllResponse } from './types/types';
import Header from './popup/components/Header';
import SettingsSection from './popup/components/SettingsSection';
import CustomRulesSection from './popup/components/CustomRulesSection';
import ActionsSection from './popup/components/ActionsSection';
import StatusMessage from './popup/components/StatusMessage';

const App: React.FC = () => {
  const [settings, setSettings] = useState<BookmarkSettings>({
    autoRename: true,
    renamePattern: '{title}',
    customRules: []
  });

  const [statusMessage, setStatusMessage] = useState<{
    message: string;
    type: 'success' | 'error';
  } | null>(null);

  const [isLoading, setIsLoading] = useState(false);

  // Load settings on component mount
  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const result = await chrome.storage.sync.get(['autoRename', 'renamePattern', 'customRules']);
      setSettings({
        autoRename: result.autoRename ?? true,
        renamePattern: result.renamePattern || '{title}',
        customRules: result.customRules || []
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
    setTimeout(() => setStatusMessage(null), 5000);
  };

  const updateSettings = (updates: Partial<BookmarkSettings>) => {
    setSettings(prev => ({ ...prev, ...updates }));
  };

  const addCustomRule = (rule: CustomRule) => {
    const newRules = [...settings.customRules, rule];
    updateSettings({ customRules: newRules });
  };

  const updateCustomRule = (index: number, updates: Partial<CustomRule>) => {
    const newRules = settings.customRules.map((rule, i) =>
      i === index ? { ...rule, ...updates } : rule
    );
    updateSettings({ customRules: newRules });
  };

  const deleteCustomRule = (index: number) => {
    const newRules = settings.customRules.filter((_, i) => i !== index);
    updateSettings({ customRules: newRules });
  };

  return (
    <div className="w-[400px] py-2 px-6 h-full flex flex-col gap-2">
      <Header />

      <SettingsSection
        settings={settings}
        onSettingsChange={updateSettings}
      />

      <div className="flex flex-col items-center h-full grow gap-4 pb-4">
        <CustomRulesSection
          rules={settings.customRules}
          onAddRule={addCustomRule}
          onUpdateRule={updateCustomRule}
          onDeleteRule={deleteCustomRule}
        />

        <ActionsSection
          onRenameAll={renameAllBookmarks}
          onSaveSettings={saveSettings}
          isLoading={isLoading}
        />
      </div>


      {statusMessage && (
        <StatusMessage
          message={statusMessage.message}
          type={statusMessage.type}
        />
      )}
    </div>
  );
};

export default App;