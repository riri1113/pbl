import { SupportedLang } from '../types';

export interface AuthProfile {
  displayName: string;
  passwordHash: string;
  salt: string;
  iterations: number;
  biometricEnabled: boolean;
  credentialId: string | null;
  deviceAuthLabel: string;
  createdAt: string;
}

export interface DeviceAuthInfo {
  type: 'face' | 'fingerprint' | 'biometric';
  label: string;
  shortLabel: string;
  os: 'ios' | 'android' | 'mac' | 'windows' | 'chromeos' | 'other';
}

export interface BiometricEnvironment {
  secureContext: boolean;
  hasWebAuthn: boolean;
  platformAvailable: boolean;
  inIframe: boolean;
  blockedByIframePolicy: boolean;
}

export type BiometricErrorReason =
  | 'unsupported'
  | 'insecure'
  | 'iframe'
  | 'cancelled'
  | 'not-enrolled'
  | 'error';

export type BiometricResult =
  | { ok: true; credentialId?: string }
  | { ok: false; reason: BiometricErrorReason; errorName?: string };

const STORAGE_AUTH_KEY = 'nichinan_kushima_auth_v1';
const PBKDF2_ITERATIONS = 210_000;
const HASH_BITS = 256;

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(base64url: string): Uint8Array {
  const padded = base64url.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  const binary = atob(padded + '='.repeat(padLen));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

function isIpAddress(host: string): boolean {
  if (!host) return true;
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) return true;
  if (host.includes(':')) return true;
  return false;
}

function getSafeRpId(): string | undefined {
  if (typeof window === 'undefined') return undefined;
  const host = window.location.hostname;
  if (!host || isIpAddress(host)) return undefined;
  return host;
}

export function detectDeviceAuthMethod(lang: SupportedLang): DeviceAuthInfo {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent || '' : '';
  const platform = typeof navigator !== 'undefined' ? navigator.platform || '' : '';
  const isIOS =
    /iPhone|iPad|iPod/i.test(ua) ||
    (platform === 'MacIntel' && typeof navigator !== 'undefined' && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/i.test(ua);
  const isChromeOS = /CrOS/i.test(ua);
  const isMac = /Macintosh|Mac OS X/i.test(ua) && !isIOS;
  const isWindows = /Windows/i.test(ua);

  if (isIOS) {
    return {
      type: 'face',
      os: 'ios',
      label: 'Face ID / Touch ID',
      shortLabel: 'Face ID / Touch ID',
    };
  }

  if (isAndroid) {
    return {
      type: 'face',
      os: 'android',
      label:
        lang === 'en'
          ? 'Face / Fingerprint Unlock'
          : lang === 'zh'
            ? '臉部 / 指紋辨識'
            : lang === 'ko'
              ? '얼굴 / 지문 인증'
              : '顔認証・指紋認証',
      shortLabel:
        lang === 'en'
          ? 'Biometrics'
          : lang === 'zh'
            ? '臉部/指紋'
            : lang === 'ko'
              ? '얼굴/지문'
              : '顔・指紋認証',
    };
  }

  if (isChromeOS) {
    return {
      type: 'biometric',
      os: 'chromeos',
      label:
        lang === 'en'
          ? 'Chromebook PIN / Fingerprint'
          : lang === 'zh'
            ? 'Chromebook PIN / 指紋辨識'
            : lang === 'ko'
              ? 'Chromebook PIN / 지문'
              : '端末の認証（指紋・PIN）',
      shortLabel:
        lang === 'en'
          ? 'Device Auth'
          : lang === 'zh'
            ? '裝置認證'
            : lang === 'ko'
              ? '기기 인증'
              : '端末認証',
    };
  }

  if (isMac) {
    return {
      type: 'fingerprint',
      os: 'mac',
      label: 'Touch ID',
      shortLabel: 'Touch ID',
    };
  }

  if (isWindows) {
    return {
      type: 'face',
      os: 'windows',
      label:
        lang === 'en'
          ? 'Windows Hello (Face / PIN / Fingerprint)'
          : lang === 'zh'
            ? 'Windows Hello（臉部 / 指紋）'
            : lang === 'ko'
              ? 'Windows Hello (얼굴 / 지문)'
              : 'Windows Hello（顔・指紋認証）',
      shortLabel: 'Windows Hello',
    };
  }

  return {
    type: 'face',
    os: 'other',
    label:
      lang === 'en'
        ? 'Device Biometric Authentication'
        : lang === 'zh'
          ? '裝置生物辨識（臉部 / 指紋）'
          : lang === 'ko'
            ? '기기 생체 인증 (얼굴 / 지문)'
            : '顔認証・指紋認証',
    shortLabel:
      lang === 'en'
        ? 'Biometrics'
        : lang === 'zh'
          ? '生物辨識'
          : lang === 'ko'
            ? '생체 인증'
            : '生体認証',
  };
}

export function isRunningInIframe(): boolean {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export function isWebAuthnBlockedByIframePolicy(): boolean {
  if (typeof document === 'undefined') return false;
  if (!isRunningInIframe()) return false;

  try {
    const doc = document as Document & {
      permissionsPolicy?: { allowsFeature?: (feature: string) => boolean };
      featurePolicy?: { allowsFeature?: (feature: string) => boolean };
    };
    const policy = doc.permissionsPolicy || doc.featurePolicy;
    if (policy && typeof policy.allowsFeature === 'function') {
      const canCreate = policy.allowsFeature('publickey-credentials-create');
      const canGet = policy.allowsFeature('publickey-credentials-get');
      if (canCreate === false || canGet === false) {
        return true;
      }
    }
  } catch {
    // Ignore feature detection failures
  }

  return false;
}

export async function getBiometricEnvironment(): Promise<BiometricEnvironment> {
  if (typeof window === 'undefined') {
    return {
      secureContext: false,
      hasWebAuthn: false,
      platformAvailable: false,
      inIframe: false,
      blockedByIframePolicy: false,
    };
  }

  const secureContext = Boolean(window.isSecureContext);
  const hasWebAuthn = Boolean('PublicKeyCredential' in window && navigator.credentials);
  const inIframe = isRunningInIframe();
  const blockedByIframePolicy = isWebAuthnBlockedByIframePolicy();

  let platformAvailable = false;
  if (secureContext && hasWebAuthn) {
    try {
      platformAvailable =
        await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
    } catch {
      platformAvailable = false;
    }
  }

  return {
    secureContext,
    hasWebAuthn,
    platformAvailable,
    inIframe,
    blockedByIframePolicy,
  };
}

export async function isPlatformBiometricSupported(): Promise<boolean> {
  const env = await getBiometricEnvironment();
  return env.secureContext && env.hasWebAuthn && env.platformAvailable;
}

export async function hashPassword(
  password: string,
  existingSaltBase64?: string,
  iterations: number = PBKDF2_ITERATIONS
): Promise<{ hash: string; salt: string; iterations: number }> {
  if (!window.crypto?.subtle) {
    throw new Error('Web Crypto API is unavailable in this environment.');
  }

  const saltBytes = existingSaltBase64
    ? base64UrlToBytes(existingSaltBase64)
    : window.crypto.getRandomValues(new Uint8Array(16));

  const encoder = new TextEncoder();
  const keyMaterial = await window.crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    { name: 'PBKDF2' },
    false,
    ['deriveBits']
  );

  const derivedBuffer = await window.crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltBytes.buffer as ArrayBuffer,
      iterations,
      hash: 'SHA-256',
    },
    keyMaterial,
    HASH_BITS
  );

  return {
    hash: bytesToBase64Url(new Uint8Array(derivedBuffer)),
    salt: bytesToBase64Url(saltBytes),
    iterations,
  };
}

export async function verifyPassword(
  password: string,
  profile: AuthProfile
): Promise<boolean> {
  try {
    const derived = await hashPassword(
      password,
      profile.salt,
      profile.iterations || PBKDF2_ITERATIONS
    );
    return constantTimeEqual(
      base64UrlToBytes(derived.hash),
      base64UrlToBytes(profile.passwordHash)
    );
  } catch {
    return false;
  }
}

function getErrorInfo(err: unknown): { name: string; msg: string } {
  const name =
    err instanceof DOMException
      ? err.name
      : err && typeof err === 'object' && 'name' in err
        ? String((err as { name: unknown }).name)
        : '';
  const msg =
    err instanceof Error
      ? err.message.toLowerCase()
      : err && typeof err === 'object' && 'message' in err
        ? String((err as { message: unknown }).message).toLowerCase()
        : '';
  return { name, msg };
}

function classifyWebAuthnError(
  err: unknown,
  elapsedMs: number
): { reason: BiometricErrorReason; errorName?: string } {
  const { name, msg } = getErrorInfo(err);
  const inIframe = isRunningInIframe();

  if (
    name === 'SecurityError' ||
    msg.includes('publickey-credentials') ||
    msg.includes('permissions policy') ||
    msg.includes('feature is not enabled') ||
    msg.includes('cross-origin') ||
    msg.includes('not allowed in a') ||
    msg.includes('invalid domain') ||
    msg.includes('relying party')
  ) {
    return { reason: inIframe ? 'iframe' : 'error', errorName: name || undefined };
  }

  if (name === 'NotSupportedError' || name === 'ConstraintError') {
    return { reason: 'not-enrolled', errorName: name };
  }

  if (name === 'NotAllowedError' || name === 'AbortError') {
    // Inside a cross-origin iframe, browsers often reject immediately (< 800ms) with NotAllowedError
    if (
      inIframe &&
      (isWebAuthnBlockedByIframePolicy() ||
        elapsedMs < 800 ||
        msg.includes('frame') ||
        msg.includes('ancestor') ||
        msg.includes('focus'))
    ) {
      return { reason: 'iframe', errorName: name };
    }
    if (msg.includes('not enabled') || msg.includes('policy')) {
      return { reason: 'iframe', errorName: name };
    }
    return { reason: 'cancelled', errorName: name };
  }

  return { reason: 'error', errorName: name || undefined };
}

function isRetryableCompatError(err: unknown): boolean {
  const { name } = getErrorInfo(err);
  return name === 'NotSupportedError' || name === 'ConstraintError';
}

export async function registerDeviceBiometric(displayName: string): Promise<BiometricResult> {
  if (typeof window === 'undefined' || !window.isSecureContext) {
    return { ok: false, reason: 'insecure' };
  }
  if (!('PublicKeyCredential' in window) || !navigator.credentials) {
    return { ok: false, reason: 'unsupported' };
  }
  if (isWebAuthnBlockedByIframePolicy()) {
    return { ok: false, reason: 'iframe', errorName: 'PermissionsPolicy' };
  }

  const safeName = (displayName || 'traveler').trim().slice(0, 32);
  const rpId = getSafeRpId();
  const rp: PublicKeyCredentialRpEntity = rpId
    ? { name: '日南・串間エモ旅', id: rpId }
    : { name: '日南・串間エモ旅' };

  const pubKeyCredParams: PublicKeyCredentialParameters[] = [
    { type: 'public-key', alg: -7 }, // ES256 (iOS / Android / Windows standard)
    { type: 'public-key', alg: -257 }, // RS256 (Windows Hello / legacy TPM)
    { type: 'public-key', alg: -8 }, // EdDSA
  ];

  // Try local platform biometric first without forcing iCloud Keychain / cloud passkey sync,
  // then gracefully fall back for browsers/devices with Class-2 face unlock or passkey requirements.
  const strategies: AuthenticatorSelectionCriteria[] = [
    {
      authenticatorAttachment: 'platform',
      userVerification: 'required',
      residentKey: 'discouraged',
      requireResidentKey: false,
    },
    {
      authenticatorAttachment: 'platform',
      userVerification: 'preferred',
      residentKey: 'preferred',
    },
    {
      userVerification: 'preferred',
    },
  ];

  let lastError: unknown = null;
  let lastElapsed = 0;

  for (let i = 0; i < strategies.length; i++) {
    const startedAt = Date.now();
    try {
      const challenge = window.crypto.getRandomValues(new Uint8Array(32));
      const userId = window.crypto.getRandomValues(new Uint8Array(16));

      const credential = (await navigator.credentials.create({
        publicKey: {
          challenge,
          rp,
          user: {
            id: userId,
            name: safeName,
            displayName: safeName,
          },
          pubKeyCredParams,
          authenticatorSelection: strategies[i],
          timeout: 60_000,
          attestation: 'none',
        },
      })) as PublicKeyCredential | null;

      if (!credential || !credential.rawId) {
        return { ok: false, reason: 'cancelled' };
      }

      const credentialId = bytesToBase64Url(new Uint8Array(credential.rawId));
      return { ok: true, credentialId };
    } catch (err) {
      lastError = err;
      lastElapsed = Date.now() - startedAt;

      if (isRetryableCompatError(err) && i < strategies.length - 1) {
        continue;
      }

      const classified = classifyWebAuthnError(err, lastElapsed);
      return { ok: false, reason: classified.reason, errorName: classified.errorName };
    }
  }

  const classified = classifyWebAuthnError(lastError, lastElapsed);
  return { ok: false, reason: classified.reason, errorName: classified.errorName };
}

export async function authenticateDeviceBiometric(
  credentialId: string
): Promise<BiometricResult> {
  if (typeof window === 'undefined' || !window.isSecureContext) {
    return { ok: false, reason: 'insecure' };
  }
  if (!('PublicKeyCredential' in window) || !navigator.credentials) {
    return { ok: false, reason: 'unsupported' };
  }
  if (isWebAuthnBlockedByIframePolicy()) {
    return { ok: false, reason: 'iframe', errorName: 'PermissionsPolicy' };
  }

  const rpId = getSafeRpId();
  const credIdBytes = base64UrlToBytes(credentialId);
  const verifications: UserVerificationRequirement[] = ['required', 'preferred'];

  let lastError: unknown = null;
  let lastElapsed = 0;

  for (let i = 0; i < verifications.length; i++) {
    const startedAt = Date.now();
    try {
      const challenge = window.crypto.getRandomValues(new Uint8Array(32));
      const publicKey: PublicKeyCredentialRequestOptions = {
        challenge,
        ...(rpId ? { rpId } : {}),
        // Omit `transports: ['internal']` so synced Face ID / Google Password Manager passkeys work reliably
        allowCredentials: [
          {
            id: credIdBytes.buffer as ArrayBuffer,
            type: 'public-key',
          },
        ],
        userVerification: verifications[i],
        timeout: 60_000,
      };

      const assertion = (await navigator.credentials.get({
        publicKey,
      })) as PublicKeyCredential | null;

      if (!assertion) {
        return { ok: false, reason: 'cancelled' };
      }

      return { ok: true };
    } catch (err) {
      lastError = err;
      lastElapsed = Date.now() - startedAt;

      if (isRetryableCompatError(err) && i < verifications.length - 1) {
        continue;
      }

      const classified = classifyWebAuthnError(err, lastElapsed);
      return { ok: false, reason: classified.reason, errorName: classified.errorName };
    }
  }

  const classified = classifyWebAuthnError(lastError, lastElapsed);
  return { ok: false, reason: classified.reason, errorName: classified.errorName };
}

export function loadAuthProfile(): AuthProfile | null {
  try {
    const raw = localStorage.getItem(STORAGE_AUTH_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AuthProfile>;
    if (
      typeof parsed.passwordHash === 'string' &&
      typeof parsed.salt === 'string' &&
      typeof parsed.displayName === 'string'
    ) {
      return {
        displayName: parsed.displayName,
        passwordHash: parsed.passwordHash,
        salt: parsed.salt,
        iterations:
          typeof parsed.iterations === 'number' && parsed.iterations >= 100_000
            ? parsed.iterations
            : PBKDF2_ITERATIONS,
        biometricEnabled: Boolean(parsed.biometricEnabled && parsed.credentialId),
        credentialId: typeof parsed.credentialId === 'string' ? parsed.credentialId : null,
        deviceAuthLabel:
          typeof parsed.deviceAuthLabel === 'string' ? parsed.deviceAuthLabel : '生体認証',
        createdAt:
          typeof parsed.createdAt === 'string' ? parsed.createdAt : new Date().toISOString(),
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function saveAuthProfile(profile: AuthProfile): void {
  localStorage.setItem(STORAGE_AUTH_KEY, JSON.stringify(profile));
}

export function clearAuthProfile(): void {
  localStorage.removeItem(STORAGE_AUTH_KEY);
}
