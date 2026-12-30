import fs from 'node:fs';
import path from 'node:path';

interface FirebaseAppletConfig {
  projectId: string;
  apiKey: string;
  firestoreDatabaseId: string;
}

const VALID_BRANCH_REGEX = /^[a-zA-Z0-9_-]{1,64}$/;

function readFirebaseConfig(): FirebaseAppletConfig | null {
  try {
    const configPath = path.join(process.cwd(), 'firebase-applet-config.json');
    if (!fs.existsSync(configPath)) return null;
    const raw = fs.readFileSync(configPath, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<FirebaseAppletConfig>;
    if (!parsed.projectId || !parsed.apiKey || !parsed.firestoreDatabaseId) {
      return null;
    }
    return {
      projectId: parsed.projectId,
      apiKey: parsed.apiKey,
      firestoreDatabaseId: parsed.firestoreDatabaseId,
    };
  } catch {
    return null;
  }
}

async function fetchBranchDisplayMeta(
  rawCode: string,
): Promise<{ branchCode: string; branchName: string } | null> {
  const cfg = readFirebaseConfig();
  if (!cfg) return null;

  const candidates = rawCode.toUpperCase() !== rawCode ? [rawCode, rawCode.toUpperCase()] : [rawCode];
  for (const candidate of candidates) {
    if (!VALID_BRANCH_REGEX.test(candidate)) continue;
    const url =
      `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(cfg.projectId)}` +
      `/databases/${encodeURIComponent(cfg.firestoreDatabaseId)}` +
      `/documents/shop_settings/${encodeURIComponent(candidate)}` +
      `?key=${encodeURIComponent(cfg.apiKey)}`;
    try {
      const res = await fetch(url, {
        method: 'GET',
        signal: AbortSignal.timeout(4000),
      });
      if (!res.ok) continue;
      const json = (await res.json()) as {
        fields?: {
          branchCode?: { stringValue?: string };
          branchName?: { stringValue?: string };
        };
      };
      const code = json.fields?.branchCode?.stringValue?.trim();
      const name = json.fields?.branchName?.stringValue?.trim();
      if (name) {
        return {
          branchCode: code && VALID_BRANCH_REGEX.test(code) ? code : candidate,
          branchName: name.slice(0, 80),
        };
      }
    } catch {
      // Fallback to query param / raw branch code
    }
  }
  return null;
}

function buildSafeShortName(label: string): string {
  const trimmed = label.trim();
  if (!trimmed) return 'EV Care';
  try {
    const SegmenterCtor = (
      Intl as unknown as {
        Segmenter?: new (
          locale: string,
          opts: { granularity: string },
        ) => { segment(input: string): Iterable<{ segment: string }> };
      }
    ).Segmenter;
    if (typeof SegmenterCtor === 'function') {
      const segs = Array.from(new SegmenterCtor('th', { granularity: 'grapheme' }).segment(trimmed))
        .map((s) => s.segment);
      return segs.slice(0, 12).join('').trim() || trimmed.slice(0, 12);
    }
  } catch {
    // Fallback below
  }
  return trimmed.slice(0, 12);
}

const DEFAULT_ICONS = [
  {
    src: '/pwa-192x192.png',
    sizes: '192x192',
    type: 'image/png',
    purpose: 'any',
  },
  {
    src: '/pwa-512x512.png',
    sizes: '512x512',
    type: 'image/png',
    purpose: 'any',
  },
  {
    src: '/pwa-maskable-512x512.png',
    sizes: '512x512',
    type: 'image/png',
    purpose: 'maskable',
  },
];

function readQueryParam(req: any, key: string): string {
  if (req?.query && typeof req.query[key] === 'string') {
    return req.query[key].trim();
  }
  if (Array.isArray(req?.query?.[key]) && typeof req.query[key][0] === 'string') {
    return req.query[key][0].trim();
  }
  try {
    const url = new URL(String(req?.url || '/'), 'http://localhost');
    return (url.searchParams.get(key) || '').trim();
  } catch {
    return '';
  }
}

export async function handleManifestRequest(req: any, res: any): Promise<void> {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.status(405).json({ error: 'Method Not Allowed' });
    return;
  }

  const rawBranch = readQueryParam(req, 'branch');
  const rawName = readQueryParam(req, 'name').slice(0, 80);

  if (!rawBranch || rawBranch.toLowerCase() === 'main' || !VALID_BRANCH_REGEX.test(rawBranch)) {
    const mainManifest = {
      id: '/',
      name: 'EV Care - ศูนย์รับแจ้งซ่อมรถไฟฟ้า',
      short_name: 'EV Care',
      description: 'โปรแกรมแจ้งซ่อมรถไฟฟ้าออนไลน์แบบเรียลไทม์ ประจำ อ.ชุมแพ',
      theme_color: '#0284c7',
      background_color: '#f6f8fb',
      display: 'standalone',
      start_url: '/',
      scope: '/',
      icons: DEFAULT_ICONS,
    };
    res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store, max-age=0');
    res.status(200).send(JSON.stringify(mainManifest));
    return;
  }

  const fetchedMeta = await fetchBranchDisplayMeta(rawBranch);
  const branchCode = fetchedMeta?.branchCode || rawBranch;
  const branchName = fetchedMeta?.branchName || rawName || `สาขา ${branchCode}`;
  const startUrl = `/?branch=${encodeURIComponent(branchCode)}`;

  const branchManifest = {
    id: startUrl,
    name: `${branchName} - ศูนย์รับแจ้งซ่อม`,
    short_name: buildSafeShortName(branchName),
    description: `ศูนย์รับแจ้งซ่อมออนไลน์ ${branchName}`,
    theme_color: '#0284c7',
    background_color: '#f6f8fb',
    display: 'standalone',
    start_url: startUrl,
    scope: '/',
    icons: DEFAULT_ICONS,
  };

  res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  res.status(200).send(JSON.stringify(branchManifest));
}

export default async function handler(req: any, res: any): Promise<void> {
  await handleManifestRequest(req, res);
}
