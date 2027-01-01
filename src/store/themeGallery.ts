import type { ThemePreset } from './useSettingsStore';
import { publicUrl } from '../lib/publicUrl';

export interface GalleryTheme extends ThemePreset {
  description: string;
}

export const THEME_GALLERY: GalleryTheme[] = [
  {
    id: 'cloud-harmony',
    name: 'Гармония Облаков',
    description: 'Глубокая восточная морская палитра с шелковым золотом и лазурными кронами',
    isDark: true,
    wallpaperUrl: publicUrl('/wallpapers/cloud-harmony.jpg'),
    isExperimental: true,
    useGradientAccent: true,
    useGradientHighlight: true,
    gradientConfig: {
      type: 'linear',
      angle: 135,
      radialShape: 'ellipse',
      radialPosition: 'center',
      stops: [
        { id: '1', color: '#2dd4bf', position: 0 },
        { id: '2', color: '#38bdf8', position: 60 },
        { id: '3', color: '#f59e0b', position: 100 },
      ],
    },
    colors: {
      bgPrimary: '#0a151f',
      bgSecondary: '#0f202e',
      bgElevated: '#152b3d',
      bgHover: '#1d384e',
      textNormal: '#f5eee0',
      textMuted: '#c5baa5',
      textFaint: '#8a7f6f',
      accent: '#2dd4bf',
      accentGradient: 'linear-gradient(135deg, #2dd4bf 0%, #38bdf8 60%, #f59e0b 100%)',
      tagColor: '#f59e0b',
      borderSubtle: '#1b3347',
      highlights: {
        yellow: 'rgba(245, 158, 11, 0.4)',
        cyan: 'rgba(45, 212, 191, 0.35)',
        green: 'rgba(52, 211, 153, 0.35)',
        purple: 'rgba(168, 85, 247, 0.35)',
        red: 'rgba(244, 63, 94, 0.35)',
        blue: 'rgba(56, 189, 248, 0.35)',
      },
    },
  },
  {
    id: 'sakura-furin',
    name: 'Сакура Фурин',
    description: 'Нежная утренняя сакура с переливами колокольчиков фурин и мягкой розовой дымкой',
    isDark: false,
    wallpaperUrl: publicUrl('/wallpapers/sakura-furin.jpg'),
    isExperimental: true,
    useGradientAccent: true,
    useGradientHighlight: true,
    gradientConfig: {
      type: 'linear',
      angle: 135,
      radialShape: 'ellipse',
      radialPosition: 'center',
      stops: [
        { id: '1', color: '#f43f5e', position: 0 },
        { id: '2', color: '#fb7185', position: 50 },
        { id: '3', color: '#38bdf8', position: 100 },
      ],
    },
    colors: {
      bgPrimary: '#fff8f9',
      bgSecondary: '#fdf0f3',
      bgElevated: '#ffffff',
      bgHover: '#fbe2e7',
      textNormal: '#4c1d28',
      textMuted: '#9f6071',
      textFaint: '#c991a0',
      accent: '#e11d48',
      accentGradient: 'linear-gradient(135deg, #f43f5e 0%, #fb7185 50%, #38bdf8 100%)',
      tagColor: '#e11d48',
      borderSubtle: '#f9d2dc',
      highlights: {
        yellow: 'rgba(251, 191, 36, 0.4)',
        cyan: 'rgba(56, 189, 248, 0.35)',
        green: 'rgba(52, 211, 153, 0.35)',
        purple: 'rgba(217, 70, 239, 0.35)',
        red: 'rgba(244, 63, 94, 0.35)',
        blue: 'rgba(14, 165, 233, 0.35)',
      },
    },
  },
  {
    id: 'water-lilies',
    name: 'Водяные Лилии',
    description: 'Прохладная аквамариновая гладь с чистыми белыми кувшинками и кристальной свежестью',
    isDark: false,
    wallpaperUrl: publicUrl('/wallpapers/water-lilies.jpg'),
    isExperimental: true,
    useGradientAccent: true,
    useGradientHighlight: true,
    gradientConfig: {
      type: 'linear',
      angle: 135,
      radialShape: 'ellipse',
      radialPosition: 'center',
      stops: [
        { id: '1', color: '#0ea5e9', position: 0 },
        { id: '2', color: '#06b6d4', position: 60 },
        { id: '3', color: '#14b8a6', position: 100 },
      ],
    },
    colors: {
      bgPrimary: '#f2f9fb',
      bgSecondary: '#e4f3f7',
      bgElevated: '#ffffff',
      bgHover: '#d3ecf2',
      textNormal: '#0f3140',
      textMuted: '#47788e',
      textFaint: '#78a2b5',
      accent: '#0284c7',
      accentGradient: 'linear-gradient(135deg, #0ea5e9 0%, #06b6d4 60%, #14b8a6 100%)',
      tagColor: '#0284c7',
      borderSubtle: '#c7e4ed',
      highlights: {
        yellow: 'rgba(250, 204, 21, 0.4)',
        cyan: 'rgba(6, 182, 212, 0.35)',
        green: 'rgba(20, 184, 166, 0.35)',
        purple: 'rgba(168, 85, 247, 0.35)',
        red: 'rgba(239, 68, 68, 0.35)',
        blue: 'rgba(2, 132, 199, 0.35)',
      },
    },
  },
  {
    "id": "bioluminescent-abyss",
    "name": "Bioluminescent Abyss",
    "description": "Марианская впадина и неоновый планктон",
    "isDark": true,
    "colors": {
      "bgPrimary": "#040812",
      "bgSecondary": "#081021",
      "bgElevated": "#0f1a33",
      "bgHover": "#17274a",
      "textNormal": "#d8e6f5",
      "textMuted": "#859ec2",
      "textFaint": "#475c80",
      "accent": "#00f5d4",
      "accentGradient": "linear-gradient(135deg, #00f5d4 0%, #9b5de5 55%, #f15bb5 100%)",
      "tagColor": "#9b5de5",
      "borderSubtle": "#142240",
      "highlights": {
        "yellow": "rgba(254, 228, 64, 0.35)",
        "cyan": "rgba(0, 245, 212, 0.38)",
        "green": "rgba(72, 239, 173, 0.35)",
        "purple": "rgba(155, 93, 229, 0.42)",
        "red": "rgba(241, 91, 181, 0.4)",
        "blue": "rgba(0, 187, 249, 0.38)"
      }
    }
  },
  {
    "id": "matcha-terracotta",
    "name": "Matcha & Terracotta",
    "description": "Японская бумага васи, матча и обожжённая глина",
    "isDark": false,
    "colors": {
      "bgPrimary": "#f4f1ea",
      "bgSecondary": "#eae4d7",
      "bgElevated": "#fbf9f5",
      "bgHover": "#e0d8c7",
      "textNormal": "#1e2b24",
      "textMuted": "#526358",
      "textFaint": "#8d998e",
      "accent": "#c85a32",
      "accentGradient": "linear-gradient(120deg, #c85a32 0%, #4f7755 100%)",
      "tagColor": "#4f7755",
      "borderSubtle": "#ddd5c4",
      "highlights": {
        "yellow": "rgba(233, 196, 106, 0.45)",
        "cyan": "rgba(79, 143, 134, 0.32)",
        "green": "rgba(79, 119, 85, 0.32)",
        "purple": "rgba(148, 107, 134, 0.32)",
        "red": "rgba(200, 90, 50, 0.34)",
        "blue": "rgba(69, 123, 157, 0.32)"
      }
    }
  },
  {
    "id": "soviet-brutalist",
    "name": "Soviet Brutalist",
    "description": "Сырой бетон, индустриальный оранжевый и сталь",
    "isDark": true,
    "colors": {
      "bgPrimary": "#18191b",
      "bgSecondary": "#212326",
      "bgElevated": "#2b2e33",
      "bgHover": "#373b42",
      "textNormal": "#e4e2dc",
      "textMuted": "#9ea3ab",
      "textFaint": "#5f656e",
      "accent": "#ff5500",
      "accentGradient": "linear-gradient(135deg, #ff5500 0%, #d9822b 100%)",
      "tagColor": "#6b7a8f",
      "borderSubtle": "#31353b",
      "highlights": {
        "yellow": "rgba(217, 130, 43, 0.4)",
        "cyan": "rgba(107, 154, 175, 0.38)",
        "green": "rgba(95, 168, 118, 0.35)",
        "purple": "rgba(158, 118, 168, 0.38)",
        "red": "rgba(255, 85, 0, 0.4)",
        "blue": "rgba(107, 122, 143, 0.42)"
      }
    }
  },
  {
    "id": "acid-y2k",
    "name": "Acid Y2K",
    "description": "Кислотный лайм и глянцевый фиолет нулевых",
    "isDark": true,
    "colors": {
      "bgPrimary": "#0e0814",
      "bgSecondary": "#160e21",
      "bgElevated": "#211630",
      "bgHover": "#2e1f42",
      "textNormal": "#ece4f6",
      "textMuted": "#a494bd",
      "textFaint": "#61517a",
      "accent": "#c8ff00",
      "accentGradient": "linear-gradient(115deg, #c8ff00 0%, #a855f7 100%)",
      "tagColor": "#a855f7",
      "borderSubtle": "#291b3b",
      "highlights": {
        "yellow": "rgba(200, 255, 0, 0.32)",
        "cyan": "rgba(56, 239, 255, 0.35)",
        "green": "rgba(132, 255, 92, 0.35)",
        "purple": "rgba(168, 85, 247, 0.42)",
        "red": "rgba(255, 64, 129, 0.4)",
        "blue": "rgba(99, 102, 241, 0.4)"
      }
    }
  },
  {
    "id": "e-ink-sepia",
    "name": "E-Ink Sepia",
    "description": "Тёплая газетная бумага и бордовые чернила",
    "isDark": false,
    "colors": {
      "bgPrimary": "#efe8d8",
      "bgSecondary": "#e5dcc8",
      "bgElevated": "#f7f2e7",
      "bgHover": "#dbd0b8",
      "textNormal": "#231f1b",
      "textMuted": "#5e5449",
      "textFaint": "#968a7b",
      "accent": "#8c2f39",
      "accentGradient": "linear-gradient(135deg, #8c2f39 0%, #b26e4b 100%)",
      "tagColor": "#6b5344",
      "borderSubtle": "#d6cbb5",
      "highlights": {
        "yellow": "rgba(218, 165, 32, 0.32)",
        "cyan": "rgba(72, 132, 138, 0.3)",
        "green": "rgba(88, 129, 87, 0.3)",
        "purple": "rgba(130, 88, 124, 0.3)",
        "red": "rgba(140, 47, 57, 0.3)",
        "blue": "rgba(68, 102, 138, 0.3)"
      }
    }
  },
  {
    "id": "velvet-opera",
    "name": "Velvet Opera",
    "description": "Бордовый бархат ложи и позолота",
    "isDark": true,
    "colors": {
      "bgPrimary": "#12060a",
      "bgSecondary": "#1c0b11",
      "bgElevated": "#291119",
      "bgHover": "#381823",
      "textNormal": "#f2e6dc",
      "textMuted": "#b89da3",
      "textFaint": "#6e5159",
      "accent": "#e6b86a",
      "accentGradient": "linear-gradient(135deg, #e6b86a 0%, #c9536c 100%)",
      "tagColor": "#c9536c",
      "borderSubtle": "#30151e",
      "highlights": {
        "yellow": "rgba(230, 184, 106, 0.4)",
        "cyan": "rgba(118, 199, 192, 0.35)",
        "green": "rgba(126, 201, 143, 0.35)",
        "purple": "rgba(196, 122, 196, 0.38)",
        "red": "rgba(201, 83, 108, 0.42)",
        "blue": "rgba(116, 148, 209, 0.38)"
      }
    }
  },
  {
    "id": "glacier-lichen",
    "name": "Glacier & Lichen",
    "description": "Исландский ледник и оранжевый лишайник",
    "isDark": false,
    "colors": {
      "bgPrimary": "#e6eef2",
      "bgSecondary": "#dae5eb",
      "bgElevated": "#f4f8fa",
      "bgHover": "#cddbe3",
      "textNormal": "#132630",
      "textMuted": "#455e6b",
      "textFaint": "#7d95a3",
      "accent": "#008b7c",
      "accentGradient": "linear-gradient(135deg, #008b7c 0%, #e07a38 100%)",
      "tagColor": "#d96b27",
      "borderSubtle": "#c6d6df",
      "highlights": {
        "yellow": "rgba(244, 162, 97, 0.42)",
        "cyan": "rgba(0, 168, 150, 0.34)",
        "green": "rgba(67, 170, 139, 0.35)",
        "purple": "rgba(124, 118, 178, 0.35)",
        "red": "rgba(224, 122, 56, 0.38)",
        "blue": "rgba(38, 114, 163, 0.34)"
      }
    }
  },
  {
    "id": "vhs-phosphor",
    "name": "VHS Phosphor 1984",
    "description": "Магнитная лента и свечение ЭЛТ-экрана",
    "isDark": true,
    "colors": {
      "bgPrimary": "#101214",
      "bgSecondary": "#171a1e",
      "bgElevated": "#20252b",
      "bgHover": "#2b323b",
      "textNormal": "#d5f5e8",
      "textMuted": "#8aa89e",
      "textFaint": "#4d615b",
      "accent": "#00e5ff",
      "accentGradient": "linear-gradient(90deg, #ff2a85 0%, #00e5ff 100%)",
      "tagColor": "#ff2a85",
      "borderSubtle": "#262c33",
      "highlights": {
        "yellow": "rgba(255, 221, 87, 0.38)",
        "cyan": "rgba(0, 229, 255, 0.4)",
        "green": "rgba(57, 255, 168, 0.35)",
        "purple": "rgba(187, 107, 255, 0.4)",
        "red": "rgba(255, 42, 133, 0.4)",
        "blue": "rgba(59, 130, 246, 0.4)"
      }
    }
  },
  {
    "id": "saffron-indigo",
    "name": "Saffron & Indigo",
    "description": "Ночной шёлк индиго и пряный шафран",
    "isDark": true,
    "colors": {
      "bgPrimary": "#0a1026",
      "bgSecondary": "#111a3a",
      "bgElevated": "#19254f",
      "bgHover": "#233369",
      "textNormal": "#efe7d6",
      "textMuted": "#9ea7c4",
      "textFaint": "#576287",
      "accent": "#ffb703",
      "accentGradient": "linear-gradient(135deg, #ffb703 0%, #fb5607 100%)",
      "tagColor": "#fb5607",
      "borderSubtle": "#1f2d5e",
      "highlights": {
        "yellow": "rgba(255, 183, 3, 0.4)",
        "cyan": "rgba(56, 189, 248, 0.38)",
        "green": "rgba(74, 222, 128, 0.35)",
        "purple": "rgba(192, 132, 252, 0.38)",
        "red": "rgba(251, 86, 7, 0.42)",
        "blue": "rgba(96, 165, 250, 0.4)"
      }
    }
  },
  {
    "id": "porcelain-cobalt",
    "name": "Porcelain & Cobalt",
    "description": "Делфтский фарфор и яркий кобальт",
    "isDark": false,
    "colors": {
      "bgPrimary": "#f3f6fb",
      "bgSecondary": "#e7edf7",
      "bgElevated": "#ffffff",
      "bgHover": "#dce5f2",
      "textNormal": "#102542",
      "textMuted": "#496182",
      "textFaint": "#889cb8",
      "accent": "#1d4ed8",
      "accentGradient": "linear-gradient(135deg, #1d4ed8 0%, #0891b2 100%)",
      "tagColor": "#0891b2",
      "borderSubtle": "#d1dced",
      "highlights": {
        "yellow": "rgba(234, 179, 8, 0.32)",
        "cyan": "rgba(8, 145, 178, 0.3)",
        "green": "rgba(22, 163, 74, 0.28)",
        "purple": "rgba(124, 58, 237, 0.28)",
        "red": "rgba(220, 38, 38, 0.28)",
        "blue": "rgba(29, 78, 216, 0.3)"
      }
    }
  },
  {
    "id": "mossy-terrarium",
    "name": "Mossy Terrarium",
    "description": "Влажный лесной мох и светящиеся споры",
    "isDark": true,
    "colors": {
      "bgPrimary": "#0c130e",
      "bgSecondary": "#131e16",
      "bgElevated": "#1b2b20",
      "bgHover": "#253b2c",
      "textNormal": "#d9e6d8",
      "textMuted": "#8ea890",
      "textFaint": "#4f6952",
      "accent": "#a3e635",
      "accentGradient": "linear-gradient(145deg, #a3e635 0%, #10b981 100%)",
      "tagColor": "#10b981",
      "borderSubtle": "#203325",
      "highlights": {
        "yellow": "rgba(234, 179, 8, 0.38)",
        "cyan": "rgba(45, 212, 191, 0.38)",
        "green": "rgba(163, 230, 53, 0.36)",
        "purple": "rgba(192, 132, 252, 0.36)",
        "red": "rgba(248, 113, 113, 0.38)",
        "blue": "rgba(56, 189, 248, 0.36)"
      }
    }
  },
  {
    "id": "desert-mirage",
    "name": "Desert Mirage",
    "description": "Солнечный саман, песок и бирюзовый оазис",
    "isDark": false,
    "colors": {
      "bgPrimary": "#f6ebd9",
      "bgSecondary": "#ecddc5",
      "bgElevated": "#fdf7ec",
      "bgHover": "#e2ceb0",
      "textNormal": "#2b1d14",
      "textMuted": "#695040",
      "textFaint": "#a38977",
      "accent": "#0d9488",
      "accentGradient": "linear-gradient(135deg, #0d9488 0%, #ea580c 100%)",
      "tagColor": "#ea580c",
      "borderSubtle": "#dcc8aa",
      "highlights": {
        "yellow": "rgba(217, 119, 6, 0.35)",
        "cyan": "rgba(13, 148, 136, 0.32)",
        "green": "rgba(101, 163, 13, 0.32)",
        "purple": "rgba(147, 51, 234, 0.3)",
        "red": "rgba(234, 88, 12, 0.34)",
        "blue": "rgba(37, 99, 235, 0.3)"
      }
    }
  },
  {
    "id": "oxidized-copper",
    "name": "Oxidized Copper",
    "description": "Тёмная бронза и благородная зелёная патина",
    "isDark": true,
    "colors": {
      "bgPrimary": "#131110",
      "bgSecondary": "#1c1917",
      "bgElevated": "#272320",
      "bgHover": "#352f2b",
      "textNormal": "#e0dad3",
      "textMuted": "#9e948b",
      "textFaint": "#615850",
      "accent": "#2dd4bf",
      "accentGradient": "linear-gradient(135deg, #2dd4bf 0%, #d97706 100%)",
      "tagColor": "#d97706",
      "borderSubtle": "#2e2925",
      "highlights": {
        "yellow": "rgba(217, 119, 6, 0.4)",
        "cyan": "rgba(45, 212, 191, 0.38)",
        "green": "rgba(52, 211, 153, 0.35)",
        "purple": "rgba(167, 139, 250, 0.38)",
        "red": "rgba(239, 68, 68, 0.38)",
        "blue": "rgba(56, 189, 248, 0.38)"
      }
    }
  },
  {
    "id": "lavender-fog",
    "name": "Lavender Fog",
    "description": "Утренний лавандовый туман и коралловый ирис",
    "isDark": false,
    "colors": {
      "bgPrimary": "#eeebf5",
      "bgSecondary": "#e3def0",
      "bgElevated": "#f8f6fc",
      "bgHover": "#d7d0e8",
      "textNormal": "#231936",
      "textMuted": "#594c73",
      "textFaint": "#9184ab",
      "accent": "#7c3aed",
      "accentGradient": "linear-gradient(135deg, #7c3aed 0%, #f43f5e 100%)",
      "tagColor": "#e11d48",
      "borderSubtle": "#d1c9e3",
      "highlights": {
        "yellow": "rgba(245, 158, 11, 0.34)",
        "cyan": "rgba(6, 182, 212, 0.32)",
        "green": "rgba(16, 185, 129, 0.32)",
        "purple": "rgba(124, 58, 237, 0.32)",
        "red": "rgba(244, 63, 94, 0.34)",
        "blue": "rgba(59, 130, 246, 0.32)"
      }
    }
  },
  {
    "id": "volcanic-basalt",
    "name": "Volcanic Basalt",
    "description": "Чёрный базальт и радиальное свечение магмы",
    "isDark": true,
    "colors": {
      "bgPrimary": "#0a090a",
      "bgSecondary": "#141214",
      "bgElevated": "#1f1b1e",
      "bgHover": "#2d262b",
      "textNormal": "#e0dce0",
      "textMuted": "#9c9199",
      "textFaint": "#5c5259",
      "accent": "#ff4d29",
      "accentGradient": "linear-gradient(135deg, #ff4d29 0%, #a855f7 100%)",
      "tagColor": "#f59e0b",
      "borderSubtle": "#292328",
      "highlights": {
        "yellow": "rgba(245, 158, 11, 0.42)",
        "cyan": "rgba(56, 189, 248, 0.35)",
        "green": "rgba(74, 222, 128, 0.35)",
        "purple": "rgba(192, 132, 252, 0.38)",
        "red": "rgba(255, 77, 41, 0.44)",
        "blue": "rgba(96, 165, 250, 0.36)"
      }
    }
  },
  {
    "id": "matcha-cream-soda",
    "name": "Matcha Cream Soda",
    "description": "Дынная крем-сода и клубничный сироп",
    "isDark": false,
    "colors": {
      "bgPrimary": "#f3f7ec",
      "bgSecondary": "#e6efe0",
      "bgElevated": "#fafcf7",
      "bgHover": "#d8e6cf",
      "textNormal": "#1c2b1e",
      "textMuted": "#4b634e",
      "textFaint": "#849c87",
      "accent": "#4d7c0f",
      "accentGradient": "linear-gradient(125deg, #65a30d 0%, #db2777 100%)",
      "tagColor": "#db2777",
      "borderSubtle": "#cfe0c5",
      "highlights": {
        "yellow": "rgba(234, 179, 8, 0.36)",
        "cyan": "rgba(20, 184, 166, 0.34)",
        "green": "rgba(101, 163, 13, 0.34)",
        "purple": "rgba(168, 85, 247, 0.32)",
        "red": "rgba(219, 39, 119, 0.34)",
        "blue": "rgba(59, 130, 246, 0.32)"
      }
    }
  },
  {
    "id": "astral-observatory",
    "name": "Astral Observatory",
    "description": "Старинная обсерватория: латунь и звёздное небо",
    "isDark": true,
    "colors": {
      "bgPrimary": "#070b14",
      "bgSecondary": "#0e1628",
      "bgElevated": "#16213b",
      "bgHover": "#1f2e52",
      "textNormal": "#e6e2d8",
      "textMuted": "#97a3bd",
      "textFaint": "#526080",
      "accent": "#eab308",
      "accentGradient": "linear-gradient(135deg, #eab308 0%, #3b82f6 100%)",
      "tagColor": "#3b82f6",
      "borderSubtle": "#1c2a4a",
      "highlights": {
        "yellow": "rgba(234, 179, 8, 0.4)",
        "cyan": "rgba(34, 211, 238, 0.38)",
        "green": "rgba(52, 211, 153, 0.35)",
        "purple": "rgba(167, 139, 250, 0.4)",
        "red": "rgba(248, 113, 113, 0.38)",
        "blue": "rgba(59, 130, 246, 0.42)"
      }
    }
  },
  {
    "id": "graphite-blueprint",
    "name": "Graphite Blueprint",
    "description": "Берлинская лазурь чертёжной синьки и мел",
    "isDark": true,
    "colors": {
      "bgPrimary": "#09192b",
      "bgSecondary": "#0f243d",
      "bgElevated": "#163252",
      "bgHover": "#1e426b",
      "textNormal": "#e8f1fa",
      "textMuted": "#93b4d4",
      "textFaint": "#4d7094",
      "accent": "#38bdf8",
      "accentGradient": "linear-gradient(135deg, #38bdf8 0%, #fbbf24 100%)",
      "tagColor": "#fbbf24",
      "borderSubtle": "#1c3d63",
      "highlights": {
        "yellow": "rgba(251, 191, 36, 0.4)",
        "cyan": "rgba(56, 189, 248, 0.4)",
        "green": "rgba(52, 211, 153, 0.36)",
        "purple": "rgba(167, 139, 250, 0.38)",
        "red": "rgba(248, 113, 113, 0.38)",
        "blue": "rgba(59, 130, 246, 0.42)"
      }
    }
  },
  {
    "id": "mizu-ocean",
    "name": "Mizu Ocean",
    "description": "Глубокая океаническая бездна и сияющий неоновый аквамарин",
    "isDark": true,
    "colors": {
      "bgPrimary": "#030c17",
      "bgSecondary": "#06162a",
      "bgElevated": "#0b2341",
      "bgHover": "#11335c",
      "textNormal": "#caf0f8",
      "textMuted": "#90e0ef",
      "textFaint": "#2a6f97",
      "accent": "#00b4d8",
      "accentGradient": "linear-gradient(135deg, #00b4d8 0%, #0077b6 100%)",
      "tagColor": "#48cae4",
      "borderSubtle": "#0e2b4f",
      "highlights": {
        "yellow": "rgba(254, 217, 109, 0.35)",
        "cyan": "rgba(0, 180, 216, 0.4)",
        "green": "rgba(72, 201, 176, 0.35)",
        "purple": "rgba(165, 142, 251, 0.35)",
        "red": "rgba(247, 108, 108, 0.35)",
        "blue": "rgba(0, 119, 182, 0.4)"
      }
    }
  },
  {
    "id": "nord",
    "name": "Nord",
    "description": "Ледяной арктический минимализм и пастельная синева",
    "isDark": true,
    "colors": {
      "bgPrimary": "#2e3440",
      "bgSecondary": "#3b4252",
      "bgElevated": "#434c5e",
      "bgHover": "#4c566a",
      "textNormal": "#eceff4",
      "textMuted": "#d8dee9",
      "textFaint": "#8a93a5",
      "accent": "#88c0d0",
      "accentGradient": "linear-gradient(135deg, #88c0d0 0%, #81a1c1 100%)",
      "tagColor": "#ebcb8b",
      "borderSubtle": "#434c5e",
      "highlights": {
        "yellow": "rgba(250, 204, 21, 0.35)",
        "cyan": "rgba(34, 211, 238, 0.35)",
        "green": "rgba(74, 222, 128, 0.35)",
        "purple": "rgba(192, 132, 252, 0.35)",
        "red": "rgba(248, 113, 113, 0.35)",
        "blue": "rgba(96, 165, 250, 0.35)"
      }
    }
  },
  {
    "id": "rose-pine",
    "name": "Rosé Pine",
    "description": "Мягкий закатный нуар с тёплой сосной и розовым золотом",
    "isDark": true,
    "colors": {
      "bgPrimary": "#191724",
      "bgSecondary": "#1f1d2e",
      "bgElevated": "#26233a",
      "bgHover": "#2a2740",
      "textNormal": "#e0def4",
      "textMuted": "#908caa",
      "textFaint": "#6e6a86",
      "accent": "#ebbcba",
      "accentGradient": "linear-gradient(135deg, #ebbcba 0%, #c4a7e7 100%)",
      "tagColor": "#f6c177",
      "borderSubtle": "#2a2740",
      "highlights": {
        "yellow": "rgba(250, 204, 21, 0.35)",
        "cyan": "rgba(34, 211, 238, 0.35)",
        "green": "rgba(74, 222, 128, 0.35)",
        "purple": "rgba(192, 132, 252, 0.35)",
        "red": "rgba(248, 113, 113, 0.35)",
        "blue": "rgba(96, 165, 250, 0.35)"
      }
    }
  },
  {
    "id": "dracula",
    "name": "Dracula",
    "description": "Легендарная вампирская палитра: глубокий графит, неон и фуксия",
    "isDark": true,
    "colors": {
      "bgPrimary": "#282a36",
      "bgSecondary": "#21222c",
      "bgElevated": "#343746",
      "bgHover": "#44475a",
      "textNormal": "#f8f8f2",
      "textMuted": "#6272a4",
      "textFaint": "#505a78",
      "accent": "#bd93f9",
      "accentGradient": "linear-gradient(135deg, #bd93f9 0%, #ff79c6 100%)",
      "tagColor": "#ffb86c",
      "borderSubtle": "#3b3e51",
      "highlights": {
        "yellow": "rgba(250, 204, 21, 0.35)",
        "cyan": "rgba(34, 211, 238, 0.35)",
        "green": "rgba(74, 222, 128, 0.35)",
        "purple": "rgba(192, 132, 252, 0.35)",
        "red": "rgba(248, 113, 113, 0.35)",
        "blue": "rgba(96, 165, 250, 0.35)"
      }
    }
  },
  {
    "id": "tokyo-night",
    "name": "Tokyo Night",
    "description": "Огни ночного Сибуя: глубокий индиго и неоновый ультрамарин",
    "isDark": true,
    "colors": {
      "bgPrimary": "#1a1b26",
      "bgSecondary": "#16161e",
      "bgElevated": "#24283b",
      "bgHover": "#2f354f",
      "textNormal": "#c0caf5",
      "textMuted": "#7aa2f7",
      "textFaint": "#565f89",
      "accent": "#7aa2f7",
      "accentGradient": "linear-gradient(135deg, #7aa2f7 0%, #bb9af7 100%)",
      "tagColor": "#e0af68",
      "borderSubtle": "#292e42",
      "highlights": {
        "yellow": "rgba(250, 204, 21, 0.35)",
        "cyan": "rgba(34, 211, 238, 0.35)",
        "green": "rgba(74, 222, 128, 0.35)",
        "purple": "rgba(192, 132, 252, 0.35)",
        "red": "rgba(248, 113, 113, 0.35)",
        "blue": "rgba(96, 165, 250, 0.35)"
      }
    }
  },
  {
    "id": "catppuccin-mocha",
    "name": "Catppuccin Mocha",
    "description": "Уютный кофейный мокко с лавандовыми и персиковыми акцентами",
    "isDark": true,
    "colors": {
      "bgPrimary": "#1e1e2e",
      "bgSecondary": "#181825",
      "bgElevated": "#313244",
      "bgHover": "#45475a",
      "textNormal": "#cdd6f4",
      "textMuted": "#a6adc8",
      "textFaint": "#6c7086",
      "accent": "#cba6f7",
      "accentGradient": "linear-gradient(135deg, #cba6f7 0%, #f5c2e7 100%)",
      "tagColor": "#fab387",
      "borderSubtle": "#313244",
      "highlights": {
        "yellow": "rgba(250, 204, 21, 0.35)",
        "cyan": "rgba(34, 211, 238, 0.35)",
        "green": "rgba(74, 222, 128, 0.35)",
        "purple": "rgba(192, 132, 252, 0.35)",
        "red": "rgba(248, 113, 113, 0.35)",
        "blue": "rgba(96, 165, 250, 0.35)"
      }
    }
  },
  {
    "id": "forest-emerald",
    "name": "Лесной Изумруд",
    "description": "Таинственная лесная чаща и сияющий чистый изумруд",
    "isDark": true,
    "colors": {
      "bgPrimary": "#0d1814",
      "bgSecondary": "#11221c",
      "bgElevated": "#172e26",
      "bgHover": "#1f3c31",
      "textNormal": "#d1fae5",
      "textMuted": "#6ee7b7",
      "textFaint": "#345244",
      "accent": "#10b981",
      "accentGradient": "linear-gradient(135deg, #10b981 0%, #06b6d4 100%)",
      "tagColor": "#f59e0b",
      "borderSubtle": "#1f382e",
      "highlights": {
        "yellow": "rgba(250, 204, 21, 0.35)",
        "cyan": "rgba(34, 211, 238, 0.35)",
        "green": "rgba(74, 222, 128, 0.35)",
        "purple": "rgba(192, 132, 252, 0.35)",
        "red": "rgba(248, 113, 113, 0.35)",
        "blue": "rgba(96, 165, 250, 0.35)"
      }
    }
  },
  {
    "id": "sepia-warm",
    "name": "Тёплая Сепия",
    "description": "Винтажный пергамент, уютная книжная бумага и тёплый янтарь",
    "isDark": false,
    "colors": {
      "bgPrimary": "#fbf7ee",
      "bgSecondary": "#f3ebd9",
      "bgElevated": "#fffef9",
      "bgHover": "#eae1cc",
      "textNormal": "#3d3428",
      "textMuted": "#786955",
      "textFaint": "#a89882",
      "accent": "#b45309",
      "accentGradient": "linear-gradient(135deg, #b45309 0%, #d97706 100%)",
      "tagColor": "#d97706",
      "borderSubtle": "#e2d7bf",
      "highlights": {
        "yellow": "rgba(250, 204, 21, 0.35)",
        "cyan": "rgba(34, 211, 238, 0.35)",
        "green": "rgba(74, 222, 128, 0.35)",
        "purple": "rgba(192, 132, 252, 0.35)",
        "red": "rgba(248, 113, 113, 0.35)",
        "blue": "rgba(96, 165, 250, 0.35)"
      }
    }
  }
];
