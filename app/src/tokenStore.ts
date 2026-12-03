import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

const KEY = 'api_token';

// Web uses localStorage so a reload keeps you signed in. Any XSS can read it; the 15-minute JWT limits the damage.
/** Where the API JWT lives: SecureStore on Android/iOS, localStorage on web. */
export const tokenStore = {
  async get(): Promise<string | null> {
    return Platform.OS === 'web' ? localStorage.getItem(KEY) : SecureStore.getItemAsync(KEY);
  },
  async set(token: string): Promise<void> {
    if (Platform.OS === 'web') localStorage.setItem(KEY, token);
    else await SecureStore.setItemAsync(KEY, token);
  },
  async clear(): Promise<void> {
    if (Platform.OS === 'web') localStorage.removeItem(KEY);
    else await SecureStore.deleteItemAsync(KEY);
  },
};
