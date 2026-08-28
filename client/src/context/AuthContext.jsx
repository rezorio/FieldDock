import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { fetchMe, login as apiLogin, register as apiRegister } from '../api/http';
import { connectSocket, disconnectSocket } from '../socket';

const AuthContext = createContext(null);

const TOKEN_KEY = 'agriroute_token';

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [loading, setLoading] = useState(true);

  const applySession = useCallback((nextToken, nextUser) => {
    localStorage.setItem(TOKEN_KEY, nextToken);
    setToken(nextToken);
    setUser(nextUser);
    connectSocket(nextToken);
  }, []);

  const clearSession = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setUser(null);
    disconnectSocket();
  }, []);

  useEffect(() => {
    let cancelled = false;
    const boot = async () => {
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        connectSocket(token);
        const data = await fetchMe();
        if (!cancelled) setUser(data.user);
      } catch {
        if (!cancelled) clearSession();
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    boot();
    return () => {
      cancelled = true;
    };
  }, [token, clearSession]);

  const login = async (email, password) => {
    const data = await apiLogin({ email, password });
    applySession(data.token, data.user);
    return data.user;
  };

  const register = async (payload) => {
    const data = await apiRegister(payload);
    applySession(data.token, data.user);
    return data.user;
  };

  const logout = () => clearSession();

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, logout, isAuthenticated: !!user }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
