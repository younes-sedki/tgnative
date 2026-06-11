import { View, Pressable, Text } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useFolder } from '../hooks/useFolder';
import { useUpload } from '../hooks/useUpload';
import { useDriveStore } from '../stores/driveStore';
import { FileGrid } from './FileGrid';
import { FolderBreadcrumb } from './FolderBreadcrumb';
import { SyncStatus } from './SyncStatus';
import { UploadFAB } from './UploadFAB';
import { colors } from '../constants/theme';

interface DriveScreenProps {
  folderPath: string;
}

export function DriveScreen({ folderPath }: DriveScreenProps) {
  const router = useRouter();
  const { files, folders, loading, syncing, reload, sync } = useFolder(folderPath);
  const { uploadProgress } = useDriveStore();
  const { pickDocument, pickPhoto, createNewFolder } = useUpload(folderPath, reload);

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: 16,
          paddingTop: 8,
          paddingBottom: 4,
        }}
      >
        <Text style={{ color: colors.textPrimary, fontSize: 28, fontWeight: '700' }}>
          TeleDrive
        </Text>
        <View style={{ flexDirection: 'row', gap: 16 }}>
          <Pressable onPress={() => router.push('/(drive)/search')}>
            <Ionicons name="search" size={24} color={colors.accent} />
          </Pressable>
          <Pressable onPress={sync}>
            <Ionicons name="refresh" size={24} color={colors.accent} />
          </Pressable>
        </View>
      </View>

      <FolderBreadcrumb folderPath={folderPath} />
      <SyncStatus syncing={syncing} uploadProgress={uploadProgress} />

      <FileGrid
        folders={folders}
        files={files}
        loading={loading}
        onRefresh={reload}
        onUpload={pickDocument}
      />

      <UploadFAB
        onUploadFile={pickDocument}
        onUploadPhoto={pickPhoto}
        onCreateFolder={createNewFolder}
      />
    </View>
  );
}
