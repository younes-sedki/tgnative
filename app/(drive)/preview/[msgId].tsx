import { useEffect, useState } from 'react';
import {
  View,
  Text,
  Image,
  Pressable,
  ActivityIndicator,
  SafeAreaView,
  Dimensions,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Video, ResizeMode } from 'expo-av';
import Pdf from 'react-native-pdf';
import { Ionicons } from '@expo/vector-icons';
import { AudioPlayer } from '../../../components/AudioPlayer';
import { getFileById } from '../../../services/metadataManager';
import { getMessageMediaUri } from '../../../services/teleStore';
import { colors } from '../../../constants/theme';

export default function PreviewScreen() {
  const { msgId } = useLocalSearchParams<{ msgId: string }>();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [uri, setUri] = useState<string | null>(null);
  const [mime, setMime] = useState('');
  const [name, setName] = useState('');

  useEffect(() => {
    const load = async () => {
      const id = Number(msgId);
      const entry = getFileById(id);
      if (!entry) {
        setLoading(false);
        return;
      }

      setName(entry.meta.name);
      setMime(entry.meta.mime);

      try {
        const mediaUri = await getMessageMediaUri(id);
        setUri(mediaUri);
      } catch {
        setUri(null);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [msgId]);

  const renderPreview = () => {
    if (!uri) {
      return (
        <Text style={{ color: colors.textSecondary, textAlign: 'center' }}>
          Could not load preview
        </Text>
      );
    }

    if (mime.startsWith('image/')) {
      return (
        <Image
          source={{ uri }}
          style={{ width: '100%', height: '100%' }}
          resizeMode="contain"
        />
      );
    }

    if (mime.startsWith('video/')) {
      return (
        <Video
          source={{ uri }}
          style={{ width: '100%', height: 300 }}
          useNativeControls
          resizeMode={ResizeMode.CONTAIN}
        />
      );
    }

    if (mime.startsWith('audio/')) {
      return <AudioPlayer uri={uri} />;
    }

    if (mime === 'application/pdf') {
      return (
        <Pdf
          source={{ uri }}
          style={{
            flex: 1,
            width: Dimensions.get('window').width,
            height: Dimensions.get('window').height - 120,
          }}
          trustAllCerts={false}
        />
      );
    }

    return (
      <View style={{ alignItems: 'center', gap: 12 }}>
        <Ionicons name="document" size={64} color={colors.textSecondary} />
        <Text style={{ color: colors.textSecondary }}>Preview not available for this file type</Text>
      </View>
    );
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          padding: 16,
          borderBottomWidth: 1,
          borderBottomColor: colors.border,
          gap: 12,
        }}
      >
        <Pressable onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={colors.accent} />
        </Pressable>
        <Text
          numberOfLines={1}
          style={{ color: colors.textPrimary, fontSize: 17, fontWeight: '600', flex: 1 }}
        >
          {name}
        </Text>
      </View>

      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 16 }}>
        {loading ? (
          <ActivityIndicator size="large" color={colors.accent} />
        ) : (
          renderPreview()
        )}
      </View>
    </SafeAreaView>
  );
}
