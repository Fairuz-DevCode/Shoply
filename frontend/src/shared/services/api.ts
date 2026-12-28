import Constants from 'expo-constants';
import { Platform } from 'react-native';

export interface ApiEnvelope<T = any> {
  success?: boolean;
  message?: string;
  data?: T;
  errors?: Record<string, string[]>;
  [key: string]: any;
}

export class ApiError extends Error {
  status: number;
  errors?: Record<string, string[]>;

  constructor(message: string, status: number, errors?: Record<string, string[]>) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errors = errors;
  }
}

type UnauthorizedHandler = () => void;
let onUnauthorizedHandler: UnauthorizedHandler | null = null;

export const setOnUnauthorizedHandler = (handler: UnauthorizedHandler | null) => {
  onUnauthorizedHandler = handler;
};

/**
 * Mendapatkan API Base URL secara dinamis:
 * 1. Prioritaskan EXPO_PUBLIC_API_URL (production / custom .env)
 * 2. Development via Expo Go / Physical Device: deteksi host Metro Bundler
 * 3. Android Emulator: 10.0.2.2
 * 4. Fallback lokal: http://localhost:8000/api
 */
export const getApiBaseUrl = (): string => {
  const envUrl = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (envUrl) {
    return envUrl.replace(/\/+$/, '');
  }

  const hostUri = Constants.expoConfig?.hostUri || (Constants as any).manifest?.debuggerHost;
  if (hostUri) {
    const host = hostUri.split(':')[0];
    return `http://${host}:8000/api`;
  }

  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:8000/api';
  }

  return 'http://localhost:8000/api';
};

export const API_BASE_URL = getApiBaseUrl();

const extractValidationMessage = (errors?: Record<string, string[]>): string | null => {
  if (!errors || typeof errors !== 'object') return null;
  for (const key of Object.keys(errors)) {
    const messages = errors[key];
    if (Array.isArray(messages) && messages.length > 0 && messages[0]) {
      return messages[0];
    }
  }
  return null;
};

export const apiFetch = async <T = any>(
  endpoint: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> => {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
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
  } catch {
    throw new ApiError(
      'Tidak dapat terhubung ke server. Periksa koneksi internet Anda lalu coba lagi.',
      0
    );
  }

  const responseText = await response.text();
  let payload: ApiEnvelope<T> = {};

  try {
    payload = responseText ? JSON.parse(responseText) : {};
  } catch {
    throw new ApiError('Terjadi kesalahan pada server. Silakan coba lagi nanti.', response.status);
  }

  if (response.status === 401 && token && onUnauthorizedHandler) {
    onUnauthorizedHandler();
  }

  if (!response.ok || payload?.success === false) {
    const firstFieldError = extractValidationMessage(payload?.errors);
    const errorMessage =
      firstFieldError ||
      payload?.message ||
      (response.status === 401
        ? 'Sesi Anda telah berakhir. Silakan masuk kembali.'
        : 'Permintaan gagal diproses. Silakan coba lagi.');
    throw new ApiError(errorMessage, response.status, payload?.errors);
  }

  return payload as T;
};
