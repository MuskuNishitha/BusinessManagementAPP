import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import { API_URL } from './config';

const api = axios.create({ baseURL: API_URL, timeout: 12000 });
const tokenKey = 'business-manager.session';
const Session = createContext(null);

export function requestError(error) {
  const response = error.response?.data;
  if (Array.isArray(response?.data)) {
    return response.data[0]?.message ?? response.message;
  }
  if (response?.message) return response.message;
  if (axios.isAxiosError(error))
    return 'Could not reach the server. Check your connection and try again.';
  return 'Could not access your saved session. Please try again.';
}

export function SessionProvider({ children }) {
  const [state, setState] = useState({ status: 'loading' });

  const logout = useCallback(async () => {
    await AsyncStorage.removeItem(tokenKey);
    setState({ status: 'signedOut' });
  }, []);

  const restore = useCallback(async () => {
    setState({ status: 'loading' });
    try {
      const token = await AsyncStorage.getItem(tokenKey);
      if (!token) {
        setState({ status: 'signedOut' });
        return;
      }
      const { data } = await api.get('/auth/me', {
        headers: { Authorization: 'Bearer ' + token },
      });
      setState({ status: 'signedIn', user: data.data, token });
    } catch (error) {
      if (error.response?.status === 401) {
        try {
          await logout();
          return;
        } catch (storageError) {
          setState({ status: 'error', message: requestError(storageError) });
          return;
        }
      }
      setState({ status: 'error', message: requestError(error) });
    }
  }, [logout]);

  useEffect(() => {
    restore();
  }, [restore]);

  async function authenticate(mode, fields) {
    const { data } = await api.post('/auth/' + mode, fields);
    await AsyncStorage.setItem(tokenKey, data.data.token);
    setState({ status: 'signedIn', user: data.data.user, token: data.data.token });
  }

  return (
    <Session.Provider value={{ ...state, restore, authenticate, logout, api }}>
      {children}
    </Session.Provider>
  );
}

export const useSession = () => useContext(Session);
