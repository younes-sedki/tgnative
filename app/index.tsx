import { Redirect } from 'expo-router';
import { useAuthStore } from '../stores/authStore';

export default function Index() {
  const { isAuthed } = useAuthStore();
  return <Redirect href={isAuthed ? '/(drive)/' : '/(auth)/login'} />;
}
