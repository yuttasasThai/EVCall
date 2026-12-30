import { APP_NAME } from '../constants/version';

const VALID_BRANCH_REGEX = /^[a-zA-Z0-9_-]{1,64}$/;

export function isSubBranchCode(branchCode?: string): boolean {
  const clean = (branchCode || '').trim();
  return Boolean(clean && clean.toLowerCase() !== 'main' && VALID_BRANCH_REGEX.test(clean));
}

export function getShortcutTargetUrl(branchCode?: string): string {
  if (typeof window === 'undefined') return '/';
  if (isSubBranchCode(branchCode)) {
    return `${window.location.origin}/?branch=${encodeURIComponent((branchCode || '').trim())}`;
  }
  return `${window.location.origin}/`;
}

export function syncBranchPwaMetadata(branchCode: string, branchName?: string): void {
  if (typeof document === 'undefined') return;

  const isBranch = isSubBranchCode(branchCode);
  const cleanCode = branchCode.trim();
  const cleanName = (branchName || '').trim();
  const hasRealBranchName = Boolean(cleanName && cleanName !== 'กำลังตรวจสอบสาขา...' && cleanName !== 'ไม่พบสาขา');

  const manifestHref = isBranch
    ? `/api/manifest?branch=${encodeURIComponent(cleanCode)}${
        hasRealBranchName ? `&name=${encodeURIComponent(cleanName.slice(0, 80))}` : ''
      }`
    : '/manifest.webmanifest';

  let manifestLink = document.querySelector<HTMLLinkElement>('link[rel="manifest"]');
  if (!manifestLink) {
    manifestLink = document.createElement('link');
    manifestLink.rel = 'manifest';
    document.head.appendChild(manifestLink);
  }
  if (manifestLink.getAttribute('href') !== manifestHref) {
    manifestLink.setAttribute('href', manifestHref);
  }

  const nextAppleTitle = isBranch && hasRealBranchName ? cleanName : APP_NAME;
  let appleTitleMeta = document.querySelector<HTMLMetaElement>(
    'meta[name="apple-mobile-web-app-title"]',
  );
  if (!appleTitleMeta) {
    appleTitleMeta = document.createElement('meta');
    appleTitleMeta.name = 'apple-mobile-web-app-title';
    document.head.appendChild(appleTitleMeta);
  }
  if (appleTitleMeta.getAttribute('content') !== nextAppleTitle) {
    appleTitleMeta.setAttribute('content', nextAppleTitle);
  }

  const nextDocTitle = isBranch && hasRealBranchName
    ? `${cleanName} - ศูนย์รับแจ้งซ่อม`
    : `${APP_NAME} - แจ้งซ่อมรถไฟฟ้าออนไลน์`;
  if (document.title !== nextDocTitle) {
    document.title = nextDocTitle;
  }
}
