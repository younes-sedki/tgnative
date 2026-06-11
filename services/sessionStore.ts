import { MMKV } from 'react-native-mmkv';

const storage = new MMKV({ id: 'teledrive-session' });

export const sessionStore = {
  get: (key: string) => storage.getString(key) ?? null,
  set: (key: string, value: string) => storage.set(key, value),
  delete: (key: string) => storage.delete(key),
  hasSession: () => {
    const session = storage.getString('session');
    return !!session && session.length > 0;
  },
};
