import React, { useState, useRef } from 'react';
import {
  X,
  Upload,
  Link2,
  Image as ImageIcon,
  Music,
  Video,
  FileCheck,
  AlertCircle,
} from 'lucide-react';
import { getYouTubeVideoId } from './WikiLinkExtension';

export type MediaType = 'image' | 'audio' | 'video';

export interface MediaMeta {
  type: MediaType;
  src: string;
  alt: string;
}

interface MediaModalProps {
  isOpen: boolean;
  onClose: () => void;
  onInsert: (markdownSnippet: string, meta?: MediaMeta) => void;
  defaultType?: MediaType;
}

export const MediaModal: React.FC<MediaModalProps> = ({
  isOpen,
  onClose,
  onInsert,
  defaultType = 'image',
}) => {
  const [mediaType, setMediaType] = useState<MediaType>(defaultType);
  const [tab, setTab] = useState<'upload' | 'url'>('upload');
  const [url, setUrl] = useState('');
  const [altText, setAltText] = useState('');
  const [fileDataUrl, setFileDataUrl] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError(null);
    setFileName(file.name);
    if (!altText) {
      setAltText(file.name.replace(/\.[^/.]+$/, ''));
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setFileDataUrl(reader.result);
      }
    };
    reader.onerror = () => {
      setError('Не удалось прочитать выбранный файл.');
    };
    reader.readAsDataURL(file);
  };

  const handleInsert = (e: React.FormEvent) => {
    e.preventDefault();
    const finalSrc = tab === 'upload' ? fileDataUrl : url.trim();

    if (!finalSrc) {
      setError(tab === 'upload' ? 'Выберите файл для загрузки' : 'Введите ссылку на медиафайл');
      return;
    }

    const safeAlt = altText.trim() || 'Медиа';

    let snippet = '';
    const isYt = getYouTubeVideoId(finalSrc);

    if (mediaType === 'image') {
      snippet = `\n![${safeAlt}](${finalSrc})\n\n`;
    } else if (mediaType === 'audio') {
      snippet = `\n<audio controls src="${finalSrc}" class="mizu-media-audio" title="${safeAlt}"></audio>\n\n`;
    } else if (mediaType === 'video') {
      if (isYt) {
        snippet = `\n/p/${finalSrc}\n\n`;
      } else {
        snippet = `\n<video controls src="${finalSrc}" class="mizu-media-video" title="${safeAlt}"></video>\n\n`;
      }
    }

    onInsert(snippet, { type: mediaType, src: finalSrc, alt: safeAlt });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl bg-bg-secondary border border-border-subtle p-6 shadow-2xl dropdown-anim">
        {/* Заголовок */}
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-semibold text-text-normal flex items-center gap-2">
            <span>Вставка мультимедиа</span>
          </h3>
          <button
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-bg-hover text-text-muted hover:text-text-normal transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Выбор типа: Изображение, Аудио, Видео */}
        <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-bg-primary border border-border-subtle mb-4 text-xs font-medium">
          <button
            type="button"
            onClick={() => setMediaType('image')}
            className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg transition ${
              mediaType === 'image'
                ? 'bg-accent text-white shadow-sm'
                : 'text-text-muted hover:text-text-normal'
            }`}
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span>Картинка</span>
          </button>
          <button
            type="button"
            onClick={() => setMediaType('audio')}
            className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg transition ${
              mediaType === 'audio'
                ? 'bg-accent text-white shadow-sm'
                : 'text-text-muted hover:text-text-normal'
            }`}
          >
            <Music className="w-3.5 h-3.5" />
            <span>Аудио</span>
          </button>
          <button
            type="button"
            onClick={() => setMediaType('video')}
            className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg transition ${
              mediaType === 'video'
                ? 'bg-accent text-white shadow-sm'
                : 'text-text-muted hover:text-text-normal'
            }`}
          >
            <Video className="w-3.5 h-3.5" />
            <span>Видео</span>
          </button>
        </div>

        {/* Вкладки: Файл / Ссылка */}
        <div className="flex items-center gap-3 border-b border-border-subtle mb-4 text-xs">
          <button
            type="button"
            onClick={() => setTab('upload')}
            className={`pb-2 font-medium transition border-b-2 flex items-center gap-1.5 ${
              tab === 'upload'
                ? 'border-accent text-accent'
                : 'border-transparent text-text-muted hover:text-text-normal'
            }`}
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Файл с устройства</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('url')}
            className={`pb-2 font-medium transition border-b-2 flex items-center gap-1.5 ${
              tab === 'url'
                ? 'border-accent text-accent'
                : 'border-transparent text-text-muted hover:text-text-normal'
            }`}
          >
            <Link2 className="w-3.5 h-3.5" />
            <span>Ссылка (URL)</span>
          </button>
        </div>

        <form onSubmit={handleInsert} className="space-y-3.5">
          {tab === 'upload' ? (
            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept={
                  mediaType === 'image'
                    ? 'image/*'
                    : mediaType === 'audio'
                    ? 'audio/*'
                    : 'video/*'
                }
                onChange={handleFileChange}
                className="hidden"
              />

              <div
                onClick={() => fileInputRef.current?.click()}
                className="w-full border-2 border-dashed border-border-subtle hover:border-accent/60 rounded-xl p-5 text-center cursor-pointer transition bg-bg-primary/50 hover:bg-bg-hover/40 flex flex-col items-center justify-center gap-2 group"
              >
                {fileName ? (
                  <div className="flex items-center gap-2 text-xs text-emerald-400 font-medium">
                    <FileCheck className="w-5 h-5" />
                    <span className="truncate max-w-[240px]">{fileName}</span>
                  </div>
                ) : (
                  <>
                    <div className="p-2.5 rounded-full bg-bg-elevated text-text-muted group-hover:text-accent transition">
                      <Upload className="w-5 h-5" />
                    </div>
                    <div className="text-xs text-text-normal font-medium">
                      Нажмите для выбора файла
                    </div>
                    <div className="text-[11px] text-text-muted">
                      Поддерживаются PNG, JPG, GIF, WebP, MP3, MP4 и др.
                    </div>
                  </>
                )}
              </div>
            </div>
          ) : (
            <div>
              <label className="block text-xs text-text-muted mb-1 font-medium">
                URL адрес медиафайла:
              </label>
              <input
                type="url"
                required
                placeholder={
                  mediaType === 'image'
                    ? 'https://example.com/photo.jpg'
                    : mediaType === 'audio'
                    ? 'https://example.com/sound.mp3'
                    : 'https://example.com/video.mp4'
                }
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg bg-bg-primary border border-border-subtle text-text-normal outline-none focus:border-accent font-mono"
              />
            </div>
          )}

          <div>
            <label className="block text-xs text-text-muted mb-1 font-medium">
              Подпись / Описание (alt):
            </label>
            <input
              type="text"
              placeholder="Краткое описание файла..."
              value={altText}
              onChange={(e) => setAltText(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg bg-bg-primary border border-border-subtle text-text-normal outline-none focus:border-accent"
            />
          </div>

          {error && (
            <div className="text-xs text-red-400 flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex items-center gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2 rounded-lg bg-bg-hover text-xs text-text-muted hover:text-text-normal transition font-medium"
            >
              Отмена
            </button>
            <button
              type="submit"
              className="flex-1 py-2 rounded-lg bg-accent hover:bg-accent-hover text-white text-xs font-medium transition shadow-sm"
            >
              Вставить в заметку
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
