import React from 'react';
import type { FrameStyle } from '../types/community';

export interface FrameStyleConfig {
  id: FrameStyle;
  name: string;
  description: string;
  borderColor: string;
  glowColor: string;
  containerClassName: string;
  badgeClassName: string;
  style: React.CSSProperties;
}

export const FRAME_CONFIGS: Record<FrameStyle, FrameStyleConfig> = {
  neon_cyber: {
    id: 'neon_cyber',
    name: 'Neon Cyber',
    description: 'Electric cyan glow with cyberpunk edge',
    borderColor: '#00f0ff',
    glowColor: '#00f0ff',
    containerClassName: 'frame-neon-cyber',
    badgeClassName: 'border-cyan-400 text-cyan-300 bg-cyan-950/70 shadow-[0_0_10px_rgba(0,240,255,0.5)]',
    style: {
      border: '2px solid #00f0ff',
      boxShadow: '0 0 14px rgba(0, 240, 255, 0.7), inset 0 0 8px rgba(0, 240, 255, 0.4), 0 0 24px rgba(236, 72, 153, 0.35)',
    },
  },
  obsidian_glass: {
    id: 'obsidian_glass',
    name: 'Obsidian Glass',
    description: 'Frosted obsidian glass with subtle sheen',
    borderColor: 'rgba(255,255,255,0.4)',
    glowColor: 'rgba(255,255,255,0.2)',
    containerClassName: 'frame-obsidian-glass',
    badgeClassName: 'border-white/30 text-zinc-200 bg-zinc-900/80 shadow-[0_4px_16px_rgba(0,0,0,0.6)] backdrop-blur-md',
    style: {
      border: '2px solid rgba(255, 255, 255, 0.4)',
      boxShadow: '0 6px 20px rgba(0, 0, 0, 0.75), inset 0 1px 2px rgba(255, 255, 255, 0.45)',
      backdropFilter: 'blur(8px)',
    },
  },
  solar_flare: {
    id: 'solar_flare',
    name: 'Solar Flare',
    description: 'Warm solar gradient with bright ember pulses',
    borderColor: '#f59e0b',
    glowColor: '#f97316',
    containerClassName: 'frame-solar-flare',
    badgeClassName: 'border-amber-500 text-amber-300 bg-amber-950/70 shadow-[0_0_12px_rgba(245,158,11,0.5)]',
    style: {
      border: '2px solid #f59e0b',
      boxShadow: '0 0 16px rgba(245, 158, 11, 0.75), 0 0 28px rgba(239, 68, 68, 0.4), inset 0 0 8px rgba(251, 191, 36, 0.5)',
    },
  },
  amethyst_glow: {
    id: 'amethyst_glow',
    name: 'Amethyst Glow',
    description: 'Mystic purple luminescence',
    borderColor: '#a855f7',
    glowColor: '#8b5cf6',
    containerClassName: 'frame-amethyst-glow',
    badgeClassName: 'border-purple-500 text-purple-300 bg-purple-950/70 shadow-[0_0_12px_rgba(168,85,247,0.5)]',
    style: {
      border: '2px solid #a855f7',
      boxShadow: '0 0 16px rgba(168, 85, 247, 0.75), inset 0 0 8px rgba(192, 132, 252, 0.45), 0 0 26px rgba(139, 92, 246, 0.35)',
    },
  },
  emerald_zen: {
    id: 'emerald_zen',
    name: 'Emerald Zen',
    description: 'Calm emerald radiance',
    borderColor: '#10b981',
    glowColor: '#059669',
    containerClassName: 'frame-emerald-zen',
    badgeClassName: 'border-emerald-500 text-emerald-300 bg-emerald-950/70 shadow-[0_0_12px_rgba(16,185,129,0.5)]',
    style: {
      border: '2px solid #10b981',
      boxShadow: '0 0 15px rgba(16, 185, 129, 0.7), inset 0 0 8px rgba(52, 211, 153, 0.45), 0 0 24px rgba(5, 150, 105, 0.35)',
    },
  },
  pixel_retro: {
    id: 'pixel_retro',
    name: 'Pixel Retro',
    description: 'Chunky 8-bit retro gaming aesthetic',
    borderColor: '#ec4899',
    glowColor: '#e11d48',
    containerClassName: 'frame-pixel-retro',
    badgeClassName: 'border-2 border-rose-500 text-rose-300 bg-rose-950/80 shadow-[2px_2px_0px_#000]',
    style: {
      border: '3px solid #ec4899',
      boxShadow: '3px 3px 0px #000000, -2px -2px 0px #38bdf8, 2px -2px 0px #fbbf24',
      borderRadius: '12px',
    },
  },
};

export const FRAME_STYLE_LIST: FrameStyle[] = [
  'neon_cyber',
  'obsidian_glass',
  'solar_flare',
  'amethyst_glow',
  'emerald_zen',
  'pixel_retro',
];

export function getFrameStyle(frame?: FrameStyle | null): React.CSSProperties {
  if (!frame || !FRAME_CONFIGS[frame]) {
    return {};
  }
  return FRAME_CONFIGS[frame].style;
}

export function getFrameConfig(frame?: FrameStyle | null): FrameStyleConfig | null {
  if (!frame || !FRAME_CONFIGS[frame]) return null;
  return FRAME_CONFIGS[frame];
}
