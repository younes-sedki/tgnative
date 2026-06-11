import { Stack } from 'expo-router';

export default function DriveLayout() {
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#0F0F0F' } }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="folder/[id]" />
      <Stack.Screen name="preview/[msgId]" />
      <Stack.Screen name="search" />
    </Stack>
  );
}
