import { useCallback, useEffect } from 'react';
import {
  getFolderEntriesWithSubfolders,
  syncFromTelegram,
} from '../services/metadataManager';
import { useDriveStore } from '../stores/driveStore';

export function useFolder(folderPath: string) {
  const {
    files,
    folders,
    loading,
    syncing,
    setFiles,
    setFolders,
    setFolder,
    setLoading,
    setSyncing,
  } = useDriveStore();

  const loadFromDb = useCallback(() => {
    setLoading(true);
    try {
      const { folders: subfolders, files: fileEntries } =
        getFolderEntriesWithSubfolders(folderPath);
      setFolders(subfolders);
      setFiles(fileEntries);
      setFolder(folderPath);
    } finally {
      setLoading(false);
    }
  }, [folderPath, setFiles, setFolders, setFolder, setLoading]);

  const sync = useCallback(async () => {
    setSyncing(true);
    try {
      await syncFromTelegram();
      loadFromDb();
    } finally {
      setSyncing(false);
    }
  }, [loadFromDb, setSyncing]);

  useEffect(() => {
    loadFromDb();
  }, [loadFromDb]);

  return { files, folders, loading, syncing, reload: loadFromDb, sync };
}
