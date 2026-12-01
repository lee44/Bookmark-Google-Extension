import React, { useState, useEffect, useRef, useCallback } from 'react';
import type { BookmarkSettings, CustomRule, RenameAllResponse } from './types/types';
import CustomRulesSection from './components/CustomRules/CustomRulesSection';
import CleanFolderForm from './components/forms/CleanFolder';
import RenameAllBookmarks from './components/forms/RenameAll';
import Footer from './components/layout/Footer';
import Nav from './components/layout/Nav';
import DuplicateRemover from './components/forms/DuplicateRemover';
import EmptyFolderRemover from './components/forms/EmptyFolderRemover';
import Modal from './components/ui/Modal';
import StatusMessage from './components/ui/StatusMessage';
import { sendBackgroundMessage } from './bookmarks/api';
import MaintenanceCenter from './components/forms/MaintenanceCenter';
import { recordHistory } from './bookmarks/history';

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
  const [openMaintenanceCenter, setOpenMaintenanceCenter] = useState(false);
  const [settings, setSettings] = useState<BookmarkSettings>({
    autoRename: true,
    renamePattern: '{title}',
    customRules: []
  });
  const [hasLoadedSettings, setHasLoadedSettings] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    message: string;
    type: 'success' | 'error';
  } | null>(null);
  const statusTimeoutRef = useRef<number | null>(null);

  const showStatus = useCallback((message: string, type: 'success' | 'error') => {
    if (statusTimeoutRef.current) window.clearTimeout(statusTimeoutRef.current);
    setShowStatusMessage(true);
    setStatusMessage({ message, type });
    statusTimeoutRef.current = window.setTimeout(() => {
      setShowStatusMessage(false);
      statusTimeoutRef.current = null;
    }, 5000);
  }, []);

  const loadSettings = useCallback(async () => {
    try {
      const result = await chrome.storage.sync.get(['autoRename', 'renamePattern', 'customRules']);
      setSettings({
        autoRename: result.autoRename ?? true,
        renamePattern: result.renamePattern ?? '{title}',
        customRules: Array.isArray(result.customRules) ? result.customRules : []
      });
      setHasLoadedSettings(true);
    } catch (error) {
      showStatus('Error loading settings: ' + (error as Error).message, 'error');
    }
  }, [showStatus]);

  const persistSettings = useCallback(async (nextSettings: BookmarkSettings) => {
    try {
      if (!nextSettings.renamePattern.trim()) {
        return;
      }

      await chrome.storage.sync.set({
        autoRename: nextSettings.autoRename,
        renamePattern: nextSettings.renamePattern,
        customRules: nextSettings.customRules
      });
    } catch (error) {
      showStatus('Error saving settings: ' + (error as Error).message, 'error');
    }
  }, [showStatus]);

  const renameAllBookmarks = async () => {
    setIsLoading(true);

    try {
      // Flush the current rules before the background worker reads synced settings.
      await persistSettings(settings);
      await recordHistory('Bulk rename', await chrome.bookmarks.getTree());
      const response: RenameAllResponse = await sendBackgroundMessage({ action: 'renameAll' });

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

  const updateSettings = (updates: Partial<BookmarkSettings>) => {
    setSettings(previous => ({ ...previous, ...updates }));
  };

  const replaceSettings = (nextSettings: BookmarkSettings) => setSettings(nextSettings);

  const addCustomRule = (rule: CustomRule) => {
    setSettings(previous => ({
      ...previous,
      customRules: [...previous.customRules, rule]
    }));
  };

  const updateCustomRule = (index: number | number[], updates: Partial<CustomRule>) => {
    // Normalize index to always be an array
    const indices = Array.isArray(index) ? index : [index];

    setSettings(previous => ({
      ...previous,
      customRules: previous.customRules.map((rule, i) =>
        indices.includes(i) ? { ...rule, ...updates } : rule
      )
    }));
  };

  const deleteCustomRule = (index: number | number[]) => {
    const indices = Array.isArray(index) ? index : [index];
    setSettings(previous => ({
      ...previous,
      customRules: previous.customRules.filter((_, i) => !indices.includes(i))
    }));
  };

  const reorderCustomRules = (from: number, to: number) => {
    setSettings(previous => {
      const customRules = [...previous.customRules];
      const [moved] = customRules.splice(from, 1);
      customRules.splice(to, 0, moved);
      return { ...previous, customRules };
    });
  };

  // Load settings on component mount
  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  useEffect(() => {
    if (!hasLoadedSettings) {
      return;
    }

    const saveTimeout = window.setTimeout(() => {
      persistSettings(settings);
    }, 350);

    return () => window.clearTimeout(saveTimeout);
  }, [hasLoadedSettings, persistSettings, settings]);

  useEffect(() => {
    return () => {
      if (statusTimeoutRef.current) {
        window.clearTimeout(statusTimeoutRef.current);
      }
    };
  }, []);

  const totalRules = settings.customRules.length;
  const enabledRules = settings.customRules.filter(rule => rule.enabled).length;
  const disabledRules = totalRules - enabledRules;

  return (
    <div className="min-h-screen overflow-x-hidden overflow-y-auto bg-base-200 text-base-content xl:h-screen xl:overflow-hidden">
      <Nav settings={settings} onSettingsChange={updateSettings} />
      <div className="relative mx-auto flex min-h-[calc(100vh-64px)] max-w-7xl flex-col gap-4 overflow-visible p-4 xl:h-[calc(100vh-64px)] xl:overflow-hidden">

        <StatusMessage
          showStatusMessage={showStatusMessage}
          message={statusMessage?.message || ''}
          type={statusMessage?.type || 'success'}
        />

        <section className="rounded-[2rem] bg-gradient-to-br from-primary/15 via-base-100 to-secondary/10 shadow-xl ring-1 ring-base-300/70">
          <div className="flex h-full flex-col gap-6 p-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl space-y-3">
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-primary">
                Bookmark Workflow
              </p>
              <div className="space-y-2">
                <h1 className="text-3xl leading-tight">Shape your bookmark library with less friction</h1>
                <p className="text-sm leading-6 text-base-content/70">
                  Organize rename rules, review automation settings, and run cleanup actions from one focused workspace.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:min-w-[420px]">
              <div className="rounded-2xl bg-base-100/90 p-4 shadow-sm ring-1 ring-base-300/70 backdrop-blur">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-base-content/50">Rules</p>
                <p className="mt-2 text-3xl font-semibold">{totalRules}</p>
                <p className="mt-1 text-sm text-base-content/60">Saved custom naming rules</p>
              </div>
              <div className="rounded-2xl bg-base-100/90 p-4 shadow-sm ring-1 ring-base-300/70 backdrop-blur">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-success">Active</p>
                <p className="mt-2 text-3xl font-semibold">{enabledRules}</p>
                <p className="mt-1 text-sm text-base-content/60">Rules currently enabled</p>
              </div>
              <div className="rounded-2xl bg-base-100/90 p-4 shadow-sm ring-1 ring-base-300/70 backdrop-blur">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-warning">Inactive</p>
                <p className="mt-2 text-3xl font-semibold">{disabledRules}</p>
                <p className="mt-1 text-sm text-base-content/60">Rules paused for now</p>
              </div>
            </div>
          </div>
        </section>

        <div className="grid min-h-0 flex-1 gap-4 xl:grid-cols-[minmax(0,1.8fr)_minmax(320px,0.9fr)]">
          <section className="min-h-0 overflow-hidden rounded-[2rem] bg-base-100 p-5 shadow-lg ring-1 ring-base-300/70">
            <div className="mb-4 flex flex-col gap-2 border-b border-base-300 pb-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2>Rule Studio</h2>
                <p className="mt-1 text-sm text-base-content/65">
                  Add, refine, and toggle custom rename behavior by domain.
                </p>
              </div>
              <div className="inline-flex w-fit items-center gap-2 rounded-full bg-base-200 px-3 py-2 text-xs font-medium text-base-content/70">
                <span className={`h-2.5 w-2.5 rounded-full ${settings.autoRename ? 'bg-success' : 'bg-warning'}`}></span>
                {settings.autoRename ? 'Auto rename enabled' : 'Auto rename paused'}
              </div>
            </div>

            <div className="min-h-0 h-[calc(100%-5.5rem)]">
              <CustomRulesSection
                rules={settings.customRules}
                onAddRule={addCustomRule}
                onUpdateRule={updateCustomRule}
                onDeleteRule={deleteCustomRule}
                onReorderRules={reorderCustomRules}
              />
            </div>
          </section>

          <aside className="flex min-h-0 flex-col gap-4">
            <section className="rounded-[2rem] bg-base-100 p-5 shadow-lg ring-1 ring-base-300/70">
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-secondary">Operations</p>
              <h2 className="mt-2">Maintenance Toolkit</h2>
              <p className="mt-2 text-sm leading-6 text-base-content/65">
                Run one-off cleanup and bulk rename actions without leaving the rules workspace.
              </p>

              <div className="mt-5 rounded-2xl bg-base-200/80 p-3">
                <Footer
                  isLoading={isLoading}
                  setOpenRemoveEmptyFolders={setOpenRemoveEmptyFolders}
                  setOpenRemoveDuplicates={setOpenRemoveDuplicates}
                  setOpenCleanFolders={setOpenCleanFolders}
                  setOpenRenameAll={setOpenRenameAll}
                  setOpenMaintenanceCenter={setOpenMaintenanceCenter}
                />
              </div>
            </section>

            <section className="rounded-[2rem] bg-base-100 p-5 shadow-lg ring-1 ring-base-300/70 xl:flex xl:min-h-0 xl:flex-1 xl:flex-col">
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-accent">Guidance</p>
              <div className="mt-3 space-y-3 text-sm leading-6 text-base-content/70 xl:flex-1">
                <p>
                  Use custom rules for domains that need consistent title cleanup or formatting overrides.
                </p>
                <p>
                  Changes are saved automatically, so rule states and patterns persist as you work.
                </p>
                <p>
                  Run bulk operations when you want to clean older bookmarks; keep auto rename on for new additions.
                </p>
              </div>
            </section>
          </aside>
        </div>

        <Modal openModal={openRemoveEmptyFolders} setOpenModal={setOpenRemoveEmptyFolders}><EmptyFolderRemover /></Modal>
        <Modal openModal={openRemoveDuplicates} setOpenModal={setOpenRemoveDuplicates}><DuplicateRemover /></Modal>
        <Modal openModal={openRenameAll} setOpenModal={setOpenRenameAll}><RenameAllBookmarks setOpenRenameAllBookmarks={setOpenRenameAll} renameAllBookmarks={renameAllBookmarks} /> </Modal>
        <Modal openModal={openCleanFolders} setOpenModal={setOpenCleanFolders}><CleanFolderForm /> </Modal>
        <Modal className="!w-[min(1100px,calc(100vw-2rem))] !max-w-none" openModal={openMaintenanceCenter} setOpenModal={setOpenMaintenanceCenter}><MaintenanceCenter settings={settings} onSettingsChange={replaceSettings} /></Modal>
      </div>
    </div>
  );
};

export default App;
