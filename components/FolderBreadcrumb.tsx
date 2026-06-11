import { View, Text, Pressable, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { encodeFolderPath } from '../constants/metadata';
import { colors } from '../constants/theme';

interface FolderBreadcrumbProps {
  folderPath: string;
}

export function FolderBreadcrumb({ folderPath }: FolderBreadcrumbProps) {
  const router = useRouter();
  const parts = folderPath.split('/').filter(Boolean);

  const navigateTo = (index: number) => {
    if (index < 0) {
      router.push('/(drive)/');
      return;
    }
    const path = '/' + parts.slice(0, index + 1).join('/');
    router.push(`/(drive)/folder/${encodeFolderPath(path)}`);
  };

  return (
    <View
      style={{
        backgroundColor: colors.surface,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
        paddingHorizontal: 16,
        paddingVertical: 12,
      }}
    >
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <Pressable onPress={() => navigateTo(-1)}>
          <Text style={{ color: colors.accent, fontWeight: '600', fontSize: 15 }}>
            Home
          </Text>
        </Pressable>
        {parts.map((part, index) => (
          <View key={index} style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text style={{ color: colors.textSecondary, marginHorizontal: 6 }}>/</Text>
            <Pressable onPress={() => navigateTo(index)}>
              <Text
                style={{
                  color: index === parts.length - 1 ? colors.textPrimary : colors.accent,
                  fontWeight: index === parts.length - 1 ? '700' : '600',
                  fontSize: 15,
                }}
              >
                {part}
              </Text>
            </Pressable>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}
