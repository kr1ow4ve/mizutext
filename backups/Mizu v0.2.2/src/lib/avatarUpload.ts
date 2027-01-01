import { supabase, isSupabaseConfigured } from './supabase';

const DB_NAME = 'mizu_avatars_db';
const DB_VERSION = 1;
const STORE_NAME = 'avatars';

/**
 * Инициализация / получение IndexedDB базы данных
 */
function openAvatarDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      return reject(new Error('IndexedDB not supported in this environment'));
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'userId' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Failed to open IndexedDB'));
  });
}

/**
 * Сохранить аватар в IndexedDB (offline fallback)
 */
export async function saveAvatarToIndexedDB(userId: string, dataUrl: string): Promise<void> {
  try {
    const db = await openAvatarDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put({ userId, dataUrl, updatedAt: Date.now() });
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    // Fallback в localStorage
    try {
      localStorage.setItem(`mizu_avatar_${userId}`, dataUrl);
    } catch {
      // ignore
    }
  }
}

/**
 * Получить локально закешированный аватар из IndexedDB / localStorage
 */
export async function getAvatarFromIndexedDB(userId: string): Promise<string | null> {
  try {
    const db = await openAvatarDb();
    const result = await new Promise<{ userId: string; dataUrl: string } | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(userId);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    if (result?.dataUrl) return result.dataUrl;
  } catch {
    // Fallback к localStorage
  }

  try {
    return localStorage.getItem(`mizu_avatar_${userId}`);
  } catch {
    return null;
  }
}

/**
 * Клиентский кроп и сжатие изображения в 256x256 WebP (до 40 КБ)
 */
export async function cropAndResizeImage(
  file: File | Blob,
  targetSize = 256,
  maxBytes = 40 * 1024 // 40KB
): Promise<{ blob: Blob; dataUrl: string }> {
  return new Promise((resolve, reject) => {
    // 1. Проверяем тип
    const validMimes = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/gif'];
    if (file.type && !validMimes.includes(file.type.toLowerCase())) {
      return reject(new Error('Поддерживаются только форматы PNG, JPG, WebP и GIF'));
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Не удалось прочитать выбранный файл'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Не удалось загрузить изображение для обработки'));
      img.onload = async () => {
        try {
          const naturalW = img.naturalWidth || img.width;
          const naturalH = img.naturalHeight || img.height;

          // Квадратный центр-кроп
          const minDim = Math.min(naturalW, naturalH);
          const sx = (naturalW - minDim) / 2;
          const sy = (naturalH - minDim) / 2;

          const canvas = document.createElement('canvas');
          canvas.width = targetSize;
          canvas.height = targetSize;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            return reject(new Error('Не удалось создать 2D контекст канваса'));
          }

          // Отрисовка с высоким качеством сглаживания
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, sx, sy, minDim, minDim, 0, 0, targetSize, targetSize);

          // Пробуем сжать в WebP с несколькими уровнями качества для соблюдения лимита < 40KB
          const qualities = [0.85, 0.75, 0.65, 0.5];
          let chosenBlob: Blob | null = null;
          let chosenDataUrl = '';

          for (const q of qualities) {
            const blobResult = await new Promise<Blob | null>((res) => {
              canvas.toBlob((b) => res(b), 'image/webp', q);
            });

            if (blobResult) {
              chosenBlob = blobResult;
              if (blobResult.size <= maxBytes || q === qualities[qualities.length - 1]) {
                break;
              }
            }
          }

          // Если WebP не поддерживается браузером в toBlob, пробуем JPEG
          if (!chosenBlob) {
            chosenBlob = await new Promise<Blob | null>((res) => {
              canvas.toBlob((b) => res(b), 'image/jpeg', 0.8);
            });
          }

          if (!chosenBlob) {
            return reject(new Error('Не удалось сконвертировать изображение в WebP'));
          }

          chosenDataUrl = canvas.toDataURL('image/webp', 0.85);

          resolve({
            blob: chosenBlob,
            dataUrl: chosenDataUrl,
          });
        } catch (err) {
          reject(err);
        }
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Загрузка аватара в Supabase Storage (bucket 'avatars')
 * Путь: avatars/{userId}/avatar.webp с upsert: true.
 * При сбое или отсутствии сети сохраняет в IndexedDB / localStorage.
 */
export async function uploadUserAvatar(
  userId: string,
  blob: Blob,
  fallbackDataUrl: string
): Promise<{ avatarUrl: string; storagePath: string; isOffline: boolean }> {
  // Всегда сохраняем в IndexedDB на случай оффлайна
  await saveAvatarToIndexedDB(userId, fallbackDataUrl);

  const storageKey = `${userId}/avatar.webp`;
  const fullPath = `avatars/${userId}/avatar.webp`;

  if (!isSupabaseConfigured) {
    return {
      avatarUrl: fallbackDataUrl,
      storagePath: fullPath,
      isOffline: true,
    };
  }

  try {
    // Загрузка в Supabase Storage bucket 'avatars'
    const { error: uploadError } = await supabase.storage
      .from('avatars')
      .upload(storageKey, blob, {
        upsert: true,
        contentType: 'image/webp',
        cacheControl: '3600',
      });

    if (uploadError) {
      console.warn('[avatarUpload] Supabase Storage upload error, falling back to local dataUrl:', uploadError);
      return {
        avatarUrl: fallbackDataUrl,
        storagePath: fullPath,
        isOffline: true,
      };
    }

    // Получаем публичную ссылку
    const { data: publicUrlData } = supabase.storage
      .from('avatars')
      .getPublicUrl(storageKey);

    const publicUrl = publicUrlData?.publicUrl
      ? `${publicUrlData.publicUrl}?v=${Date.now()}`
      : fallbackDataUrl;

    return {
      avatarUrl: publicUrl,
      storagePath: fullPath,
      isOffline: false,
    };
  } catch (err) {
    console.warn('[avatarUpload] Network / Storage exception, falling back:', err);
    return {
      avatarUrl: fallbackDataUrl,
      storagePath: fullPath,
      isOffline: true,
    };
  }
}
