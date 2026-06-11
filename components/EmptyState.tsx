import { View, Text, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../constants/theme';

interface EmptyStateProps {
  onUpload?: () => void;
}

export function EmptyState({ onUpload }: EmptyStateProps) {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 }}>
      <Ionicons name="cloud-outline" size={64} color={colors.textSecondary} />
      <Text
        style={{
          color: colors.textPrimary,
          fontSize: 20,
          fontWeight: '700',
          marginTop: 16,
        }}
      >
        No files here yet
      </Text>
      <Text
        style={{
          color: colors.textSecondary,
          fontSize: 15,
          marginTop: 8,
          textAlign: 'center',
        }}
      >
        Upload your first file to get started
      </Text>
      {onUpload && (
        <Pressable
          onPress={onUpload}
          style={{
            marginTop: 24,
            backgroundColor: colors.accent,
            paddingHorizontal: 24,
            paddingVertical: 12,
            borderRadius: 12,
          }}
        >
          <Text style={{ color: colors.textPrimary, fontWeight: '600', fontSize: 16 }}>
            Upload your first file
          </Text>
        </Pressable>
      )}
    </View>
  );
}
