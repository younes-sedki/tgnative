import { useState, useRef, useEffect } from 'react';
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
import { colors } from '../../constants/theme';
import { useAuthStore } from '../../stores/authStore';
import { submitPhoneCode, cancelPhoneCode } from '../../services/telegram';

const CODE_LENGTH = 5;

export default function VerifyScreen() {
  const router = useRouter();
  const { isAuthed, authError, setAuthError } = useAuthStore();
  const [code, setCode] = useState(['', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const inputs = useRef<(TextInput | null)[]>([]);

  const handleChange = (text: string, index: number) => {
    const digit = text.replace(/\D/g, '').slice(-1);
    const newCode = [...code];
    newCode[index] = digit;
    setCode(newCode);

    if (digit && index < CODE_LENGTH - 1) {
      inputs.current[index + 1]?.focus();
    }

    const fullCode = newCode.join('');
    if (fullCode.length === CODE_LENGTH) {
      submitCode(fullCode);
    }
  };

  const handleKeyPress = (key: string, index: number) => {
    if (key === 'Backspace' && !code[index] && index > 0) {
      inputs.current[index - 1]?.focus();
    }
  };

  useEffect(() => {
    if (isAuthed) {
      router.replace('/(drive)/');
    }
  }, [isAuthed, router]);

  const submitCode = (fullCode: string) => {
    setLoading(true);
    submitPhoneCode(fullCode);
  };

  useEffect(() => {
    if (loading && isAuthed) {
      setLoading(false);
    }
  }, [loading, isAuthed]);

  useEffect(() => {
    if (authError) {
      setLoading(false);
      Alert.alert('Error', authError);
      setAuthError(null);
      setCode(['', '', '', '', '']);
      inputs.current[0]?.focus();
    }
  }, [authError, setAuthError]);

  const handleVerify = () => {
    const fullCode = code.join('');
    if (fullCode.length !== CODE_LENGTH) {
      Alert.alert('Error', 'Enter the 5-digit code');
      return;
    }
    submitCode(fullCode);
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={{ flex: 1, backgroundColor: colors.background }}
    >
      <View style={{ flex: 1, justifyContent: 'center', padding: 24 }}>
        <Text
          style={{
            color: colors.textPrimary,
            fontSize: 28,
            fontWeight: '700',
            marginBottom: 8,
          }}
        >
          Enter code
        </Text>
        <Text style={{ color: colors.textSecondary, fontSize: 16, marginBottom: 32 }}>
          We sent a verification code to your Telegram app
        </Text>

        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 10, marginBottom: 32 }}>
          {code.map((digit, index) => (
            <TextInput
              key={index}
              ref={(ref) => {
                inputs.current[index] = ref;
              }}
              value={digit}
              onChangeText={(text) => handleChange(text, index)}
              onKeyPress={({ nativeEvent }) => handleKeyPress(nativeEvent.key, index)}
              keyboardType="number-pad"
              maxLength={1}
              style={{
                width: 48,
                height: 56,
                backgroundColor: colors.surface,
                borderWidth: 1,
                borderColor: digit ? colors.accent : colors.border,
                borderRadius: 10,
                color: colors.textPrimary,
                fontSize: 24,
                fontWeight: '700',
                textAlign: 'center',
              }}
            />
          ))}
        </View>

        <Pressable
          onPress={handleVerify}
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
              Verify
            </Text>
          )}
        </Pressable>

        <Pressable
          onPress={() => {
            cancelPhoneCode(new Error('cancelled'));
            router.back();
          }}
          style={{ marginTop: 16, alignItems: 'center' }}
        >
          <Text style={{ color: colors.textSecondary, fontSize: 15 }}>Back</Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}
