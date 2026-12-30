import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileArchive,
  FileCode2,
  FolderTree,
  Loader2,
  PackageCheck,
  Search,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { isExpressServerAvailable } from '../utils/apiClient';

interface SourceFileEntry {
  path: string;
  size: number;
}

interface SourceInventoryResponse {
  version: string;
  totalFiles: number;
  totalBytes: number;
  files: SourceFileEntry[];
}

interface PatchInventoryResponse extends SourceInventoryResponse {
  baseVersion: string;
}

interface SourceExportPanelProps {
  adminToken: string;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function SourceExportPanel({ adminToken }: SourceExportPanelProps) {
  const [inventory, setInventory] = useState<SourceInventoryResponse | null>(null);
  const [patchInventory, setPatchInventory] = useState<PatchInventoryResponse | null>(null);
  const [viewFilter, setViewFilter] = useState<'patch' | 'all'>('patch');
  const [serverReady, setServerReady] = useState<boolean>(true);
  const [loading, setLoading] = useState(true);
  const [downloadingZip, setDownloadingZip] = useState(false);
  const [downloadingPatchZip, setDownloadingPatchZip] = useState(false);
  const [downloadingFile, setDownloadingFile] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusMessage, setStatusMessage] = useState('');

  const fetchInventory = useCallback(async () => {
    setLoading(true);
    try {
      const hasExpress = await isExpressServerAvailable();
      setServerReady(hasExpress);
      if (!hasExpress) {
        return;
      }
      const [sourceRes, patchRes] = await Promise.all([
        fetch('/api/admin/source-files', {
          headers: { 'x-admin-token': adminToken },
        }),
        fetch('/api/admin/patch-files', {
          headers: { 'x-admin-token': adminToken },
        }),
      ]);

      const sourceCt = sourceRes.headers.get('content-type') || '';
      if (sourceRes.ok && sourceCt.includes('application/json')) {
        const data = (await sourceRes.json()) as SourceInventoryResponse;
        setInventory(data);
      }

      const patchCt = patchRes.headers.get('content-type') || '';
      if (patchRes.ok && patchCt.includes('application/json')) {
        const patchData = (await patchRes.json()) as PatchInventoryResponse;
        setPatchInventory(patchData);
      }
    } finally {
      setLoading(false);
    }
  }, [adminToken]);

  useEffect(() => {
    void fetchInventory();
  }, [fetchInventory]);

  const activeFiles = useMemo(() => {
    const sourceList =
      viewFilter === 'patch' && patchInventory
        ? patchInventory.files
        : inventory?.files || [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return sourceList;
    return sourceList.filter((f) => f.path.toLowerCase().includes(q));
  }, [inventory, patchInventory, searchQuery, viewFilter]);

  const patchPathSet = useMemo(() => {
    return new Set((patchInventory?.files || []).map((f) => f.path));
  }, [patchInventory]);

  const handleDownloadZip = async () => {
    setDownloadingZip(true);
    setStatusMessage('');
    try {
      const res = await fetch('/api/admin/source-zip', {
        headers: { 'x-admin-token': adminToken },
      });
      if (!res.ok) {
        setStatusMessage('ไม่สามารถดาวน์โหลดไฟล์ ZIP ได้');
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `ev-care-v${inventory?.version || '1.7.4'}-source.zip`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      setStatusMessage('ดาวน์โหลดแพ็กเกจ Source Code ฉบับเต็ม (.zip) เรียบร้อยแล้ว');
    } catch {
      setStatusMessage('เกิดข้อผิดพลาดระหว่างสร้างไฟล์ ZIP');
    } finally {
      setDownloadingZip(false);
    }
  };

  const handleDownloadPatchZip = async () => {
    setDownloadingPatchZip(true);
    setStatusMessage('');
    try {
      const res = await fetch('/api/admin/patch-zip', {
        headers: { 'x-admin-token': adminToken },
      });
      if (!res.ok) {
        setStatusMessage('ไม่สามารถดาวน์โหลดไฟล์ Patch ZIP ได้');
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `ev-care-v${patchInventory?.version || inventory?.version || '1.7.4'}-patch.zip`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      setStatusMessage(
        `ดาวน์โหลดเฉพาะไฟล์ Patch (.zip) จำนวน ${patchInventory?.totalFiles || ''} ไฟล์เรียบร้อยแล้ว`,
      );
    } catch {
      setStatusMessage('เกิดข้อผิดพลาดระหว่างสร้างไฟล์ Patch ZIP');
    } finally {
      setDownloadingPatchZip(false);
    }
  };

  const handleDownloadSingleFile = async (filePath: string) => {
    setDownloadingFile(filePath);
    try {
      const res = await fetch(
        `/api/admin/source-file?path=${encodeURIComponent(filePath)}`,
        {
          headers: { 'x-admin-token': adminToken },
        },
      );
      if (!res.ok) return;
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filePath.split('/').pop() || 'file';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } finally {
      setDownloadingFile(null);
    }
  };

  if (!loading && !serverReady) {
    return (
      <section className="bg-white rounded-2xl border border-amber-200 shadow-sm p-4 sm:p-6 space-y-3">
        <div className="flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <h2 className="text-base font-bold text-slate-900">
              การดาวน์โหลด Source Code และ Patch (.zip) ใช้ได้เฉพาะตอนรัน Node Server
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-1">
              ขณะนี้แอปกำลังรันบนโหมด Static Hosting (เช่น Vercel) จึงไม่มีไฟล์ต้นฉบับอยู่บนเซิร์ฟเวอร์
              หากต้องการโหลดไฟล์ `.zip` ให้เปิดหน้า Admin จากเซิร์ฟเวอร์ AI Studio หรือรันด้วยคำสั่ง `npm run start`
            </p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-6 space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-100">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
            <FileArchive className="w-5 h-5 text-sky-600" />
            ดาวน์โหลด Source Code และไฟล์ Patch (เฉพาะ Admin)
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            เลือกโหลดเฉพาะไฟล์ที่แก้ไข (Patch) เพื่ออัปเดต GitHub อย่างรวดเร็ว หรือโหลดโปรเจกต์ครบชุดทั้งระบบ
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
          <button
            type="button"
            disabled={loading || downloadingPatchZip || downloadingZip}
            onClick={() => void handleDownloadPatchZip()}
            className="min-h-[44px] px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 active:scale-[0.98] transition-all inline-flex items-center justify-center gap-2 shadow-sm disabled:opacity-60"
          >
            {downloadingPatchZip ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <PackageCheck className="w-4 h-4" />
            )}
            <span>
              {downloadingPatchZip
                ? 'กำลังบีบอัด Patch...'
                : `โหลดเฉพาะไฟล์ Patch (.zip)${patchInventory ? ` · ${patchInventory.totalFiles} ไฟล์` : ''}`}
            </span>
          </button>

          <button
            type="button"
            disabled={loading || downloadingZip || downloadingPatchZip}
            onClick={() => void handleDownloadZip()}
            className="min-h-[44px] px-4 py-2.5 rounded-xl bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700 active:scale-[0.98] transition-all inline-flex items-center justify-center gap-2 shadow-sm disabled:opacity-60"
          >
            {downloadingZip ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Download className="w-4 h-4" />
            )}
            {downloadingZip ? 'กำลังบีบอัด...' : 'ดาวน์โหลด Source Code (.zip)'}
          </button>
        </div>
      </div>

      {inventory && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
            <span className="text-xs text-slate-500 block">เวอร์ชันโปรแกรมล่าสุด</span>
            <span className="text-lg font-bold text-slate-900 font-mono-tabular">
              v{inventory.version}
            </span>
          </div>
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5">
            <span className="text-xs text-emerald-700 block">
              ไฟล์ Patch ({patchInventory ? `จาก v${patchInventory.baseVersion}` : 'อัปเดตล่าสุด'})
            </span>
            <span className="text-lg font-bold text-emerald-900 font-mono-tabular">
              {patchInventory ? `${patchInventory.totalFiles} ไฟล์ (${formatBytes(patchInventory.totalBytes)})` : '...'}
            </span>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
            <span className="text-xs text-slate-500 block">โปรเจกต์ทั้งหมด</span>
            <span className="text-lg font-bold text-slate-900 font-mono-tabular">
              {inventory.totalFiles} ไฟล์ ({formatBytes(inventory.totalBytes)})
            </span>
          </div>
        </div>
      )}

      <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 text-xs text-emerald-900 space-y-1">
        <p className="font-semibold flex items-center gap-1.5">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          ตรวจสอบไฟล์ไอคอนทางลัด PWA และความพร้อมอัปโหลด GitHub เรียบร้อย
        </p>
        <p className="text-emerald-800">
          แพ็กเกจ Patch รวมไฟล์ที่ปรับปรุงใหม่ทั้งหมด (แก้ไขไอคอนทางลัดลิงก์สาขาให้เปิดตรงสาขา (Dynamic Manifest), ตั้งค่าเสียงเตือนปุ่มแจ้งซ่อมและหน้าเลือกรายการเองได้, ซิงก์คิวงานลิงก์สาขา, แก้ไขรูปหน้าปกและชื่อศูนย์รายสาขา, แจ้งเตือน LINE Messaging API / Webhook, ไอคอน PWA และกฎ Firebase) โดยตัดไฟล์ node_modules/, dist/ และ data/ ออกเรียบร้อยแล้ว
        </p>
      </div>

      {statusMessage && (
        <div className="rounded-xl bg-slate-900 text-white text-xs font-medium px-4 py-2.5">
          {statusMessage}
        </div>
      )}

      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-xs sm:text-sm font-semibold text-slate-800 flex items-center gap-1.5 mr-1">
              <FolderTree className="w-4 h-4 text-slate-500" />
              รายชื่อไฟล์ ({activeFiles.length})
            </h3>
            <div className="inline-flex p-0.5 rounded-lg bg-slate-100 border border-slate-200 text-xs">
              <button
                type="button"
                onClick={() => setViewFilter('patch')}
                className={`px-2.5 py-1 rounded-md font-semibold transition-colors ${
                  viewFilter === 'patch'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                เฉพาะไฟล์ Patch ({patchInventory?.totalFiles || 0})
              </button>
              <button
                type="button"
                onClick={() => setViewFilter('all')}
                className={`px-2.5 py-1 rounded-md font-semibold transition-colors ${
                  viewFilter === 'all'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                ไฟล์ทั้งหมด ({inventory?.totalFiles || 0})
              </button>
            </div>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ค้นหาชื่อไฟล์..."
              className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-200 bg-slate-50 text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
        </div>

        <div className="border border-slate-200 rounded-xl overflow-hidden max-h-80 overflow-y-auto">
          {loading ? (
            <div className="p-6 text-center text-xs text-slate-500">
              กำลังตรวจสอบไฟล์ทั้งหมดในโปรเจกต์...
            </div>
          ) : activeFiles.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500">ไม่พบไฟล์ที่ค้นหา</div>
          ) : (
            <table className="w-full border-collapse text-xs">
              <thead className="bg-slate-100 text-slate-600 sticky top-0">
                <tr>
                  <th className="py-2 px-2.5 sm:px-3 text-left font-semibold border-b border-slate-200">
                    เส้นทางไฟล์ (Path)
                  </th>
                  <th className="py-2 px-2 sm:px-3 text-right font-semibold border-b border-slate-200 w-16 sm:w-24">
                    ขนาด
                  </th>
                  <th className="py-2 px-2 sm:px-3 text-center font-semibold border-b border-slate-200 w-16 sm:w-24">
                    โหลดแยก
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {activeFiles.map((file) => {
                  const isPatchFile = patchPathSet.has(file.path);
                  return (
                    <tr key={file.path} className="hover:bg-slate-50">
                      <td className="py-2 px-3 font-mono-tabular text-slate-800 break-all">
                        <span className="inline-flex items-center gap-1.5 flex-wrap">
                          <FileCode2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>{file.path}</span>
                          {viewFilter === 'all' && isPatchFile && (
                            <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-sans font-semibold">
                              Patch
                            </span>
                          )}
                        </span>
                      </td>
                      <td className="py-2 px-3 text-right font-mono-tabular text-slate-500 whitespace-nowrap">
                        {formatBytes(file.size)}
                      </td>
                      <td className="py-1.5 px-3 text-center">
                        <button
                          type="button"
                          disabled={downloadingFile === file.path}
                          onClick={() => void handleDownloadSingleFile(file.path)}
                          className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-sky-50 hover:border-sky-300 text-sky-700 font-medium inline-flex items-center gap-1 whitespace-nowrap"
                        >
                          <Download className="w-3 h-3" />
                          โหลด
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </section>
  );
}
