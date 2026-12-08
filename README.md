# WhereToGo

Kho địa điểm cá nhân: nơi ăn uống, vui chơi, du lịch, hẹn hò mà bạn muốn nhớ. Mỗi địa điểm có ảnh, địa chỉ, đánh giá của riêng bạn, khoảng giá, giờ mở cửa, link Google Maps và nhật ký các lần đi. App chạy trên iPhone dưới dạng web app ("Thêm vào Màn hình chính") và trên trình duyệt máy tính, dữ liệu đồng bộ hai chiều.

## Kiến trúc

| Thành phần | Công nghệ | Nơi chạy |
|---|---|---|
| Web app (`web/`) | React 19 + TypeScript + Ionic React 9 (PWA) | GitHub Pages |
| API (`server/`) | Python + FastAPI | Vercel (region Singapore), chỉ còn đọc link Google Maps |
| Dữ liệu, đăng nhập & ảnh | Supabase tự host (Postgres + Auth Google + Storage + imgproxy + RLS) | Laptop Ubuntu, ra Internet qua Tailscale Funnel |
| Sao lưu (`jobs/`) | Python + systemd timer | Laptop Ubuntu |

## Cấu trúc thư mục

```
WhereToGo/
├─ docs/            PLAN.md (kế hoạch), SETUP.md (hướng dẫn tạo tài khoản & khoá)
├─ supabase/        migrations SQL
├─ server/          API FastAPI (Vercel)
├─ jobs/            job sao lưu cục bộ (chạy trên laptop)
├─ selfhost/        file cấu hình cho laptop (Docker, systemd)
├─ web/             web app React + Ionic
└─ .github/         CI/CD workflows
```

## Lệnh thường dùng

Web (`web/`):

- `npm install` — cài thư viện
- `npm run dev` — chạy dev server tại `http://localhost:5173`
- `npm run lint` / `npm run typecheck` / `npm run test` / `npm run build`

Server (`server/`, trong venv):

- `pip install -e . --group dev` — cài thư viện (cần pip ≥ 25.1)
- `uvicorn app:app --reload --port 8000` — chạy API local
- `ruff check .` / `pytest -q`

Jobs: `pytest -q jobs/tests` (cài `jobs/requirements-dev.txt` trước).

## Tài liệu

- [docs/SETUP.md](docs/SETUP.md) — tạo tài khoản, khoá, biến môi trường, chạy local
- [docs/PLAN.md](docs/PLAN.md) — kế hoạch triển khai đã duyệt
- [docs/SELFHOST.md](docs/SELFHOST.md) — sổ tay chạy laptop (Supabase tự host, Tailscale, sao lưu)
- [docs/PLAN-SELFHOST-1.md](docs/PLAN-SELFHOST-1.md) — kế hoạch tự host đợt 1
