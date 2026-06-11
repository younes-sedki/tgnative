import { SafeAreaView } from 'react-native-safe-area-context';
import { DriveScreen } from '../../components/DriveScreen';

export default function RootDriveScreen() {
  return (
    <SafeAreaView style={{ flex: 1 }} edges={['top']}>
      <DriveScreen folderPath="/" />
    </SafeAreaView>
  );
}
