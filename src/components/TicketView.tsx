import React, { useState } from 'react';
import { Lock, Sparkles, CheckCircle2, AlertCircle, ArrowRight, Eye, RefreshCw, ShoppingBag, Store, Tag } from 'lucide-react';
import { TicketData } from '../types';
import { useLanguage } from '../context/LanguageContext';
import { DriverModal } from './DriverModal';

interface TicketViewProps {
  stampCount: number;
  totalRequired: number;
  ticket: TicketData;
  onConfirmUseTicket: () => void;
  onNavigateHome: () => void;
  onReset?: () => void;
}

export const TicketView: React.FC<TicketViewProps> = ({
  stampCount,
  totalRequired,
  ticket,
  onConfirmUseTicket,
  onNavigateHome,
  onReset,
}) => {
  const { lang, t } = useLanguage();
  const [showDriverModal, setShowDriverModal] = useState(false);
  const remaining = Math.max(0, totalRequired - stampCount);
  const isUnlocked = ticket.isUnlocked || stampCount >= totalRequired;
  const isUsed = ticket.isUsed;

  const localeCode = lang === 'en' ? 'en-US' : lang === 'zh' ? 'zh-TW' : lang === 'ko' ? 'ko-KR' : 'ja-JP';

  const formattedUsedDate = ticket.usedAt
    ? new Date(ticket.usedAt).toLocaleString(localeCode, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : null;

  return (
    <div className="space-y-5 animate-in fade-in duration-300">
      {/* Page Title */}
      <div className="text-center space-y-1.5">
        <span className="inline-block px-3 py-1 rounded-full text-xs font-bold bg-pink-100 text-rose-500 border border-pink-200">
          {t('voucherSuperTitle')}
        </span>
        <h2 className="text-xl sm:text-2xl font-black text-slate-800 leading-snug text-balance">
          {t('voucherMainTitle')}
        </h2>
        <p className="text-sm text-slate-600 font-medium leading-relaxed text-balance">
          {t('voucherSubtitle')}
        </p>
      </div>

      {/* STATE 1: LOCKED (stampCount < 5) */}
      {!isUnlocked && !isUsed && (
        <div className="bg-white/95 rounded-[32px] p-5 sm:p-6 border-2 border-dashed border-pink-200 text-center space-y-4 shadow-sm shadow-pink-100 relative overflow-hidden">
          <div className="w-16 h-16 rounded-3xl bg-pink-50 text-rose-400 mx-auto flex items-center justify-center text-2xl shadow-inner border border-pink-100">
            <Lock className="w-7 h-7 text-pink-400" />
          </div>

          <div className="space-y-1">
            <h3 className="text-lg sm:text-xl font-black text-slate-800 leading-snug text-balance">
              {t('lockedTitle')}
            </h3>
            <p className="text-sm text-rose-500 font-bold tabular-nums">
              {t('lockedRemaining', { remaining })}
            </p>
          </div>

          {/* Voucher preview dummy */}
          <div className="p-4 rounded-2xl bg-[#FFF8F6] border border-pink-100 text-left relative overflow-hidden">
            <div className="flex items-center justify-between gap-2 border-b border-pink-100 pb-2 mb-2.5">
              <span className="text-xs font-bold text-rose-500 flex items-center gap-1 min-w-0">
                <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">NICHINAN & KUSHIMA 1,000 YEN VOUCHER</span>
              </span>
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-pink-100 text-rose-600 shrink-0 whitespace-nowrap">
                ロック中
              </span>
            </div>
            <div className="flex flex-wrap items-baseline gap-2">
              <span className="text-2xl font-black text-slate-500 font-mono tabular-nums">¥1,000</span>
              <span className="text-sm font-bold text-slate-700 leading-snug">{t('lockedPreviewName')}</span>
            </div>
            <p className="text-xs sm:text-[13px] text-slate-600 mt-1.5 font-medium leading-relaxed">
              {t('lockedPreviewDesc')}
            </p>
          </div>

          <button
            id="ticket-go-stamp-btn"
            type="button"
            onClick={onNavigateHome}
            className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-rose-400 via-pink-400 to-amber-300 hover:from-rose-500 hover:to-pink-500 text-white text-sm sm:text-base font-bold shadow-md shadow-pink-200 flex items-center justify-center gap-2 active:scale-95 transition-all"
          >
            <span>{t('goToStampBtn')}</span>
            <ArrowRight className="w-4 h-4 shrink-0" />
          </button>
        </div>
      )}

      {/* STATE 2: UNLOCKED & ACTIVE (Ready to use) */}
      {isUnlocked && !isUsed && (
        <div className="space-y-4">
          {/* Active Voucher Card with Cutouts & Radiant Gift Style */}
          <div className="bg-gradient-to-br from-rose-400 via-pink-400 to-amber-300 rounded-[32px] p-5 sm:p-6 text-white shadow-xl shadow-pink-300/40 relative overflow-hidden border-2 border-white/60">
            {/* Ticket side cutouts */}
            <div className="absolute top-1/2 -left-4 -translate-y-1/2 w-8 h-8 rounded-full bg-[#FFF8F5] border border-pink-200 shadow-inner" />
            <div className="absolute top-1/2 -right-4 -translate-y-1/2 w-8 h-8 rounded-full bg-[#FFF8F5] border border-pink-200 shadow-inner" />

            {/* Glowing background circles */}
            <div className="absolute -top-12 -right-12 w-36 h-36 bg-white/20 rounded-full blur-xl pointer-events-none" />

            {/* Header */}
            <div className="flex items-center justify-between gap-2 border-b border-white/30 pb-3 mb-3">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-2xl shrink-0">🛍️</span>
                <div className="min-w-0">
                  <span className="text-xs tracking-wider text-pink-100 font-semibold block truncate">
                    {t('activeVoucherTag')}
                  </span>
                  <span className="text-sm font-bold text-white block leading-snug">{t('activeVoucherHeader')}</span>
                </div>
              </div>
              <span className="px-3 py-1 rounded-full bg-white text-rose-500 text-xs font-bold shadow-xs flex items-center gap-1 shrink-0 whitespace-nowrap">
                <Sparkles className="w-3.5 h-3.5 text-yellow-400 fill-yellow-400 shrink-0" />
                <span>{t('activeAvailable')}</span>
              </span>
            </div>

            {/* Prominent Value Banner */}
            <div className="bg-white/95 rounded-2xl p-4 text-slate-800 shadow-sm border border-white/60 text-center my-3 relative overflow-hidden">
              <div className="absolute -top-6 -right-6 w-20 h-20 bg-pink-100/60 rounded-full blur-md" />
              <div className="flex items-center justify-center gap-1.5">
                <Tag className="w-4 h-4 text-rose-400 shrink-0" />
                <span className="text-xs sm:text-sm font-bold text-rose-500 tracking-wide">{t('activeSpecialCoupon')}</span>
              </div>
              <div className="flex items-center justify-center gap-1.5 my-1">
                <span className="text-lg font-bold text-rose-400">¥</span>
                <span className="text-4xl sm:text-5xl font-black font-mono tabular-nums tracking-tight text-slate-800">
                  {t('activeVoucherValue')}
                </span>
                <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-500 border border-pink-200 whitespace-nowrap">
                  {t('activeVoucherUnit')}
                </span>
              </div>
              <p className="text-sm font-bold text-slate-800 leading-snug">
                {t('voucherMainTitle')}
              </p>
              <p className="text-xs text-slate-600 font-medium mt-1 leading-relaxed">
                {t('activeVoucherStores')}
              </p>
            </div>

            {/* Voucher Details Bar */}
            <div className="bg-black/15 backdrop-blur-md rounded-2xl p-3.5 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs sm:text-[13px] border border-white/20 mb-4">
              <div>
                <span className="text-xs text-pink-100 block font-semibold">{t('couponNumberLabel')}</span>
                <span className="font-mono font-bold tracking-wider text-sm sm:text-base tabular-nums">{ticket.ticketCode}</span>
              </div>
              <div>
                <span className="text-xs text-pink-100 block font-semibold">{t('termsLabel')}</span>
                <span className="font-bold text-sm leading-snug block">{t('termsValue')}</span>
              </div>
            </div>

            {/* Action Button: Present to Store Staff at Cashier */}
            <button
              id="present-to-driver-btn"
              type="button"
              onClick={() => setShowDriverModal(true)}
              className="w-full py-3.5 px-4 rounded-2xl bg-white hover:bg-pink-50 text-rose-500 font-bold text-sm sm:text-base shadow-lg shadow-pink-900/10 active:scale-95 transition-all flex items-center justify-center gap-2"
            >
              <Eye className="w-5 h-5 text-rose-400 shrink-0" />
              <span>{t('presentToCashierBtn')}</span>
              <ArrowRight className="w-4 h-4 text-rose-400 shrink-0" />
            </button>
          </div>

          {/* Usage Instructions Card */}
          <div className="bg-white/95 rounded-2xl p-4 border border-pink-100 text-xs sm:text-sm text-slate-700 space-y-2 shadow-2xs">
            <h4 className="font-bold text-slate-800 flex items-center gap-1.5">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>{t('howToUseTitle')}</span>
            </h4>
            <ul className="list-disc list-inside space-y-1.5 text-slate-600 leading-relaxed font-medium">
              <li>{t('howToUse1')}</li>
              <li>{t('howToUse2')}</li>
              <li>{t('howToUse3')}</li>
              <li>{t('howToUse4')}</li>
            </ul>
          </div>
        </div>
      )}

      {/* STATE 3: USED (使用済み) */}
      {isUsed && (
        <div className="bg-white/95 rounded-[32px] p-6 border-2 border-pink-100 text-center space-y-4 shadow-sm relative overflow-hidden">
          {/* Stamped Watermark */}
          <div className="w-20 h-20 rounded-full border-4 border-rose-300 text-rose-500 mx-auto flex flex-col items-center justify-center transform -rotate-12 select-none shadow-sm bg-pink-50/50">
            <CheckCircle2 className="w-6 h-6 mb-0.5 text-rose-500" />
            <span className="text-xs font-bold tracking-wider uppercase">{t('usedWatermark')}</span>
          </div>

          <div className="space-y-1">
            <h3 className="text-lg sm:text-xl font-black text-slate-800 leading-snug text-balance">
              {t('usedTitle')}
            </h3>
            <p className="text-sm text-slate-600 font-medium leading-relaxed text-balance">
              {t('usedDesc')}
            </p>
            {formattedUsedDate && (
              <p className="text-xs text-rose-500 font-mono mt-1 font-bold tabular-nums">
                {t('usedAtLabel', { date: formattedUsedDate })}
              </p>
            )}
          </div>

          <div className="p-4 rounded-2xl bg-pink-50/60 border border-pink-100 text-left text-xs sm:text-sm text-slate-700 leading-relaxed font-medium">
            <p className="font-bold text-rose-500 mb-1 flex items-center gap-1.5">
              <Store className="w-4 h-4 text-rose-400 shrink-0" />
              <span>{t('usedThankYouTitle')}</span>
            </p>
            <p className="text-slate-600">
              {t('usedThankYouDesc')}
            </p>
          </div>

          {onReset && (
            <button
              id="ticket-reset-btn"
              type="button"
              onClick={onReset}
              className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-rose-400 via-pink-400 to-amber-300 hover:from-rose-500 hover:to-pink-500 text-white text-sm sm:text-base font-bold flex items-center justify-center gap-2 shadow-md shadow-pink-200 active:scale-95 transition-all"
            >
              <RefreshCw className="w-4 h-4 animate-spin-once shrink-0" />
              <span>{t('resetTourBtn')}</span>
            </button>
          )}
        </div>
      )}

      {/* Modal: Present to Store Staff at Cashier */}
      {showDriverModal && (
        <DriverModal
          ticket={ticket}
          onClose={() => setShowDriverModal(false)}
          onConfirmUse={() => {
            onConfirmUseTicket();
            setShowDriverModal(false);
          }}
        />
      )}
    </div>
  );
};
