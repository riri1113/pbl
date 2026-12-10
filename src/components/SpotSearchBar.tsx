import React from 'react';
import { Search, X } from 'lucide-react';
import { Spot, SupportedLang } from '../types';
import { useLanguage } from '../context/LanguageContext';
import { sounds } from '../utils/audio';

const QUICK_SEARCH_TAGS: Record<SupportedLang, string[]> = {
  ja: ['飫肥', '串間', '神社', 'カフェ', '海', 'マンゴー'],
  en: ['Obi', 'Kushima', 'Shrine', 'Cafe', 'Beach', 'Mango'],
  zh: ['飫肥', '串間', '神社', '咖啡', '海', '芒果'],
  ko: ['오비', '쿠시마', '신사', '카페', '바다', '망고'],
};

export function matchesSpotSearch(spot: Spot, rawQuery: string): boolean {
  const normalized = rawQuery.trim().toLowerCase();
  if (!normalized) return true;

  const tokens = normalized.split(/[\s\u3000]+/).filter(Boolean);
  if (tokens.length === 0) return true;

  const searchableText = [
    spot.name,
    spot.subtitle,
    spot.category,
    spot.description,
    spot.jrTip,
    spot.recommendPoint || '',
    spot.photoTip,
    spot.stampName,
    spot.stampShort,
    spot.mapQuery || '',
    ...spot.hashtags,
  ]
    .join(' ')
    .toLowerCase();

  return tokens.every((token) => searchableText.includes(token));
}

interface SpotSearchBarProps {
  id?: string;
  value: string;
  onChange: (nextValue: string) => void;
  resultCount: number;
}

export const SpotSearchBar: React.FC<SpotSearchBarProps> = ({
  id = 'spot-search-input',
  value,
  onChange,
  resultCount,
}) => {
  const { lang, t } = useLanguage();
  const hasQuery = value.trim().length > 0;
  const quickTags = QUICK_SEARCH_TAGS[lang] || QUICK_SEARCH_TAGS.ja;

  const handleQuickTagClick = (tag: string) => {
    sounds.playClick();
    if (value.trim().toLowerCase() === tag.toLowerCase()) {
      onChange('');
    } else {
      onChange(tag);
    }
  };

  return (
    <div className="bg-white rounded-[22px] p-3 sm:p-3.5 border-2 border-pink-200 shadow-sm space-y-2.5">
      {/* Clear Search Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-7 h-7 rounded-xl bg-gradient-to-br from-rose-400 to-pink-400 text-white flex items-center justify-center shrink-0 shadow-2xs">
            <Search className="w-3.5 h-3.5 stroke-[2.5]" aria-hidden="true" />
          </span>
          <span className="text-sm sm:text-[15px] font-bold text-slate-800 truncate">
            {t('searchBoxTitle')}
          </span>
        </div>

        {hasQuery ? (
          <span className="px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-600 border border-rose-200 text-xs font-bold tabular-nums whitespace-nowrap shrink-0">
            {t('searchResultCount', { count: resultCount })}
          </span>
        ) : (
          <span className="hidden sm:inline-block text-xs font-medium text-slate-500 whitespace-nowrap shrink-0">
            {t('searchBoxHint')}
          </span>
        )}
      </div>

      {/* Prominent Recessed Search Input */}
      <div className="relative flex items-center gap-2 px-3 py-2.5 rounded-xl bg-pink-50/60 focus-within:bg-white border-2 border-pink-200 focus-within:border-rose-400 focus-within:ring-2 focus-within:ring-rose-200/70 transition-all">
        <Search className="w-4 h-4 text-rose-500 shrink-0" aria-hidden="true" />
        <input
          id={id}
          type="search"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={t('searchPlaceholder')}
          aria-label={t('searchBoxTitle')}
          className="w-full min-w-0 bg-transparent text-sm sm:text-[15px] font-semibold text-slate-800 placeholder:text-slate-500 placeholder:font-normal focus:outline-none appearance-none [&::-webkit-search-cancel-button]:hidden"
        />
        {hasQuery && (
          <button
            type="button"
            onClick={() => {
              sounds.playClick();
              onChange('');
            }}
            title={t('searchClear')}
            aria-label={t('searchClear')}
            className="px-2.5 py-1 rounded-lg bg-white hover:bg-rose-50 text-slate-700 hover:text-rose-600 border border-pink-200 text-xs font-bold flex items-center gap-1 shrink-0 transition-colors active:scale-95 shadow-2xs whitespace-nowrap"
          >
            <X className="w-3.5 h-3.5" />
            <span>{t('searchClear')}</span>
          </button>
        )}
      </div>

      {/* Quick Keyword Chips */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-0.5">
        <span className="text-xs font-semibold text-slate-600 whitespace-nowrap shrink-0">
          {t('searchQuickLabel')}
        </span>
        {quickTags.map((tag) => {
          const isActive = value.trim().toLowerCase() === tag.toLowerCase();
          return (
            <button
              key={tag}
              type="button"
              onClick={() => handleQuickTagClick(tag)}
              className={`px-3 py-1 rounded-full text-xs font-bold whitespace-nowrap shrink-0 transition-all active:scale-95 ${
                isActive
                  ? 'bg-rose-400 text-white shadow-2xs'
                  : 'bg-pink-50 hover:bg-pink-100 text-rose-600 border border-pink-100'
              }`}
            >
              #{tag}
            </button>
          );
        })}
      </div>
    </div>
  );
};
