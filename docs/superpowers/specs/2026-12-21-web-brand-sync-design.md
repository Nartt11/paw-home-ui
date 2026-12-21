# Đồng bộ nhận diện thương hiệu web theo mobile

Ngày: 21/12/2026 · Nhánh: `feat/web-brand-sync` (tách từ `dev`)

## Mục tiêu

Web dùng cùng màu, font, bo góc và màu trạng thái với app Flutter. Bố cục web giữ nguyên (header + sidebar admin); không thêm bottom nav.

Nguồn chuẩn: `paw_home_mobile/lib/src/core/theme/app_colors.dart`, `app_spacing.dart`, `app_theme.dart`.

## Phạm vi

### 1. Design token: `app/globals.css`

| Token | Light | Dark | Nguồn mobile |
|---|---|---|---|
| `--primary`, `--ring`, `--accent`, `--sidebar-primary` | `#2E7D32` | `#2E7D32` (ring dark sáng hơn nếu không đạt 3:1) | `primary` |
| `--primary-foreground` | `#FFFFFF` | `#FFFFFF` | `onPrimary` |
| `--background` | `#FAFAFA` | `#121212` | `lightBg` / `darkBg` |
| `--card`, `--popover` | `#FFFFFF` | `#1E1E1E` | `lightSurface` / `darkSurface` |
| `--border`, `--input` | `#E8E8E8` | `#2D2D2D` | `lightBorder` / `darkBorder` |
| `--foreground` | `#212121` | `#F5F5F5` | `textPrimary*` |
| `--muted-foreground` | `#616161` | `#AAAAAA` | `textSecondary*` |
| `--destructive` | `#E53935` | `#E53935` | `errorRed` |

Token trạng thái mới, khai báo trong `@theme inline` để dùng được dạng `bg-rescue`, `text-warning`, `bg-info/10`…:

| Token | Giá trị | Nguồn mobile |
|---|---|---|
| `--color-rescue` | `#D32F2F` | `rescueUrgent` |
| `--color-warning` | `#F9A825` | `warningOrange` |
| `--color-info` | `#42A5F5` | `infoBlue` |
| `--color-success` | `#43A047` | `success` |
| `--color-brand-soft` | `#81C784` | `accent` |

Giữ yêu cầu WCAG có sẵn trong file: ring đạt ≥ 3:1 so với nền (1.4.11). Chữ trắng trên `#2E7D32` ≈ 5,1:1. `warning` là màu nền/viền; chữ trên nền vàng dùng màu tối.

### 2. Font: `app/layout.tsx`

- Nội dung: Inter (`--font-sans`), tiêu đề: Space Grotesk (`--font-heading`), cả hai với subset `latin` + `vietnamese`.
- Bỏ Raleway (hiện chỉ tải `latin`, chữ có dấu đang rơi về font dự phòng) và Geist Sans không dùng. Giữ Geist Mono cho `--font-mono`.
- `h1`–`h3` dùng `font-heading` trong `@layer base`.

### 3. Bo góc

`--radius: 0.75rem` (12px): nút và ô nhập dùng `rounded-lg` = 12px, card `rounded-xl` ≈ 16px, khớp `AppRadii.r12` / `r16`.

### 4. Dọn màu cứng

Thay các class `teal-*`, `orange-*`, `emerald-*`, `green-*` và mã hex trong `app/` và `components/` bằng token:

- Màu thương hiệu (CTA, gradient hero/header, điểm nhấn trang Nhận nuôi): `primary`, `primary/10`, `brand-soft`. Cam không còn là màu phụ.
- Cảnh báo, khẩn cấp, thông tin, thành công: `warning`, `rescue`, `info`, `success`.
- Giữ nguyên: màu xám trung tính (`slate-*`) và màu trong dữ liệu bản đồ/chart không mang nghĩa thương hiệu.
- Không đụng `app/(public)/data.json`, vì đây là dữ liệu chứ không phải style.

## Ngoài phạm vi

Bố cục, bottom nav trên màn nhỏ, làm lại thẻ nội dung, đổi icon/logo, sửa app mobile.

## Kiểm tra

1. `npx tsc --noEmit` không lỗi; `next build` chạy được, với `NEXT_PUBLIC_API_URL` đặt trên command line.
2. Grep `(teal|orange|emerald)-[0-9]` trong `app/` và `components/` không còn kết quả, trừ những ngoại lệ có ghi lý do.
3. Chạy `next dev`, chụp trang chủ, Nhận nuôi, Cộng đồng, đăng nhập và dashboard admin ở chế độ sáng; xem dark mode nếu web có bật.
