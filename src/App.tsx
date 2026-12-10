/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { MapPin, RotateCw, Sparkles, Map as MapIcon, ExternalLink, ChevronUp, ChevronDown, Palette, Moon, Search, ArrowRight, Camera, BookOpen } from 'lucide-react';
import { Header } from './components/Header';
import { StampCard } from './components/StampCard';
import { SpotCard } from './components/SpotCard';
import { StampModal } from './components/StampModal';
import { TicketView } from './components/TicketView';
import { SpotGuideView } from './components/SpotGuideView';
import { BottomNav } from './components/BottomNav';
import { CelebrationModal } from './components/CelebrationModal';
import { StampSuccessModal } from './components/StampSuccessModal';
import { CodeExportModal } from './components/CodeExportModal';
import { ResetConfirmModal } from './components/ResetConfirmModal';
import { LocationMapPanel } from './components/LocationMapPanel';
import { ThemeModal, DEFAULT_THEME_SETTINGS, THEME_PALETTES } from './components/ThemeModal';
import { SpotSearchBar, matchesSpotSearch } from './components/SpotSearchBar';
import { TutorialOverlay } from './components/TutorialOverlay';
import { LoginScreen } from './components/LoginScreen';
import { InstagramShareModal } from './components/InstagramShareModal';
import { Spot, StampRecord, TicketData, TabType, Coordinates, ThemeSettings } from './types';
import { LanguageProvider, useLanguage } from './context/LanguageContext';
import { getLocalizedSpots } from './i18n/spotsI18n';
import { sounds } from './utils/audio';
import { triggerConfetti } from './utils/confetti';
import {
  calculateDistanceKm,
  DEFAULT_NICHINAN_COORDS,
  formatDistance,
  getNearestSpot,
  reverseGeocodeLocation,
} from './utils/distance';
const STORAGE_STAMPS_KEY = 'nichinan_jr_stamps_v2';
const STORAGE_TICKET_KEY = 'nichinan_jr_ticket_v2';
const STORAGE_THEME_KEY = 'nichinan_kushima_theme_v1';
const STORAGE_TUTORIAL_KEY = 'nichinan_kushima_tutorial_done_v1';
const TOTAL_REQUIRED_STAMPS = 5;

function generateTicketCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let rand = '';
  for (let i = 0; i < 4; i++) {
    rand += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `NIC-1000-${new Date().getFullYear()}-${rand}`;
}

function MainApp() {
  const { lang, t } = useLanguage();
  const [stamps, setStamps] = useState<StampRecord[]>([]);
  const [ticket, setTicket] = useState<TicketData>({
    isUnlocked: false,
    isUsed: false,
    usedAt: null,
    ticketCode: generateTicketCode(),
    issuedAt: new Date().toISOString(),
    amount: 1000,
    rewardTitle: '日南・串間のお店で使える商品券1,000円分',
  });
  const [currentTab, setCurrentTab] = useState<TabType>('home');
  const [modalSpotId, setModalSpotId] = useState<string | null>(null);
  const [justStampedSpot, setJustStampedSpot] = useState<Spot | null>(null);
  const [showCelebration, setShowCelebration] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [showCodeExportModal, setShowCodeExportModal] = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'gourmet' | 'sightseeing' | 'sea'>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [userLocation, setUserLocation] = useState<Coordinates | null>(null);
  const [locationAccuracy, setLocationAccuracy] = useState<number | null>(null);
  const [locationAddress, setLocationAddress] = useState<string | null>(null);
  const [locationStatus, setLocationStatus] = useState<'idle' | 'loading' | 'ready' | 'denied' | 'simulated' | 'custom'>('idle');
  const [sortMode, setSortMode] = useState<'distance' | 'recommend'>('distance');
  const [isMapOpen, setIsMapOpen] = useState<boolean>(true);
  const [themeSettings, setThemeSettings] = useState<ThemeSettings>(DEFAULT_THEME_SETTINGS);
  const [showThemeModal, setShowThemeModal] = useState(false);
  const [guideFocusSpotId, setGuideFocusSpotId] = useState<string | null>(null);
  const [instagramModalState, setInstagramModalState] = useState<{ isOpen: boolean; spot: Spot | null }>({
    isOpen: false,
    spot: null,
  });
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [showTutorial, setShowTutorial] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_TUTORIAL_KEY) !== '1';
    } catch {
      return false;
    }
  });

  const handleCloseTutorial = (dontShowAgain: boolean) => {
    setShowTutorial(false);
    try {
      if (dontShowAgain) {
        localStorage.setItem(STORAGE_TUTORIAL_KEY, '1');
      } else {
        localStorage.removeItem(STORAGE_TUTORIAL_KEY);
      }
    } catch {
      // ignore storage errors
    }
  };

  const localizedSpots = useMemo(() => getLocalizedSpots(lang), [lang]);

  // Request user's real geolocation (with standard-accuracy fallback for desktop/indoor Wi-Fi)
  const requestLocation = () => {
    if (!('geolocation' in navigator)) {
      setLocationStatus('denied');
      return;
    }
    setLocationStatus('loading');
    const onSuccess = (pos: GeolocationPosition) => {
      setUserLocation({
        lat: pos.coords.latitude,
        lng: pos.coords.longitude,
      });
      setLocationAccuracy(Math.round(pos.coords.accuracy));
      setLocationStatus('ready');
      setSortMode('distance');
    };
    navigator.geolocation.getCurrentPosition(
      onSuccess,
      (err) => {
        if (err.code !== err.PERMISSION_DENIED) {
          navigator.geolocation.getCurrentPosition(
            onSuccess,
            (fallbackErr) => {
              console.warn('Geolocation unavailable:', fallbackErr);
              setLocationStatus('denied');
            },
            { enableHighAccuracy: false, timeout: 10000, maximumAge: 120000 }
          );
          return;
        }
        console.warn('Geolocation denied:', err);
        setLocationStatus('denied');
      },
      { enableHighAccuracy: true, timeout: 6000, maximumAge: 60000 }
    );
  };

  // Auto-request location on mount
  useEffect(() => {
    requestLocation();
  }, []);

  // Keep live position updated once geolocation permission is granted
  useEffect(() => {
    if (locationStatus !== 'ready' || !('geolocation' in navigator)) return;
    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        setUserLocation({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
        setLocationAccuracy(Math.round(pos.coords.accuracy));
      },
      () => {
        // ignore transient watch errors once initial fix succeeded
      },
      { enableHighAccuracy: true, maximumAge: 15000, timeout: 15000 }
    );
    return () => {
      navigator.geolocation.clearWatch(watchId);
    };
  }, [locationStatus]);

  // Reverse geocode whenever userLocation or language changes
  useEffect(() => {
    if (!userLocation) {
      setLocationAddress(null);
      return;
    }
    let cancelled = false;
    reverseGeocodeLocation(userLocation.lat, userLocation.lng, lang).then((addr) => {
      if (!cancelled) {
        setLocationAddress(addr);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [userLocation?.lat, userLocation?.lng, lang]);

  // Simulate location in Nichinan City center (Nichinan Station) for testing
  const handleSimulateNichinan = () => {
    sounds.playClick();
    setUserLocation(DEFAULT_NICHINAN_COORDS);
    setLocationAccuracy(null);
    setLocationStatus('simulated');
    setSortMode('distance');
  };

  // Set custom location by tapping map
  const handleSetCustomLocation = (coords: Coordinates) => {
    sounds.playClick();
    setUserLocation(coords);
    setLocationAccuracy(null);
    setLocationStatus('custom');
    setSortMode('distance');
  };

  const nearestSpotInfo = useMemo(() => {
    if (!userLocation) return null;
    return getNearestSpot(userLocation.lat, userLocation.lng, localizedSpots);
  }, [userLocation, localizedSpots]);

  // Calculate distance for each spot based on current user location
  const spotsWithDistance = useMemo<Spot[]>(() => {
    return localizedSpots.map((spot) => {
      if (!userLocation) return spot;
      const distanceKm = calculateDistanceKm(
        userLocation.lat,
        userLocation.lng,
        spot.lat,
        spot.lng
      );
      return {
        ...spot,
        distanceKm,
      };
    });
  }, [localizedSpots, userLocation]);

  // Sort spots: if sortMode is 'distance' and location is set, sort nearest first; otherwise recommended order
  const sortedSpots = useMemo<Spot[]>(() => {
    const list = [...spotsWithDistance];
    if (sortMode === 'distance' && userLocation) {
      return list.sort((a, b) => (a.distanceKm ?? 99999) - (b.distanceKm ?? 99999));
    }
    return list.sort((a, b) => a.recommendedOrder - b.recommendedOrder);
  }, [spotsWithDistance, sortMode, userLocation]);

  const modalSpot = modalSpotId ? sortedSpots.find((s) => s.id === modalSpotId) || null : null;

  // Load persistent data from localStorage
  useEffect(() => {
    try {
      const savedStamps = localStorage.getItem(STORAGE_STAMPS_KEY);
      if (savedStamps) {
        setStamps(JSON.parse(savedStamps));
      }
      const savedTicket = localStorage.getItem(STORAGE_TICKET_KEY);
      if (savedTicket) {
        setTicket(JSON.parse(savedTicket));
      }
      const savedTheme = localStorage.getItem(STORAGE_THEME_KEY);
      if (savedTheme) {
        setThemeSettings({ ...DEFAULT_THEME_SETTINGS, ...JSON.parse(savedTheme) });
      }
    } catch {
      // localStorage fallback
    }
  }, []);

  // Sync theme attributes to <html> so CSS variables apply cleanly across the whole app & modals
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme-color', themeSettings.colorId);
    root.setAttribute('data-bg-tone', themeSettings.bgTone);
    root.setAttribute('data-fill-style', themeSettings.fillStyle);
  }, [themeSettings]);

  const updateThemeSettings = (next: ThemeSettings) => {
    setThemeSettings(next);
    try {
      localStorage.setItem(STORAGE_THEME_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const resetThemeSettings = () => {
    updateThemeSettings(DEFAULT_THEME_SETTINGS);
  };

  // Save changes to localStorage
  const saveStamps = (newStamps: StampRecord[]) => {
    setStamps(newStamps);
    try {
      localStorage.setItem(STORAGE_STAMPS_KEY, JSON.stringify(newStamps));
    } catch {
      // ignore
    }
  };

  const saveTicket = (newTicket: TicketData) => {
    setTicket(newTicket);
    try {
      localStorage.setItem(STORAGE_TICKET_KEY, JSON.stringify(newTicket));
    } catch {
      // ignore
    }
  };

  // Sound toggle
  const handleToggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    sounds.enabled = next;
    if (next) sounds.playClick();
  };

  // Open Reset Confirm Modal
  const handleRequestReset = () => {
    sounds.playClick();
    setShowResetModal(true);
  };

  // Perform actual reset and jump back to home tab
  const handleExecuteReset = () => {
    const newTicket: TicketData = {
      isUnlocked: false,
      isUsed: false,
      usedAt: null,
      ticketCode: generateTicketCode(),
      issuedAt: new Date().toISOString(),
      amount: 1000,
      rewardTitle: '日南・串間のお店で使える商品券1,000円分',
    };
    saveStamps([]);
    saveTicket(newTicket);
    sounds.playStampSound();
    setCurrentTab('home');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Submit stamp logic
  const handleStampSubmit = (spotId: string, photoDataUrl: string) => {
    // Check if already stamped
    if (stamps.some((s) => s.spotId === spotId)) {
      return;
    }

    const spotObj = localizedSpots.find((s) => s.id === spotId) || null;
    const newRecord: StampRecord = {
      spotId,
      stampedAt: new Date().toISOString(),
      photoDataUrl,
    };
    const updatedStamps = [...stamps, newRecord];
    saveStamps(updatedStamps);
    sounds.playStampSound();
    triggerConfetti();

    // Show characteristic stamp animation popup
    if (spotObj) {
      setJustStampedSpot(spotObj);
    }

    // Check if 5th stamp achieved
    if (updatedStamps.length === TOTAL_REQUIRED_STAMPS && !ticket.isUnlocked) {
      const unlockedTicket: TicketData = {
        ...ticket,
        isUnlocked: true,
        issuedAt: new Date().toISOString(),
      };
      saveTicket(unlockedTicket);
      sounds.playFanfare();
    }
  };

  // Quick demo test helper: adds next available spot stamp
  const handleQuickDemoAdd = () => {
    const unstamped = sortedSpots.find(
      (spot) => !stamps.some((st) => st.spotId === spot.id)
    );
    if (unstamped) {
      handleStampSubmit(unstamped.id, unstamped.imageUrl);
    }
  };

  // Confirm use ticket
  const handleConfirmUseTicket = () => {
    const usedTicket: TicketData = {
      ...ticket,
      isUsed: true,
      usedAt: new Date().toISOString(),
    };
    saveTicket(usedTicket);
  };

  const stampSection = (
    <StampCard
      key="stamp-section"
      stamps={stamps}
      spots={sortedSpots}
      totalRequired={TOTAL_REQUIRED_STAMPS}
      onNavigateTicket={() => setCurrentTab('ticket')}
      onSelectSpot={(spot) => setModalSpotId(spot.id)}
      onQuickDemoAdd={handleQuickDemoAdd}
      onOpenInstagram={() => setInstagramModalState({ isOpen: true, spot: null })}
    />
  );

  const filteredHomeSpots = useMemo(() => {
    return sortedSpots.filter((spot) => {
      if (!matchesSpotSearch(spot, searchQuery)) return false;
      if (selectedCategory === 'all') return true;
      if (selectedCategory === 'gourmet') {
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
      if (selectedCategory === 'sightseeing') {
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
      if (selectedCategory === 'sea') {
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
  }, [sortedSpots, searchQuery, selectedCategory]);

  const searchSection = (
    <div id="tour-search-section" key="search-section" className="rounded-[24px]">
      <SpotSearchBar
        id="home-spot-search"
        value={searchQuery}
        onChange={setSearchQuery}
        resultCount={filteredHomeSpots.length}
      />
    </div>
  );

  const mapSection = (
    <div id="tour-map-section" key="map-section" className="p-3.5 sm:p-4 rounded-2xl bg-white border border-pink-100 shadow-2xs space-y-3">
      <div className="flex flex-col sm:flex-row items-center justify-between gap-2.5 text-center sm:text-left">
        <div className="flex items-center justify-center sm:justify-start gap-1.5 text-sm font-bold text-slate-800">
          <MapPin className="w-4 h-4 text-rose-500 fill-rose-100 shrink-0" />
          {locationStatus === 'loading' && (
            <span className="text-slate-600 animate-pulse">{t('locationStatusLocating')}</span>
          )}
          {locationStatus === 'ready' && (
            <span className="text-rose-600 flex items-center gap-1.5">
              <span>{t('locationStatusActive')}</span>
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping inline-block" />
            </span>
          )}
          {locationStatus === 'simulated' && (
            <span className="text-rose-600 font-bold">{t('locationStatusSimulated')}</span>
          )}
          {locationStatus === 'custom' && (
            <span className="text-rose-600 font-bold">{t('locationSimulatedCustom')}</span>
          )}
          {(locationStatus === 'denied' || locationStatus === 'idle') && (
            <span className="text-slate-600 font-bold">{t('locationStatusDenied')}</span>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-center sm:justify-end gap-2 w-full sm:w-auto shrink-0">
          {/* Toggle: Nearest First vs Recommended */}
          <div className="flex items-center p-0.5 rounded-xl bg-pink-50/80 border border-pink-100 text-xs font-bold">
            <button
              type="button"
              onClick={() => {
                sounds.playClick();
                if (!userLocation) requestLocation();
                setSortMode('distance');
              }}
              className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1 whitespace-nowrap ${
                sortMode === 'distance'
                  ? 'bg-rose-500 text-white shadow-2xs'
                  : 'text-slate-700 hover:text-slate-900'
              }`}
            >
              <MapPin className="w-3.5 h-3.5 shrink-0" />
              <span>{t('sortModeDistance')}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                sounds.playClick();
                setSortMode('recommend');
              }}
              className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1 whitespace-nowrap ${
                sortMode === 'recommend'
                  ? 'bg-rose-500 text-white shadow-2xs'
                  : 'text-slate-700 hover:text-slate-900'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>{t('sortModeRecommend')}</span>
            </button>
          </div>

          {/* Location Action buttons */}
          {locationStatus === 'ready' ? (
            <button
              type="button"
              onClick={() => {
                sounds.playClick();
                requestLocation();
              }}
              title={t('refreshLocationBtn')}
              className="p-2 rounded-xl text-slate-600 hover:text-rose-500 hover:bg-pink-50 transition-colors"
            >
              <RotateCw className="w-4 h-4" />
            </button>
          ) : (
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              <button
                type="button"
                onClick={requestLocation}
                className="px-3 py-1.5 rounded-lg text-xs font-bold bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 active:scale-95 transition-all whitespace-nowrap"
              >
                {t('refreshLocationBtn')}
              </button>
              <button
                type="button"
                onClick={handleSimulateNichinan}
                className="px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 active:scale-95 transition-all whitespace-nowrap"
              >
                {t('simulateNichinanBtn')}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Current Location Details Card (Where You Are) */}
      {userLocation ? (
        <div className="p-3.5 rounded-xl bg-gradient-to-r from-blue-50/80 via-pink-50/40 to-amber-50/50 border border-blue-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">
          <div className="space-y-1.5 min-w-0 w-full sm:w-auto flex flex-col items-center sm:items-start">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-600 text-white shrink-0 whitespace-nowrap">
                {t('currentLocationLabel')}
              </span>
              <span className="text-sm font-bold text-slate-800 leading-snug break-words">
                {locationAddress ||
                  (nearestSpotInfo
                    ? t('nearestSpotHint', {
                        spot: nearestSpotInfo.spot.name,
                        distance: formatDistance(nearestSpotInfo.distanceKm),
                      })
                    : `${userLocation.lat.toFixed(4)}, ${userLocation.lng.toFixed(4)}`)}
              </span>
            </div>
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 text-xs text-slate-600 font-medium">
              {locationAddress && nearestSpotInfo && (
                <span className="text-rose-600 font-semibold tabular-nums">
                  {t('nearestSpotHint', {
                    spot: nearestSpotInfo.spot.name,
                    distance: formatDistance(nearestSpotInfo.distanceKm),
                  })}
                </span>
              )}
              <span className="text-xs text-slate-500 font-mono tabular-nums">
                ({userLocation.lat.toFixed(4)}, {userLocation.lng.toFixed(4)})
              </span>
              {locationAccuracy !== null && locationStatus === 'ready' && (
                <span className="px-2 py-0.5 rounded-md bg-white/90 border border-blue-100 text-xs text-blue-700 font-semibold tabular-nums">
                  {t('accuracyLabel', { meters: locationAccuracy })}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center sm:justify-end gap-2 w-full sm:w-auto shrink-0">
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${userLocation.lat},${userLocation.lng}`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 rounded-xl bg-white hover:bg-blue-50 text-blue-700 border border-blue-200 text-xs font-bold flex items-center gap-1.5 shadow-2xs active:scale-95 transition-all whitespace-nowrap"
            >
              <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              <span>{t('openCurrentInGoogleMaps')}</span>
            </a>
            <button
              type="button"
              onClick={() => {
                sounds.playClick();
                setIsMapOpen((prev) => !prev);
              }}
              className="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 text-xs font-bold flex items-center gap-1.5 active:scale-95 transition-all whitespace-nowrap"
            >
              <MapIcon className="w-3.5 h-3.5 shrink-0" />
              <span>{isMapOpen ? t('toggleMapHide') : t('toggleMapShow')}</span>
              {isMapOpen ? <ChevronUp className="w-3.5 h-3.5 shrink-0" /> : <ChevronDown className="w-3.5 h-3.5 shrink-0" />}
            </button>
          </div>
        </div>
      ) : (
        <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200/70 flex flex-col sm:flex-row items-center justify-between gap-2.5 text-center sm:text-left text-sm text-amber-900">
          <span className="font-medium leading-relaxed">{t('locationDeniedMapHint')}</span>
          <button
            type="button"
            onClick={() => {
              sounds.playClick();
              setIsMapOpen((prev) => !prev);
            }}
            className="px-3 py-1.5 rounded-xl bg-white hover:bg-amber-100 text-amber-900 border border-amber-200 text-xs font-bold flex items-center gap-1.5 shrink-0 self-center sm:self-auto whitespace-nowrap"
          >
            <MapIcon className="w-3.5 h-3.5 shrink-0" />
            <span>{isMapOpen ? t('toggleMapHide') : t('toggleMapShow')}</span>
          </button>
        </div>
      )}

      {/* Interactive Location & Spots Map */}
      {isMapOpen && (
        <LocationMapPanel
          userLocation={userLocation}
          accuracyMeters={locationAccuracy}
          spots={filteredHomeSpots}
          stamps={stamps}
          onSelectSpotModal={(targetSpot) => setModalSpotId(targetSpot.id)}
          onSetCustomLocation={handleSetCustomLocation}
        />
      )}
    </div>
  );

  const spotsSection = (
    <div id="tour-spots-section" key="spots-section" className="space-y-4 rounded-2xl">
      {/* Spots list section header with inline layout switcher + category filters */}
      <div className="space-y-3 pt-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-6 rounded-full bg-gradient-to-b from-rose-400 to-pink-400" />
            <h3 className="font-black text-slate-800 text-lg sm:text-xl leading-snug">
              {t('spotsListTitle', { count: sortedSpots.length })}
            </h3>
          </div>
          <span className="text-sm text-rose-500 font-bold tabular-nums whitespace-nowrap">
            {t('stampsAcquired', { count: stamps.length, total: sortedSpots.length })}
          </span>
        </div>

        {/* Category Filter Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 text-sm no-scrollbar">
          <button
            onClick={() => {
              sounds.playClick();
              setSelectedCategory('all');
            }}
            className={`px-4 py-1.5 rounded-full font-bold transition-all shrink-0 whitespace-nowrap ${
              selectedCategory === 'all'
                ? 'bg-rose-400 text-white shadow-xs'
                : 'bg-white text-slate-600 border border-pink-100 hover:bg-pink-50'
            }`}
          >
            {t('categoryAll', { count: sortedSpots.length })}
          </button>
          <button
            onClick={() => {
              sounds.playClick();
              setSelectedCategory('gourmet');
            }}
            className={`px-4 py-1.5 rounded-full font-bold transition-all shrink-0 flex items-center gap-1 whitespace-nowrap ${
              selectedCategory === 'gourmet'
                ? 'bg-rose-400 text-white shadow-xs'
                : 'bg-white text-slate-600 border border-pink-100 hover:bg-pink-50'
            }`}
          >
            {t('categoryGourmet')}
          </button>
          <button
            onClick={() => {
              sounds.playClick();
              setSelectedCategory('sightseeing');
            }}
            className={`px-4 py-1.5 rounded-full font-bold transition-all shrink-0 flex items-center gap-1 whitespace-nowrap ${
              selectedCategory === 'sightseeing'
                ? 'bg-rose-400 text-white shadow-xs'
                : 'bg-white text-slate-600 border border-pink-100 hover:bg-pink-50'
            }`}
          >
            {t('categorySightseeing')}
          </button>
          <button
            onClick={() => {
              sounds.playClick();
              setSelectedCategory('sea');
            }}
            className={`px-4 py-1.5 rounded-full font-bold transition-all shrink-0 flex items-center gap-1 whitespace-nowrap ${
              selectedCategory === 'sea'
                ? 'bg-rose-400 text-white shadow-xs'
                : 'bg-white text-slate-600 border border-pink-100 hover:bg-pink-50'
            }`}
          >
            {t('categorySea')}
          </button>
        </div>
      </div>

      {/* List of Spot Cards filtered */}
      <div className="space-y-4">
        {filteredHomeSpots.length === 0 ? (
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
                sounds.playClick();
                setSearchQuery('');
                setSelectedCategory('all');
              }}
              className="px-4 py-2 rounded-full bg-rose-400 hover:bg-rose-500 text-white text-sm font-bold shadow-xs transition-all active:scale-95"
            >
              {t('searchResetFilterBtn')}
            </button>
          </div>
        ) : (
          filteredHomeSpots.map((spot) => {
            const stamp = stamps.find((s) => s.spotId === spot.id);
            return (
              <SpotCard
                key={spot.id}
                spot={spot}
                stamp={stamp}
                onOpenModal={(targetSpot) => setModalSpotId(targetSpot.id)}
                onOpenGuide={(targetSpot) => {
                  sounds.playClick();
                  setGuideFocusSpotId(targetSpot.id);
                  setCurrentTab('guide');
                }}
                onOpenInstagram={(targetSpot) =>
                  setInstagramModalState({ isOpen: true, spot: targetSpot })
                }
              />
            );
          })
        )}
      </div>
    </div>
  );

  if (!isAuthenticated) {
    return (
      <div
        data-theme-color={themeSettings.colorId}
        data-bg-tone={themeSettings.bgTone}
        data-fill-style={themeSettings.fillStyle}
      >
        <LoginScreen
          onAuthenticated={() => setIsAuthenticated(true)}
          onResetAllData={handleExecuteReset}
        />
      </div>
    );
  }

  return (
    <div
      data-theme-color={themeSettings.colorId}
      data-bg-tone={themeSettings.bgTone}
      data-fill-style={themeSettings.fillStyle}
      className="min-h-screen flex flex-col theme-app-bg text-slate-700 transition-colors duration-200"
    >
      {/* App Header */}
      <Header
        stampCount={stamps.length}
        totalRequired={TOTAL_REQUIRED_STAMPS}
        onReset={handleRequestReset}
        soundEnabled={soundEnabled}
        onToggleSound={handleToggleSound}
        onOpenTicket={() => setCurrentTab('ticket')}
        onOpenCodeExport={() => setShowCodeExportModal(true)}
        onOpenTutorial={() => setShowTutorial(true)}
        onLogout={() => {
          setModalSpotId(null);
          setIsAuthenticated(false);
        }}
      />

      {/* Main Container */}
      <main className="flex-1 max-w-2xl w-full mx-auto px-3.5 sm:px-4 pt-4 pb-28 space-y-5">
        {/* Top Color & Mood Bar */}
        <div id="tour-theme-bar" className="p-2 sm:px-3 rounded-2xl bg-white border border-pink-100 shadow-2xs flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5 px-0.5">
            {THEME_PALETTES.map((palette) => {
              const active = themeSettings.colorId === palette.id;
              return (
                <button
                  key={palette.id}
                  id={`quick-color-${palette.id}`}
                  type="button"
                  onClick={() => {
                    sounds.playClick();
                    updateThemeSettings({ ...themeSettings, colorId: palette.id });
                  }}
                  title={t(palette.labelKey)}
                  aria-label={t(palette.labelKey)}
                  className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition-all ${
                    active
                      ? 'ring-2 ring-offset-2 ring-rose-500 scale-105'
                      : 'hover:scale-110 opacity-85 hover:opacity-100'
                  }`}
                >
                  <span className={`w-6 h-6 rounded-full ${palette.swatchClass} ring-1 ring-black/15 shadow-2xs`} />
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5 shrink-0 ml-auto">
            <span className="hidden sm:inline-block px-2.5 py-1 rounded-full bg-rose-50 text-rose-600 border border-rose-200 text-xs font-bold whitespace-nowrap">
              {t(
                THEME_PALETTES.find((p) => p.id === themeSettings.colorId)?.labelKey ||
                  'themeColorSakura'
              )}
            </span>
            <button
              id="quick-bg-night-toggle"
              type="button"
              onClick={() => {
                sounds.playClick();
                updateThemeSettings({
                  ...themeSettings,
                  bgTone: themeSettings.bgTone === 'night' ? 'pastel' : 'night',
                });
              }}
              title={t('themeBgNight')}
              aria-label={t('themeBgNight')}
              aria-pressed={themeSettings.bgTone === 'night'}
              className={`h-9 px-3 rounded-xl border flex items-center gap-1.5 text-xs sm:text-sm font-bold transition-all active:scale-95 shrink-0 whitespace-nowrap ${
                themeSettings.bgTone === 'night'
                  ? 'bg-indigo-950 border-indigo-400/50 text-amber-300 shadow-xs'
                  : 'bg-pink-50/70 border-pink-100 text-slate-700 hover:text-rose-500'
              }`}
            >
              <Moon
                className={`w-4 h-4 shrink-0 ${
                  themeSettings.bgTone === 'night' ? 'text-amber-300 fill-amber-300' : ''
                }`}
              />
              <span>{t('themeBgNight')}</span>
            </button>

            <button
              id="open-theme-customizer-btn"
              type="button"
              onClick={() => {
                sounds.playClick();
                setShowThemeModal(true);
              }}
              className="h-9 px-3 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 text-xs sm:text-sm font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 active:scale-95 transition-all"
            >
              <Palette className="w-4 h-4 shrink-0" />
              <span>{t('themeBtn')}</span>
            </button>
          </div>
        </div>

        {/* Prominent Tutorial Entry Banner (always easy to find) */}
        <button
          id="main-tutorial-banner-btn"
          type="button"
          onClick={() => {
            sounds.playClick();
            setShowTutorial(true);
          }}
          className="w-full p-3.5 sm:px-4 rounded-2xl bg-gradient-to-r from-amber-50 via-pink-50 to-rose-50 hover:from-amber-100/80 hover:to-rose-100/80 border-2 border-rose-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 text-left transition-all active:scale-[0.99] group"
        >
          <div className="flex items-start sm:items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-gradient-to-br from-rose-400 to-amber-400 text-white flex items-center justify-center shrink-0 shadow-xs group-hover:scale-105 transition-transform mt-0.5 sm:mt-0">
              <BookOpen className="w-5 h-5" />
            </span>
            <div className="min-w-0 space-y-0.5">
              <p className="text-[15px] sm:text-base font-bold text-slate-800 leading-snug">
                {t('tutorialBannerTitle')}
              </p>
              <p className="text-xs sm:text-sm text-slate-600 font-medium leading-relaxed">
                {t('tutorialBannerSub')}
              </p>
            </div>
          </div>
          <span className="self-end sm:self-auto px-3.5 py-2 rounded-full bg-rose-500 group-hover:bg-rose-600 text-white text-xs sm:text-sm font-bold flex items-center gap-1 shrink-0 shadow-2xs whitespace-nowrap transition-colors">
            <span>{t('tutorialBannerCta')}</span>
            <ArrowRight className="w-4 h-4" />
          </span>
        </button>

        {/* TAB 1: SPOTS & MAP */}
        {currentTab === 'home' && (
          <div className="space-y-5 animate-in fade-in duration-300">
            {searchSection}
            {mapSection}
            {spotsSection}
          </div>
        )}

        {/* TAB 2: STAMP BOOK */}
        {currentTab === 'stampbook' && (
          <div className="space-y-5 animate-in fade-in duration-300">
            {stampSection}

            {/* Collected Stamp Memories / Quick Go to Spots */}
            <div className="bg-white/95 rounded-[28px] p-4 sm:p-5 border-2 border-pink-100 shadow-xs space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-black text-slate-800 text-base sm:text-lg flex items-center gap-2">
                  <Camera className="w-4 h-4 text-rose-500 shrink-0" />
                  <span>{t('stampBookAlbumTitle')}</span>
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    sounds.playClick();
                    setCurrentTab('home');
                  }}
                  className="px-3.5 py-1.5 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 text-xs sm:text-sm font-bold flex items-center gap-1 shrink-0 active:scale-95 transition-all whitespace-nowrap"
                >
                  <span>{t('stampBookGoSpotsBtn')}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {stamps.length === 0 ? (
                <div className="rounded-2xl border-2 border-dashed border-pink-200 bg-[#FFFDFC] p-6 text-center space-y-3">
                  <p className="text-sm text-slate-600 font-medium leading-relaxed">
                    {t('stampBookEmptyHint')}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      sounds.playClick();
                      setCurrentTab('home');
                    }}
                    className="px-4 py-2.5 rounded-full bg-gradient-to-r from-rose-400 to-pink-500 text-white text-sm font-bold shadow-sm inline-flex items-center gap-1.5 active:scale-95 transition-all whitespace-nowrap"
                  >
                    <span>{t('stampBookGoSpotsBtn')}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {stamps.map((stamp) => {
                    const spot = sortedSpots.find((s) => s.id === stamp.spotId);
                    if (!spot) return null;
                    return (
                      <button
                        key={stamp.spotId}
                        type="button"
                        onClick={() => {
                          sounds.playClick();
                          setModalSpotId(spot.id);
                        }}
                        className="text-left rounded-2xl overflow-hidden border border-pink-100 bg-white hover:border-rose-300 shadow-2xs transition-all active:scale-98 flex flex-col"
                      >
                        <div className="relative h-32 w-full bg-slate-100">
                          <img
                            src={stamp.photoDataUrl || spot.imageUrl}
                            alt={spot.name}
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute top-2 left-2 px-2.5 py-0.5 rounded-full bg-white/95 text-rose-500 text-xs font-bold shadow-2xs flex items-center gap-1">
                            <span>{spot.stampIcon}</span>
                            <span>{spot.stampShort}</span>
                          </div>
                        </div>
                        <div className="p-3 space-y-0.5">
                          <p className="font-bold text-sm text-slate-800 line-clamp-1">{spot.name}</p>
                          <p className="text-xs text-slate-500 font-mono tabular-nums">
                            {new Date(stamp.stampedAt).toLocaleString()}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: TICKET */}
        {currentTab === 'ticket' && (
          <TicketView
            stampCount={stamps.length}
            totalRequired={TOTAL_REQUIRED_STAMPS}
            ticket={ticket}
            onConfirmUseTicket={handleConfirmUseTicket}
            onNavigateHome={() => setCurrentTab('home')}
            onReset={handleRequestReset}
          />
        )}

        {/* TAB 3: SPOT GUIDE */}
        {currentTab === 'guide' && (
          <SpotGuideView
            spots={sortedSpots}
            stamps={stamps}
            onSelectSpotToStamp={(spot) => {
              setCurrentTab('home');
              setModalSpotId(spot.id);
            }}
            focusSpotId={guideFocusSpotId}
            onClearFocusSpot={() => setGuideFocusSpotId(null)}
            onOpenInstagram={(targetSpot) =>
              setInstagramModalState({ isOpen: true, spot: targetSpot })
            }
          />
        )}
      </main>

      {/* Stamp Submission Modal */}
      {modalSpot && (
        <StampModal
          spot={modalSpot}
          stamp={stamps.find((s) => s.spotId === modalSpot.id)}
          userLocation={userLocation}
          locationStatus={locationStatus}
          onRefreshLocation={requestLocation}
          onClose={() => setModalSpotId(null)}
          onSubmitStamp={handleStampSubmit}
          onOpenInstagram={(targetSpot) =>
            setInstagramModalState({ isOpen: true, spot: targetSpot })
          }
        />
      )}

      {/* Spot Characteristic Stamp Animation Pop-up */}
      {justStampedSpot && (
        <StampSuccessModal
          spot={justStampedSpot}
          totalStamps={stamps.length}
          totalRequired={TOTAL_REQUIRED_STAMPS}
          onClose={() => {
            setJustStampedSpot(null);
            if (stamps.length >= TOTAL_REQUIRED_STAMPS && !ticket.isUsed) {
              setShowCelebration(true);
            }
          }}
          onGoToTicket={() => {
            setJustStampedSpot(null);
            setCurrentTab('ticket');
          }}
          onGoToStampBook={() => {
            setJustStampedSpot(null);
            setCurrentTab('stampbook');
          }}
        />
      )}

      {/* 5-Stamp Celebration Modal */}
      {showCelebration && (
        <CelebrationModal
          onGoToTicket={() => {
            setShowCelebration(false);
            setCurrentTab('ticket');
          }}
          onClose={() => setShowCelebration(false)}
        />
      )}

      {/* Code Export Modal (Standalone Single HTML) */}
      {showCodeExportModal && (
        <CodeExportModal onClose={() => setShowCodeExportModal(false)} />
      )}

      {/* Reset Confirmation Modal */}
      <ResetConfirmModal
        isOpen={showResetModal}
        onClose={() => setShowResetModal(false)}
        onConfirm={handleExecuteReset}
      />

      {/* Theme Color Selector Modal */}
      {showThemeModal && (
        <ThemeModal
          settings={themeSettings}
          onUpdate={updateThemeSettings}
          onReset={resetThemeSettings}
          onClose={() => setShowThemeModal(false)}
        />
      )}

      {/* Interactive Tutorial Mode Overlay */}
      <TutorialOverlay
        isOpen={showTutorial}
        onClose={handleCloseTutorial}
        onChangeTab={(tab) => setCurrentTab(tab)}
        onEnsureMapOpen={() => setIsMapOpen(true)}
      />

      {/* Instagram Share & Launch Helper Modal */}
      {instagramModalState.isOpen && (
        <InstagramShareModal
          spot={instagramModalState.spot}
          onClose={() => setInstagramModalState({ isOpen: false, spot: null })}
        />
      )}

      {/* Bottom Navigation */}
      <BottomNav
        currentTab={currentTab}
        onTabChange={setCurrentTab}
        ticketUnlocked={ticket.isUnlocked || stamps.length >= TOTAL_REQUIRED_STAMPS}
        ticketUsed={ticket.isUsed}
        stampCount={stamps.length}
        totalRequired={TOTAL_REQUIRED_STAMPS}
      />
    </div>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <MainApp />
    </LanguageProvider>
  );
}
