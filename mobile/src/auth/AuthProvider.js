import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { api, clearAuthToken, readAuthToken, saveAuthToken } from '../lib/api';

const AuthContext = createContext(null);

function userFromResponse(response) {
  const user = response.data?.data?.user;
  if (!user) throw new Error('Respons autentikasi tidak valid.');
  return user;
}

async function persistNativeToken(response) {
  if (Platform.OS === 'web') return;
  const token = response.data?.data?.accessToken;
  if (!token) throw new Error('Token sesi tidak diterima. Silakan coba lagi.');
  try {
    await saveAuthToken(token);
  } catch {
    throw new Error('Sesi aman tidak dapat disimpan di perangkat ini.');
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    async function restoreSession() {
      try {
        if (Platform.OS !== 'web' && !(await readAuthToken())) return;
        const response = await api.get('/auth/me');
        if (mounted) setUser(userFromResponse(response));
      } catch (error) {
        if (Platform.OS !== 'web' && error?.response?.status === 401) {
          await clearAuthToken().catch(() => {});
        }
        if (mounted) setUser(null);
      } finally {
        if (mounted) setLoading(false);
      }
    }
    restoreSession();
    return () => { mounted = false; };
  }, []);

  const login = useCallback(async (credentials) => {
    const response = await api.post('/auth/login', credentials);
    await persistNativeToken(response);
    const nextUser = userFromResponse(response);
    setUser(nextUser);
    return nextUser;
  }, []);

  const register = useCallback(async (details) => {
    const response = await api.post('/auth/register', details);
    await persistNativeToken(response);
    const nextUser = userFromResponse(response);
    setUser(nextUser);
    return nextUser;
  }, []);

  const logout = useCallback(async () => {
    await api.post('/auth/logout');
    await clearAuthToken();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth harus digunakan di dalam AuthProvider.');
  return context;
}
