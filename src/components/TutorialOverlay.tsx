import React, { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  X,
  Search,
  MapPin,
  Camera,
  Award,
  ShoppingBag,
  Palette,
  Sparkles,
  CheckCircle2,
  Eye,
  BookOpen,
  Lightbulb,
} from 'lucide-react';
import { SupportedLang, TabType } from '../types';
import { useLanguage } from '../context/LanguageContext';
import { sounds } from '../utils/audio';

interface TutorialStepContent {
  badge: string;
  title: string;
  description: string;
  tip: string;
  checklist?: string[];
}

interface TutorialStepDef {
  id: string;
  tab: TabType;
  targetSelector?: string;
  elevateNav?: boolean;
  icon: React.ComponentType<{ className?: string }>;
  emoji: string;
  headerBg: string;
  buttonBg: string;
  accentBg: string;
  accentText: string;
  accentBorder: string;
  barBg: string;
  content: Record<SupportedLang, TutorialStepContent>;
}

const UI_COPY: Record<
  SupportedLang,
  {
    modeLabel: string;
    skip: string;
    prev: string;
    next: string;
    finish: string;
    stepOf: (current: number, total: number) => string;
    dontShowAgain: string;
    reopenHint: string;
    peekArea: string;
    backToGuide: string;
    peekingLabel: string;
    tipLabel: string;
  }
> = {
  ja: {
    modeLabel: '使い方ガイド',
    skip: 'とじる',
    prev: 'もどる',
    next: 'つぎへ',
    finish: '旅をはじめる！',
    stepOf: (c, t) => `ステップ ${c} / ${t}`,
    dontShowAgain: '次回から自動で開かない',
    reopenHint: '上の「使い方」ボタンからいつでも見返せます',
    peekArea: '実際の画面を見る',
    backToGuide: '説明にもどる',
    peekingLabel: '黄色い枠のエリアをチェック！',
    tipLabel: 'ポイント',
  },
  en: {
    modeLabel: 'Quick Guide',
    skip: 'Close',
    prev: 'Back',
    next: 'Next',
    finish: 'Start Exploring!',
    stepOf: (c, t) => `Step ${c} of ${t}`,
    dontShowAgain: "Don't auto-show next time",
    reopenHint: 'Reopen anytime from the "Guide" button above',
    peekArea: 'Highlight on screen',
    backToGuide: 'Back to guide',
    peekingLabel: 'Check the highlighted area!',
    tipLabel: 'Tip',
  },
  zh: {
    modeLabel: '使用教學',
    skip: '關閉',
    prev: '上一步',
    next: '下一步',
    finish: '開始探索！',
    stepOf: (c, t) => `第 ${c} / ${t} 步`,
    dontShowAgain: '下次不再自動開啟',
    reopenHint: '隨時可從上方「教學」按鈕重新查看',
    peekArea: '查看實際畫面',
    backToGuide: '返回說明',
    peekingLabel: '請看黃框標示的區塊！',
    tipLabel: '小提示',
  },
  ko: {
    modeLabel: '사용 가이드',
    skip: '닫기',
    prev: '이전',
    next: '다음',
    finish: '여행 시작하기!',
    stepOf: (c, t) => `${c} / ${t} 단계`,
    dontShowAgain: '다음부터 자동으로 열지 않기',
    reopenHint: '상단 "사용법" 버튼에서 언제든 다시 볼 수 있어요',
    peekArea: '실제 화면 보기',
    backToGuide: '설명으로 돌아가기',
    peekingLabel: '강조된 영역을 확인해 보세요!',
    tipLabel: '팁',
  },
};

const TUTORIAL_STEPS: TutorialStepDef[] = [
  {
    id: 'welcome',
    tab: 'home',
    icon: Sparkles,
    emoji: '🌴',
    headerBg: 'bg-gradient-to-r from-rose-600 to-pink-600',
    buttonBg: 'bg-rose-600 hover:bg-rose-700',
    accentBg: 'bg-rose-50',
    accentText: 'text-rose-700',
    accentBorder: 'border-rose-200',
    barBg: 'bg-rose-500',
    content: {
      ja: {
        badge: 'はじめに',
        title: '日南・串間エモ旅へようこそ！',
        description:
          '日南市・串間市の全34スポットを巡るデジタルスタンプラリーです。現地に行って写真を撮るだけでスタンプが集まります。',
        tip: 'スタンプを5つ集めると、対象店舗で使える「1,000円分の商品券」がもらえます。',
        checklist: [
          'マップと検索で行きたいスポットを探す',
          '現地でカメラ撮影してスタンプをGET',
          '5つ集めて1,000円商品券を解放！',
        ],
      },
      en: {
        badge: 'Welcome',
        title: 'Welcome to Nichinan & Kushima Emo Trip!',
        description:
          'A digital stamp rally covering 34 scenic spots across Nichinan and Kushima. Visit places in person and snap a photo to collect stamps.',
        tip: 'Collect 5 stamps to unlock a ¥1,000 shopping voucher at participating local shops.',
        checklist: [
          'Find spots using search and the live map',
          'Snap a photo on-site to earn a stamp',
          'Collect 5 stamps for a ¥1,000 voucher!',
        ],
      },
      zh: {
        badge: '歡迎',
        title: '歡迎來到日南・串間感性之旅！',
        description:
          '暢遊日南市與串間市共34個景點的數位集章活動。只要親訪景點並拍照，就能輕鬆收集印章。',
        tip: '集滿5個印章即可解鎖可在合作店家使用的「1,000日圓商品券」。',
        checklist: [
          '用地圖與搜尋找出想去的景點',
          '在現場拍照打卡獲得印章',
          '集滿5個解鎖1,000日圓商品券！',
        ],
      },
      ko: {
        badge: '시작하기',
        title: '니치난·쿠시마 감성여행에 오신 걸 환영해요!',
        description:
          '니치난시와 쿠시마시의 34개 명소를 둘러보는 디지털 스탬프 랠리입니다. 현장에서 사진을 찍으면 스탬프가 모여요.',
        tip: '스탬프 5개를 모으면 현지 제휴 매장에서 쓸 수 있는 1,000엔 상품권이 열립니다.',
        checklist: [
          '지도와 검색으로 가고 싶은 스팟 찾기',
          '현장에서 사진 촬영해 스탬프 획득',
          '5개 모아 1,000엔 상품권 열기!',
        ],
      },
    },
  },
  {
    id: 'search',
    tab: 'home',
    targetSelector: '#tour-search-section',
    icon: Search,
    emoji: '🔍',
    headerBg: 'bg-gradient-to-r from-pink-600 to-rose-600',
    buttonBg: 'bg-pink-600 hover:bg-pink-700',
    accentBg: 'bg-pink-50',
    accentText: 'text-pink-700',
    accentBorder: 'border-pink-200',
    barBg: 'bg-pink-500',
    content: {
      ja: {
        badge: 'スポット探し',
        title: 'キーワード検索でサッと絞り込み',
        description:
          '地図の上にある検索欄にスポット名・地名・グルメなどを入力すると、地図のピンと下のスポット一覧が同時に絞り込まれます。',
        tip: '「#飫肥」「#串間」「#神社」「#マンゴー」などのボタンをタップするだけでも検索できます。',
      },
      en: {
        badge: 'Search',
        title: 'Filter Spots by Keyword',
        description:
          'Type any spot name, area, or food in the search bar above the map to filter both map pins and spot cards at the same time.',
        tip: 'Tap quick tags like #Obi, #Kushima, #Shrine, or #Mango for one-tap filtering.',
      },
      zh: {
        badge: '搜尋景點',
        title: '關鍵字快速篩選',
        description:
          '在地圖上方的搜尋欄輸入景點名稱、地名或美食，地圖圖釘與下方景點列表會同步篩選。',
        tip: '直接點擊「#飫肥」「#串間」「#神社」「#芒果」等標籤也能一鍵搜尋。',
      },
      ko: {
        badge: '스팟 검색',
        title: '키워드로 빠르게 필터링',
        description:
          '지도 위 검색창에 장소 이름, 지역, 먹거리를 입력하면 지도 핀과 아래 목록이 동시에 필터링됩니다.',
        tip: '인기 태그 버튼을 탭하면 한 번에 원하는 테마의 장소를 찾을 수 있어요.',
      },
    },
  },
  {
    id: 'map',
    tab: 'home',
    targetSelector: '#tour-map-section',
    icon: MapPin,
    emoji: '🗺️',
    headerBg: 'bg-gradient-to-r from-sky-600 to-blue-600',
    buttonBg: 'bg-sky-600 hover:bg-sky-700',
    accentBg: 'bg-sky-50',
    accentText: 'text-sky-700',
    accentBorder: 'border-sky-200',
    barBg: 'bg-sky-500',
    content: {
      ja: {
        badge: 'マップ＆現在地',
        title: '現在地から近いスポットを確認',
        description:
          'GPSで現在地を取得すると「近い順」に並び替えできます。地図上のアイコンをタップすると、写真・距離・ルート案内が見られます。',
        tip: 'カメラ撮影によるスタンプ獲得には、スマホの位置情報（GPS）をONにする必要があります。',
      },
      en: {
        badge: 'Live Map',
        title: 'Check Nearby Spots on the Map',
        description:
          'Enable GPS to sort spots by distance. Tap any pin on the map to preview its photo, distance, and open Google Maps directions.',
        tip: 'Turn on real GPS location when you arrive at a spot to unlock the stamp camera.',
      },
      zh: {
        badge: '地圖定位',
        title: '查看離你最近的景點',
        description:
          '開啟 GPS 定位即可依「距離由近到遠」排序。點擊地圖上的圖示可查看照片、距離與導航。',
        tip: '到達景點時需開啟手機定位（GPS）才能解鎖集章相機。',
      },
      ko: {
        badge: '지도 & 위치',
        title: '가까운 스팟을 지도에서 확인',
        description:
          'GPS를 켜면 가까운 순으로 정렬됩니다. 지도 핀을 누르면 사진, 거리, 길찾기를 바로 볼 수 있어요.',
        tip: '현장에서 스탬프 카메라를 열려면 실제 GPS 위치 권한이 필요합니다.',
      },
    },
  },
  {
    id: 'stamp-get',
    tab: 'home',
    targetSelector: '#tour-spots-section',
    icon: Camera,
    emoji: '📸',
    headerBg: 'bg-gradient-to-r from-orange-600 to-rose-600',
    buttonBg: 'bg-orange-600 hover:bg-orange-700',
    accentBg: 'bg-orange-50',
    accentText: 'text-orange-700',
    accentBorder: 'border-orange-200',
    barBg: 'bg-orange-500',
    content: {
      ja: {
        badge: 'スタンプ獲得',
        title: '現地で写真を撮ってスタンプGET',
        description:
          'スポットから300m以内に近づくとカメラが使えます。カードの「写真を撮ってスタンプGET」から進めましょう。',
        tip: '各カードの「ガイド」ボタンから、その場所のくわしい紹介ページへすぐ移動できます。',
        checklist: [
          'ハッシュタグをワンタップでコピー',
          'Instagram / X に写真をシェア',
          '現地（300m以内）でカメラ撮影して完了！',
        ],
      },
      en: {
        badge: 'Earn Stamps',
        title: 'Snap a Photo On-Site to Stamp',
        description:
          'The camera unlocks automatically when you are within 300m of the spot via real GPS. Tap the camera button on any spot card to begin.',
        tip: 'Tap the "Guide" button on each card to jump straight to that spot’s detailed introduction.',
        checklist: [
          'Copy hashtags in one tap',
          'Share your photo on Instagram or X',
          'Shoot with the camera within 300m to collect!',
        ],
      },
      zh: {
        badge: '獲得印章',
        title: '在現場拍照獲得印章',
        description:
          '靠近景點 300 公尺內時會自動解鎖相機功能。點擊景點卡片上的拍照按鈕即可開始集章。',
        tip: '點擊每張卡片上的「指南」按鈕，就能快速查看該景點的詳細介紹。',
        checklist: [
          '一鍵複製專屬 Hashtag',
          '分享照片到 Instagram / X',
          '在現場 300 公尺內用相機拍攝完成！',
        ],
      },
      ko: {
        badge: '스탬프 획득',
        title: '현장에서 사진 찍고 스탬프 GET',
        description:
          '스팟 반경 300m 이내에 도착하면 카메라가 열립니다. 스팟 카드의 촬영 버튼을 눌러 진행하세요.',
        tip: '각 카드의 「가이드」 버튼으로 상세 소개 페이지로 바로 이동할 수 있어요.',
        checklist: [
          '해시태그 원탭 복사',
          'Instagram / X에 사진 공유',
          '현장 300m 이내에서 카메라 촬영 완료!',
        ],
      },
    },
  },
  {
    id: 'stampbook',
    tab: 'stampbook',
    targetSelector: '#nav-tab-stampbook',
    elevateNav: true,
    icon: Award,
    emoji: '📖',
    headerBg: 'bg-gradient-to-r from-amber-600 to-orange-600',
    buttonBg: 'bg-amber-600 hover:bg-amber-700',
    accentBg: 'bg-amber-50',
    accentText: 'text-amber-800',
    accentBorder: 'border-amber-200',
    barBg: 'bg-amber-500',
    content: {
      ja: {
        badge: 'スタンプ帳',
        title: '集めたスタンプと思い出写真',
        description:
          '下の「スタンプ帳」タブで、現在のスタンプ数（5個で達成）と、各スポットで撮影した思い出写真をいつでも見返せます。',
        tip: 'カード内の「+ デモ用1スタンプ追加」で、スタンプ演出のお試しもできます。',
      },
      en: {
        badge: 'Stamp Book',
        title: 'Your Stamp Card & Photo Album',
        description:
          'Open the "Stamp Book" tab below to check your progress toward 5 stamps and browse the photos you took at each spot.',
        tip: 'Try the "+ Add 1 Demo Stamp" button to preview the stamp animation.',
      },
      zh: {
        badge: '集章冊',
        title: '集章進度與回憶相簿',
        description:
          '在下方「集章冊」分頁可隨時查看集章進度（集滿5個完成）以及在各景點拍下的照片。',
        tip: '也可使用卡片內的「+ 新增體驗印章」搶先試看蓋章效果。',
      },
      ko: {
        badge: '스탬프북',
        title: '모은 스탬프 & 추억 앨범',
        description:
          '아래 「스탬프북」 탭에서 현재 진행률(5개 완성)과 각 장소에서 찍은 사진을 언제든 볼 수 있어요.',
        tip: '카드 안의 데모 스탬프 추가 버튼으로 연출을 미리 체험할 수 있습니다.',
      },
    },
  },
  {
    id: 'ticket',
    tab: 'ticket',
    targetSelector: '#nav-tab-ticket',
    elevateNav: true,
    icon: ShoppingBag,
    emoji: '🛍️',
    headerBg: 'bg-gradient-to-r from-emerald-600 to-teal-600',
    buttonBg: 'bg-emerald-600 hover:bg-emerald-700',
    accentBg: 'bg-emerald-50',
    accentText: 'text-emerald-800',
    accentBorder: 'border-emerald-200',
    barBg: 'bg-emerald-500',
    content: {
      ja: {
        badge: 'ごほうび商品券',
        title: '5個達成で1,000円商品券を解放',
        description:
          'スタンプが5つ揃うと「1,000円商品券」タブが使えるようになります。お会計時にレジの店員さんに画面を見せてください。',
        tip: '右端の「スポットガイド」タブでは、全34スポットの見どころや紹介文をまとめて読めます。',
      },
      en: {
        badge: 'Voucher',
        title: 'Unlock a ¥1,000 Voucher at 5 Stamps',
        description:
          'Once you collect 5 stamps, open the "Voucher" tab and show the screen at checkout at participating shops in Nichinan & Kushima.',
        tip: 'Visit the "Spot Guide" tab on the right to read full descriptions for all 34 spots.',
      },
      zh: {
        badge: '獎勵商品券',
        title: '集滿5個解鎖1,000日圓商品券',
        description:
          '收集5個印章後即可使用「商品券」分頁。結帳時向店員出示畫面即可折抵。',
        tip: '最右側的「景點指南」分頁收錄了全部34個景點的詳細介紹。',
      },
      ko: {
        badge: '리워드 상품권',
        title: '5개 달성 시 1,000엔 상품권 오픈',
        description:
          '스탬프 5개를 모으면 「상품권」 탭이 열립니다. 결제 시 직원에게 화면을 보여 주세요.',
        tip: '오른쪽 「스팟 가이드」 탭에서 34개 명소의 상세 소개를 모두 볼 수 있어요.',
      },
    },
  },
  {
    id: 'customize',
    tab: 'home',
    targetSelector: '#tour-theme-bar',
    icon: Palette,
    emoji: '🎨',
    headerBg: 'bg-gradient-to-r from-violet-600 to-indigo-600',
    buttonBg: 'bg-violet-600 hover:bg-violet-700',
    accentBg: 'bg-violet-50',
    accentText: 'text-violet-800',
    accentBorder: 'border-violet-200',
    barBg: 'bg-violet-500',
    content: {
      ja: {
        badge: 'カスタマイズ',
        title: 'テーマカラー・ナイトモード・言語',
        description:
          '上のカラーバーで好きなテーマ色やナイトモードに変更できます。ヘッダーから4言語切替・効果音ON/OFF・ロックも可能です。',
        tip: '準備完了！さあ、日南・串間のエモ旅へ出発しましょう。',
      },
      en: {
        badge: 'Customize',
        title: 'Themes, Night Mode & Languages',
        description:
          'Change theme colors or toggle Night Mode from the top color bar. Switch languages (JA/EN/ZH/KO), sounds, or lock the app in the header.',
        tip: "You're all set! Enjoy exploring Nichinan & Kushima.",
      },
      zh: {
        badge: '個人化',
        title: '主題配色・夜間模式・語言切換',
        description:
          '可在上方色票列自由更換主題顏色或夜間模式，頁首也能切換4種語言、音效開關與鎖定登入。',
        tip: '準備完成！現在就出發展開日南・串間之旅吧。',
      },
      ko: {
        badge: '커스터마이즈',
        title: '테마 색상 · 나이트 모드 · 언어',
        description:
          '상단 컬러 바에서 테마 색상과 나이트 모드를 바꿀 수 있어요. 헤더에서 4개 언어, 효과음, 잠금도 설정 가능합니다.',
        tip: '준비 완료! 지금 바로 니치난·쿠시마 감성여행을 시작해 보세요.',
      },
    },
  },
];

const HIGHLIGHT_CLASSES = [
  'ring-4',
  'ring-amber-400',
  'ring-offset-4',
  'ring-offset-slate-900/50',
  'relative',
  'z-[60]',
  'shadow-2xl',
  'rounded-3xl',
  'transition-all',
];

interface TutorialOverlayProps {
  isOpen: boolean;
  onClose: (dontShowAgain: boolean) => void;
  onChangeTab: (tab: TabType) => void;
  onEnsureMapOpen: () => void;
}

export const TutorialOverlay: React.FC<TutorialOverlayProps> = ({
  isOpen,
  onClose,
  onChangeTab,
  onEnsureMapOpen,
}) => {
  const { lang } = useLanguage();
  const [stepIndex, setStepIndex] = useState(0);
  const [dontShowAgain, setDontShowAgain] = useState(true);
  const [isPeeking, setIsPeeking] = useState(false);

  const copy = UI_COPY[lang] || UI_COPY.ja;
  const currentStep = TUTORIAL_STEPS[stepIndex];
  const stepContent = currentStep.content[lang] || currentStep.content.ja;
  const Icon = currentStep.icon;
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === TUTORIAL_STEPS.length - 1;
  const hasTarget = Boolean(currentStep.targetSelector);

  // Reset to step 0 when opened
  useEffect(() => {
    if (isOpen) {
      setStepIndex(0);
      setIsPeeking(false);
    }
  }, [isOpen]);

  // Exit peek mode when moving to a step with no target
  useEffect(() => {
    if (!hasTarget && isPeeking) {
      setIsPeeking(false);
    }
  }, [hasTarget, isPeeking]);

  // Lock background scroll while reading full card so touch scrolling stays inside the card
  useEffect(() => {
    if (!isOpen || isPeeking) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen, isPeeking]);

  // Switch active tab; only spotlight-elevate the target when user toggles "peek" so it never clashes with the card text
  useEffect(() => {
    if (!isOpen) return;

    onChangeTab(currentStep.tab);
    if (currentStep.id === 'map') {
      onEnsureMapOpen();
    }

    let highlightedEl: HTMLElement | null = null;
    let elevatedNav: HTMLElement | null = null;

    const timer = window.setTimeout(() => {
      if (currentStep.targetSelector) {
        const el = document.querySelector<HTMLElement>(currentStep.targetSelector);
        if (el) {
          if (!currentStep.elevateNav) {
            el.scrollIntoView({ behavior: 'smooth', block: isPeeking ? 'start' : 'center' });
          }
          if (isPeeking) {
            highlightedEl = el;
            el.classList.add(...HIGHLIGHT_CLASSES);
            if (currentStep.elevateNav) {
              const nav = el.closest('nav');
              if (nav) {
                elevatedNav = nav;
                nav.classList.add('!z-[60]');
              }
            }
          }
        }
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }, 80);

    return () => {
      window.clearTimeout(timer);
      if (highlightedEl) {
        highlightedEl.classList.remove(...HIGHLIGHT_CLASSES);
      }
      if (elevatedNav) {
        elevatedNav.classList.remove('!z-[60]');
      }
    };
  }, [
    isOpen,
    isPeeking,
    stepIndex,
    currentStep.id,
    currentStep.tab,
    currentStep.targetSelector,
    currentStep.elevateNav,
  ]);

  // Keyboard navigation
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        sounds.playClick();
        if (isPeeking) {
          setIsPeeking(false);
        } else {
          onClose(dontShowAgain);
        }
      } else if (e.key === 'ArrowRight') {
        sounds.playClick();
        setIsPeeking(false);
        if (isLast) {
          onClose(dontShowAgain);
        } else {
          setStepIndex((prev) => prev + 1);
        }
      } else if (e.key === 'ArrowLeft' && !isFirst) {
        sounds.playClick();
        setIsPeeking(false);
        setStepIndex((prev) => prev - 1);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isPeeking, isFirst, isLast, dontShowAgain, onClose]);

  if (!isOpen) return null;

  const handleNext = () => {
    setIsPeeking(false);
    if (isLast) {
      sounds.playStampSound();
      onClose(dontShowAgain);
    } else {
      sounds.playClick();
      setStepIndex((prev) => prev + 1);
    }
  };

  const handlePrev = () => {
    if (!isFirst) {
      sounds.playClick();
      setIsPeeking(false);
      setStepIndex((prev) => prev - 1);
    }
  };

  const handleSkip = () => {
    sounds.playClick();
    setIsPeeking(false);
    onClose(dontShowAgain);
  };

  // Compact bottom bar when user is peeking at the real highlighted app area
  if (isPeeking) {
    return (
      <div
        id="tutorial-overlay"
        role="dialog"
        aria-modal="false"
        aria-label={copy.modeLabel}
        className="fixed inset-0 z-[55] flex items-end justify-center p-3 pb-24 sm:pb-6 pointer-events-none"
      >
        <div
          onClick={() => setIsPeeking(false)}
          className="fixed inset-0 bg-slate-950/35 pointer-events-auto transition-opacity"
        />
        <div className="relative z-[70] w-full max-w-md bg-white rounded-3xl border-2 border-amber-400 shadow-2xl px-4 py-3.5 pointer-events-auto flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-bold text-amber-700 tabular-nums">
              {copy.stepOf(stepIndex + 1, TUTORIAL_STEPS.length)}・{copy.peekingLabel}
            </p>
            <p className="text-sm font-bold text-slate-900 truncate">
              {currentStep.emoji} {stepContent.title}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              sounds.playClick();
              setIsPeeking(false);
            }}
            className={`shrink-0 px-4 py-2.5 rounded-2xl text-xs font-bold text-white shadow-md flex items-center gap-1.5 transition-all active:scale-95 whitespace-nowrap ${currentStep.buttonBg}`}
          >
            <BookOpen className="w-4 h-4" />
            <span>{copy.backToGuide}</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      id="tutorial-overlay"
      role="dialog"
      aria-modal="true"
      aria-label={copy.modeLabel}
      className="fixed inset-0 z-[75] flex items-center justify-center p-3 sm:p-5"
    >
      {/* Strong, clean darkened backdrop so the white card has maximum contrast */}
      <div
        onClick={handleSkip}
        className="fixed inset-0 bg-slate-950/75 backdrop-blur-xs transition-opacity"
      />

      {/* Centered, generously sized, non-clipping card */}
      <div className="relative z-[80] w-full max-w-lg max-h-[88dvh] flex flex-col bg-white rounded-[28px] shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Sticky High-Contrast Header */}
        <div className={`${currentStep.headerBg} px-5 py-4 text-white shrink-0`}>
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="px-2.5 py-1 rounded-lg bg-white/20 text-xs font-bold tracking-wide tabular-nums shrink-0 whitespace-nowrap">
                {copy.stepOf(stepIndex + 1, TUTORIAL_STEPS.length)}
              </span>
              <span className="text-xs font-semibold text-white/95 truncate">
                {copy.modeLabel}
              </span>
            </div>

            <button
              id="tutorial-close-btn"
              type="button"
              onClick={handleSkip}
              aria-label={copy.skip}
              className="px-3 py-1.5 rounded-xl bg-white/20 hover:bg-white/30 text-xs font-bold text-white flex items-center gap-1 transition-colors shrink-0 whitespace-nowrap"
            >
              <span>{copy.skip}</span>
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Crisp Segmented Progress Bar */}
          <div className="grid grid-cols-7 gap-1.5 mt-3">
            {TUTORIAL_STEPS.map((step, idx) => (
              <button
                key={step.id}
                type="button"
                aria-label={`Step ${idx + 1}`}
                onClick={() => {
                  sounds.playClick();
                  setStepIndex(idx);
                }}
                className={`h-1.5 rounded-full transition-all ${
                  idx === stepIndex
                    ? 'bg-white'
                    : idx < stepIndex
                      ? 'bg-white/65 hover:bg-white/85'
                      : 'bg-white/25 hover:bg-white/45'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Scrollable Content Area */}
        <div className="p-5 sm:p-6 space-y-5 overflow-y-auto overscroll-contain flex-1 bg-white">
          {/* Focal Visual + Heading */}
          <div className="flex items-center gap-4">
            <div
              className={`w-16 h-16 rounded-2xl ${currentStep.accentBg} border-2 ${currentStep.accentBorder} flex items-center justify-center shrink-0 shadow-xs`}
            >
              <span className="text-4xl leading-none" role="img" aria-hidden="true">
                {currentStep.emoji}
              </span>
            </div>
            <div className="min-w-0 space-y-1">
              <p className={`text-xs font-bold flex items-center gap-1.5 ${currentStep.accentText}`}>
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{stepContent.badge}</span>
              </p>
              <h2 className="text-lg sm:text-xl font-black text-slate-900 leading-snug text-balance">
                {stepContent.title}
              </h2>
            </div>
          </div>

          {/* Clear, Larger Description */}
          <p className="text-sm sm:text-[15px] text-slate-700 font-medium leading-[1.8] text-pretty">
            {stepContent.description}
          </p>

          {/* Optional Numbered Checklist */}
          {stepContent.checklist && (
            <div className={`space-y-2.5 ${currentStep.accentBg} border ${currentStep.accentBorder} rounded-2xl p-4`}>
              {stepContent.checklist.map((item, idx) => (
                <div key={idx} className="flex items-start gap-2.5 text-sm font-semibold text-slate-800 leading-snug">
                  <CheckCircle2 className={`w-5 h-5 shrink-0 mt-0.5 ${currentStep.accentText}`} />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          )}

          {/* High-Contrast Tip Callout */}
          <div className="rounded-2xl bg-amber-50 border border-amber-200 border-l-4 border-l-amber-500 px-4 py-3 text-slate-800 space-y-0.5">
            <p className="text-xs font-bold text-amber-800 flex items-center gap-1">
              <Lightbulb className="w-3.5 h-3.5 text-amber-600" />
              <span>{copy.tipLabel}</span>
            </p>
            <p className="text-[13px] sm:text-sm font-semibold text-amber-950 leading-relaxed">
              {stepContent.tip}
            </p>
          </div>

          {/* Peek at Actual Highlighted Screen Button (when applicable) */}
          {hasTarget && (
            <button
              type="button"
              onClick={() => {
                sounds.playClick();
                setIsPeeking(true);
              }}
              className="w-full py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-colors active:scale-[0.99]"
            >
              <Eye className="w-4 h-4 text-slate-600" />
              <span>{copy.peekArea}</span>
            </button>
          )}
        </div>

        {/* Sticky Footer with Large Tappable Buttons */}
        <div className="px-5 py-4 bg-slate-50 border-t border-slate-200 space-y-3 shrink-0">
          {/* Numbered Step Switcher */}
          <div className="flex items-center justify-center gap-1.5">
            {TUTORIAL_STEPS.map((step, idx) => {
              const active = idx === stepIndex;
              return (
                <button
                  key={step.id}
                  type="button"
                  aria-label={`Step ${idx + 1}`}
                  onClick={() => {
                    sounds.playClick();
                    setStepIndex(idx);
                  }}
                  className={`w-7 h-7 rounded-full text-xs font-bold tabular-nums transition-all flex items-center justify-center ${
                    active
                      ? `${currentStep.barBg} text-white scale-110 shadow-xs`
                      : idx < stepIndex
                        ? 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                        : 'bg-white text-slate-400 border border-slate-200 hover:border-slate-300'
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2.5">
            <button
              id="tutorial-prev-btn"
              type="button"
              onClick={handlePrev}
              disabled={isFirst}
              className={`min-h-[48px] px-4 rounded-2xl text-sm font-bold flex items-center justify-center gap-1 border-2 transition-all whitespace-nowrap ${
                isFirst
                  ? 'bg-slate-100 text-slate-300 border-slate-200 cursor-not-allowed'
                  : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-300 active:scale-95'
              }`}
            >
              <ChevronLeft className="w-4 h-4" />
              <span>{copy.prev}</span>
            </button>

            <button
              id="tutorial-next-btn"
              type="button"
              onClick={handleNext}
              className={`min-h-[48px] flex-1 px-5 rounded-2xl text-sm sm:text-base font-bold text-white shadow-md active:scale-[0.98] transition-all flex items-center justify-center gap-1.5 whitespace-nowrap ${currentStep.buttonBg}`}
            >
              <span>{isLast ? copy.finish : copy.next}</span>
              {isLast ? <Sparkles className="w-4 h-4" /> : <ChevronRight className="w-5 h-5" />}
            </button>
          </div>

          {/* Preference & Reopen Hint */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 text-xs text-slate-500 font-medium pt-0.5">
            <label className="inline-flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={dontShowAgain}
                onChange={(e) => setDontShowAgain(e.target.checked)}
                className="rounded border-slate-300 text-rose-600 focus:ring-rose-500 w-4 h-4"
              />
              <span>{copy.dontShowAgain}</span>
            </label>
            <span className="text-xs text-slate-500">{copy.reopenHint}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
