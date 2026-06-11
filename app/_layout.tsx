import '../global.css';
import 'react-native-get-random-values';
import { Buffer } from 'buffer';
import { useEffect } from 'react';
import { AppState } from 'react-native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StatusBar } from 'expo-status-bar';
import { GluestackProvider } from '../components/providers/GluestackProvider';
import { useAuthStore } from '../stores/authStore';
import { syncFromTelegram } from '../services/metadataManager';
import { useDriveStore } from '../stores/driveStore';

global.Buffer = global.Buffer || Buffer;

function AuthGuard({ children }: { children: React.ReactNode }) {
  const { isAuthed, checkSession } = useAuthStore();
  const segments = useSegments();
  const router = useRouter();
  const { setSyncing } = useDriveStore();

  useEffect(() => {
    checkSession();
  }, [checkSession]);

  useEffect(() => {
    const inAuth = segments[0] === '(auth)';

    if (!isAuthed && !inAuth) {
      router.replace('/(auth)/login');
    } else if (isAuthed && inAuth) {
      router.replace('/(drive)/');
    }
  }, [isAuthed, segments, router]);

  useEffect(() => {
    if (!isAuthed) return;

    const runSync = async () => {
      setSyncing(true);
      try {
        await syncFromTelegram();
      } finally {
        setSyncing(false);
      }
    };

    runSync();

    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') runSync();
    });

    return () => sub.remove();
  }, [isAuthed, setSyncing]);

  return <>{children}</>;
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <GluestackProvider>
        <AuthGuard>
          <StatusBar style="light" />
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#0F0F0F' } }}>
            <Stack.Screen name="(auth)" />
            <Stack.Screen name="(drive)" />
          </Stack>
        </AuthGuard>
      </GluestackProvider>
    </GestureHandlerRootView>
  );
}
