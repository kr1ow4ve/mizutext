import type { ThemeColors, GradientConfig } from './useSettingsStore';

export interface GalleryThemeItem {
  id: string;
  name: string;
  isDark: boolean;
  useGradientAccent?: boolean;
  useGradientHighlight?: boolean;
  gradientConfig?: GradientConfig;
  colors: ThemeColors;
  wallpaperUrl?: string;
  isExperimental?: boolean;
}

export const ALL_GALLERY_THEMES: GalleryThemeItem[] = [
  {
    "id": "catppuccin-mocha",
    "name": "Тоби // Catppuccin Mocha",
    "isDark": true,
    "useGradientAccent": true,
    "useGradientHighlight": false,
    "gradientConfig": {
      "type": "linear",
      "angle": 135,
      "radialShape": "ellipse",
      "radialPosition": "center",
      "stops": [
        {
          "id": "1",
          "color": "#cba6f7",
          "position": 0
        },
        {
          "id": "2",
          "color": "#f38ba8",
          "position": 100
        }
      ]
    },
    "colors": {
      "bgPrimary": "#1e1e2e",
      "bgSecondary": "#181825",
      "bgElevated": "#313244",
      "bgHover": "#45475a",
      "textNormal": "#cdd6f4",
      "textMuted": "#a6adc8",
      "textFaint": "#6c7086",
      "accent": "#cba6f7",
      "accentGradient": "linear-gradient(135deg, #cba6f7 0%, #f38ba8 100%)",
      "tagColor": "#f9e2af",
      "borderSubtle": "#313244",
      "highlights": {
        "yellow": "rgba(249, 226, 175, 0.35)",
        "cyan": "rgba(137, 220, 235, 0.35)",
        "green": "rgba(166, 227, 161, 0.35)",
        "purple": "rgba(203, 166, 247, 0.35)",
        "red": "rgba(243, 139, 168, 0.35)",
        "blue": "rgba(137, 180, 250, 0.35)"
      }
    }
  },
  {
    "id": "crimson-abyss",
    "name": "Морвен // Багровый Абисс",
    "isDark": true,
    "useGradientAccent": true,
    "useGradientHighlight": true,
    "gradientConfig": {
      "type": "linear",
      "angle": 135,
      "radialShape": "ellipse",
      "radialPosition": "center",
      "stops": [
        {
          "id": "1",
          "color": "#ef4444",
          "position": 0
        },
        {
          "id": "2",
          "color": "#881337",
          "position": 100
        }
      ]
    },
    "colors": {
      "bgPrimary": "#0e0608",
      "bgSecondary": "#170a0e",
      "bgElevated": "#220e15",
      "bgHover": "#30131d",
      "textNormal": "#fecdd3",
      "textMuted": "#fda4af",
      "textFaint": "#881337",
      "accent": "#ef4444",
      "accentGradient": "linear-gradient(135deg, #ef4444 0%, #881337 100%)",
      "tagColor": "#fb7185",
      "borderSubtle": "#2e0f1b",
      "highlights": {
        "yellow": "rgba(250, 204, 21, 0.35)",
        "cyan": "rgba(34, 211, 238, 0.35)",
        "green": "rgba(74, 222, 128, 0.35)",
        "purple": "rgba(192, 132, 252, 0.35)",
        "red": "rgba(239, 68, 68, 0.45)",
        "blue": "rgba(96, 165, 250, 0.35)"
      }
    }
  },
  {
    "id": "cyberpunk-neon",
    "name": "Дзиро // Киберпанк Неон",
    "isDark": true,
    "useGradientAccent": true,
    "useGradientHighlight": true,
    "gradientConfig": {
      "type": "linear",
      "angle": 135,
      "radialShape": "ellipse",
      "radialPosition": "center",
      "stops": [
        {
          "id": "1",
          "color": "#00f2fe",
          "position": 0
        },
        {
          "id": "2",
          "color": "#ff007f",
          "position": 100
        }
      ]
    },
    "colors": {
      "bgPrimary": "#090a10",
      "bgSecondary": "#10121c",
      "bgElevated": "#171a28",
      "bgHover": "#202538",
      "textNormal": "#e0e6ed",
      "textMuted": "#8592a6",
      "textFaint": "#505a6e",
      "accent": "#00f2fe",
      "accentGradient": "linear-gradient(135deg, #00f2fe 0%, #ff007f 100%)",
      "tagColor": "#ff007f",
      "borderSubtle": "#1d2233",
      "highlights": {
        "yellow": "rgba(255, 230, 0, 0.4)",
        "cyan": "rgba(0, 242, 254, 0.4)",
        "green": "rgba(0, 255, 157, 0.4)",
        "purple": "rgba(189, 0, 255, 0.4)",
        "red": "rgba(255, 0, 127, 0.4)",
        "blue": "rgba(0, 153, 255, 0.4)"
      }
    }
  },
  {
    "id": "dracula",
    "name": "Кассиан // Dracula",
    "isDark": true,
    "useGradientAccent": true,
    "useGradientHighlight": false,
    "gradientConfig": {
      "type": "linear",
      "angle": 135,
      "radialShape": "ellipse",
      "radialPosition": "center",
      "stops": [
        {
          "id": "1",
          "color": "#bd93f9",
          "position": 0
        },
        {
          "id": "2",
          "color": "#ff79c6",
          "position": 100
        }
      ]
    },
    "colors": {
      "bgPrimary": "#282a36",
      "bgSecondary": "#21222c",
      "bgElevated": "#343746",
      "bgHover": "#44475a",
      "textNormal": "#f8f8f2",
      "textMuted": "#bfbfbf",
      "textFaint": "#6272a4",
      "accent": "#bd93f9",
      "accentGradient": "linear-gradient(135deg, #bd93f9 0%, #ff79c6 100%)",
      "tagColor": "#f1fa8c",
      "borderSubtle": "#44475a",
      "highlights": {
        "yellow": "rgba(241, 250, 140, 0.35)",
        "cyan": "rgba(139, 233, 253, 0.35)",
        "green": "rgba(80, 250, 123, 0.35)",
        "purple": "rgba(189, 147, 249, 0.35)",
        "red": "rgba(255, 85, 85, 0.35)",
        "blue": "rgba(139, 233, 253, 0.35)"
      }
    }
  },
  {
    "id": "emerald-forest",
    "name": "Сильва // Изумрудный Лес",
    "isDark": true,
    "useGradientAccent": true,
    "useGradientHighlight": true,
    "gradientConfig": {
      "type": "linear",
      "angle": 135,
      "radialShape": "ellipse",
      "radialPosition": "center",
      "stops": [
        {
          "id": "1",
          "color": "#10b981",
          "position": 0
        },
        {
          "id": "2",
          "color": "#06b6d4",
          "position": 100
        }
      ]
    },
    "colors": {
      "bgPrimary": "#091410",
      "bgSecondary": "#0e1e19",
      "bgElevated": "#142922",
      "bgHover": "#1b362d",
      "textNormal": "#d1fae5",
      "textMuted": "#6ee7b7",
      "textFaint": "#376956",
      "accent": "#10b981",
      "accentGradient": "linear-gradient(135deg, #10b981 0%, #06b6d4 100%)",
      "tagColor": "#34d399",
      "borderSubtle": "#163329",
      "highlights": {
        "yellow": "rgba(250, 204, 21, 0.35)",
        "cyan": "rgba(6, 182, 212, 0.35)",
        "green": "rgba(16, 185, 129, 0.4)",
        "purple": "rgba(167, 139, 250, 0.35)",
        "red": "rgba(248, 113, 113, 0.35)",
        "blue": "rgba(59, 130, 246, 0.35)"
      }
    }
  },
  {
    "id": "gruvbox-dark",
    "name": "Брам // Gruvbox Dark",
    "isDark": true,
    "useGradientAccent": true,
    "useGradientHighlight": false,
    "gradientConfig": {
      "type": "linear",
      "angle": 135,
      "radialShape": "ellipse",
      "radialPosition": "center",
      "stops": [
        {
          "id": "1",
          "color": "#fabd2f",
          "position": 0
        },
        {
          "id": "2",
          "color": "#fe8019",
          "position": 100
        }
      ]
    },
    "colors": {
      "bgPrimary": "#1d2021",
      "bgSecondary": "#282828",
      "bgElevated": "#32302f",
      "bgHover": "#3c3836",
      "textNormal": "#ebdbb2",
      "textMuted": "#a89984",
      "textFaint": "#7c6f64",
      "accent": "#fabd2f",
      "accentGradient": "linear-gradient(135deg, #fabd2f 0%, #fe8019 100%)",
      "tagColor": "#d3869b",
      "borderSubtle": "#3c3836",
      "highlights": {
        "yellow": "rgba(250, 189, 47, 0.35)",
        "cyan": "rgba(142, 192, 124, 0.35)",
        "green": "rgba(184, 187, 38, 0.35)",
        "purple": "rgba(211, 134, 155, 0.35)",
        "red": "rgba(251, 73, 52, 0.35)",
        "blue": "rgba(131, 165, 152, 0.35)"
      }
    }
  },
  {
    "id": "matcha-latte",
    "name": "Юки // Матча Латте",
    "isDark": false,
    "useGradientAccent": true,
    "useGradientHighlight": false,
    "gradientConfig": {
      "type": "linear",
      "angle": 135,
      "radialShape": "ellipse",
      "radialPosition": "center",
      "stops": [
        {
          "id": "1",
          "color": "#52796f",
          "position": 0
        },
        {
          "id": "2",
          "color": "#84a98c",
          "position": 100
        }
      ]
    },
    "colors": {
      "bgPrimary": "#f6f7f2",
      "bgSecondary": "#eaece2",
      "bgElevated": "#ffffff",
      "bgHover": "#dfe2d4",
      "textNormal": "#2f3e46",
      "textMuted": "#52796f",
      "textFaint": "#84a98c",
      "accent": "#52796f",
      "accentGradient": "linear-gradient(135deg, #52796f 0%, #84a98c 100%)",
      "tagColor": "#d4a373",
      "borderSubtle": "#d5dacf",
      "highlights": {
        "yellow": "rgba(224, 186, 126, 0.4)",
        "cyan": "rgba(132, 169, 140, 0.35)",
        "green": "rgba(82, 121, 111, 0.35)",
        "purple": "rgba(180, 150, 190, 0.35)",
        "red": "rgba(214, 120, 120, 0.35)",
        "blue": "rgba(120, 160, 190, 0.35)"
      }
    }
  },
  {
    "id": "monokai-pro",
    "name": "Феликс // Monokai Pro",
    "isDark": true,
    "useGradientAccent": true,
    "useGradientHighlight": false,
    "gradientConfig": {
      "type": "linear",
      "angle": 135,
      "radialShape": "ellipse",
      "radialPosition": "center",
      "stops": [
        {
          "id": "1",
          "color": "#ffd866",
          "position": 0
        },
        {
          "id": "2",
          "color": "#ff6188",
          "position": 100
        }
      ]
    },
    "colors": {
      "bgPrimary": "#221f22",
      "bgSecondary": "#19181a",
      "bgElevated": "#2d2a2e",
      "bgHover": "#3a363b",
      "textNormal": "#fcfcfa",
      "textMuted": "#939293",
      "textFaint": "#727072",
      "accent": "#ffd866",
      "accentGradient": "linear-gradient(135deg, #ffd866 0%, #ff6188 100%)",
      "tagColor": "#78dce8",
      "borderSubtle": "#363337",
      "highlights": {
        "yellow": "rgba(255, 216, 102, 0.4)",
        "cyan": "rgba(120, 220, 232, 0.35)",
        "green": "rgba(169, 220, 118, 0.35)",
        "purple": "rgba(171, 157, 242, 0.35)",
        "red": "rgba(255, 97, 136, 0.4)",
        "blue": "rgba(120, 220, 232, 0.35)"
      }
    }
  },
  {
    "id": "paper-minimal",
    "name": "Агата // Paper Minimal",
    "isDark": false,
    "useGradientAccent": false,
    "useGradientHighlight": false,
    "gradientConfig": {
      "type": "linear",
      "angle": 135,
      "radialShape": "ellipse",
      "radialPosition": "center",
      "stops": [
        {
          "id": "1",
          "color": "#475569",
          "position": 0
        },
        {
          "id": "2",
          "color": "#1e293b",
          "position": 100
        }
      ]
    },
    "colors": {
      "bgPrimary": "#fdfbf7",
      "bgSecondary": "#f4efe6",
      "bgElevated": "#ffffff",
      "bgHover": "#e8e1d5",
      "textNormal": "#292524",
      "textMuted": "#78716c",
      "textFaint": "#a8a29e",
      "accent": "#44403c",
      "accentGradient": "linear-gradient(135deg, #44403c 0%, #1c1917 100%)",
      "tagColor": "#b45309",
      "borderSubtle": "#e7e2d7",
      "highlights": {
        "yellow": "rgba(251, 191, 36, 0.4)",
        "cyan": "rgba(56, 189, 248, 0.35)",
        "green": "rgba(74, 222, 128, 0.35)",
        "purple": "rgba(192, 132, 252, 0.35)",
        "red": "rgba(248, 113, 113, 0.35)",
        "blue": "rgba(96, 165, 250, 0.35)"
      }
    }
  },
  {
    "id": "solarized-dark",
    "name": "Орфей // Solarized Dark",
    "isDark": true,
    "useGradientAccent": true,
    "useGradientHighlight": false,
    "gradientConfig": {
      "type": "linear",
      "angle": 135,
      "radialShape": "ellipse",
      "radialPosition": "center",
      "stops": [
        {
          "id": "1",
          "color": "#268bd2",
          "position": 0
        },
        {
          "id": "2",
          "color": "#2aa198",
          "position": 100
        }
      ]
    },
    "colors": {
      "bgPrimary": "#002b36",
      "bgSecondary": "#073642",
      "bgElevated": "#0a4352",
      "bgHover": "#0e5263",
      "textNormal": "#839496",
      "textMuted": "#657b83",
      "textFaint": "#586e75",
      "accent": "#268bd2",
      "accentGradient": "linear-gradient(135deg, #268bd2 0%, #2aa198 100%)",
      "tagColor": "#b58900",
      "borderSubtle": "#073642",
      "highlights": {
        "yellow": "rgba(181, 137, 0, 0.4)",
        "cyan": "rgba(42, 161, 152, 0.35)",
        "green": "rgba(133, 153, 0, 0.35)",
        "purple": "rgba(108, 113, 196, 0.35)",
        "red": "rgba(220, 50, 47, 0.35)",
        "blue": "rgba(38, 139, 210, 0.35)"
      }
    }
  },
  {
    "id": "synthwave-84",
    "name": "Рокси // Synthwave '84",
    "isDark": true,
    "useGradientAccent": true,
    "useGradientHighlight": true,
    "gradientConfig": {
      "type": "linear",
      "angle": 135,
      "radialShape": "ellipse",
      "radialPosition": "center",
      "stops": [
        {
          "id": "1",
          "color": "#ff7edb",
          "position": 0
        },
        {
          "id": "2",
          "color": "#fe4450",
          "position": 50
        },
        {
          "id": "3",
          "color": "#fede5d",
          "position": 100
        }
      ]
    },
    "colors": {
      "bgPrimary": "#262335",
      "bgSecondary": "#1f1d2b",
      "bgElevated": "#342f47",
      "bgHover": "#413a59",
      "textNormal": "#f92aad",
      "textMuted": "#b6b1cc",
      "textFaint": "#614d85",
      "accent": "#ff7edb",
      "accentGradient": "linear-gradient(135deg, #ff7edb 0%, #fe4450 50%, #fede5d 100%)",
      "tagColor": "#fede5d",
      "borderSubtle": "#3d3553",
      "highlights": {
        "yellow": "rgba(254, 222, 93, 0.4)",
        "cyan": "rgba(54, 249, 246, 0.4)",
        "green": "rgba(114, 241, 184, 0.4)",
        "purple": "rgba(254, 68, 80, 0.4)",
        "red": "rgba(254, 68, 80, 0.4)",
        "blue": "rgba(44, 182, 247, 0.4)"
      }
    }
  },
  {
    "id": "tokyo-night",
    "name": "Рэн // Tokyo Night",
    "isDark": true,
    "useGradientAccent": true,
    "useGradientHighlight": false,
    "gradientConfig": {
      "type": "linear",
      "angle": 135,
      "radialShape": "ellipse",
      "radialPosition": "center",
      "stops": [
        {
          "id": "1",
          "color": "#7aa2f7",
          "position": 0
        },
        {
          "id": "2",
          "color": "#bb9af7",
          "position": 100
        }
      ]
    },
    "colors": {
      "bgPrimary": "#1a1b26",
      "bgSecondary": "#1f2335",
      "bgElevated": "#24283b",
      "bgHover": "#292e42",
      "textNormal": "#c0caf5",
      "textMuted": "#787c99",
      "textFaint": "#565f89",
      "accent": "#7aa2f7",
      "accentGradient": "linear-gradient(135deg, #7aa2f7 0%, #bb9af7 100%)",
      "tagColor": "#e0af68",
      "borderSubtle": "#292e42",
      "highlights": {
        "yellow": "rgba(224, 175, 104, 0.35)",
        "cyan": "rgba(125, 207, 255, 0.35)",
        "green": "rgba(158, 206, 106, 0.35)",
        "purple": "rgba(187, 154, 247, 0.35)",
        "red": "rgba(247, 118, 142, 0.35)",
        "blue": "rgba(122, 162, 247, 0.35)"
      }
    }
  },
  {
    "id": "apricot-espresso",
    "name": "Матео // Apricot & Espresso",
    "isDark": false,
    "useGradientAccent": true,
    "useGradientHighlight": true,
    "gradientConfig": {
      "type": "linear",
      "angle": 120,
      "radialShape": "ellipse",
      "radialPosition": "center",
      "stops": [
        {
          "id": "1",
          "color": "#f97316",
          "position": 0
        },
        {
          "id": "2",
          "color": "#92400e",
          "position": 100
        }
      ]
    },
    "colors": {
      "bgPrimary": "#f6eee3",
      "bgSecondary": "#ecdfce",
      "bgElevated": "#fcf7f0",
      "bgHover": "#e0cfba",
      "textNormal": "#291c14",
      "textMuted": "#664f40",
      "textFaint": "#9e8575",
      "accent": "#ea580c",
      "tagColor": "#92400e",
      "borderSubtle": "#d6c3ab",
      "highlights": {
        "yellow": "rgba(234, 179, 8, 0.34)",
        "cyan": "rgba(13, 148, 136, 0.32)",
        "green": "rgba(101, 163, 13, 0.32)",
        "purple": "rgba(147, 51, 234, 0.30)",
        "red": "rgba(225, 29, 72, 0.32)",
        "blue": "rgba(37, 99, 235, 0.30)"
      },
      "accentGradient": "linear-gradient(120deg, #f97316 0%, #92400e 100%)"
    }
  },
  {
    "id": "autumn-maple",
    "name": "Акира // Autumn Maple",
    "isDark": true,
    "useGradientAccent": true,
    "useGradientHighlight": true,
    "gradientConfig": {
      "type": "linear",
      "angle": 135,
      "radialShape": "ellipse",
      "radialPosition": "center",
      "stops": [
        {
          "id": "1",
          "color": "#e63946",
          "position": 0
        },
        {
          "id": "2",
          "color": "#f4a261",
          "position": 100
        }
      ]
    },
    "colors": {
      "bgPrimary": "#17110e",
      "bgSecondary": "#211814",
      "bgElevated": "#2d211b",
      "bgHover": "#3e2e26",
      "textNormal": "#faedcd",
      "textMuted": "#d4a373",
      "textFaint": "#78533d",
      "accent": "#e63946",
      "accentGradient": "linear-gradient(135deg, #e63946 0%, #f4a261 100%)",
      "tagColor": "#e76f51",
      "borderSubtle": "#362720",
      "highlights": {
        "yellow": "rgba(244, 162, 97, 0.4)",
        "cyan": "rgba(42, 157, 143, 0.35)",
        "green": "rgba(42, 157, 143, 0.35)",
        "purple": "rgba(180, 120, 160, 0.35)",
        "red": "rgba(230, 57, 70, 0.45)",
        "blue": "rgba(69, 123, 157, 0.35)"
      }
    }
  },
  {
    "id": "basalt-yuzu",
    "name": "Кэн // Basalt & Yuzu",
    "isDark": true,
    "useGradientAccent": true,
    "useGradientHighlight": true,
    "gradientConfig": {
      "type": "linear",
      "angle": 135,
      "radialShape": "ellipse",
      "radialPosition": "center",
      "stops": [
        {
          "id": "1",
          "color": "#facc15",
          "position": 0
        },
        {
          "id": "2",
          "color": "#14b8a6",
          "position": 100
        }
      ]
    },
    "colors": {
      "bgPrimary": "#101214",
      "bgSecondary": "#181c20",
      "bgElevated": "#22272e",
      "bgHover": "#2e353d",
      "textNormal": "#e8ecf0",
      "textMuted": "#9ba6b2",
      "textFaint": "#5c6773",
      "accent": "#facc15",
      "tagColor": "#14b8a6",
      "borderSubtle": "#2a3038",
      "highlights": {
        "yellow": "rgba(250, 204, 21, 0.38)",
        "cyan": "rgba(45, 212, 191, 0.38)",
        "green": "rgba(163, 230, 53, 0.36)",
        "purple": "rgba(192, 132, 252, 0.38)",
        "red": "rgba(251, 113, 133, 0.40)",
        "blue": "rgba(56, 189, 248, 0.38)"
      },
      "accentGradient": "linear-gradient(135deg, #facc15 0%, #14b8a6 100%)"
    }
  },
  {
    "id": "blood-orange-olive",
    "name": "Лоренцо // Blood Orange & Olive",
    "isDark": false,
    "useGradientAccent": true,
    "useGradientHighlight": true,
    "gradientConfig": {
      "type": "linear",
      "angle": 130,
      "radialShape": "ellipse",
      "radialPosition": "center",
      "stops": [
        {
          "id": "1",
          "color": "#dc2626",
          "position": 0
        },
        {
          "id": "2",
          "color": "#4d7c0f",
          "position": 100
        }
      ]
    },
    "colors": {
      "bgPrimary": "#f5efe2",
      "bgSecondary": "#ebe2ce",
      "bgElevated": "#fbf8f1",
      "bgHover": "#dfd3b8",
      "textNormal": "#261e18",
      "textMuted": "#615246",
      "textFaint": "#99887a",
      "accent": "#dc2626",
      "tagColor": "#4d7c0f",
      "borderSubtle": "#d6c8ab",
      "highlights": {
        "yellow": "rgba(234, 179, 8, 0.34)",
        "cyan": "rgba(13, 148, 136, 0.32)",
        "green": "rgba(101, 163, 13, 0.32)",
        "purple": "rgba(147, 51, 234, 0.30)",
        "red": "rgba(225, 29, 72, 0.32)",
        "blue": "rgba(37, 99, 235, 0.30)"
      },
      "accentGradient": "linear-gradient(130deg, #dc2626 0%, #4d7c0f 100%)"
    }
  },
  {
    "id": "cantaloupe-ultramarine",
    "name": "Клео // Cantaloupe & Ultramarine",
    "isDark": false,
    "useGradientAccent": true,
    "useGradientHighlight": true,
    "gradientConfig": {
      "type": "linear",
      "angle": 135,
      "radialShape": "ellipse",
      "radialPosition": "center",
      "stops": [
        {
          "id": "1",
          "color": "#f97316",
          "position": 0
        },
        {
          "id": "2",
          "color": "#1d4ed8",
          "position": 100
        }
      ]
    },
    "colors": {
      "bgPrimary": "#f6f2ea",
      "bgSecondary": "#ebe4d8",
      "bgElevated": "#fbf9f4",
      "bgHover": "#dfd6c5",
      "textNormal": "#182030",
      "textMuted": "#4b576e",
      "textFaint": "#8591a8",
      "accent": "#ea580c",
      "tagColor": "#1d4ed8",
      "borderSubtle": "#d4cab8",
      "highlights": {
        "yellow": "rgba(234, 179, 8, 0.34)",
        "cyan": "rgba(13, 148, 136, 0.32)",
        "green": "rgba(101, 163, 13, 0.32)",
        "purple": "rgba(147, 51, 234, 0.30)",
        "red": "rgba(225, 29, 72, 0.32)",
        "blue": "rgba(37, 99, 235, 0.30)"
      },
      "accentGradient": "linear-gradient(135deg, #f97316 0%, #1d4ed8 100%)"
    }
  },
  {
    "id": "cardamom-plum",
    "name": "Надя // Cardamom & Plum",
    "isDark": false,
    "useGradientAccent": true,
    "useGradientHighlight": true,
    "gradientConfig": {
      "type": "linear",
      "angle": 135,
      "radialShape": "ellipse",
      "radialPosition": "center",
      "stops": [
        {
          "id": "1",
          "color": "#d97706",
          "position": 0
        },
        {
          "id": "2",
          "color": "#9333ea",
          "position": 100
        }
      ]
    },
    "colors": {
      "bgPrimary": "#f3ede2",
      "bgSecondary": "#e8dfd0",
      "bgElevated": "#faf6ef",
      "bgHover": "#dcd0bc",
      "textNormal": "#261d24",
      "textMuted": "#5e4e59",
      "textFaint": "#968591",
      "accent": "#d97706",
      "tagColor": "#7e22ce",
      "borderSubtle": "#d4c6b2",
      "highlights": {
        "yellow": "rgba(234, 179, 8, 0.34)",
        "cyan": "rgba(13, 148, 136, 0.32)",
        "green": "rgba(101, 163, 13, 0.32)",
        "purple": "rgba(147, 51, 234, 0.30)",
        "red": "rgba(225, 29, 72, 0.32)",
        "blue": "rgba(37, 99, 235, 0.30)"
      },
      "accentGradient": "linear-gradient(135deg, #d97706 0%, #9333ea 100%)"
    }
  },
  {
    "id": "cedar-lichen",
    "name": "Торн // Cedar & Neon Lichen",
    "isDark": true,
    "useGradientAccent": true,
    "useGradientHighlight": true,
    "gradientConfig": {
      "type": "linear",
      "angle": 135,
      "radialShape": "ellipse",
      "radialPosition": "center",
      "stops": [
        {
          "id": "1",
          "color": "#a3e635",
          "position": 0
        },
        {
          "id": "2",
          "color": "#ea580c",
          "position": 100
        }
      ]
    },
    "colors": {
      "bgPrimary": "#12110f",
      "bgSecondary": "#1c1a17",
      "bgElevated": "#26231f",
      "bgHover": "#332f2a",
      "textNormal": "#e8e6e1",
      "textMuted": "#a39f96",
      "textFaint": "#66625a",
      "accent": "#84cc16",
      "tagColor": "#f97316",
      "borderSubtle": "#302d28",
      "highlights": {
        "yellow": "rgba(250, 204, 21, 0.38)",
        "cyan": "rgba(45, 212, 191, 0.38)",
        "green": "rgba(163, 230, 53, 0.36)",
        "purple": "rgba(192, 132, 252, 0.38)",
        "red": "rgba(251, 113, 133, 0.40)",
        "blue": "rgba(56, 189, 248, 0.38)"
      },
      "accentGradient": "linear-gradient(135deg, #a3e635 0%, #ea580c 100%)"
    }
  },
  {
    "id": "chai-juniper",
    "name": "Амир // Chai & Juniper",
    "isDark": false,
    "useGradientAccent": true,
    "useGradientHighlight": true,
    "gradientConfig": {
      "type": "linear",
      "angle": 135,
      "radialShape": "ellipse",
      "radialPosition": "center",
      "stops": [
        {
          "id": "1",
          "color": "#d97706",
          "position": 0
        },
        {
          "id": "2",
          "color": "#0284c7",
          "position": 100
        }
      ]
    },
    "colors": {
      "bgPrimary": "#f3eadf",
      "bgSecondary": "#e8dac9",
      "bgElevated": "#faf5ef",
      "bgHover": "#dccab3",
      "textNormal": "#1f2226",
      "textMuted": "#52575e",
      "textFaint": "#8b9099",
      "accent": "#b45309",
      "tagColor": "#0369a1",
      "borderSubtle": "#d1bfa7",
      "highlights": {
        "yellow": "rgba(234, 179, 8, 0.34)",
        "cyan": "rgba(13, 148, 136, 0.32)",
        "green": "rgba(101, 163, 13, 0.32)",
        "purple": "rgba(147, 51, 234, 0.30)",
        "red": "rgba(225, 29, 72, 0.32)",
        "blue": "rgba(37, 99, 235, 0.30)"
      },
      "accentGradient": "linear-gradient(135deg, #d97706 0%, #0284c7 100%)"
    }
  },
  {
    "id": "coffee-espresso",
    "name": "Бруно // Coffee Espresso",
    "isDark": true,
    "useGradientAccent": true,
    "useGradientHighlight": false,
    "gradientConfig": {
      "type": "linear",
      "angle": 135,
      "radialShape": "ellipse",
      "radialPosition": "center",
      "stops": [
        {
          "id": "1",
          "color": "#d4a373",
          "position": 0
        },
        {
          "id": "2",
          "color": "#bc6c25",
          "position": 100
        }
      ]
    },
    "colors": {
      "bgPrimary": "#1a1412",
      "bgSecondary": "#241c19",
      "bgElevated": "#302622",
      "bgHover": "#40332d",
      "textNormal": "#fefae0",
      "textMuted": "#dda15e",
      "textFaint": "#6c4a38",
      "accent": "#d4a373",
      "accentGradient": "linear-gradient(135deg, #d4a373 0%, #bc6c25 100%)",
      "tagColor": "#bc6c25",
      "borderSubtle": "#3b2c27",
      "highlights": {
        "yellow": "rgba(221, 161, 94, 0.4)",
        "cyan": "rgba(164, 195, 178, 0.35)",
        "green": "rgba(107, 144, 128, 0.35)",
        "purple": "rgba(199, 148, 172, 0.35)",
        "red": "rgba(203, 109, 81, 0.4)",
        "blue": "rgba(142, 168, 187, 0.35)"
      }
    }
  },
  {
    "id": "cyber-sunset",
    "name": "Зои // Cyber Sunset",
    "isDark": true,
    "useGradientAccent": true,
    "useGradientHighlight": true,
    "gradientConfig": {
      "type": "linear",
      "angle": 135,
      "radialShape": "ellipse",
      "radialPosition": "center",
      "stops": [
        {
          "id": "1",
          "color": "#ff5e62",
          "position": 0
        },
        {
          "id": "2",
          "color": "#ff9966",
          "position": 100
        }
      ]
    },
    "colors": {
      "bgPrimary": "#140c1e",
      "bgSecondary": "#1c122a",
      "bgElevated": "#261939",
      "bgHover": "#34234e",
      "textNormal": "#fde8ef",
      "textMuted": "#c49bc4",
      "textFaint": "#6e4f7a",
      "accent": "#ff5e62",
      "accentGradient": "linear-gradient(135deg, #ff5e62 0%, #ff9966 100%)",
      "tagColor": "#ff9966",
      "borderSubtle": "#2c1c42",
      "highlights": {
        "yellow": "rgba(255, 214, 102, 0.4)",
        "cyan": "rgba(102, 217, 239, 0.35)",
        "green": "rgba(166, 226, 46, 0.35)",
        "purple": "rgba(174, 129, 255, 0.4)",
        "red": "rgba(255, 94, 98, 0.45)",
        "blue": "rgba(102, 187, 255, 0.35)"
      }
    }
  },
  {
    "id": "dark-fig-honey",
    "name": "Лилит // Dark Fig & Honey",
    "isDark": true,
    "useGradientAccent": true,
    "useGradientHighlight": true,
    "gradientConfig": {
      "type": "linear",
      "angle": 135,
      "radialShape": "ellipse",
      "radialPosition": "center",
      "stops": [
        {
          "id": "1",
          "color": "#fbbf24",
          "position": 0
        },
        {
          "id": "2",
          "color": "#f43f5e",
          "position": 100
        }
      ]
    },
    "colors": {
      "bgPrimary": "#170e14",
      "bgSecondary": "#24161f",
      "bgElevated": "#301e2a",
      "bgHover": "#402838",
      "textNormal": "#f2e6ed",
      "textMuted": "#b39ba8",
      "textFaint": "#735a68",
      "accent": "#f59e0b",
      "tagColor": "#f43f5e",
      "borderSubtle": "#3b2534",
      "highlights": {
        "yellow": "rgba(250, 204, 21, 0.38)",
        "cyan": "rgba(45, 212, 191, 0.38)",
        "green": "rgba(163, 230, 53, 0.36)",
        "purple": "rgba(192, 132, 252, 0.38)",
        "red": "rgba(251, 113, 133, 0.40)",
        "blue": "rgba(56, 189, 248, 0.38)"
      },
      "accentGradient": "linear-gradient(135deg, #fbbf24 0%, #f43f5e 100%)"
    }
  },
  {
    "id": "deep-space",
    "name": "Орион // Deep Space",
    "isDark": true,
    "useGradientAccent": true,
    "useGradientHighlight": true,
    "gradientConfig": {
      "type": "linear",
      "angle": 135,
      "radialShape": "ellipse",
      "radialPosition": "center",
      "stops": [
        {
          "id": "1",
          "color": "#66fcf1",
          "position": 0
        },
        {
          "id": "2",
          "color": "#45a29e",
          "position": 100
        }
      ]
    },
    "colors": {
      "bgPrimary": "#0b0c10",
      "bgSecondary": "#141821",
      "bgElevated": "#1f2833",
      "bgHover": "#2a3746",
      "textNormal": "#c5c6c7",
      "textMuted": "#9aa0a6",
      "textFaint": "#4f5d73",
      "accent": "#66fcf1",
      "accentGradient": "linear-gradient(135deg, #66fcf1 0%, #45a29e 100%)",
      "tagColor": "#45a29e",
      "borderSubtle": "#1f2833",
      "highlights": {
        "yellow": "rgba(255, 230, 109, 0.4)",
        "cyan": "rgba(102, 252, 241, 0.4)",
        "green": "rgba(87, 242, 135, 0.35)",
        "purple": "rgba(197, 108, 240, 0.4)",
        "red": "rgba(255, 77, 77, 0.4)",
        "blue": "rgba(69, 162, 158, 0.4)"
      }
    }
  },
  {
    "id": "eucalyptus-coral",
    "name": "Кора // Eucalyptus & Coral",
    "isDark": false,
    "useGradientAccent": true,
    "useGradientHighlight": true,
    "gradientConfig": {
      "type": "linear",
      "angle": 130,
      "radialShape": "ellipse",
      "radialPosition": "center",
      "stops": [
        {
          "id": "1",
          "color": "#f43f5e",
          "position": 0
        },
        {
          "id": "2",
          "color": "#0f766e",
          "position": 100
        }
      ]
    },
    "colors": {
      "bgPrimary": "#ecf3ef",
      "bgSecondary": "#dfe9e4",
      "bgElevated": "#f6faf8",
      "bgHover": "#d0ded7",
      "textNormal": "#182923",
      "textMuted": "#496158",
      "textFaint": "#839990",
      "accent": "#f43f5e",
      "tagColor": "#0f766e",
      "borderSubtle": "#c3d4cb",
      "highlights": {
        "yellow": "rgba(234, 179, 8, 0.34)",
        "cyan": "rgba(13, 148, 136, 0.32)",
        "green": "rgba(101, 163, 13, 0.32)",
        "purple": "rgba(147, 51, 234, 0.30)",
        "red": "rgba(225, 29, 72, 0.32)",
        "blue": "rgba(37, 99, 235, 0.30)"
      },
      "accentGradient": "linear-gradient(130deg, #f43f5e 0%, #0f766e 100%)"
    }
  },
  {
    "id": "ginger-matcha",
    "name": "Хана // Ginger & Matcha Latte",
    "isDark": false,
    "useGradientAccent": true,
    "useGradientHighlight": true,
    "gradientConfig": {
      "type": "linear",
      "angle": 120,
      "radialShape": "ellipse",
      "radialPosition": "center",
      "stops": [
        {
          "id": "1",
          "color": "#f59e0b",
          "position": 0
        },
        {
          "id": "2",
          "color": "#16a34a",
          "position": 100
        }
      ]
    },
    "colors": {
      "bgPrimary": "#f2f4e8",
      "bgSecondary": "#e5e9d5",
      "bgElevated": "#f9faf3",
      "bgHover": "#d8dec4",
      "textNormal": "#1f261b",
      "textMuted": "#525e4b",
      "textFaint": "#8b9684",
      "accent": "#d97706",
      "tagColor": "#16a34a",
      "borderSubtle": "#ccd4b8",
      "highlights": {
        "yellow": "rgba(234, 179, 8, 0.34)",
        "cyan": "rgba(13, 148, 136, 0.32)",
        "green": "rgba(101, 163, 13, 0.32)",
        "purple": "rgba(147, 51, 234, 0.30)",
        "red": "rgba(225, 29, 72, 0.32)",
        "blue": "rgba(37, 99, 235, 0.30)"
      },
      "accentGradient": "linear-gradient(120deg, #f59e0b 0%, #16a34a 100%)"
    }
  },
  {
    "id": "graphite-monolith",
    "name": "Грей // Graphite Monolith",
    "isDark": true,
    "useGradientAccent": false,
    "useGradientHighlight": false,
    "gradientConfig": {
      "type": "linear",
      "angle": 135,
      "radialShape": "ellipse",
      "radialPosition": "center",
      "stops": [
        {
          "id": "1",
          "color": "#94a3b8",
          "position": 0
        },
        {
          "id": "2",
          "color": "#cbd5e1",
          "position": 100
        }
      ]
    },
    "colors": {
      "bgPrimary": "#121316",
      "bgSecondary": "#191b1f",
      "bgElevated": "#21242a",
      "bgHover": "#2b2f37",
      "textNormal": "#f1f5f9",
      "textMuted": "#94a3b8",
      "textFaint": "#64748b",
      "accent": "#cbd5e1",
      "accentGradient": "linear-gradient(135deg, #cbd5e1 0%, #94a3b8 100%)",
      "tagColor": "#e2e8f0",
      "borderSubtle": "#282c34",
      "highlights": {
        "yellow": "rgba(250, 204, 21, 0.35)",
        "cyan": "rgba(56, 189, 248, 0.35)",
        "green": "rgba(74, 222, 128, 0.35)",
        "purple": "rgba(192, 132, 252, 0.35)",
        "red": "rgba(248, 113, 113, 0.35)",
        "blue": "rgba(96, 165, 250, 0.35)"
      }
    }
  },
  {
    "id": "honeycomb-blueberry",
    "name": "Финн // Honeycomb & Blueberry",
    "isDark": false,
    "useGradientAccent": true,
    "useGradientHighlight": true,
    "gradientConfig": {
      "type": "linear",
      "angle": 135,
      "radialShape": "ellipse",
      "radialPosition": "center",
      "stops": [
        {
          "id": "1",
          "color": "#f59e0b",
          "position": 0
        },
        {
          "id": "2",
          "color": "#4338ca",
          "position": 100
        }
      ]
    },
    "colors": {
      "bgPrimary": "#faf4e4",
      "bgSecondary": "#f0e6cc",
      "bgElevated": "#fdfaf0",
      "bgHover": "#e6d8b5",
      "textNormal": "#211e2b",
      "textMuted": "#575169",
      "textFaint": "#908aa3",
      "accent": "#d97706",
      "tagColor": "#4338ca",
      "borderSubtle": "#dbcca6",
      "highlights": {
        "yellow": "rgba(234, 179, 8, 0.34)",
        "cyan": "rgba(13, 148, 136, 0.32)",
        "green": "rgba(101, 163, 13, 0.32)",
        "purple": "rgba(147, 51, 234, 0.30)",
        "red": "rgba(225, 29, 72, 0.32)",
        "blue": "rgba(37, 99, 235, 0.30)"
      },
      "accentGradient": "linear-gradient(135deg, #f59e0b 0%, #4338ca 100%)"
    }
  },
  {
    "id": "ink-sakura",
    "name": "Кадзу // Ink & Sakura",
    "isDark": true,
    "useGradientAccent": true,
    "useGradientHighlight": true,
    "gradientConfig": {
      "type": "linear",
      "angle": 135,
      "radialShape": "ellipse",
      "radialPosition": "center",
      "stops": [
        {
          "id": "1",
          "color": "#f472b6",
          "position": 0
        },
        {
          "id": "2",
          "color": "#34d399",
          "position": 100
        }
      ]
    },
    "colors": {
      "bgPrimary": "#0f1016",
      "bgSecondary": "#171924",
      "bgElevated": "#212433",
      "bgHover": "#2c3045",
      "textNormal": "#edeef5",
      "textMuted": "#9da2bd",
      "textFaint": "#5c6280",
      "accent": "#f472b6",
      "tagColor": "#34d399",
      "borderSubtle": "#282c3d",
      "highlights": {
        "yellow": "rgba(250, 204, 21, 0.38)",
        "cyan": "rgba(45, 212, 191, 0.38)",
        "green": "rgba(163, 230, 53, 0.36)",
        "purple": "rgba(192, 132, 252, 0.38)",
        "red": "rgba(251, 113, 133, 0.40)",
        "blue": "rgba(56, 189, 248, 0.38)"
      },
      "accentGradient": "linear-gradient(135deg, #f472b6 0%, #34d399 100%)"
    }
  },
  {
    "id": "kyoto-moss-maple",
    "name": "Сора // Kyoto Moss & Maple",
    "isDark": false,
    "useGradientAccent": true,
    "useGradientHighlight": true,
    "gradientConfig": {
      "type": "linear",
      "angle": 135,
      "radialShape": "ellipse",
      "radialPosition": "center",
      "stops": [
        {
          "id": "1",
          "color": "#ef4444",
          "position": 0
        },
        {
          "id": "2",
          "color": "#4d7c0f",
          "position": 100
        }
      ]
    },
    "colors": {
      "bgPrimary": "#f0efe9",
      "bgSecondary": "#e4e2d8",
      "bgElevated": "#f8f7f3",
      "bgHover": "#d6d3c5",
      "textNormal": "#1e241c",
      "textMuted": "#50594d",
      "textFaint": "#899485",
      "accent": "#dc2626",
      "tagColor": "#4d7c0f",
      "borderSubtle": "#c9c6b7",
      "highlights": {
        "yellow": "rgba(234, 179, 8, 0.34)",
        "cyan": "rgba(13, 148, 136, 0.32)",
        "green": "rgba(101, 163, 13, 0.32)",
        "purple": "rgba(147, 51, 234, 0.30)",
        "red": "rgba(225, 29, 72, 0.32)",
        "blue": "rgba(37, 99, 235, 0.30)"
      },
      "accentGradient": "linear-gradient(135deg, #ef4444 0%, #4d7c0f 100%)"
    }
  },
  {
    "id": "lavender-haze",
    "name": "Виола // Lavender Haze",
    "isDark": true,
    "useGradientAccent": true,
    "useGradientHighlight": true,
    "gradientConfig": {
      "type": "linear",
      "angle": 135,
      "radialShape": "ellipse",
      "radialPosition": "center",
      "stops": [
        {
          "id": "1",
          "color": "#b8a9c9",
          "position": 0
        },
        {
          "id": "2",
          "color": "#967adc",
          "position": 100
        }
      ]
    },
    "colors": {
      "bgPrimary": "#181622",
      "bgSecondary": "#211e30",
      "bgElevated": "#2b273d",
      "bgHover": "#383350",
      "textNormal": "#e8e4f3",
      "textMuted": "#a8a0c2",
      "textFaint": "#655e80",
      "accent": "#967adc",
      "accentGradient": "linear-gradient(135deg, #b8a9c9 0%, #967adc 100%)",
      "tagColor": "#d6a2e8",
      "borderSubtle": "#322d47",
      "highlights": {
        "yellow": "rgba(255, 230, 109, 0.35)",
        "cyan": "rgba(130, 204, 221, 0.35)",
        "green": "rgba(120, 224, 143, 0.35)",
        "purple": "rgba(150, 122, 220, 0.4)",
        "red": "rgba(235, 94, 85, 0.35)",
        "blue": "rgba(110, 142, 251, 0.35)"
      }
    }
  },
  {
    "id": "limoncello-lavender",
    "name": "Кьяра // Limoncello & Lavender",
    "isDark": false,
    "useGradientAccent": true,
    "useGradientHighlight": true,
    "gradientConfig": {
      "type": "linear",
      "angle": 135,
      "radialShape": "ellipse",
      "radialPosition": "center",
      "stops": [
        {
          "id": "1",
          "color": "#eab308",
          "position": 0
        },
        {
          "id": "2",
          "color": "#7c3aed",
          "position": 100
        }
      ]
    },
    "colors": {
      "bgPrimary": "#f7f6eb",
      "bgSecondary": "#ecead8",
      "bgElevated": "#fcfcf5",
      "bgHover": "#e0ddc6",
      "textNormal": "#211d2b",
      "textMuted": "#575069",
      "textFaint": "#9189a3",
      "accent": "#ca8a04",
      "tagColor": "#7c3aed",
      "borderSubtle": "#d4d0b8",
      "highlights": {
        "yellow": "rgba(234, 179, 8, 0.34)",
        "cyan": "rgba(13, 148, 136, 0.32)",
        "green": "rgba(101, 163, 13, 0.32)",
        "purple": "rgba(147, 51, 234, 0.30)",
        "red": "rgba(225, 29, 72, 0.32)",
        "blue": "rgba(37, 99, 235, 0.30)"
      },
      "accentGradient": "linear-gradient(135deg, #eab308 0%, #7c3aed 100%)"
    }
  },
  {
    "id": "lychee-hibiscus",
    "name": "Мэй // Lychee & Hibiscus",
    "isDark": false,
    "useGradientAccent": true,
    "useGradientHighlight": true,
    "gradientConfig": {
      "type": "linear",
      "angle": 125,
      "radialShape": "ellipse",
      "radialPosition": "center",
      "stops": [
        {
          "id": "1",
          "color": "#f43f5e",
          "position": 0
        },
        {
          "id": "2",
          "color": "#65a30d",
          "position": 100
        }
      ]
    },
    "colors": {
      "bgPrimary": "#f8f2f0",
      "bgSecondary": "#efe4e1",
      "bgElevated": "#fdf9f8",
      "bgHover": "#e6d5d0",
      "textNormal": "#291a1c",
      "textMuted": "#634b4e",
      "textFaint": "#9c8386",
      "accent": "#e11d48",
      "tagColor": "#65a30d",
      "borderSubtle": "#decac4",
      "highlights": {
        "yellow": "rgba(234, 179, 8, 0.34)",
        "cyan": "rgba(13, 148, 136, 0.32)",
        "green": "rgba(101, 163, 13, 0.32)",
        "purple": "rgba(147, 51, 234, 0.30)",
        "red": "rgba(225, 29, 72, 0.32)",
        "blue": "rgba(37, 99, 235, 0.30)"
      },
      "accentGradient": "linear-gradient(125deg, #f43f5e 0%, #65a30d 100%)"
    }
  },
  {
    "id": "midnight-amber",
    "name": "Эзра // Midnight Amber",
    "isDark": true,
    "useGradientAccent": true,
    "useGradientHighlight": false,
    "gradientConfig": {
      "type": "linear",
      "angle": 135,
      "radialShape": "ellipse",
      "radialPosition": "center",
      "stops": [
        {
          "id": "1",
          "color": "#f59e0b",
          "position": 0
        },
        {
          "id": "2",
          "color": "#d97706",
          "position": 100
        }
      ]
    },
    "colors": {
      "bgPrimary": "#120f0d",
      "bgSecondary": "#1a1613",
      "bgElevated": "#241f1b",
      "bgHover": "#332b25",
      "textNormal": "#fef3c7",
      "textMuted": "#d97706",
      "textFaint": "#78350f",
      "accent": "#f59e0b",
      "accentGradient": "linear-gradient(135deg, #f59e0b 0%, #d97706 100%)",
      "tagColor": "#fbbf24",
      "borderSubtle": "#2d241e",
      "highlights": {
        "yellow": "rgba(245, 158, 11, 0.4)",
        "cyan": "rgba(56, 189, 248, 0.35)",
        "green": "rgba(74, 222, 128, 0.35)",
        "purple": "rgba(192, 132, 252, 0.35)",
        "red": "rgba(239, 68, 68, 0.4)",
        "blue": "rgba(96, 165, 250, 0.35)"
      }
    }
  },
  {
    "id": "midnight-oasis",
    "name": "Тарик // Midnight Oasis",
    "isDark": true,
    "useGradientAccent": true,
    "useGradientHighlight": true,
    "gradientConfig": {
      "type": "linear",
      "angle": 135,
      "radialShape": "ellipse",
      "radialPosition": "center",
      "stops": [
        {
          "id": "1",
          "color": "#2dd4bf",
          "position": 0
        },
        {
          "id": "2",
          "color": "#f59e0b",
          "position": 100
        }
      ]
    },
    "colors": {
      "bgPrimary": "#0d1317",
      "bgSecondary": "#141d24",
      "bgElevated": "#1d2933",
      "bgHover": "#273845",
      "textNormal": "#e6eef2",
      "textMuted": "#97abb8",
      "textFaint": "#586d7a",
      "accent": "#14b8a6",
      "tagColor": "#f59e0b",
      "borderSubtle": "#243340",
      "highlights": {
        "yellow": "rgba(250, 204, 21, 0.38)",
        "cyan": "rgba(45, 212, 191, 0.38)",
        "green": "rgba(163, 230, 53, 0.36)",
        "purple": "rgba(192, 132, 252, 0.38)",
        "red": "rgba(251, 113, 133, 0.40)",
        "blue": "rgba(56, 189, 248, 0.38)"
      },
      "accentGradient": "linear-gradient(135deg, #2dd4bf 0%, #f59e0b 100%)"
    }
  },
  {
    "id": "mint-chip",
    "name": "Пип // Mint Chip",
    "isDark": false,
    "useGradientAccent": true,
    "useGradientHighlight": false,
    "gradientConfig": {
      "type": "linear",
      "angle": 135,
      "radialShape": "ellipse",
      "radialPosition": "center",
      "stops": [
        {
          "id": "1",
          "color": "#2ec4b6",
          "position": 0
        },
        {
          "id": "2",
          "color": "#20a39e",
          "position": 100
        }
      ]
    },
    "colors": {
      "bgPrimary": "#f4faf8",
      "bgSecondary": "#e4f3ef",
      "bgElevated": "#ffffff",
      "bgHover": "#d2ece6",
      "textNormal": "#1c2826",
      "textMuted": "#3d6961",
      "textFaint": "#699990",
      "accent": "#2ec4b6",
      "accentGradient": "linear-gradient(135deg, #2ec4b6 0%, #20a39e 100%)",
      "tagColor": "#ff9f1c",
      "borderSubtle": "#cee7e1",
      "highlights": {
        "yellow": "rgba(255, 159, 28, 0.35)",
        "cyan": "rgba(46, 196, 182, 0.35)",
        "green": "rgba(32, 163, 158, 0.35)",
        "purple": "rgba(180, 150, 220, 0.35)",
        "red": "rgba(231, 76, 60, 0.35)",
        "blue": "rgba(74, 144, 226, 0.35)"
      }
    }
  },
  {
    "id": "mulberry-pistachio",
    "name": "Зара // Mulberry & Pistachio",
    "isDark": true,
    "useGradientAccent": true,
    "useGradientHighlight": true,
    "gradientConfig": {
      "type": "linear",
      "angle": 135,
      "radialShape": "ellipse",
      "radialPosition": "center",
      "stops": [
        {
          "id": "1",
          "color": "#a3e635",
          "position": 0
        },
        {
          "id": "2",
          "color": "#ec4899",
          "position": 100
        }
      ]
    },
    "colors": {
      "bgPrimary": "#140d17",
      "bgSecondary": "#1e1424",
      "bgElevated": "#291c30",
      "bgHover": "#372640",
      "textNormal": "#ede4f2",
      "textMuted": "#a999b5",
      "textFaint": "#695975",
      "accent": "#a3e635",
      "tagColor": "#ec4899",
      "borderSubtle": "#34243d",
      "highlights": {
        "yellow": "rgba(250, 204, 21, 0.38)",
        "cyan": "rgba(45, 212, 191, 0.38)",
        "green": "rgba(163, 230, 53, 0.36)",
        "purple": "rgba(192, 132, 252, 0.38)",
        "red": "rgba(251, 113, 133, 0.40)",
        "blue": "rgba(56, 189, 248, 0.38)"
      },
      "accentGradient": "linear-gradient(135deg, #a3e635 0%, #ec4899 100%)"
    }
  },
  {
    "id": "nordic-aurora",
    "name": "Фрейя // Nordic Aurora",
    "isDark": true,
    "useGradientAccent": true,
    "useGradientHighlight": true,
    "gradientConfig": {
      "type": "linear",
      "angle": 135,
      "radialShape": "ellipse",
      "radialPosition": "center",
      "stops": [
        {
          "id": "1",
          "color": "#00f5d4",
          "position": 0
        },
        {
          "id": "2",
          "color": "#7b2cbf",
          "position": 100
        }
      ]
    },
    "colors": {
      "bgPrimary": "#0b131f",
      "bgSecondary": "#111b2b",
      "bgElevated": "#18253a",
      "bgHover": "#20324d",
      "textNormal": "#e0fbfc",
      "textMuted": "#98c1d9",
      "textFaint": "#506d85",
      "accent": "#00f5d4",
      "accentGradient": "linear-gradient(135deg, #00f5d4 0%, #7b2cbf 100%)",
      "tagColor": "#f72585",
      "borderSubtle": "#1d2e45",
      "highlights": {
        "yellow": "rgba(255, 209, 102, 0.4)",
        "cyan": "rgba(0, 245, 212, 0.4)",
        "green": "rgba(6, 214, 160, 0.4)",
        "purple": "rgba(123, 44, 191, 0.4)",
        "red": "rgba(247, 37, 133, 0.4)",
        "blue": "rgba(67, 97, 238, 0.4)"
      }
    }
  },
  {
    "id": "oatmilk-raspberry",
    "name": "Оливия // Oatmilk & Raspberry",
    "isDark": false,
    "useGradientAccent": true,
    "useGradientHighlight": true,
    "gradientConfig": {
      "type": "linear",
      "angle": 125,
      "radialShape": "ellipse",
      "radialPosition": "center",
      "stops": [
        {
          "id": "1",
          "color": "#db2777",
          "position": 0
        },
        {
          "id": "2",
          "color": "#15803d",
          "position": 100
        }
      ]
    },
    "colors": {
      "bgPrimary": "#f2ece1",
      "bgSecondary": "#e6ddd0",
      "bgElevated": "#faf7f0",
      "bgHover": "#dad0bf",
      "textNormal": "#241c1e",
      "textMuted": "#5e4e52",
      "textFaint": "#96858a",
      "accent": "#be185d",
      "tagColor": "#15803d",
      "borderSubtle": "#d1c4b2",
      "highlights": {
        "yellow": "rgba(234, 179, 8, 0.34)",
        "cyan": "rgba(13, 148, 136, 0.32)",
        "green": "rgba(101, 163, 13, 0.32)",
        "purple": "rgba(147, 51, 234, 0.30)",
        "red": "rgba(225, 29, 72, 0.32)",
        "blue": "rgba(37, 99, 235, 0.30)"
      },
      "accentGradient": "linear-gradient(125deg, #db2777 0%, #15803d 100%)"
    }
  },
  {
    "id": "papaya-peacock",
    "name": "Ирис // Papaya & Peacock",
    "isDark": false,
    "useGradientAccent": true,
    "useGradientHighlight": true,
    "gradientConfig": {
      "type": "linear",
      "angle": 135,
      "radialShape": "ellipse",
      "radialPosition": "center",
      "stops": [
        {
          "id": "1",
          "color": "#f97316",
          "position": 0
        },
        {
          "id": "2",
          "color": "#0e7490",
          "position": 100
        }
      ]
    },
    "colors": {
      "bgPrimary": "#f7efe8",
      "bgSecondary": "#ede0d5",
      "bgElevated": "#fcf8f5",
      "bgHover": "#e2d0c1",
      "textNormal": "#1b2429",
      "textMuted": "#4f5e66",
      "textFaint": "#8998a1",
      "accent": "#ea580c",
      "tagColor": "#0e7490",
      "borderSubtle": "#d9c4b4",
      "highlights": {
        "yellow": "rgba(234, 179, 8, 0.34)",
        "cyan": "rgba(13, 148, 136, 0.32)",
        "green": "rgba(101, 163, 13, 0.32)",
        "purple": "rgba(147, 51, 234, 0.30)",
        "red": "rgba(225, 29, 72, 0.32)",
        "blue": "rgba(37, 99, 235, 0.30)"
      },
      "accentGradient": "linear-gradient(135deg, #f97316 0%, #0e7490 100%)"
    }
  },
  {
    "id": "persimmon-slate",
    "name": "Оливер // Persimmon & Slate",
    "isDark": false,
    "useGradientAccent": true,
    "useGradientHighlight": true,
    "gradientConfig": {
      "type": "linear",
      "angle": 135,
      "radialShape": "ellipse",
      "radialPosition": "center",
      "stops": [
        {
          "id": "1",
          "color": "#ea580c",
          "position": 0
        },
        {
          "id": "2",
          "color": "#0284c7",
          "position": 100
        }
      ]
    },
    "colors": {
      "bgPrimary": "#eef0f2",
      "bgSecondary": "#e2e6ea",
      "bgElevated": "#f7f8fa",
      "bgHover": "#d4dbe0",
      "textNormal": "#1a232b",
      "textMuted": "#4c5b69",
      "textFaint": "#8796a3",
      "accent": "#ea580c",
      "tagColor": "#0284c7",
      "borderSubtle": "#cad2d9",
      "highlights": {
        "yellow": "rgba(234, 179, 8, 0.34)",
        "cyan": "rgba(13, 148, 136, 0.32)",
        "green": "rgba(101, 163, 13, 0.32)",
        "purple": "rgba(147, 51, 234, 0.30)",
        "red": "rgba(225, 29, 72, 0.32)",
        "blue": "rgba(37, 99, 235, 0.30)"
      },
      "accentGradient": "linear-gradient(135deg, #ea580c 0%, #0284c7 100%)"
    }
  },
  {
    "id": "pistachio-fig",
    "name": "Дафна // Pistachio & Fig",
    "isDark": false,
    "useGradientAccent": true,
    "useGradientHighlight": true,
    "gradientConfig": {
      "type": "linear",
      "angle": 125,
      "radialShape": "ellipse",
      "radialPosition": "center",
      "stops": [
        {
          "id": "1",
          "color": "#65a30d",
          "position": 0
        },
        {
          "id": "2",
          "color": "#9333ea",
          "position": 100
        }
      ]
    },
    "colors": {
      "bgPrimary": "#f1f5ea",
      "bgSecondary": "#e5ecda",
      "bgElevated": "#f8faf4",
      "bgHover": "#d8e3c8",
      "textNormal": "#1f291c",
      "textMuted": "#51614b",
      "textFaint": "#8a9983",
      "accent": "#65a30d",
      "tagColor": "#7e22ce",
      "borderSubtle": "#cddbc0",
      "highlights": {
        "yellow": "rgba(234, 179, 8, 0.34)",
        "cyan": "rgba(13, 148, 136, 0.32)",
        "green": "rgba(101, 163, 13, 0.32)",
        "purple": "rgba(147, 51, 234, 0.30)",
        "red": "rgba(225, 29, 72, 0.32)",
        "blue": "rgba(37, 99, 235, 0.30)"
      },
      "accentGradient": "linear-gradient(125deg, #65a30d 0%, #9333ea 100%)"
    }
  },
  {
    "id": "pomegranate-mint",
    "name": "Лейла // Pomegranate & Mint",
    "isDark": false,
    "useGradientAccent": true,
    "useGradientHighlight": true,
    "gradientConfig": {
      "type": "linear",
      "angle": 135,
      "radialShape": "ellipse",
      "radialPosition": "center",
      "stops": [
        {
          "id": "1",
          "color": "#e11d48",
          "position": 0
        },
        {
          "id": "2",
          "color": "#059669",
          "position": 100
        }
      ]
    },
    "colors": {
      "bgPrimary": "#eff5f2",
      "bgSecondary": "#e2ece7",
      "bgElevated": "#f7fbf9",
      "bgHover": "#d2e0d9",
      "textNormal": "#1c2622",
      "textMuted": "#4c5e57",
      "textFaint": "#859991",
      "accent": "#be123c",
      "tagColor": "#059669",
      "borderSubtle": "#c5d6ce",
      "highlights": {
        "yellow": "rgba(234, 179, 8, 0.34)",
        "cyan": "rgba(13, 148, 136, 0.32)",
        "green": "rgba(101, 163, 13, 0.32)",
        "purple": "rgba(147, 51, 234, 0.30)",
        "red": "rgba(225, 29, 72, 0.32)",
        "blue": "rgba(37, 99, 235, 0.30)"
      },
      "accentGradient": "linear-gradient(135deg, #e11d48 0%, #059669 100%)"
    }
  },
  {
    "id": "roasted-matcha-persimmon",
    "name": "Рю // Hojicha & Persimmon",
    "isDark": true,
    "useGradientAccent": true,
    "useGradientHighlight": true,
    "gradientConfig": {
      "type": "linear",
      "angle": 135,
      "radialShape": "ellipse",
      "radialPosition": "center",
      "stops": [
        {
          "id": "1",
          "color": "#fb923c",
          "position": 0
        },
        {
          "id": "2",
          "color": "#84cc16",
          "position": 100
        }
      ]
    },
    "colors": {
      "bgPrimary": "#14120e",
      "bgSecondary": "#1e1b15",
      "bgElevated": "#29241c",
      "bgHover": "#383126",
      "textNormal": "#ede8df",
      "textMuted": "#aba395",
      "textFaint": "#6b6457",
      "accent": "#fb923c",
      "tagColor": "#84cc16",
      "borderSubtle": "#332d23",
      "highlights": {
        "yellow": "rgba(250, 204, 21, 0.38)",
        "cyan": "rgba(45, 212, 191, 0.38)",
        "green": "rgba(163, 230, 53, 0.36)",
        "purple": "rgba(192, 132, 252, 0.38)",
        "red": "rgba(251, 113, 133, 0.40)",
        "blue": "rgba(56, 189, 248, 0.38)"
      },
      "accentGradient": "linear-gradient(135deg, #fb923c 0%, #84cc16 100%)"
    }
  },
  {
    "id": "rose-gold",
    "name": "Аврора // Rose Gold",
    "isDark": true,
    "useGradientAccent": true,
    "useGradientHighlight": false,
    "gradientConfig": {
      "type": "linear",
      "angle": 135,
      "radialShape": "ellipse",
      "radialPosition": "center",
      "stops": [
        {
          "id": "1",
          "color": "#e8b4b8",
          "position": 0
        },
        {
          "id": "2",
          "color": "#eed6d3",
          "position": 100
        }
      ]
    },
    "colors": {
      "bgPrimary": "#181517",
      "bgSecondary": "#211d20",
      "bgElevated": "#2b262a",
      "bgHover": "#383237",
      "textNormal": "#f4edea",
      "textMuted": "#bfaeab",
      "textFaint": "#6f5e61",
      "accent": "#e8b4b8",
      "accentGradient": "linear-gradient(135deg, #e8b4b8 0%, #eed6d3 100%)",
      "tagColor": "#e0a96d",
      "borderSubtle": "#332a30",
      "highlights": {
        "yellow": "rgba(240, 206, 160, 0.4)",
        "cyan": "rgba(160, 220, 230, 0.35)",
        "green": "rgba(168, 213, 186, 0.35)",
        "purple": "rgba(216, 180, 216, 0.35)",
        "red": "rgba(232, 140, 150, 0.4)",
        "blue": "rgba(170, 195, 230, 0.35)"
      }
    }
  },
  {
    "id": "sage-rust",
    "name": "Роуэн // Sage & Rust",
    "isDark": false,
    "useGradientAccent": true,
    "useGradientHighlight": true,
    "gradientConfig": {
      "type": "linear",
      "angle": 135,
      "radialShape": "ellipse",
      "radialPosition": "center",
      "stops": [
        {
          "id": "1",
          "color": "#ea580c",
          "position": 0
        },
        {
          "id": "2",
          "color": "#4d7c0f",
          "position": 100
        }
      ]
    },
    "colors": {
      "bgPrimary": "#edf1ea",
      "bgSecondary": "#e0e6db",
      "bgElevated": "#f6f8f4",
      "bgHover": "#d2dbcb",
      "textNormal": "#22261e",
      "textMuted": "#545c4d",
      "textFaint": "#8d9685",
      "accent": "#c2410c",
      "tagColor": "#4d7c0f",
      "borderSubtle": "#c7d1bf",
      "highlights": {
        "yellow": "rgba(234, 179, 8, 0.34)",
        "cyan": "rgba(13, 148, 136, 0.32)",
        "green": "rgba(101, 163, 13, 0.32)",
        "purple": "rgba(147, 51, 234, 0.30)",
        "red": "rgba(225, 29, 72, 0.32)",
        "blue": "rgba(37, 99, 235, 0.30)"
      },
      "accentGradient": "linear-gradient(135deg, #ea580c 0%, #4d7c0f 100%)"
    }
  },
  {
    "id": "sakura-blossom",
    "name": "Мио // Sakura Blossom",
    "isDark": false,
    "useGradientAccent": true,
    "useGradientHighlight": false,
    "gradientConfig": {
      "type": "linear",
      "angle": 135,
      "radialShape": "ellipse",
      "radialPosition": "center",
      "stops": [
        {
          "id": "1",
          "color": "#ff758c",
          "position": 0
        },
        {
          "id": "2",
          "color": "#ff7eb3",
          "position": 100
        }
      ]
    },
    "colors": {
      "bgPrimary": "#fff8f9",
      "bgSecondary": "#faebef",
      "bgElevated": "#ffffff",
      "bgHover": "#f5dde3",
      "textNormal": "#4a2835",
      "textMuted": "#a35d76",
      "textFaint": "#c98ca0",
      "accent": "#ff758c",
      "accentGradient": "linear-gradient(135deg, #ff758c 0%, #ff7eb3 100%)",
      "tagColor": "#d64571",
      "borderSubtle": "#ebd0d9",
      "highlights": {
        "yellow": "rgba(255, 210, 130, 0.4)",
        "cyan": "rgba(140, 215, 235, 0.35)",
        "green": "rgba(160, 220, 180, 0.35)",
        "purple": "rgba(220, 160, 230, 0.35)",
        "red": "rgba(255, 117, 140, 0.4)",
        "blue": "rgba(150, 185, 240, 0.35)"
      }
    }
  },
  {
    "id": "seafoam-tangerine",
    "name": "Кай // Seafoam & Tangerine",
    "isDark": false,
    "useGradientAccent": true,
    "useGradientHighlight": true,
    "gradientConfig": {
      "type": "linear",
      "angle": 135,
      "radialShape": "ellipse",
      "radialPosition": "center",
      "stops": [
        {
          "id": "1",
          "color": "#f97316",
          "position": 0
        },
        {
          "id": "2",
          "color": "#0f766e",
          "position": 100
        }
      ]
    },
    "colors": {
      "bgPrimary": "#ebf4f2",
      "bgSecondary": "#dcebe8",
      "bgElevated": "#f5faf9",
      "bgHover": "#cde0dc",
      "textNormal": "#162626",
      "textMuted": "#465e5e",
      "textFaint": "#7f9999",
      "accent": "#ea580c",
      "tagColor": "#0f766e",
      "borderSubtle": "#bfd4d0",
      "highlights": {
        "yellow": "rgba(234, 179, 8, 0.34)",
        "cyan": "rgba(13, 148, 136, 0.32)",
        "green": "rgba(101, 163, 13, 0.32)",
        "purple": "rgba(147, 51, 234, 0.30)",
        "red": "rgba(225, 29, 72, 0.32)",
        "blue": "rgba(37, 99, 235, 0.30)"
      },
      "accentGradient": "linear-gradient(135deg, #f97316 0%, #0f766e 100%)"
    }
  },
  {
    "id": "solar-flare",
    "name": "Гелиос // Solar Flare",
    "isDark": true,
    "useGradientAccent": true,
    "useGradientHighlight": true,
    "gradientConfig": {
      "type": "linear",
      "angle": 135,
      "radialShape": "ellipse",
      "radialPosition": "center",
      "stops": [
        {
          "id": "1",
          "color": "#ff4b1f",
          "position": 0
        },
        {
          "id": "2",
          "color": "#ff9068",
          "position": 100
        }
      ]
    },
    "colors": {
      "bgPrimary": "#140f0c",
      "bgSecondary": "#1d1612",
      "bgElevated": "#2a1f1a",
      "bgHover": "#3b2b24",
      "textNormal": "#fff1eb",
      "textMuted": "#f8a585",
      "textFaint": "#784330",
      "accent": "#ff4b1f",
      "accentGradient": "linear-gradient(135deg, #ff4b1f 0%, #ff9068 100%)",
      "tagColor": "#ff9068",
      "borderSubtle": "#35241c",
      "highlights": {
        "yellow": "rgba(255, 196, 61, 0.4)",
        "cyan": "rgba(84, 216, 255, 0.35)",
        "green": "rgba(78, 222, 128, 0.35)",
        "purple": "rgba(192, 132, 252, 0.35)",
        "red": "rgba(255, 75, 31, 0.45)",
        "blue": "rgba(96, 165, 250, 0.35)"
      }
    }
  },
  {
    "id": "tamarind-jade",
    "name": "Рави // Tamarind & Jade",
    "isDark": false,
    "useGradientAccent": true,
    "useGradientHighlight": true,
    "gradientConfig": {
      "type": "linear",
      "angle": 135,
      "radialShape": "ellipse",
      "radialPosition": "center",
      "stops": [
        {
          "id": "1",
          "color": "#d97706",
          "position": 0
        },
        {
          "id": "2",
          "color": "#047857",
          "position": 100
        }
      ]
    },
    "colors": {
      "bgPrimary": "#f0e7d8",
      "bgSecondary": "#e5d8c3",
      "bgElevated": "#f8f3eb",
      "bgHover": "#d9c8ae",
      "textNormal": "#241d17",
      "textMuted": "#5c4f44",
      "textFaint": "#96877a",
      "accent": "#b45309",
      "tagColor": "#047857",
      "borderSubtle": "#cfbea3",
      "highlights": {
        "yellow": "rgba(234, 179, 8, 0.34)",
        "cyan": "rgba(13, 148, 136, 0.32)",
        "green": "rgba(101, 163, 13, 0.32)",
        "purple": "rgba(147, 51, 234, 0.30)",
        "red": "rgba(225, 29, 72, 0.32)",
        "blue": "rgba(37, 99, 235, 0.30)"
      },
      "accentGradient": "linear-gradient(135deg, #d97706 0%, #047857 100%)"
    }
  },
  {
    "id": "terracotta-night",
    "name": "Данте // Terracotta Night",
    "isDark": true,
    "useGradientAccent": true,
    "useGradientHighlight": true,
    "gradientConfig": {
      "type": "linear",
      "angle": 135,
      "radialShape": "ellipse",
      "radialPosition": "center",
      "stops": [
        {
          "id": "1",
          "color": "#f97316",
          "position": 0
        },
        {
          "id": "2",
          "color": "#2dd4bf",
          "position": 100
        }
      ]
    },
    "colors": {
      "bgPrimary": "#16100e",
      "bgSecondary": "#211815",
      "bgElevated": "#2e211d",
      "bgHover": "#3d2d28",
      "textNormal": "#f0e6e1",
      "textMuted": "#b09e96",
      "textFaint": "#705e56",
      "accent": "#f97316",
      "tagColor": "#2dd4bf",
      "borderSubtle": "#382823",
      "highlights": {
        "yellow": "rgba(250, 204, 21, 0.38)",
        "cyan": "rgba(45, 212, 191, 0.38)",
        "green": "rgba(163, 230, 53, 0.36)",
        "purple": "rgba(192, 132, 252, 0.38)",
        "red": "rgba(251, 113, 133, 0.40)",
        "blue": "rgba(56, 189, 248, 0.38)"
      },
      "accentGradient": "linear-gradient(135deg, #f97316 0%, #2dd4bf 100%)"
    }
  },
  {
    "id": "turmeric-lagoon",
    "name": "Нико // Turmeric & Lagoon",
    "isDark": false,
    "useGradientAccent": true,
    "useGradientHighlight": true,
    "gradientConfig": {
      "type": "linear",
      "angle": 135,
      "radialShape": "ellipse",
      "radialPosition": "center",
      "stops": [
        {
          "id": "1",
          "color": "#eab308",
          "position": 0
        },
        {
          "id": "2",
          "color": "#0d9488",
          "position": 100
        }
      ]
    },
    "colors": {
      "bgPrimary": "#f7f0dc",
      "bgSecondary": "#ede2c5",
      "bgElevated": "#fcf8ec",
      "bgHover": "#e3d4ae",
      "textNormal": "#241f14",
      "textMuted": "#5c533c",
      "textFaint": "#968b70",
      "accent": "#ca8a04",
      "tagColor": "#0d9488",
      "borderSubtle": "#d9caa4",
      "highlights": {
        "yellow": "rgba(234, 179, 8, 0.34)",
        "cyan": "rgba(13, 148, 136, 0.32)",
        "green": "rgba(101, 163, 13, 0.32)",
        "purple": "rgba(147, 51, 234, 0.30)",
        "red": "rgba(225, 29, 72, 0.32)",
        "blue": "rgba(37, 99, 235, 0.30)"
      },
      "accentGradient": "linear-gradient(135deg, #eab308 0%, #0d9488 100%)"
    }
  },
  {
    "id": "vaporwave-dream",
    "name": "Нова // Vaporwave Dream",
    "isDark": true,
    "useGradientAccent": true,
    "useGradientHighlight": true,
    "gradientConfig": {
      "type": "linear",
      "angle": 135,
      "radialShape": "ellipse",
      "radialPosition": "center",
      "stops": [
        {
          "id": "1",
          "color": "#ff71ce",
          "position": 0
        },
        {
          "id": "2",
          "color": "#01cdfe",
          "position": 100
        }
      ]
    },
    "colors": {
      "bgPrimary": "#1a102f",
      "bgSecondary": "#241740",
      "bgElevated": "#312056",
      "bgHover": "#402c6d",
      "textNormal": "#fff0f9",
      "textMuted": "#c5a3d9",
      "textFaint": "#785694",
      "accent": "#ff71ce",
      "accentGradient": "linear-gradient(135deg, #ff71ce 0%, #01cdfe 100%)",
      "tagColor": "#05ffa1",
      "borderSubtle": "#3b2866",
      "highlights": {
        "yellow": "rgba(255, 251, 150, 0.4)",
        "cyan": "rgba(1, 205, 254, 0.4)",
        "green": "rgba(5, 255, 161, 0.4)",
        "purple": "rgba(185, 103, 255, 0.4)",
        "red": "rgba(255, 113, 206, 0.4)",
        "blue": "rgba(1, 205, 254, 0.4)"
      }
    }
  },
  {
    "id": "vintage-sepia",
    "name": "Артур // Vintage Sepia",
    "isDark": false,
    "useGradientAccent": true,
    "useGradientHighlight": false,
    "gradientConfig": {
      "type": "linear",
      "angle": 135,
      "radialShape": "ellipse",
      "radialPosition": "center",
      "stops": [
        {
          "id": "1",
          "color": "#8d6e63",
          "position": 0
        },
        {
          "id": "2",
          "color": "#6d4c41",
          "position": 100
        }
      ]
    },
    "colors": {
      "bgPrimary": "#f7f3ec",
      "bgSecondary": "#eee7db",
      "bgElevated": "#fffdf9",
      "bgHover": "#e0d6c4",
      "textNormal": "#3e2723",
      "textMuted": "#6d4c41",
      "textFaint": "#9e8179",
      "accent": "#8d6e63",
      "accentGradient": "linear-gradient(135deg, #8d6e63 0%, #6d4c41 100%)",
      "tagColor": "#d87d4a",
      "borderSubtle": "#ded4c3",
      "highlights": {
        "yellow": "rgba(230, 180, 90, 0.4)",
        "cyan": "rgba(140, 190, 185, 0.35)",
        "green": "rgba(150, 180, 140, 0.35)",
        "purple": "rgba(175, 145, 170, 0.35)",
        "red": "rgba(210, 105, 90, 0.35)",
        "blue": "rgba(130, 160, 190, 0.35)"
      }
    }
  },
  {
    "id": "wasabi-sakura",
    "name": "Эми // Wasabi & Sakura",
    "isDark": false,
    "useGradientAccent": true,
    "useGradientHighlight": true,
    "gradientConfig": {
      "type": "linear",
      "angle": 135,
      "radialShape": "ellipse",
      "radialPosition": "center",
      "stops": [
        {
          "id": "1",
          "color": "#65a30d",
          "position": 0
        },
        {
          "id": "2",
          "color": "#e11d48",
          "position": 100
        }
      ]
    },
    "colors": {
      "bgPrimary": "#f8f1f3",
      "bgSecondary": "#efe3e7",
      "bgElevated": "#fdf9fa",
      "bgHover": "#e6d4da",
      "textNormal": "#291a21",
      "textMuted": "#634955",
      "textFaint": "#9c828e",
      "accent": "#65a30d",
      "tagColor": "#e11d48",
      "borderSubtle": "#dec9d0",
      "highlights": {
        "yellow": "rgba(234, 179, 8, 0.34)",
        "cyan": "rgba(13, 148, 136, 0.32)",
        "green": "rgba(101, 163, 13, 0.32)",
        "purple": "rgba(147, 51, 234, 0.30)",
        "red": "rgba(225, 29, 72, 0.32)",
        "blue": "rgba(37, 99, 235, 0.30)"
      },
      "accentGradient": "linear-gradient(135deg, #65a30d 0%, #e11d48 100%)"
    }
  },
  {
    "id": "yuzu-charcoal",
    "name": "Тао // Yuzu & Charcoal",
    "isDark": false,
    "useGradientAccent": true,
    "useGradientHighlight": true,
    "gradientConfig": {
      "type": "linear",
      "angle": 135,
      "radialShape": "ellipse",
      "radialPosition": "center",
      "stops": [
        {
          "id": "1",
          "color": "#eab308",
          "position": 0
        },
        {
          "id": "2",
          "color": "#0f766e",
          "position": 100
        }
      ]
    },
    "colors": {
      "bgPrimary": "#f7f5ee",
      "bgSecondary": "#ede9dc",
      "bgElevated": "#fcfbf7",
      "bgHover": "#e2dcc9",
      "textNormal": "#1d2220",
      "textMuted": "#555c58",
      "textFaint": "#8f9692",
      "accent": "#ca8a04",
      "tagColor": "#0f766e",
      "borderSubtle": "#d8d1be",
      "highlights": {
        "yellow": "rgba(234, 179, 8, 0.34)",
        "cyan": "rgba(13, 148, 136, 0.32)",
        "green": "rgba(101, 163, 13, 0.32)",
        "purple": "rgba(147, 51, 234, 0.30)",
        "red": "rgba(225, 29, 72, 0.32)",
        "blue": "rgba(37, 99, 235, 0.30)"
      },
      "accentGradient": "linear-gradient(135deg, #eab308 0%, #0f766e 100%)"
    }
  }
];
