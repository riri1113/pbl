import React, { useState, useEffect } from 'react';
import { Camera, Sparkles, Navigation, Copy, Check, Compass, MapPin, Search, Instagram } from 'lucide-react';
import { Spot, StampRecord } from '../types';
import { useLanguage } from '../context/LanguageContext';
import { formatDistance } from '../utils/distance';
import { SpotSearchBar, matchesSpotSearch } from './SpotSearchBar';

interface SpotGuideViewProps {
  spots: Spot[];
  stamps: StampRecord[];
  onSelectSpotToStamp: (spot: Spot) => void;
  focusSpotId?: string | null;
  onClearFocusSpot?: () => void;
  onOpenInstagram?: (spot: Spot) => void;
}

export const SpotGuideView: React.FC<SpotGuideViewProps> = ({
  spots,
  stamps,
  onSelectSpotToStamp,
  focusSpotId,
  onClearFocusSpot,
  onOpenInstagram,
}) => {
  const { t } = useLanguage();
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [activeCategory, setActiveCategory] = useState<'all' | 'gourmet' | 'sightseeing' | 'sea'>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [highlightedId, setHighlightedId] = useState<string | null>(null);

  useEffect(() => {
    if (!focusSpotId) return;
    setActiveCategory('all');
    setSearchQuery('');
    setHighlightedId(focusSpotId);

    const scrollTimer = window.setTimeout(() => {
      const el = document.getElementById(`guide-spot-${focusSpotId}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      onClearFocusSpot?.();
    }, 100);

    const clearTimer = window.setTimeout(() => {
      setHighlightedId((prev) => (prev === focusSpotId ? null : prev));
    }, 2600);

    return () => {
      window.clearTimeout(scrollTimer);
      window.clearTimeout(clearTimer);
    };
  }, [focusSpotId, onClearFocusSpot]);

  const handleCopy = (spotId: string, hashtags: string[]) => {
    navigator.clipboard.writeText(hashtags.join(' '));
    setCopiedId(spotId);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const stampedIds = new Set(stamps.map((s) => s.spotId));

  const filteredSpots = spots.filter((spot) => {
    if (!matchesSpotSearch(spot, searchQuery)) return false;
    if (activeCategory === 'all') return true;
    if (activeCategory === 'gourmet') {
      return (
        spot.id === 'aburatsu-coffee' ||
        spot.id === 'bibinya' ||
        spot.id === 'obiten-kura' ||
        spot.id === 'kanetomo-cafe' ||
        spot.id === 'shiba-berry' ||
        spot.id === 'minami-strawberry' ||
        spot.id === 'nikoniko-shop' ||
        spot.id === 'ueno-pan' ||
        spot.id === 'orange-tei'
      );
    }
    if (activeCategory === 'sightseeing') {
      return (
        spot.id === 'udo-jingu' ||
        spot.id === 'sunmesse' ||
        spot.id === 'obi-castle' ||
        spot.id === 'aburatsu-shotengai' ||
        spot.id === 'aburatsu-redbrick' ||
        spot.id === 'michi-kitago' ||
        spot.id === 'michi-sakatani' ||
        spot.id === 'komura-memorial' ||
        spot.id === 'nango-tropical-dome' ||
        spot.id === 'inohae-valley' ||
        spot.id === 'obuse-falls' ||
        spot.id === 'yowara-jingu' ||
        spot.id === 'kushima-jingu' ||
        spot.id === 'komamiya-jingu' ||
        spot.id === 'nemu-no-hana' ||
        spot.id === 'nichinan-shintoku'
      );
    }
    if (activeCategory === 'sea') {
      return (
        spot.id === 'michi-no-eki-nango' ||
        spot.id === 'sakaematsu-beach' ||
        spot.id === 'futo-beach' ||
        spot.id === 'futo-totoro' ||
        spot.id === 'toi-misaki' ||
        spot.id === 'kojima-island' ||
        spot.id === 'iruka-land' ||
        spot.id === 'marine-viewer-nango' ||
        spot.id === 'nango-prince-hotel'
      );
    }
    return true;
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Guide Header Banner */}
      <div className="bg-gradient-to-r from-rose-400 via-pink-400 to-amber-300 rounded-[32px] p-5 sm:p-6 text-white shadow-md shadow-pink-200/50 relative overflow-hidden">
        <div className="relative z-10 space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/25 backdrop-blur-md text-xs font-bold border border-white/30">
            <Compass className="w-3.5 h-3.5 text-white" />
            <span>{t('guideBannerBadge')}</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black tracking-tight drop-shadow-xs leading-snug text-balance">
            {t('guideBannerTitle')}
          </h2>
          <p className="text-sm text-pink-50 font-medium leading-relaxed max-w-lg">
            {t('guideBannerDesc')}
          </p>
        </div>

        {/* Decorative elements */}
        <div className="absolute -right-4 -bottom-6 text-7xl opacity-20 select-none">
          🌴
        </div>
      </div>

      {/* Nichinan Emo Travel Special Tips Card */}
      <div className="bg-white/95 rounded-[28px] p-4 sm:p-5 border-2 border-pink-100 shadow-sm shadow-pink-50 space-y-3">
        <h3 className="font-black text-slate-800 text-lg flex items-center gap-2">
          <span className="w-8 h-8 rounded-2xl bg-pink-100 text-rose-500 flex items-center justify-center text-base font-bold shrink-0">
            🌴
          </span>
          <span>{t('guideTipsCardTitle')}</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-sm">
          <div className="p-3.5 rounded-2xl bg-[#FFF6F3] border border-pink-100">
            <span className="font-bold text-rose-500 block mb-1 leading-snug">{t('guidePoint1Title')}</span>
            <p className="text-slate-600 text-xs sm:text-[13px] leading-relaxed font-medium">
              {t('guidePoint1Desc')}
            </p>
          </div>
          <div className="p-3.5 rounded-2xl bg-[#F4F9F4] border border-emerald-100">
            <span className="font-bold text-emerald-600 block mb-1 leading-snug">{t('guidePoint2Title')}</span>
            <p className="text-slate-600 text-xs sm:text-[13px] leading-relaxed font-medium">
              {t('guidePoint2Desc')}
            </p>
          </div>
          <div className="p-3.5 rounded-2xl bg-[#F0F7FF] border border-sky-100">
            <span className="font-bold text-sky-600 block mb-1 leading-snug">{t('guidePoint3Title')}</span>
            <p className="text-slate-600 text-xs sm:text-[13px] leading-relaxed font-medium">
              {t('guidePoint3Desc')}
            </p>
          </div>
        </div>
      </div>

      {/* Detailed Spots List */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-black text-slate-800 flex items-center gap-2">
            <Navigation className="w-4 h-4 text-rose-400" />
            {t('guideSpotsHeader')}
          </h3>
          <span className="text-sm text-rose-400 font-bold">{t('spotsListTitle', { count: spots.length })}</span>
        </div>

        {/* Search Bar in Guide */}
        <SpotSearchBar
          id="guide-spot-search"
          value={searchQuery}
          onChange={setSearchQuery}
          resultCount={filteredSpots.length}
        />

        {/* Filter Pills in Guide */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 text-sm no-scrollbar">
          <button
            onClick={() => setActiveCategory('all')}
            className={`px-3.5 py-1.5 rounded-full font-bold transition-all shrink-0 whitespace-nowrap ${
              activeCategory === 'all'
                ? 'bg-rose-400 text-white shadow-xs'
                : 'bg-white text-slate-600 border border-pink-100 hover:bg-pink-50'
            }`}
          >
            {t('categoryAll', { count: spots.length })}
          </button>
          <button
            onClick={() => setActiveCategory('gourmet')}
            className={`px-3.5 py-1.5 rounded-full font-bold transition-all shrink-0 flex items-center gap-1 whitespace-nowrap ${
              activeCategory === 'gourmet'
                ? 'bg-rose-400 text-white shadow-xs'
                : 'bg-white text-slate-600 border border-pink-100 hover:bg-pink-50'
            }`}
          >
            {t('categoryGourmet')}
          </button>
          <button
            onClick={() => setActiveCategory('sightseeing')}
            className={`px-3.5 py-1.5 rounded-full font-bold transition-all shrink-0 flex items-center gap-1 whitespace-nowrap ${
              activeCategory === 'sightseeing'
                ? 'bg-rose-400 text-white shadow-xs'
                : 'bg-white text-slate-600 border border-pink-100 hover:bg-pink-50'
            }`}
          >
            {t('categorySightseeing')}
          </button>
          <button
            onClick={() => setActiveCategory('sea')}
            className={`px-3.5 py-1.5 rounded-full font-bold transition-all shrink-0 flex items-center gap-1 whitespace-nowrap ${
              activeCategory === 'sea'
                ? 'bg-rose-400 text-white shadow-xs'
                : 'bg-white text-slate-600 border border-pink-100 hover:bg-pink-50'
            }`}
          >
            {t('categorySea')}
          </button>
        </div>

        <div className="space-y-4">
          {filteredSpots.length === 0 ? (
            <div className="bg-white rounded-[28px] p-8 border-2 border-dashed border-pink-200 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-pink-50 text-rose-400 flex items-center justify-center mx-auto">
                <Search className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <p className="font-bold text-slate-700 text-base sm:text-lg">{t('searchNoResults')}</p>
                <p className="text-sm text-slate-400 font-medium">{t('searchNoResultsHint')}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setActiveCategory('all');
                }}
                className="px-4 py-2 rounded-full bg-rose-400 hover:bg-rose-500 text-white text-sm font-bold shadow-xs transition-all active:scale-95"
              >
                {t('searchResetFilterBtn')}
              </button>
            </div>
          ) : (
            filteredSpots.map((spot) => {
            const isStamped = stampedIds.has(spot.id);
            const isCopied = copiedId === spot.id;

            return (
              <div
                key={spot.id}
                id={`guide-spot-${spot.id}`}
                className={`bg-white rounded-[28px] overflow-hidden border-2 transition-all duration-500 ${
                  highlightedId === spot.id
                    ? 'border-rose-400 ring-4 ring-rose-200 shadow-lg shadow-rose-200/60'
                    : 'border-pink-100 shadow-sm hover:shadow-md'
                }`}
              >
                <div className="grid grid-cols-1 md:grid-cols-12 gap-0">
                  {/* Photo Section */}
                  <div className="md:col-span-5 relative h-52 md:h-auto min-h-[200px] overflow-hidden">
                    {spot.imageFit === 'contain' ? (
                      <>
                        <img
                          src={spot.imageUrl}
                          alt=""
                          aria-hidden="true"
                          className="absolute inset-0 w-full h-full object-cover scale-110 blur-md brightness-75"
                          loading="lazy"
                          referrerPolicy="no-referrer"
                        />
                        <img
                          src={spot.imageUrl}
                          alt={spot.name}
                          className="relative w-full h-full object-contain"
                          loading="lazy"
                          referrerPolicy="no-referrer"
                        />
                      </>
                    ) : (
                      <img
                        src={spot.imageUrl}
                        alt={spot.name}
                        className="w-full h-full object-cover"
                        loading="lazy"
                        referrerPolicy="no-referrer"
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t md:bg-gradient-to-r from-slate-900/70 via-slate-900/20 to-transparent" />

                    <div className="absolute top-3.5 left-3.5 flex flex-wrap items-center gap-1.5 max-w-[75%]">
                      <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-white/95 text-slate-800 shadow-xs border border-pink-100">
                        {spot.category}
                      </span>
                      {spot.distanceKm !== undefined && (
                        <span className="px-2.5 py-1 rounded-full text-xs font-bold tabular-nums bg-white/95 backdrop-blur-md text-rose-600 shadow-xs flex items-center gap-1 border border-rose-200 whitespace-nowrap">
                          <MapPin className="w-3.5 h-3.5 text-rose-500 fill-rose-100 shrink-0" />
                          <span>{t('distanceFromCurrent', { distance: formatDistance(spot.distanceKm) })}</span>
                        </span>
                      )}
                    </div>

                    <div className="absolute bottom-3.5 left-3.5 right-3.5 text-white">
                      <div className="text-xs font-bold tracking-wide text-pink-200 tabular-nums">
                        Spot {spot.recommendedOrder}
                      </div>
                      <h4 className="text-lg sm:text-xl font-black leading-snug drop-shadow-sm text-balance">
                        {spot.name}
                      </h4>
                    </div>
                  </div>

                  {/* Guide Info Section */}
                  <div className="md:col-span-7 p-4 sm:p-5 flex flex-col justify-between space-y-3.5">
                    <div className="space-y-1.5">
                      <p className="text-sm font-bold text-rose-500 leading-snug">
                        {spot.subtitle}
                      </p>
                      <p className="text-sm text-slate-600 leading-[1.75] font-medium">
                        {spot.description}
                      </p>
                    </div>

                    {/* Photo Technique Tip */}
                    <div className="p-3.5 rounded-2xl bg-[#FCF8FF] border border-purple-100 text-purple-900 text-xs sm:text-[13px] flex items-start gap-2.5">
                      <Camera className="w-4 h-4 text-purple-400 shrink-0 mt-0.5" />
                      <div>
                        <strong className="font-bold text-purple-800 block mb-0.5">
                          {t('guidePhotoAngleTitle')}
                        </strong>
                        <span className="text-slate-600 leading-relaxed font-medium">
                          {spot.photoTip}
                        </span>
                      </div>
                    </div>

                    {/* Nichinan Emo highlights */}
                    <div className="p-3.5 rounded-2xl bg-[#FFF6F3] border border-pink-100 text-slate-700 text-xs sm:text-[13px] flex items-start gap-2.5">
                      <span className="text-base shrink-0">✨</span>
                      <div>
                        <strong className="font-bold text-rose-500 block mb-0.5">
                          {t('jrAccessPoint')}
                        </strong>
                        <span className="leading-relaxed text-slate-600 font-medium">
                          {spot.jrTip}
                        </span>
                      </div>
                    </div>

                    {/* Hashtags & Actions */}
                    <div className="pt-2.5 border-t border-pink-50 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          id={`guide-copy-${spot.id}`}
                          type="button"
                          onClick={() => handleCopy(spot.id, spot.hashtags)}
                          className={`h-9 px-3 rounded-full text-xs sm:text-[13px] font-bold flex items-center gap-1.5 transition-all whitespace-nowrap ${
                            isCopied
                              ? 'bg-rose-100 text-rose-600'
                              : 'bg-pink-50 hover:bg-pink-100 text-pink-500 border border-pink-200/60'
                          }`}
                        >
                          {isCopied ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-rose-600 stroke-[3]" />
                              <span>{t('copiedSuccess')}</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>{t('copyTags')}</span>
                            </>
                          )}
                        </button>

                        <button
                          id={`guide-instagram-${spot.id}`}
                          type="button"
                          onClick={() => {
                            handleCopy(spot.id, spot.hashtags);
                            onOpenInstagram?.(spot);
                          }}
                          title={t('openInstagramBtn')}
                          aria-label={t('openInstagramBtn')}
                          className="w-9 h-9 rounded-full flex items-center justify-center bg-[linear-gradient(135deg,#f58529,#dd2a7b,#8134af)] hover:opacity-95 text-white shadow-2xs active:scale-95 transition-all"
                        >
                          <Instagram className="w-4 h-4" />
                        </button>

                        <a
                          id={`guide-x-${spot.id}`}
                          href={`https://x.com/intent/tweet?text=${encodeURIComponent(
                            `${spot.name.split('（')[0].split('(')[0]} ${spot.hashtags.join(' ')}`
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={t('openXBtn')}
                          aria-label={t('openXBtn')}
                          className="w-9 h-9 rounded-full flex items-center justify-center bg-slate-900 hover:bg-slate-800 text-white shadow-2xs active:scale-95 transition-all"
                        >
                          <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-current" aria-hidden="true">
                            <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                          </svg>
                        </a>

                        {/* "そこに行く！" Google Maps Link */}
                        <a
                          id={`guide-map-btn-${spot.id}`}
                          href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(spot.mapQuery || `${spot.name} 日南市`)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={t('goThereTooltip')}
                          className="h-9 px-3 rounded-full text-xs sm:text-[13px] font-bold flex items-center gap-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200/80 shadow-2xs transition-all active:scale-95 whitespace-nowrap"
                        >
                          <Navigation className="w-3.5 h-3.5 text-amber-600 fill-amber-500 shrink-0" />
                          <span>{t('goThereBtn')}</span>
                          {spot.distanceKm !== undefined && (
                            <span className="text-xs font-bold tabular-nums text-amber-700 bg-amber-200/70 px-1.5 py-0.5 rounded-full">
                              {formatDistance(spot.distanceKm)}
                            </span>
                          )}
                        </a>
                      </div>

                      {isStamped ? (
                        <span className="h-9 text-xs sm:text-[13px] font-bold text-rose-500 flex items-center gap-1.5 px-3 rounded-full bg-pink-50 border border-pink-200 whitespace-nowrap">
                          <span className="text-sm select-none">{spot.stampIcon}</span>
                          <span>{spot.stampShort} スタンプ獲得済 ♡</span>
                        </span>
                      ) : (
                        <button
                          id={`guide-stamp-jump-${spot.id}`}
                          type="button"
                          onClick={() => onSelectSpotToStamp(spot)}
                          className="h-9 px-3.5 rounded-full bg-gradient-to-r from-rose-400 via-pink-400 to-amber-300 hover:from-rose-500 hover:to-pink-500 text-white text-xs sm:text-[13px] font-bold flex items-center gap-1.5 shadow-md shadow-pink-200 active:scale-95 transition-all whitespace-nowrap"
                        >
                          <span className="text-sm select-none">{spot.stampIcon}</span>
                          <span>{spot.stampShort} スタンプGETへ</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })
          )}
        </div>
      </div>
    </div>
  );
};
