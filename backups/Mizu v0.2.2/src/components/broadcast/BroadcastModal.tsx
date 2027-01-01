import React, { useState, useEffect } from 'react';
import {
  Bell,
  X,
  FileText,
  Send,
  Sparkles,
  CheckCircle2,
  Tag,
  Calendar,
  AlertCircle,
  Plus,
  Users,
  Check,
  Trash2,
  BellOff,
} from 'lucide-react';
import { useBroadcastStore } from '../../store/useBroadcastStore';
import { useAuthStore } from '../../store/useAuthStore';
import { useGroupStore } from '../../store/useGroupStore';
import { hasGlobalPermission } from '../../lib/permissions';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';
import type { GlobalRole } from '../../types/community';
import { MarkdownViewer } from '../common/MarkdownViewer';
import type { BroadcastRelease } from '../../types/broadcast';

interface BroadcastModalProps {
  onClose: () => void;
}

export function BroadcastModal({ onClose }: BroadcastModalProps) {
  const {
    broadcasts,
    readBroadcastIds,
    markAsRead,
    publishBroadcast,
    deliverBroadcastToVault,
    deleteBroadcast,
    clearAllBroadcasts,
  } = useBroadcastStore();

  const { user } = useAuthStore();
  const {
    pendingUserInvites,
    loadPendingUserInvites,
    acceptPendingInvite,
    declinePendingInvite,
    setActiveGroupId,
  } = useGroupStore();

  const [userRole, setUserRole] = useState<GlobalRole>('user');
  const [processingInviteId, setProcessingInviteId] = useState<string | null>(null);

  useEffect(() => {
    if (user?.id || user?.email) {
      loadPendingUserInvites(user?.id, user?.email);
    }
  }, [user?.id, user?.email, loadPendingUserInvites]);

  useEffect(() => {
    if (!user?.id) {
      setUserRole('user');
      return;
    }
    const cachedProfileRaw = localStorage.getItem(`mizu_profile_${user.id}`);
    if (cachedProfileRaw) {
      try {
        const cached = JSON.parse(cachedProfileRaw);
        if (cached.global_role) {
          setUserRole(cached.global_role);
        }
      } catch {}
    }
    if (isSupabaseConfigured) {
      supabase
        .from('profiles')
        .select('global_role')
        .eq('id', user.id)
        .maybeSingle()
        .then(({ data }) => {
          if (data?.global_role) {
            setUserRole(data.global_role);
          }
        });
    }
  }, [user?.id]);

  const canManageBroadcasts = hasGlobalPermission(userRole, 'canManageBroadcasts');

  const [activeTab, setActiveTab] = useState<'list' | 'invites' | 'compose'>('list');
  const [selectedBroadcastId, setSelectedBroadcastId] = useState<string>(
    broadcasts[0]?.id || ''
  );
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  useEffect(() => {
    if (broadcasts.length > 0) {
      if (!broadcasts.some((b) => b.id === selectedBroadcastId)) {
        setSelectedBroadcastId(broadcasts[0].id);
      }
    } else {
      setSelectedBroadcastId('');
    }
  }, [broadcasts, selectedBroadcastId]);

  // Форма нового патчноута (режим разработчика)
  const [title, setTitle] = useState('');
  const [version, setVersion] = useState('0.1.3');
  const [badge, setBadge] = useState('Патч');
  const [type, setType] = useState<'patchnote' | 'announcement' | 'alert'>('patchnote');
  const [summary, setSummary] = useState('');
  const [content, setContent] = useState('');
  const [deliverToVault, setDeliverToVault] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const selectedBroadcast =
    broadcasts.find((b) => b.id === selectedBroadcastId) || broadcasts[0];

  const handleSelectBroadcast = (broadcast: BroadcastRelease) => {
    setSelectedBroadcastId(broadcast.id);
    markAsRead(broadcast.id);
  };

  const handleDeleteBroadcast = (id: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    deleteBroadcast(id);
    if (selectedBroadcastId === id) {
      const remaining = broadcasts.filter((b) => b.id !== id);
      setSelectedBroadcastId(remaining[0]?.id || '');
    }
    setFeedback({
      type: 'success',
      text: 'Патчноут успешно удален',
    });
  };

  const handleClearAllBroadcasts = () => {
    clearAllBroadcasts();
    setSelectedBroadcastId('');
    setConfirmClearAll(false);
    setFeedback({
      type: 'success',
      text: 'Все патчноуты удалены',
    });
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageBroadcasts) {
      setFeedback({ type: 'error', text: 'У вас нет прав на публикацию системных патчноутов' });
      return;
    }
    if (!title.trim() || !content.trim()) {
      setFeedback({ type: 'error', text: 'Укажите заголовок и содержание патчноута' });
      return;
    }

    const newId = `broadcast-${Date.now()}`;
    const newBroadcast: BroadcastRelease = {
      id: newId,
      version: version.trim() || '0.1.0',
      title: title.trim(),
      date: new Date().toISOString().split('T')[0],
      badge: badge.trim() || 'Обновление',
      type,
      summary: summary.trim() || title.trim(),
      content: content.trim(),
      tags: ['patchnote', 'developer', version.trim()],
    };

    const res = await publishBroadcast(newBroadcast, deliverToVault);
    if (res.success) {
      setFeedback({
        type: 'success',
        text: res.noteCreated
          ? 'Патчноут успешно разослан и сохранен в хранилище как .md заметка!'
          : 'Патчноут успешно опубликован!',
      });
      setSelectedBroadcastId(newId);
      setActiveTab('list');
      // Сброс формы
      setTitle('');
      setContent('');
      setSummary('');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/60 backdrop-blur-sm animate-in fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[88vh] flex flex-col rounded-2xl bg-bg-secondary border border-border-subtle shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Шапка модального окна */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-border-subtle bg-bg-elevated/40">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-accent/15 text-accent border border-accent/20">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-text-normal flex items-center gap-2">
                <span>Уведомления разработчика и Патчноуты</span>
                <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-accent/20 text-accent">
                  Mizu Broadcast
                </span>
              </h2>
              <p className="text-xs text-text-muted">
                Актуальные изменения, новости и доставка заметок прямо в хранилище
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center bg-bg-primary/80 p-0.5 rounded-lg border border-border-subtle text-xs">
              <button
                type="button"
                onClick={() => setActiveTab('list')}
                className={`px-3 py-1 rounded-md transition ${
                  activeTab === 'list'
                    ? 'bg-accent text-white font-medium shadow-sm'
                    : 'text-text-muted hover:text-text-normal'
                }`}
              >
                Патчноуты ({broadcasts.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('invites')}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-md transition ${
                  activeTab === 'invites'
                    ? 'bg-accent text-white font-medium shadow-sm'
                    : 'text-text-muted hover:text-text-normal'
                }`}
              >
                <span>Приглашения</span>
                {pendingUserInvites.length > 0 && (
                  <span className="flex h-4 min-w-[16px] px-1 items-center justify-center rounded-full bg-emerald-500 text-[9px] font-bold text-white shadow-sm">
                    {pendingUserInvites.length}
                  </span>
                )}
              </button>
              {canManageBroadcasts && (
                <button
                  type="button"
                  onClick={() => setActiveTab('compose')}
                  className={`flex items-center gap-1.5 px-3 py-1 rounded-md transition ${
                    activeTab === 'compose'
                      ? 'bg-accent text-white font-medium shadow-sm'
                      : 'text-text-muted hover:text-text-normal'
                  }`}
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Разослать</span>
                </button>
              )}
            </div>

            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-text-muted hover:text-text-normal hover:bg-bg-elevated transition"
              title="Закрыть (Esc)"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Обратная связь */}
        {feedback && (
          <div
            className={`px-5 py-2.5 text-xs flex items-center justify-between border-b ${
              feedback.type === 'success'
                ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-300'
                : 'bg-red-500/10 border-red-500/20 text-red-300'
            }`}
          >
            <div className="flex items-center gap-2">
              {feedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              ) : (
                <AlertCircle className="w-4 h-4 text-red-400" />
              )}
              <span>{feedback.text}</span>
            </div>
            <button
              onClick={() => setFeedback(null)}
              className="text-text-muted hover:text-text-normal text-xs"
            >
              Закрыть
            </button>
          </div>
        )}

        {/* Тело модалки */}
        <div className="flex-1 overflow-hidden flex flex-col sm:flex-row">
          {activeTab === 'invites' ? (
            <div className="flex-1 overflow-y-auto p-5 space-y-3 bg-bg-primary/20">
              {pendingUserInvites.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-center text-text-muted">
                  <div className="p-3 rounded-2xl bg-bg-elevated border border-border-subtle mb-3 text-text-muted">
                    <Users className="w-8 h-8 opacity-40" />
                  </div>
                  <h3 className="text-sm font-semibold text-text-normal mb-1">
                    Нет входящих приглашений
                  </h3>
                  <p className="text-xs text-text-muted max-w-sm">
                    Когда вас пригласят в группу по имени пользователя (@{user?.username || 'username'}) или email, приглашение появится здесь.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-center justify-between pb-2 border-b border-border-subtle">
                    <span className="text-xs font-semibold text-text-normal">
                      Входящие приглашения в группы ({pendingUserInvites.length})
                    </span>
                    <span className="text-[11px] text-text-muted">
                      Нажмите «Принять», чтобы присоединиться к пространству
                    </span>
                  </div>

                  {pendingUserInvites.map((invite) => {
                    const grp = invite.group;
                    const tagText = grp?.tag?.replace(/[\[\]]/g, '');
                    const roleLabel =
                      invite.role === 'owner'
                        ? 'Mizu'
                        : invite.role === 'admin'
                        ? 'Администратор'
                        : invite.role === 'moderator'
                        ? 'Модератор'
                        : invite.role === 'helper'
                        ? 'Помощник'
                        : 'Участник';

                    return (
                      <div
                        key={invite.id}
                        className="p-4 rounded-xl border border-border-subtle bg-bg-elevated/50 hover:bg-bg-elevated transition flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="flex items-start sm:items-center gap-3">
                          <div className="w-12 h-12 rounded-xl bg-bg-primary border border-border-subtle flex items-center justify-center text-2xl shrink-0 shadow-sm">
                            {grp?.icon || '👥'}
                          </div>
                          <div className="space-y-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-semibold text-sm text-text-normal">
                                {grp?.name || 'Группа Mizu'}
                              </span>
                              {tagText && (
                                <span
                                  className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold uppercase tracking-wider"
                                  style={{
                                    backgroundColor: grp?.tag_bg || 'rgba(99, 102, 241, 0.15)',
                                    color: grp?.tag_color || '#818cf8',
                                    border: `1px solid ${grp?.tag_color || 'rgba(99, 102, 241, 0.3)'}`,
                                  }}
                                >
                                  {tagText}
                                </span>
                              )}
                              <span className="text-[10px] px-2 py-0.5 rounded-full bg-accent/15 text-accent font-medium">
                                Роль: {roleLabel}
                              </span>
                            </div>
                            {grp?.description && (
                              <p className="text-xs text-text-muted line-clamp-1">{grp.description}</p>
                            )}
                            <div className="text-[11px] text-text-muted">
                              Приглашение получено:{' '}
                              {new Date(invite.created_at).toLocaleDateString('ru-RU', {
                                day: 'numeric',
                                month: 'short',
                                year: 'numeric',
                              })}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                          <button
                            type="button"
                            disabled={processingInviteId === invite.id}
                            onClick={async () => {
                              setProcessingInviteId(invite.id);
                              try {
                                const res = await acceptPendingInvite(invite);
                                setActiveGroupId(res.group.id);
                                setFeedback({
                                  type: 'success',
                                  text: `Вы успешно вступили в группу «${res.group.name}»!`,
                                });
                              } catch (err: any) {
                                setFeedback({
                                  type: 'error',
                                  text: err.message || 'Ошибка принятия приглашения',
                                });
                              } finally {
                                setProcessingInviteId(null);
                              }
                            }}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium shadow-sm transition disabled:opacity-50"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Принять</span>
                          </button>

                          <button
                            type="button"
                            disabled={processingInviteId === invite.id}
                            onClick={async () => {
                              setProcessingInviteId(invite.id);
                              try {
                                await declinePendingInvite(invite.id);
                                setFeedback({
                                  type: 'success',
                                  text: 'Приглашение отклонено',
                                });
                              } catch (err: any) {
                                setFeedback({
                                  type: 'error',
                                  text: err.message || 'Ошибка отклонения приглашения',
                                });
                              } finally {
                                setProcessingInviteId(null);
                              }
                            }}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-bg-primary hover:bg-red-500/10 hover:text-red-400 border border-border-subtle text-text-muted text-xs font-medium transition disabled:opacity-50"
                          >
                            <X className="w-3.5 h-3.5" />
                            <span>Отклонить</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : activeTab === 'list' || !canManageBroadcasts ? (
            <>
              {/* Список слева */}
              <div className="w-full sm:w-80 border-r border-border-subtle overflow-y-auto p-3 space-y-2 bg-bg-primary/20 shrink-0 flex flex-col">
                <div className="flex items-center justify-between px-1 pb-2 border-b border-border-subtle shrink-0">
                  <span className="text-[11px] font-semibold text-text-muted uppercase tracking-wider">
                    Патчноуты ({broadcasts.length})
                  </span>
                  {broadcasts.length > 0 && (
                    confirmClearAll ? (
                      <div className="flex items-center gap-1.5 animate-in fade-in">
                        <button
                          type="button"
                          onClick={handleClearAllBroadcasts}
                          className="px-2 py-0.5 rounded text-[10px] font-medium bg-red-600 hover:bg-red-500 text-white transition shadow-sm"
                          title="Подтвердить удаление всех патчноутов"
                        >
                          Да, удалить
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmClearAll(false)}
                          className="px-1.5 py-0.5 rounded text-[10px] text-text-muted hover:text-text-normal transition"
                        >
                          Отмена
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmClearAll(true)}
                        className="flex items-center gap-1 text-[11px] text-text-muted hover:text-red-400 px-1.5 py-0.5 rounded hover:bg-red-500/10 transition"
                        title="Удалить все патчноуты из списка"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Очистить</span>
                      </button>
                    )
                  )}
                </div>

                {broadcasts.length === 0 ? (
                  <div className="flex-1 flex flex-col items-center justify-center py-10 px-2 text-center text-text-muted">
                    <BellOff className="w-8 h-8 opacity-40 mb-2" />
                    <p className="text-xs font-medium text-text-normal">Список пуст</p>
                    <p className="text-[11px] text-text-muted mt-0.5 leading-relaxed">
                      Нет активных патчноутов
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2 overflow-y-auto flex-1 pr-0.5">
                    {broadcasts.map((b) => {
                      const isRead = readBroadcastIds.includes(b.id);
                      const isSelected = selectedBroadcast?.id === b.id;

                      return (
                        <div
                          key={b.id}
                          onClick={() => handleSelectBroadcast(b)}
                          className={`group p-3 rounded-xl cursor-pointer transition border text-left flex flex-col gap-1.5 relative ${
                            isSelected
                              ? 'bg-accent/15 border-accent/40 shadow-sm'
                              : 'bg-bg-elevated/40 hover:bg-bg-elevated border-border-subtle'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-[11px] font-semibold text-accent flex items-center gap-1.5">
                              {!isRead && (
                                <span className="w-2 h-2 rounded-full bg-accent animate-pulse" />
                              )}
                              v{b.version}
                            </span>
                            <div className="flex items-center gap-1">
                              <span className="text-[10px] text-text-faint">{b.date}</span>
                              <button
                                type="button"
                                onClick={(e) => handleDeleteBroadcast(b.id, e)}
                                className="p-1 -mr-1 rounded-md text-text-muted hover:text-red-400 hover:bg-red-500/10 transition opacity-0 group-hover:opacity-100 max-sm:opacity-80"
                                title="Удалить патчноут"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>

                          <div className="text-xs font-medium text-text-normal line-clamp-1 pr-4">
                            {b.title}
                          </div>

                          <div className="text-[11px] text-text-muted line-clamp-2 leading-relaxed">
                            {b.summary}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Детальный просмотр патчноута справа */}
              <div className="flex-1 overflow-y-auto p-5 space-y-4">
                {selectedBroadcast ? (
                  <>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-border-subtle">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded-md bg-accent text-white text-[10px] font-bold">
                            {selectedBroadcast.badge || 'Патчноут'}
                          </span>
                          <span className="text-xs font-mono text-text-muted">
                            Версия {selectedBroadcast.version}
                          </span>
                          <span className="text-xs text-text-faint flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            {selectedBroadcast.date}
                          </span>
                        </div>
                        <h1 className="text-lg font-bold text-text-normal">
                          {selectedBroadcast.title}
                        </h1>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {/* Кнопка скопировать/открыть в Vault */}
                        <button
                          onClick={async () => {
                            await deliverBroadcastToVault(selectedBroadcast);
                            onClose();
                          }}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-accent text-white text-xs font-medium hover:bg-accent-hover transition shadow shrink-0"
                          title="Создать или открыть заметку с этим патчноутом в вашем хранилище"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          <span>Открыть в заметках (.md)</span>
                        </button>

                        {/* Кнопка удаления патчноута */}
                        <button
                          type="button"
                          onClick={() => handleDeleteBroadcast(selectedBroadcast.id)}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border-subtle hover:border-red-500/30 hover:bg-red-500/10 text-text-muted hover:text-red-400 text-xs font-medium transition shadow-sm shrink-0"
                          title="Удалить этот патчноут"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Удалить</span>
                        </button>
                      </div>
                    </div>

                    {/* Теги */}
                    {selectedBroadcast.tags && selectedBroadcast.tags.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        {selectedBroadcast.tags.map((tag) => (
                          <span
                            key={tag}
                            className="flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-md bg-bg-elevated border border-border-subtle text-text-muted"
                          >
                            <Tag className="w-3 h-3 text-accent" />
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Markdown контент патчноута */}
                    <div className="pt-2">
                      <MarkdownViewer content={selectedBroadcast.content} showModeToggle={true} />
                    </div>
                  </>
                ) : (
                  <div className="h-full flex flex-col items-center justify-center py-16 px-4 text-center">
                    <div className="p-3.5 rounded-2xl bg-bg-elevated border border-border-subtle mb-3 text-text-muted">
                      <BellOff className="w-8 h-8 opacity-40" />
                    </div>
                    <h3 className="text-sm font-semibold text-text-normal mb-1">
                      Патчноутов пока нет
                    </h3>
                    <p className="text-xs text-text-muted max-w-sm">
                      Все системные патчноуты прочитаны или очищены. Новые оповещения появятся здесь при выходе обновлений.
                    </p>
                    {canManageBroadcasts && (
                      <button
                        type="button"
                        onClick={() => setActiveTab('compose')}
                        className="mt-4 flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-accent text-white text-xs font-medium hover:bg-accent-hover transition shadow"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Создать патчноут</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            </>
          ) : (
            /* Вкладка создания и рассылки патчноута */
            <form onSubmit={handlePublish} className="flex-1 overflow-y-auto p-5 space-y-4">
              <div className="p-3.5 rounded-xl bg-accent/10 border border-accent/20 flex items-start gap-2.5 text-xs text-text-normal">
                <Sparkles className="w-4 h-4 text-accent shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <span className="font-semibold text-accent">
                    Панель рассылки разработчика Mizu
                  </span>
                  <p className="text-text-muted text-[11px] leading-relaxed">
                    Здесь вы можете опубликовать системный патчноут или важное объявление. Оно
                    мгновенно появится в ленте уведомлений, а при включенной галочке — сразу
                    доставится в хранилище как полноценная Markdown-заметка.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1 sm:col-span-2">
                  <label className="text-[11px] font-medium text-text-muted">
                    Заголовок патчноута *
                  </label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Например: Патчноут 0.1.3: Новые возможности оформления"
                    className="w-full px-3 py-2 rounded-xl bg-bg-primary border border-border-subtle text-text-normal text-xs focus:outline-none focus:border-accent"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-text-muted">Версия</label>
                  <input
                    type="text"
                    value={version}
                    onChange={(e) => setVersion(e.target.value)}
                    placeholder="0.1.3"
                    className="w-full px-3 py-2 rounded-xl bg-bg-primary border border-border-subtle text-text-normal text-xs font-mono focus:outline-none focus:border-accent"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-text-muted">
                    Тип уведомления
                  </label>
                  <select
                    value={type}
                    onChange={(e) =>
                      setType(e.target.value as 'patchnote' | 'announcement' | 'alert')
                    }
                    className="w-full px-3 py-2 rounded-xl bg-bg-primary border border-border-subtle text-text-normal text-xs focus:outline-none focus:border-accent"
                  >
                    <option value="patchnote">Патчноут (Релиз)</option>
                    <option value="announcement">Анонс разработчика</option>
                    <option value="alert">Важное системное оповещение</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-text-muted">Бейдж / Метка</label>
                  <input
                    type="text"
                    value={badge}
                    onChange={(e) => setBadge(e.target.value)}
                    placeholder="Обновление, Важно, Патч"
                    className="w-full px-3 py-2 rounded-xl bg-bg-primary border border-border-subtle text-text-normal text-xs focus:outline-none focus:border-accent"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-medium text-text-muted">
                  Краткое описание (Summary для карточки)
                </label>
                <input
                  type="text"
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder="В одном предложении: что изменилось и почему это здорово..."
                  className="w-full px-3 py-2 rounded-xl bg-bg-primary border border-border-subtle text-text-normal text-xs focus:outline-none focus:border-accent"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-medium text-text-muted">
                  Содержание в Markdown *
                </label>
                <textarea
                  required
                  rows={8}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="# Патчноут 0.1.3&#10;&#10;## 🚀 Что нового&#10;- Пункт 1&#10;- Пункт 2"
                  className="w-full px-3 py-2 rounded-xl bg-bg-primary border border-border-subtle text-text-normal text-xs font-mono focus:outline-none focus:border-accent leading-relaxed"
                />
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-border-subtle">
                <label className="flex items-center gap-2 cursor-pointer text-xs text-text-normal">
                  <input
                    type="checkbox"
                    checked={deliverToVault}
                    onChange={(e) => setDeliverToVault(e.target.checked)}
                    className="rounded text-accent focus:ring-accent w-4 h-4 bg-bg-primary border-border-subtle"
                  />
                  <span>Сразу доставить в хранилище как заметку (.md)</span>
                </label>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveTab('list')}
                    className="px-3 py-1.5 rounded-xl border border-border-subtle text-text-muted hover:text-text-normal text-xs transition"
                  >
                    Отмена
                  </button>
                  <button
                    type="submit"
                    className="flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-accent text-white text-xs font-medium hover:bg-accent-hover transition shadow"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Опубликовать и разослать</span>
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
