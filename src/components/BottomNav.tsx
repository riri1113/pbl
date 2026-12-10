import React from 'react';
import { MapPin, Award, ShoppingBag, Compass } from 'lucide-react';
import { TabType } from '../types';
import { useLanguage } from '../context/LanguageContext';
import { sounds } from '../utils/audio';

interface BottomNavProps {
  currentTab: TabType;
  onTabChange: (tab: TabType) => void;
  ticketUnlocked: boolean;
  ticketUsed: boolean;
  stampCount?: number;
  totalRequired?: number;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  currentTab,
  onTabChange,
  ticketUnlocked,
  ticketUsed,
  stampCount = 0,
  totalRequired = 5,
}) => {
  const { t } = useLanguage();

  const tabs = [
    {
      id: 'home' as TabType,
      label: t('tabHomeFull'),
      shortLabel: t('tabHome'),
      icon: MapPin,
    },
    {
      id: 'stampbook' as TabType,
      label: t('tabStampBookFull'),
      shortLabel: t('tabStampBook'),
      icon: Award,
      stampBadge: stampCount > 0 ? `${Math.min(stampCount, totalRequired)}/${totalRequired}` : undefined,
    },
    {
      id: 'ticket' as TabType,
      label: t('tabTicketFull'),
      shortLabel: t('tabTicket'),
      icon: ShoppingBag,
      badge: ticketUnlocked && !ticketUsed,
    },
    {
      id: 'guide' as TabType,
      label: t('tabGuideFull'),
      shortLabel: t('tabGuide'),
      icon: Compass,
    },
  ];

  const handleSelect = (tabId: TabType) => {
    sounds.playClick();
    onTabChange(tabId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 bg-white/90 backdrop-blur-lg border-t border-pink-100 shadow-xl shadow-pink-500/5 pb-safe">
      <div className="max-w-lg mx-auto px-2 sm:px-4 h-[68px] sm:h-16 flex items-center justify-around gap-1">
        {tabs.map((tab) => {
          const isActive = currentTab === tab.id;
          const Icon = tab.icon;

          return (
            <button
              key={tab.id}
              id={`nav-tab-${tab.id}`}
              type="button"
              onClick={() => handleSelect(tab.id)}
              className={`relative flex flex-col items-center justify-center flex-1 max-w-[100px] h-14 sm:h-13 px-1 rounded-2xl transition-all ${
                isActive
                  ? 'text-rose-500 font-bold bg-pink-50/80 shadow-2xs'
                  : 'text-slate-500 hover:text-rose-400 font-semibold'
              }`}
            >
              <div className="relative">
                <Icon className={`w-5 h-5 transition-transform ${isActive ? 'scale-110 text-rose-500' : ''}`} />

                {/* Unlocked ticket badge */}
                {tab.badge && (
                  <span className="absolute -top-1.5 -right-2 flex h-3.5 w-3.5 items-center justify-center">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-rose-500" />
                  </span>
                )}

                {/* Stamp progress pill */}
                {tab.stampBadge && (
                  <span className="mobile-nav-badge absolute -top-1.5 -right-4 px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[11px] font-bold tabular-nums leading-none shadow-2xs">
                    {tab.stampBadge}
                  </span>
                )}
              </div>

              <span className="mobile-nav-label text-xs mt-1 leading-none tracking-tight font-bold whitespace-nowrap truncate max-w-full">
                {tab.shortLabel}
              </span>

              {/* Active Indicator Dot */}
              {isActive && (
                <div className="absolute -bottom-0.5 w-1.5 h-1.5 rounded-full bg-rose-400" />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
};
