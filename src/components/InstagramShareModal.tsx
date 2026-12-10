import React, { useEffect, useState } from 'react';
import {
  Instagram,
  X,
  Copy,
  Check,
  Share2,
  ExternalLink,
  Smartphone,
  AlertCircle,
  Sparkles,
  Compass,
} from 'lucide-react';
import { Spot } from '../types';
import { useLanguage } from '../context/LanguageContext';
import { sounds } from '../utils/audio';

interface InstagramShareModalProps {
  spot: Spot | null;
  onClose: () => void;
}

const DEFAULT_HASHTAGS = ['#日南エモ旅', '#日南市', '#串間市', '#宮崎観光'];
const INSTAGRAM_WEB_URL = 'https://www.instagram.com/';
const ANDROID_INSTAGRAM_INTENT_URL =
  'intent://www.instagram.com/#Intent;package=com.instagram.android;scheme=https;S.browser_fallback_url=https%3A%2F%2Fwww.instagram.com%2F;end';

async function copyTextSafely(text: string): Promise<boolean> {
  if (!text || typeof document === 'undefined') return false;
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback to execCommand below for restricted WebViews / older smartphones
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '-9999px';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.select();
    textarea.setSelectionRange(0, text.length);
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export const InstagramShareModal: React.FC<InstagramShareModalProps> = ({
  spot,
  onClose,
}) => {
  const { t, lang } = useLanguage();
  const [copiedTags, setCopiedTags] = useState(true);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [copiedAppUrl, setCopiedAppUrl] = useState(false);
  const [appOpenAttempted, setAppOpenAttempted] = useState(false);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);

  const hashtags = spot?.hashtags && spot.hashtags.length > 0 ? spot.hashtags : DEFAULT_HASHTAGS;
  const hashtagText = hashtags.join(' ');
  const spotLabel = spot
    ? spot.name.split('（')[0].split('(')[0].trim()
    : t('appTitle');
  const shareText = spot ? `${spotLabel}\n${hashtagText}` : hashtagText;

  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  const platform = typeof navigator !== 'undefined' ? navigator.platform : '';
  const maxTouchPoints = typeof navigator !== 'undefined' ? navigator.maxTouchPoints || 0 : 0;

  const isAndroid = /Android/i.test(ua);
  const isIOS =
    /iPhone|iPad|iPod/i.test(ua) || (platform === 'MacIntel' && maxTouchPoints > 1);
  const isFirefox = /Firefox|FxiOS/i.test(ua);
  const isLineInApp = /Line\//i.test(ua);
  const isInAppBrowser =
    /Line\/|FBAN|FBAV|Instagram|Twitter|YJApp|MicroMessenger|TikTok|BytedanceWebview|GSA\//i.test(
      ua
    );
  const isInIframe = typeof window !== 'undefined' && window.self !== window.top;
  const canNativeShare =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';
  const isMobileDevice = isAndroid || isIOS;
  const currentUrl = typeof window !== 'undefined' ? window.location.href : '';

  // For LINE in-app browser, ?openExternalBrowser=1 tells LINE to break out to Safari / Chrome
  const externalBrowserUrl = (() => {
    if (!currentUrl) return '';
    if (!isLineInApp) return currentUrl;
    try {
      const parsed = new URL(currentUrl);
      parsed.searchParams.set('openExternalBrowser', '1');
      return parsed.toString();
    } catch {
      return currentUrl.includes('?')
        ? `${currentUrl}&openExternalBrowser=1`
        : `${currentUrl}?openExternalBrowser=1`;
    }
  })();

  // Device-tailored primary Instagram launcher href
  const primaryAppHref = isAndroid
    ? isFirefox
      ? 'instagram://mainfeed'
      : ANDROID_INSTAGRAM_INTENT_URL
    : isIOS
      ? 'instagram://app'
      : 'instagram://mainfeed';

  // Alternate deep-link scheme (e.g. Stories camera on iOS, mainfeed on Android)
  const alternateAppHref = isAndroid ? 'instagram://mainfeed' : 'instagram://story-camera';

  useEffect(() => {
    setCopiedTags(true);
    setAppOpenAttempted(false);
    setShareFeedback(null);
    void copyTextSafely(hashtagText);
    const timer = setTimeout(() => setCopiedTags(false), 3200);
    return () => clearTimeout(timer);
  }, [hashtagText]);

  const handleCopyTags = () => {
    sounds.playClick();
    void copyTextSafely(hashtagText);
    setCopiedTags(true);
    setTimeout(() => setCopiedTags(false), 2400);
  };

  const handleCopyUrl = () => {
    sounds.playClick();
    void copyTextSafely(INSTAGRAM_WEB_URL);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2400);
  };

  const handleCopyAppUrl = () => {
    sounds.playClick();
    if (!currentUrl) return;
    void copyTextSafely(currentUrl);
    setCopiedAppUrl(true);
    setTimeout(() => setCopiedAppUrl(false), 2400);
  };

  const handleNativeShare = async () => {
    sounds.playClick();
    if (!canNativeShare) return;
    try {
      await navigator.share({
        title: spotLabel,
        text: shareText,
      });
      setShareFeedback(null);
    } catch (err) {
      if ((err as Error)?.name !== 'AbortError') {
        setShareFeedback(t('igShareBlockedHint'));
        setAppOpenAttempted(true);
      }
    }
  };

  const handlePrimaryAppClick = () => {
    sounds.playClick();
    void copyTextSafely(hashtagText);
    const start = Date.now();
    setTimeout(() => {
      if (!document.hidden && Date.now() - start < 2500) {
        setAppOpenAttempted(true);
      }
    }, 1150);
  };

  const xIntentUrl = `https://x.com/intent/tweet?text=${encodeURIComponent(
    `${spotLabel} ${hashtagText}`
  )}`;

  const instagramWebSearchUrl = spot?.hashtags?.[0]
    ? `https://www.instagram.com/explore/tags/${encodeURIComponent(
        spot.hashtags[0].replace(/^#/, '')
      )}/`
    : INSTAGRAM_WEB_URL;

  const searchTagLabel =
    lang === 'ja'
      ? `${hashtags[0]} をWebで検索`
      : lang === 'zh'
        ? `在網頁搜尋 ${hashtags[0]}`
        : lang === 'ko'
          ? `웹에서 ${hashtags[0]} 검색`
          : `Search ${hashtags[0]} on Web`;

  return (
    <div
      className="fixed inset-0 z-[60] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="instagram-share-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md max-h-[90vh] overflow-y-auto bg-white rounded-[28px] border-2 border-pink-100 shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Instagram Gradient Header */}
        <div className="bg-[linear-gradient(135deg,#f58529,#dd2a7b,#8134af)] px-5 py-4 text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-white/20 backdrop-blur-xs flex items-center justify-center shrink-0">
              <Instagram className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2
                id="instagram-share-modal-title"
                className="font-black text-base sm:text-lg leading-snug truncate"
              >
                {t('igModalTitle')}
              </h2>
              <p className="text-xs text-white/90 font-medium truncate">
                {spot ? `${spot.stampIcon} ${spotLabel}` : t('appTitle')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              sounds.playClick();
              onClose();
            }}
            aria-label={t('close')}
            className="w-9 h-9 rounded-full bg-white/20 hover:bg-white/30 text-white flex items-center justify-center shrink-0 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 space-y-4">
          <p className="text-sm text-slate-600 font-medium leading-relaxed">
            {t('igModalSubtitle')}
          </p>

          {/* Hashtags Preview & Copy Box */}
          <div className="p-3.5 rounded-2xl bg-pink-50/70 border border-pink-200/80 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-rose-600 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>{t('igTagsReadyLabel')}</span>
              </span>
              <button
                type="button"
                onClick={handleCopyTags}
                className={`px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-1 shadow-2xs transition-all active:scale-95 whitespace-nowrap ${
                  copiedTags
                    ? 'bg-emerald-500 text-white'
                    : 'bg-white text-rose-600 border border-pink-200 hover:bg-pink-50'
                }`}
              >
                {copiedTags ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>{t('igTagsCopied')}</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>{t('igCopyTagsAgain')}</span>
                  </>
                )}
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {hashtags.map((tag) => (
                <span
                  key={tag}
                  className="px-2.5 py-1 rounded-full bg-white border border-pink-200/80 text-xs font-semibold text-slate-700"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>

          {/* Primary Launch Options (Device-aware native links) */}
          <div className="space-y-2.5">
            {isMobileDevice ? (
              <a
                href={primaryAppHref}
                target={isInIframe ? '_blank' : undefined}
                rel="noopener noreferrer"
                onClick={handlePrimaryAppClick}
                className="w-full py-3 px-4 rounded-2xl bg-[linear-gradient(135deg,#f58529,#dd2a7b,#8134af)] hover:opacity-95 text-white font-bold text-sm shadow-sm flex items-center justify-center gap-2 active:scale-[0.99] transition-all"
              >
                <Smartphone className="w-4 h-4 shrink-0" />
                <span>{t('igOpenAppBtn')}</span>
              </a>
            ) : (
              <a
                href={INSTAGRAM_WEB_URL}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => sounds.playClick()}
                className="w-full py-3 px-4 rounded-2xl bg-[linear-gradient(135deg,#f58529,#dd2a7b,#8134af)] hover:opacity-95 text-white font-bold text-sm shadow-sm flex items-center justify-center gap-2 active:scale-[0.99] transition-all"
              >
                <ExternalLink className="w-4 h-4 shrink-0" />
                <span>{t('igOpenWebBtn')}</span>
              </a>
            )}

            {canNativeShare && (
              <button
                type="button"
                onClick={handleNativeShare}
                className="w-full py-3 px-4 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm shadow-xs flex items-center justify-center gap-2 active:scale-[0.99] transition-all"
              >
                <Share2 className="w-4 h-4 shrink-0" />
                <span>{t('igShareNativeBtn')}</span>
              </button>
            )}

            {(appOpenAttempted || shareFeedback) && (
              <p className="text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 leading-relaxed font-medium">
                {shareFeedback || t('igAppNotOpenedHint')}
              </p>
            )}
          </div>

          {/* All-Device Fallback Routes */}
          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
            <p className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5 text-rose-500 shrink-0" />
              <span>{t('igAltMethodsTitle')}</span>
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <a
                href={INSTAGRAM_WEB_URL}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => sounds.playClick()}
                className="py-2.5 px-3 rounded-xl bg-white hover:bg-pink-50/70 text-slate-800 border border-slate-200 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                <span>{t('igUniversalLinkBtn')}</span>
              </a>

              <a
                href={alternateAppHref}
                target={isInIframe ? '_blank' : undefined}
                rel="noopener noreferrer"
                onClick={handlePrimaryAppClick}
                className="py-2.5 px-3 rounded-xl bg-white hover:bg-pink-50/70 text-slate-800 border border-slate-200 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors"
              >
                <Smartphone className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                <span>{t('igAltSchemeBtn')}</span>
              </a>

              <button
                type="button"
                onClick={handleCopyUrl}
                className={`py-2.5 px-3 rounded-xl border font-bold text-xs flex items-center justify-center gap-1.5 transition-colors ${
                  copiedUrl
                    ? 'bg-emerald-500 text-white border-emerald-500'
                    : 'bg-white hover:bg-pink-50/70 text-slate-800 border-slate-200'
                }`}
              >
                {copiedUrl ? (
                  <Check className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <Copy className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                )}
                <span>{copiedUrl ? t('igUrlCopiedBtn') : t('igCopyUrlBtn')}</span>
              </button>

              {spot?.hashtags?.[0] && (
                <a
                  href={instagramWebSearchUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => sounds.playClick()}
                  className="py-2.5 px-3 rounded-xl bg-white hover:bg-pink-50/70 text-slate-800 border border-slate-200 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors truncate"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                  <span className="truncate">{searchTagLabel}</span>
                </a>
              )}
            </div>
          </div>

          {/* Preview / In-App Browser Restriction Helper & Blank Screen Guidance */}
          <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-950 space-y-2.5">
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="text-xs sm:text-[13px] font-bold text-amber-900">
                  {isInIframe || isInAppBrowser ? t('igInAppNoticeTitle') : t('igBlankNoticeTitle')}
                </p>
                <p className="text-xs text-amber-900/90 font-medium leading-relaxed">
                  {isInIframe || isInAppBrowser ? t('igInAppNoticeDesc') : t('igBlankNoticeDesc')}
                </p>
              </div>
            </div>

            {(isInIframe || isInAppBrowser || appOpenAttempted) && currentUrl && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-0.5">
                <a
                  href={externalBrowserUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => sounds.playClick()}
                  className="py-2.5 px-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-2xs transition-colors sm:col-span-2"
                >
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                  <span>{t('igOpenAppInBrowserBtn')}</span>
                </a>

                <button
                  type="button"
                  onClick={handleCopyAppUrl}
                  className={`py-2 px-3 rounded-xl border font-bold text-xs flex items-center justify-center gap-1.5 transition-colors sm:col-span-2 ${
                    copiedAppUrl
                      ? 'bg-emerald-500 text-white border-emerald-500'
                      : 'bg-white hover:bg-amber-100/60 text-amber-900 border-amber-300'
                  }`}
                >
                  {copiedAppUrl ? (
                    <Check className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span>{copiedAppUrl ? t('igAppUrlCopiedBtn') : t('igCopyAppUrlBtn')}</span>
                </button>
              </div>
            )}
          </div>

          {/* Alternative X Post Shortcut */}
          <div className="pt-1 flex items-center justify-between gap-2 border-t border-pink-100">
            <a
              href={xIntentUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => sounds.playClick()}
              className="py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs flex items-center gap-1.5 transition-colors"
            >
              <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-current shrink-0" aria-hidden="true">
                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
              </svg>
              <span>{t('igOrPostXBtn')}</span>
            </a>

            <button
              type="button"
              onClick={() => {
                sounds.playClick();
                onClose();
              }}
              className="py-2 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition-colors"
            >
              {t('close')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
