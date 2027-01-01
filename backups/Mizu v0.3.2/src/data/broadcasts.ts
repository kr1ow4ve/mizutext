import type { BroadcastRelease } from '../types/broadcast';

/**
 * Идентификаторы устаревших системных патчноутов, подлежащих удалению у всех участников
 */
export const DELETED_SYSTEM_BROADCAST_IDS: string[] = [
  'patchnote-0-2-1-groups-vault',
  'patchnote-0-1-2a-themes',
];

/**
 * Актуальный список системных патчноутов и рассылок.
 * Очищен по запросу — новые патчноуты могут быть добавлены разработчиками через модальное окно.
 */
export const SYSTEM_BROADCASTS: BroadcastRelease[] = [];
