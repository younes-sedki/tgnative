import 'react-native-get-random-values';
import { Buffer } from 'buffer';
import { TelegramClient } from 'telegram';
import { StringSession } from 'telegram/sessions';
import { sessionStore } from './sessionStore';

global.Buffer = global.Buffer || Buffer;

const API_ID = Number(process.env.EXPO_PUBLIC_TG_API_ID);
const API_HASH = process.env.EXPO_PUBLIC_TG_API_HASH ?? '';

let _client: TelegramClient | null = null;
let _phoneCodeResolver: ((code: string) => void) | null = null;
let _phoneCodeRejecter: ((err: Error) => void) | null = null;

export function setPhoneCodeResolver(
  resolve: (code: string) => void,
  reject: (err: Error) => void
) {
  _phoneCodeResolver = resolve;
  _phoneCodeRejecter = reject;
}

export function submitPhoneCode(code: string) {
  _phoneCodeResolver?.(code);
}

export function cancelPhoneCode(err: Error) {
  _phoneCodeRejecter?.(err);
}

export async function getClient(): Promise<TelegramClient> {
  if (_client?.connected) return _client;

  const saved = sessionStore.get('session') ?? '';
  const session = new StringSession(saved);

  _client = new TelegramClient(session, API_ID, API_HASH, {
    connectionRetries: 5,
  });

  await _client.connect();
  sessionStore.set('session', _client.session.save() as unknown as string);
  return _client;
}

export async function startAuth(phone: string): Promise<void> {
  const client = await getClient();
  await client.start({
    phoneNumber: async () => phone,
    phoneCode: async () => {
      return new Promise<string>((resolve, reject) => {
        setPhoneCodeResolver(resolve, reject);
      });
    },
    onError: (err) => console.error(err),
  });
  sessionStore.set('session', client.session.save() as unknown as string);
}

export async function disconnectClient(): Promise<void> {
  if (_client?.connected) {
    await _client.disconnect();
  }
  _client = null;
}

export function isAuthenticated(): boolean {
  return sessionStore.hasSession();
}
