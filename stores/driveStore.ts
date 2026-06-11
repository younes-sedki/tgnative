import { create } from 'zustand';
import { TDEntry } from '../services/teleStore';

export interface FolderItem {
  name: string;
  path: string;
}

interface DriveState {
  currentFolder: string;
  files: TDEntry[];
  folders: FolderItem[];
  loading: boolean;
  syncing: boolean;
  uploadProgress: number | null;
  setFolder: (path: string) => void;
  setFiles: (files: TDEntry[]) => void;
  setFolders: (folders: FolderItem[]) => void;
  setLoading: (v: boolean) => void;
  setSyncing: (v: boolean) => void;
  setUploadProgress: (v: number | null) => void;
}

export const useDriveStore = create<DriveState>((set) => ({
  currentFolder: '/',
  files: [],
  folders: [],
  loading: false,
  syncing: false,
  uploadProgress: null,
  setFolder: (path) => set({ currentFolder: path }),
  setFiles: (files) => set({ files }),
  setFolders: (folders) => set({ folders }),
  setLoading: (loading) => set({ loading }),
  setSyncing: (syncing) => set({ syncing }),
  setUploadProgress: (uploadProgress) => set({ uploadProgress }),
}));
