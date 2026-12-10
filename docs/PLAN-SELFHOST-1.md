# KẾ HOẠCH TỰ HOST — ĐỢT 1: HẠ TẦNG

**Đợt 1 xong: 2026-12-09.** GATE B–F đạt; các sửa đổi trong EXECUTE ghi ở P25–P32. REVIEW: chấp nhận 14 lệch nhỏ, sửa thêm P33 (mục 13).

Ngày: 2026-12-08. Chế độ: **PLAN** (chưa thực hiện cho tới khi user gõ `ENTER EXECUTE MODE`).
Nguồn quyết định: hội thoại RESEARCH/INNOVATE ngày 2026-12-07 và 2026-12-08. A: Tailscale Funnel; B1: web ở GitHub Pages; C3: API chỉ còn đọc link Maps; D1: Supabase Storage + imgproxy; S1: giữ Supabase (tự host); G1: hạ tầng trước, phân quyền (E3, F1) ở đợt 2, giao diện ở đợt 3; H: sao lưu ra thư mục khác; sửa luôn 2 lỗi cũ.
Quy ước giống PLAN.md và PLAN-UI-1.md: `[USER]` = bước chỉ user làm được; `[GATE]` = dừng, chờ user gửi kết quả và Claude đối chiếu; `P#` = mặc định kỹ thuật do kế hoạch này đặt, user duyệt cùng kế hoạch.
Ký hiệu: `<host>` = tên máy công khai dạng `<máy>.<tailnet>.ts.net` (biết sau GATE B); `<publishable>` = khoá `sb_publishable_…` mới của bản tự host; `~/wheretogo` = `/home/vein/wheretogo` trên laptop Ubuntu.
Nguyên tắc code: skill `code-design-principles` (SRP, DRY, KISS, YAGNI, dùng thư viện sẵn có, hàm thuần dễ test, không nuốt lỗi, log có cấu trúc, không để bí mật trong code). Quy ước repo: JSDoc tiếng Việt, component `export function X(props: XProps): React.JSX.Element`, test Vitest tên tiếng Việt; Python docstring Google style, ruff.
Bảo mật khi làm: Claude không mở, không in file `.env`, `.env.local`, `server/.env` và không gõ mật khẩu; user tự điền mọi giá trị bí mật.

---

## 0. Phạm vi

**Có trong đợt 1**

1. Supabase tự host bằng Docker trên laptop Ubuntu 16 GB. Cổng chỉ mở cho chính máy (127.0.0.1). Khoá ký ES256. Đăng nhập Google. Tự chạy lại sau khi bật máy. Không ngủ khi gập máy.
2. Ra Internet bằng Tailscale Funnel: URL HTTPS cố định `https://<host>`, 0 đồng. Studio chỉ mở trong tailnet.
3. Chuyển dữ liệu từ Supabase cloud sang laptop bằng dump/restore. Giữ nguyên id tài khoản và id dữ liệu.
4. Ảnh: chuyển từ Google Drive sang Supabase Storage (bucket riêng tư) + imgproxy. Web tải lên, hiển thị, xoá ảnh qua Storage và nén ảnh trên máy trước khi tải. 9 ảnh cũ là ảnh thử, không chuyển; xoá 9 dòng `photos` trên laptop (P29).
5. Bỏ toàn bộ code Google Drive ở web, server và jobs. API chỉ còn đọc link Maps, vẫn chạy ở Vercel.
6. Sao lưu DB và ảnh ra thư mục khác trên laptop, mỗi ngày.
7. Sửa 2 lỗi cũ:
   - (a) `errors.py` truyền `exc_info` trong `extra` nên logging ném `KeyError`, lỗi 500 không có body JSON, không có CORS, không có log.
   - (b) Màn hình đen khoảng 30 giây khi mở app lúc access token đã hết hạn mà mạng hoặc laptop không trả lời.

**Hành vi sau đợt 1:** giống hiện tại, mỗi tài khoản chỉ thấy quán của mình. Khác ở 3 điểm:
- Ảnh nằm trên laptop.
- Khi laptop tắt, app vẫn mở ngay với dữ liệu đã lưu tạm, nhưng không tải được dữ liệu mới và ảnh chưa từng xem.
- Mọi thiết bị phải đăng nhập lại một lần.

**Không có trong đợt 1**

| Hạng mục | Đợt |
|---|---|
| Vai trò user/manager/admin, tài khoản chủ, kho chung, hàng chờ duyệt, trang duyệt | 2 |
| Lưu phiên bản quán (E3), nhật ký thao tác | 2 |
| Tách dữ liệu riêng từng user (sao, ghi chú, trạng thái, lần đi, Yêu thích, điểm vuốt) | 2 |
| Mở đăng ký cho người lạ (tự thành user) | 2 |
| Thiết kế lại giao diện | 3 |
| Sao lưu ra máy hoặc ổ khác, tên miền riêng | Sau |

---

## 1. Bảng mặc định kỹ thuật của đợt 1

| # | Hạng mục | Mặc định |
|---|---|---|
| P1 | Nơi chạy API đọc link Maps | Giữ ở Vercel. Chỉ đổi biến `SUPABASE_URL` sang `https://<host>` |
| P2 | Đăng ký tài khoản mới | TẮT (`DISABLE_SIGNUP=true`) ở đợt 1. Tài khoản cũ có sẵn nhờ restore. Mở ở đợt 2 cùng phân quyền |
| P3 | Cách đăng nhập | Chỉ Google: `ENABLE_EMAIL_SIGNUP=false`, `ENABLE_PHONE_SIGNUP=false`, `ENABLE_ANONYMOUS_USERS=false` |
| P4 | Nén ảnh trên máy | Mọi ảnh (JPEG, PNG, WebP, HEIC/HEIF) vẽ lại thành JPEG chất lượng 0.85, cạnh dài tối đa 2560 px, nền trắng (cho ảnh trong suốt). Vẫn chặn file gốc lớn hơn 25 MB và ảnh trên 67.108.864 điểm ảnh như cũ |
| P5 | Bucket ảnh | Tên `place-photos`, riêng tư, mỗi file tối đa 25 MB (26214400 byte), nhận `image/jpeg`, `image/png`, `image/webp` (PNG/WebP chỉ để chứa ảnh cũ chuyển từ Drive) |
| P6 | Đường dẫn ảnh | `<user_id>/<place_id>/<photo_id>.<đuôi>`. Ảnh mới luôn có đuôi `jpg`. `photo_id` tạo trên máy bằng `crypto.randomUUID()` trước khi tải lên |
| P7 | Hiển thị ảnh | `download` kèm `transform` `{ width: size, height: size, resize: 'contain' }` với `size` là 400 hoặc 1600; chất lượng và định dạng để mặc định của server (80, tự chọn WebP khi trình duyệt nhận) |
| P8 | Nút "Mở trong Google Drive" | Bỏ hẳn, không thay bằng nút xem ảnh gốc. Ảnh 1600 px trong thư viện ảnh là bản lớn nhất |
| P9 | Mở ra Internet | Funnel chỉ mở 3 đường `/auth/v1`, `/rest/v1`, `/storage/v1`. Đường `/` (Studio) KHÔNG lộ ra Internet |
| P10 | Studio | Chỉ trong tailnet: `https://<host>:8443` (Tailscale Serve), vẫn có mật khẩu basic auth của Supabase. Máy Windows phải cài Tailscale và đăng nhập cùng tailnet |
| P11 | Cổng Docker | File `docker-compose.localonly.yml` ghi đè `ports` của `api-gw` và `supavisor` để chỉ nghe ở 127.0.0.1. Thêm vào `COMPOSE_FILE` trong `.env` |
| P12 | Redirect URL của đăng nhập | `SITE_URL=https://bui-tung-hung.github.io/WhereToGo/`, `ADDITIONAL_REDIRECT_URLS=https://bui-tung-hung.github.io/WhereToGo/**,http://localhost:5173/**`. BỎ `*.trycloudflare.com` |
| P13 | Gọi Google khi đăng nhập | Bỏ quyền `drive.file`, bỏ `access_type=offline` và `prompt=consent`. Thêm `prompt=select_account` để luôn hiện bảng chọn tài khoản |
| P14 | Khoá lưu phiên trong trình duyệt | `storageKey: 'wtg-auth'` (cố định, không phụ thuộc tên máy). Cùng với khoá ký mới, mọi thiết bị đăng nhập lại một lần |
| P15 | Sửa màn hình đen | Vẽ app ngay với phiên đã lưu trong localStorage. Chỉ chờ `getSession()` trước khi vẽ khi URL có `?code=` (vừa đăng nhập Google). Lỗi mạng khi làm mới token không đẩy về trang Đăng nhập |
| P16 | Sửa lỗi 500 của server | Middleware bắt lỗi đặt BÊN TRONG CORS; log bằng tham số `exc_info=exc` |
| P17 | `apiClient` | Chỉ giữ `postJson` (nơi duy nhất còn dùng là đọc link Maps) |
| P18 | Bộ nhớ đệm khi offline | Tăng `web/package.json` `version` từ `0.2.0` lên `0.3.0` để `buster` xoá cache cũ còn trường `driveFileId`. Cache ảnh đổi tên `wtg-thumbnails-v2`, `clearThumbnails` xoá cả `wtg-thumbnails-v1` |
| P19 | Bộ Supabase tự host | `git clone --depth 1` nhánh master của `supabase/supabase` vào ngày cài, ghi lại mã commit trong `docs/SELFHOST.md` mục Nhật ký. Giữ nguyên các dịch vụ mặc định (Postgres 17, Envoy). Chạy bằng `sh run.sh start` |
| P20 | Thư mục trên laptop | `~/wheretogo/supabase-project` (Supabase), `~/wheretogo/repo` (bản sao repo, dùng cho sao lưu), `~/wheretogo/backups`, `~/wheretogo/migration` (file dump, quyền 700). User Linux là `vein` |
| P21 | Sao lưu | Mỗi ngày 03:00 bằng systemd timer, có `Persistent=true` (máy tắt lúc 03:00 thì chạy bù khi bật). Giữ 14 bản mới nhất. Service chạy bằng root. Gồm `pg_dump` dạng custom (chạy trong container `supabase-db` với `-h 127.0.0.1 -U supabase_admin`) và bản chép thư mục `volumes/storage` |
| P22 | Laptop không ngủ | Mask `sleep.target`, `suspend.target`, `hibernate.target`, `hybrid-sleep.target`; `HandleLidSwitch=ignore` cho cả 3 trường hợp gập máy |
| P23 | Supabase cloud cũ | Không xoá trong đợt 1. Để tự tạm dừng khi không còn ai dùng. File dump giữ tới khi user cho xoá project cloud |
| P24 | Google Cloud, GitHub, Vercel | Thêm redirect URI mới, giữ URI cloud tới khi xoá project cloud. Bỏ scope `drive.file` ở Data Access. Xoá 5 GitHub Secrets và 4 biến Vercel cũ sau khi chuyển xong (GATE F) |
| P25 | Dump dữ liệu (sửa trong EXECUTE, 2026-12-08) | Lệnh dump dữ liệu thêm `--schema auth,public`. Lý do: lần restore đầu lỗi `permission denied for table buckets_vectors` vì `postgres` tự host không có quyền ghi một số bảng nội bộ của `storage`; mọi bảng `storage` trên cloud đều rỗng. Giữ `roles.sql`, `schema.sql` và lệnh restore |
| P26 | Số ảnh cũ (sửa trong EXECUTE, 2026-12-08) | Cloud có 9 dòng `photos` (PHẦN 0), không phải 4. PHẦN TRƯỚC mong đợi 9 dòng; chuyển 9 ảnh bằng tay |
| P27 | Cách tải ảnh cũ lên (sửa trong EXECUTE, 2026-12-09) | Không dùng nút New folder của Studio (tạo file rỗng `.emptyFolderPlaceholder`: thành file mồ côi ở SAU-2, bucket chỉ nhận ảnh). Tải 9 ảnh từ Drive (đúng tài khoản sở hữu) về `%USERPROFILE%\Downloads\wtg-photos\tai-ve`; xếp vào `...\wtg-photos\upload\<user_id>\<place_id>\<photo_id>.<đuôi>` (Claude đưa đoạn PowerShell ghép theo đúng số byte, chỉ trong chat); kéo thả các thư mục `<user_id>` vào gốc bucket `place-photos` trong Studio |
| P28 | Mạng của laptop (sửa trong EXECUTE, 2026-12-09) | Wi-Fi yếu (54%, −72 dBm) và `wifi.powersave = 3` làm rớt gói lớn (ping 1400 byte tới router mất 40%), Studio kẹt ở tải trang. Tắt tiết kiệm điện Wi-Fi bằng `/etc/NetworkManager/conf.d/wifi-powersave-off.conf` (`wifi.powersave = 2`) + restart NetworkManager; ưu tiên cắm dây mạng, nếu không thì đặt máy gần điểm phát. Ghi ở SELFHOST.md mục 2 |
| P29 | Ảnh cũ là ảnh thử (sửa trong EXECUTE, 2026-12-09) | User cho biết 9 ảnh cũ chỉ là ảnh thử: KHÔNG chuyển (thay P27). Xoá 9 dòng `public.photos` trên laptop bằng `delete from public.photos returning id, storage_path;` (mong đợi 9 dòng). Không có FK hay trigger nào trỏ tới `photos`. Bản gốc còn ở DB cloud (P23), `~/wheretogo/migration/data.sql` và Drive. SAU-2 mong đợi chỉ còn `file_mo_coi` = 0 |
| P30 | Lỗi policy tải ảnh (sửa trong EXECUTE, 2026-12-09) | Ở bước 50, mọi lần tải ảnh đều lỗi `new row violates row-level security policy for table "objects"`. Nguyên nhân: trong `place_photos_insert_own` (migration `20261208000100`), chữ `name` trong `exists (select 1 from public.places p ...)` bị hiểu là `places.name`. Sửa bằng migration mới `supabase/migrations/20261209000100_fix_place_photos_insert_policy.sql`: `alter policy` ghi rõ `objects.name` ở cả 2 chỗ, không sửa file migration cũ. User chạy trong Studio; Claude kiểm qua SSH (`with_check` dùng `objects.name`; thử insert trong giao dịch rồi rollback: quán của mình được, quán lạ bị chặn). Rồi làm lại bước 50 |
| P31 | Deploy API lên Vercel (sửa trong EXECUTE, 2026-12-09) | Ignored Build Step (`git diff HEAD^ HEAD --quiet -- .`, thư mục `server/`) huỷ mọi bản deploy của commit không sửa `server/` (`28cab09`), kể cả Redeploy và Create Deployment từ `main`. Cách xử lý: Create Deployment từ commit cuối có sửa `server/` (`f648c08`; code `server/` giống hệt `28cab09`). Vercel chỉ cho tạo Preview từ một commit, nên tạo Preview rồi Promote to Production (build lại bằng biến Production). Không đổi cài đặt Vercel, không thêm commit. Kiểm: `/api/google/access-token` và `/api/photos/x/thumbnail` trả 404, `/api/health` trả `ok` |
| P32 | Ảnh tải lên không gắn vào quán (sửa trong EXECUTE, 2026-12-09) | Ở bước 54, trên iPhone, một ảnh 844 KB mất 12,2 giây để tải lên (Wi-Fi laptop lại yếu: ping 1400 byte tới router mất 10%, trễ tới 112 ms). File đã lên Storage (200) nhưng app không tạo dòng `photos`, nên quán không có ảnh và còn 1 file mồ côi. User không dời được laptop, không cắm được dây mạng, chấp nhận mạng yếu, nên bỏ bước sửa mạng. User xoá file mồ côi trong Studio; Studio tự tạo `.emptyFolderPlaceholder` khi thư mục rỗng nên xoá luôn thư mục rỗng đó. Thử lại trên iPhone (khoảng 2 giây): tải lên 200, lưu ảnh 201, xem ảnh 200; 2 file trong bucket khớp 2 dòng `photos`, không còn file mồ côi. Không sửa code app. Điểm yếu còn lại (khi không rõ tải ảnh thành hay bại, app không xoá file vừa tải) ghi ở REVIEW |
| P33 | Dọn file ảnh mồ côi (sau REVIEW, 2026-12-09) | Mỗi lần mở app, web gọi RPC `list_orphan_photo_paths` (migration `20261209000200`) rồi xoá các file đó qua Storage API. Chi tiết ở mục 13 |

---

## 2. Thứ tự chuyển (vì sao an toàn)

1. **Viết code trước (phần A–F của checklist).** User commit nhưng **CHƯA push** cho tới GATE E. Push lên `main` sẽ deploy cùng lúc web mới (GitHub Pages) và API mới (Vercel); 2 bản này chỉ chạy được với DB đã có `storage_path`.
2. **Dựng laptop (GATE B).** App cũ vẫn chạy bình thường trên cloud.
3. **Chuyển dữ liệu (GATE C).** Từ lúc bắt đầu dump tới khi xong GATE E, user **không thêm hay sửa dữ liệu** trên app, vì thay đổi trên cloud sau lúc dump sẽ không sang laptop.
4. **Thử trên máy tính (GATE D):** dev server trỏ tới laptop.
5. **Chuyển hẳn (GATE E):**
   - Đổi GitHub Variables và biến Vercel.
   - Push.
   - Thử trên iPhone.
6. **Sao lưu và khởi động lại (GATE F).**

**Đường lui** (nếu GATE E hỏng):
- Trả 2 GitHub Variables và `SUPABASE_URL` trên Vercel về giá trị cloud.
- `git revert` commit đợt 1 rồi push.

App cũ chạy lại với cloud, dữ liệu cloud giữ nguyên như lúc dump. Dữ liệu đã thêm trên laptop sau lúc chuyển KHÔNG tự quay về cloud.

---

## 3. Cơ sở dữ liệu

### 3.1 Migration — `supabase/migrations/20261208000100_photos_to_storage.sql`

Header comment theo kiểu các migration trước:
- Mục đích.
- Chạy MỘT lần, SAU PHẦN TRƯỚC của file kiểm tra.
- Sau migration này, cột `drive_file_id` và bảng `google_credentials` mất hẳn. Vì vậy phải lưu bảng ánh xạ ở PHẦN TRƯỚC trước khi chạy.

Toàn bộ nằm trong `begin;` … `commit;`, gồm 3 phần theo đúng thứ tự.

**A. Bucket.** Chèn 1 dòng vào `storage.buckets`:

| Cột | Giá trị |
|---|---|
| `id`, `name` | `'place-photos'` |
| `public` | `false` |
| `file_size_limit` | `26214400` |
| `allowed_mime_types` | `array['image/jpeg','image/png','image/webp']` |

**B. Bảng `public.photos`.**
1. Thêm cột `storage_path text` (cho phép null).
2. Điền `storage_path` cho mọi dòng bằng `user_id::text || '/' || place_id::text || '/' || id::text || '.' || đuôi`. Đuôi là `case mime_type when 'image/png' then 'png' when 'image/webp' then 'webp' else 'jpg' end`.
3. `alter column storage_path set not null`.
4. Ràng buộc unique tên `photos_storage_path_key` trên `storage_path`.
5. Ràng buộc check tên `photos_storage_path_format`: `storage_path ~ ('^' || user_id::text || '/' || place_id::text || '/' || id::text || '\.(jpg|png|webp)$')`. Mục đích: dòng ảnh không thể trỏ tới file của người khác hay của quán khác. Điều này quan trọng ở đợt 2, khi quán chung cho mọi người xem.
6. `drop column drive_file_id` (ràng buộc unique cũ của cột này mất theo).
7. `drop table public.google_credentials` (trigger `google_credentials_set_updated_at` mất theo; hàm `set_updated_at` dùng chung GIỮ nguyên).

**C. Quyền trên `storage.objects`.** 3 policy, đều `to authenticated`. Viết tắt:
- `F1` = `(storage.foldername(name))[1]`
- `F2` = `(storage.foldername(name))[2]`
- `UID` = `(select auth.uid())::text`

| Tên policy | Lệnh | Điều kiện |
|---|---|---|
| `place_photos_select_own` | `select` | `using`: `bucket_id = 'place-photos' and F1 = UID` |
| `place_photos_insert_own` | `insert` | `with check`: `bucket_id = 'place-photos' and F1 = UID and exists (select 1 from public.places p where p.id::text = F2 and p.user_id = (select auth.uid()))` |
| `place_photos_delete_own` | `delete` | `using`: giống `place_photos_select_own` |

Không có policy `update` vì web không ghi đè ảnh. Lệnh `remove` của Storage cần cả `select` lẫn `delete`, và cả hai đều đã có.

### 3.2 File kiểm tra — `supabase/checks/20261208000100_verify.sql`

Header giống file kiểm tra cũ: CHỈ ĐỌC, chạy trong SQL Editor, mỗi phần là MỘT câu `select`, bôi đen đúng phần đó rồi bấm Run.

- **PHẦN 0, đếm dòng.**
  - Chạy 2 lần: ở SQL Editor của **cloud** ngay trước khi dump, và ở Studio của **laptop** ngay sau restore. Hai kết quả phải giống hệt nhau.
  - Cột `bang | so_dong`, mỗi bảng một dòng: `places`, `tags`, `place_tags`, `photos`, `visits`, `categories`, `place_categories`, `swipe_events`, `auth.users`, `auth.identities`.
- **PHẦN TRƯỚC, bảng ánh xạ ảnh.** Chạy trên laptop, sau restore, trước migration.
  - Cột `quan` (tên quán), `vi_tri` (`position`), `photo_id`, `drive_file_id`, `mime_type`, `size_bytes`, `storage_path`.
  - `storage_path` tính đúng công thức ở 3.1.B.2.
  - Sắp theo `quan`, `vi_tri`. Mong đợi: 9 dòng.
- **PHẦN SAU-1.** Chạy ngay sau migration. Cột `muc | chi_tiet | so_luong`, gồm 5 mục:

  | `muc` | Nội dung | Mong đợi |
  |---|---|---|
  | `bucket` | `public`, `file_size_limit`, `allowed_mime_types` | `false`, `26214400`, 3 loại ảnh |
  | `policy_anh` | Số policy trên `storage.objects` có tên bắt đầu bằng `place_photos_` | 3 |
  | `cot_drive_file_id` | Số cột tên `drive_file_id` trong `public.photos`, đếm từ `information_schema.columns` | 0 |
  | `bang_google_credentials` | `to_regclass('public.google_credentials') is null` | `true` |
  | `anh_khong_duong_dan` | Số dòng `photos` có `storage_path` rỗng | 0 |
- **PHẦN SAU-2.** Chạy sau khi xoá 9 dòng ảnh thử (P29), và chạy lại ở GATE D.
  - Mỗi dòng `photos` một dòng: `storage_path`, `da_co_file` (left join `storage.objects` theo `bucket_id = 'place-photos'` và `name = storage_path`), `kich_thuoc` (`metadata->>'size'`).
  - Cộng thêm 1 dòng `file_mo_coi`: số object trong bucket không có dòng `photos` nào trỏ tới.
  - Mong đợi: mọi `da_co_file = true`, `file_mo_coi = 0`.

---

## 4. Cấu trúc file

### 4.1 File mới

- `supabase/migrations/20261208000100_photos_to_storage.sql` (mục 3.1)
- `supabase/migrations/20261209000100_fix_place_photos_insert_policy.sql` (P30)
- `supabase/checks/20261208000100_verify.sql` (mục 3.2)
- `web/src/features/auth/authBootstrap.ts` + `authBootstrap.test.ts` (mục 5.1)
- `web/src/features/photos/photoStorage.ts` + `photoStorage.test.ts` (mục 5.3)
- `jobs/wheretogo_jobs/local_backup.py` + `jobs/tests/test_local_backup.py` (mục 7)
- `selfhost/docker-compose.localonly.yml`, `selfhost/systemd/wheretogo-backup.service`, `selfhost/systemd/wheretogo-backup.timer` (mục 8)
- `docs/SELFHOST.md` (mục 10.1)

### 4.2 File sửa

- **Web (`web/`):**
  - `src/main.tsx`, `src/lib/supabaseClient.ts`, `src/features/auth/authService.ts`, `src/features/auth/AuthProvider.tsx`
  - `src/lib/errors.ts`, `src/lib/apiClient.ts`, `src/lib/apiClient.test.ts`, `src/app/queryClient.ts`
  - `src/features/photos/imageConversion.ts`, `photoRepository.ts`, `photoService.ts`, `thumbnailCache.ts`, `AuthedImage.tsx`, `PhotoGallery.tsx`
  - `src/features/places/types.ts`, `placeRepository.ts`, `placeService.ts`, `PlaceFormPage.tsx`, `PlaceCard.tsx`, `PlaceInfoHeader.tsx`, `placeDisplay.test.ts`
  - `src/features/home/DailyPickCard.tsx`, `src/features/home/PhotoCluster.tsx`, `src/features/swipe/SwipeCard.tsx`, `src/features/categories/categoryRules.test.ts`
  - `src/features/auth/LoginPage.tsx`, `src/features/settings/SettingsPage.tsx`
  - `public/privacy.html`, `package.json`, `package-lock.json`, `.env.example`
- **Server (`server/`):** `wheretogo_api/errors.py`, `main.py`, `config.py`, `deps.py`, `routes/__init__.py`, `tests/conftest.py`, `tests/test_routes.py`, `.env.example`.
- **Jobs (`jobs/`):** `wheretogo_jobs/__init__.py` (docstring), `tests/conftest.py`, `requirements-dev.txt`.
- **CI:** `.github/workflows/ci.yml`.
- **Tài liệu:** `README.md`, `docs/SETUP.md`.

### 4.3 File xoá

- **Web:** `web/src/features/google/driveFolderApi.ts`, `driveUpload.ts`, `googleTokenService.ts`, `googleTokenService.test.ts` (cả thư mục).
- **Server:**
  - `server/wheretogo_api/routes/google.py`, `routes/drive.py`, `routes/photos.py`
  - `server/wheretogo_api/credentials_repository.py`, `crypto.py`, `drive.py`, `google_oauth.py`
  - `server/tests/test_crypto.py`, `test_drive.py`, `test_google_oauth.py`
- **Jobs:**
  - `jobs/wheretogo_jobs/backup.py`, `keepalive.py`, `supabase_admin.py`, `config.py`
  - `jobs/tests/test_backup.py`, `test_keepalive.py`, `test_supabase_admin.py`
- **CI:** `.github/workflows/keepalive.yml`, `.github/workflows/backup.yml`.

---

## 5. Web

### 5.1 Đăng nhập và sửa màn hình đen

**`lib/supabaseClient.ts`**
- Export hằng `AUTH_STORAGE_KEY = 'wtg-auth'` (JSDoc: khoá localStorage nơi supabase-js lưu phiên, P14).
- Thêm `storageKey: AUTH_STORAGE_KEY` vào `auth`.
- JSDoc của `supabase` đổi thành "Auth + PostgREST + Storage".

**`features/auth/authBootstrap.ts`** (mới, chỉ hàm thuần, không gọi mạng)
- `export type AuthStatus = 'loading' | 'signed_in' | 'signed_out'` (chuyển từ `AuthProvider.tsx`).
- `export interface AuthState { session: Session | null; status: AuthStatus }`.
- `getBrowserStorage(): Pick<Storage, 'getItem'> | undefined`
  - Trả `window.localStorage`.
  - Trả `undefined` nếu truy cập ném lỗi (chế độ riêng tư, trang bị chặn).
- `readStoredSession(storage, key): Session | null`
  - `storage` có thể là `undefined`.
  - Đọc `getItem(key)`, `JSON.parse`.
  - Chỉ trả về khi là object có `access_token` (chuỗi khác rỗng), `refresh_token` (chuỗi) và `user.id` (chuỗi). Mọi trường hợp khác (thiếu, JSON hỏng, `getItem` ném lỗi) trả `null`.
  - Không cần log: đây là đọc thử, `null` là kết quả hợp lệ.
- `hasAuthCodeInUrl(search: string): boolean` = `new URLSearchParams(search).has('code')`.
- `initialAuthState(stored: Session | null): AuthState`
  - Có phiên: `{ session: stored, status: 'signed_in' }`.
  - Không có: `{ session: null, status: 'loading' }`.
- `applySessionResult(current, session, error): AuthState` (kết quả của `getSession()`), xét theo thứ tự:
  1. `session` khác null: `signed_in` với `session` đó.
  2. `isAuthRetryableFetchError(error)` (import từ `@supabase/supabase-js`) và `current.status === 'signed_in'`: giữ nguyên `current` (mất mạng hoặc laptop tắt, không đẩy ra trang Đăng nhập).
  3. Còn lại: `{ session: null, status: 'signed_out' }`.
- `applyAuthEvent(current, event: AuthChangeEvent, session): AuthState`, xét theo thứ tự:
  1. `session` khác null: `signed_in` với `session` đó.
  2. `event === 'SIGNED_OUT'`: `signed_out`, `session: null`.
  3. Còn lại (ví dụ `INITIAL_SESSION` với `null` khi đang thử làm mới token): giữ nguyên `current`.

**`features/auth/AuthProvider.tsx`**
- **Xoá phần Drive:**
  - `driveLinked` khỏi `AuthContextValue`
  - state `driveLinkedProbe`, effect thăm dò Drive, effect `onGoogleReauthRequired`
  - 2 hằng `DRIVE_LINK_*`, component `DriveReauthBanner`
  - các import `IonButton`, `useContext`, `onGoogleReauthRequired`, `GoogleReauthRequiredError`, `getDriveAccessToken`, `signInWithGoogle`
- **Kiểu:** `AuthStatus` không khai báo ở đây nữa; dùng `export type { AuthStatus } from './authBootstrap'` để nơi khác vẫn import được từ `AuthProvider`.
- **Một state:** `useState<AuthState>(() => initialAuthState(readStoredSession(getBrowserStorage(), AUTH_STORAGE_KEY)))`.
- **Effect đầu:**
  - `supabase.auth.getSession().then(({ data, error }) => setState((cur) => applySessionResult(cur, data.session, error)))`, giữ cờ `active`.
  - Listener `onAuthStateChange((event, next) => setState((cur) => applyAuthEvent(cur, event, next)))`.
  - Không đổi effect seed nhãn và nhóm.
- **Giá trị context:** `{ session: state.session, user: state.session?.user ?? null, status: state.status }`.
- **JSDoc:** viết lại: trạng thái đầu lấy từ phiên đã lưu; lỗi mạng khi làm mới token không đăng xuất; chỉ `SIGNED_OUT` hoặc `getSession` lỗi không thử lại được mới đăng xuất.

**`features/auth/authService.ts`**
- Xoá `forwardedRefreshTokenUserIds`, `SessionWithProviderToken`, `forwardProviderRefreshToken` và import từ `../google/googleTokenService`.
- `initializeAuth(): Promise<Session | null>`
  - Thân chỉ còn `getSession()` và trả `data.session`.
  - JSDoc: chỉ gọi khi URL có `?code=`, để supabase-js đổi code lấy phiên trước khi router chạy.
- `signInWithGoogle`:
  - `options` chỉ còn `redirectTo` (giữ nguyên) và `queryParams: { prompt: 'select_account' }` (P13).
  - JSDoc bỏ mọi chữ Drive.
- `signOut`: xoá dòng `clearDriveAccessToken()` và cụm "access token Drive" trong JSDoc.
- Thêm `getCurrentUserId(): Promise<string>`:
  - Đọc `getSession()`.
  - Không có phiên thì ném `AuthRequiredError`.
  - JSDoc nói rõ dùng để dựng đường dẫn ảnh.
- `getSupabaseAccessToken` giữ nguyên.

**`main.tsx`**
- Trong `bootstrap()`, sau `captureAuthRedirectError()`: `if (hasAuthCodeInUrl(window.location.search)) { await initializeAuth(); }`.
- Thêm import `hasAuthCodeInUrl`.
- JSDoc của `bootstrap` ghi: chỉ chờ khi vừa đăng nhập; còn lại vẽ ngay để không có màn hình đen khi mạng chậm hoặc laptop tắt.

### 5.2 Lỗi và API client

**`lib/errors.ts`**
- Xoá `GoogleReauthRequiredError`.
- Thay `DriveUploadErrorReason` và `DriveUploadError` bằng:
  - `export type PhotoStorageErrorReason = 'unsupported_type' | 'image_too_large' | 'decode_failed' | 'upload_failed' | 'download_failed' | 'delete_failed'`
  - `export class PhotoStorageError extends AppError`, constructor `(reason: PhotoStorageErrorReason, message?: string, cause?: unknown)`, message mặc định `` `Photo storage failed: ${reason}` ``.
- `toUserMessage`:
  - Xoá nhánh Google.
  - Nhánh `PhotoStorageError`:

    | Lý do | Câu hiển thị |
    |---|---|
    | `unsupported_type` | "Định dạng ảnh không được hỗ trợ." |
    | `image_too_large` | "Ảnh quá lớn, vui lòng chọn ảnh khác." |
    | `decode_failed` | "Trình duyệt này không đọc được ảnh này, hãy chọn ảnh JPEG." |
    | `upload_failed` | "Không tải được ảnh lên, vui lòng thử lại." |
    | `download_failed` | "Không tải được ảnh." |
    | `delete_failed` | "Không xoá được ảnh, vui lòng thử lại." |
    | (khác) | "Không thể xử lý ảnh, vui lòng thử lại." |

**`lib/apiClient.ts`** (P17)
- Xoá `googleReauthListeners`, `onGoogleReauthRequired`, nhánh 409 và import `GoogleReauthRequiredError`.
- `ApiClient` chỉ còn `postJson`. Xoá `getJson`, `getBlob`, `delete`.
- Sửa JSDoc của `createApiClient` (`@returns Client với hàm postJson`).

**`lib/apiClient.test.ts`**
- Xoá test "409 kèm code google_reauth_required".
- Các test đang gọi `getJson('/api/health')` đổi sang `postJson('/api/maps/resolve', { url: 'x' })`.
- Test "409 với code khác" đổi đường dẫn thành `'/api/maps/resolve'`.
- Bỏ import `GoogleReauthRequiredError`.

**`app/queryClient.ts`**
- Xoá import và điều kiện `GoogleReauthRequiredError`.
- Sửa 2 JSDoc nhắc Drive: còn "hết phiên đăng nhập, hoặc lỗi 4xx".

### 5.3 Ảnh

**`features/photos/imageConversion.ts`** (viết lại)
- Hằng:
  - `MAX_PIXEL_COUNT = 67_108_864` (giữ)
  - `MAX_LONG_EDGE_PX = 2560`
  - `JPEG_QUALITY = 0.85`
  - `ACCEPTED_MIME_TYPES` = jpeg, png, webp, heic, heif
  - `HEIC_EXTENSION_PATTERN` (giữ, vì iOS có thể trả `type` rỗng)
- `export interface PreparedImage { file: File; width: number; height: number }`.
- `export async function prepareImageForUpload(file: File): Promise<PreparedImage>`, theo thứ tự:
  1. Không thuộc `ACCEPTED_MIME_TYPES` và tên không khớp HEIC: ném `PhotoStorageError('unsupported_type')`.
  2. `createImageBitmap(file)` lỗi: ném `PhotoStorageError('decode_failed', undefined, cause)`.
  3. Số điểm ảnh vượt `MAX_PIXEL_COUNT`: ném `PhotoStorageError('image_too_large')`.
  4. Tỉ lệ = `min(1, MAX_LONG_EDGE_PX / max(w, h))`; kích thước đích làm tròn `Math.round`, tối thiểu 1.
  5. Tạo canvas, tô `#ffffff`, `drawImage(bitmap, 0, 0, đích_w, đích_h)`.
  6. `toBlob('image/jpeg', JPEG_QUALITY)`. Không có context hoặc blob `null`: ném `decode_failed`.
  7. Trả `File` tên `<tên gốc bỏ đuôi hoặc 'photo'>.jpg`, `type: 'image/jpeg'`, kèm kích thước đích.
  8. `bitmap.close()` trong `finally`.
- JSDoc nói rõ P4 và lý do: giảm dung lượng trên laptop và lúc tải lên bằng 4G.

**`features/photos/photoStorage.ts`** (mới; lớp duy nhất gọi `supabase.storage`)
- `export const PHOTO_BUCKET = 'place-photos'`.
- `export function buildPhotoPath(userId: string, placeId: string, photoId: string): string` → `` `${userId}/${placeId}/${photoId}.jpg` `` (P6).
- `export async function uploadPhotoObject(path: string, file: File): Promise<void>`
  - `supabase.storage.from(PHOTO_BUCKET).upload(path, file, { contentType: 'image/jpeg', upsert: false })`.
  - Có `error` thì ném `PhotoStorageError('upload_failed', undefined, error)`.
- `export async function removePhotoObject(path: string): Promise<void>`
  - `remove([path])`.
  - Có `error` thì ném `PhotoStorageError('delete_failed', undefined, error)`.
  - Object không còn tồn tại không phải lỗi (Storage trả danh sách rỗng).
- `export async function downloadPhotoBlob(path: string, size: ThumbnailSize): Promise<Blob>`
  - `download(path, { transform: { width: size, height: size, resize: 'contain' } })` (P7).
  - Có `error` hoặc không có `data` thì ném `PhotoStorageError('download_failed', undefined, error)`.
- Mỗi hàm có JSDoc. Kiểu `ThumbnailSize` import từ `thumbnailCache.ts`.

**`features/photos/photoStorage.test.ts`**
- `buildPhotoPath` ghép đúng 3 phần và đuôi `.jpg`.
- Kết quả khớp mẫu của ràng buộc DB `^<uuid>/<uuid>/<uuid>\.jpg$`, thử với 3 UUID cố định.

**`features/photos/photoRepository.ts`**
- `PhotoRow`: `storage_path` thay `drive_file_id`.
- `PHOTO_COLUMNS = 'id, storage_path, position, created_at'`.
- `mapPhotoRow` trả `storagePath`.
- `InsertPhotoInput`: thêm `id: string`, đổi `driveFileId` thành `storagePath`; JSDoc: "sau khi đã tải file lên Storage".
- `insertPhoto` chèn thêm `id` và `storage_path`.
- JSDoc của `deletePhotoRow`: KHÔNG xoá file trên Storage, nơi gọi (`photoService.removePhoto`) phải xoá trước.

**`features/photos/photoService.ts`**
- **Xoá:** import Drive, `apiClient`, `MIME_TO_EXTENSION`, `timestampForFileName`, `buildFileName`.
- **Giữ:** `MAX_PHOTOS_PER_PLACE`, `MAX_FILE_SIZE_BYTES`, `PhotoUploadFailure`, `AddPhotosResult`, chữ ký `addPhotos` và `removePhoto`.
- **`addPhotos`:**
  1. Sau `assertOnline()` và phần chia `accepted`/`rejected` (giữ), gọi `const userId = await getCurrentUserId()` một lần trước vòng lặp.
  2. Mỗi file, tuần tự:
     1. `onProgress?.(index, 0)`.
     2. Kiểm cỡ file: quá 25 MB thì ném `PhotoStorageError('image_too_large')`.
     3. `prepareImageForUpload`.
     4. `photoId = crypto.randomUUID()`, `path = buildPhotoPath(userId, placeId, photoId)`.
     5. `uploadPhotoObject(path, prepared.file)`.
     6. `onProgress?.(index, 1)`.
     7. `insertPhoto({ id: photoId, placeId, storagePath: path, mimeType: 'image/jpeg', width: prepared.width, height: prepared.height, sizeBytes: prepared.file.size, position: nextPosition })`.
  3. Chèn dòng lỗi thì `removePhotoObject(path)` để bù trừ. Nếu bù trừ cũng lỗi thì `logger.error('orphan_photo_cleanup_failed', { storagePath: path, message })`. Sau đó ném lại lỗi chèn.
  4. Giữ nguyên phần ghi lỗi từng ảnh và log `photo_upload_failed`.
- **`removePhoto`:** `removePhotoObject(photo.storagePath)` rồi `deletePhotoRow(photo.id)`.
- **JSDoc:** viết lại theo luồng mới, bỏ mọi chữ Drive.

**`features/photos/thumbnailCache.ts`** (P18)
- `CACHE_NAME = 'wtg-thumbnails-v2'`, thêm `LEGACY_CACHE_NAMES = ['wtg-thumbnails-v1']`.
- Khoá cache là `` `https://thumb.local/${encodeURIComponent(storagePath)}/${size}` ``.
- Tham số `fileId` của `getCachedThumbnail` và `putThumbnail` đổi tên thành `storagePath`.
- `clearThumbnails` xoá `CACHE_NAME` và mọi tên trong `LEGACY_CACHE_NAMES`.
- JSDoc của `ThumbnailSize`: "Kích thước ảnh thu nhỏ (cạnh dài tối đa, px)".

**`features/photos/AuthedImage.tsx`**
- Prop `driveFileId` đổi thành `storagePath`.
- **Xoá:** `openInDrive`, trạng thái `not_ready`, `MAX_NOT_READY_RETRIES`, `RETRY_DELAY_MS`, `retryTimer`, nút "Chưa có ảnh xem trước", import `apiClient` và `ApiError`.
- **Luồng tải:**
  1. Cache: `getCachedThumbnail(storagePath, size)`.
  2. Không có thì `downloadPhotoBlob(storagePath, size)`, rồi `putThumbnail`.
  3. Lỗi thì `logger.error('authed_image_load_failed', { storagePath, size })` và vào trạng thái `error`.
- `LoadState = 'loading' | 'loaded' | 'error'`.
- JSDoc: "Ảnh riêng tư lấy từ Supabase Storage (đã thu nhỏ bằng imgproxy), tra Cache Storage trước, chỉ tải khi lọt vào màn hình".

**`features/photos/PhotoGallery.tsx`** (P8)
- Xoá `openInDrive`, nút "Mở trong Google Drive" và import `openOutline`.
- Nút xoá giữ ở `right: 8`.
- `AuthedImage` nhận `storagePath={photo.storagePath}`.
- JSDoc bỏ câu về Drive.

**5 nơi dùng `AuthedImage`:** đổi `driveFileId={x.driveFileId}` thành `storagePath={x.storagePath}`, giữ nguyên tên biến `x` của từng file:
- `home/DailyPickCard.tsx:45`
- `home/PhotoCluster.tsx:34`
- `places/PlaceCard.tsx:69`
- `places/PlaceInfoHeader.tsx:49`
- `swipe/SwipeCard.tsx:161`

### 5.4 Dữ liệu địa điểm

- **`places/types.ts`:** `PhotoRef.driveFileId` đổi thành `storagePath: string`, JSDoc "Đường dẫn object trong bucket `place-photos`: `<user_id>/<place_id>/<photo_id>.<đuôi>`".
- **`places/placeRepository.ts`:**
  - Kiểu `photos` trong `PlaceRelationsRow` và chuỗi `PLACE_WITH_RELATIONS_COLUMNS` dùng `storage_path` thay `drive_file_id`.
  - Hàm map trả `storagePath: photo.storage_path`.
- **`places/placeService.ts`:** chỉ sửa JSDoc của `deletePlace`: "xoá từng ảnh trên Storage trước, rồi xoá dòng `places` (RLS + `on delete cascade` dọn các dòng con)".
- **`places/PlaceFormPage.tsx:308`:** câu hỏi xoá thành `` `Xoá "${current.name}"? Ảnh của địa điểm cũng sẽ bị xoá.` ``.
- **Test:** `places/placeDisplay.test.ts:6` và `categories/categoryRules.test.ts:18` đổi fixture `driveFileId: \`drive-${id}\`` thành `storagePath: \`u/p/${id}.jpg\``.

### 5.5 Trang và văn bản

- **`auth/LoginPage.tsx`:** xoá đoạn `<p className="wtg-caption">` "App sẽ xin quyền lưu ảnh vào một thư mục riêng trên Google Drive của bạn."
- **`settings/SettingsPage.tsx`:**
  - Xoá import và chỗ dùng `DriveReauthBanner`.
  - Xoá mục "Kết nối lại Google Drive".
  - Xoá import `signInWithGoogle`. Giữ `signOut`.
  - Nhóm "Tài khoản" còn dòng email.
- **`public/privacy.html`:**
  - Dòng meta: "Có hiệu lực từ <ngày EXECUTE>/12/2026".
  - Mục 2 đổi tiêu đề thành "2. Ảnh", gồm 2 ý:
    - Ảnh được nén trên máy của bạn (JPEG, cạnh dài tối đa 2560 px) rồi lưu trên máy chủ của ứng dụng (Supabase do chủ ứng dụng tự vận hành).
    - Ở phiên bản này chỉ tài khoản của bạn xem được ảnh của bạn.
  - Mục 3, danh sách dịch vụ: "Supabase do chủ ứng dụng tự vận hành (cơ sở dữ liệu, đăng nhập, ảnh), Tailscale (đường kết nối HTTPS tới máy chủ đó), Vercel (máy chủ API), GitHub Pages (trang web) và Google (đăng nhập)".
  - Mục 4: xoá ý về thư mục Drive; ý liên hệ xoá dữ liệu ghi "dữ liệu địa điểm và ảnh".
  - Đoạn tiếng Anh viết lại cùng nội dung, bỏ `drive.file`, refresh token và Drive.
  - Không đổi phần còn lại.

### 5.6 Phiên bản và môi trường

- `web/package.json`: `"version": "0.3.0"`.
- `web/package-lock.json`: sửa 2 chỗ `"version": "0.2.0"` của gói gốc (đầu file và `packages[""]`) thành `0.3.0`. Không chạy `npm install`.
- `web/.env.example`, dòng comment đầu: "Sao chép file này thành .env.local rồi điền giá trị thật (xem docs/SELFHOST.md mục 9)". Thêm comment mẫu `# VITE_SUPABASE_URL=https://<máy>.<tailnet>.ts.net`. 3 dòng biến giữ nguyên.

### 5.7 Kiểm thử web

**`features/auth/authBootstrap.test.ts`**
- `readStoredSession`: 5 trường hợp.
  - Phiên hợp lệ thì trả phiên.
  - JSON hỏng thì `null`.
  - Thiếu `access_token` thì `null`.
  - `getItem` ném lỗi thì `null`.
  - `storage` là `undefined` thì `null`.
- `hasAuthCodeInUrl`: `?code=abc` là `true`; `''` và `?error=x` là `false`.
- `initialAuthState`: có phiên và không có phiên.
- `applySessionResult`: 5 trường hợp.
  - Có phiên thì `signed_in`.
  - `new AuthRetryableFetchError('x', 0)` khi đang `signed_in` thì giữ nguyên.
  - Lỗi đó khi đang `loading` thì `signed_out`.
  - Lỗi khác thì `signed_out`.
  - `null` không lỗi thì `signed_out`.
- `applyAuthEvent`: 4 trường hợp.
  - Có phiên thì `signed_in`.
  - `SIGNED_OUT` thì `signed_out`.
  - `INITIAL_SESSION` với `null` thì giữ nguyên.
  - `TOKEN_REFRESHED` với `null` thì giữ nguyên.

**Các test khác:** `photoStorage.test.ts` (mục 5.3); `apiClient.test.ts` sửa theo mục 5.2; fixture theo mục 5.4.

Tổng số test sau đợt 1 phải bằng số cũ trừ số test bị xoá cộng số test mới. Claude in con số ở báo cáo EXECUTE.

---

## 6. Server (`server/`)

- **`wheretogo_api/errors.py`:**
  - Xoá `GoogleReauthRequiredError`, `InvalidRequestError`, `NotFoundError`. Sau khi xoá Drive, không còn nơi nào dùng 3 lớp này.
  - Docstring `UpstreamError`: "a call to Google Maps or another upstream service failed".
  - Xoá `import traceback`.
  - `unhandled_error_handler` log bằng `logger.error("unhandled_error", extra={"path": request.url.path}, exc_info=exc)`. Docstring ghi hàm được dùng ở cả middleware bắt lỗi lẫn exception handler.
- **`wheretogo_api/main.py`:**
  - Thứ tự đăng ký trong `create_app`:
    1. Middleware `@app.middleware("http")` tên `_unhandled_error_middleware`: `try: return await call_next(request)`, `except Exception as exc: return await unhandled_error_handler(request, exc)`.
    2. `CORSMiddleware` với `allow_methods=["GET", "POST", "OPTIONS"]`.
    3. `_request_id_middleware` (giữ nguyên).
  - Thay comment CORS cũ bằng giải thích: Starlette bọc middleware thêm sau cùng ra ngoài cùng, nên thứ tự chạy là request-id → CORS → bắt lỗi → route. Nhờ vậy lỗi 500 vẫn có header CORS và vẫn có log `request_completed`.
  - Giữ `add_exception_handler(Exception, unhandled_error_handler)` làm lớp cuối cho lỗi xảy ra ngoài middleware bắt lỗi.
  - Import `unhandled_error_handler` giữ nguyên.
- **`wheretogo_api/config.py`:**
  - Xoá `supabase_secret_key`, `google_client_id`, `google_client_secret`, `token_encryption_key`.
  - Xoá import `SecretStr` nếu không còn dùng.
  - Docstring `Settings` chỉ còn 4 thuộc tính.
- **`wheretogo_api/deps.py`:**
  - Chỉ giữ `get_http`.
  - Re-export `get_settings`, `get_verifier`; `__all__ = ["get_settings", "get_http", "get_verifier"]`.
  - Xoá `folder_cache` và import thừa.
- **`wheretogo_api/routes/__init__.py`:** `from . import health, maps`; chỉ `include_router` 2 router này.
- **`tests/conftest.py`:**
  - Xoá import `Fernet`, fixture `fernet_key` và 4 biến môi trường Supabase secret/Google/khoá mã hoá.
  - Fixture `app(monkeypatch)` chỉ đặt `SUPABASE_URL`, `ALLOWED_ORIGINS`, `LOG_LEVEL`.
- **`tests/test_routes.py`:**
  - Xoá `_FakeTokenService`, `_FakeDriveService`, 2 fixture tương ứng, import `get_drive_service`, `get_google_token_service`, `GoogleReauthRequiredError`, `NotFoundError`, `AccessToken`, `_VALID_FILE_ID`.
  - Xoá 10 test Google/Drive/ảnh (các hàm `test_` bắt đầu ở dòng 87–166 hiện tại).
  - Fixture `client(app, authenticated_user)` chỉ override `get_current_user`.
  - `test_protected_endpoint_without_auth_is_401` gọi `client.post("/api/maps/resolve", json={"url": "https://maps.app.goo.gl/x"})`.
  - Thêm `test_unhandled_error_returns_json_500_with_cors_and_log(app)`:
    1. `app.add_api_route("/api/test-boom", <hàm ném RuntimeError("boom")>)`.
    2. Gắn một `logging.Handler` thu bản ghi vào logger `wheretogo_api.errors`, vì `configure_logging` thay handler của root nên `caplog` không bắt được. Gỡ ra trong `finally`.
    3. Gọi `TestClient(app, raise_server_exceptions=False)` với header `Origin: _ALLOWED_ORIGIN`.
    4. Kiểm: status 500; body `{"code": "internal_error", "message": "Internal server error"}`; `access-control-allow-origin == _ALLOWED_ORIGIN`; có đúng một bản ghi message `unhandled_error` với `exc_info[0] is RuntimeError`.
- **`server/.env.example`:**
  - Xoá 4 dòng `SUPABASE_SECRET_KEY`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `TOKEN_ENCRYPTION_KEY`.
  - Giá trị mẫu `SUPABASE_URL=https://<máy>.<tailnet>.ts.net`.
  - Các dòng còn lại giữ nguyên.
- `pyproject.toml`, `vercel.json`, `app.py`, `auth.py`, `maps_links.py`, `routes/maps.py`, `routes/health.py`, `logging_setup.py`: không đổi.
- Issuer token: bản tự host đặt `GOTRUE_JWT_ISSUER = API_EXTERNAL_URL = https://<host>/auth/v1`, khớp `issuer=f"{base_url}/auth/v1"` trong `auth.py`. Không cần đổi code; vẫn kiểm ở GATE D.

---

## 7. Jobs: sao lưu cục bộ (`jobs/`)

**`wheretogo_jobs/local_backup.py`** (mới; chỉ dùng thư viện chuẩn Python 3.10+)
- **Docstring module:**
  - Sao lưu DB (`pg_dump` dạng custom trong container) và thư mục ảnh ra một thư mục riêng.
  - Giữ N bản mới nhất.
  - Chạy bằng `python3 -m wheretogo_jobs.local_backup` với thư mục làm việc `jobs/`.
- **Cấu hình:** `@dataclass(frozen=True) class BackupConfig` gồm:
  - `backup_root: Path`, `storage_dir: Path`
  - `db_container: str = "supabase-db"`, `db_user: str = "supabase_admin"`, `keep: int = 14`
- **Kiểu:** `CommandRunner = Callable[[list[str], BinaryIO], None]`. Bản mặc định `run_command` gọi `subprocess.run(args, stdout=output, check=True)`.
- **Hằng:** `BACKUP_NAME_FORMAT = "%Y-%m-%d_%H%M%S"`, `PARTIAL_SUFFIX = ".partial"`, `PROGRESS_EVERY_FILES = 500`.
- **Hàm thuần:**
  - `backup_dir_name(now: datetime) -> str`.
  - `select_expired(names: Iterable[str], keep: int) -> list[str]`: chỉ xét tên đúng mẫu `^\d{4}-\d{2}-\d{2}_\d{6}$`; sắp tăng dần; trả các tên cũ nhất vượt quá `keep`.
- **`dump_database(config, target: Path, runner)`:**
  - Chạy `docker exec <db_container> pg_dump -h 127.0.0.1 -U <db_user> -d postgres --format=custom`, ghi stdout vào `target`.
  - File rỗng thì ném `RuntimeError("pg_dump produced an empty file")`.
- **`copy_storage(source: Path, target: Path) -> tuple[int, int]`:**
  - `shutil.copytree` với `copy_function` bọc `shutil.copy2`, đếm số file và byte.
  - Log `backup_progress` mỗi 500 file.
  - Trả `(số file, số byte)`.
- **`run_backup(config, now, runner=run_command) -> Path`**, theo thứ tự:
  1. Tạo `backup_root` nếu chưa có.
  2. Xoá mọi thư mục `*.partial` còn sót (log `backup_partial_removed`).
  3. Tạo `<tên>.partial`, gọi `dump_database` (file `db.dump`) rồi `copy_storage` (thư mục `storage`).
  4. Ghi `manifest.json` (UTF-8, `indent=2`) gồm `created_at` (ISO), `db_dump_bytes`, `storage_files`, `storage_bytes`.
  5. Đổi tên bỏ `.partial`.
  6. Xoá các bản `select_expired` (log `backup_pruned` từng bản).
  7. Log `backup_done` và trả đường dẫn.
  - Lỗi ở bất kỳ bước nào: để exception bay ra, thư mục `.partial` giữ lại cho lần sau dọn.
- **`main(argv: Sequence[str] | None = None) -> int`:**
  - `argparse` với `--backup-root` (bắt buộc), `--storage-dir` (bắt buộc), `--db-container`, `--db-user`, `--keep` (`int`, tối thiểu 1).
  - `logging.basicConfig(level=INFO, format="%(asctime)s %(levelname)s %(message)s")`.
  - Gọi `run_backup(config, datetime.now())`.
  - Thành công trả 0. Lỗi thì `logger.exception("backup_failed")` và trả 1.
  - `if __name__ == "__main__": sys.exit(main())`.
- **Log:** dạng `"<sự_kiện> key=value ..."`, không có bí mật (không có mật khẩu, đường dẫn là công khai).

**`jobs/tests/test_local_backup.py`**
1. `select_expired` giữ đúng 2 bản mới nhất trong 4, bỏ qua tên lạ và tên `.partial`.
2. `run_backup` với runner giả (ghi `b"PGDMP-fake"`) và thư mục ảnh tạm (2 thư mục con, 3 file):
   - Có thư mục tên đúng `now`.
   - `db.dump` đúng nội dung, `storage` có đủ 3 file.
   - `manifest.json` đúng 3 con số.
   - Không còn `.partial`.
3. Runner ném `subprocess.CalledProcessError`: `run_backup` ném lại, không có thư mục tên chính thức.
4. Thư mục `.partial` cũ có sẵn bị xoá ở lần chạy sau.
5. `keep=2` với 3 bản cũ có sẵn: sau lần chạy còn đúng 2 bản mới nhất.
6. Runner ghi rỗng: ném `RuntimeError`.

**Sửa:**
- `jobs/tests/conftest.py`: giữ phần thêm `jobs/` vào `sys.path` và docstring; xoá import `Fernet` và fixture `fernet_key`.
- `jobs/requirements-dev.txt`: chỉ còn `pytest`.
- `wheretogo_jobs/__init__.py`: docstring "Sao lưu cục bộ cho bản tự host".

---

## 8. Thư mục `selfhost/` (chép sang laptop)

**`selfhost/docker-compose.localonly.yml`**
- Comment đầu: mục đích theo P11; cần Docker Compose từ 2.24.4 (cú pháp `!override`).
- `services.api-gw.ports: !override` gồm `127.0.0.1:8000:8000/tcp`.
- `services.supavisor.ports: !override` gồm `127.0.0.1:${POSTGRES_PORT}:5432` và `127.0.0.1:${POOLER_PROXY_PORT_TRANSACTION}:6543`.

**`selfhost/systemd/wheretogo-backup.service`**

| Mục | Khoá | Giá trị |
|---|---|---|
| `[Unit]` | `Description` | `WhereToGo: sao lưu DB và ảnh` |
| `[Unit]` | `Requires` | `docker.service` |
| `[Unit]` | `After` | `docker.service` |
| `[Service]` | `Type` | `oneshot` |
| `[Service]` | `WorkingDirectory` | `/home/vein/wheretogo/repo/jobs` |
| `[Service]` | `ExecStart` | `/usr/bin/python3 -m wheretogo_jobs.local_backup --backup-root /home/vein/wheretogo/backups --storage-dir /home/vein/wheretogo/supabase-project/volumes/storage` |

**`selfhost/systemd/wheretogo-backup.timer`**

| Mục | Khoá | Giá trị |
|---|---|---|
| `[Unit]` | `Description` | `WhereToGo: sao lưu mỗi ngày 03:00` |
| `[Timer]` | `OnCalendar` | `*-*-* 03:00:00` |
| `[Timer]` | `Persistent` | `true` |
| `[Install]` | `WantedBy` | `timers.target` |

---

## 9. CI/CD và cài đặt dịch vụ ngoài

**`.github/workflows/ci.yml`, job `jobs`:** bước cài đổi thành `pip install -r jobs/requirements-dev.txt`; bước `pytest -q jobs/tests` giữ nguyên. Job `web` và `server` không đổi.

**Xoá** `keepalive.yml`, `backup.yml`. Bản tự host không bị tạm dừng; sao lưu chạy trên laptop.

**`[USER]` ở GATE E (trước khi push):**
- **GitHub → Settings → Secrets and variables → Actions → Variables:**
  - `VITE_SUPABASE_URL=https://<host>`
  - `VITE_SUPABASE_PUBLISHABLE_KEY=<publishable>`
  - `VITE_API_BASE_URL` giữ nguyên.
- **Vercel → wheretogo-api → Settings → Environment Variables (Production):** `SUPABASE_URL=https://<host>`. Chưa xoá biến nào.

**`[USER]` ở GATE F (sau khi đã ổn):**
- Xoá 5 GitHub Secrets: `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `TOKEN_ENCRYPTION_KEY`.
- Xoá 4 biến Vercel: `SUPABASE_SECRET_KEY`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `TOKEN_ENCRYPTION_KEY`.

---

## 10. Tài liệu

### 10.1 `docs/SELFHOST.md` (mới, sổ tay chạy laptop, tiếng Việt)

Đầu file có:
- Quy ước `<host>` và `~/wheretogo`.
- Cảnh báo bảo mật: không gửi file `.env` cho ai, không dán giá trị bí mật vào chat.
- Lưu ý: mọi lệnh chạy trên laptop Ubuntu (trừ khi ghi "trên máy Windows").

Các mục, mỗi mục kèm lệnh chính xác và kết quả mong đợi:

1. **Thông tin máy.**
   - Lệnh in: `lsb_release -ds; uname -r; nproc; free -h; df -h ~; python3 --version; id`.
   - Gửi kết quả cho Claude.
2. **Không ngủ, không tắt khi gập máy (P22).**
   - `sudo systemctl mask sleep.target suspend.target hibernate.target hybrid-sleep.target`.
   - Tạo `/etc/systemd/logind.conf.d/wheretogo-lid.conf` bằng `printf '[Login]\nHandleLidSwitch=ignore\nHandleLidSwitchExternalPower=ignore\nHandleLidSwitchDocked=ignore\n' | sudo tee …`.
   - Ghi chú: có hiệu lực sau lần khởi động lại ở mục 10.
3. **Cài Docker.**
   - Theo trang chính thức "Install Docker Engine on Ubuntu", cách apt repository: https://docs.docker.com/engine/install/ubuntu/.
   - Rồi `sudo usermod -aG docker vein`, đăng xuất và đăng nhập lại.
   - Kiểm `docker run --rm hello-world`, `docker compose version` (phải từ 2.24.4).
   - Thêm `sudo apt install -y git`.
4. **Cài Tailscale.**
   - Trang https://tailscale.com/download/linux (lệnh cài một dòng của Tailscale), rồi `sudo tailscale up` và đăng nhập trong trình duyệt.
   - Ở https://login.tailscale.com/admin/dns bật MagicDNS và HTTPS Certificates.
   - Ghi lại `<host>` từ `tailscale status --self` và `tailscale dns status`.
   - Cài Tailscale trên máy Windows, đăng nhập cùng tài khoản (để mở Studio, P10).
5. **Cài Supabase (P19).**
   1. `mkdir -p ~/wheretogo && cd ~/wheretogo`.
   2. `git clone --depth 1 https://github.com/supabase/supabase`, ghi `git -C supabase rev-parse HEAD` vào mục Nhật ký.
   3. `mkdir supabase-project && cp -rf supabase/docker/* supabase-project && cp supabase/docker/.env.example supabase-project/.env`.
   4. `cd supabase-project`; `sh utils/generate-keys.sh` (nếu hỏi cập nhật `.env` thì chọn có); `sh utils/add-new-auth-keys.sh --update-env`.
   5. Sửa `.env` bằng `nano .env` theo bảng (giá trị bí mật do script tạo, KHÔNG sửa):

      | Biến | Giá trị |
      |---|---|
      | `SUPABASE_PUBLIC_URL` | `https://<host>` |
      | `API_EXTERNAL_URL` | `https://<host>/auth/v1` |
      | `SITE_URL` | theo P12 |
      | `ADDITIONAL_REDIRECT_URLS` | theo P12 |
      | `DISABLE_SIGNUP` | `true` |
      | `ENABLE_EMAIL_SIGNUP`, `ENABLE_PHONE_SIGNUP`, `ENABLE_ANONYMOUS_USERS` | `false` |
      | `DASHBOARD_USERNAME`, `DASHBOARD_PASSWORD` | user tự đặt, mật khẩu mạnh |
      | `GOOGLE_ENABLED` | `true` (bỏ dấu `#`) |
      | `GOOGLE_CLIENT_ID`, `GOOGLE_SECRET` | Client ID và Client secret Google hiện có (bỏ dấu `#`) |
      | `COMPOSE_FILE` | `docker-compose.yml:docker-compose.localonly.yml` |

   6. Trong `docker-compose.yml` (dịch vụ `auth`), bỏ dấu `#` ở 4 dòng `GOTRUE_EXTERNAL_GOOGLE_ENABLED`, `…_CLIENT_ID`, `…_SECRET`, `…_REDIRECT_URI`. KHÔNG bỏ `#` dòng `SKIP_NONCE_CHECK`.
   7. Chép `docker-compose.localonly.yml`:
      - Trên máy Windows: `scp selfhost/docker-compose.localonly.yml vein@10.10.0.42:~/wheretogo/supabase-project/`.
      - Hoặc mở file trên GitHub sau khi push rồi tạo bằng `nano`.
      - Ở GATE B chưa push, nên dùng `scp`.
   8. `sh run.sh start`.
   9. Cất một bản sao `.env` ra ngoài laptop (trình quản lý mật khẩu hoặc USB). Bản sao lưu hằng ngày không chứa file này.
   - **Kiểm:**
     - `docker compose ps`: mọi dịch vụ `running`/`healthy`.
     - `ss -tln | grep -E ':(8000|5432|6543) '`: chỉ thấy `127.0.0.1`.
     - `grep -c '^#GOTRUE_JWT_KEYS' docker-compose.yml`: phải ra 0.
6. **Mở ra Internet (P9, P10).**
   - `sudo tailscale funnel --bg --set-path=/auth/v1 http://127.0.0.1:8000/auth/v1`, tương tự cho `/rest/v1` và `/storage/v1`.
   - `sudo tailscale serve --bg --https=8443 http://127.0.0.1:8000`.
   - `tailscale funnel status`.
   - **Kiểm (chạy trên máy Windows, PowerShell, `curl.exe`):**

     | Lệnh | Mong đợi |
     |---|---|
     | `curl.exe -s https://<host>/auth/v1/.well-known/jwks.json` | JSON có `"keys"` và `"kty":"EC"` |
     | `curl.exe -s https://<host>/auth/v1/settings -H "apikey: <publishable>"` | `"google":true` và `"disable_signup":true` |
     | `curl.exe -s -o NUL -w "%{http_code}" https://<host>/rest/v1/places` | `401` |
     | `curl.exe -s -o NUL -w "%{http_code}" https://<host>/` | `404` (Studio không lộ ra Internet) |
     | `curl.exe -s -o NUL -w "%{http_code}" https://<host>:8443/` | `401` (Studio đòi mật khẩu, chỉ trong tailnet) |

   - **Cách dự phòng có sẵn:** nếu lệnh 1 ra 404, chạy `sudo tailscale funnel reset`, rồi 3 lệnh funnel với đích `http://127.0.0.1:8000` (bỏ phần đường dẫn ở cuối), rồi lại lệnh serve 8443, rồi kiểm lại cả 5. Vẫn sai thì dừng, gửi kết quả cho Claude.
7. **Google Cloud (P24).**
   - APIs & Services → Credentials → client "WhereToGo Web" → Authorized redirect URIs: THÊM `https://<host>/auth/v1/callback`, giữ URI cloud.
   - Google Auth Platform → Data Access: bỏ scope `…/auth/drive.file`, Save.
   - Console báo lỗi tên miền thì dừng, gửi ảnh chụp cho Claude.
8. **Chuyển dữ liệu từ cloud.**
   1. Cài Supabase CLI bản `.deb` mới nhất cho `linux_amd64` từ https://github.com/supabase/cli/releases (user tự tải và cài bằng `sudo apt install ./supabase_*_linux_amd64.deb`). Kiểm `supabase --version`.
   2. Ở cloud dashboard → Connect → Session pooler: chép URI, thay `[YOUR-PASSWORD]` bằng mật khẩu DB (ký tự đặc biệt phải mã hoá URL).
   3. Chạy PHẦN 0 của file kiểm tra trên cloud, lưu kết quả.
   4. `mkdir -m 700 -p ~/wheretogo/migration && cd ~/wheretogo/migration`; `read -rsp 'URI: ' OLD_DB_URL; echo` (nhập không hiện, không lưu lịch sử).
   5. Dump 3 lần:
      - `supabase db dump --db-url "$OLD_DB_URL" -f roles.sql --role-only`
      - `supabase db dump --db-url "$OLD_DB_URL" -f schema.sql`
      - `supabase db dump --db-url "$OLD_DB_URL" -f data.sql --use-copy --data-only --schema auth,public`
      - Nếu CLI báo không có cờ `--db-url`: dừng, gửi `supabase db dump --help` cho Claude.
   6. `unset OLD_DB_URL`.
   7. `docker cp ~/wheretogo/migration supabase-db:/tmp/`.
   8. `docker exec -it supabase-db psql -h 127.0.0.1 -U postgres -d postgres --single-transaction --variable ON_ERROR_STOP=1 --file /tmp/migration/roles.sql --file /tmp/migration/schema.sql --command 'SET session_replication_role = replica' --file /tmp/migration/data.sql`. Nếu hỏi mật khẩu thì nhập `POSTGRES_PASSWORD` trong `.env`.
   9. `docker exec supabase-db rm -rf /tmp/migration`.
   10. Chạy PHẦN 0 trong Studio (`https://<host>:8443` → SQL Editor), so với kết quả cloud.
   - Lỗi ở bước 8: toàn bộ được huỷ (single-transaction). KHÔNG sửa tay; gửi nguyên thông báo lỗi cho Claude.
9. **Ảnh và môi trường thử trên máy Windows.**
   - Thứ tự: PHẦN TRƯỚC → lưu kết quả vào `~/wheretogo/migration/photo-map.txt` → chạy migration → PHẦN SAU-1.
   - Ảnh cũ (P29): 9 ảnh cũ là ảnh thử, không chuyển. Xoá 9 dòng trên laptop bằng `delete from public.photos returning id, storage_path;` (mong đợi 9 dòng; bản gốc còn ở DB cloud, `data.sql`, Drive).
   - Rồi chạy PHẦN SAU-2 (mong đợi chỉ còn `file_mo_coi` = 0).
   - Cuối mục, cách đặt `web/.env.local` và `server/.env` cho GATE D (user tự sửa):
     - `web/.env.local`: `VITE_SUPABASE_URL=https://<host>`, `VITE_SUPABASE_PUBLISHABLE_KEY=<publishable>`, `VITE_API_BASE_URL=http://localhost:8000`.
     - `server/.env`: chỉ còn `SUPABASE_URL=https://<host>`, `ALLOWED_ORIGINS=http://localhost:5173`, `LOG_LEVEL=INFO`.
     - Chạy API: trong `server/`, `.venv\Scripts\python -m uvicorn app:app --port 8000`.
10. **Sao lưu (P21).**
    1. `git clone https://github.com/Bui-Tung-Hung/WhereToGo ~/wheretogo/repo` (sau khi đã push).
    2. `sudo cp ~/wheretogo/repo/selfhost/systemd/wheretogo-backup.* /etc/systemd/system/`.
    3. `sudo systemctl daemon-reload`; `sudo systemctl start wheretogo-backup.service`.
    4. `journalctl -u wheretogo-backup.service -n 30 --no-pager`: có `backup_done`.
    5. `sudo ls -la ~/wheretogo/backups/*/`.
    6. `sudo sh -c 'docker exec -i supabase-db pg_restore --list < "$(ls -d /home/vein/wheretogo/backups/2* | tail -1)/db.dump"' | head -20`: thấy danh sách đối tượng.
    7. `sudo systemctl enable --now wheretogo-backup.timer`; `systemctl list-timers wheretogo-backup.timer`.
    - Cập nhật code sao lưu về sau: `git -C ~/wheretogo/repo pull`.
11. **Khởi động lại.**
    - `sudo reboot`, KHÔNG đăng nhập, gập máy lại, đợi 3 phút.
    - Trên iPhone tắt Wi-Fi (dùng 4G), mở app.
    - Rồi đăng nhập laptop: `cd ~/wheretogo/supabase-project && docker compose ps`, `tailscale funnel status`.
12. **Vận hành hằng ngày.**
    - Xem trạng thái: `sh run.sh status`.
    - Xem log: `sh run.sh logs`.
    - Dừng hẳn: `sh run.sh stop` (khi bật lại thì `sh run.sh start`). Tắt máy bình thường thì KHÔNG cần lệnh gì: bật máy là tự chạy.
    - Sau khi tắt máy lâu, app trên iPhone vẫn mở được dữ liệu đã lưu tạm.
    - Nơi có bản sao lưu, cách xem lịch sao lưu.
13. **Nhật ký cài đặt.**
    - Bảng: ngày, việc, commit Supabase, `docker compose version`, `tailscale version`, ghi chú.
    - KHÔNG ghi bí mật vào bảng.

### 10.2 `docs/SETUP.md`
- Thêm một đoạn ngay dưới tiêu đề:
  - "Từ tháng 12/2026, WhereToGo chạy Supabase tự host trên laptop Ubuntu: làm theo [SELFHOST.md](SELFHOST.md).
  - File này giữ lại để tham khảo cách cài trên Supabase cloud.
  - Các phần về Google Drive, khoá mã hoá refresh token (bước 6), GitHub Secrets, `keepalive` và `backup` không còn dùng."
- Bước 5: thêm dòng 7 `supabase/migrations/20261208000100_photos_to_storage.sql` và dòng 8 `supabase/migrations/20261209000100_fix_place_photos_insert_policy.sql` (P30).
- Không sửa chỗ khác.

### 10.3 `README.md`
- Câu mở đầu: "ảnh gốc" thành "ảnh".
- Bảng Kiến trúc:

  | Thành phần | Công nghệ | Nơi chạy |
  |---|---|---|
  | API | (giữ) | Vercel (region Singapore), chỉ còn đọc link Google Maps |
  | Dữ liệu, đăng nhập & ảnh | Supabase tự host (Postgres + Auth Google + Storage + imgproxy + RLS) | Laptop Ubuntu, ra Internet qua Tailscale Funnel |
  | Sao lưu (`jobs/`) | Python + systemd timer | Laptop Ubuntu |

  Hai dòng cũ "Dữ liệu & đăng nhập" và "Ảnh gốc & bản sao lưu" bỏ.
- Cây thư mục:
  - Thêm `├─ selfhost/        file cấu hình cho laptop (Docker, systemd)`.
  - Dòng `jobs/` thành `job sao lưu cục bộ (chạy trên laptop)`.
  - Dòng `server/` giữ.
- Lệnh: "Jobs: `pytest -q jobs/tests` (cài `jobs/requirements-dev.txt` trước)."
- Tài liệu: thêm `docs/SELFHOST.md` (sổ tay chạy laptop) và `docs/PLAN-SELFHOST-1.md` (kế hoạch đợt 1).

---

## 11. Kiểm thử và xác nhận

| Lớp | Cách kiểm | Ai |
|---|---|---|
| Web | `npm run lint`, `npm run typecheck`, `npm run test`, `npm run build`, `npm run check:size` trong `web/` đều đạt | Claude |
| Server | Trong `server/` (venv): `ruff check .`, `ruff format --check .`, `pytest -q` đều đạt | Claude |
| Jobs | `pytest -q jobs/tests` đạt | Claude |
| Không còn dấu vết Drive | `git grep -n -i "drive"` trong `web/src`, `server`, `jobs`, `.github` không còn kết quả | Claude |
| Laptop | Các lệnh kiểm ở SELFHOST.md mục 1–6 | GATE B |
| Dữ liệu | PHẦN 0 khớp, PHẦN SAU-1 và SAU-2 đúng mong đợi | GATE C |
| Chạy thật trên máy tính | Dev server trỏ tới laptop (mục 12, GATE D) | Claude + user |
| Chạy thật trên iPhone | GATE E | User |
| Sao lưu và khởi động lại | GATE F | User |

---

## 12. Rủi ro

| Rủi ro | Cách xử lý |
|---|---|
| Tailscale cắt hoặc không cắt tiền tố đường dẫn khác dự đoán | Lệnh kiểm jwks ở GATE B; có sẵn cách dự phòng (SELFHOST mục 6) |
| Google không nhận redirect URI `*.ts.net` | GATE B mục 7 dừng lại; quay về PLAN (phương án: tên miền miễn phí + Cloudflare Tunnel) |
| Restore lỗi do cloud khác phiên bản (Postgres hay Auth) | `--single-transaction` nên không hỏng gì; gửi lỗi, quay về PLAN để thêm bước dọn cụ thể |
| `postgres` không đủ quyền tạo policy trên `storage.objects` khi chạy migration | Migration nằm trong `begin/commit` nên không chạy dở; quay về PLAN (chạy bằng `supabase_admin`) |
| Token đăng nhập ký HS256 thay vì ES256 | GATE D kiểm header token; API từ chối thì quay về PLAN |
| Envoy không trả CORS cho `github.io` hoặc `localhost:5173` | GATE D/E phát hiện; quay về PLAN |
| `pg_dump -U supabase_admin` bị từ chối trong container | GATE F (journal); quay về PLAN (đổi `db_user` hoặc thêm mật khẩu qua biến môi trường) |
| Băng thông Funnel giới hạn mà không công bố | Ảnh đã nén và có cache; theo dõi khi dùng |
| Laptop tắt hoặc mất mạng | App vẫn mở dữ liệu đã lưu tạm (sửa P15); ảnh chưa xem sẽ hiện biểu tượng lỗi |
| Hỏng ổ laptop làm mất cả DB lẫn bản sao lưu (cùng ổ) | Đã biết, chấp nhận tạm thời theo quyết định H; sao lưu ra máy khác để sau |
| User thêm dữ liệu trên app cũ sau lúc dump | Dặn ở GATE C; nếu lỡ thì làm lại GATE C từ bước dump (DB laptop được dựng lại từ đầu) |
| File `.env` của Supabase lộ | Chỉ nằm trên laptop; Claude không đọc; SELFHOST.md có cảnh báo |
| Mất file `.env` của Supabase (bản sao lưu chỉ gồm DB và ảnh, không gồm `.env`) | SELFHOST.md mục 5 bước 9: user tự cất một bản `.env` vào trình quản lý mật khẩu hoặc USB |
| Vercel bỏ qua build vì `Ignored Build Step` chỉ so commit cuối với commit trước | Đợt 1 commit thành MỘT commit (bước 34); bước 53 kiểm Vercel có deploy mới, nếu không thì user Create Deployment từ commit cuối có sửa `server/`, rồi Promote to Production (P31) |

---

## IMPLEMENTATION CHECKLIST

**A. Cơ sở dữ liệu (chỉ viết file, chưa chạy)**
1. Tạo `supabase/migrations/20261208000100_photos_to_storage.sql` theo mục 3.1.
2. Tạo `supabase/checks/20261208000100_verify.sql` theo mục 3.2.

**B. Web: đăng nhập và màn hình đen**
3. Sửa `web/src/lib/supabaseClient.ts` (mục 5.1).
4. Tạo `web/src/features/auth/authBootstrap.ts` và `authBootstrap.test.ts` (mục 5.1, 5.7).
5. Sửa `web/src/features/auth/AuthProvider.tsx` (mục 5.1).
6. Sửa `web/src/features/auth/authService.ts` (mục 5.1).
7. Sửa `web/src/main.tsx` (mục 5.1).

**C. Web: lỗi, API client, ảnh**
8. Sửa `web/src/lib/errors.ts` (mục 5.2).
9. Sửa `web/src/lib/apiClient.ts` và `apiClient.test.ts` (mục 5.2).
10. Sửa `web/src/app/queryClient.ts` (mục 5.2).
11. Viết lại `web/src/features/photos/imageConversion.ts` (mục 5.3).
12. Tạo `web/src/features/photos/photoStorage.ts` và `photoStorage.test.ts` (mục 5.3).
13. Sửa `photoRepository.ts`, `photoService.ts`, `thumbnailCache.ts` (mục 5.3).
14. Sửa `AuthedImage.tsx`, `PhotoGallery.tsx` (mục 5.3).
15. Sửa 5 nơi dùng `AuthedImage`: `DailyPickCard.tsx`, `PhotoCluster.tsx`, `PlaceCard.tsx`, `PlaceInfoHeader.tsx`, `SwipeCard.tsx` (mục 5.3).
16. Sửa `places/types.ts`, `placeRepository.ts`, `placeService.ts` (JSDoc), `PlaceFormPage.tsx:308`, `placeDisplay.test.ts`, `categoryRules.test.ts` (mục 5.4).
17. Xoá thư mục `web/src/features/google/` (4 file).

**D. Web: trang, văn bản, phiên bản**
18. Sửa `LoginPage.tsx`, `SettingsPage.tsx` (mục 5.5).
19. Sửa `web/public/privacy.html` (mục 5.5).
20. Sửa `web/package.json`, `web/package-lock.json` (2 chỗ), `web/.env.example` (mục 5.6).
21. Trong `web/`: `npm run lint`, `npm run typecheck`, `npm run test`, `npm run build`, `npm run check:size` đều đạt; ghi số test.

**E. Server**
22. Sửa `server/wheretogo_api/errors.py`, `main.py` (mục 6).
23. Sửa `config.py`, `deps.py`, `routes/__init__.py`; xoá 3 route và 4 module Google/Drive (mục 4.3).
24. Sửa `server/tests/conftest.py`, `test_routes.py`; xoá 3 file test (mục 6).
25. Sửa `server/.env.example` (mục 6).
26. Trong `server/` (venv): `ruff check .`, `ruff format --check .`, `pytest -q` đều đạt.

**F. Jobs, selfhost, CI, tài liệu**
27. Tạo `jobs/wheretogo_jobs/local_backup.py` và `jobs/tests/test_local_backup.py`; xoá 4 module và 3 test cũ; sửa `jobs/tests/conftest.py`, `jobs/requirements-dev.txt`, `jobs/wheretogo_jobs/__init__.py` (mục 7).
28. `pytest -q jobs/tests` đạt (cài `pytest` vào venv của server nếu chưa có).
29. Tạo 3 file trong `selfhost/` (mục 8).
30. Sửa `.github/workflows/ci.yml`; xoá `keepalive.yml`, `backup.yml` (mục 9).
31. Tạo `docs/SELFHOST.md` (mục 10.1); sửa `docs/SETUP.md` (mục 10.2), `README.md` (mục 10.3).
32. `git grep -n -i "drive"` trong `web/src`, `server`, `jobs`, `.github`: không còn kết quả (trừ chữ khác nghĩa, nếu có thì liệt kê và giải thích).
33. Quét bí mật trong mọi file đã đổi (đặc biệt `*.example`), rồi `git add` đúng các đường dẫn ở mục 4 (kể cả file xoá và `docs/PLAN-SELFHOST-1.md`; KHÔNG gồm `.claude/`, `.playwright-mcp/`, `img/`, `stitch_web_page_builder.zip`, `docs/UI-AUDIT-2026-10-21.md`). Báo danh sách file và gợi ý message commit.
34. `[USER]` Commit tất cả thành MỘT commit (để Vercel thấy thay đổi trong `server/` ở commit cuối). **KHÔNG push** cho tới bước 52.

**G. Laptop (GATE B)**
35. `[USER]` (Tuỳ chọn, để Claude tự kiểm thay cho việc dán kết quả) Trên máy Windows chạy `type $env:USERPROFILE\.ssh\id_ed25519.pub | ssh vein@10.10.0.42 "mkdir -p ~/.ssh && cat >> ~/.ssh/authorized_keys && chmod 700 ~/.ssh && chmod 600 ~/.ssh/authorized_keys"` (tự nhập mật khẩu của `vein` một lần). Claude chỉ dùng SSH để đọc và chạy lệnh kiểm, không sửa gì trên laptop, không đọc `.env`.
36. `[USER]` SELFHOST.md mục 1–4 (thông tin máy, không ngủ, Docker, Tailscale, `<host>`).
37. `[USER]` SELFHOST.md mục 5 (cài Supabase, `.env`, Google, cổng 127.0.0.1, chạy).
38. `[USER]` SELFHOST.md mục 6 (Funnel, Serve, 5 lệnh kiểm).
39. `[USER]` SELFHOST.md mục 7 (Google Cloud).
40. `[GATE B]` User gửi kết quả mục 1, 5 (phần kiểm), 6 (5 lệnh), 7. Claude đối chiếu: Ubuntu, Compose từ 2.24.4, mọi dịch vụ chạy, cổng chỉ ở 127.0.0.1, jwks có khoá EC, `google:true`, `disable_signup:true`, 401/404/401 đúng. Sai chỗ nào thì dừng; ngoài cách dự phòng đã ghi thì quay về PLAN.

**H. Chuyển dữ liệu (GATE C)**
41. `[USER]` Từ bước này tới hết bước 54, không thêm hay sửa dữ liệu trên app.
42. `[USER]` SELFHOST.md mục 8 (CLI, PHẦN 0 trên cloud, dump, restore, PHẦN 0 trên laptop).
43. `[USER]` Chạy PHẦN TRƯỚC trên Studio laptop, gửi bảng cho Claude, lưu vào `~/wheretogo/migration/photo-map.txt`.
44. `[USER]` Chạy migration `20261208000100_photos_to_storage.sql` trong Studio laptop (đúng một lần), rồi `20261209000100_fix_place_photos_insert_policy.sql` (P30), rồi PHẦN SAU-1.
45. `[USER]` Xoá 9 dòng ảnh thử trong Studio (`delete from public.photos returning id, storage_path;`, mong đợi 9 dòng), rồi chạy PHẦN SAU-2 (P29, SELFHOST.md mục 9).
46. `[GATE C]` Claude đối chiếu: PHẦN 0 cloud = laptop; PHẦN TRƯỚC 9 dòng; SAU-1 đúng 5 mục; lệnh xoá trả 9 dòng; SAU-2 chỉ còn `file_mo_coi = 0`; kiểm qua SSH `photos` còn 0 dòng.

**I. Thử trên máy tính (GATE D)**
47. `[USER]` Sửa `web/.env.local` và `server/.env` theo SELFHOST.md mục 9; chạy API local trong terminal riêng.
48. Claude chạy `web-dev` (cổng 5173) trong Browser pane. `[USER]` tự đăng nhập Google trong pane (Claude không nhập thông tin đăng nhập).
49. Claude kiểm trên pane:
    - Trang chủ hiện 3 quán.
    - Thẻ quán không còn ảnh cũ (P29), console không có lỗi tải ảnh.
    - Header token trong localStorage `wtg-auth` có `alg` = `ES256` (chỉ giải mã và in phần header, không in token).
    - Dán link Maps rút gọn đọc được (API local).
    - Cài đặt không còn mục Drive.
    - Console không lỗi.
50. `[USER]` Trên pane: tạo 1 quán thử kèm 1 ảnh, mở xem ảnh, xoá ảnh, thêm lại 1 ảnh, rồi xoá cả quán. Claude kiểm bằng PHẦN SAU-2 (do user chạy): sau khi xoá quán không còn dòng và file của quán thử, `file_mo_coi = 0`.
51. `[GATE D]` Claude báo kết quả bước 49–50 kèm ảnh chụp màn hình. Lỗi thì sửa nếu nằm trong kế hoạch, còn lại quay về PLAN.

**J. Chuyển hẳn (GATE E)**
52. `[USER]` Đổi GitHub Variables và Vercel `SUPABASE_URL` (mục 9), rồi push `main`.
53. Claude kiểm:
    - CI xanh, `deploy-web` xanh (`gh run list`).
    - Vercel có bản deploy mới từ commit vừa push (user xem tab Deployments). Không có thì user Create Deployment từ commit cuối có sửa `server/`, rồi Promote to Production (P31).
    - `https://wheretogo-api.vercel.app/api/health` trả `ok`.
    - Mở `https://bui-tung-hung.github.io/WhereToGo/` trong Browser pane: trang Đăng nhập hiện, console không lỗi, bundle trỏ tới `<host>`.
54. `[GATE E]` `[USER]` Trên iPhone (app đã cài):
    1. Đăng nhập lại.
    2. Trang chủ, ảnh, vuốt thẻ, chi tiết quán.
    3. Thêm quán thử có ảnh chụp bằng camera (HEIC), rồi xoá.
    4. Dán link Maps.
    5. Bật chế độ máy bay và tắt Wi-Fi, đóng hẳn app, mở lại: vào trang chủ trong khoảng 2 giây với banner offline, KHÔNG có màn hình đen và KHÔNG bị đưa ra trang Đăng nhập.
    6. Bật mạng lại: dữ liệu tải lại, không phải đăng nhập.
    7. Báo kết quả từng mục.

**K. Sao lưu, khởi động lại, dọn dẹp (GATE F)**
55. `[USER]` SELFHOST.md mục 10 (clone repo, cài timer, chạy thử, kiểm `pg_restore --list`).
56. `[USER]` SELFHOST.md mục 11 (khởi động lại không đăng nhập, thử iPhone bằng 4G).
57. `[GATE F]` User gửi journal sao lưu, `ls` thư mục sao lưu, 20 dòng `pg_restore --list`, `docker compose ps` và `tailscale funnel status` sau khởi động lại, kết quả thử iPhone. Claude đối chiếu.
58. `[USER]` Xoá 5 GitHub Secrets và 4 biến Vercel cũ (mục 9).
59. Claude cập nhật SELFHOST.md mục Nhật ký (ngày, commit Supabase, các phiên bản user đã gửi) và ghi "Đợt 1 xong" vào đầu file kế hoạch này; `git add` 2 file. `[USER]` commit và push.

## 13. Sau REVIEW (2026-12-09)

### 13.1 Lệch đã chấp nhận

User chấp nhận cả 14 lệch nhỏ mà REVIEW báo; không lệch nào làm hỏng chức năng.

1. `supabase/checks/20261208000100_verify.sql`: giá trị cột `muc` có thêm chữ "(mong đợi …)", ví dụ `file_mo_coi (mong đợi 0)`; kế hoạch ghi đúng tên `bucket`, `policy_anh`, …, `file_mo_coi`.
2. `server/wheretogo_api/config.py`: ví dụ trong docstring `supabase_url` đổi thành `https://<host>.ts.net`.
3. `docs/SELFHOST.md` mục 2: thêm lệnh `sudo mkdir -p /etc/systemd/logind.conf.d`; ghi "khởi động lại ở mục 11" (mục 10.1 của kế hoạch ghi nhầm "mục 10").
4. `docs/SELFHOST.md` mục 6, 8, 12: thêm câu dặn mở link bật Funnel ở lần chạy đầu, câu "cảnh báo `--db-url is deprecated` là bình thường", và chi tiết sao lưu (chủ sở hữu root, giữ 14 bản, laptop tắt thì không tải được dữ liệu mới).
5. `docs/SETUP.md`: đoạn mở đầu viết thành khối trích dẫn, câu đầu in đậm.
6. `docs/SELFHOST.md` mục 13 (bước 59): phiên bản Compose và Tailscale do Claude đọc qua SSH, không phải do user gửi; giá trị trùng với lúc GATE B.
7. Bước 42 (GATE C): Claude chạy PHẦN 0 trên laptop qua SSH thay vì user chạy trong Studio.
8. Bước 53: dùng curl tới GitHub API công khai thay cho `gh run list` (máy Windows không cài `gh`).
9. P32 bước 4: lần kiểm thứ hai (sau khi xoá thư mục rỗng) do Claude chạy qua SSH thay vì user chạy SAU-2.
10. P32 bước 1–2 (sửa mạng và kiểm mạng) bỏ qua vì user không dời được laptop, không cắm được dây mạng và chấp nhận mạng yếu.
11. P32 bước 3: xoá thêm thư mục rỗng có `.emptyFolderPlaceholder` do Studio tự tạo.
12. Bước 54: Claude dặn "bấm vào ảnh để xem to" trong khi app không có tính năng phóng to (kế hoạch chỉ ghi "ảnh").
13. Bước 41 và 54: 2 ảnh thử được thêm vào quán thật Cơm Niêu Ngọc Lâm thay vì quán thử; cả 2 đã xoá, dữ liệu quán giống bản dump gốc, chỉ `updated_at` đổi.
14. Bước 47 và 52: 2 lỗi tạm đã sửa: lần đăng nhập đầu ở GATE D đi vào cloud vì `web/.env.local` chưa đổi; Variable `VITE_API_BASE_URL` bị đổi nhầm sang laptop rồi trả lại trước khi push.

### 13.2 P33: dọn file ảnh mồ côi

**Vấn đề.** Khi iPhone không nhận được câu trả lời của lần tải ảnh lên (P32), file đã nằm trên laptop nhưng app báo lỗi và không tạo dòng `photos`. `addPhotos` chỉ xoá file khi bước lưu dòng ảnh lỗi, nên file kiểu này nằm lại mãi.

**Quyết định.**

| Mã | Nội dung |
|---|---|
| Q1 | File mồ côi: file trong bucket `place-photos`, nằm trong thư mục của user đang đăng nhập, không có dòng `photos` nào có `storage_path` trùng tên file, tạo cách đây hơn 1 giờ |
| Q2 | Ngưỡng 1 giờ: từ lúc tải file lên đến lúc lưu dòng ảnh chỉ vài giây; 1 giờ đủ để không xoá nhầm file đang tải dở, kể cả khi dùng 2 máy cùng lúc |
| Q3 | Dọn mỗi lần mở app, ngay khi biết đã đăng nhập, cùng chỗ tạo nhãn và nhóm mặc định (đúng 1 lần mỗi lần mở); chạy nền, không chặn màn hình |
| Q4 | Tìm bằng hàm SQL `public.list_orphan_photo_paths()`, `security invoker` (RLS của `storage.objects` và `photos` vẫn áp dụng); chỉ `authenticated` được gọi |
| Q5 | Xoá bằng `remove` của Storage API (policy `place_photos_delete_own`); không xoá thẳng trong `storage.objects` vì file trên đĩa vẫn còn |
| Q6 | Mỗi lần tối đa 100 file, cũ nhất trước; còn thì lần mở sau xoá tiếp |
| Q7 | Dọn lỗi (offline, mạng yếu, RPC lỗi): chỉ ghi log `warn`, không báo user; lần mở sau thử lại |
| Q8 | Không đổi luồng `addPhotos`: khi mất câu trả lời, app vẫn báo ảnh lỗi; file cũ được dọn ở lần mở app sau |
| Q9 | Phiên bản web `0.3.0` → `0.3.1` để thấy trong Cài đặt là bản mới đã lên |

**File đổi.**

- Mới: `supabase/migrations/20261209000200_list_orphan_photo_paths.sql`.
- Web:
  - `web/src/features/photos/photoStorage.ts`: thêm `removePhotoObjects`; `removePhotoObject` gọi lại hàm này.
  - `web/src/features/photos/photoRepository.ts`: thêm `listOrphanPhotoPaths`.
  - `web/src/features/photos/photoService.ts`: thêm `cleanupOrphanPhotos`, thêm 1 gạch đầu dòng vào JSDoc của `addPhotos`.
  - `web/src/features/auth/AuthProvider.tsx`: gọi `cleanupOrphanPhotos` trong effect chạy một lần sau khi đăng nhập; đổi tên ref thành `hasRunSignedInTasksRef`.
  - `web/package.json`, `web/package-lock.json`: `0.3.1`.
- Tài liệu: `docs/SETUP.md` (bước 5, dòng 9), `docs/SELFHOST.md` (mục 9, 12, 13), file kế hoạch này (dòng 3, P33, mục 13).

**Kết quả kiểm (2026-12-09).**

- Bước 9: user chạy migration trong Studio, kết quả "Success. No rows returned".
- GATE P33-A đạt:
  - Hàm có `prosecdef = f`, `provolatile = s`, `proconfig = {search_path=public}`, trả `text[]`; `anon` không được gọi, `authenticated` được gọi.
  - Thử 4 file O1–O4 trong một giao dịch kết thúc bằng ROLLBACK: hàm trả đúng `{O1}`. Sau ROLLBACK bucket còn 0 object, `photos` 0 dòng.
- Bước 11: bước 11 chỉ có 1 object, Studio không tạo `.emptyFolderPlaceholder`. File thử `e39a1e63-…/1.jpg` (46 458 byte) tải lên lúc 17:26:12 giờ VN. Kỳ vọng của bước 11 đã sửa ở PLAN, user duyệt.
- Bước 12 lệch: commit `1ce6475` lỡ kèm 17 file ngoài kế hoạch (user chạy `git add .`); đã quét, không có bí mật. Sau P33 đã bỏ theo dõi 16 file (`.claude/launch.json`, `.playwright-mcp/`, `img/`, `stitch_web_page_builder.zip`) và thêm vào `.gitignore`; giữ `docs/UI-AUDIT-2026-10-21.md`. Các file này vẫn còn trong lịch sử của `1ce6475`.
- Bước 13: commit `1ce6475`, ci và deploy-web đều xanh.
- GATE P33-B đạt:
  - User mở lại app trên iPhone, Cài đặt hiện `0.3.1`.
  - Log `supabase-envoy` lúc 15:47:53 UTC (22:47 giờ VN): `POST /rest/v1/rpc/list_orphan_photo_paths` 200 rồi `DELETE /storage/v1/object/place-photos` 200 trong cùng giây.
  - Bucket `place-photos` còn 0 object; `photos` vẫn 0 dòng.
