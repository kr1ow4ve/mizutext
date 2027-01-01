import React, { useState } from 'react';
import type { FrameStyle } from '../../types/community';

export interface AvatarWithFrameProps {
  src?: string | null;
  username?: string;
  frameStyle?: FrameStyle | null;
  clanTag?: string | null;
  size?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | number;
  className?: string;
  showTagBadge?: boolean;
  onClick?: () => void;
  title?: string;
}

const SIZE_MAP: Record<string, { container: string; text: string; badge: string; px: number }> = {
  sm: { container: 'w-7 h-7 rounded-lg', text: 'text-xs', badge: 'text-[9px] -bottom-1 -right-1 px-1 py-0.5', px: 28 },
  md: { container: 'w-9 h-9 rounded-xl', text: 'text-sm font-semibold', badge: 'text-[10px] -bottom-1.5 -right-1.5 px-1.5 py-0.5', px: 36 },
  lg: { container: 'w-12 h-12 rounded-xl', text: 'text-base font-bold', badge: 'text-[10px] -bottom-1.5 -right-1.5 px-1.5 py-0.5', px: 48 },
  xl: { container: 'w-16 h-16 rounded-2xl', text: 'text-xl font-bold', badge: 'text-[11px] -bottom-2 -right-2 px-2 py-0.5', px: 64 },
  '2xl': { container: 'w-20 h-20 rounded-2xl', text: 'text-2xl font-bold', badge: 'text-xs -bottom-2 -right-2 px-2.5 py-0.5', px: 80 },
};

export const AvatarWithFrame: React.FC<AvatarWithFrameProps> = ({
  src,
  username,
  // frameStyle намеренно игнорируется: рамки аватара убраны из интерфейса
  frameStyle: _frameStyle,
  clanTag,
  size = 'md',
  className = '',
  showTagBadge = false,
  onClick,
  title,
}) => {
  const [imgError, setImgError] = useState(false);

  const sizeConfig = typeof size === 'number'
    ? {
        container: 'rounded-xl',
        text: 'text-sm font-bold',
        badge: 'text-[10px] -bottom-1.5 -right-1.5 px-1.5 py-0.5',
        px: size,
      }
    : SIZE_MAP[size] || SIZE_MAP.md;

  const isEmoji =
    src &&
    typeof src === 'string' &&
    src.length <= 4 &&
    !src.startsWith('http') &&
    !src.startsWith('data:') &&
    !src.startsWith('/') &&
    !src.includes('.');

  const letter = (username || 'User').replace(/^@+/, '')[0]?.toUpperCase() || 'U';

  const customDimensionsStyle: React.CSSProperties = typeof size === 'number'
    ? { width: `${size}px`, height: `${size}px`, minWidth: `${size}px`, minHeight: `${size}px` }
    : {};

  return (
    <div
      className={`relative inline-flex items-center justify-center select-none shrink-0 ${onClick ? 'cursor-pointer hover:opacity-90' : ''}`}
      onClick={onClick}
      title={title || username}
    >
      <div
        className={`relative flex items-center justify-center overflow-hidden bg-bg-secondary border border-border-subtle transition-all duration-300 ${sizeConfig.container} ${className}`}
        style={customDimensionsStyle}
      >
        {src && !imgError && !isEmoji ? (
          <img
            src={src}
            alt={username || 'Avatar'}
            className="w-full h-full object-cover"
            onError={() => setImgError(true)}
          />
        ) : isEmoji ? (
          <span className={`${sizeConfig.text} leading-none flex items-center justify-center`}>
            {src}
          </span>
        ) : (
          <span className={`${sizeConfig.text} text-accent flex items-center justify-center uppercase`}>
            {letter}
          </span>
        )}
      </div>

      {showTagBadge && clanTag && (
        <span
          className={`absolute font-mono font-normal tracking-wider rounded-md border shadow-xs flex items-center justify-center pointer-events-none uppercase bg-accent/60 backdrop-blur-xs text-white border-accent shadow-sm ${sizeConfig.badge}`}
          style={{ border: '2.5px solid var(--accent-color, #7f6df2)' }}
        >
          {clanTag.replace(/[\[\]]/g, '')}
        </span>
      )}
    </div>
  );
};
