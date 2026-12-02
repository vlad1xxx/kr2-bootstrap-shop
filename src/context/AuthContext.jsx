import { createContext, useCallback, useContext, useMemo } from 'react';
import { usePersistentState } from '../lib/storage.js';

/* Учебная авторизация без сервера: пользователи хранятся в localStorage,
   пароль — только в виде SHA-256-хеша с «солью» из e-mail. */

const AuthContext = createContext(null);

const normalizeEmail = (email) => String(email || '').trim().toLowerCase();

async function hashPassword(email, password) {
  const text = `zacep:${normalizeEmail(email)}:${password}`;
  if (window.crypto?.subtle) {
    const buffer = await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return Array.from(new Uint8Array(buffer), (b) => b.toString(16).padStart(2, '0')).join('');
  }
  // crypto.subtle есть только на https и localhost — на всякий случай простой запасной хеш
  let h = 0;
  for (let i = 0; i < text.length; i += 1) h = (Math.imul(31, h) + text.charCodeAt(i)) | 0;
  return `fallback-${h >>> 0}`;
}

const publicUser = (user) => {
  if (!user) return null;
  const { passwordHash, ...rest } = user;
  return rest;
};

export function AuthProvider({ children }) {
  const [users, setUsers] = usePersistentState('zc-users', []);
  const [session, setSession] = usePersistentState('zc-session', null);

  const current = useMemo(() => users.find((u) => u.email === session) || null, [users, session]);

  const register = useCallback(async ({ name, email, phone, password }) => {
    const key = normalizeEmail(email);
    if (users.some((u) => u.email === key)) {
      return { ok: false, field: 'email', error: 'Пользователь с таким e-mail уже зарегистрирован. Войдите.' };
    }
    const user = {
      name: name.trim(),
      email: key,
      phone: phone.trim(),
      level: 'новичок',
      news: false,
      createdAt: new Date().toISOString(),
      passwordHash: await hashPassword(key, password),
    };
    setUsers((list) => [...list, user]);
    setSession(key);
    return { ok: true, user: publicUser(user) };
  }, [users, setUsers, setSession]);

  const login = useCallback(async ({ email, password }) => {
    const key = normalizeEmail(email);
    const user = users.find((u) => u.email === key);
    if (!user) return { ok: false, field: 'email', error: 'Пользователь с таким e-mail не найден.' };
    if (user.passwordHash !== await hashPassword(key, password)) {
      return { ok: false, field: 'password', error: 'Неверный пароль.' };
    }
    setSession(key);
    return { ok: true, user: publicUser(user) };
  }, [users, setSession]);

  const logout = useCallback(() => setSession(null), [setSession]);

  const updateProfile = useCallback((patch) => {
    setUsers((list) => list.map((u) => (u.email === session ? { ...u, ...patch, email: u.email, passwordHash: u.passwordHash } : u)));
  }, [session, setUsers]);

  const changePassword = useCallback(async (oldPassword, newPassword) => {
    const user = users.find((u) => u.email === session);
    if (!user) return { ok: false, error: 'Сначала войдите.' };
    if (user.passwordHash !== await hashPassword(user.email, oldPassword)) {
      return { ok: false, field: 'old', error: 'Текущий пароль указан неверно.' };
    }
    const passwordHash = await hashPassword(user.email, newPassword);
    setUsers((list) => list.map((u) => (u.email === user.email ? { ...u, passwordHash } : u)));
    return { ok: true };
  }, [users, session, setUsers]);

  const value = useMemo(() => ({
    user: publicUser(current),
    isAuthenticated: Boolean(current),
    register,
    login,
    logout,
    updateProfile,
    changePassword,
  }), [current, register, login, logout, updateProfile, changePassword]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
