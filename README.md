# EV Care - โปรแกรมแจ้งซ่อมรถไฟฟ้าออนไลน์ (v1.7.1)

ระบบแจ้งซ่อมรถไฟฟ้าออนไลน์แบบเรียลไทม์ รองรับมือถือและเดสก์ท็อป เชื่อมต่อฐานข้อมูลกลาง Firebase Cloud Firestore ใช้งานข้ามเครื่องได้จริงทั้งบน Vercel และ Node.js พร้อมแจ้งเตือนงานเข้าผ่าน LINE Official Account (Messaging API) & Webhook, ปุ่มสร้างทางลัดลงหน้าจอมือถือ (PWA), รูปโปรไฟล์ช่าง, ปุ่มลบคิวงานรายรายการ, ดาวน์โหลด Source Code / Patch ZIP และตารางประวัติสไตล์ Excel

## รายการไฟล์และโฟลเดอร์ทั้งหมดสำหรับอัปโหลดขึ้น GitHub
> หมายเหตุ: สำหรับการอัปโหลดขึ้น GitHub ผ่านมือถือ **ห้ามอัปโหลดโฟลเดอร์ `node_modules/`, `dist/`, `data/`** และไฟล์ที่เตรียมให้ไม่มีไฟล์ `.html` เพิ่มเติมให้เกิดปัญหาระหว่างอัปโหลด (มีเฉพาะไฟล์ `index.html` หลักของ Vite เท่านั้น)

- `.env.example` — ตัวอย่างตัวแปรสภาพแวดล้อม
- `.gitignore` — กำหนดไฟล์ที่ไม่ต้องอัปโหลด (`node_modules/`, `dist/`, `data/`)
- `firebase-applet-config.json` — การตั้งค่าโปรเจกต์และฐานข้อมูล Firebase Firestore
- `firebase-blueprint.json` — โครงสร้าง Schema ข้อมูล Firestore
- `firestore.rules` — กฎความปลอดภัยฐานข้อมูล Firestore
- `index.html` — หน้า HTML หลักของแอป Vite + Meta สำหรับไอคอนทางลัดมือถือ (PWA)
- `metadata.json` — ข้อมูลชื่อและคำอธิบายแอป
- `package.json` — รายการแพ็กเกจและสคริปต์ (`dev`, `build`, `start`)
- `README.md` — คู่มือและรายการตรวจสอบไฟล์ครบชุด
- `server.ts` — Backend Express (สำหรับรันบน Node.js และดาวน์โหลด Source Code / Patch ZIP)
- `tsconfig.json` — การตั้งค่า TypeScript
- `api/`
  - `line-notify.ts` — Serverless Relay สำหรับส่งแจ้งเตือนผ่าน LINE Messaging API และ Webhook (รองรับทั้ง Vercel และ Express)
- `vercel.json` — การตั้งค่า Route สำหรับ Vercel (รองรับ `/api/*` และ SPA)
- `vite.config.ts` — การตั้งค่า Vite + Tailwind CSS + PWA Manifest & Service Worker
- `public/`
  - `apple-touch-icon.png` (ไอคอนหน้าจอโฮม iPhone/iPad 180x180)
  - `icon.svg` (ไอคอน Vector)
  - `pwa-192x192.png` (ไอคอนทางลัดปุ่มแจ้งซ่อม 192x192)
  - `pwa-512x512.png` (ไอคอนทางลัดปุ่มแจ้งซ่อม 512x512)
  - `pwa-maskable-512x512.png` (ไอคอน Android Adaptive Maskable 512x512)
- `src/`
  - `App.tsx`
  - `firebase.ts`
  - `index.css`
  - `main.tsx`
  - `assets/images/` (รูป 3D รถไฟฟ้าทั้ง 4 ชนิด และรูปโปรไฟล์ช่างเริ่มต้น)
  - `components/`
    - `ActiveTicketStatus.tsx`
    - `AdminDashboard.tsx`
    - `AuthGateModal.tsx`
    - `BootScreen.tsx`
    - `BranchManagerPanel.tsx`
    - `ExcelHistoryTable.tsx`
    - `FirestoreErrorBoundary.tsx`
    - `InkRipple.tsx`
    - `LineNotificationPanel.tsx`
    - `PWAInstallButton.tsx`
    - `RepairDetailsModal.tsx`
    - `SourceExportPanel.tsx`
    - `Status3DIcon.tsx`
    - `TechnicianSettingsPanel.tsx`
    - `VehicleSelectorModal.tsx`
  - `constants/`
    - `vehicles.ts`
    - `version.ts`
  - `hooks/`
    - `usePWAInstall.ts`
    - `useRepairSocket.ts`
  - `types/`
    - `repair.ts`
  - `utils/`
    - `apiClient.ts`
    - `notifications.ts`
    - `voice.ts`

## วิธีอัปโหลดขึ้น GitHub ผ่านมือถือไม่ให้เกิด Error
1. สร้าง Repository ใหม่บน GitHub (ยังไม่ต้องกดสร้าง README หรือไฟล์ใดๆ ล่วงหน้าในเว็บ)
2. หากอัปโหลดผ่านเว็บ GitHub บนมือถือ ให้บีบอัดหรือเลือกเฉพาะไฟล์ด้านบน (ไม่รวม `node_modules/`, `dist/`, `data/`) หรือใช้แอป Git บนมือถือ (เช่น Working Copy / Termux / GitHub Mobile)
3. หลังจาก Push ขึ้น GitHub แล้ว สามารถรันคำสั่งติดตั้งและเปิดใช้งานได้ทันที:
   - `npm install`
   - `npm run build`
   - `npm run start`
