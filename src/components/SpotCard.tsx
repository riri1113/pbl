import React, { useState } from 'react';
import { Check, Copy, Sparkles, Share2, Navigation, MapPin, Instagram, Compass } from 'lucide-react';
import { Spot, StampRecord } from '../types';
import { useLanguage } from '../context/LanguageContext';
import { formatDistance } from '../utils/distance';

interface SpotCardProps {
  spot: Spot;
  stamp?: StampRecord;
  onOpenModal: (spot: Spot) => void;
  onOpenGuide?: (spot: Spot) => void;
  onOpenInstagram?: (spot: Spot) => void;
}

export const SpotCard: React.FC<SpotCardProps> = ({
  spot,
  stamp,
  onOpenModal,
  onOpenGuide,
  onOpenInstagram,
}) => {
  const { t } = useLanguage();
  const [copied, setCopied] = useState(false);
  const isStamped = !!stamp;

  const handleCopyHashtags = (e: React.MouseEvent) => {
    e.stopPropagation();
    const text = spot.hashtags.join(' ');
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const destinationQuery = spot.mapQuery || `${spot.name} 日南市`;
  const googleMapUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destinationQuery)}`;

  const renderImage = (imgClass = 'w-full h-full object-cover transition-transform duration-700 group-hover:scale-105') => {
    if (!stamp?.photoDataUrl && spot.imageFit === 'contain') {
      return (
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
            className="relative w-full h-full object-contain transition-transform duration-700 group-hover:scale-[1.02]"
            loading="lazy"
            referrerPolicy="no-referrer"
          />
        </>
      );
    }
    return (
      <img
        src={stamp?.photoDataUrl || spot.imageUrl}
        alt={spot.name}
        className={imgClass}
        loading="lazy"
        referrerPolicy="no-referrer"
      />
    );
  };

  return (
    <div
      id={`spot-card-${spot.id}`}
      className={`bg-white rounded-[28px] overflow-hidden border-2 transition-all duration-300 shadow-sm hover:shadow-md flex flex-col ${
        isStamped
          ? 'border-pink-200 ring-2 ring-pink-100 bg-gradient-to-b from-white to-pink-50/20'
          : 'border-pink-100/80 hover:border-pink-200'
      }`}
    >
      {/* Photo Header */}
      <div className="relative h-48 sm:h-52 w-full overflow-hidden group">
        {renderImage()}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 via-slate-900/20 to-transparent" />

        {/* Spot Category & Distance Badge */}
        <div className={`absolute top-3.5 left-3.5 flex flex-wrap items-center gap-1.5 ${isStamped ? 'max-w-[58%] sm:max-w-[64%]' : 'max-w-[85%] sm:max-w-[75%]'}`}>
          <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-white/95 backdrop-blur-md text-slate-700 shadow-xs flex items-center gap-1 border border-pink-100">
            <span className="text-rose-400">📍</span>
            <span>{spot.category}</span>
          </span>
          <span className="px-2.5 py-1 rounded-full text-xs font-bold tabular-nums bg-gradient-to-r from-rose-400 to-pink-500 text-white shadow-xs">
            #{spot.recommendedOrder}
          </span>
          {spot.distanceKm !== undefined && (
            <span className="px-2.5 py-1 rounded-full text-xs font-bold tabular-nums bg-white/95 backdrop-blur-md text-rose-600 shadow-xs flex items-center gap-1 border border-rose-200 whitespace-nowrap">
              <MapPin className="w-3.5 h-3.5 text-rose-500 fill-rose-100 shrink-0" />
              <span>{t('distanceFromCurrent', { distance: formatDistance(spot.distanceKm) })}</span>
            </span>
          )}
        </div>

        {/* Top-right Stamped Badge */}
        {isStamped && (
          <div className="absolute top-3.5 right-3.5 flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/95 text-rose-500 text-xs font-bold shadow-md border border-pink-200 whitespace-nowrap">
            <span className="text-sm select-none">{spot.stampIcon}</span>
            <span>{spot.stampShort} GET済 ♡</span>
          </div>
        )}

        {/* Spot Title inside image overlay */}
        <div className="absolute bottom-3.5 left-3.5 right-3.5 text-white">
          <h3 className="font-black text-lg sm:text-xl drop-shadow-md leading-snug tracking-tight text-balance">
            {spot.name}
          </h3>
        </div>
      </div>

      {/* Card Body */}
      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-3 bg-white">
        <div className="space-y-2.5">
          {/* Hashtags with copy, SNS, and Spot Guide buttons */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-[13px] text-slate-600">
              <span className="flex items-center gap-1 font-bold text-slate-700 whitespace-nowrap">
                <Share2 className="w-3.5 h-3.5 text-pink-400 shrink-0" />
                <span>{t('snsTags')}</span>
              </span>
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  id={`copy-hashtags-${spot.id}`}
                  type="button"
                  onClick={handleCopyHashtags}
                  className={`h-8 flex items-center gap-1 px-3 rounded-full text-xs font-bold whitespace-nowrap transition-all ${
                    copied
                      ? 'bg-rose-100 text-rose-600'
                      : 'bg-pink-50 hover:bg-pink-100 text-pink-600 border border-pink-200/60'
                  }`}
                >
                  {copied ? (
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
                  id={`spot-instagram-btn-${spot.id}`}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    navigator.clipboard?.writeText(spot.hashtags.join(' ')).catch(() => {});
                    setCopied(true);
                    setTimeout(() => setCopied(false), 2000);
                    onOpenInstagram?.(spot);
                  }}
                  title={t('openInstagramBtn')}
                  aria-label={t('openInstagramBtn')}
                  className="w-8 h-8 rounded-full flex items-center justify-center bg-[linear-gradient(135deg,#f58529,#dd2a7b,#8134af)] hover:opacity-95 text-white shadow-2xs active:scale-95 transition-all"
                >
                  <Instagram className="w-4 h-4" />
                </button>

                <a
                  id={`spot-x-btn-${spot.id}`}
                  href={`https://x.com/intent/tweet?text=${encodeURIComponent(
                    `${spot.name.split('（')[0].split('(')[0]} ${spot.hashtags.join(' ')}`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  title={t('openXBtn')}
                  aria-label={t('openXBtn')}
                  className="w-8 h-8 rounded-full flex items-center justify-center bg-slate-900 hover:bg-slate-800 text-white shadow-2xs active:scale-95 transition-all"
                >
                  <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-current" aria-hidden="true">
                    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                  </svg>
                </a>

                {onOpenGuide && (
                  <button
                    id={`spot-guide-btn-${spot.id}`}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenGuide(spot);
                    }}
                    title={t('openGuideBtn')}
                    aria-label={t('openGuideBtn')}
                    className="h-8 px-3 rounded-full flex items-center justify-center gap-1 bg-gradient-to-r from-emerald-400 to-teal-500 hover:opacity-95 text-white text-xs font-bold shadow-2xs active:scale-95 transition-all whitespace-nowrap"
                  >
                    <Compass className="w-3.5 h-3.5 shrink-0" />
                    <span>{t('openGuideBtnShort')}</span>
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {spot.hashtags.map((tag) => (
                <span
                  key={tag}
                  className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-slate-100/80 text-slate-600 border border-slate-200/70"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Action Buttons: "そこに行く！" Google Map Directions + Stamp Actions */}
        <div className="pt-2.5 border-t border-pink-50">
          {isStamped ? (
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 w-full">
              <span className="text-sm text-rose-500 font-bold flex items-center gap-1.5 shrink-0">
                <span className="text-base select-none">{spot.stampIcon}</span>
                <span>{spot.stampShort} スタンプ獲得完了♡</span>
              </span>
              <div className="flex items-center gap-2">
                {/* "そこに行く！" Google Map Navigation Link */}
                <a
                  id={`spot-map-btn-${spot.id}`}
                  href={googleMapUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={t('goThereTooltip')}
                  className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-full text-xs sm:text-sm font-bold bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200/80 shadow-2xs active:scale-95 transition-all whitespace-nowrap"
                >
                  <Navigation className="w-3.5 h-3.5 text-amber-600 fill-amber-500 shrink-0" />
                  <span>{t('goThereBtn')}</span>
                  {spot.distanceKm !== undefined && (
                    <span className="text-xs font-bold tabular-nums text-amber-800 bg-amber-200/70 px-1.5 py-0.5 rounded-full">
                      {formatDistance(spot.distanceKm)}
                    </span>
                  )}
                </a>
                <button
                  type="button"
                  onClick={() => onOpenModal(spot)}
                  className="px-3.5 py-2 rounded-full text-xs sm:text-sm font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors shrink-0 whitespace-nowrap"
                >
                  {t('checkDetails')}
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row items-stretch gap-2 w-full">
              {/* "そこに行く！" Google Map Navigation Link */}
              <a
                id={`spot-map-btn-${spot.id}`}
                href={googleMapUrl}
                target="_blank"
                rel="noopener noreferrer"
                title={t('goThereTooltip')}
                className="flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-2xl bg-amber-50 hover:bg-amber-100 text-amber-900 border-2 border-amber-200/90 font-bold text-sm active:scale-95 transition-all shadow-xs shrink-0 whitespace-nowrap"
              >
                <Navigation className="w-4 h-4 text-amber-600 fill-amber-500 shrink-0" />
                <span>{t('goThereBtn')}</span>
                {spot.distanceKm !== undefined && (
                  <span className="text-xs font-bold tabular-nums text-amber-700 bg-amber-200/70 px-2 py-0.5 rounded-full">
                    {formatDistance(spot.distanceKm)}
                  </span>
                )}
              </a>

              {/* Submit SNS Stamp Button with spot's characteristic */}
              <button
                id={`stamp-get-btn-${spot.id}`}
                type="button"
                onClick={() => onOpenModal(spot)}
                className="flex-1 py-2.5 px-4 rounded-2xl bg-gradient-to-r from-rose-400 via-pink-400 to-amber-300 hover:from-rose-500 hover:to-pink-500 text-white font-bold text-sm flex items-center justify-center gap-1.5 shadow-md shadow-pink-200 active:scale-95 transition-all whitespace-nowrap"
              >
                <span className="text-base select-none">{spot.stampIcon}</span>
                <span className="leading-tight text-center">{spot.stampShort} スタンプGET♡</span>
                <Sparkles className="w-4 h-4 text-yellow-200 shrink-0" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
