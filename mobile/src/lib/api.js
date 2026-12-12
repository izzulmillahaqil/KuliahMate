import axios from 'axios';
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

export const AUTH_TOKEN_KEY = 'kuliahmate.access-token';

const LOCAL_API_URL = 'http://localhost:3000/api/v1';
const configuredApiUrl = process.env.EXPO_PUBLIC_API_URL;
const androidApiUrl = typeof configuredApiUrl === 'string' ? configuredApiUrl.trim() : '';

function resolveApiBaseUrl() {
  if (Platform.OS === 'web') {
    if (!__DEV__) return '/api/v1';
    return androidApiUrl || LOCAL_API_URL;
  }

  if (androidApiUrl) {
    if (!__DEV__ && !/^https:\/\//i.test(androidApiUrl)) {
      throw new Error('EXPO_PUBLIC_API_URL Android production harus menggunakan HTTPS.');
    }
    return androidApiUrl;
  }
  if (__DEV__) return LOCAL_API_URL;

  throw new Error(
    'EXPO_PUBLIC_API_URL wajib diatur ke URL API HTTPS untuk build Android production.',
  );
}

export const api = axios.create({
  baseURL: resolveApiBaseUrl(),
  timeout: 10000,
  withCredentials: true,
  headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
});

api.interceptors.request.use(async (config) => {
  if (Platform.OS !== 'web') {
    const token = await SecureStore.getItemAsync(AUTH_TOKEN_KEY);
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export async function saveAuthToken(token) {
  if (Platform.OS !== 'web') await SecureStore.setItemAsync(AUTH_TOKEN_KEY, token);
}

export async function clearAuthToken() {
  if (Platform.OS !== 'web') await SecureStore.deleteItemAsync(AUTH_TOKEN_KEY);
}

export async function readAuthToken() {
  if (Platform.OS === 'web') return null;
  return SecureStore.getItemAsync(AUTH_TOKEN_KEY);
}
