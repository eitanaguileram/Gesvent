import axios from 'axios';
import * as SecureStore from 'expo-secure-store';

const BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000/api/v1';

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 10000,
  headers: { 'Content-Type': 'application/json' },
});

// Adjunta el token JWT en cada request si existe
api.interceptors.request.use(async (config) => {
  const token = await SecureStore.getItemAsync('auth_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Normaliza errores de red y de API
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response) {
      const data = error.response.data;
      // Errores de validación express-validator (array)
      const message = data?.error
        || (Array.isArray(data?.errors) && data.errors[0]?.msg)
        || 'Server error';
      return Promise.reject(new Error(message));
    }
    if (error.request) {
      return Promise.reject(new Error('No response from server. Check your connection.'));
    }
    return Promise.reject(error);
  }
);

export default api;
