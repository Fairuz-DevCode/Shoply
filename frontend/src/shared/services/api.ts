import Constants from 'expo-constants';
import { Platform } from 'react-native';

/**
 * Mendapatkan API Base URL secara dinamis:
 * 1. Saat development via Expo Go / Physical Device: otomatis mendeteksi IP host Metro Bundler
 * 2. Saat menggunakan Android Emulator: menggunakan 10.0.2.2
 * 3. Fallback: IP lokal / default
 */
export const getApiBaseUrl = (): string => {
  // 1. Prioritaskan environment variable (Vercel / production / custom .env)
  const envUrl = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (envUrl) {
    return envUrl.replace(/\/+$/, '');
  }

  // 2. Saat development via Expo Go / Physical Device: otomatis mendeteksi IP host Metro Bundler
  const hostUri = Constants.expoConfig?.hostUri || (Constants as any).manifest?.debuggerHost;
  if (hostUri) {
    const host = hostUri.split(':')[0];
    return `http://${host}:8000/api`;
  }

  // 3. Saat menggunakan Android Emulator
  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:8000/api';
  }

  // 4. Fallback web/iOS lokal
  if (Platform.OS === 'web') {
    return 'http://localhost:8000/api';
  }

  return 'http://192.168.100.10:8000/api';
};

export const API_BASE_URL = getApiBaseUrl();

export const apiFetch = async (
  endpoint: string,
  options: RequestInit = {},
  token?: string | null
) => {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const baseUrl = getApiBaseUrl();

  let response: Response;
  try {
    response = await fetch(`${baseUrl}${endpoint}`, {
      ...options,
      headers,
    });
  } catch (networkError: any) {
    console.warn(`[API] Connection failed to ${baseUrl}${endpoint}:`, networkError.message);
    throw new Error(
      `Tidak dapat terhubung ke backend (${baseUrl}). Pastikan backend Laravel sudah berjalan (php artisan serve --host=0.0.0.0 --port=8000).`
    );
  }

  const responseText = await response.text();
  let data: any = null;

  try {
    data = responseText ? JSON.parse(responseText) : {};
  } catch (err) {
    console.error('Failed to parse JSON response from API:', responseText);
    throw new Error('Server error: Format respons tidak valid.');
  }

  if (!response.ok) {
    throw new Error(data?.message || 'API request failed');
  }

  return data;
};
