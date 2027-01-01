import React, { useState } from 'react';
import {
  X,
  LogIn,
  UserPlus,
  Key,
  Mail,
  User,
  Lock,
  AlertCircle,
  Send,
  Loader2,
} from 'lucide-react';
import { useAuthStore, UUID_REGEX } from '../../store/useAuthStore';
import { isSupabaseConfigured } from '../../lib/supabase';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultTab?: 'signin' | 'signup' | 'token';
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  defaultTab = 'signin',
}) => {
  const {
    loading,
    error,
    signUp,
    signInWithLoginOrEmail,
    signInWithToken,
    clearError,
  } = useAuthStore();

  const [tab, setTab] = useState<'signin' | 'signup' | 'token'>(defaultTab);

  // Поля входа
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Поля регистрации
  const [regEmail, setRegEmail] = useState('');
  const [regUsername, setRegUsername] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regPasswordConfirm, setRegPasswordConfirm] = useState('');
  const [regSuccessEmail, setRegSuccessEmail] = useState<string | null>(null);

  // Поле ключа
  const [sessionToken, setSessionToken] = useState('');

  // Локальная ошибка формы
  const [localError, setLocalError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSwitchTab = (newTab: 'signin' | 'signup' | 'token') => {
    setTab(newTab);
    clearError();
    setLocalError(null);
    setRegSuccessEmail(null);
  };

  const handleSignInSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);

    const idTrim = loginIdentifier.trim();
    if (!idTrim) {
      setLocalError('Введите логин, Email или UID');
      return;
    }

    // Если передан Supabase UID или ключ Mizu напрямую — входим по ключу/UID
    if (UUID_REGEX.test(idTrim) || idTrim.startsWith('mizu-key:') || idTrim.startsWith('ey')) {
      try {
        await signInWithToken(idTrim);
        onClose();
        return;
      } catch (err) {
        if (!loginPassword) {
          return;
        }
      }
    }

    if (!loginPassword) {
      setLocalError('Введите пароль');
      return;
    }

    try {
      await signInWithLoginOrEmail({
        identifier: idTrim,
        password: loginPassword,
      });
      onClose();
    } catch {
      // Ошибка сохранена в useAuthStore.error
    }
  };

  const handleSignUpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);

    const emailTrim = regEmail.trim();
    const usernameTrim = regUsername.trim();

    if (!emailTrim) {
      setLocalError('Введите адрес электронной почты');
      return;
    }
    if (!usernameTrim) {
      setLocalError('Придумайте логин для входа');
      return;
    }
    if (regPassword.length < 6) {
      setLocalError('Пароль должен содержать минимум 6 символов');
      return;
    }
    if (regPassword !== regPasswordConfirm) {
      setLocalError('Пароли не совпадают');
      return;
    }

    try {
      const res = await signUp({
        email: emailTrim,
        username: usernameTrim,
        password: regPassword,
      });

      if (res.needsConfirmation) {
        setRegSuccessEmail(emailTrim);
      } else {
        // Сразу авторизован
        onClose();
      }
    } catch {
      // Ошибка сохранена в useAuthStore.error
    }
  };

  const handleTokenSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);

    if (!sessionToken.trim()) {
      setLocalError('Вставьте ключ сессии (Refresh Token, токен доступа или JSON)');
      return;
    }

    try {
      await signInWithToken(sessionToken.trim());
      onClose();
    } catch {
      // Ошибка сохранена в useAuthStore.error
    }
  };

  const currentError = localError || error;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-bg-secondary border border-border-subtle p-6 shadow-2xl dropdown-anim"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Заголовок */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-accent/15 flex items-center justify-center text-accent">
              {tab === 'signin' && <LogIn className="w-4 h-4" />}
              {tab === 'signup' && <UserPlus className="w-4 h-4" />}
              {tab === 'token' && <Key className="w-4 h-4" />}
            </div>
            <div>
              <h3 className="text-sm font-semibold text-text-normal">
                {tab === 'signin' && 'Вход в аккаунт'}
                {tab === 'signup' && 'Регистрация аккаунта'}
                {tab === 'token' && 'Вход по ключу или UID'}
              </h3>
              <p className="text-[11px] text-text-muted">
                Синхронизация заметок и задач в PostgreSQL
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-text-muted hover:text-text-normal hover:bg-bg-hover transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {isSupabaseConfigured ? (
          <div>
            {/* Переключатель режимов: Вход / Регистрация / Ключ или UID */}
            {!regSuccessEmail && (
              <div className="flex items-center gap-1 p-1 bg-bg-primary rounded-xl border border-border-subtle mb-4 text-xs">
                <button
                  type="button"
                  onClick={() => handleSwitchTab('signin')}
                  className={`flex-1 py-1.5 rounded-lg font-medium transition flex items-center justify-center gap-1.5 ${
                    tab === 'signin'
                      ? 'bg-accent text-white shadow-sm'
                      : 'text-text-muted hover:text-text-normal'
                  }`}
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Вход</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSwitchTab('signup')}
                  className={`flex-1 py-1.5 rounded-lg font-medium transition flex items-center justify-center gap-1.5 ${
                    tab === 'signup'
                      ? 'bg-accent text-white shadow-sm'
                      : 'text-text-muted hover:text-text-normal'
                  }`}
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Регистрация</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSwitchTab('token')}
                  className={`flex-1 py-1.5 rounded-lg font-medium transition flex items-center justify-center gap-1.5 ${
                    tab === 'token'
                      ? 'bg-accent text-white shadow-sm'
                      : 'text-text-muted hover:text-text-normal'
                  }`}
                  title="Войти по ключу сессии или UID профиля"
                >
                  <Key className="w-3.5 h-3.5" />
                  <span>Ключ / UID</span>
                </button>
              </div>
            )}

            {/* Экран ожидания подтверждения почты после регистрации */}
            {regSuccessEmail ? (
              <div className="py-4 text-center space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 text-emerald-400 mx-auto flex items-center justify-center">
                  <Send className="w-6 h-6" />
                </div>
                <h4 className="text-sm font-semibold text-text-normal">
                  Подтвердите ваш Email
                </h4>
                <p className="text-xs text-text-muted leading-relaxed px-4">
                  Для защиты от твинков на адрес{' '}
                  <span className="font-medium text-text-normal">{regSuccessEmail}</span>{' '}
                  отправлено письмо со ссылкой активации. Перейдите по ней, чтобы войти в аккаунт.
                </p>
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => handleSwitchTab('signin')}
                    className="w-full py-2 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-medium transition shadow-sm"
                  >
                    Перейти ко входу
                  </button>
                </div>
              </div>
            ) : (
              <>
                {/* 1. Форма ВХОДА */}
                {tab === 'signin' && (
                  <form onSubmit={handleSignInSubmit} className="space-y-3">
                    <p className="text-xs text-text-muted mb-2">
                      Введите ваш логин, Email или секретный UID:
                    </p>

                    <div>
                      <label className="block text-xs text-text-muted mb-1 font-medium">
                        Логин, Email или UID:
                      </label>
                      <div className="relative">
                        <User className="w-4 h-4 absolute left-3 top-2.5 text-text-faint" />
                        <input
                          type="text"
                          required
                          autoFocus
                          placeholder="Логин, your@email.com или UID"
                          value={loginIdentifier}
                          onChange={(e) => setLoginIdentifier(e.target.value)}
                          className="w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-bg-primary border border-border-subtle text-text-normal outline-none focus:border-accent transition"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs text-text-muted mb-1 font-medium">
                        Пароль:
                      </label>
                      <div className="relative">
                        <Lock className="w-4 h-4 absolute left-3 top-2.5 text-text-faint" />
                        <input
                          type="password"
                          required
                          placeholder="••••••••"
                          value={loginPassword}
                          onChange={(e) => setLoginPassword(e.target.value)}
                          className="w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-bg-primary border border-border-subtle text-text-normal outline-none focus:border-accent transition"
                        />
                      </div>
                    </div>

                    {currentError && (
                      <div className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg p-2.5 flex items-start gap-2">
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                        <span>{currentError}</span>
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full py-2.5 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-semibold transition shadow-md flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                      {loading ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>Выполняется вход...</span>
                        </>
                      ) : (
                        <>
                          <LogIn className="w-3.5 h-3.5" />
                          <span>Войти</span>
                        </>
                      )}
                    </button>

                    <div className="text-center pt-1">
                      <button
                        type="button"
                        onClick={() => handleSwitchTab('signup')}
                        className="text-xs text-accent hover:underline"
                      >
                        Нет аккаунта? Зарегистрироваться
                      </button>
                    </div>
                  </form>
                )}

                {/* 2. Форма РЕГИСТРАЦИИ */}
                {tab === 'signup' && (
                  <form onSubmit={handleSignUpSubmit} className="space-y-2.5">
                    <p className="text-xs text-text-muted mb-1">
                      Email обязателен для верификации и защиты от твинков. После регистрации вы сможете входить по логину.
                    </p>

                    <div>
                      <label className="block text-xs text-text-muted mb-1 font-medium">
                        Email:
                      </label>
                      <div className="relative">
                        <Mail className="w-4 h-4 absolute left-3 top-2.5 text-text-faint" />
                        <input
                          type="email"
                          required
                          autoFocus
                          placeholder="your-email@example.com"
                          value={regEmail}
                          onChange={(e) => setRegEmail(e.target.value)}
                          className="w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-bg-primary border border-border-subtle text-text-normal outline-none focus:border-accent transition"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs text-text-muted mb-1 font-medium">
                        Логин:
                      </label>
                      <div className="relative">
                        <User className="w-4 h-4 absolute left-3 top-2.5 text-text-faint" />
                        <input
                          type="text"
                          required
                          placeholder="например, alex_mizu"
                          value={regUsername}
                          onChange={(e) => setRegUsername(e.target.value)}
                          className="w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-bg-primary border border-border-subtle text-text-normal outline-none focus:border-accent transition"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-xs text-text-muted mb-1 font-medium">
                          Пароль:
                        </label>
                        <div className="relative">
                          <Lock className="w-4 h-4 absolute left-3 top-2.5 text-text-faint" />
                          <input
                            type="password"
                            required
                            placeholder="Мин. 6 симв."
                            value={regPassword}
                            onChange={(e) => setRegPassword(e.target.value)}
                            className="w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-bg-primary border border-border-subtle text-text-normal outline-none focus:border-accent transition"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs text-text-muted mb-1 font-medium">
                          Повторите пароль:
                        </label>
                        <div className="relative">
                          <Lock className="w-4 h-4 absolute left-3 top-2.5 text-text-faint" />
                          <input
                            type="password"
                            required
                            placeholder="Повтор"
                            value={regPasswordConfirm}
                            onChange={(e) => setRegPasswordConfirm(e.target.value)}
                            className="w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-bg-primary border border-border-subtle text-text-normal outline-none focus:border-accent transition"
                          />
                        </div>
                      </div>
                    </div>

                    {currentError && (
                      <div className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg p-2.5 flex items-start gap-2">
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                        <span>{currentError}</span>
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full py-2.5 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-semibold transition shadow-md flex items-center justify-center gap-2 disabled:opacity-50 mt-1"
                    >
                      {loading ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>Регистрация...</span>
                        </>
                      ) : (
                        <>
                          <UserPlus className="w-3.5 h-3.5" />
                          <span>Создать аккаунт</span>
                        </>
                      )}
                    </button>

                    <div className="text-center pt-1">
                      <button
                        type="button"
                        onClick={() => handleSwitchTab('signin')}
                        className="text-xs text-accent hover:underline"
                      >
                        Уже есть аккаунт? Войти по логину
                      </button>
                    </div>
                  </form>
                )}

                {/* 3. Форма ВХОДА ПО КЛЮЧУ ИЛИ UID */}
                {tab === 'token' && (
                  <form onSubmit={handleTokenSubmit} className="space-y-3">
                    <p className="text-xs text-text-muted">
                      Вставьте ключ сессии (Refresh Token, JWT токен) или секретный UID профиля (UUID), чтобы войти в аккаунт:
                    </p>

                    <div>
                      <textarea
                        rows={3}
                        required
                        placeholder="Вставьте токен, ключ сессии или UID (например: e8b9f67a-1234-...)"
                        value={sessionToken}
                        onChange={(e) => setSessionToken(e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-xl bg-bg-primary border border-border-subtle text-text-normal outline-none focus:border-accent font-mono resize-none transition"
                      />
                    </div>

                    {currentError && (
                      <div className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg p-2.5 flex items-start gap-2">
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                        <span>{currentError}</span>
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={loading || !sessionToken.trim()}
                      className="w-full py-2.5 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-semibold transition shadow-md flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                      {loading ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>Проверка ключа / UID...</span>
                        </>
                      ) : (
                        <>
                          <Key className="w-3.5 h-3.5" />
                          <span>Войти по ключу / UID</span>
                        </>
                      )}
                    </button>
                  </form>
                )}
              </>
            )}
          </div>
        ) : (
          /* Инструкция, если ключи Supabase не заданы */
          <div className="space-y-3 text-xs text-text-muted leading-relaxed">
            <p className="text-text-normal font-medium">
              Облачная база данных PostgreSQL (Supabase) не подключена:
            </p>
            <ol className="list-decimal pl-4 space-y-1.5 text-text-normal">
              <li>
                Создайте бесплатный проект на <b>supabase.com</b>
              </li>
              <li>
                Откройте раздел <b>SQL Editor</b> и выполните файл{' '}
                <code className="text-accent bg-accent/10 px-1 py-0.5 rounded">
                  supabase/schema.sql
                </code>
              </li>
              <li>
                Задайте переменные <code>VITE_SUPABASE_URL</code> и{' '}
                <code>VITE_SUPABASE_ANON_KEY</code> в файле <code>.env</code>
              </li>
            </ol>
          </div>
        )}

        <div className="pt-3 border-t border-border-subtle mt-4">
          <button
            type="button"
            onClick={onClose}
            className="w-full py-2 rounded-xl bg-bg-hover text-xs text-text-muted hover:text-text-normal transition font-medium"
          >
            Закрыть
          </button>
        </div>
      </div>
    </div>
  );
};
