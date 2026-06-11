import { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  FlatList,
  SafeAreaView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { searchFiles } from '../../services/metadataManager';
import { TDEntry } from '../../services/teleStore';
import { formatFileSize } from '../../constants/metadata';
import { colors } from '../../constants/theme';

export default function SearchScreen() {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<TDEntry[]>([]);

  const handleSearch = (text: string) => {
    setQuery(text);
    if (text.trim().length > 0) {
      setResults(searchFiles(text.trim()));
    } else {
      setResults([]);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          padding: 16,
          gap: 12,
        }}
      >
        <Pressable onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={colors.accent} />
        </Pressable>
        <TextInput
          value={query}
          onChangeText={handleSearch}
          placeholder="Search files…"
          placeholderTextColor={colors.textSecondary}
          autoFocus
          style={{
            flex: 1,
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: 10,
            padding: 12,
            color: colors.textPrimary,
            fontSize: 16,
          }}
        />
      </View>

      <FlatList
        data={results}
        keyExtractor={(item) => String(item.msgId)}
        contentContainerStyle={{ padding: 16 }}
        ListEmptyComponent={
          query.length > 0 ? (
            <Text style={{ color: colors.textSecondary, textAlign: 'center', marginTop: 32 }}>
              No results found
            </Text>
          ) : null
        }
        renderItem={({ item }) => (
          <Pressable
            onPress={() => router.push(`/(drive)/preview/${item.msgId}`)}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              padding: 14,
              backgroundColor: colors.surface,
              borderRadius: 10,
              borderWidth: 1,
              borderColor: colors.border,
              marginBottom: 8,
              gap: 12,
            }}
          >
            <Ionicons name="document-outline" size={24} color={colors.accent} />
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.textPrimary, fontWeight: '500' }}>
                {item.meta.name}
              </Text>
              <Text style={{ color: colors.textSecondary, fontSize: 12, marginTop: 2 }}>
                {item.meta.folder} · {formatFileSize(item.meta.size)}
              </Text>
            </View>
          </Pressable>
        )}
      />
    </SafeAreaView>
  );
}
