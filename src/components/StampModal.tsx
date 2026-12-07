import React, { useState, useRef, useEffect, useCallback } from 'react';
import { X, Copy, Check, Camera, RefreshCw, Instagram, AlertCircle, Navigation, Lock, MapPin, RotateCw } from 'lucide-react';
import { Coordinates, Spot, StampRecord } from '../types';
import { useLanguage } from '../context/LanguageContext';
import { sounds } from '../utils/audio';
import { calculateDistanceKm, formatDistance } from '../utils/distance';

export const CAMERA_UNLOCK_RADIUS_KM = 0.3; // 300m
const CAMERA_UNLOCK_RADIUS_METERS = Math.round(CAMERA_UNLOCK_RADIUS_KM * 1000);

interface StampModalProps {
  spot: Spot | null;
  stamp?: StampRecord;
  userLocation: Coordinates | null;
  locationStatus: 'idle' | 'loading' | 'ready' | 'denied' | 'simulated' | 'custom';
  onRefreshLocation: () => void;
  onClose: () => void;
  onSubmitStamp: (spotId: string, photoDataUrl: string) => void;
}

const MAX_PHOTO_DIMENSION = 1280;

const resizeImageToDataUrl = (
  source: HTMLVideoElement | HTMLImageElement,
  srcWidth: number,
  srcHeight: number
): string => {
  const scale = Math.min(1, MAX_PHOTO_DIMENSION / Math.max(srcWidth, srcHeight));
  const width = Math.max(1, Math.round(srcWidth * scale));
  const height = Math.max(1, Math.round(srcHeight * scale));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  ctx.drawImage(source, 0, 0, width, height);
  return canvas.toDataURL('image/jpeg', 0.85);
};

export const StampModal: React.FC<StampModalProps> = ({
  spot,
  stamp,
  userLocation,
  locationStatus,
  onRefreshLocation,
  onClose,
  onSubmitStamp,
}) => {
  const { lang, t } = useLanguage();
  const [capturedImage, setCapturedImage] = useState<string | null>(stamp?.photoDataUrl || null);
  const [copied, setCopied] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setIsCameraOpen(false);
  }, []);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (isCameraOpen && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current.play().catch(() => {});
    }
  }, [isCameraOpen]);

  const handleClose = () => {
    stopCamera();
    onClose();
  };

  const distanceKm =
    spot && userLocation
      ? calculateDistanceKm(userLocation.lat, userLocation.lng, spot.lat, spot.lng)
      : null;
  const isRealGps = locationStatus === 'ready' && userLocation !== null;
  const isSimulatedLocation = locationStatus === 'simulated' || locationStatus === 'custom';
  const isAtSpot = isRealGps && distanceKm !== null && distanceKm <= CAMERA_UNLOCK_RADIUS_KM;

  useEffect(() => {
    if (!isAtSpot && isCameraOpen) {
      stopCamera();
    }
  }, [isAtSpot, isCameraOpen, stopCamera]);

  if (!spot) return null;

  const isAlreadyStamped = !!stamp;

  const handleCopyTags = () => {
    const text = spot.hashtags.join(' ');
    navigator.clipboard.writeText(text);
    setCopied(true);
    sounds.playClick();
    setTimeout(() => setCopied(false), 2000);
  };

  const startCamera = async (targetFacing: 'environment' | 'user' = facingMode) => {
    if (!isAtSpot) {
      setErrorMsg(t('cameraLockedError'));
      return;
    }
    setErrorMsg(null);
    sounds.playClick();

    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      try {
        if (streamRef.current) {
          streamRef.current.getTracks().forEach((track) => track.stop());
          streamRef.current = null;
        }
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: targetFacing } },
          audio: false,
        });
        streamRef.current = stream;
        setFacingMode(targetFacing);
        setIsCameraOpen(true);
        return;
      } catch {
        const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
        if (isMobile && cameraInputRef.current) {
          cameraInputRef.current.click();
          return;
        }
        setErrorMsg(t('cameraError'));
        return;
      }
    }

    const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
    if (isMobile && cameraInputRef.current) {
      cameraInputRef.current.click();
    } else {
      setErrorMsg(t('cameraError'));
    }
  };

  const handleTakeSnapshot = () => {
    if (!isAtSpot) {
      stopCamera();
      setErrorMsg(t('cameraLockedError'));
      return;
    }
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) return;

    const dataUrl = resizeImageToDataUrl(video, video.videoWidth, video.videoHeight);
    if (dataUrl) {
      setCapturedImage(dataUrl);
      setErrorMsg(null);
      sounds.playClick();
    }
    stopCamera();
  };

  const handleSwitchCamera = () => {
    const nextFacing = facingMode === 'environment' ? 'user' : 'environment';
    startCamera(nextFacing);
  };

  const handleCameraFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!isAtSpot) {
      setErrorMsg(t('cameraLockedError'));
      e.target.value = '';
      return;
    }
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrorMsg(t('fileError'));
      return;
    }
    setErrorMsg(null);
    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result as string;
      const img = new Image();
      img.onload = () => {
        const resized = resizeImageToDataUrl(img, img.width, img.height);
        setCapturedImage(resized || result);
      };
      img.onerror = () => {
        setCapturedImage(result);
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAtSpot) {
      setErrorMsg(t('cameraLockedError'));
      return;
    }
    if (!capturedImage) {
      setErrorMsg(t('noImageError'));
      return;
    }

    setIsSubmitting(true);
    setTimeout(() => {
      stopCamera();
      onSubmitStamp(spot.id, capturedImage);
      setIsSubmitting(false);
      onClose();
    }, 400);
  };

  const localeCode = lang === 'en' ? 'en-US' : lang === 'zh' ? 'zh-TW' : lang === 'ko' ? 'ko-KR' : 'ja-JP';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200"
      onClick={handleClose}
    >
      <div
        id="stamp-modal-container"
        className="bg-white w-full max-w-lg rounded-3xl overflow-hidden shadow-2xl border border-amber-200 flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="bg-gradient-to-r from-rose-400 via-pink-400 to-amber-300 px-5 py-4 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="w-10 h-10 rounded-2xl bg-white/25 backdrop-blur-md flex items-center justify-center text-2xl shadow-2xs border border-white/30 select-none">
              {spot.stampIcon}
            </span>
            <div>
              <h3 className="font-black text-base sm:text-lg leading-tight tracking-tight flex items-center gap-1.5">
                <span>{isAlreadyStamped ? t('modalStatusTitle') : t('modalMissionTitle')}</span>
                <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-white/30 text-white">
                  {spot.stampShort}
                </span>
              </h3>
              <p className="text-xs text-pink-100 font-bold">
                {spot.name}
              </p>
            </div>
          </div>

          <button
            id="modal-close-btn"
            type="button"
            onClick={handleClose}
            aria-label={t('close')}
            className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center text-white transition-colors border border-white/20"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Content */}
        <div className="p-5 overflow-y-auto space-y-4">
          {/* Quick "そこに行く！" Google Maps Navigation Banner */}
          <a
            id="modal-map-navigation-btn"
            href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(spot.mapQuery || `${spot.name} 日南市`)}`}
            target="_blank"
            rel="noopener noreferrer"
            title={t('goThereTooltip')}
            className="flex items-center justify-between p-3.5 rounded-2xl bg-gradient-to-r from-amber-50 to-orange-50 hover:from-amber-100 hover:to-orange-100 text-amber-900 border-2 border-amber-200/90 shadow-2xs transition-all active:scale-98 group"
          >
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-xl bg-amber-500 text-white flex items-center justify-center shadow-xs shrink-0 group-hover:scale-105 transition-transform">
                <Navigation className="w-4 h-4 fill-white" />
              </span>
              <div>
                <span className="font-black text-xs sm:text-sm text-slate-800 flex items-center gap-1">
                  <span>{t('goThereBtn')}</span>
                  <span className="text-[11px] font-bold text-amber-700">（Googleマップ案内）</span>
                </span>
                <span className="text-[10px] text-slate-500 font-medium block">
                  現在地から {spot.name.split('（')[0]} へのルートを開く
                </span>
              </div>
            </div>
            <span className="text-xs font-black text-amber-700 bg-white/80 px-2.5 py-1 rounded-full border border-amber-200/60 shadow-2xs shrink-0">
              案内開始 🗺️
            </span>
          </a>

          {/* If already stamped message with Spot's Characteristic Stamp */}
          {isAlreadyStamped && (
            <div className="p-4 rounded-2xl bg-[#FFF6F8] border-2 border-dashed border-rose-200 flex items-center gap-3.5">
              <div
                className="w-14 h-14 rounded-full border-2 border-rose-400 flex flex-col items-center justify-center p-1 shrink-0 -rotate-6 shadow-sm"
                style={{ backgroundColor: `${spot.stampColor || '#E11D48'}15`, borderColor: spot.stampColor || '#E11D48' }}
              >
                <span className="text-2xl">{spot.stampIcon}</span>
                <span className="text-[8px] font-black line-clamp-1" style={{ color: spot.stampColor }}>{spot.stampShort}</span>
              </div>
              <div className="text-xs space-y-0.5">
                <p className="font-black text-rose-500 flex items-center gap-1.5">
                  <span>{spot.stampName}</span>
                  <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-rose-100 text-rose-600 font-bold">獲得済 ✓</span>
                </p>
                <p className="text-slate-500 font-medium">
                  {t('modalAlreadyEarnedTitle')}
                </p>
                <p className="text-[10px] text-slate-400 font-mono">
                  {t('modalSubmittedAt', { date: new Date(stamp.stampedAt).toLocaleString(localeCode) })}
                </p>
              </div>
            </div>
          )}

          {/* 3 Step Guide */}
          <div className="space-y-3">
            <h4 className="text-xs font-black text-slate-400 tracking-wider">
              {isAlreadyStamped ? t('stepHeaderSubmitted') : t('stepHeaderActive')}
            </h4>

            {/* STEP 1: Copy Hashtags */}
            <div className="p-4 rounded-2xl bg-[#FFF9F6] border border-pink-100 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-rose-500 flex items-center gap-1.5">
                  <span className="w-5 h-5 rounded-full bg-rose-400 text-white flex items-center justify-center text-[11px] font-black">
                    1
                  </span>
                  {t('step1Title')}
                </span>

                <button
                  id="modal-copy-hashtags-btn"
                  type="button"
                  onClick={handleCopyTags}
                  className={`flex items-center gap-1 px-3 py-1 rounded-full text-xs font-black transition-all active:scale-95 ${
                    copied
                      ? 'bg-rose-400 text-white'
                      : 'bg-rose-400 hover:bg-rose-500 text-white shadow-xs'
                  }`}
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                      <span>{t('step1CopyDone')}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>{t('step1CopyAll')}</span>
                    </>
                  )}
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5 pt-1">
                {spot.hashtags.map((tag) => (
                  <span
                    key={tag}
                    className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-white text-rose-400 border border-pink-200/80 shadow-2xs"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            {/* STEP 2: Post to SNS */}
            <div className="p-4 rounded-2xl bg-white border border-pink-100 space-y-2 shadow-2xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-black text-slate-700 flex items-center gap-1.5">
                  <span className="w-5 h-5 rounded-full bg-slate-700 text-white flex items-center justify-center text-[11px] font-black">
                    2
                  </span>
                  {t('step2Title')}
                </span>

                <div className="flex items-center gap-2 shrink-0">
                  <a
                    id="modal-open-instagram-btn"
                    href="https://www.instagram.com/"
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => {
                      navigator.clipboard?.writeText(spot.hashtags.join(' ')).catch(() => {});
                      setCopied(true);
                      sounds.playClick();
                      setTimeout(() => setCopied(false), 2000);
                    }}
                    title={t('openInstagramBtn')}
                    aria-label={t('openInstagramBtn')}
                    className="w-9 h-9 rounded-full bg-[linear-gradient(135deg,#f58529,#dd2a7b,#8134af)] hover:opacity-95 text-white flex items-center justify-center shadow-xs active:scale-95 transition-all"
                  >
                    <Instagram className="w-4 h-4" />
                  </a>

                  <a
                    id="modal-open-x-btn"
                    href={`https://x.com/intent/tweet?text=${encodeURIComponent(
                      `${spot.name.split('（')[0].split('(')[0]} ${spot.hashtags.join(' ')}`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => sounds.playClick()}
                    title={t('openXBtn')}
                    aria-label={t('openXBtn')}
                    className="w-9 h-9 rounded-full bg-slate-900 hover:bg-slate-800 text-white flex items-center justify-center shadow-xs active:scale-95 transition-all"
                  >
                    <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-current" aria-hidden="true">
                      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                    </svg>
                  </a>
                </div>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed font-medium">
                {t('step2Desc')}
              </p>
            </div>

            {/* STEP 3: Take a Photo (Camera Only — GPS Geofence Locked) */}
            <div className="p-4 rounded-2xl bg-white border border-pink-100 space-y-2.5 shadow-2xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-black text-slate-700 flex items-center gap-1.5">
                  <span className={`w-5 h-5 rounded-full text-white flex items-center justify-center text-[11px] font-black ${
                    isAlreadyStamped || isAtSpot ? 'bg-rose-400' : 'bg-slate-400'
                  }`}>
                    3
                  </span>
                  {t('step3Title')}
                </span>

                {!isAlreadyStamped && (
                  isAtSpot && distanceKm !== null ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-black">
                      <MapPin className="w-3 h-3 text-emerald-500" />
                      <span>{t('cameraUnlockedBadge', { distance: formatDistance(distanceKm) })}</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200 text-[10px] font-black">
                      <Lock className="w-3 h-3 text-slate-500" />
                      <span>{CAMERA_UNLOCK_RADIUS_METERS}m 以内限定</span>
                    </span>
                  )
                )}
              </div>

              {/* Hidden mobile native camera fallback */}
              <input
                ref={cameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleCameraFileChange}
                className="hidden"
                id="camera-capture-input"
              />

              {!isAlreadyStamped && !isAtSpot ? (
                <div className="rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/90 p-5 text-center space-y-3">
                  <div className="w-11 h-11 rounded-2xl bg-slate-200/80 text-slate-500 mx-auto flex items-center justify-center">
                    <Lock className="w-5 h-5" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs font-black text-slate-700">
                      {t('cameraLockedTitle')}
                    </p>
                    <p className="text-[11px] text-slate-500 font-medium leading-relaxed">
                      {locationStatus === 'loading'
                        ? t('cameraLockedChecking')
                        : isSimulatedLocation
                          ? t('cameraLockedSimulated')
                          : isRealGps && distanceKm !== null
                            ? t('cameraLockedDistance', {
                                radius: CAMERA_UNLOCK_RADIUS_METERS,
                                distance: formatDistance(distanceKm),
                              })
                            : t('cameraLockedGpsRequired')}
                    </p>
                  </div>
                  <button
                    id="modal-refresh-gps-btn"
                    type="button"
                    onClick={() => {
                      sounds.playClick();
                      setErrorMsg(null);
                      onRefreshLocation();
                    }}
                    disabled={locationStatus === 'loading'}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-rose-500 hover:bg-rose-600 text-white text-xs font-black shadow-xs active:scale-95 transition-all disabled:opacity-60"
                  >
                    <RotateCw className={`w-3.5 h-3.5 ${locationStatus === 'loading' ? 'animate-spin' : ''}`} />
                    <span>{t('cameraCheckLocationBtn')}</span>
                  </button>
                </div>
              ) : isCameraOpen ? (
                <div className="relative rounded-2xl overflow-hidden border-2 border-pink-300 bg-slate-900">
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-56 object-cover"
                  />
                  <div className="p-3 bg-slate-900/90 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={stopCamera}
                      className="px-3 py-1.5 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-bold transition-colors"
                    >
                      {t('cameraCancelBtn')}
                    </button>
                    <button
                      id="camera-shutter-btn"
                      type="button"
                      onClick={handleTakeSnapshot}
                      className="px-5 py-2 rounded-full bg-gradient-to-r from-rose-400 to-pink-500 hover:from-rose-500 hover:to-pink-600 text-white text-xs sm:text-sm font-black shadow-md flex items-center gap-1.5 active:scale-95 transition-all"
                    >
                      <Camera className="w-4 h-4" />
                      <span>{t('cameraSnapBtn')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleSwitchCamera}
                      aria-label={t('cameraSwitchBtn')}
                      className="px-3 py-1.5 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-bold flex items-center gap-1 transition-colors"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>{t('cameraSwitchBtn')}</span>
                    </button>
                  </div>
                </div>
              ) : capturedImage ? (
                <div className="relative rounded-2xl overflow-hidden border-2 border-pink-300 bg-slate-900">
                  <img
                    src={capturedImage}
                    alt="Captured spot photo"
                    className="w-full h-44 object-cover"
                  />
                  <div className="absolute bottom-2 left-2 px-2.5 py-0.5 rounded-full bg-white/95 text-rose-500 text-[10px] font-black backdrop-blur-xs flex items-center gap-1 shadow-xs">
                    <Check className="w-3 h-3 text-rose-500 stroke-[3]" />
                    <span>{t('step3ImageSelected')}</span>
                  </div>
                  {!isAlreadyStamped && isAtSpot && (
                    <button
                      type="button"
                      onClick={() => startCamera()}
                      className="absolute bottom-2 right-2 px-3 py-1 rounded-full bg-white/95 hover:bg-white text-slate-800 font-black text-[11px] shadow-md flex items-center gap-1 active:scale-95 transition-all"
                    >
                      <Camera className="w-3.5 h-3.5 text-rose-500" />
                      <span>{t('step3ChangeImage')}</span>
                    </button>
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => startCamera()}
                  className="w-full border-2 border-dashed border-emerald-300 hover:border-emerald-400 rounded-2xl p-6 text-center bg-emerald-50/40 cursor-pointer transition-colors group"
                >
                  <div className="w-11 h-11 rounded-2xl bg-emerald-100 text-emerald-600 mx-auto flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
                    <Camera className="w-6 h-6" />
                  </div>
                  <p className="text-xs font-black text-slate-700 mb-1">
                    {t('step3TapToUpload')}
                  </p>
                  <p className="text-[10px] text-slate-500 font-medium">
                    {t('step3UploadHint')}
                  </p>
                </button>
              )}

              {errorMsg && (
                <div className="flex items-center gap-1.5 text-rose-500 text-xs font-bold pt-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-pink-100 bg-[#FFFDFC] flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={handleClose}
            className="px-4 py-2 rounded-full text-xs font-bold text-slate-400 hover:text-slate-600 transition-colors"
          >
            {t('close')}
          </button>

          {!isAlreadyStamped && (
            <button
              id="submit-stamp-btn"
              type="button"
              onClick={handleSubmit}
              disabled={isSubmitting || !isAtSpot}
              className="px-5 py-2.5 rounded-full bg-gradient-to-r from-rose-400 via-pink-400 to-amber-300 hover:from-rose-500 hover:to-pink-500 text-white text-xs sm:text-sm font-black shadow-md shadow-pink-200 active:scale-95 transition-all flex items-center gap-2 disabled:opacity-45 disabled:cursor-not-allowed"
            >
              {!isAtSpot ? (
                <Lock className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <span className="text-base select-none">{spot.stampIcon}</span>
              )}
              <span>{isSubmitting ? t('submitting') : `${spot.stampShort} スタンプを捺す♡`}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
