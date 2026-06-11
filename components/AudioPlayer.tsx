import { useEffect, useState } from 'react';
import { View, Pressable, Text } from 'react-native';
import { Audio } from 'expo-av';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../constants/theme';

interface AudioPlayerProps {
  uri: string;
}

export function AudioPlayer({ uri }: AudioPlayerProps) {
  const [sound, setSound] = useState<Audio.Sound | null>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    let active = true;
    let loaded: Audio.Sound | null = null;

    const load = async () => {
      await Audio.setAudioModeAsync({ playsInSilentModeIOS: true });
      const { sound: s } = await Audio.Sound.createAsync({ uri });
      loaded = s;
      if (active) setSound(s);
    };

    load();

    return () => {
      active = false;
      loaded?.unloadAsync();
    };
  }, [uri]);

  const toggle = async () => {
    if (!sound) return;
    if (playing) {
      await sound.pauseAsync();
      setPlaying(false);
    } else {
      await sound.playAsync();
      setPlaying(true);
    }
  };

  return (
    <View style={{ alignItems: 'center', gap: 24 }}>
      <Ionicons name="musical-notes" size={64} color={colors.accent} />
      <Pressable
        onPress={toggle}
        style={{
          backgroundColor: colors.accent,
          width: 64,
          height: 64,
          borderRadius: 32,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Ionicons name={playing ? 'pause' : 'play'} size={28} color={colors.textPrimary} />
      </Pressable>
      <Text style={{ color: colors.textSecondary }}>{playing ? 'Playing' : 'Tap to play'}</Text>
    </View>
  );
}
