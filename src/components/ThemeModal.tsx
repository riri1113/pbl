import React from 'react';
import { X, Palette, RotateCcw, Check, Sun, Moon, Sparkles, Droplets } from 'lucide-react';
import {
  ThemeSettings,
  ThemeColorId,
  BackgroundToneId,
  FillStyleId,
} from '../types';
import { useLanguage } from '../context/LanguageContext';
import { sounds } from '../utils/audio';

export const DEFAULT_THEME_SETTINGS: ThemeSettings = {
  colorId: 'sakura',
  bgTone: 'pastel',
  fillStyle: 'gradient',
};

export type ThemeColorLabelKey =
  | 'themeColorSakura'
  | 'themeColorRed'
  | 'themeColorCitrus'
  | 'themeColorYellow'
  | 'themeColorForest'
  | 'themeColorMint'
  | 'themeColorSkyblue'
  | 'themeColorOcean'
  | 'themeColorNavy'
  | 'themeColorLavender'
  | 'themeColorRetro'
  | 'themeColorGray';

export interface ThemePaletteMeta {
  id: ThemeColorId;
  labelKey: ThemeColorLabelKey;
  swatchClass: string;
}

export const THEME_PALETTES: ThemePaletteMeta[] = [
  {
    id: 'sakura',
    labelKey: 'themeColorSakura',
    swatchClass: 'bg-[linear-gradient(135deg,#fb7185,#f472b6,#fcd34d)]',
  },
  {
    id: 'red',
    labelKey: 'themeColorRed',
    swatchClass: 'bg-[linear-gradient(135deg,#dc2626,#f87171,#fb923c)]',
  },
  {
    id: 'citrus',
    labelKey: 'themeColorCitrus',
    swatchClass: 'bg-[linear-gradient(135deg,#ea580c,#fb923c,#facc15)]',
  },
  {
    id: 'yellow',
    labelKey: 'themeColorYellow',
    swatchClass: 'bg-[linear-gradient(135deg,#ca8a04,#eab308,#fde047)]',
  },
  {
    id: 'forest',
    labelKey: 'themeColorForest',
    swatchClass: 'bg-[linear-gradient(135deg,#059669,#34d399,#84cc16)]',
  },
  {
    id: 'mint',
    labelKey: 'themeColorMint',
    swatchClass: 'bg-[linear-gradient(135deg,#0d9488,#2dd4bf,#22d3ee)]',
  },
  {
    id: 'skyblue',
    labelKey: 'themeColorSkyblue',
    swatchClass: 'bg-[linear-gradient(135deg,#0ea5e9,#38bdf8,#67e8f9)]',
  },
  {
    id: 'ocean',
    labelKey: 'themeColorOcean',
    swatchClass: 'bg-[linear-gradient(135deg,#2563eb,#3b82f6,#38bdf8)]',
  },
  {
    id: 'navy',
    labelKey: 'themeColorNavy',
    swatchClass: 'bg-[linear-gradient(135deg,#1e293b,#3730a3,#6366f1)]',
  },
  {
    id: 'lavender',
    labelKey: 'themeColorLavender',
    swatchClass: 'bg-[linear-gradient(135deg,#7c3aed,#c084fc,#f472b6)]',
  },
  {
    id: 'retro',
    labelKey: 'themeColorRetro',
    swatchClass: 'bg-[linear-gradient(135deg,#7c3f23,#b46b47,#d97706)]',
  },
  {
    id: 'gray',
    labelKey: 'themeColorGray',
    swatchClass: 'bg-[linear-gradient(135deg,#334155,#64748b,#94a3b8)]',
  },
];

interface ThemeModalProps {
  settings: ThemeSettings;
  onUpdate: (next: ThemeSettings) => void;
  onReset: () => void;
  onClose: () => void;
}

export const ThemeModal: React.FC<ThemeModalProps> = ({
  settings,
  onUpdate,
  onReset,
  onClose,
}) => {
  const { t } = useLanguage();

  const bgToneOptions: Array<{
    id: BackgroundToneId;
    label: string;
    previewClass: string;
    icon: React.ReactNode;
  }> = [
    {
      id: 'pastel',
      label: t('themeBgPastel'),
      previewClass: 'bg-[#FFF3EE] border-pink-200',
      icon: <Droplets className="w-3.5 h-3.5 text-rose-500" />,
    },
    {
      id: 'pure',
      label: t('themeBgPure'),
      previewClass: 'bg-[#FFFFFF] border-slate-200',
      icon: <Sun className="w-3.5 h-3.5 text-sky-500" />,
    },
    {
      id: 'cream',
      label: t('themeBgCream'),
      previewClass: 'bg-[#FBF5E9] border-amber-200',
      icon: <Sparkles className="w-3.5 h-3.5 text-amber-500" />,
    },
    {
      id: 'night',
      label: t('themeBgNight'),
      previewClass: 'bg-[#0f172a] border-slate-600 text-white',
      icon: <Moon className="w-3.5 h-3.5 text-indigo-300" />,
    },
  ];

  const fillStyleOptions: Array<{
    id: FillStyleId;
    label: string;
    previewClass: string;
  }> = [
    {
      id: 'gradient',
      label: t('themeFillGradient'),
      previewClass: 'bg-gradient-to-r from-rose-400 via-pink-400 to-amber-300',
    },
    {
      id: 'solid',
      label: t('themeFillSolid'),
      previewClass: 'bg-rose-500',
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        id="theme-selector-modal"
        className="bg-white w-full sm:max-w-lg rounded-t-[32px] sm:rounded-[32px] overflow-hidden shadow-2xl border-t-2 sm:border-2 border-pink-100 flex flex-col max-h-[88vh] animate-in slide-in-from-bottom-4 sm:zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-rose-400 via-pink-400 to-amber-300 px-5 py-4 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-10 h-10 rounded-2xl bg-white/25 backdrop-blur-md flex items-center justify-center border border-white/30 shrink-0">
              <Palette className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <h3 className="font-black text-lg leading-tight truncate text-balance">
                {t('themeModalTitle')}
              </h3>
              <p className="text-xs text-white/85 font-medium truncate">
                {t('themeModalSubtitle')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('close')}
            className="w-10 h-10 rounded-full bg-white/20 hover:bg-white/30 text-white flex items-center justify-center shrink-0 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-5 bg-[#FFFDFC]">
          {/* 1. Theme Colors (12 ordinary colors) */}
          <div className="space-y-2.5">
            <div className="text-sm font-bold text-slate-700 flex items-center gap-1.5">
              <Palette className="w-4 h-4 text-rose-500" />
              <span>{t('themeColorSectionTitle')}</span>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
              {THEME_PALETTES.map((palette) => {
                const active = settings.colorId === palette.id;
                return (
                  <button
                    key={palette.id}
                    id={`theme-color-${palette.id}`}
                    type="button"
                    onClick={() => {
                      sounds.playClick();
                      onUpdate({ ...settings, colorId: palette.id });
                    }}
                    className={`p-2 rounded-2xl border-2 text-left transition-all flex flex-col gap-1.5 active:scale-95 ${
                      active
                        ? 'bg-rose-50/80 border-rose-400 ring-2 ring-pink-200/70 shadow-xs'
                        : 'bg-white border-pink-100 hover:border-pink-200'
                    }`}
                  >
                    <div className={`w-full h-8 rounded-xl ${palette.swatchClass} shadow-inner relative flex items-center justify-end p-1.5`}>
                      {active && (
                        <span className="w-5 h-5 rounded-full bg-white text-slate-800 flex items-center justify-center shadow-xs">
                          <Check className="w-3 h-3 stroke-[3]" />
                        </span>
                      )}
                    </div>
                    <span className={`text-xs truncate text-center w-full ${active ? 'font-bold text-rose-600' : 'font-semibold text-slate-700'}`}>
                      {t(palette.labelKey)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Background Tone */}
          <div className="space-y-2.5">
            <div className="text-sm font-bold text-slate-700">
              {t('themeBgToneTitle')}
            </div>
            <div className="grid grid-cols-2 gap-2">
              {bgToneOptions.map((tone) => {
                const active = settings.bgTone === tone.id;
                return (
                  <button
                    key={tone.id}
                    id={`theme-bg-${tone.id}`}
                    type="button"
                    onClick={() => {
                      sounds.playClick();
                      onUpdate({ ...settings, bgTone: tone.id });
                    }}
                    className={`min-h-[46px] px-3 py-2 rounded-2xl border-2 flex items-center justify-between gap-2 transition-all active:scale-95 ${
                      active
                        ? 'bg-rose-50/80 border-rose-400 text-rose-600 shadow-xs'
                        : 'bg-white border-pink-100 text-slate-700 hover:border-pink-200'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span className={`w-6 h-6 rounded-full border shrink-0 flex items-center justify-center ${tone.previewClass}`}>
                        {tone.icon}
                      </span>
                      <span className="text-xs sm:text-[13px] font-bold truncate">{tone.label}</span>
                    </span>
                    {active && <Check className="w-3.5 h-3.5 text-rose-500 stroke-[3] shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Button / Header Fill Style */}
          <div className="space-y-2.5">
            <div className="text-sm font-bold text-slate-700">
              {t('themeFillStyleTitle')}
            </div>
            <div className="grid grid-cols-2 gap-2">
              {fillStyleOptions.map((fill) => {
                const active = settings.fillStyle === fill.id;
                return (
                  <button
                    key={fill.id}
                    id={`theme-fill-${fill.id}`}
                    type="button"
                    onClick={() => {
                      sounds.playClick();
                      onUpdate({ ...settings, fillStyle: fill.id });
                    }}
                    className={`min-h-[46px] px-3 py-2 rounded-2xl border-2 flex items-center gap-2.5 transition-all active:scale-95 ${
                      active
                        ? 'bg-rose-50/80 border-rose-400 text-rose-600 shadow-xs'
                        : 'bg-white border-pink-100 text-slate-700 hover:border-pink-200'
                    }`}
                  >
                    <span className={`w-7 h-5 rounded-lg shrink-0 ${fill.previewClass}`} />
                    <span className="text-xs sm:text-[13px] font-bold truncate">{fill.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-pink-100 bg-white flex items-center justify-between gap-2 shrink-0">
          <button
            id="theme-reset-btn"
            type="button"
            onClick={() => {
              sounds.playClick();
              onReset();
            }}
            className="min-h-[44px] px-3.5 py-2 rounded-2xl text-xs sm:text-[13px] font-semibold text-slate-500 hover:text-rose-500 hover:bg-pink-50 flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{t('themeResetDefault')}</span>
          </button>

          <button
            id="theme-apply-close-btn"
            type="button"
            onClick={() => {
              sounds.playClick();
              onClose();
            }}
            className="min-h-[44px] px-5 py-2.5 rounded-2xl bg-gradient-to-r from-rose-400 via-pink-400 to-amber-300 hover:from-rose-500 hover:to-pink-500 text-white text-sm font-bold shadow-md shadow-pink-200 active:scale-95 transition-all whitespace-nowrap"
          >
            {t('themeApplyClose')}
          </button>
        </div>
      </div>
    </div>
  );
};
