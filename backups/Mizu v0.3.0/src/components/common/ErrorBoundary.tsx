import React, { Component, type ReactNode } from 'react';
import { AlertTriangle, RefreshCw, Trash2, LogOut } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('Необработанная ошибка Mizu:', error, errorInfo);
  }

  private handleResetCache = () => {
    try {
      localStorage.removeItem('mizu-vault-storage-v2');
      localStorage.removeItem('mizu-settings-storage-v2');
    } catch (e) {
      console.error(e);
    }
    window.location.reload();
  };

  private handleFullReset = async () => {
    try {
      localStorage.clear();
      sessionStorage.clear();
      await supabase.auth.signOut().catch(() => {});
    } catch (e) {
      console.error(e);
    }
    window.location.reload();
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#161618] text-[#dcddde] flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-[#1e1e20] border border-[#2e2e32] rounded-xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-3 text-red-400">
              <AlertTriangle className="w-8 h-8 flex-shrink-0" />
              <h2 className="text-lg font-semibold">Произошла ошибка при загрузке</h2>
            </div>

            <p className="text-sm text-[#8e9297]">
              Приложение не смогло отобразить данные заметки. Это может происходить из-за повреждённого содержимого или временного сбоя.
            </p>

            {this.state.error?.message && (
              <div className="bg-[#161618] border border-[#2e2e32] rounded p-3 text-xs font-mono text-red-300 break-all">
                {this.state.error.message}
              </div>
            )}

            <div className="flex flex-col gap-2 pt-2">
              <button
                onClick={() => window.location.reload()}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-sm font-medium transition-colors"
              >
                <RefreshCw className="w-4 h-4" />
                Перезагрузить страницу
              </button>

              <button
                onClick={this.handleResetCache}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-[#2d2d32] hover:bg-[#38383e] text-[#dcddde] rounded-lg text-sm font-medium transition-colors border border-[#3e3e44]"
              >
                <Trash2 className="w-4 h-4 text-amber-400" />
                Сбросить локальный кэш заметок
              </button>

              <button
                onClick={this.handleFullReset}
                className="w-full flex items-center justify-center gap-2 px-4 py-2 text-xs text-[#8e9297] hover:text-red-400 transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                Полный сброс хранилища и выход из аккаунта
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
