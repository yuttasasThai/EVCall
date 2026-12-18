import { lookup } from 'node:dns/promises';
import fs from 'node:fs';
import { isIP } from 'node:net';
import path from 'node:path';

export type NotificationChannelType = 'line_oa' | 'webhook';

interface FirebaseAppletConfig {
  projectId: string;
  apiKey: string;
  firestoreDatabaseId: string;
}

interface StoredNotifyConfig {
  branchCode: string;
  enabled: boolean;
  channel: NotificationChannelType;
  lineChannelAccessToken: string;
  lineDestinationId: string;
  webhookUrl: string;
}

interface RepairTicketSummary {
  id: string;
  code: string;
  branchCode: string;
  branchName: string;
  vehicleLabel: string;
  customerName: string;
  phone: string;
  issue: string;
  addressNote: string;
  hasGps: boolean;
  hasCustomPin: boolean;
  lat: number | null;
  lng: number | null;
}

const VALID_ID_REGEX = /^[a-zA-Z0-9_-]{1,64}$/;
const VALID_REPAIR_ID_REGEX = /^[a-zA-Z0-9_-]{3,128}$/;
const VALID_LINE_TOKEN_REGEX = /^[\x21-\x7E]{10,500}$/;
const VALID_LINE_DEST_REGEX = /^[UCR][a-zA-Z0-9_-]{8,120}$/;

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

type FirestoreValue =
  | { stringValue: string }
  | { booleanValue: boolean }
  | { integerValue: string }
  | { doubleValue: number }
  | { nullValue: null }
  | { mapValue: { fields?: Record<string, FirestoreValue> } }
  | { arrayValue: { values?: FirestoreValue[] } };

function decodeFirestoreValue(val: FirestoreValue | undefined): unknown {
  if (!val || typeof val !== 'object') return undefined;
  if ('stringValue' in val) return val.stringValue;
  if ('booleanValue' in val) return val.booleanValue;
  if ('integerValue' in val) return Number(val.integerValue);
  if ('doubleValue' in val) return val.doubleValue;
  if ('nullValue' in val) return null;
  if ('mapValue' in val) {
    const out: Record<string, unknown> = {};
    const fields = val.mapValue?.fields || {};
    for (const [k, v] of Object.entries(fields)) {
      out[k] = decodeFirestoreValue(v);
    }
    return out;
  }
  if ('arrayValue' in val) {
    return (val.arrayValue?.values || []).map((v) => decodeFirestoreValue(v));
  }
  return undefined;
}

async function fetchFirestoreDoc(
  collectionName: string,
  docId: string,
): Promise<Record<string, unknown> | null> {
  const cfg = readFirebaseConfig();
  if (!cfg) return null;
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(docId)) return null;

  const url =
    `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(cfg.projectId)}` +
    `/databases/${encodeURIComponent(cfg.firestoreDatabaseId)}` +
    `/documents/${encodeURIComponent(collectionName)}/${encodeURIComponent(docId)}` +
    `?key=${encodeURIComponent(cfg.apiKey)}`;

  try {
    const res = await fetch(url, {
      method: 'GET',
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { fields?: Record<string, FirestoreValue> };
    if (!json.fields) return null;
    const decoded: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(json.fields)) {
      decoded[k] = decodeFirestoreValue(v);
    }
    return decoded;
  } catch {
    return null;
  }
}

function isDisallowedIp(ip: string): boolean {
  const normalized = ip.trim().toLowerCase();
  const ver = isIP(normalized);
  if (ver === 4) {
    const parts = normalized.split('.').map((n) => Number.parseInt(n, 10));
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
      return true;
    }
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a >= 224) return true;
    return false;
  }
  if (ver === 6) {
    if (
      normalized === '::' ||
      normalized === '::1' ||
      normalized.startsWith('fe80:') ||
      normalized.startsWith('fc') ||
      normalized.startsWith('fd') ||
      normalized.startsWith('ff')
    ) {
      return true;
    }
    if (normalized.startsWith('::ffff:')) {
      return isDisallowedIp(normalized.slice(7));
    }
    return false;
  }
  return true;
}

async function validateSafeWebhookUrl(rawUrl: string): Promise<URL> {
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > 500) {
    throw new Error('กรุณากรอก Webhook URL ที่ถูกต้อง (ไม่เกิน 500 ตัวอักษร)');
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error('รูปแบบ Webhook URL ไม่ถูกต้อง');
  }

  if (parsed.protocol !== 'https:') {
    throw new Error('Webhook URL ต้องขึ้นต้นด้วย https:// เท่านั้น');
  }
  if (parsed.username || parsed.password) {
    throw new Error('Webhook URL ต้องไม่มีชื่อผู้ใช้หรือรหัสผ่านฝังในลิงก์');
  }

  const host = parsed.hostname.toLowerCase();
  if (
    !host ||
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal')
  ) {
    throw new Error('ไม่อนุญาตให้ใช้ที่อยู่เครือข่ายภายในสำหรับ Webhook');
  }

  if (isIP(host) !== 0) {
    if (isDisallowedIp(host)) {
      throw new Error('ไม่อนุญาตให้ใช้ IP ภายในหรือ IP ต้องห้ามสำหรับ Webhook');
    }
    return parsed;
  }

  const records = await lookup(host, { all: true });
  if (!records || records.length === 0) {
    throw new Error('ไม่พบปลายทาง Webhook URL นี้');
  }
  for (const rec of records) {
    if (isDisallowedIp(rec.address)) {
      throw new Error('ปลายทาง Webhook ชี้ไปยังเครือข่ายภายในที่ไม่อนุญาต');
    }
  }

  return parsed;
}

export function formatRepairThaiMessage(repair: RepairTicketSummary): string {
  const cleanName = repair.customerName.trim() || 'ลูกค้า';
  const displayCustomerName = cleanName.startsWith('คุณ') ? cleanName : `คุณ${cleanName}`;

  const lines = [
    `🔧 แจ้งซ่อม / แจ้งงานใหม่! (${repair.code})`,
    `ชื่อลูกค้า: ${displayCustomerName}`,
    `เบอร์โทร: ${repair.phone}`,
    `ชนิดรถ: ${repair.vehicleLabel}`,
    `อาการ: ${repair.issue}`,
  ];

  if (repair.addressNote) {
    lines.push(`จุดสังเกต: ${repair.addressNote}`);
  }

  if ((repair.hasGps || repair.hasCustomPin) && repair.lat !== null && repair.lng !== null) {
    const latStr = repair.lat.toFixed(6);
    const lngStr = repair.lng.toFixed(6);
    const mapUrl = `https://maps.google.com/?q=${latStr},${lngStr}`;
    lines.push(`${repair.hasGps ? 'พิกัด GPS' : 'พิกัดปักหมุด'}: ${latStr}, ${lngStr}`);
    lines.push(`แผนที่ Google Maps: ${mapUrl}`);
  } else {
    lines.push('พิกัด GPS: ไม่ได้ระบุพิกัด');
  }

  lines.push(`สาขา: ${repair.branchName}`);
  return lines.join('\n');
}

function formatTestThaiMessage(branchCode: string): string {
  const nowStr = new Date().toLocaleString('th-TH', {
    timeZone: 'Asia/Bangkok',
    hour12: false,
  });
  return [
    '✅ ทดสอบระบบแจ้งเตือน EV Care สำเร็จ!',
    `สาขา: ${branchCode === 'main' ? 'สาขาหลัก' : branchCode}`,
    `เวลา: ${nowStr}`,
    'ระบบพร้อมส่งแจ้งเตือนเข้ามือถือทันทีเมื่อมีลูกค้ากดแจ้งซ่อมรถไฟฟ้า',
  ].join('\n');
}

async function sendViaLineMessagingApi(
  channelAccessToken: string,
  destinationId: string,
  messageText: string,
): Promise<void> {
  const token = channelAccessToken.trim();
  const dest = destinationId.trim();

  if (!VALID_LINE_TOKEN_REGEX.test(token)) {
    throw new Error('LINE OA Channel Access Token ไม่ถูกต้อง หรือมีอักขระที่ไม่รองรับ');
  }
  if (!VALID_LINE_DEST_REGEX.test(dest)) {
    throw new Error(
      'Destination ID ไม่ถูกต้อง (ต้องขึ้นต้นด้วย U, C หรือ R เช่น U8f41847... หรือ C...)',
    );
  }

  const res = await fetch('https://api.line.me/v2/bot/message/push', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      to: dest,
      messages: [
        {
          type: 'text',
          text: messageText.slice(0, 4500),
        },
      ],
    }),
    signal: AbortSignal.timeout(8000),
  });

  if (!res.ok) {
    let detail = '';
    try {
      const errJson = (await res.json()) as { message?: string };
      if (errJson?.message) detail = ` (${errJson.message})`;
    } catch {
      // ignore non-json error body
    }

    if (res.status === 401) {
      throw new Error(`Channel Access Token ไม่ถูกต้องหรือหมดอายุ${detail}`);
    }
    if (res.status === 400) {
      throw new Error(`Destination ID ไม่ถูกต้อง หรือบอทยังไม่ได้เป็นเพื่อน/อยู่ในกลุ่มนี้${detail}`);
    }
    if (res.status === 429) {
      throw new Error(`ส่งข้อความถี่เกินโควต้าของ LINE Messaging API ชั่วคราว${detail}`);
    }
    throw new Error(`LINE Messaging API ตอบกลับรหัส ${res.status}${detail}`);
  }
}

async function sendViaWebhook(webhookUrl: string, messageText: string): Promise<void> {
  const safeUrl = await validateSafeWebhookUrl(webhookUrl);
  const res = await fetch(safeUrl.toString(), {
    method: 'POST',
    redirect: 'error',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      username: 'EV Care แจ้งซ่อม',
      content: messageText.slice(0, 1900),
      text: messageText.slice(0, 4000),
    }),
    signal: AbortSignal.timeout(8000),
  });

  if (!res.ok) {
    throw new Error(`ปลายทาง Webhook ตอบกลับรหัส ${res.status}`);
  }
}

function parseBody(rawBody: unknown): Record<string, unknown> {
  if (!rawBody) return {};
  if (typeof rawBody === 'string') {
    try {
      return JSON.parse(rawBody) as Record<string, unknown>;
    } catch {
      return {};
    }
  }
  if (Buffer.isBuffer(rawBody)) {
    try {
      return JSON.parse(rawBody.toString('utf-8')) as Record<string, unknown>;
    } catch {
      return {};
    }
  }
  if (typeof rawBody === 'object') {
    return rawBody as Record<string, unknown>;
  }
  return {};
}

export async function handleLineNotifyRequest(req: any, res: any): Promise<void> {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method Not Allowed' });
    return;
  }

  const body = parseBody(req.body);
  const mode = body.mode === 'test' ? 'test' : 'repair';
  const rawBranch = typeof body.branchCode === 'string' ? body.branchCode.trim() : 'main';
  const branchCode = rawBranch || 'main';

  if (!VALID_ID_REGEX.test(branchCode)) {
    res.status(400).json({ error: 'รหัสสาขาไม่ถูกต้อง' });
    return;
  }

  try {
    if (mode === 'test') {
      const cfgRaw =
        body.config && typeof body.config === 'object'
          ? (body.config as Partial<StoredNotifyConfig>)
          : null;

      let channel: NotificationChannelType =
        cfgRaw?.channel === 'webhook' ? 'webhook' : 'line_oa';
      let lineChannelAccessToken =
        typeof cfgRaw?.lineChannelAccessToken === 'string'
          ? cfgRaw.lineChannelAccessToken.trim()
          : '';
      let lineDestinationId =
        typeof cfgRaw?.lineDestinationId === 'string' ? cfgRaw.lineDestinationId.trim() : '';
      let webhookUrl =
        typeof cfgRaw?.webhookUrl === 'string' ? cfgRaw.webhookUrl.trim() : '';

      if (!lineChannelAccessToken && !webhookUrl) {
        const stored = await fetchFirestoreDoc('shop_notifications', branchCode);
        if (stored) {
          channel = stored.channel === 'webhook' ? 'webhook' : 'line_oa';
          lineChannelAccessToken = String(stored.lineChannelAccessToken || '').trim();
          lineDestinationId = String(stored.lineDestinationId || '').trim();
          webhookUrl = String(stored.webhookUrl || '').trim();
        }
      }

      const text = formatTestThaiMessage(branchCode);
      if (channel === 'webhook') {
        await sendViaWebhook(webhookUrl, text);
      } else {
        await sendViaLineMessagingApi(lineChannelAccessToken, lineDestinationId, text);
      }

      res.status(200).json({ ok: true, channel });
      return;
    }

    // mode === 'repair': always fetch authoritative repair ticket and branch notify config from Firestore
    const repairId = typeof body.repairId === 'string' ? body.repairId.trim() : '';
    if (!VALID_REPAIR_ID_REGEX.test(repairId)) {
      res.status(400).json({ error: 'ไม่พบรหัสรายการแจ้งซ่อมที่ถูกต้อง' });
      return;
    }

    let repairDoc = await fetchFirestoreDoc('repairs', repairId);
    if (!repairDoc) {
      await new Promise((r) => setTimeout(r, 600));
      repairDoc = await fetchFirestoreDoc('repairs', repairId);
    }

    if (!repairDoc) {
      res.status(404).json({ ok: false, error: 'ไม่พบข้อมูลรายการแจ้งซ่อมในฐานข้อมูล' });
      return;
    }

    const docBranchCode =
      typeof repairDoc.branchCode === 'string' && VALID_ID_REGEX.test(repairDoc.branchCode)
        ? repairDoc.branchCode
        : branchCode;

    const notifyDoc = await fetchFirestoreDoc('shop_notifications', docBranchCode);
    if (!notifyDoc || notifyDoc.enabled !== true) {
      res.status(200).json({ ok: true, skipped: true, reason: 'disabled' });
      return;
    }

    const loc =
      repairDoc.location && typeof repairDoc.location === 'object'
        ? (repairDoc.location as Record<string, unknown>)
        : {};
    const rawLat = typeof loc.lat === 'number' && Number.isFinite(loc.lat) ? loc.lat : null;
    const rawLng = typeof loc.lng === 'number' && Number.isFinite(loc.lng) ? loc.lng : null;
    const hasCoords =
      rawLat !== null &&
      rawLng !== null &&
      rawLat >= -90 &&
      rawLat <= 90 &&
      rawLng >= -180 &&
      rawLng <= 180;
    const isGps = hasCoords && loc.source === 'gps';
    const isDefaultBangkok =
      hasCoords &&
      Math.abs(rawLat - 13.7563) <= 0.0001 &&
      Math.abs(rawLng - 100.5018) <= 0.0001;
    const isDefaultFallback =
      hasCoords &&
      Math.abs(rawLat - 16.5441) <= 0.0001 &&
      Math.abs(rawLng - 102.1) <= 0.0001;
    const isCustomPin = hasCoords && !isGps && !isDefaultBangkok && !isDefaultFallback;

    const summary: RepairTicketSummary = {
      id: repairId,
      code: String(repairDoc.code || repairId).slice(0, 40),
      branchCode: docBranchCode,
      branchName: String(repairDoc.branchName || 'สาขาหลัก').slice(0, 100),
      vehicleLabel: String(repairDoc.vehicleLabel || 'รถไฟฟ้า').slice(0, 60),
      customerName: String(repairDoc.customerName || 'ลูกค้า').slice(0, 100),
      phone: String(repairDoc.phone || '-').slice(0, 30),
      issue: String(repairDoc.issue || 'แจ้งซ่อมรถไฟฟ้า').slice(0, 500),
      addressNote: String(loc.addressNote || '').slice(0, 240),
      hasGps: isGps,
      hasCustomPin: isCustomPin,
      lat: isGps || isCustomPin ? rawLat : null,
      lng: isGps || isCustomPin ? rawLng : null,
    };

    const text = formatRepairThaiMessage(summary);
    const channel: NotificationChannelType =
      notifyDoc.channel === 'webhook' ? 'webhook' : 'line_oa';

    if (channel === 'webhook') {
      await sendViaWebhook(String(notifyDoc.webhookUrl || ''), text);
    } else {
      await sendViaLineMessagingApi(
        String(notifyDoc.lineChannelAccessToken || ''),
        String(notifyDoc.lineDestinationId || ''),
        text,
      );
    }

    res.status(200).json({ ok: true, channel });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'ส่งแจ้งเตือน LINE ไม่สำเร็จ';
    res.status(400).json({ ok: false, error: message });
  }
}

export default async function handler(req: any, res: any): Promise<void> {
  await handleLineNotifyRequest(req, res);
}
