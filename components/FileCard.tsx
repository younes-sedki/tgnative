import { View, Text, Pressable, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import * as ContextMenu from 'zeego/context-menu';
import { Ionicons } from '@expo/vector-icons';
import { encodeFolderPath, formatFileSize } from '../constants/metadata';
import { colors } from '../constants/theme';
import { TDEntry } from '../services/teleStore';
import { deleteFile, updateMeta, downloadFile } from '../services/teleStore';
import { removeFile, upsertFile } from '../services/metadataManager';

interface FileCardProps {
  entry: TDEntry;
  isFolder?: boolean;
  folderPath?: string;
  onRefresh: () => void;
}

export function FileCard({ entry, isFolder, folderPath, onRefresh }: FileCardProps) {
  const router = useRouter();
  const { meta, msgId } = entry;
  const isFolderItem = isFolder || meta.mime === 'folder';

  const handlePress = () => {
    if (isFolderItem && folderPath) {
      router.push(`/(drive)/folder/${encodeFolderPath(folderPath)}`);
    } else {
      router.push(`/(drive)/preview/${msgId}`);
    }
  };

  const handleDownload = async () => {
    try {
      await downloadFile(msgId, meta.name);
      Alert.alert('Downloaded', `${meta.name} saved to app documents.`);
    } catch {
      Alert.alert('Error', 'Could not download file.');
    }
  };

  const handleRename = () => {
    Alert.prompt('Rename', 'Enter new name', async (newName) => {
      if (!newName?.trim()) return;
      try {
        await updateMeta(msgId, { name: newName.trim() });
        upsertFile(msgId, { ...meta, name: newName.trim() });
        onRefresh();
      } catch {
        Alert.alert('Error', 'Could not rename.');
      }
    });
  };

  const handleMove = () => {
    Alert.prompt('Move to folder', 'Enter folder path (e.g. /Work)', async (path) => {
      if (!path?.trim()) return;
      const folder = path.startsWith('/') ? path.trim() : `/${path.trim()}`;
      try {
        await updateMeta(msgId, { folder });
        upsertFile(msgId, { ...meta, folder });
        onRefresh();
      } catch {
        Alert.alert('Error', 'Could not move file.');
      }
    });
  };

  const handleDelete = () => {
    Alert.alert('Delete', `Delete "${meta.name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteFile(msgId);
            removeFile(msgId);
            onRefresh();
          } catch {
            Alert.alert('Error', 'Could not delete.');
          }
        },
      },
    ]);
  };

  const iconName = isFolderItem
    ? 'folder'
    : meta.mime.startsWith('image/')
      ? 'image'
      : meta.mime.startsWith('video/')
        ? 'videocam'
        : meta.mime.startsWith('audio/')
          ? 'musical-notes'
          : meta.mime === 'application/pdf'
            ? 'document-text'
            : 'document';

  return (
    <ContextMenu.Root>
      <ContextMenu.Trigger>
        <Pressable
          onPress={handlePress}
          style={{
            flex: 1,
            backgroundColor: colors.surface,
            borderRadius: 12,
            borderWidth: 1,
            borderColor: colors.border,
            padding: 12,
            margin: 6,
            minHeight: 120,
          }}
        >
          <View style={{ alignItems: 'center', flex: 1 }}>
            <Ionicons
              name={iconName as keyof typeof Ionicons.glyphMap}
              size={36}
              color={isFolderItem ? colors.accent : colors.textSecondary}
            />
            <Text
              numberOfLines={2}
              style={{
                color: colors.textPrimary,
                fontSize: 13,
                fontWeight: '500',
                marginTop: 8,
                textAlign: 'center',
              }}
            >
              {meta.name}
            </Text>
            {!isFolderItem && (
              <Text style={{ color: colors.textSecondary, fontSize: 11, marginTop: 4 }}>
                {formatFileSize(meta.size)}
              </Text>
            )}
          </View>
        </Pressable>
      </ContextMenu.Trigger>

      <ContextMenu.Content>
        {!isFolderItem && (
          <ContextMenu.Item key="download" onSelect={handleDownload}>
            <ContextMenu.ItemTitle>Download</ContextMenu.ItemTitle>
          </ContextMenu.Item>
        )}
        <ContextMenu.Item key="rename" onSelect={handleRename}>
          <ContextMenu.ItemTitle>Rename</ContextMenu.ItemTitle>
        </ContextMenu.Item>
        <ContextMenu.Item key="move" onSelect={handleMove}>
          <ContextMenu.ItemTitle>Move</ContextMenu.ItemTitle>
        </ContextMenu.Item>
        <ContextMenu.Item key="delete" destructive onSelect={handleDelete}>
          <ContextMenu.ItemTitle>Delete</ContextMenu.ItemTitle>
        </ContextMenu.Item>
      </ContextMenu.Content>
    </ContextMenu.Root>
  );
}
