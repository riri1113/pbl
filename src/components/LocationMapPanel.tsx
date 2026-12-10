import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Crosshair, Maximize2, MapPin, Navigation, Sparkles, X } from 'lucide-react';
import { Coordinates, Spot, StampRecord } from '../types';
import { useLanguage } from '../context/LanguageContext';
import { DEFAULT_NICHINAN_COORDS, formatDistance } from '../utils/distance';

interface LocationMapPanelProps {
  userLocation: Coordinates | null;
  accuracyMeters: number | null;
  spots: Spot[];
  stamps: StampRecord[];
  onSelectSpotModal: (spot: Spot) => void;
  onSetCustomLocation: (coords: Coordinates) => void;
}

export const LocationMapPanel: React.FC<LocationMapPanelProps> = ({
  userLocation,
  accuracyMeters,
  spots,
  stamps,
  onSelectSpotModal,
  onSetCustomLocation,
}) => {
  const { t } = useLanguage();
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const userLayerRef = useRef<L.LayerGroup | null>(null);
  const spotsLayerRef = useRef<L.LayerGroup | null>(null);
  const hasCenteredInitialRef = useRef(false);

  const [selectedSpotId, setSelectedSpotId] = useState<string | null>(null);
  const [isPickingMode, setIsPickingMode] = useState(false);
  const isPickingModeRef = useRef(false);
  const onSetCustomLocationRef = useRef(onSetCustomLocation);

  useEffect(() => {
    isPickingModeRef.current = isPickingMode;
  }, [isPickingMode]);

  useEffect(() => {
    onSetCustomLocationRef.current = onSetCustomLocation;
  }, [onSetCustomLocation]);

  const selectedSpot = selectedSpotId
    ? spots.find((s) => s.id === selectedSpotId) || null
    : null;

  // Initialize Leaflet map once
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const initialCenter = userLocation || DEFAULT_NICHINAN_COORDS;
    const map = L.map(mapContainerRef.current, {
      center: [initialCenter.lat, initialCenter.lng],
      zoom: userLocation ? 13 : 11,
      zoomControl: false,
    });

    L.control.zoom({ position: 'topleft' }).addTo(map);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    userLayerRef.current = L.layerGroup().addTo(map);
    spotsLayerRef.current = L.layerGroup().addTo(map);

    map.on('click', (e: L.LeafletMouseEvent) => {
      if (isPickingModeRef.current) {
        onSetCustomLocationRef.current({
          lat: Number(e.latlng.lat.toFixed(6)),
          lng: Number(e.latlng.lng.toFixed(6)),
        });
        setIsPickingMode(false);
      } else {
        setSelectedSpotId(null);
      }
    });

    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      userLayerRef.current = null;
      spotsLayerRef.current = null;
      hasCenteredInitialRef.current = false;
    };
  }, []);

  // Update user current location marker & accuracy circle
  useEffect(() => {
    const map = mapInstanceRef.current;
    const layer = userLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();

    if (userLocation) {
      if (accuracyMeters && accuracyMeters > 0 && accuracyMeters < 5000) {
        L.circle([userLocation.lat, userLocation.lng], {
          radius: accuracyMeters,
          color: '#3b82f6',
          fillColor: '#60a5fa',
          fillOpacity: 0.16,
          weight: 1.5,
        }).addTo(layer);
      }

      const userIcon = L.divIcon({
        className: 'nichinan-user-pin',
        html: `
          <div class="relative flex flex-col items-center -translate-x-1/2 -translate-y-1/2">
            <span class="px-2 py-0.5 mb-1 rounded-full bg-blue-600 text-white text-[10px] font-black shadow-md whitespace-nowrap border border-white">
              ${t('currentLocationPin')}
            </span>
            <div class="relative flex items-center justify-center w-6 h-6">
              <span class="absolute w-6 h-6 rounded-full bg-blue-400 opacity-60 animate-ping"></span>
              <span class="relative w-4 h-4 rounded-full bg-blue-600 border-2 border-white shadow-md"></span>
            </div>
          </div>
        `,
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      });

      L.marker([userLocation.lat, userLocation.lng], {
        icon: userIcon,
        zIndexOffset: 1000,
      }).addTo(layer);

      if (!hasCenteredInitialRef.current) {
        map.setView([userLocation.lat, userLocation.lng], 13, { animate: true });
        hasCenteredInitialRef.current = true;
      }
    }
  }, [userLocation, accuracyMeters, t]);

  // Update spot pins
  useEffect(() => {
    const map = mapInstanceRef.current;
    const layer = spotsLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();

    spots.forEach((spot) => {
      const isStamped = stamps.some((s) => s.spotId === spot.id);
      const isSelected = spot.id === selectedSpotId;

      const pinClass = isSelected
        ? 'bg-rose-500 text-white border-white scale-125 shadow-lg'
        : isStamped
          ? 'bg-pink-100 text-rose-600 border-rose-400 shadow-md'
          : 'bg-white text-slate-700 border-pink-300 shadow-sm hover:scale-110';

      const spotIcon = L.divIcon({
        className: 'nichinan-spot-pin',
        html: `
          <div class="flex flex-col items-center -translate-x-1/2 -translate-y-1/2 cursor-pointer">
            <div class="w-8 h-8 rounded-full border-2 flex items-center justify-center text-base transition-transform ${pinClass}">
              <span>${spot.stampIcon}</span>
            </div>
          </div>
        `,
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      });

      const marker = L.marker([spot.lat, spot.lng], {
        icon: spotIcon,
        zIndexOffset: isSelected ? 900 : 100,
      }).addTo(layer);

      marker.on('click', (e) => {
        L.DomEvent.stopPropagation(e);
        setSelectedSpotId(spot.id);
        map.panTo([spot.lat, spot.lng], { animate: true });
      });
    });
  }, [spots, stamps, selectedSpotId]);

  const handleRecenter = () => {
    const map = mapInstanceRef.current;
    if (!map) return;
    const target = userLocation || DEFAULT_NICHINAN_COORDS;
    map.setView([target.lat, target.lng], 14, { animate: true });
  };

  const handleFitAll = () => {
    const map = mapInstanceRef.current;
    if (!map || spots.length === 0) return;
    const points: [number, number][] = spots.map((s) => [s.lat, s.lng]);
    if (userLocation) {
      points.push([userLocation.lat, userLocation.lng]);
    }
    const bounds = L.latLngBounds(points);
    map.fitBounds(bounds, { padding: [28, 28], maxZoom: 13 });
  };

  const selectedDestinationQuery = selectedSpot
    ? selectedSpot.mapQuery || `${selectedSpot.name} 日南市`
    : '';
  const selectedGoogleMapUrl = selectedSpot
    ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(selectedDestinationQuery)}`
    : '#';

  return (
    <div className="space-y-2 pt-1">
      {/* Static Map Controls Bar (centered on mobile) */}
      <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
        {userLocation && (
          <button
            type="button"
            onClick={handleRecenter}
            className="px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-xs font-bold flex items-center gap-1.5 active:scale-95 transition-all whitespace-nowrap"
          >
            <Crosshair className="w-3.5 h-3.5 shrink-0" />
            <span>{t('recenterLocation')}</span>
          </button>
        )}
        <button
          type="button"
          onClick={handleFitAll}
          className="px-3 py-1.5 rounded-xl bg-white hover:bg-pink-50 text-slate-700 border border-pink-200 text-xs font-bold flex items-center gap-1.5 active:scale-95 transition-all whitespace-nowrap"
        >
          <Maximize2 className="w-3.5 h-3.5 text-rose-500 shrink-0" />
          <span>{t('fitAllSpots')}</span>
        </button>
        <button
          type="button"
          onClick={() => setIsPickingMode((prev) => !prev)}
          className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 active:scale-95 transition-all whitespace-nowrap ${
            isPickingMode
              ? 'bg-rose-500 text-white border-rose-500'
              : 'bg-white hover:bg-rose-50 text-slate-700 border-pink-200'
          }`}
        >
          <MapPin className="w-3.5 h-3.5 shrink-0" />
          <span>{t('pickOnMapStart')}</span>
        </button>
      </div>

      {/* Picking Mode Hint */}
      {isPickingMode && (
        <div className="px-3 py-2 rounded-xl bg-rose-500 text-white text-xs font-bold flex items-center justify-center sm:justify-start gap-1.5">
          <MapPin className="w-4 h-4 shrink-0" />
          <span>{t('pickOnMapActive')}</span>
        </div>
      )}

      <div
        className={`relative isolate h-64 sm:h-72 w-full rounded-2xl overflow-hidden border-2 transition-colors ${
          isPickingMode ? 'border-rose-400 cursor-crosshair' : 'border-pink-100'
        }`}
      >
        <div ref={mapContainerRef} className="w-full h-full z-0" />

        {/* Selected Spot Quick Card Overlay */}
        {selectedSpot && (
          <div className="absolute bottom-2.5 left-2.5 right-2.5 z-[500] bg-white/95 backdrop-blur-md rounded-2xl p-3 border-2 border-pink-200 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <img
                src={selectedSpot.imageUrl}
                alt={selectedSpot.name}
                className="w-11 h-11 rounded-xl object-cover shrink-0 border border-pink-100"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1 text-sm font-bold text-slate-800">
                  <span className="shrink-0">{selectedSpot.stampIcon}</span>
                  <span className="truncate">{selectedSpot.name}</span>
                </div>
                <div className="flex items-center gap-2 mt-0.5">
                  {selectedSpot.distanceKm !== undefined && (
                    <span className="text-xs font-bold tabular-nums text-rose-500">
                      {t('distanceFromCurrent', {
                        distance: formatDistance(selectedSpot.distanceKm),
                      })}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-1.5 shrink-0">
              <a
                href={selectedGoogleMapUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-xs font-bold flex items-center gap-1 whitespace-nowrap"
              >
                <Navigation className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                <span>{t('goThereBtn')}</span>
              </a>
              <button
                type="button"
                onClick={() => onSelectSpotModal(selectedSpot)}
                className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-rose-400 to-pink-500 text-white text-xs font-bold flex items-center gap-1 whitespace-nowrap"
              >
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>{t('submitSnsBtnShort')}</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedSpotId(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-700"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
