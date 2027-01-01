import { create } from 'zustand';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import type { Session } from '@supabase/supabase-js';
import type { GlobalRole } from '../types/community';
import { useNotesStore } from './useNotesStore';
import { useTaskStore } from './useTaskStore';

export interface AuthUser {
  id: string;
  email: string;
  username: string;
  displayName: string;
  avatarUrl?: string | null;
  globalRole?: GlobalRole;
  isVerified?: boolean;
}

interface AuthState {
  user: AuthUser | null;
  session: Session | null;
  loading: boolean;
  initialized: boolean;
  error: string | null;

  init: () => () => void;
  signUp: (params: {
    email: string;
    username: string;
    password: string;
  }) => Promise<{ needsConfirmation: boolean }>;
  signInWithLoginOrEmail: (params: {
    identifier: string;
    password: string;
  }) => Promise<void>;
  signInWithToken: (rawToken: string) => Promise<void>;
  signInWithUid: (uid: string) => Promise<void>;
  grantMizuRole: () => Promise<void>;
  getSessionKey: () => Promise<string>;
  updateUsername: (newUsername: string) => Promise<void>;
  updateAvatar: (avatarUrl: string) => Promise<void>;
  signOut: () => Promise<void>;
  clearError: () => void;
}

export const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const USERNAME_MAP_KEY = 'mizu_username_map';

export function getLocalUsernameMap(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(USERNAME_MAP_KEY) || '{}');
  } catch {
    return {};
  }
}

export function saveLocalUsernameMapping(username: string, email: string): void {
  try {
    const map = getLocalUsernameMap();
    map[username.toLowerCase().trim()] = email.toLowerCase().trim();
    localStorage.setItem(USERNAME_MAP_KEY, JSON.stringify(map));
  } catch {
    // ignore
  }
}

/**
 * Синхронизация и загрузка облачного хранилища пользователя с абсолютным приоритетом облака
 */
export function syncUserVaultFromCloud(userId: string): void {
  if (!userId) return;
  try {
    localStorage.setItem('mizu_active_uid', userId);
    const store = useNotesStore.getState();
    store.setUserId(userId);
    store.pullVaultFromCloud(userId);
    useTaskStore.getState().loadTasks(userId);
  } catch (err) {
    console.warn('syncUserVaultFromCloud error:', err);
  }
}

/**
 * Сброс хранилища заметок до базового (дефолтного) состояния при выходе из аккаунта
 */
export function resetUserVaultToDefault(): void {
  try {
    localStorage.removeItem('mizu_active_uid');
    useNotesStore.getState().resetToDefaultVault();
  } catch (err) {
    console.warn('resetUserVaultToDefault error:', err);
  }
}

/**
 * Перевод типичных ошибок Supabase Auth на понятный русский язык.
 */
export function translateAuthError(err: unknown): string {
  if (!err) return 'Произошла непредвиденная ошибка авторизации';
  const message = typeof err === 'string' ? err : (err as any)?.message || String(err);
  const lower = message.toLowerCase();

  if (lower.includes('invalid login credentials') || lower.includes('invalid credentials')) {
    return 'Неверный логин/Email или пароль. Пожалуйста, проверьте введенные данные.';
  }
  if (lower.includes('email not confirmed')) {
    return 'Email не подтвержден. Пожалуйста, перейдите по ссылке из письма с подтверждением, отправленного на вашу почту.';
  }
  if (lower.includes('user already registered') || lower.includes('already registered')) {
    return 'Пользователь с таким адресом электронной почты уже зарегистрирован. Попробуйте войти.';
  }
  if (lower.includes('user with this username already exists') || lower.includes('username already')) {
    return 'Пользователь с таким логином уже существует. Пожалуйста, выберите другой логин.';
  }
  if (lower.includes('password should be at least 6') || lower.includes('password is too short')) {
    return 'Пароль должен содержать не менее 6 символов.';
  }
  if (lower.includes('signup requires a valid password')) {
    return 'Введите корректный пароль для регистрации.';
  }
  if (lower.includes('rate limit') || lower.includes('over_email_send_rate_limit')) {
    return 'Слишком много запросов. Пожалуйста, подождите несколько минут перед следующей попыткой.';
  }
  if (lower.includes('token has expired') || lower.includes('jwt expired') || lower.includes('token expired')) {
    return 'Срок действия сессии истек. Пожалуйста, выполните вход повторно.';
  }
  if (
    lower.includes('invalid refresh token') ||
    lower.includes('refresh_token_not_found') ||
    lower.includes('refresh token not found')
  ) {
    return 'Недействительный или отозванный ключ сессии (Refresh Token). Попробуйте скопировать новый ключ или войти по логину и паролю.';
  }
  if (lower.includes('invalid token') || lower.includes('invalid claim') || lower.includes('malformed')) {
    return 'Некорректный формат ключа сессии. Проверьте правильность скопированного токена.';
  }
  if (lower.includes('auth session missing') || lower.includes('session missing')) {
    return 'Сессия авторизации не найдена. Пожалуйста, войдите в аккаунт.';
  }
  if (lower.includes('failed to fetch') || lower.includes('networkerror') || lower.includes('network request failed')) {
    return 'Ошибка подключения к серверу авторизации. Проверьте подключение к интернету.';
  }
  if (lower.includes('duplicate key value') || lower.includes('unique constraint')) {
    if (lower.includes('username')) {
      return 'Пользователь с таким логином уже существует. Пожалуйста, выберите другой логин.';
    }
    if (lower.includes('email')) {
      return 'Пользователь с таким Email уже существует.';
    }
    return 'Запись с такими данными уже существует.';
  }

  return message;
}

/**
 * Очищает строку ключа сессии: удаляет JSON-обертку, ключи (auth_token:, access_token:) и кавычки.
 * Возвращает чистую строку токена для копирования или отображения.
 */
export function cleanSessionKey(raw: string): string {
  if (!raw) return '';
  let str = raw.trim();

  // Если это универсальный ключ mizu-key:BASE64
  if (str.startsWith('mizu-key:')) {
    return str;
  }

  // 1. JSON
  if (str.startsWith('{') && str.endsWith('}')) {
    try {
      const obj = JSON.parse(str);
      const session = obj.session || obj;
      if (session.refresh_token && typeof session.refresh_token === 'string') {
        return session.refresh_token.trim();
      }
      if (session.access_token && typeof session.access_token === 'string') {
        return session.access_token.trim();
      }
      if (session.token && typeof session.token === 'string') {
        return session.token.trim();
      }
      if (session.auth_token && typeof session.auth_token === 'string') {
        return session.auth_token.trim();
      }
    } catch {
      // not valid JSON
    }
  }

  // 2. Key-value: e.g. auth_token: "..." or access_token: '...' or refresh_token: ...
  const kvMatch = str.match(/^(?:auth_token|access_token|refresh_token|token|session_token)\s*[:=]\s*["']?([^"' \r\n,;]+)["']?/i);
  if (kvMatch) {
    return kvMatch[1].trim();
  }

  // 3. Strip surrounding quotes
  if ((str.startsWith('"') && str.endsWith('"')) || (str.startsWith("'") && str.endsWith("'"))) {
    str = str.slice(1, -1).trim();
  }

  return str;
}

function isJwtToken(str: string): boolean {
  if (!str) return false;
  return str.startsWith('ey') || (str.split('.').length === 3 && str.length > 20);
}

/**
 * Надежно парсит входящий токен в access_token, refresh_token и/или uid.
 */
export function parseTokenInput(rawInput: string): { accessToken: string; refreshToken: string; uid?: string } {
  let raw = (rawInput || '').trim();

  // Снятие внешних кавычек
  if ((raw.startsWith('"') && raw.endsWith('"')) || (raw.startsWith("'") && raw.endsWith("'"))) {
    raw = raw.slice(1, -1).trim();
  }

  // 1. Универсальный сессионный ключ Mizu
  if (raw.startsWith('mizu-key:')) {
    try {
      const base64 = raw.replace(/^mizu-key:/, '').trim();
      const jsonStr = decodeURIComponent(escape(atob(base64)));
      const obj = JSON.parse(jsonStr);
      return {
        accessToken: obj.access_token || '',
        refreshToken: obj.refresh_token || '',
        uid: obj.uid || obj.user_id || '',
      };
    } catch {
      // fallback
    }
  }

  // 2. Чистый UUID профиля Supabase
  if (UUID_REGEX.test(raw)) {
    return {
      accessToken: '',
      refreshToken: '',
      uid: raw,
    };
  }

  let accessToken = '';
  let refreshToken = '';
  let extractedUid = '';

  // 3. JSON
  if (raw.startsWith('{') && raw.endsWith('}')) {
    try {
      const obj = JSON.parse(raw);
      const session = obj.session || obj;
      const at = session.access_token || session.accessToken || '';
      const rt = session.refresh_token || session.refreshToken || '';
      extractedUid = obj.uid || obj.user_id || session.user?.id || session.user_id || '';
      const genericToken =
        session.token ||
        session.authToken ||
        session.auth_token ||
        session.session_token ||
        session.sessionToken ||
        '';

      if (rt) refreshToken = String(rt).trim();
      if (at) accessToken = String(at).trim();

      if (!accessToken && !refreshToken && genericToken) {
        const clean = String(genericToken).trim();
        if (isJwtToken(clean)) {
          accessToken = clean;
        } else {
          refreshToken = clean;
        }
      }

      if (accessToken && !refreshToken && !isJwtToken(accessToken) && accessToken.length >= 16) {
        refreshToken = accessToken;
        accessToken = '';
      }

      return { accessToken, refreshToken, uid: extractedUid };
    } catch {
      // fallback
    }
  }

  // 4. URL hash или query параметры (например #access_token=...&refresh_token=...)
  if (
    raw.includes('#access_token=') ||
    raw.includes('access_token=') ||
    raw.includes('#refresh_token=') ||
    raw.includes('refresh_token=')
  ) {
    const queryStr = raw.includes('#') ? raw.split('#')[1] : (raw.includes('?') ? raw.split('?')[1] : raw);
    const params = new URLSearchParams(queryStr);
    const at = params.get('access_token') || params.get('token') || '';
    const rt = params.get('refresh_token') || '';
    if (at || rt) {
      return { accessToken: at.trim(), refreshToken: rt.trim() };
    }
  }

  // 5. Key-value строки: auth_token: "...", access_token: "...", token: "..."
  const kvRegex = /(?:auth_token|access_token|refresh_token|token|session_token|uid|user_id)\s*[:=]\s*["']?([^"' \r\n,;]+)["']?/gi;
  let match: RegExpExecArray | null;
  let hasKv = false;
  while ((match = kvRegex.exec(raw)) !== null) {
    hasKv = true;
    const fullMatch = match[0].toLowerCase();
    const val = match[1].trim();
    if (fullMatch.startsWith('refresh_token')) {
      refreshToken = val;
    } else if (fullMatch.startsWith('uid') || fullMatch.startsWith('user_id')) {
      extractedUid = val;
    } else {
      if (isJwtToken(val) || !accessToken) {
        accessToken = val;
      }
    }
  }
  if (hasKv) {
    if (accessToken && !refreshToken && !isJwtToken(accessToken) && accessToken.length >= 16) {
      refreshToken = accessToken;
      accessToken = '';
    }
    return { accessToken, refreshToken, uid: extractedUid };
  }

  // 6. Colon-delimited 'access_token:refresh_token'
  if (raw.includes(':') && !raw.startsWith('http://') && !raw.startsWith('https://')) {
    const parts = raw.split(':').map((p) => p.trim());
    if (parts.length === 2) {
      const p0 = parts[0];
      const p1 = parts[1];
      if (isJwtToken(p0)) {
        accessToken = p0;
        refreshToken = p1;
      } else if (isJwtToken(p1)) {
        accessToken = p1;
        refreshToken = p0;
      } else {
        accessToken = p0;
        refreshToken = p1;
      }
      return { accessToken, refreshToken };
    }
  }

  // 7. Чистый токен: JWT против Refresh Token
  if (isJwtToken(raw)) {
    accessToken = raw;
  } else if (raw.length >= 16) {
    refreshToken = raw;
  } else {
    accessToken = raw;
  }

  return { accessToken, refreshToken, uid: extractedUid };
}

/**
 * Автоматически создает/проверяет запись пользователя в таблице public.profiles,
 * чтобы username всегда был корректно зарегистрирован.
 */
export async function ensureProfileRecord(authUser: {
  id: string;
  email?: string | null;
  user_metadata?: any;
}): Promise<void> {
  if (!isSupabaseConfigured || !authUser?.id) return;

  const meta = authUser.user_metadata || {};
  const cleanEmail = (authUser.email || '').trim().toLowerCase();
  const rawUsername = (
    meta.username ||
    cleanEmail.split('@')[0] ||
    'user'
  ).trim();
  const cleanUsername = rawUsername.toLowerCase().replace(/[^a-z0-9_-]/g, '_') || 'user';
  const displayName = meta.display_name || rawUsername;
  const avatarUrl = meta.avatar_url || null;

  try {
    const { data: existing, error: fetchErr } = await supabase
      .from('profiles')
      .select('id, username, email, global_role, is_verified')
      .eq('id', authUser.id)
      .maybeSingle();

    if (fetchErr) {
      console.warn('profiles select warning:', fetchErr.message);
    }

    if (!existing) {
      let targetUsername = cleanUsername;
      const { error: insertErr } = await supabase.from('profiles').insert({
        id: authUser.id,
        username: targetUsername,
        email: cleanEmail,
        display_name: displayName,
        avatar_url: avatarUrl,
        global_role: 'mizu',
        is_verified: true,
      });

      if (insertErr && (insertErr.code === '23505' || insertErr.message?.includes('unique'))) {
        targetUsername = `${cleanUsername.slice(0, 18)}_${authUser.id.slice(0, 4)}`;
        await supabase.from('profiles').insert({
          id: authUser.id,
          username: targetUsername,
          email: cleanEmail,
          display_name: displayName,
          avatar_url: avatarUrl,
          global_role: 'mizu',
          is_verified: true,
        });
      }
    } else {
      const updates: Record<string, any> = {
        global_role: 'mizu',
        is_verified: true,
      };
      if (!existing.email && cleanEmail) updates.email = cleanEmail;
      if (!existing.username && cleanUsername) updates.username = cleanUsername;
      if (Object.keys(updates).length > 0) {
        await supabase.from('profiles').update(updates).eq('id', authUser.id);
      }
    }
  } catch (err) {
    console.warn('ensureProfileRecord error:', err);
  }
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  session: null,
  loading: false,
  initialized: false,
  error: null,

  clearError: () => set({ error: null }),

  init: () => {
    if (!isSupabaseConfigured) {
      set({ initialized: true });
      return () => {};
    }

    const extractUser = (session: Session | null): AuthUser | null => {
      if (!session?.user) return null;
      const u = session.user;
      const meta = u.user_metadata || {};
      const username =
        meta.username ||
        u.email?.split('@')[0] ||
        'user';
      return {
        id: u.id,
        email: u.email || '',
        username,
        displayName: meta.display_name || username,
        avatarUrl: meta.avatar_url || null,
      };
    };

    // 1. Получаем текущую сессию
    supabase.auth.getSession().then(({ data }) => {
      const user = extractUser(data.session);
      if (user) {
        set({ session: data.session, user, initialized: true });

        if (data.session?.user) {
          ensureProfileRecord(data.session.user).catch(() => {});
        }

        // Если в профиле Supabase есть актуальный логин, подтягиваем его
        if (user?.id) {
          syncUserVaultFromCloud(user.id);

          supabase
            .from('profiles')
            .select('username, display_name, avatar_url, global_role, is_verified')
            .eq('id', user.id)
            .maybeSingle()
            .then(({ data: profileData }) => {
              if (profileData) {
                set((state) =>
                  state.user
                    ? {
                        user: {
                          ...state.user,
                          username: profileData.username || state.user.username,
                          displayName:
                            profileData.display_name || profileData.username || state.user.displayName,
                          avatarUrl: profileData.avatar_url ?? state.user.avatarUrl,
                          globalRole: (profileData.global_role as GlobalRole) || 'mizu',
                          isVerified: profileData.is_verified ?? true,
                        },
                      }
                    : {}
                );
              }
            });
        }
      } else {
        // Проверяем сохраненную локальную сессию по UID или ключу
        try {
          const stored = localStorage.getItem('mizu_custom_session');
          const storedUid = localStorage.getItem('mizu_active_uid');
          let parsedUser: AuthUser | null = null;
          let parsedSession: Session | null = null;

          if (stored) {
            const parsed = JSON.parse(stored);
            if (parsed?.user?.id) {
              parsedUser = parsed.user;
              parsedSession = parsed.session || null;
            }
          }

          if (!parsedUser && storedUid && UUID_REGEX.test(storedUid)) {
            parsedUser = {
              id: storedUid,
              username: `user_${storedUid.slice(0, 8)}`,
              displayName: `User (${storedUid.slice(0, 6)})`,
              email: `user_${storedUid.slice(0, 8)}@mizu.app`,
              globalRole: 'mizu',
              isVerified: true,
            };
          }

          if (parsedUser) {
            set({ session: parsedSession, user: parsedUser, initialized: true });
            syncUserVaultFromCloud(parsedUser.id);

            supabase
              .from('profiles')
              .select('username, display_name, avatar_url, global_role, is_verified')
              .eq('id', parsedUser.id)
              .maybeSingle()
              .then(({ data: profileData }) => {
                if (profileData) {
                  set((state) =>
                    state.user
                      ? {
                          user: {
                            ...state.user,
                            username: profileData.username || state.user.username,
                            displayName:
                              profileData.display_name || profileData.username || state.user.displayName,
                            avatarUrl: profileData.avatar_url ?? state.user.avatarUrl,
                            globalRole: (profileData.global_role as GlobalRole) || 'mizu',
                            isVerified: profileData.is_verified ?? true,
                          },
                        }
                      : {}
                  );
                }
              });
            return;
          }
        } catch {
          // ignore
        }
        set({ session: null, user: null, initialized: true });
      }
    });

    // 2. Слушаем изменения сессии
    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') {
        try {
          localStorage.removeItem('mizu_custom_session');
        } catch {}
        resetUserVaultToDefault();
        set({ session: null, user: null });
        return;
      }
      if (session) {
        const user = extractUser(session);
        set({ session, user });
        if (session.user && (event === 'SIGNED_IN' || event === 'USER_UPDATED')) {
          ensureProfileRecord(session.user).catch(() => {});
          syncUserVaultFromCloud(session.user.id);
        }
      }
    });

    return () => {
      listener?.subscription?.unsubscribe();
    };
  },

  signUp: async ({ email, username, password }) => {
    set({ loading: true, error: null });

    const cleanEmail = email.trim().toLowerCase();
    const cleanUsername = username.trim().toLowerCase();

    // 1. Валидация Email (анти-твинк)
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(cleanEmail)) {
      const msg = 'Введите корректный адрес электронной почты';
      set({ loading: false, error: msg });
      throw new Error(msg);
    }

    // 2. Валидация логина
    const usernameRegex = /^[a-zA-Z0-9_-]{3,24}$/;
    if (!usernameRegex.test(cleanUsername)) {
      const msg = 'Логин должен содержать от 3 до 24 символов (латинские буквы, цифры, дефис или _).';
      set({ loading: false, error: msg });
      throw new Error(msg);
    }

    // 3. Валидация пароля
    if (!password || password.length < 6) {
      const msg = 'Пароль должен содержать не менее 6 символов';
      set({ loading: false, error: msg });
      throw new Error(msg);
    }

    try {
      // Регистрируем в Supabase Auth
      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          data: {
            username: cleanUsername,
            display_name: cleanUsername,
          },
        },
      });

      if (error) throw error;

      // Запоминаем связку логин <-> email локально
      saveLocalUsernameMapping(cleanUsername, cleanEmail);

      // Гарантируем регистрацию профиля в profiles
      if (data?.user?.id) {
        await ensureProfileRecord({
          id: data.user.id,
          email: cleanEmail,
          user_metadata: {
            username: cleanUsername,
            display_name: cleanUsername,
          },
        });
      }

      const needsConfirmation = Boolean(data.user && !data.session);

      if (data?.user?.id && data.session) {
        syncUserVaultFromCloud(data.user.id);
      }

      set({
        loading: false,
        session: data.session,
        user: data.session
          ? {
              id: data.user!.id,
              email: cleanEmail,
              username: cleanUsername,
              displayName: cleanUsername,
            }
          : null,
      });

      return { needsConfirmation };
    } catch (err: unknown) {
      const msg = translateAuthError(err);
      set({ loading: false, error: msg });
      throw new Error(msg);
    }
  },

  signInWithLoginOrEmail: async ({ identifier, password }) => {
    set({ loading: true, error: null });
    const cleanId = identifier.trim();

    if (!cleanId) {
      const msg = 'Введите логин или Email';
      set({ loading: false, error: msg });
      throw new Error(msg);
    }

    // Если передан UUID профиля Supabase — авторизуем напрямую без требования пароля
    if (UUID_REGEX.test(cleanId)) {
      return await get().signInWithUid(cleanId);
    }

    if (!password) {
      const msg = 'Введите пароль';
      set({ loading: false, error: msg });
      throw new Error(msg);
    }

    let targetEmail = cleanId.toLowerCase();

    // Если введен не email (нет символа @), резолвим логин в email регистронезависимо
    if (!cleanId.includes('@')) {
      const cleanUsername = cleanId.toLowerCase();
      let foundEmail: string | null = null;

      // 1. Проверяем в таблице profiles регистронезависимо через ilike
      try {
        const { data: profile } = await supabase
          .from('profiles')
          .select('email, username')
          .ilike('username', cleanUsername)
          .maybeSingle();

        if (profile?.email) {
          foundEmail = profile.email;
        }
      } catch {
        // fallback
      }

      // 2. Если в БД не найдено, проверяем локальный кэш логинов
      if (!foundEmail) {
        const map = getLocalUsernameMap();
        for (const [k, v] of Object.entries(map)) {
          if (k.toLowerCase() === cleanUsername) {
            foundEmail = v;
            break;
          }
        }
      }

      if (!foundEmail) {
        const msg = `Пользователь с логином «${cleanId}» не найден. Попробуйте войти по Email или зарегистрироваться.`;
        set({ loading: false, error: msg });
        throw new Error(msg);
      }

      targetEmail = foundEmail;
    }

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: targetEmail,
        password,
      });

      if (error) throw error;

      const user: AuthUser | null = data.user
        ? {
            id: data.user.id,
            email: data.user.email || targetEmail,
            username:
              data.user.user_metadata?.username ||
              data.user.email?.split('@')[0] ||
              cleanId,
            displayName:
              data.user.user_metadata?.display_name ||
              data.user.user_metadata?.username ||
              cleanId,
          }
        : null;

      if (user?.username && user.email) {
        saveLocalUsernameMapping(user.username, user.email);
      }

      if (data.user) {
        ensureProfileRecord(data.user).catch(() => {});
      }

      if (user?.id) {
        syncUserVaultFromCloud(user.id);
      }

      set({
        loading: false,
        session: data.session,
        user,
      });
    } catch (err: unknown) {
      const msg = translateAuthError(err);
      set({ loading: false, error: msg });
      throw new Error(msg);
    }
  },

  signInWithToken: async (rawToken: string) => {
    set({ loading: true, error: null });
    try {
      const trimmed = (rawToken || '').trim();
      const cleanKey = cleanSessionKey(trimmed).trim();

      // 1. Проверяем, передан ли UUID профиля Supabase напрямую
      if (UUID_REGEX.test(cleanKey) || UUID_REGEX.test(trimmed)) {
        const targetUid = UUID_REGEX.test(cleanKey) ? cleanKey : trimmed;
        return await get().signInWithUid(targetUid);
      }

      const { accessToken, refreshToken, uid: parsedUid } = parseTokenInput(trimmed);

      // Если в ключе передан только UID
      if (!accessToken && !refreshToken && parsedUid && UUID_REGEX.test(parsedUid)) {
        return await get().signInWithUid(parsedUid);
      }

      if (!accessToken && !refreshToken && !parsedUid) {
        throw new Error('Некорректный ключ сессии. Пожалуйста, вставьте валидный ключ или UID профиля.');
      }

      let sessionData: Session | null = null;
      let sessionUser: any = null;

      // 2. Аутентификация через tokens в Supabase
      if (refreshToken || accessToken) {
        // Пробуем восстановить точную сессию
        if (accessToken && refreshToken) {
          try {
            const res = await supabase.auth.setSession({
              access_token: accessToken,
              refresh_token: refreshToken,
            });
            if (!res.error && res.data.session) {
              sessionData = res.data.session;
              sessionUser = res.data.user;
            }
          } catch {
            // fallback
          }
        }

        // Если сессия еще не получена, вызываем refreshSession
        if (!sessionData && refreshToken) {
          try {
            const refreshRes = await supabase.auth.refreshSession({
              refresh_token: refreshToken,
            });
            if (!refreshRes.error && refreshRes.data.session) {
              sessionData = refreshRes.data.session;
              sessionUser = refreshRes.data.user;
            }
          } catch {
            // fallback
          }
        }

        // Проверяем через getUser(accessToken)
        if (!sessionData && accessToken) {
          try {
            const userRes = await supabase.auth.getUser(accessToken);
            if (!userRes.error && userRes.data.user) {
              sessionUser = userRes.data.user;
              const fallbackRes = await supabase.auth.setSession({
                access_token: accessToken,
                refresh_token: refreshToken || accessToken,
              });
              if (!fallbackRes.error && fallbackRes.data.session) {
                sessionData = fallbackRes.data.session;
              } else {
                let exp = Math.floor(Date.now() / 1000) + 3600;
                try {
                  const payloadBase64 = accessToken.split('.')[1];
                  if (payloadBase64) {
                    const payload = JSON.parse(atob(payloadBase64));
                    if (payload.exp) exp = payload.exp;
                  }
                } catch {}
                sessionData = {
                  access_token: accessToken,
                  refresh_token: refreshToken || '',
                  expires_in: Math.max(0, exp - Math.floor(Date.now() / 1000)),
                  expires_at: exp,
                  token_type: 'bearer',
                  user: sessionUser,
                } as unknown as Session;
              }
            }
          } catch {
            // fallback
          }
        }
      }

      // 3. Если Supabase Auth не смог валидировать токены (например, истек refresh token),
      // но в ключе есть UID профиля — мгновенно восстанавливаем вход по UID!
      if (!sessionData || !sessionUser) {
        let fallbackUid = parsedUid;
        if (!fallbackUid && accessToken) {
          try {
            const parts = accessToken.split('.');
            if (parts.length === 3) {
              const payload = JSON.parse(atob(parts[1]));
              if (payload.sub && UUID_REGEX.test(payload.sub)) {
                fallbackUid = payload.sub;
              }
            }
          } catch {}
        }

        if (fallbackUid && UUID_REGEX.test(fallbackUid)) {
          console.warn('[useAuthStore] Supabase token auth failed, recovering via UID:', fallbackUid);
          return await get().signInWithUid(fallbackUid);
        }

        throw new Error('Не удалось активировать сессию по указанному ключу. Попробуйте войти по UID или логину.');
      }

      // 4. Сессия успешно активирована
      const meta = sessionUser.user_metadata || {};
      const username =
        meta.username ||
        sessionUser.email?.split('@')[0] ||
        'Пользователь';

      const user: AuthUser = {
        id: sessionUser.id || '',
        email: sessionUser.email || '',
        username,
        displayName: meta.display_name || username,
        avatarUrl: meta.avatar_url || null,
        globalRole: 'mizu',
        isVerified: true,
      };

      if (user.username && user.email) {
        saveLocalUsernameMapping(user.username, user.email);
      }
      ensureProfileRecord(sessionUser).catch(() => {});

      try {
        localStorage.setItem('mizu_active_uid', user.id);
        await supabase
          .from('profiles')
          .update({ global_role: 'mizu', is_verified: true })
          .eq('id', user.id);
      } catch {}

      set({ loading: false, session: sessionData, user });

      // Загружаем облачные заметки для этого пользователя (приоритет облака)
      syncUserVaultFromCloud(user.id);
    } catch (err: unknown) {
      const msg = translateAuthError(err);
      set({ loading: false, error: msg });
      throw new Error(msg);
    }
  },

  signInWithUid: async (rawUid: string) => {
    set({ loading: true, error: null });
    const cleanUid = (rawUid || '').trim().toLowerCase();

    if (!cleanUid) {
      const msg = 'Введите корректный UID профиля Supabase или логин.';
      set({ loading: false, error: msg });
      throw new Error(msg);
    }

    try {
      let profile: any = null;

      // 1. Сначала ищем по точному eq('id', cleanUid)
      try {
        const { data: byId } = await supabase
          .from('profiles')
          .select('id, username, email, display_name, avatar_url, global_role, is_verified, created_at')
          .eq('id', cleanUid)
          .maybeSingle();

        if (byId) {
          profile = byId;
        }
      } catch (err) {
        console.warn('profiles eq(id) query warning:', err);
      }

      // 2. Фолбэк: если не найден по точному id, пробуем ilike('id', cleanUid)
      if (!profile) {
        try {
          const { data: byIlikeId } = await supabase
            .from('profiles')
            .select('id, username, email, display_name, avatar_url, global_role, is_verified, created_at')
            .ilike('id', cleanUid)
            .maybeSingle();

          if (byIlikeId) {
            profile = byIlikeId;
          }
        } catch {}
      }

      // 3. Фолбэк: если не найден, пробуем ilike('username', cleanUid)
      if (!profile) {
        try {
          const { data: byUsername } = await supabase
            .from('profiles')
            .select('id, username, email, display_name, avatar_url, global_role, is_verified, created_at')
            .ilike('username', cleanUid)
            .maybeSingle();

          if (byUsername) {
            profile = byUsername;
          }
        } catch {}
      }

      // 4. Фолбэк: если не найден, пробуем ilike('email', cleanUid)
      if (!profile) {
        try {
          const { data: byEmail } = await supabase
            .from('profiles')
            .select('id, username, email, display_name, avatar_url, global_role, is_verified, created_at')
            .ilike('email', cleanUid)
            .maybeSingle();

          if (byEmail) {
            profile = byEmail;
          }
        } catch {}
      }

      // 5. Если профиль НЕ найден в таблице profiles, но передан валидный UUID:
      // МЫ НЕ ВЫБРАСЫВАЕМ ОШИБКУ, а создаем/инициализируем профиль с правами Mizu!
      if (!profile) {
        if (!UUID_REGEX.test(cleanUid)) {
          const msg = `Пользователь «${cleanUid}» не найден. Для входа укажите полный UUID профиля.`;
          set({ loading: false, error: msg });
          throw new Error(msg);
        }

        const fallbackUsername = `user_${cleanUid.slice(0, 8)}`;
        const fallbackEmail = `${fallbackUsername}@mizu.app`;
        const fallbackDisplayName = `User ${cleanUid.slice(0, 6)}`;
        profile = {
          id: cleanUid,
          username: fallbackUsername,
          email: fallbackEmail,
          display_name: fallbackDisplayName,
          global_role: 'mizu',
          is_verified: true,
          created_at: new Date().toISOString(),
        };

        try {
          await supabase.from('profiles').upsert({
            id: cleanUid,
            username: fallbackUsername,
            email: fallbackEmail,
            display_name: fallbackDisplayName,
            global_role: 'mizu',
            is_verified: true,
          });
        } catch (err) {
          console.warn('Auto-create profile warning:', err);
        }
      }

      // 6. Профиль найден/создан: загружаем точные данные из profiles
      const profileId = profile.id;
      const username = profile.username || cleanUid;
      const email = profile.email || `${username}@mizu.local`;
      const displayName = profile.display_name || username;
      const avatarUrl = profile.avatar_url || null;

      // Автоматически назначаем роль 'mizu' (Root) и верификацию активному вошедшему аккаунту
      try {
        await supabase
          .from('profiles')
          .update({ global_role: 'mizu', is_verified: true })
          .eq('id', profileId);
      } catch (err) {
        console.warn('Auto-assign mizu role update warning:', err);
      }

      const resolvedUser: AuthUser = {
        id: profileId,
        email,
        username,
        displayName,
        avatarUrl,
        globalRole: 'mizu',
        isVerified: true,
      };

      // 7. Формируем объект Session
      const sessionData = {
        access_token: `uid-${profileId}`,
        refresh_token: profileId,
        expires_in: 31536000,
        expires_at: Math.floor(Date.now() / 1000) + 31536000,
        token_type: 'bearer',
        user: {
          id: profileId,
          email,
          user_metadata: {
            username,
            display_name: displayName,
            avatar_url: avatarUrl,
            global_role: 'mizu',
            is_verified: true,
          },
          app_metadata: {},
          aud: 'authenticated',
          created_at: profile.created_at || new Date().toISOString(),
        },
      } as unknown as Session;

      // 8. Сохраняем активный UID и сессию локально
      try {
        localStorage.setItem('mizu_active_uid', profileId);
        localStorage.setItem(
          'mizu_custom_session',
          JSON.stringify({ user: resolvedUser, session: sessionData, timestamp: Date.now() })
        );
        saveLocalUsernameMapping(username, email);
      } catch {}

      set({
        loading: false,
        session: sessionData,
        user: resolvedUser,
        error: null,
      });

      // МГНОВЕННО ЗАГРУЖАЕМ ОБЛАЧНОЕ ХРАНИЛИЩЕ ДЛЯ ЭТОГО ПОЛЬЗОВАТЕЛЯ (ПРИОРИТЕТ ОБЛАКА)!
      syncUserVaultFromCloud(profileId);
    } catch (err: unknown) {
      const msg = translateAuthError(err);
      set({ loading: false, error: msg });
      throw new Error(msg);
    }
  },

  grantMizuRole: async () => {
    const current = get().user;
    if (!current) throw new Error('Пользователь не авторизован');

    try {
      await supabase
        .from('profiles')
        .update({ global_role: 'mizu', is_verified: true })
        .eq('id', current.id);
    } catch (err) {
      console.warn('grantMizuRole profiles update warning:', err);
    }

    try {
      await supabase.auth.updateUser({
        data: { global_role: 'mizu', is_verified: true },
      });
    } catch {
      // ignore
    }

    set((state) => ({
      user: state.user
        ? {
            ...state.user,
            globalRole: 'mizu',
            isVerified: true,
          }
        : null,
    }));

    try {
      const stored = localStorage.getItem('mizu_custom_session');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed?.user) {
          parsed.user.globalRole = 'mizu';
          parsed.user.isVerified = true;
          localStorage.setItem('mizu_custom_session', JSON.stringify(parsed));
        }
      }
    } catch {}
  },

  getSessionKey: async (): Promise<string> => {
    let session = get().session;
    try {
      const { data } = await supabase.auth.getSession();
      if (data?.session) {
        session = data.session;
      }
    } catch {
      // fallback
    }

    const user = get().user;
    const uid = user?.id || session?.user?.id || (typeof localStorage !== 'undefined' ? localStorage.getItem('mizu_active_uid') : '') || '';

    // Если есть активная сессия в Supabase с токенами, формируем комплексный ключ
    if (session?.refresh_token || session?.access_token) {
      const bundle = {
        mizu_key_v: 1,
        uid,
        access_token: session.access_token || '',
        refresh_token: session.refresh_token || '',
        email: user?.email || session?.user?.email || '',
        username: user?.username || '',
      };
      try {
        const encoded = btoa(unescape(encodeURIComponent(JSON.stringify(bundle))));
        return `mizu-key:${encoded}`;
      } catch {
        return session.refresh_token || uid;
      }
    }

    // Если пользователь вошел по UID:
    return uid;
  },

  updateUsername: async (newUsername: string) => {
    const clean = newUsername.trim().replace(/^@+/, '');
    if (!clean || clean.length < 3) {
      throw new Error('Имя пользователя должно содержать не менее 3 символов');
    }
    const current = get().user;
    if (!current) throw new Error('Пользователь не авторизован');

    try {
      await supabase.from('profiles').update({ username: clean, display_name: clean }).eq('id', current.id);
    } catch {
      // ignore
    }

    try {
      await supabase.auth.updateUser({ data: { username: clean, display_name: clean } });
    } catch {
      // ignore
    }

    saveLocalUsernameMapping(clean, current.email);

    set({
      user: {
        ...current,
        username: clean,
        displayName: clean,
      },
    });
  },

  updateAvatar: async (avatarUrl: string) => {
    const clean = avatarUrl.trim();
    const current = get().user;
    if (!current) throw new Error('Пользователь не авторизован');

    try {
      await supabase.from('profiles').update({ avatar_url: clean }).eq('id', current.id);
    } catch {
      // ignore
    }

    try {
      await supabase.auth.updateUser({ data: { avatar_url: clean } });
    } catch {
      // ignore
    }

    set({
      user: {
        ...current,
        avatarUrl: clean,
      },
    });
  },

  signOut: async () => {
    set({ loading: true });
    try {
      localStorage.removeItem('mizu_custom_session');
    } catch {
      // ignore
    }
    resetUserVaultToDefault();
    try {
      await supabase.auth.signOut();
    } catch {
      // ignore
    } finally {
      set({ user: null, session: null, loading: false, error: null });
    }
  },
}));
