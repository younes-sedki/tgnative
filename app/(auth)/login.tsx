import { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../constants/theme';
import { useAuthStore } from '../../stores/authStore';
import { startAuth } from '../../services/telegram';

export default function LoginScreen() {
  const router = useRouter();
  const { setPhone } = useAuthStore();
  const [phone, setPhoneValue] = useState('');
  const [loading, setLoading] = useState(false);

  const handleContinue = async () => {
    const normalized = phone.trim();
    if (!normalized) {
      Alert.alert('Error', 'Enter your phone number with country code');
      return;
    }

    setLoading(true);
    setPhone(normalized);
    router.push('/(auth)/verify');

    try {
      await startAuth(normalized);
      useAuthStore.getState().setAuthed(true);
      router.replace('/(drive)/');
    } catch (err) {
      const message = (err as Error).message ?? 'Authentication failed';
      useAuthStore.getState().setAuthError(message);
      Alert.alert('Error', message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={{ flex: 1, backgroundColor: colors.background }}
    >
      <View style={{ flex: 1, justifyContent: 'center', padding: 24 }}>
        <View style={{ alignItems: 'center', marginBottom: 48 }}>
          <Ionicons name="cloud" size={64} color={colors.accent} />
          <Text
            style={{
              color: colors.textPrimary,
              fontSize: 32,
              fontWeight: '700',
              marginTop: 16,
            }}
          >
            TeleDrive
          </Text>
          <Text
            style={{
              color: colors.textSecondary,
              fontSize: 16,
              marginTop: 8,
              textAlign: 'center',
            }}
          >
            Your files, stored in Telegram Saved Messages
          </Text>
        </View>

        <Text style={{ color: colors.textSecondary, fontSize: 13, marginBottom: 8 }}>
          Phone number
        </Text>
        <TextInput
          value={phone}
          onChangeText={setPhoneValue}
          placeholder="+1 234 567 8900"
          placeholderTextColor={colors.textSecondary}
          keyboardType="phone-pad"
          autoComplete="tel"
          style={{
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: 12,
            padding: 16,
            color: colors.textPrimary,
            fontSize: 18,
            marginBottom: 24,
          }}
        />

        <Pressable
          onPress={handleContinue}
          disabled={loading}
          style={{
            backgroundColor: colors.accent,
            borderRadius: 12,
            padding: 16,
            alignItems: 'center',
            opacity: loading ? 0.7 : 1,
          }}
        >
          {loading ? (
            <ActivityIndicator color={colors.textPrimary} />
          ) : (
            <Text style={{ color: colors.textPrimary, fontSize: 17, fontWeight: '600' }}>
              Continue
            </Text>
          )}
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}
