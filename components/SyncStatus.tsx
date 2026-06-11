import { View, Text, ActivityIndicator } from 'react-native';
import { colors } from '../constants/theme';

interface SyncStatusProps {
  syncing: boolean;
  uploadProgress: number | null;
}

export function SyncStatus({ syncing, uploadProgress }: SyncStatusProps) {
  if (!syncing && uploadProgress === null) return null;

  return (
    <View
      style={{
        backgroundColor: colors.surface,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
        paddingHorizontal: 16,
        paddingVertical: 8,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
      }}
    >
      <ActivityIndicator size="small" color={colors.accent} />
      <Text style={{ color: colors.textSecondary, fontSize: 13 }}>
        {uploadProgress !== null
          ? `Uploading… ${Math.round(uploadProgress * 100)}%`
          : 'Syncing with Telegram…'}
      </Text>
    </View>
  );
}
