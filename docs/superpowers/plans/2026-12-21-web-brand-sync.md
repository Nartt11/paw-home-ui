# Web brand sync Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Web dùng màu, font, bo góc của app Flutter; bỏ cam làm màu phụ.

**Architecture:** Đổi biến CSS shadcn trong `app/globals.css` (mọi component `components/ui` ăn theo), đổi font trong `app/layout.tsx`, rồi chạy codemod một lần để thay class xanh/cam viết cứng bằng `primary`/`brand-soft`. Gradient và mã hex sửa tay.

**Tech Stack:** Next.js 16, Tailwind v4 (`@theme inline`), shadcn/ui, `next/font/google`.

## Global Constraints

- Nguồn chuẩn: `paw_home_mobile/lib/src/core/theme/app_colors.dart`, `app_spacing.dart`, `app_theme.dart`.
- Chỉ nhận diện; không đổi bố cục, không đổi logic.
- Ring đạt ≥ 3:1 so với nền (WCAG 1.4.11); chữ trắng trên nền màu đạt ≥ 4.5:1, nên nút/khối có chữ trắng dùng `bg-primary` đặc, không dùng gradient sang màu sáng.
- Màu trạng thái `red`/`amber`/`sky`/`rose`/`blue` của Tailwind giữ nguyên (đã cùng sắc độ với `rescueUrgent`/`warningOrange`/`infoBlue` của mobile).
- Giữ nguyên: `slate-*`, màu chart trong `components/dashboard/AdminDashboard.tsx`, ngôi sao vàng `#F7DB47` trong `components/donate/DonateSuccessCard.tsx`, `app/(public)/data.json`.

---

### Task 1: Token, font, bo góc

**Files:**
- Modify: `app/globals.css` (`@theme inline`, `:root`, `.dark`, `@layer base`)
- Modify: `app/layout.tsx` (import font)

**Interfaces:**
- Produces: utility `font-heading`, màu `primary` = `#2E7D32`, màu mới `brand-soft` = `#81C784` (dùng ở Task 2–3).

- [ ] **Step 1:** `app/layout.tsx`: thay `Geist`, `Raleway` bằng `Inter({ subsets: ["latin","vietnamese"], variable: "--font-sans" })` và `Space_Grotesk({ subsets: ["latin","vietnamese"], variable: "--font-heading-family" })`; giữ `Geist_Mono`; đưa `.variable` của cả ba vào `className` của `<html>`.
- [ ] **Step 2:** `@theme inline`: `--font-heading: var(--font-heading-family);` và thêm `--color-brand-soft: var(--brand-soft);`.
- [ ] **Step 3:** `:root`: `--background #FAFAFA`, `--foreground #212121`, `--card`/`--popover #FFFFFF` (+ foreground `#212121`), `--primary`/`--accent`/`--ring`/`--sidebar-primary #2E7D32`, foreground của chúng `#FFFFFF`, `--secondary`/`--muted`/`--sidebar-accent #F5F5F5`, `--secondary-foreground`/`--sidebar-accent-foreground #212121`, `--muted-foreground #616161`, `--destructive #E53935`, `--border`/`--input`/`--sidebar-border #E8E8E8`, `--sidebar #FFFFFF`, `--sidebar-foreground #212121`, `--sidebar-ring #2E7D32`, `--brand-soft #81C784`, `--radius 0.75rem`.
- [ ] **Step 4:** `.dark`: `--background #121212`, `--foreground #F5F5F5`, `--card`/`--popover`/`--sidebar #1E1E1E` (+ foreground `#F5F5F5`), primary/accent/ring/sidebar-primary/sidebar-ring `#2E7D32` (≈3,7:1 trên `#121212`, 3,2:1 trên `#1E1E1E`), foreground `#FFFFFF`, `--secondary`/`--muted`/`--sidebar-accent #2D2D2D`, foreground tương ứng `#F5F5F5`, `--muted-foreground #AAAAAA`, `--destructive #E53935`, `--border`/`--input`/`--sidebar-border #2D2D2D`, `--brand-soft #81C784`.
- [ ] **Step 5:** `@layer base`: thêm `h1, h2, h3 { @apply font-heading; }`.
- [ ] **Step 6:** `npx tsc --noEmit` → exit 0. Commit `style(theme): token màu, font, bo góc theo mobile`.

### Task 2: Codemod class xanh/cam

**Files:**
- Script (ngoài repo): `brand-codemod.js` trong scratchpad, có self-check `node brand-codemod.js --test` → `ok`.
- Modify: 39 file trong `app/` và `components/` có `(teal|orange|emerald|green|lime)-<shade>`.

Quy tắc (shade → class):

| Loại | 50 | 100 | 200 | 300 | 400 | ≥500 |
|---|---|---|---|---|---|---|
| `bg/border/ring/shadow/from/via/to/outline/divide` | `primary/10` | `primary/15` | `primary/25` | `primary/40` | `primary/70` | `primary` (`hover:` + ≥600 → `primary/90`) |
| `text/fill/stroke/decoration` | `brand-soft` | ← | ← | ← | ← | `primary` |

Alpha có sẵn: shade ≥500 giữ alpha; shade ≤400 nhân alpha vào, làm tròn bội 5, tối thiểu 5.

- [ ] **Step 1:** `node brand-codemod.js --test` → `ok`.
- [ ] **Step 2:** chạy codemod trên danh sách file từ `grep -rlE "-(teal|orange|emerald|green|lime)-[0-9]" app components`.
- [ ] **Step 3:** `grep -rnE "(teal|orange|emerald|green|lime)-[0-9]" app components` → còn 0 kết quả.
- [ ] **Step 4:** `npx tsc --noEmit` → exit 0. Commit `style: thay màu xanh/cam viết cứng bằng primary`.

### Task 3: Gradient và mã hex (sửa tay)

**Files & thay đổi:**
- `components/Header/Header.tsx:130,280` logo `from-primary to-red-500` → `bg-primary` (bỏ `bg-linear-to-br … to-red-500`).
- `components/PublicLayout/Footer.tsx:10` `bg-[#02171F]` → `bg-[#121212]` (`darkBg`); `:19` `from-[#FF9132] to-[#FF584F]` → `bg-primary` (bỏ gradient).
- `components/marketing/PrimaryCta.tsx:14` → `bg-primary text-white shadow-[0_8px_24px_rgba(46,125,50,0.35)]`; `:16` (navy) → `bg-foreground text-background shadow-[0_8px_24px_rgba(33,33,33,0.3)]`; `:18` → `bg-primary/90 text-white shadow-[0_8px_28px_rgba(46,125,50,0.28)]`.
- `components/marketing/MarketingCard.tsx:13` → `border-primary/25 bg-primary/5`.
- `components/HomePage/HeroSection.tsx:82` chữ gradient → `text-brand-soft` (bỏ `bg-clip-text text-transparent` và gradient).
- `components/HomePage/FeaturedPetsSection.tsx:24-25` → `bg-primary/10 … text-primary`; `:37` → `border-primary … text-primary`.
- `components/HomePage/RescueMapSection.tsx:23-27` pin: SOS `#D32F2F`, trạm y tế `#2E7D32`, sự kiện `#F9A825`.
- `app/(public)/nhan-nuoi/page.tsx:312` `from-primary to-amber-400` → `bg-primary` (bỏ gradient).
- `app/(public)/ve-chung-toi/page.tsx:213` timeline → `bg-linear-to-b from-primary to-brand-soft` (bỏ `via-*`, `to-rose-500`).

- [ ] **Step 1:** sửa từng chỗ trên.
- [ ] **Step 2:** `grep -rnE "#[0-9a-fA-F]{6}" app components --include=*.tsx` chỉ còn chart của `AdminDashboard.tsx`, sao vàng `DonateSuccessCard.tsx`, pin `RescueMapSection.tsx`, footer `#121212`; `grep -rnE "(from|via|to)-primary[^/]* .*to-(red|rose|amber)" app components` → 0.
- [ ] **Step 3:** `npx tsc --noEmit` → exit 0. Commit `style: gradient và mã hex thương hiệu theo mobile`.

### Task 4: Kiểm tra cuối

- [ ] **Step 1:** `NEXT_PUBLIC_API_URL=https://example.invalid/api npx next build` → build thành công.
- [ ] **Step 2:** `npx next dev`, chụp trang chủ, `/nhan-nuoi`, `/cong-dong`, `/dang-nhap`, dashboard admin; xem không còn cam/teal, font tiêu đề Space Grotesk, chữ tiếng Việt có dấu hiển thị đúng font.
- [ ] **Step 3:** ghi các ngoại lệ còn lại vào báo cáo cho người dùng.
