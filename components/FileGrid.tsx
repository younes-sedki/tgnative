import { View, FlatList, ActivityIndicator } from 'react-native';
import { FileCard } from './FileCard';
import { EmptyState } from './EmptyState';
import { TDEntry } from '../services/teleStore';
import { FolderItem } from '../stores/driveStore';
import { colors } from '../constants/theme';

interface FileGridProps {
  folders: FolderItem[];
  files: TDEntry[];
  loading: boolean;
  onRefresh: () => void;
  onUpload?: () => void;
}

type GridItem =
  | { type: 'folder'; folder: FolderItem }
  | { type: 'file'; entry: TDEntry };

export function FileGrid({
  folders,
  files,
  loading,
  onRefresh,
  onUpload,
}: FileGridProps) {
  const items: GridItem[] = [
    ...folders.map((folder) => ({ type: 'folder' as const, folder })),
    ...files.map((entry) => ({ type: 'file' as const, entry })),
  ];

  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator size="large" color={colors.accent} />
      </View>
    );
  }

  if (items.length === 0) {
    return <EmptyState onUpload={onUpload} />;
  }

  return (
    <FlatList
      data={items}
      numColumns={2}
      keyExtractor={(item) =>
        item.type === 'folder' ? `folder-${item.folder.path}` : `file-${item.entry.msgId}`
      }
      contentContainerStyle={{ padding: 10, paddingBottom: 100 }}
      renderItem={({ item }) => {
        if (item.type === 'folder') {
          const syntheticEntry: TDEntry = {
            msgId: 0,
            meta: {
              v: 1,
              app: 'teledrive',
              name: item.folder.name,
              mime: 'folder',
              size: 0,
              folder: item.folder.path,
              tags: [],
              uploaded: 0,
            },
          };
          return (
            <View style={{ flex: 1, maxWidth: '50%' }}>
              <FileCard
                entry={syntheticEntry}
                isFolder
                folderPath={item.folder.path}
                onRefresh={onRefresh}
              />
            </View>
          );
        }
        return (
          <View style={{ flex: 1, maxWidth: '50%' }}>
            <FileCard entry={item.entry} onRefresh={onRefresh} />
          </View>
        );
      }}
    />
  );
}
