import React, { useState, useRef, useEffect } from 'react';
import { Volume2, VolumeX, RotateCcw, Sparkles, FileCode2, Globe, Check, HelpCircle, LogOut, Menu, X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { sounds } from '../utils/audio';
import { SupportedLang } from '../types';

interface HeaderProps {
  stampCount: number;
  totalRequired: number;
  onReset: () => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onOpenTicket: () => void;
  onOpenCodeExport?: () => void;
  onOpenTutorial?: () => void;
  onLogout?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  stampCount,
  totalRequired,
  onReset,
  soundEnabled,
  onToggleSound,
  onOpenTicket,
  onOpenCodeExport,
  onOpenTutorial,
  onLogout,
}) => {
  const { lang, setLang, t, languages } = useLanguage();
  const [isLangMenuOpen, setIsLangMenuOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const langMenuRef = useRef<HTMLDivElement>(null);
  const mobileMenuRef = useRef<HTMLDivElement>(null);
  const isTicketReady = stampCount >= totalRequired;

  const currentLangObj = languages.find((l) => l.code === lang) || languages[0];

  // Close dropdowns on outside click
  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (langMenuRef.current && !langMenuRef.current.contains(event.target as Node)) {
        setIsLangMenuOpen(false);
      }
      if (mobileMenuRef.current && !mobileMenuRef.current.contains(event.target as Node)) {
        setIsMobileMenuOpen(false);
      }
    };
    if (isLangMenuOpen || isMobileMenuOpen) {
      document.addEventListener('mousedown', handleOutsideClick);
    }
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
    };
  }, [isLangMenuOpen, isMobileMenuOpen]);

  const handleSelectLang = (code: SupportedLang) => {
    sounds.playClick();
    setLang(code);
    setIsLangMenuOpen(false);
    setIsMobileMenuOpen(false);
  };

  return (
    <>
      {/* Non-sticky Top Announcement Strip (scrolls away cleanly so sticky header stays narrow) */}
      <div className="bg-gradient-to-r from-rose-400 via-pink-400 to-amber-300 text-white px-3 py-1.5 text-center tracking-wide flex flex-wrap items-center justify-center gap-1.5 border-b border-white/20">
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/95 text-rose-500 text-xs font-bold shadow-2xs shrink-0 whitespace-nowrap">
          <span>🎀</span>
          <span>{t('announcementBadge')}</span>
        </span>
        <span className="text-white text-xs sm:text-[13px] drop-shadow-xs font-semibold leading-snug text-balance">
          {t('announcementText')}
        </span>
      </div>

      {/* Slim Single-Row Sticky Header */}
      <header className="sticky top-0 z-40 bg-gradient-to-r from-rose-400 via-pink-400 to-amber-300 text-white shadow-md shadow-pink-200/40">
        <div className="max-w-2xl mx-auto px-3 sm:px-4 h-12 sm:h-13 flex items-center justify-between gap-2">
          {/* Compact Logo & Single-Line Title */}
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-white/95 text-rose-500 shadow-xs flex items-center justify-center text-lg shrink-0 -rotate-3 border border-white">
              🌴
            </div>
            <h1 className="font-black text-base sm:text-lg tracking-tight leading-none text-white drop-shadow-xs truncate">
              {t('appTitle')}
            </h1>
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-1.5 shrink-0">
            {/* Stamp progress pill */}
            <button
              id="header-stamp-pill"
              type="button"
              onClick={onOpenTicket}
              className={`mobile-compact-pill h-8 flex items-center gap-1 px-2.5 rounded-full font-bold text-xs sm:text-[13px] tabular-nums shadow-xs transition-transform active:scale-95 whitespace-nowrap ${
                isTicketReady
                  ? 'bg-white text-rose-500 ring-2 ring-yellow-200 animate-pulse'
                  : 'bg-white/25 text-white hover:bg-white/35 backdrop-blur-md border border-white/30'
              }`}
            >
              {isTicketReady ? (
                <>
                  <Sparkles className="w-3.5 h-3.5 text-amber-500 fill-amber-400 shrink-0" />
                  <span>{t('voucherBadgeUnlocked')}</span>
                </>
              ) : (
                <>
                  <span>⭐</span>
                  <span>
                    {stampCount}/{totalRequired}
                  </span>
                </>
              )}
            </button>

            {/* Tutorial Mode button */}
            {onOpenTutorial && (
              <button
                id="header-tutorial-btn"
                type="button"
                onClick={() => {
                  sounds.playClick();
                  onOpenTutorial();
                }}
                title={t('tutorialTooltip')}
                aria-label={t('tutorialTooltip')}
                className="mobile-compact-pill h-8 px-2.5 rounded-full bg-white hover:bg-pink-50 flex items-center gap-1 text-rose-500 text-xs sm:text-[13px] font-bold transition-all shadow-xs border border-white active:scale-95 whitespace-nowrap"
              >
                <HelpCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{t('tutorialBtnLabel')}</span>
              </button>
            )}

            {/* Desktop Inline Controls (sm and up) */}
            <div className="hidden sm:flex items-center gap-1.5">
              {/* Language Switcher Dropdown */}
              <div className="relative" ref={langMenuRef}>
                <button
                  id="header-lang-btn"
                  type="button"
                  onClick={() => {
                    sounds.playClick();
                    setIsLangMenuOpen((prev) => !prev);
                  }}
                  title={t('language')}
                  aria-label={t('language')}
                  aria-haspopup="true"
                  aria-expanded={isLangMenuOpen}
                  className="h-8 px-2.5 rounded-full bg-white/20 hover:bg-white/30 flex items-center gap-1 text-white text-xs font-bold transition-all border border-white/25 active:scale-95 backdrop-blur-xs"
                >
                  <span className="text-sm">{currentLangObj.flag}</span>
                  <span className="font-bold">{currentLangObj.nativeLabel}</span>
                </button>

                {isLangMenuOpen && (
                  <div
                    id="lang-dropdown-menu"
                    className="absolute right-0 top-10 z-50 w-52 bg-white rounded-2xl shadow-xl border-2 border-pink-100 py-1.5 text-slate-700 animate-in fade-in slide-in-from-top-2 duration-150"
                  >
                    <div className="px-3.5 py-1.5 text-xs font-black text-rose-500 border-b border-pink-50">
                      {t('selectLanguage')}
                    </div>
                    {languages.map((item) => {
                      const isSelected = item.code === lang;
                      return (
                        <button
                          key={item.code}
                          id={`lang-option-${item.code}`}
                          type="button"
                          onClick={() => handleSelectLang(item.code)}
                          className={`w-full px-3.5 py-2.5 text-left text-sm font-bold flex items-center justify-between transition-colors ${
                            isSelected
                              ? 'bg-pink-50 text-rose-500 font-black'
                              : 'hover:bg-slate-50 text-slate-700'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <span className="text-base">{item.flag}</span>
                            <span>{item.nativeLabel}</span>
                          </div>
                          {isSelected && <Check className="w-4 h-4 text-rose-500 stroke-[3]" />}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {onOpenCodeExport && (
                <button
                  id="header-code-export-btn"
                  type="button"
                  onClick={onOpenCodeExport}
                  title={t('codeExportTooltip')}
                  aria-label={t('codeExportTooltip')}
                  className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center text-white transition-colors border border-white/20"
                >
                  <FileCode2 className="w-4 h-4" />
                </button>
              )}

              <button
                id="header-sound-toggle"
                type="button"
                onClick={onToggleSound}
                aria-label={t('soundToggleTooltip')}
                title={t('soundToggleTooltip')}
                className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center text-white transition-colors border border-white/20"
              >
                {soundEnabled ? (
                  <Volume2 className="w-4 h-4" />
                ) : (
                  <VolumeX className="w-4 h-4 text-white/60" />
                )}
              </button>

              <button
                id="header-reset-btn"
                type="button"
                onClick={onReset}
                title={t('resetTooltip')}
                aria-label={t('resetTooltip')}
                className="h-8 px-2.5 rounded-full bg-white/20 hover:bg-white/30 flex items-center gap-1 text-white transition-colors text-xs font-bold border border-white/20"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{t('reset')}</span>
              </button>

              {onLogout && (
                <button
                  id="header-logout-btn"
                  type="button"
                  onClick={() => {
                    sounds.playClick();
                    onLogout();
                  }}
                  title={t('logoutTooltip')}
                  aria-label={t('logoutTooltip')}
                  className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center text-white transition-colors border border-white/20 active:scale-95"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Mobile Menu Dropdown (< sm) — keeps sticky header super slim */}
            <div className="relative sm:hidden" ref={mobileMenuRef}>
              <button
                id="header-mobile-menu-btn"
                type="button"
                onClick={() => {
                  sounds.playClick();
                  setIsMobileMenuOpen((prev) => !prev);
                }}
                aria-label="メニュー"
                aria-expanded={isMobileMenuOpen}
                className="w-8 h-8 rounded-full bg-white/25 hover:bg-white/35 flex items-center justify-center text-white border border-white/30 active:scale-95 transition-all"
              >
                {isMobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
              </button>

              {isMobileMenuOpen && (
                <div
                  id="header-mobile-dropdown"
                  className="absolute right-0 top-10 z-50 w-64 bg-white rounded-2xl shadow-2xl border-2 border-pink-100 py-2 text-slate-800 animate-in fade-in slide-in-from-top-2 duration-150"
                >
                  <div className="px-4 py-1.5 text-xs font-bold text-rose-500 border-b border-pink-50 flex items-center gap-1.5">
                    <Globe className="w-3.5 h-3.5" />
                    <span>{t('selectLanguage')}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 p-2.5 border-b border-pink-50">
                    {languages.map((item) => {
                      const isSelected = item.code === lang;
                      return (
                        <button
                          key={item.code}
                          type="button"
                          onClick={() => handleSelectLang(item.code)}
                          className={`px-2.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors ${
                            isSelected
                              ? 'bg-rose-50 text-rose-600 border border-rose-200'
                              : 'bg-slate-50 text-slate-700 hover:bg-pink-50'
                          }`}
                        >
                          <span className="text-base">{item.flag}</span>
                          <span className="truncate">{item.nativeLabel}</span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="py-1">
                    <button
                      type="button"
                      onClick={() => {
                        onToggleSound();
                        setIsMobileMenuOpen(false);
                      }}
                      className="w-full px-4 py-2.5 text-left text-sm font-bold text-slate-700 hover:bg-pink-50 flex items-center justify-between"
                    >
                      <span className="flex items-center gap-2.5">
                        {soundEnabled ? <Volume2 className="w-4 h-4 text-rose-500" /> : <VolumeX className="w-4 h-4 text-slate-400" />}
                        <span>{t('soundToggleTooltip')}</span>
                      </span>
                      <span className={`px-2 py-0.5 rounded-full text-xs font-black ${soundEnabled ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                        {soundEnabled ? 'ON' : 'OFF'}
                      </span>
                    </button>

                    {onOpenCodeExport && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsMobileMenuOpen(false);
                          onOpenCodeExport();
                        }}
                        className="w-full px-4 py-2.5 text-left text-sm font-bold text-slate-700 hover:bg-pink-50 flex items-center gap-2.5"
                      >
                        <FileCode2 className="w-4 h-4 text-rose-500" />
                        <span>{t('codeExportTooltip')}</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setIsMobileMenuOpen(false);
                        onReset();
                      }}
                      className="w-full px-4 py-2.5 text-left text-sm font-bold text-slate-700 hover:bg-pink-50 flex items-center gap-2.5"
                    >
                      <RotateCcw className="w-4 h-4 text-amber-500" />
                      <span>{t('resetTooltip')}</span>
                    </button>

                    {onLogout && (
                      <button
                        type="button"
                        onClick={() => {
                          sounds.playClick();
                          setIsMobileMenuOpen(false);
                          onLogout();
                        }}
                        className="w-full px-4 py-2.5 text-left text-sm font-bold text-rose-600 hover:bg-rose-50 flex items-center gap-2.5 border-t border-pink-50 mt-1"
                      >
                        <LogOut className="w-4 h-4" />
                        <span>{t('logoutTooltip')}</span>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>
    </>
  );
};
