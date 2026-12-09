import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import type { FirestoreErrorInfo } from '../firebase';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
  detail: string | null;
}

function parseFirestoreError(rawMessage: string): { summary: string; detail: string | null } {
  try {
    const parsed = JSON.parse(rawMessage) as Partial<FirestoreErrorInfo>;
    if (parsed && typeof parsed.error === 'string' && parsed.operationType) {
      return {
        summary: parsed.error.includes('Quota exceeded')
          ? 'โควตาการใช้งานฐานข้อมูลวันนี้เต็มชั่วคราว ระบบจะรีเซ็ตใหม่ในวันถัดไป'
          : 'เกิดข้อผิดพลาดในการเชื่อมต่อฐานข้อมูล Firebase Firestore',
        detail: `${parsed.operationType} · ${parsed.path || '-'} — ${parsed.error}`,
      };
    }
  } catch {
    // Not a JSON FirestoreErrorInfo payload
  }
  return {
    summary: 'เกิดข้อผิดพลาดที่ไม่คาดคิดในระบบ กรุณารีโหลดหน้าเว็บใหม่อีกครั้ง',
    detail: rawMessage || null,
  };
}

export class FirestoreErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    message: '',
    detail: null,
  };

  static getDerivedStateFromError(error: Error): State {
    const parsed = parseFirestoreError(error.message || '');
    return {
      hasError: true,
      message: parsed.summary,
      detail: parsed.detail,
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Application ErrorBoundary caught:', error, info);
  }

  handleReload = (): void => {
    window.location.reload();
  };

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white rounded-2xl border border-rose-200 shadow-lg p-6 text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div className="space-y-1.5">
              <h1 className="text-lg font-bold text-slate-900">
                ไม่สามารถเชื่อมต่อระบบได้ชั่วคราว
              </h1>
              <p className="text-sm text-slate-600">{this.state.message}</p>
              {this.state.detail && (
                <p className="text-xs text-slate-400 break-words pt-1">{this.state.detail}</p>
              )}
            </div>
            <button
              type="button"
              onClick={this.handleReload}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700 inline-flex items-center justify-center gap-2 transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              รีโหลดหน้าเว็บใหม่
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
