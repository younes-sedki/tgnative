import { useCallback } from 'react';
import { Alert } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { MAX_FILE_SIZE } from '../constants/metadata';
import { upsertFile } from '../services/metadataManager';
import { uploadFile, createFolder, TDFile } from '../services/teleStore';
import { useDriveStore } from '../stores/driveStore';

function isFloodWaitError(err: unknown): err is { seconds: number; message?: string } {
  return (
    typeof err === 'object' &&
    err !== null &&
    ('seconds' in err || (err as Error).message?.includes('FLOOD'))
  );
}

export function useUpload(currentFolder: string, onComplete?: () => void) {
  const { setUploadProgress } = useDriveStore();

  const handleUpload = useCallback(
    async (file: TDFile) => {
      if (file.size > MAX_FILE_SIZE) {
        Alert.alert('File too large', 'Files must be under 2 GB.');
        return;
      }

      setUploadProgress(0);
      try {
        const msgId = await uploadFile(file, (progress) => {
          setUploadProgress(progress);
        });

        upsertFile(msgId, {
          v: 1,
          app: 'teledrive',
          name: file.name,
          mime: file.mime,
          size: file.size,
          folder: file.folder,
          tags: file.tags ?? [],
          uploaded: Math.floor(Date.now() / 1000),
        });

        onComplete?.();
      } catch (err) {
        if (isFloodWaitError(err)) {
          const seconds = 'seconds' in err ? err.seconds : 30;
          Alert.alert('Rate limited', `Please wait ${seconds} seconds and try again.`);
        } else {
          Alert.alert('Upload failed', (err as Error).message ?? 'Unknown error');
        }
      } finally {
        setUploadProgress(null);
      }
    },
    [currentFolder, onComplete, setUploadProgress]
  );

  const pickDocument = useCallback(async () => {
    const result = await DocumentPicker.getDocumentAsync({ copyToCacheDirectory: true });
    if (result.canceled || !result.assets?.[0]) return;

    const asset = result.assets[0];
    await handleUpload({
      name: asset.name,
      mime: asset.mimeType ?? 'application/octet-stream',
      size: asset.size ?? 0,
      folder: currentFolder,
      localUri: asset.uri,
    });
  }, [currentFolder, handleUpload]);

  const pickPhoto = useCallback(async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.All,
      quality: 1,
    });
    if (result.canceled || !result.assets?.[0]) return;

    const asset = result.assets[0];
    const name = asset.fileName ?? `photo_${Date.now()}.jpg`;
    await handleUpload({
      name,
      mime: asset.mimeType ?? 'image/jpeg',
      size: asset.fileSize ?? 0,
      folder: currentFolder,
      localUri: asset.uri,
    });
  }, [currentFolder, handleUpload]);

  const createNewFolder = useCallback(
    async (name: string) => {
      if (!name.trim()) return;
      try {
        const msgId = await createFolder(name.trim(), currentFolder);

        upsertFile(msgId, {
          v: 1,
          app: 'teledrive',
          name: name.trim(),
          mime: 'folder',
          size: 0,
          folder: currentFolder,
          tags: [],
          uploaded: Math.floor(Date.now() / 1000),
        });

        onComplete?.();
      } catch (err) {
        Alert.alert('Error', (err as Error).message ?? 'Could not create folder');
      }
    },
    [currentFolder, onComplete]
  );

  return { pickDocument, pickPhoto, createNewFolder, handleUpload };
}
