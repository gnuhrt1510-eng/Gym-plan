# Gym Plan

App kế hoạch tập gym + meal plan, chạy trên trình duyệt (tối ưu cho điện thoại, có thể "Thêm vào màn hình chính").
Dữ liệu lưu trong `localStorage` của máy, có thể xuất/nhập file JSON để sao lưu.

## Tính năng

- **Tập luyện**: chương trình 4 buổi Ngực • Lưng • Chân • Vai (mặc định), cùng Full Body 3 buổi, Upper/Lower, Push/Pull/Legs.
  Tích ✓ từng set, ghi số rep thực tế, tự bấm giờ nghỉ giữa set, đánh dấu buổi đã tập trong tuần.
- **Tăng tạ tự động (double progression)** — `src/lib/progression.ts`
  - Mọi set đạt rep tối đa → buổi sau tăng tạ (+2.5 kg thân trên, +5 kg thân dưới, +1 kg bài cô lập…)
  - Trong khoảng rep → giữ tạ, cố thêm rep
  - Không đạt rep tối thiểu 3 buổi liên tiếp → giảm 10% (deload)
- **Tiến độ**: biểu đồ mức tạ + 1RM ước tính theo từng bài, cân nặng cơ thể, lịch sử buổi tập.
- **Nhật ký ăn** — `src/lib/foodlog.ts`, `src/data/dishes.ts`
  - Gõ tên món (không dấu được, VD `pho`, `2 trung`), chạm để ghi; ăn bao nhiêu bữa cũng được
  - Báo còn thiếu / đủ / dư calo trong ngày, protein còn thiếu và gợi ý món bù
  - Món không có trong danh sách: tự nhập calo
- **Thực đơn gợi ý** — `src/lib/nutrition.ts`
  - Tính BMR/TDEE (Mifflin–St Jeor), calo & macro theo mục tiêu giảm mỡ / giữ cân / tăng cơ
  - Thực đơn 4 bữa/ngày với món Việt, khẩu phần tự scale theo protein/carb/fat mục tiêu
  - Nút "Đổi món", "Ghi là đã ăn", danh sách đi chợ 7 ngày

## Chạy

```bash
npm install
npm run dev      # mở http://localhost:5173
npm test         # unit test cho logic tăng tạ & dinh dưỡng
npm run build    # build tĩnh vào dist/, deploy lên bất kỳ static host nào
```

Thêm bài tập / chương trình: `src/data/programs.ts`. Thêm thực phẩm / món: `src/data/foods.ts`.

## Đưa lên web (GitHub Pages)

Mỗi lần push, workflow *Deploy web app* build và đưa app lên GitHub Pages.
Repo → **Settings → Pages → Source: GitHub Actions** (làm một lần).

## Đồng bộ dữ liệu lên GitHub (khuyên dùng)

1. Tạo token: https://github.com/settings/personal-access-tokens/new → Repository access: *Only select repositories* →
   chọn repo này → Permissions: **Contents: Read and write** → Generate.
2. Mở app web → **Settings → GitHub sync** → dán token → **Connect**. Làm lại trên mỗi máy.

Dữ liệu lưu thành file JSON trong thư mục `gym-data/` của nhánh `gym-data` (không làm deploy lại web).
Repo công khai nên ai cũng đọc được các file này. Token chỉ lưu trong trình duyệt của từng máy.

## Đồng bộ dữ liệu giữa các máy (Supabase, miễn phí)

Bản web lưu dữ liệu lên Supabase khi đăng nhập; chỉ email trong bảng `members` mới đọc/ghi được.

1. Tạo project tại https://supabase.com (gói Free, region Singapore).
2. **SQL Editor → New query** → dán nội dung `docs/supabase-setup.sql`, thay 2 email ở cuối file → **Run**.
3. **Authentication → Email Templates → Magic Link**: thêm mã 6 số vào nội dung email, ví dụ
   `<p>Your Gym Plan code: <b>{{ .Token }}</b></p>` (app đăng nhập bằng mã, không bằng link).
4. **Project Settings → API**: chép *Project URL* và khoá *anon public* →
   GitHub repo → **Settings → Secrets and variables → Actions → tab Variables** → tạo
   `SUPABASE_URL` và `SUPABASE_ANON_KEY`.
5. Tab **Actions → Deploy web app → Run workflow**.
6. Mở app → **Settings → Account & sync** → nhập email → nhập mã 6 số trong email.

Chuyển dữ liệu cũ từ link Claude: link Claude → Settings → **Back up (copy)** → app web (đã đăng nhập) →
Settings → dán vào ô sao lưu → **Restore from pasted data**.

## Chạy bộ (GPS)

Tab **Chạy** cần mở app trực tiếp bằng trình duyệt điện thoại (HTTPS) và cho phép Vị trí + Chuyển động.
Giữ màn hình sáng khi chạy: trình duyệt dừng GPS khi tắt màn hình hoặc chuyển sang app khác.
