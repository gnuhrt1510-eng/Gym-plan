# Gym Plan — ghi chú cho Claude

App kế hoạch tập gym + ăn uống + chạy bộ, dùng trên điện thoại. React 19 + TypeScript + Vite, không có backend riêng.

## Làm việc với chủ repo

- Trả lời bằng **tiếng Việt**, ngắn gọn. Giao diện app bằng **tiếng Anh** (đã dịch toàn bộ).
- Làm xong phải **chạy test + build + kiểm tra bằng trình duyệt (Playwright, khổ 390×844)** rồi mới báo.
- Đặt tên bài tập theo cách chủ repo gọi khi được yêu cầu (vd "Lateral Raise" = bay vai giữa).
- Mỗi thay đổi: commit + push lên branch **`claude/gym-plan-app-yntx09`** (đây là branch mặc định, cũng là
  branch GitHub Pages deploy — xem `.github/workflows/pages.yml`). Làm ở branch khác thì web sẽ **không** cập nhật.

## Lệnh

```bash
npm install
npm test            # vitest — src/lib/*.test.ts
npm run build       # tsc + vite build → dist/
npx vite preview --port 4173
node scripts/bundle-artifact.cjs out.html   # gộp dist/ thành 1 file HTML (dùng cho Claude artifact)
```

## Nơi chạy app

1. **Web chính:** https://gnuhrt1510-eng.github.io/Gym-plan/ — GitHub Actions build & deploy mỗi lần push.
   Đồng bộ dữ liệu: ưu tiên **GitHub** (Settings → GitHub sync, nhập fine-grained token Contents: Read & write;
   dữ liệu là file JSON trong `gym-data/` của nhánh **`gym-data`** — repo công khai, chủ repo đã đồng ý; `src/lib/github.ts`).
   Hoặc **Supabase** khi đăng nhập bằng mã email (Settings → Account & sync).
   Cần repo variables `SUPABASE_URL`, `SUPABASE_ANON_KEY`; SQL thiết lập ở `docs/supabase-setup.sql`
   (bảng `docs` + danh sách email `members`, RLS). Chưa có biến thì app chỉ lưu trong trình duyệt.
2. **Claude artifact (cũ):** bản 1 file do `scripts/bundle-artifact.cjs` tạo, khai báo capabilities
   `db` (rules: read/write `admin`), `user`, `sample`, `downloads`. Artifact thuộc tài khoản Claude đã tạo nó.

## Cấu trúc

- `src/App.tsx` — 5 tab: Train, Run, Food, Progress, Settings; topbar có nhãn trạng thái lưu.
- `src/data/programs.ts` — bài tập (`EXERCISES`) và chương trình (`PROGRAMS`). Chương trình đang dùng: **`bcl`**
  (Back · Chest · Legs, tập T2 T3 T4 T6 T7). Đổi lịch mặc định → tăng `PLAN_VERSION` + sửa `migratePlan` trong `src/lib/store.ts`.
- `src/data/muscles.ts` — cơ chính/phụ từng bài, nhóm cơ. `src/data/bodyPaths.ts` — hình giải phẫu SVG (MIT, xem `THIRD_PARTY_NOTICES.md`).
- `src/data/dishes.ts`, `foods.ts` — món ăn & thực phẩm (tên tiếng Anh, tag tiếng Việt không dấu để tìm).
- `src/lib/progression.ts` — tăng tạ kiểu double progression, tạ riêng từng set (`finalizeLog`).
- `src/lib/store.ts` — state chính (localStorage `gymplan:v1`) + đồng bộ. `src/lib/cloud.ts` — đồng bộ chia chunk
  (Claude db hoặc Supabase qua `src/lib/supabase.ts`).
- `src/lib/estimate.ts` — tính calo từ mô tả bữa ăn (Claude `sample` khi trong Claude, không thì bộ tính có sẵn).
- `src/lib/run.ts`, `useRunRecorder.ts`, `story.ts` — chạy bộ GPS (chỉ chạy khi màn hình bật), ảnh story kiểu Strava.
- `src/components/ActivityCalendar.tsx` — bảng ô vuông + lịch tháng, streak 4 ngày/tuần, tích tay/sửa buổi tập.

## Việc còn mở (danh sách chủ repo đã xem)

Báo hết giờ nghỉ bằng âm thanh trên iPhone · tự sửa lịch tập trong app · thêm/bỏ/thay bài khi đang tập ·
sửa món đã ghi · kỷ lục cá nhân (PR) · theo dõi nước · ảnh món ăn → calo · số đo cơ thể · vùng riêng tư cho ảnh chạy ·
hướng dẫn kỹ thuật từng bài · hồ sơ riêng từng người · offline (service worker).
