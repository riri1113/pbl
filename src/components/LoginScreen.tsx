import React, { useEffect, useState } from 'react';
import {
  Lock,
  Eye,
  EyeOff,
  Fingerprint,
  ScanFace,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  User,
  Sparkles,
  RotateCcw,
  ArrowRight,
  KeyRound,
  ExternalLink,
  Copy,
  Check,
  HelpCircle,
} from 'lucide-react';
import { SupportedLang } from '../types';
import { useLanguage } from '../context/LanguageContext';
import { sounds } from '../utils/audio';
import {
  AuthProfile,
  BiometricEnvironment,
  BiometricErrorReason,
  authenticateDeviceBiometric,
  clearAuthProfile,
  detectDeviceAuthMethod,
  getBiometricEnvironment,
  hashPassword,
  loadAuthProfile,
  registerDeviceBiometric,
  saveAuthProfile,
  verifyPassword,
} from '../utils/auth';

interface LoginScreenProps {
  onAuthenticated: (displayName: string) => void;
  onResetAllData: () => void;
}

type ScreenMode = 'setup' | 'enroll-biometric' | 'login' | 'offer-biometric';

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_SECONDS = 15;

const COPY: Record<
  SupportedLang,
  {
    appBadge: string;
    appTitle: string;
    appSubtitle: string;
    setupTitle: string;
    setupDesc: string;
    nameLabel: string;
    namePlaceholder: string;
    passwordLabel: string;
    passwordPlaceholder: string;
    confirmLabel: string;
    confirmPlaceholder: string;
    strengthWeak: string;
    strengthMedium: string;
    strengthStrong: string;
    setupSubmit: string;
    saving: string;
    errNameEmpty: string;
    errPasswordShort: string;
    errPasswordMismatch: string;
    errCrypto: string;
    enrollTitle: string;
    enrollDesc: (method: string) => string;
    enrollBtn: (method: string) => string;
    enrolling: string;
    enrollSkip: string;
    enrollDone: string;
    enrollPrivacy: string;
    enrollUnsupported: string;
    enrollInsecure: string;
    enrollNotEnrolled: string;
    enrollIframeNote: string;
    enrollIframeTitle: string;
    openInBrowserBtn: string;
    copyUrlBtn: string;
    copiedUrlBtn: string;
    enrollCancelled: string;
    enrollFailed: string;
    enrollTipsTitle: string;
    enrollTipsIOS: string;
    enrollTipsAndroid: string;
    enrollTipsWindows: string;
    enrollTipsOther: string;
    setupBioFromLogin: (method: string) => string;
    setupBioPromptMsg: string;
    reEnrollBioHint: string;
    loginWelcome: (name: string) => string;
    loginSubtitle: string;
    loginBiometricBtn: (method: string) => string;
    loginBiometricRunning: string;
    orPassword: string;
    loginPasswordBtn: string;
    verifying: string;
    errWrongPassword: (left: number) => string;
    errLockedOut: (sec: number) => string;
    forgotBtn: string;
    forgotTitle: string;
    forgotDesc: string;
    forgotConfirm: string;
    forgotCancel: string;
    disableBiometric: string;
    biometricDisabledMsg: string;
    offerTitle: string;
    offerDesc: (method: string) => string;
    offerLater: string;
    securityNote: string;
  }
> = {
  ja: {
    appBadge: 'スタンプラリー ♡',
    appTitle: '日南・串間エモ旅',
    appSubtitle: 'Nichinan & Kushima Emo Trip',
    setupTitle: 'はじめにログイン設定をしよう',
    setupDesc: 'パスワードを設定すると、次回からこのスマホの顔認証や指紋認証でかんたんにログインできます。',
    nameLabel: 'ニックネーム',
    namePlaceholder: '例：みなみ',
    passwordLabel: 'パスワード（6文字以上）',
    passwordPlaceholder: '6文字以上で入力',
    confirmLabel: 'パスワード（確認用）',
    confirmPlaceholder: 'もう一度入力',
    strengthWeak: '短め',
    strengthMedium: '標準',
    strengthStrong: 'しっかり！',
    setupSubmit: 'パスワードを設定して次へ',
    saving: '安全に保存中...',
    errNameEmpty: 'ニックネームを入力してください。',
    errPasswordShort: 'パスワードは6文字以上で設定してください。',
    errPasswordMismatch: '確認用パスワードが一致しません。',
    errCrypto: 'この環境ではパスワードの暗号化が利用できません（HTTPS環境でお試しください）。',
    enrollTitle: 'かんたん認証を設定しますか？',
    enrollDesc: (m) => `この端末では「${m}」が使えます！登録しておくと、次回からパスワード入力なしでサッとログインできます。`,
    enrollBtn: (m) => `${m} を登録する`,
    enrolling: '端末の認証を確認中...',
    enrollSkip: 'あとで設定してアプリをはじめる',
    enrollDone: '生体認証の登録が完了しました！',
    enrollPrivacy: '※顔や指紋のデータは端末内のみで処理され、外部に送信・保存されません。',
    enrollUnsupported: 'このブラウザでは顔認証・指紋認証に対応していません。Safari や Chrome で開くか、パスワードでログインしてください。',
    enrollInsecure: '安全な接続（HTTPS）ではないため顔認証を起動できません。HTTPSのURLで開いてください。',
    enrollNotEnrolled: '端末側で顔認証・指紋認証（または画面ロック）が設定されていないため起動できませんでした。',
    enrollIframeTitle: 'プレビュー画面の制限について',
    enrollIframeNote: 'プレビュー枠内ではブラウザのセキュリティ制限により、顔認証・指紋認証を起動できません。下のボタンから別タブ（Safari / Chrome）で直接開くと利用できます！',
    openInBrowserBtn: 'ブラウザで直接開いて顔認証を使う',
    copyUrlBtn: 'URLをコピー',
    copiedUrlBtn: 'コピーしました！',
    enrollCancelled: '認証がキャンセルまたはタイムアウトされました。もう一度お試しいただくか、あとで設定できます。',
    enrollFailed: '生体認証を起動できませんでした。下のチェック項目を確認するか、パスワードでログインしてください。',
    enrollTipsTitle: '顔認証ができないときの確認ポイント',
    enrollTipsIOS: 'iPhone / iPad：Safari で直接開き、「設定」＞「Face IDとパスコード」でFace IDがONか確認してください。',
    enrollTipsAndroid: 'Android：Chrome で直接開き、「設定」＞「セキュリティ」で画面ロックと顔認証・指紋認証をONにしてください。',
    enrollTipsWindows: 'Windows：Edge / Chrome で開き、「設定」＞「アカウント」＞「サインイン オプション」で Windows Hello を設定してください。',
    enrollTipsOther: 'LINEなどのアプリ内ブラウザやプレビュー枠ではなく、Safari / Chrome で直接開くと動作します。',
    setupBioFromLogin: (m) => `${m} を設定する`,
    setupBioPromptMsg: 'パスワードで一度ログインすると、そのまま顔認証・指紋認証の登録画面へ進みます！',
    reEnrollBioHint: 'うまく認証できない場合は、パスワードでログインして再登録できます。',
    loginWelcome: (n) => `おかえりなさい、${n} さん ♡`,
    loginSubtitle: 'ログインしてスタンプラリーを続けよう',
    loginBiometricBtn: (m) => `${m} でログイン`,
    loginBiometricRunning: '認証中...',
    orPassword: 'またはパスワードでログイン',
    loginPasswordBtn: 'パスワードでログイン',
    verifying: '確認中...',
    errWrongPassword: (left) => `パスワードが違います（あと ${left} 回で一時ロック）`,
    errLockedOut: (sec) => `入力ミスが続いたため、あと ${sec} 秒お待ちください。`,
    forgotBtn: 'パスワードを忘れた場合',
    forgotTitle: 'アカウントをリセットしますか？',
    forgotDesc: 'パスワードを再設定するには、この端末に保存されているログイン情報・スタンプ・商品券データをすべて初期化します。',
    forgotConfirm: '初期化して再設定する',
    forgotCancel: 'キャンセル',
    disableBiometric: '生体認証を解除する',
    biometricDisabledMsg: '生体認証を解除しました。パスワードでログインできます。',
    offerTitle: 'ログイン成功！生体認証も使う？',
    offerDesc: (m) => `次回から「${m}」で1タップログインできるようにしますか？`,
    offerLater: 'このままアプリへ進む',
    securityNote: 'パスワードは暗号化（PBKDF2）して安全に保存されます',
  },
  en: {
    appBadge: 'Stamp Rally ♡',
    appTitle: 'Nichinan & Kushima Emo Trip',
    appSubtitle: 'Miyazaki Digital Stamp Rally',
    setupTitle: 'Set up your login',
    setupDesc: 'Create a password first—then unlock quickly with Face ID, fingerprint, or your device biometrics.',
    nameLabel: 'Nickname',
    namePlaceholder: 'e.g. Minami',
    passwordLabel: 'Password (6+ characters)',
    passwordPlaceholder: 'Enter 6 or more characters',
    confirmLabel: 'Confirm Password',
    confirmPlaceholder: 'Re-enter password',
    strengthWeak: 'Weak',
    strengthMedium: 'Good',
    strengthStrong: 'Strong!',
    setupSubmit: 'Save Password & Continue',
    saving: 'Securing...',
    errNameEmpty: 'Please enter a nickname.',
    errPasswordShort: 'Password must be at least 6 characters.',
    errPasswordMismatch: 'Passwords do not match.',
    errCrypto: 'Web Crypto is unavailable here. Please use HTTPS.',
    enrollTitle: 'Enable Quick Biometric Login?',
    enrollDesc: (m) => `Your device supports ${m}! Enable it now to sign in next time without typing your password.`,
    enrollBtn: (m) => `Enable ${m}`,
    enrolling: 'Waiting for device verification...',
    enrollSkip: 'Skip for now & enter app',
    enrollDone: 'Biometric login enabled!',
    enrollPrivacy: 'Biometric data stays securely on your device and is never sent or stored externally.',
    enrollUnsupported: 'This browser does not support biometric sign-in. Open in Safari or Chrome, or sign in with your password.',
    enrollInsecure: 'Biometric authentication requires a secure HTTPS connection.',
    enrollNotEnrolled: 'No device biometrics or screen lock is set up on this device yet.',
    enrollIframeTitle: 'Preview Frame Restriction',
    enrollIframeNote: 'Browsers block Face ID / fingerprint prompts inside embedded preview frames. Open the app directly in a new tab (Safari / Chrome) to use face login.',
    openInBrowserBtn: 'Open in Browser for Face Login',
    copyUrlBtn: 'Copy URL',
    copiedUrlBtn: 'Copied!',
    enrollCancelled: 'Verification was cancelled or timed out. You can retry or skip for now.',
    enrollFailed: 'Could not start biometric verification. Check the tips below or sign in with your password.',
    enrollTipsTitle: 'Troubleshooting tips',
    enrollTipsIOS: 'iPhone / iPad: Open directly in Safari and make sure Face ID & Passcode is enabled in Settings.',
    enrollTipsAndroid: 'Android: Open directly in Chrome and enable Screen Lock + Face/Fingerprint unlock in Settings.',
    enrollTipsWindows: 'Windows: Set up Windows Hello in Settings > Accounts > Sign-in options.',
    enrollTipsOther: 'Open directly in Safari or Chrome instead of an in-app browser or preview frame.',
    setupBioFromLogin: (m) => `Set up ${m}`,
    setupBioPromptMsg: 'Enter your password once to go straight to biometric setup!',
    reEnrollBioHint: 'If verification keeps failing, sign in with your password to re-register.',
    loginWelcome: (n) => `Welcome back, ${n} ♡`,
    loginSubtitle: 'Sign in to continue your stamp rally',
    loginBiometricBtn: (m) => `Sign in with ${m}`,
    loginBiometricRunning: 'Authenticating...',
    orPassword: 'or sign in with password',
    loginPasswordBtn: 'Sign in with Password',
    verifying: 'Verifying...',
    errWrongPassword: (left) => `Incorrect password (${left} tries left before cooldown).`,
    errLockedOut: (sec) => `Too many failed attempts. Please wait ${sec}s.`,
    forgotBtn: 'Forgot password?',
    forgotTitle: 'Reset local account?',
    forgotDesc: 'Resetting your password clears your saved login, stamps, and voucher data on this device.',
    forgotConfirm: 'Reset & Create New Login',
    forgotCancel: 'Cancel',
    disableBiometric: 'Turn off biometric login',
    biometricDisabledMsg: 'Biometric login disabled. You can sign in with your password.',
    offerTitle: 'Signed in! Add biometric login?',
    offerDesc: (m) => `Would you like to unlock with ${m} in one tap next time?`,
    offerLater: 'Continue to app',
    securityNote: 'Passwords are protected with salted PBKDF2 hashing',
  },
  zh: {
    appBadge: '集章活動 ♡',
    appTitle: '日南・串間感性之旅',
    appSubtitle: 'Nichinan & Kushima Emo Trip',
    setupTitle: '建立登入設定',
    setupDesc: '設定密碼後，即可啟用此手機的臉部辨識或指紋辨識，下次快速登入！',
    nameLabel: '暱稱',
    namePlaceholder: '例如：小南',
    passwordLabel: '密碼（6個字元以上）',
    passwordPlaceholder: '請輸入6個字元以上',
    confirmLabel: '確認密碼',
    confirmPlaceholder: '請再次輸入密碼',
    strengthWeak: '較弱',
    strengthMedium: '普通',
    strengthStrong: '強！',
    setupSubmit: '設定密碼並繼續',
    saving: '安全儲存中...',
    errNameEmpty: '請輸入暱稱。',
    errPasswordShort: '密碼長度需至少6個字元。',
    errPasswordMismatch: '兩次輸入的密碼不一致。',
    errCrypto: '目前環境無法使用加密功能（請使用 HTTPS）。',
    enrollTitle: '要啟用快速生物辨識嗎？',
    enrollDesc: (m) => `此裝置支援「${m}」！註冊後下次即可免輸入密碼快速登入。`,
    enrollBtn: (m) => `註冊 ${m}`,
    enrolling: '正在等待裝置驗證...',
    enrollSkip: '稍後設定，先開始使用',
    enrollDone: '已完成生物辨識註冊！',
    enrollPrivacy: '※臉部與指紋資料僅在裝置內處理，不會傳送或儲存至外部。',
    enrollUnsupported: '此瀏覽器不支援臉部／指紋辨識，請改用 Safari 或 Chrome 開啟，或使用密碼登入。',
    enrollInsecure: '需要 HTTPS 安全連線才能使用生物辨識。',
    enrollNotEnrolled: '此裝置尚未設定螢幕鎖定或臉部／指紋辨識。',
    enrollIframeTitle: '預覽畫面限制說明',
    enrollIframeNote: '瀏覽器在預覽框內會封鎖臉部／指紋辨識。請點擊下方按鈕以新分頁（Safari / Chrome）直接開啟即可使用！',
    openInBrowserBtn: '在瀏覽器中直接開啟以使用臉部辨識',
    copyUrlBtn: '複製網址',
    copiedUrlBtn: '已複製！',
    enrollCancelled: '已取消驗證或逾時，可重試或稍後設定。',
    enrollFailed: '無法啟動生物辨識，請參考下方提示或使用密碼登入。',
    enrollTipsTitle: '無法使用臉部辨識時的檢查項目',
    enrollTipsIOS: 'iPhone / iPad：請用 Safari 直接開啟，並確認「設定」中的 Face ID 與密碼已開啟。',
    enrollTipsAndroid: 'Android：請用 Chrome 直接開啟，並確認已設定螢幕鎖定與臉部／指紋辨識。',
    enrollTipsWindows: 'Windows：請在「設定」＞「帳戶」＞「登入選項」中設定 Windows Hello。',
    enrollTipsOther: '請勿在 App 內建瀏覽器或預覽框中開啟，改用 Safari / Chrome 直接開啟。',
    setupBioFromLogin: (m) => `設定 ${m}`,
    setupBioPromptMsg: '先輸入密碼登入一次，即可直接進入生物辨識註冊畫面！',
    reEnrollBioHint: '若無法驗證，可先用密碼登入後重新註冊。',
    loginWelcome: (n) => `歡迎回來，${n} ♡`,
    loginSubtitle: '登入以繼續你的集章之旅',
    loginBiometricBtn: (m) => `使用 ${m} 登入`,
    loginBiometricRunning: '驗證中...',
    orPassword: '或使用密碼登入',
    loginPasswordBtn: '使用密碼登入',
    verifying: '確認中...',
    errWrongPassword: (left) => `密碼錯誤（再錯 ${left} 次將暫時鎖定）`,
    errLockedOut: (sec) => `錯誤次數過多，請等待 ${sec} 秒。`,
    forgotBtn: '忘記密碼？',
    forgotTitle: '要重置帳號嗎？',
    forgotDesc: '重新設定密碼將會清除此裝置上保存的登入資訊、印章與商品券資料。',
    forgotConfirm: '重置並重新設定',
    forgotCancel: '取消',
    disableBiometric: '停用生物辨識',
    biometricDisabledMsg: '已停用生物辨識，請使用密碼登入。',
    offerTitle: '登入成功！要啟用生物辨識嗎？',
    offerDesc: (m) => `下次想使用「${m}」一鍵登入嗎？`,
    offerLater: '直接進入應用程式',
    securityNote: '密碼採用 PBKDF2 雜湊加密安全保護',
  },
  ko: {
    appBadge: '스탬프 랠리 ♡',
    appTitle: '니치난·쿠시마 감성여행',
    appSubtitle: 'Nichinan & Kushima Emo Trip',
    setupTitle: '로그인 설정하기',
    setupDesc: '비밀번호를 설정하면 다음부터 스마트폰의 얼굴·지문 인증으로 간편하게 로그인할 수 있어요.',
    nameLabel: '닉네임',
    namePlaceholder: '예: 미나미',
    passwordLabel: '비밀번호 (6자 이상)',
    passwordPlaceholder: '6자 이상 입력',
    confirmLabel: '비밀번호 확인',
    confirmPlaceholder: '한 번 더 입력',
    strengthWeak: '약함',
    strengthMedium: '보통',
    strengthStrong: '안전!',
    setupSubmit: '비밀번호 설정 후 계속',
    saving: '안전하게 저장 중...',
    errNameEmpty: '닉네임을 입력해 주세요.',
    errPasswordShort: '비밀번호는 6자 이상으로 설정해 주세요.',
    errPasswordMismatch: '비밀번호가 일치하지 않습니다.',
    errCrypto: '이 환경에서는 암호화를 사용할 수 없습니다 (HTTPS 필요).',
    enrollTitle: '생체 인증을 등록할까요?',
    enrollDesc: (m) => `이 기기에서는 "${m}"을(를) 사용할 수 있어요! 등록하면 다음부터 비밀번호 없이 바로 로그인할 수 있습니다.`,
    enrollBtn: (m) => `${m} 등록하기`,
    enrolling: '기기 인증 확인 중...',
    enrollSkip: '나중에 설정하고 시작하기',
    enrollDone: '생체 인증 등록 완료!',
    enrollPrivacy: '※얼굴·지문 정보는 기기 내부에서만 처리되며 외부로 전송되지 않습니다.',
    enrollUnsupported: '이 브라우저에서는 얼굴·지문 인증을 지원하지 않습니다. Safari 또는 Chrome에서 열거나 비밀번호로 로그인해 주세요.',
    enrollInsecure: '생체 인증은 HTTPS 보안 연결에서만 사용할 수 있습니다.',
    enrollNotEnrolled: '기기에 화면 잠금 또는 얼굴·지문 인증이 아직 설정되어 있지 않습니다.',
    enrollIframeTitle: '미리보기 프레임 제한 안내',
    enrollIframeNote: '브라우저 보안 정책으로 미리보기 프레임 내에서는 얼굴·지문 인증을 열 수 없습니다. 아래 버튼으로 새 탭(Safari / Chrome)에서 직접 열어 주세요!',
    openInBrowserBtn: '브라우저에서 직접 열어 얼굴 인증 사용',
    copyUrlBtn: 'URL 복사',
    copiedUrlBtn: '복사됨!',
    enrollCancelled: '인증이 취소되었거나 시간이 초과되었습니다. 다시 시도하거나 나중에 설정할 수 있어요.',
    enrollFailed: '생체 인증을 시작하지 못했습니다. 아래 안내를 확인하거나 비밀번호로 로그인해 주세요.',
    enrollTipsTitle: '얼굴 인증이 안 될 때 확인해 보세요',
    enrollTipsIOS: 'iPhone / iPad: Safari에서 직접 열고 설정 > Face ID 및 암호가 켜져 있는지 확인하세요.',
    enrollTipsAndroid: 'Android: Chrome에서 직접 열고 설정 > 보안에서 화면 잠금 및 얼굴·지문 인증을 켜세요.',
    enrollTipsWindows: 'Windows: 설정 > 계정 > 로그인 옵션에서 Windows Hello를 설정하세요.',
    enrollTipsOther: '앱 내 브라우저나 미리보기 대신 Safari / Chrome에서 직접 열어 주세요.',
    setupBioFromLogin: (m) => `${m} 설정하기`,
    setupBioPromptMsg: '비밀번호로 한 번 로그인하면 바로 생체 인증 등록 화면으로 이동합니다!',
    reEnrollBioHint: '인증이 계속 실패하면 비밀번호로 로그인해 다시 등록할 수 있어요.',
    loginWelcome: (n) => `다시 오셨네요, ${n}님 ♡`,
    loginSubtitle: '로그인하고 스탬프 랠리를 이어가세요',
    loginBiometricBtn: (m) => `${m}(으)로 로그인`,
    loginBiometricRunning: '인증 중...',
    orPassword: '또는 비밀번호로 로그인',
    loginPasswordBtn: '비밀번호로 로그인',
    verifying: '확인 중...',
    errWrongPassword: (left) => `비밀번호가 올바르지 않습니다 (${left}회 남음).`,
    errLockedOut: (sec) => `시도 횟수를 초과했습니다. ${sec}초 후 다시 시도해 주세요.`,
    forgotBtn: '비밀번호를 잊으셨나요?',
    forgotTitle: '계정을 초기화할까요?',
    forgotDesc: '비밀번호를 재설정하면 이 기기에 저장된 로그인 정보, 스탬프, 상품권 데이터가 모두 초기화됩니다.',
    forgotConfirm: '초기화하고 재설정',
    forgotCancel: '취소',
    disableBiometric: '생체 인증 해제',
    biometricDisabledMsg: '생체 인증이 해제되었습니다. 비밀번호로 로그인할 수 있어요.',
    offerTitle: '로그인 성공! 생체 인증도 켤까요?',
    offerDesc: (m) => `다음부터 "${m}"으로 원탭 로그인할까요?`,
    offerLater: '앱으로 계속 이동',
    securityNote: '비밀번호는 PBKDF2 암호화로 안전하게 보호됩니다',
  },
};

function getPasswordStrength(pw: string): 0 | 1 | 2 | 3 {
  if (!pw) return 0;
  let score = 0;
  if (pw.length >= 6) score++;
  if (pw.length >= 10 || (/[A-Za-z]/.test(pw) && /[0-9]/.test(pw))) score++;
  if (/[^A-Za-z0-9]/.test(pw) || (pw.length >= 12 && /[A-Z]/.test(pw))) score++;
  return Math.max(1, Math.min(3, score)) as 1 | 2 | 3;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  onAuthenticated,
  onResetAllData,
}) => {
  const { lang, setLang, languages } = useLanguage();
  const copy = COPY[lang] || COPY.ja;
  const deviceAuth = detectDeviceAuthMethod(lang);

  const [profile, setProfile] = useState<AuthProfile | null>(() => loadAuthProfile());
  const [mode, setMode] = useState<ScreenMode>(() => (loadAuthProfile() ? 'login' : 'setup'));
  const [bioEnv, setBioEnv] = useState<BiometricEnvironment | null>(null);
  const [lastBioReason, setLastBioReason] = useState<BiometricErrorReason | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [wantEnrollAfterLogin, setWantEnrollAfterLogin] = useState(false);

  // Setup / Login form state
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [showForgotConfirm, setShowForgotConfirm] = useState(false);

  // Rate-limit state for failed password guesses
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [lockoutUntil, setLockoutUntil] = useState<number>(0);
  const [lockoutRemaining, setLockoutRemaining] = useState<number>(0);

  const currentUrl = typeof window !== 'undefined' ? window.location.href : '';

  useEffect(() => {
    let mounted = true;
    getBiometricEnvironment().then((env) => {
      if (mounted) setBioEnv(env);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const canAttemptWebAuthn =
    bioEnv === null ? true : bioEnv.secureContext && bioEnv.hasWebAuthn;

  const showIframeHelper = Boolean(
    lastBioReason === 'iframe' ||
      (bioEnv?.inIframe && bioEnv.blockedByIframePolicy)
  );

  const getOsTip = (): string => {
    if (deviceAuth.os === 'ios') return copy.enrollTipsIOS;
    if (deviceAuth.os === 'android') return copy.enrollTipsAndroid;
    if (deviceAuth.os === 'windows') return copy.enrollTipsWindows;
    return copy.enrollTipsOther;
  };

  const applyBiometricError = (reason: BiometricErrorReason) => {
    setLastBioReason(reason);
    if (reason === 'unsupported') setErrorMsg(copy.enrollUnsupported);
    else if (reason === 'insecure') setErrorMsg(copy.enrollInsecure);
    else if (reason === 'not-enrolled') setErrorMsg(copy.enrollNotEnrolled);
    else if (reason === 'iframe') setErrorMsg(copy.enrollIframeNote);
    else if (reason === 'cancelled') setErrorMsg(copy.enrollCancelled);
    else setErrorMsg(copy.enrollFailed);
  };

  const handleCopyUrl = async () => {
    if (!currentUrl) return;
    sounds.playClick();
    try {
      await navigator.clipboard.writeText(currentUrl);
      setCopiedUrl(true);
      window.setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      // Clipboard blocked in restricted frame; user can still tap the direct link
    }
  };

  useEffect(() => {
    if (!lockoutUntil) return;
    const tick = () => {
      const rem = Math.max(0, Math.ceil((lockoutUntil - Date.now()) / 1000));
      setLockoutRemaining(rem);
      if (rem === 0) {
        setLockoutUntil(0);
        setFailedAttempts(0);
        setErrorMsg(null);
      }
    };
    tick();
    const id = window.setInterval(tick, 500);
    return () => window.clearInterval(id);
  }, [lockoutUntil]);

  const BiometricIcon = deviceAuth.type === 'face' ? ScanFace : Fingerprint;
  const strength = getPasswordStrength(password);

  const handleSetupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const trimmedName = displayName.trim();
    if (!trimmedName) {
      setErrorMsg(copy.errNameEmpty);
      return;
    }
    if (password.length < 6) {
      setErrorMsg(copy.errPasswordShort);
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg(copy.errPasswordMismatch);
      return;
    }

    setIsBusy(true);
    try {
      const { hash, salt, iterations } = await hashPassword(password);
      const nextProfile: AuthProfile = {
        displayName: trimmedName.slice(0, 24),
        passwordHash: hash,
        salt,
        iterations,
        biometricEnabled: false,
        credentialId: null,
        deviceAuthLabel: deviceAuth.shortLabel,
        createdAt: new Date().toISOString(),
      };
      saveAuthProfile(nextProfile);
      setProfile(nextProfile);
      setPassword('');
      setConfirmPassword('');
      sounds.playStampSound();
      setMode('enroll-biometric');
    } catch {
      setErrorMsg(copy.errCrypto);
    } finally {
      setIsBusy(false);
    }
  };

  const handleEnrollBiometric = async () => {
    if (!profile) return;
    setErrorMsg(null);
    setInfoMsg(null);
    setLastBioReason(null);
    setIsBusy(true);
    sounds.playClick();

    const result = await registerDeviceBiometric(profile.displayName);
    setIsBusy(false);

    if (result.ok && result.credentialId) {
      const updated: AuthProfile = {
        ...profile,
        biometricEnabled: true,
        credentialId: result.credentialId,
        deviceAuthLabel: deviceAuth.label,
      };
      saveAuthProfile(updated);
      setProfile(updated);
      setLastBioReason(null);
      setInfoMsg(copy.enrollDone);
      sounds.playStampSound();
      window.setTimeout(() => {
        onAuthenticated(updated.displayName);
      }, 650);
      return;
    }

    if ('reason' in result) {
      applyBiometricError(result.reason);
    } else {
      applyBiometricError('error');
    }
  };

  const handleBiometricLogin = async () => {
    if (!profile?.biometricEnabled || !profile.credentialId) return;
    setErrorMsg(null);
    setInfoMsg(null);
    setLastBioReason(null);
    setIsBusy(true);
    sounds.playClick();

    const result = await authenticateDeviceBiometric(profile.credentialId);
    setIsBusy(false);

    if (result.ok) {
      sounds.playStampSound();
      onAuthenticated(profile.displayName);
      return;
    }

    if ('reason' in result) {
      applyBiometricError(result.reason);
    } else {
      applyBiometricError('error');
    }
  };

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    if (lockoutRemaining > 0) {
      setErrorMsg(copy.errLockedOut(lockoutRemaining));
      return;
    }
    if (!password) return;

    setErrorMsg(null);
    setInfoMsg(null);
    setIsBusy(true);

    const ok = await verifyPassword(password, profile);
    setIsBusy(false);

    if (ok) {
      setPassword('');
      setFailedAttempts(0);
      setLastBioReason(null);
      sounds.playStampSound();
      if (wantEnrollAfterLogin || (!profile.biometricEnabled && canAttemptWebAuthn)) {
        setWantEnrollAfterLogin(false);
        setMode('offer-biometric');
      } else {
        onAuthenticated(profile.displayName);
      }
      return;
    }

    const nextAttempts = failedAttempts + 1;
    setFailedAttempts(nextAttempts);
    setPassword('');
    if (nextAttempts >= MAX_FAILED_ATTEMPTS) {
      setLockoutUntil(Date.now() + LOCKOUT_SECONDS * 1000);
      setLockoutRemaining(LOCKOUT_SECONDS);
      setErrorMsg(copy.errLockedOut(LOCKOUT_SECONDS));
    } else {
      setErrorMsg(copy.errWrongPassword(MAX_FAILED_ATTEMPTS - nextAttempts));
    }
  };

  const handleDisableBiometric = () => {
    if (!profile) return;
    sounds.playClick();
    const updated: AuthProfile = {
      ...profile,
      biometricEnabled: false,
      credentialId: null,
    };
    saveAuthProfile(updated);
    setProfile(updated);
    setErrorMsg(null);
    setInfoMsg(copy.biometricDisabledMsg);
  };

  const handleConfirmReset = () => {
    sounds.playClick();
    clearAuthProfile();
    onResetAllData();
    setProfile(null);
    setDisplayName('');
    setPassword('');
    setConfirmPassword('');
    setErrorMsg(null);
    setInfoMsg(null);
    setFailedAttempts(0);
    setLockoutUntil(0);
    setShowForgotConfirm(false);
    setMode('setup');
  };

  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center p-4 bg-gradient-to-br from-rose-50 via-pink-50 to-amber-50">
      {/* Compact Language Switcher */}
      <div className="w-full max-w-md flex justify-end gap-1 mb-3">
        {languages.map((item) => (
          <button
            key={item.code}
            type="button"
            onClick={() => {
              sounds.playClick();
              setLang(item.code);
            }}
            className={`px-2.5 py-1 rounded-full text-xs font-bold whitespace-nowrap transition-all border ${
              item.code === lang
                ? 'bg-rose-500 text-white border-rose-500 shadow-xs'
                : 'bg-white/90 text-slate-600 border-pink-100 hover:bg-pink-50'
            }`}
          >
            <span className="mr-1">{item.flag}</span>
            <span className="hidden xs:inline">{item.nativeLabel}</span>
          </button>
        ))}
      </div>

      {/* Main Card */}
      <div className="w-full max-w-md bg-white rounded-[32px] border-2 border-pink-100 shadow-xl shadow-pink-200/50 overflow-hidden animate-in fade-in zoom-in-95 duration-300">
        {/* Top Gradient Brand Banner */}
        <div className="bg-gradient-to-r from-rose-400 via-pink-400 to-amber-300 px-6 py-7 text-white text-center relative overflow-hidden">
          <div className="relative z-10 flex flex-col items-center">
            <div className="w-16 h-16 rounded-3xl bg-white/95 text-rose-500 shadow-md flex items-center justify-center text-4xl border-2 border-white -rotate-3 mb-3">
              🌴
            </div>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/25 backdrop-blur-xs text-xs font-bold border border-white/30 mb-1.5 whitespace-nowrap">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{copy.appBadge}</span>
            </span>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight drop-shadow-xs text-balance">
              {copy.appTitle}
            </h1>
            <p className="text-xs text-pink-50 font-semibold tracking-wider mt-0.5">
              {copy.appSubtitle}
            </p>
          </div>
        </div>

        {/* Card Body */}
        <div className="p-6 space-y-4">
          {/* MODE 1: INITIAL PASSWORD SETUP */}
          {mode === 'setup' && (
            <form onSubmit={handleSetupSubmit} className="space-y-4">
              <div className="space-y-1.5 text-center">
                <h2 className="text-lg sm:text-xl font-black text-slate-800 flex items-center justify-center gap-1.5 text-balance">
                  <KeyRound className="w-5 h-5 text-rose-500 shrink-0" />
                  <span>{copy.setupTitle}</span>
                </h2>
                <p className="text-sm text-slate-500 font-medium leading-relaxed text-pretty">
                  {copy.setupDesc}
                </p>
              </div>

              {/* Nickname */}
              <div className="space-y-1">
                <label
                  htmlFor="auth-setup-name"
                  className="text-xs sm:text-[13px] font-bold text-slate-700 flex items-center gap-1"
                >
                  <User className="w-3.5 h-3.5 text-rose-400" />
                  <span>{copy.nameLabel}</span>
                </label>
                <input
                  id="auth-setup-name"
                  type="text"
                  maxLength={24}
                  autoComplete="nickname"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder={copy.namePlaceholder}
                  className="w-full px-3.5 py-2.5 rounded-2xl bg-pink-50/50 focus:bg-white border-2 border-pink-100 focus:border-rose-400 text-sm font-semibold text-slate-800 placeholder:text-slate-400 placeholder:font-normal focus:outline-none transition-all"
                />
              </div>

              {/* Password */}
              <div className="space-y-1">
                <label
                  htmlFor="auth-setup-password"
                  className="text-xs sm:text-[13px] font-bold text-slate-700 flex items-center gap-1"
                >
                  <Lock className="w-3.5 h-3.5 text-rose-400" />
                  <span>{copy.passwordLabel}</span>
                </label>
                <div className="relative">
                  <input
                    id="auth-setup-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={copy.passwordPlaceholder}
                    className="w-full pl-3.5 pr-11 py-2.5 rounded-2xl bg-pink-50/50 focus:bg-white border-2 border-pink-100 focus:border-rose-400 text-sm font-semibold text-slate-800 placeholder:text-slate-400 placeholder:font-normal focus:outline-none transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label="Toggle password visibility"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-rose-500 p-1"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                {/* Strength meter */}
                {password.length > 0 && (
                  <div className="flex items-center gap-2 pt-1">
                    <div className="flex-1 flex gap-1">
                      <span
                        className={`h-1.5 flex-1 rounded-full transition-colors ${
                          strength >= 1
                            ? strength === 1
                              ? 'bg-rose-400'
                              : strength === 2
                                ? 'bg-amber-400'
                                : 'bg-emerald-500'
                            : 'bg-slate-200'
                        }`}
                      />
                      <span
                        className={`h-1.5 flex-1 rounded-full transition-colors ${
                          strength >= 2
                            ? strength === 2
                              ? 'bg-amber-400'
                              : 'bg-emerald-500'
                            : 'bg-slate-200'
                        }`}
                      />
                      <span
                        className={`h-1.5 flex-1 rounded-full transition-colors ${
                          strength >= 3 ? 'bg-emerald-500' : 'bg-slate-200'
                        }`}
                      />
                    </div>
                    <span
                      className={`text-xs font-bold whitespace-nowrap ${
                        strength === 1
                          ? 'text-rose-500'
                          : strength === 2
                            ? 'text-amber-600'
                            : 'text-emerald-600'
                      }`}
                    >
                      {strength === 1
                        ? copy.strengthWeak
                        : strength === 2
                          ? copy.strengthMedium
                          : copy.strengthStrong}
                    </span>
                  </div>
                )}
              </div>

              {/* Confirm Password */}
              <div className="space-y-1">
                <label
                  htmlFor="auth-setup-confirm"
                  className="text-xs sm:text-[13px] font-bold text-slate-700 flex items-center gap-1"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-rose-400" />
                  <span>{copy.confirmLabel}</span>
                </label>
                <input
                  id="auth-setup-confirm"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder={copy.confirmPlaceholder}
                  className="w-full px-3.5 py-2.5 rounded-2xl bg-pink-50/50 focus:bg-white border-2 border-pink-100 focus:border-rose-400 text-sm font-semibold text-slate-800 placeholder:text-slate-400 placeholder:font-normal focus:outline-none transition-all"
                />
              </div>

              {errorMsg && (
                <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 text-xs sm:text-[13px] font-semibold flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <button
                id="auth-setup-submit-btn"
                type="submit"
                disabled={isBusy}
                className="w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-rose-400 via-pink-500 to-amber-400 hover:opacity-95 text-white font-bold text-sm shadow-md shadow-pink-200 active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-60"
              >
                <span>{isBusy ? copy.saving : copy.setupSubmit}</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>
            </form>
          )}

          {/* MODE 2 / 4: BIOMETRIC ENROLLMENT (after initial setup or password login) */}
          {(mode === 'enroll-biometric' || mode === 'offer-biometric') && profile && (
            <div className="space-y-4 text-center py-1">
              <div className="w-16 h-16 rounded-3xl bg-gradient-to-br from-emerald-400 to-teal-500 text-white mx-auto flex items-center justify-center shadow-md shadow-emerald-200">
                <BiometricIcon className="w-9 h-9" />
              </div>

              <div className="space-y-1.5">
                <h2 className="text-lg sm:text-xl font-black text-slate-800 text-balance">
                  {mode === 'offer-biometric' ? copy.offerTitle : copy.enrollTitle}
                </h2>
                <p className="text-sm text-slate-600 font-medium leading-relaxed text-pretty">
                  {!canAttemptWebAuthn
                    ? bioEnv?.secureContext === false
                      ? copy.enrollInsecure
                      : copy.enrollUnsupported
                    : mode === 'offer-biometric'
                      ? copy.offerDesc(deviceAuth.label)
                      : copy.enrollDesc(deviceAuth.label)}
                </p>
              </div>

              {infoMsg && (
                <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs sm:text-[13px] font-bold flex items-center justify-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{infoMsg}</span>
                </div>
              )}

              {showIframeHelper && (
                <div className="p-3.5 rounded-2xl bg-amber-50 border-2 border-amber-200 text-amber-950 text-sm space-y-2.5 text-left">
                  <div className="flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <p className="font-bold text-amber-900">{copy.enrollIframeTitle}</p>
                      <p className="text-xs sm:text-[13px] font-medium leading-relaxed text-amber-900/90">
                        {copy.enrollIframeNote}
                      </p>
                    </div>
                  </div>
                  {currentUrl && (
                    <div className="flex flex-wrap gap-2 pt-0.5">
                      <a
                        href={currentUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 min-w-[180px] py-2 px-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-xs transition-all"
                      >
                        <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                        <span>{copy.openInBrowserBtn}</span>
                      </a>
                      <button
                        type="button"
                        onClick={handleCopyUrl}
                        className="py-2 px-3 rounded-xl bg-white hover:bg-amber-100 text-amber-800 border border-amber-300 font-bold text-xs flex items-center justify-center gap-1 transition-all whitespace-nowrap"
                      >
                        {copiedUrl ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>{copiedUrl ? copy.copiedUrlBtn : copy.copyUrlBtn}</span>
                      </button>
                    </div>
                  )}
                </div>
              )}

              {errorMsg && !showIframeHelper && (
                <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs sm:text-[13px] font-semibold space-y-2 text-left leading-relaxed">
                  <div className="flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <span>{errorMsg}</span>
                  </div>
                  <div className="pt-1.5 border-t border-amber-200/70 text-xs font-medium text-amber-900/90 flex items-start gap-1.5">
                    <HelpCircle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold text-amber-900">{copy.enrollTipsTitle}</p>
                      <p>{getOsTip()}</p>
                    </div>
                  </div>
                </div>
              )}

              {canAttemptWebAuthn && (
                <button
                  id="auth-enroll-biometric-btn"
                  type="button"
                  onClick={handleEnrollBiometric}
                  disabled={isBusy}
                  className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-emerald-400 to-teal-500 hover:opacity-95 text-white font-bold text-sm shadow-md shadow-emerald-200 active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  <BiometricIcon className="w-5 h-5 shrink-0" />
                  <span>{isBusy ? copy.enrolling : copy.enrollBtn(deviceAuth.label)}</span>
                </button>
              )}

              <button
                id="auth-enroll-skip-btn"
                type="button"
                onClick={() => {
                  sounds.playClick();
                  onAuthenticated(profile.displayName);
                }}
                disabled={isBusy}
                className="w-full py-2.5 px-4 rounded-2xl bg-pink-50 hover:bg-pink-100 text-rose-600 border border-pink-200 font-bold text-sm transition-all active:scale-[0.98]"
              >
                {mode === 'offer-biometric' ? copy.offerLater : copy.enrollSkip}
              </button>

              <p className="text-xs text-slate-500 font-medium leading-relaxed">
                {copy.enrollPrivacy}
              </p>
            </div>
          )}

          {/* MODE 3: LOGIN */}
          {mode === 'login' && profile && (
            <div className="space-y-4">
              <div className="text-center space-y-1">
                <h2 className="text-lg sm:text-xl font-black text-slate-800 text-balance">
                  {copy.loginWelcome(profile.displayName)}
                </h2>
                <p className="text-sm text-slate-500 font-medium">
                  {copy.loginSubtitle}
                </p>
              </div>

              {/* Primary Device Biometric Button when enrolled */}
              {profile.biometricEnabled && profile.credentialId && (
                <div className="space-y-2">
                  <button
                    id="auth-login-biometric-btn"
                    type="button"
                    onClick={handleBiometricLogin}
                    disabled={isBusy}
                    className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-emerald-400 to-teal-500 hover:opacity-95 text-white font-bold text-sm shadow-md shadow-emerald-200 active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-60"
                  >
                    <BiometricIcon className="w-5 h-5 shrink-0" />
                    <span>
                      {isBusy
                        ? copy.loginBiometricRunning
                        : copy.loginBiometricBtn(deviceAuth.label)}
                    </span>
                  </button>

                  <div className="flex items-center gap-2 py-1">
                    <span className="h-px flex-1 bg-pink-100" />
                    <span className="text-xs font-medium text-slate-400">
                      {copy.orPassword}
                    </span>
                    <span className="h-px flex-1 bg-pink-100" />
                  </div>
                </div>
              )}

              {/* Password Form */}
              <form onSubmit={handlePasswordLogin} className="space-y-3">
                <div className="relative">
                  <Lock className="w-4 h-4 text-rose-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="auth-login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={lockoutRemaining > 0}
                    placeholder={copy.passwordPlaceholder}
                    className="w-full pl-10 pr-11 py-3 rounded-2xl bg-pink-50/50 focus:bg-white border-2 border-pink-100 focus:border-rose-400 text-sm font-semibold text-slate-800 placeholder:text-slate-400 placeholder:font-normal focus:outline-none transition-all disabled:opacity-50"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label="Toggle password visibility"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-rose-500 p-1"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                {infoMsg && (
                  <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs sm:text-[13px] font-semibold flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{infoMsg}</span>
                  </div>
                )}

                {errorMsg && lastBioReason === 'iframe' && currentUrl ? (
                  <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs sm:text-[13px] space-y-2 leading-relaxed">
                    <div className="flex items-start gap-2 font-semibold">
                      <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                      <span>{errorMsg}</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <a
                        href={currentUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 min-w-[170px] py-2 px-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs flex items-center justify-center gap-1.5"
                      >
                        <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                        <span>{copy.openInBrowserBtn}</span>
                      </a>
                      <button
                        type="button"
                        onClick={handleCopyUrl}
                        className="py-2 px-3 rounded-xl bg-white hover:bg-amber-100 text-amber-800 border border-amber-300 font-bold text-xs flex items-center gap-1 whitespace-nowrap"
                      >
                        {copiedUrl ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedUrl ? copy.copiedUrlBtn : copy.copyUrlBtn}</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  errorMsg && (
                    <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 text-xs sm:text-[13px] font-semibold space-y-1 leading-relaxed">
                      <div className="flex items-start gap-2">
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                        <span>{errorMsg}</span>
                      </div>
                      {lastBioReason && profile.biometricEnabled && (
                        <p className="text-xs font-medium text-rose-500 pl-6">
                          {copy.reEnrollBioHint}
                        </p>
                      )}
                    </div>
                  )
                )}

                <button
                  id="auth-login-submit-btn"
                  type="submit"
                  disabled={isBusy || !password || lockoutRemaining > 0}
                  className="w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-rose-400 via-pink-500 to-amber-400 hover:opacity-95 text-white font-bold text-sm shadow-md shadow-pink-200 active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isBusy ? copy.verifying : copy.loginPasswordBtn}
                </button>
              </form>

              {/* Secondary Links */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs font-semibold">
                {profile.biometricEnabled ? (
                  <button
                    type="button"
                    onClick={handleDisableBiometric}
                    className="text-slate-400 hover:text-slate-600 underline underline-offset-2"
                  >
                    {copy.disableBiometric}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      sounds.playClick();
                      setWantEnrollAfterLogin(true);
                      setErrorMsg(null);
                      setInfoMsg(copy.setupBioPromptMsg);
                    }}
                    className="text-emerald-600 hover:text-emerald-700 underline underline-offset-2 flex items-center gap-1"
                  >
                    <BiometricIcon className="w-3.5 h-3.5" />
                    <span>{copy.setupBioFromLogin(deviceAuth.shortLabel)}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    sounds.playClick();
                    setShowForgotConfirm((prev) => !prev);
                  }}
                  className="text-rose-400 hover:text-rose-600 underline underline-offset-2"
                >
                  {copy.forgotBtn}
                </button>
              </div>

              {/* Inline Reset Confirmation */}
              {showForgotConfirm && (
                <div className="p-3.5 rounded-2xl bg-rose-50/90 border-2 border-rose-200 space-y-2.5 text-sm">
                  <p className="font-bold text-rose-700 flex items-center gap-1.5">
                    <RotateCcw className="w-4 h-4" />
                    <span>{copy.forgotTitle}</span>
                  </p>
                  <p className="text-slate-600 font-medium leading-relaxed text-xs sm:text-[13px]">
                    {copy.forgotDesc}
                  </p>
                  <div className="flex items-center gap-2 justify-end">
                    <button
                      type="button"
                      onClick={() => setShowForgotConfirm(false)}
                      className="px-3.5 py-1.5 rounded-full bg-white text-slate-600 border border-slate-200 font-semibold text-xs whitespace-nowrap"
                    >
                      {copy.forgotCancel}
                    </button>
                    <button
                      id="auth-reset-confirm-btn"
                      type="button"
                      onClick={handleConfirmReset}
                      className="px-3.5 py-1.5 rounded-full bg-rose-500 hover:bg-rose-600 text-white font-bold text-xs whitespace-nowrap"
                    >
                      {copy.forgotConfirm}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Footer Security Badge */}
          <div className="pt-2 border-t border-pink-50 flex items-center justify-center gap-1.5 text-xs text-slate-400 font-medium">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
            <span>{copy.securityNote}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
