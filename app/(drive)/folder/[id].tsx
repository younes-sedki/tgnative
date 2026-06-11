import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams } from 'expo-router';
import { DriveScreen } from '../../../components/DriveScreen';
import { decodeFolderPath } from '../../../constants/metadata';

export default function FolderScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const folderPath = decodeFolderPath(id ?? '');

  return (
    <SafeAreaView style={{ flex: 1 }} edges={['top']}>
      <DriveScreen folderPath={folderPath} />
    </SafeAreaView>
  );
}
