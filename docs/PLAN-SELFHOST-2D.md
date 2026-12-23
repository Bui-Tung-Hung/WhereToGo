# KẾ HOẠCH TỰ HOST — ĐỢT 2d: MỞ ĐĂNG KÝ CHO NGƯỜI LẠ

Ngày: 2026-12-23. Chế độ: **PLAN**. Chưa thực hiện cho tới khi user gõ `ENTER EXECUTE MODE`.

**Nguồn quyết định**
- Bảng "Không có trong 2c" của `docs/PLAN-SELFHOST-2C.md`: siết quyền mặc định, kiểm RLS bằng tài khoản mới, cấu hình đăng ký GoTrue trên laptop.
- Bảng "Không có trong 2b" của `docs/PLAN-SELFHOST-2B.md`: giới hạn mỗi người, chốt trước khi mở đăng ký.
- Quyết định cũ: người lạ đăng nhập Google thì tự thành `user`; quán user thêm tự vào hàng chờ duyệt (2026-12-08); mở đăng ký ở CUỐI đợt 2, sau khi kiểm RLS (2026-12-11).
- Trả lời ngày 2026-12-23:
  - Giới hạn **vừa phải**: mỗi 24 giờ 20 quán mới, 30 đề xuất, 100 lần sửa; tổng 300 ảnh mỗi người. Thay quyết định "không giới hạn" ngày 2026-12-08.
  - Chặn tài khoản bằng **nút trong app**.
  - Yêu cầu xoá tài khoản: chủ app **chạy file SQL** có sẵn. Quán đã duyệt được giữ lại, không gắn tên.
  - **Sửa luôn 3 lỗi nhỏ** của đợt 2c.

**Quy ước** (giống các kế hoạch trước)
- `[USER]` = bước chỉ user làm được.
- `[GATE]` = dừng, chờ user gửi kết quả để Claude đối chiếu.
- `P#` = mặc định kỹ thuật do kế hoạch này đặt; user duyệt cùng kế hoạch.

**Ký hiệu tài khoản**
- A = tài khoản chủ (admin).
- B = `ec57d1bc…` (manager, giữ nguyên).
- C = `b88010a2…` (user, tài khoản phụ của user).
- D = một tài khoản Google **chưa từng đăng nhập app**, user chuẩn bị trước GATE D.
- E = người dùng giả, chỉ tồn tại trong giao dịch ROLLBACK (mục 2.4).
- Id đầy đủ chỉ gửi trong chat, không ghi vào repo.

**Nguyên tắc code:** skill `code-design-principles`.
- Thư mục theo tính năng. Logic quyết định là hàm thuần có test.
- Dùng lại thứ đã có: `EmptyState` (có sẵn `action`), `useSetUserRole`, `ROLE_LABELS`, `ROLE_ORDER`, `assertOnline`, `assertNoError`, `unwrap`, `toUserMessage`, `QUERY_KEYS`.
- Không có thư viện mới.
- JSDoc tiếng Việt. Component viết `export function X(props: XProps): React.JSX.Element`. Tên test bằng tiếng Việt.

**Bảo mật khi làm**
- Claude không mở, không in file `.env*`, không gõ mật khẩu, không đăng nhập thay user.
- SSH chỉ để đọc và chạy lệnh kiểm. Phép thử ghi dữ liệu chỉ chạy trong một giao dịch kết thúc bằng ROLLBACK.
- File `.env` của Supabase trên laptop chỉ user sửa.

---

## 0. Phạm vi

### 0.1 Khảo sát ngày 2026-12-23: các chỗ hở phải đóng trước khi mở

| # | Hiện trạng | Hậu quả nếu mở ngay | Đóng ở |
|---|---|---|---|
| H1 | Không có giới hạn số quán, đề xuất, ảnh | Một người làm đầy hàng chờ, hoặc đầy ổ laptop. Mỗi ảnh còn nằm trong 14 bản sao lưu, nên 1 GB ảnh chiếm khoảng 15 GB ổ | P2, P3 |
| H2 | Database chỉ kiểm dạng khung của dữ liệu quán; phần còn lại do form web kiểm | Người gọi thẳng API gửi được link Maps giả (trang lừa đảo, `javascript:`), hoặc giờ mở cửa sai dạng làm hỏng trang của người duyệt. Đề xuất thiếu tên thì trang đề xuất không mở được, nên không từ chối được | P4 |
| H3 | Tên trong nhật ký và hàng chờ lấy từ `raw_user_meta_data`. GoTrue cho người dùng tự sửa trường này | Người lạ đặt tên giống chủ app để giả danh | P5 |
| H4 | Không có cách chặn một tài khoản | Không dừng được người phá | P6 |
| H5 | `anon` có đủ quyền trên 8 bảng; `authenticated` có `TRUNCATE`, `REFERENCES`, `TRIGGER` trên 8 bảng; quyền mặc định mở mọi bảng, hàm tạo sau này | Hiện RLS vẫn chặn. Nhưng chỉ cần một bảng mới quên bật RLS là lộ dữ liệu | P7 |
| H6 | Xoá người dùng trong Studio kéo theo mọi quán đã duyệt của họ, và đánh giá của người khác về các quán đó | Mất dữ liệu chung khi xử lý yêu cầu xoá tài khoản | P8 |
| H7 | Trang quyền riêng tư ghi "chỉ tài khoản của bạn đọc được". Trang đăng nhập ghi "Kho địa điểm của riêng bạn", không có link tới trang quyền riêng tư | Sai sự thật với người mới | P9, P10 |

Đã kiểm và **không** cần sửa: 21 policy, quyền của 26 hàm mà `authenticated` gọi được, đường đăng ký bằng email, điện thoại và ẩn danh (tắt sẵn bằng cấu hình riêng), API đọc link Maps trên Vercel (chỉ đi theo link của Google).

### 0.2 Có trong 2d

1. Một migration đóng H1–H6 (mục 2.1).
2. Hai file SQL để xử lý yêu cầu xoá tài khoản (mục 2.3).
3. Web 0.7.0: trang đăng nhập, trang quyền riêng tư, nút Chặn / Bỏ chặn, câu báo lỗi mới, 3 lỗi nhỏ của 2c.
4. Kiểm RLS bằng người dùng giả E, rồi bằng tài khoản Google mới D.
5. Bật đăng ký trên laptop, và cách tắt lại.
6. Tài liệu.

### 0.3 Hành vi sau 2d

| Ai | Thấy gì mới |
|---|---|
| Người lạ | Đăng nhập Google được ngay, vai trò "Người dùng". Xem kho chung, thêm quán (chờ duyệt), gửi đề xuất, có đánh giá và ghi chú riêng |
| User | Vượt giới hạn thì thấy "Bạn đã đạt giới hạn trong 24 giờ, hãy thử lại sau." |
| Người bị chặn | Mất quyền thêm, sửa, gửi đề xuất, tải ảnh ngay lập tức. Bị đăng xuất trong tối đa 1 giờ. Đăng nhập lại thì thấy "Tài khoản này đã bị chặn." |
| Manager | Không đổi, trừ các câu chữ |
| Admin | Trang "Người dùng": bấm một dòng ra bảng chọn "Đổi vai trò", "Chặn tài khoản" / "Bỏ chặn" |

### 0.4 Không có trong 2d

| Việc | Làm ở |
|---|---|
| Nút tự xoá tài khoản trong app | Sau, khi có nhiều người dùng |
| Từ chối hàng loạt mọi quán và đề xuất của một người bị chặn | Sau |
| Báo cho manager khi có việc chờ duyệt | Sau |
| Giới hạn số lần vuốt, số lần đi, số lần đọc | Sau (rủi ro ở mục 6) |
| Tải kho chung theo trang. API trả tối đa 1000 dòng mỗi lần, nên từ quán thứ 1001 danh sách sẽ thiếu | Sau, trước khi kho chung tới gần 1000 quán |
| Bị đăng xuất do hết phiên hoặc bị chặn thì cache trên máy chưa được xoá (chỉ nút "Đăng xuất" xoá). Có từ trước 2d | Sau |
| Bản sao lưu ảnh không trùng lặp (14 bản đầy đủ) | Sau |
| Y1: thanh trượt giá và giờ mở cửa | Đợt riêng |

---

## 1. Bảng mặc định kỹ thuật của 2d

| # | Hạng mục | Mặc định |
|---|---|---|
| P1 | Nơi đặt luật | Mọi giới hạn và phép kiểm nằm trong **database**. Web chỉ hiện câu báo. Lý do: người lạ gọi thẳng API được, không cần qua web |
| P2 | Giới hạn theo ngày | Đếm trong 24 giờ gần nhất, chỉ áp cho vai trò `user`: **20** `place_create`, **30** `proposal_submit`, **100** `place_update`. Đếm từ `audit_log`, vì mọi hàm ghi quán đều ghi đúng một dòng ở đó. Đặt bằng **một trigger `BEFORE INSERT` trên `audit_log`**: vượt thì báo lỗi, cả giao dịch bị huỷ. Nhờ vậy không phải viết lại 7 hàm ghi của 2b, và hàm ghi thêm sau này cũng tự được kiểm. Lỗi: `daily_limit_reached`, mã `PT429` (PostgREST trả HTTP 429). Hai yêu cầu gửi cùng lúc có thể vượt giới hạn vài đơn vị: chấp nhận |
| P3 | Giới hạn ảnh | **300 file** đang lưu mỗi người (vai trò `user`), tính cả file còn nằm trong phiên bản cũ. **5 GB** cho cả kho ảnh, áp cho mọi người, để kho ảnh cộng 14 bản sao lưu chiếm tối đa khoảng 75 GB trong 177 GB còn trống. **10 MB** mỗi file (đang là 25 MB): web nén ảnh trước khi tải nên không chạm tới. Kiểm trong `can_upload_place_photo`, tức là trước khi file được ghi |
| P4 | Kiểm dữ liệu quán | Hàm `assert_valid_place_payload` kiểm mọi trường, khớp `placeFormSchema` của web. Gọi từ `prepare_place_payload`, nên áp cho tạo quán, sửa quán và đề xuất sửa. Sai thì `invalid_payload` / 22023 ("Dữ liệu không hợp lệ."). Khôi phục bản cũ không qua đây: nội dung bản cũ đã được kiểm lúc ghi |
| P5 | Nguồn tên người | `audit_user_label` đọc tên từ `auth.identities.identity_data` (do Google cấp, người dùng không tự sửa được), thay cho `raw_user_meta_data`. Thứ tự: `full_name`, `name`, email, id. Tài khoản đã xoá: "Người dùng đã xoá". Cả 4 tài khoản hiện có đều có `full_name` ở nguồn mới, giống hệt nguồn cũ |
| P6 | Chặn tài khoản | **Một nguồn duy nhất:** cột `auth.users.banned_until` mà GoTrue đã dùng. Hàm `set_user_blocked` đặt `now() + 100 năm`, hoặc `null` để bỏ chặn. **Hiệu lực:** GoTrue từ chối đăng nhập và làm mới phiên; trigger của P2 và `can_upload_place_photo` từ chối ghi ngay. Phần đọc còn tối đa 1 giờ, tới khi token hết hạn. **Chỉ chặn được vai trò `user`**: manager, admin phải hạ vai trò trước; chủ không bao giờ bị chặn. Lỗi khi người bị chặn ghi: `user_blocked`, mã `PT403` (HTTP 403). Có nhật ký `user_block`, `user_unblock`. Quán và đề xuất đang chờ của người đó vẫn ở hàng chờ |
| P7 | Siết quyền | `anon`: thu hồi mọi quyền trên bảng, sequence, hàm của schema `public`. `authenticated`: thu hồi `TRUNCATE`, `REFERENCES`, `TRIGGER`, quyền trên sequence, `UPDATE` trên `swipe_events` (web không dùng), và quyền gọi 3 hàm trigger. Quyền mặc định của vai trò `postgres` trong `public`: bỏ `anon`, `authenticated`, để bảng và hàm mới phải cấp quyền rõ ràng. **Nguyên nhân có thể:** các migration cũ đã thu hồi quyền của `anon`, nhưng lần chuyển dữ liệu từ cloud tạo lại bảng với quyền mặc định của Supabase. Vì vậy khôi phục từ bản sao lưu xong phải kiểm lại (mục 4) |
| P8 | Xoá tài khoản | Hàm `erase_user_account`, chỉ chạy được trong Studio (không cấp quyền cho web). **Xoá hẳn:** đánh giá, ghi chú, lượt vuốt, lần đi, đề xuất, quán CHƯA duyệt, email, tên, thông tin Google, phiên đăng nhập, bản ghi đăng nhập của GoTrue. **Giữ lại:** quán đã duyệt và ảnh của nó, ghi người tạo là "Người dùng đã xoá". **Nhật ký:** giữ dòng, thay tên bằng "Người dùng đã xoá". Dòng `auth.users` được giữ dạng rỗng (như xoá mềm của GoTrue), vì xoá hẳn sẽ kéo theo quán (H6). Người đó đăng nhập lại thì thành tài khoản mới, trống. Chủ, admin, manager: hàm từ chối |
| P9 | Trang đăng nhập | Câu phụ: "Kho địa điểm chung để chọn chỗ ăn, chỗ chơi". Dưới nút Google: "Khi tiếp tục, bạn đồng ý với Chính sách quyền riêng tư." (4 chữ cuối là link). Manifest PWA dùng cùng câu phụ |
| P10 | Trang quyền riêng tư | Viết lại `web/public/privacy.html` theo mục 3.4. Mở trong cùng tab, có link "← Về WhereToGo" ở đầu trang (PWA trên iPhone không có nút quay lại của trình duyệt). Link ở trang đăng nhập và ở Cài đặt. **Liên hệ:** giữ GitHub Issues như hiện nay, không đưa email của chủ app lên trang |
| P11 | Mã tài khoản | Cài đặt → "Tài khoản" thêm dòng "Mã tài khoản" = 8 ký tự đầu của id. Người dùng gửi mã này khi yêu cầu xoá, không phải ghi email ở nơi công khai. Chủ app gửi email xác nhận tới địa chỉ của tài khoản trước khi xoá, vì mã không chứng minh được ai là chủ tài khoản |
| P12 | Câu báo đăng nhập | `signup_disabled`: "WhereToGo đang tạm đóng đăng ký tài khoản mới." `user_banned`: "Tài khoản này đã bị chặn. Hãy liên hệ người quản lý WhereToGo." |
| P13 | Bật đăng ký | Chỉ đổi `DISABLE_SIGNUP=false` trong `.env` của Supabase trên laptop rồi tạo lại dịch vụ `auth`. Email, điện thoại, ẩn danh vẫn tắt. **Tắt lại:** đặt `true`, chạy cùng lệnh. Tài khoản đã có không bị ảnh hưởng |
| P14 | Thứ tự | Siết database và đưa web 0.7.0 lên TRƯỚC, mở đăng ký SAU CÙNG |
| P15 | Tương thích | Một migration. Web 0.6.0 vẫn chạy được sau migration: `list_users` chỉ thêm một cột; dữ liệu mà form web gửi luôn qua được P4 |
| P16 | 3 lỗi của 2c | (a) Trang đề xuất: tải quán lỗi thì hiện khung lỗi có nút "Thử lại"; "Duyệt" chỉ hiện khi đã có phần so sánh. (b) Quán đã xoá: câu hỏi ghi "của một quán đã bị xoá" thay cho tên trống. (c) Trang phiên bản: phiên bản không thuộc quán trong địa chỉ thì báo không tìm thấy, không có nút khôi phục |
| P17 | Phiên bản web | `0.6.0` → `0.7.0` |
| P18 | Sao lưu | `[USER]` chạy sao lưu thủ công ngay trước migration |

---

## 2. Database

Áp dụng cho mọi hàm:
- `set search_path = public`. Mọi cột ghi rõ tên bảng hoặc bí danh (bài học P30).
- Lỗi tự báo: `raise exception '<mã chữ>' using errcode = '<mã>'`.
- Hàm nội bộ (không cho web gọi): `revoke execute … from public, anon, authenticated`.

### 2.1 Migration: `supabase/migrations/20261223000100_open_registration.sql`

Cả file nằm trong MỘT giao dịch (`begin` … `commit`), có chú thích tiếng Việt đầu file trỏ tới kế hoạch này.

**A. Tên người lấy từ Google (P5)**
- Định nghĩa lại `public.audit_user_label(p_user_id uuid)`, giữ kiểu trả, `language sql`, `stable`, `security definer`:
  - `p_user_id` rỗng → `'Hệ thống'`;
  - có trong `auth.users` với `deleted_at` khác rỗng → `'Người dùng đã xoá'`;
  - còn lại: lấy từ dòng `auth.identities` có `provider = 'google'` của người đó (nhiều dòng thì lấy dòng `last_sign_in_at` mới nhất): `full_name`, rồi `name` (đã cắt khoảng trắng, rỗng thì bỏ qua, tối đa 100 ký tự đầu); rồi `auth.users.email`; rồi id dạng chữ.

**B. Trạng thái bị chặn (P6)**
- Hàm nội bộ `public.is_blocked(p_user_id uuid) returns boolean`, `language sql`, `stable`, `security definer`: đúng khi `auth.users` có dòng với `banned_until > now()` hoặc `deleted_at` khác rỗng.

**C. Giới hạn theo ngày (P2)**
- Index `audit_log_actor_action_idx` trên `public.audit_log (actor_id, action, created_at desc)`.
- Hàm trigger nội bộ `public.enforce_contribution_limits()`, `plpgsql`, `security definer`, theo thứ tự:
  1. `new.actor_id` rỗng (chạy từ Studio) → cho qua;
  2. `is_blocked(new.actor_id)` → `user_blocked` / `PT403`;
  3. `user_roles` có dòng `manager` hoặc `admin` của người đó → cho qua;
  4. giới hạn theo `new.action`: `place_create` 20, `proposal_submit` 30, `place_update` 100, việc khác không giới hạn → cho qua;
  5. số dòng `audit_log` cùng `actor_id`, cùng `action`, `created_at > now() - interval '24 hours'` lớn hơn hoặc bằng giới hạn → `daily_limit_reached` / `PT429`.
- Trigger `audit_log_enforce_limits`, `before insert on public.audit_log for each row`.

**D. Giới hạn ảnh (P3)**
- Hàm nội bộ `public.photo_quota_available() returns boolean`, `language sql`, `stable`, `security definer`. Đúng khi cả hai đúng:
  - `has_role('manager')`, hoặc số dòng `storage.objects` của bucket `place-photos` có `name like auth.uid()::text || '/%'` nhỏ hơn 300;
  - tổng `metadata->>'size'` (không có thì tính 0) của mọi object trong bucket nhỏ hơn 5 368 709 120 byte.
- Định nghĩa lại `public.can_upload_place_photo(p_place_id text)`: giữ nguyên hai điều kiện hiện có (định dạng uuid; quán chưa tồn tại, hoặc còn thấy được và chưa xoá), thêm `not is_blocked(auth.uid())` và `photo_quota_available()`.
- `storage.buckets`, bucket `place-photos`: `file_size_limit = 10485760`.

**E. Kiểm dữ liệu quán (P4)**
- Hàm nội bộ `public.is_google_maps_url(p_url text) returns boolean`, `immutable`: khớp (không phân biệt hoa thường) `https://` + một trong các host `google.<tld>`, `www.google.<tld>`, `maps.google.<tld>` (tld 2–3 chữ, có thể thêm phần thứ hai 2–3 chữ), `maps.app.goo.gl`, `goo.gl`; ngay sau host phải là `/`, `?`, `#` hoặc hết chuỗi. Đã thử biểu thức này trên 9 quán hiện có: 7 link đạt, 2 quán không có link.
- Hàm nội bộ `public.is_valid_opening_hours(p_hours jsonb) returns boolean`, `immutable`, `plpgsql`:
  - `null` của SQL hoặc `null` của JSON → đúng;
  - phải là object có đủ và chỉ có 7 khoá `mon`…`sun`; mỗi khoá là mảng tối đa 3 phần tử; mỗi phần tử là object có `open` dạng `HH:MM` (00:00–23:59) và `close` cùng dạng hoặc `24:00`;
  - không kiểm khung giờ chồng nhau và phút chia hết cho 5: hai lỗi này không làm hỏng trang, và form web vẫn kiểm.
- Hàm nội bộ `public.assert_valid_place_payload(p_payload jsonb) returns void`, `immutable`, `plpgsql`. Sai bất kỳ mục nào → `invalid_payload` / 22023:

  | Trường | Phải là |
  |---|---|
  | Cả dữ liệu | Object JSON, dạng chữ không quá 65 536 byte |
  | `name` | Chuỗi, sau khi cắt khoảng trắng còn 1–200 ký tự |
  | `address`, `google_place_ref`, `story` | `null`/không có, hoặc chuỗi tối đa 500 / 300 / 5000 ký tự |
  | `google_maps_url` | `null`/không có, hoặc chuỗi tối đa 2000 ký tự và đạt `is_google_maps_url` |
  | `latitude`, `longitude` | Cùng `null`/không có, hoặc cùng là số trong −90…90 và −180…180 |
  | `price_min_vnd`, `price_max_vnd` | `null`/không có, hoặc số nguyên 0…2 147 483 647; có cả hai thì min ≤ max |
  | `opening_hours` | Đạt `is_valid_opening_hours` |
  | `category_ids`, `tag_ids` | Mảng tối đa 50 chuỗi dạng uuid |
  | `photos` | Mảng tối đa 20 object (phần chi tiết do `prepare_place_payload` kiểm như cũ) |

  Mỗi phép ép kiểu chỉ chạy sau khi đã kiểm kiểu JSON, để không báo nhầm lỗi 22P02.
- Định nghĩa lại `public.prepare_place_payload(uuid, jsonb)`: thay khối kiểm kiểu ở đầu hàm bằng lời gọi `assert_valid_place_payload`; phần còn lại chép nguyên, kể cả lỗi `too_many_photos` và `invalid_photo`.

**F. Chặn và danh sách người dùng (P6)**
- `audit_log_action_check`: bỏ rồi tạo lại, thêm `user_block`, `user_unblock`, `user_erase` vào 19 giá trị cũ.
- Hàm `public.set_user_blocked(p_user_id uuid, p_blocked boolean) returns void`, `plpgsql`, `security definer`:
  1. chưa đăng nhập hoặc không phải admin → `not_allowed` / 42501;
  2. `p_blocked` rỗng → `invalid_blocked` / 22023;
  3. không có người đó, hoặc `deleted_at` khác rỗng → `user_not_found` / P0002;
  4. `p_blocked` đúng mà người đó là chủ hoặc có dòng trong `user_roles` → `not_allowed` / 42501;
  5. trạng thái đã đúng như yêu cầu → thoát, không ghi nhật ký;
  6. cập nhật `banned_until`; ghi nhật ký `user_block` / `user_unblock`, `target_user_id` = người đó, câu: `<admin> chặn tài khoản của <tên>` / `<admin> bỏ chặn tài khoản của <tên>`.
- `public.list_users()`: `drop function` rồi tạo lại (đổi kiểu trả), thêm cột cuối `is_blocked boolean` = `banned_until > now()` (rỗng thì sai). Phần còn lại giữ nguyên.

**G. Xoá tài khoản (P8)**
- Hàm `public.erase_user_account(p_user_id uuid) returns table (file_path text)`, `plpgsql`, `security definer`:
  1. không có người đó, hoặc đã xoá → `user_not_found` / P0002; là chủ, hoặc có dòng trong `user_roles` → `not_allowed` / 42501;
  2. giữ tên hiện tại (`audit_user_label`) vào biến;
  3. xoá `swipe_events`, `visits`, `place_user_state`, `place_proposals` của người đó; xoá hẳn `places` của người đó có `review_status <> 'approved'` (kéo theo ảnh, phiên bản, đề xuất của quán);
  4. nhật ký: tắt trigger `audit_log_no_update_delete`, sửa rồi bật lại trong cùng giao dịch. Dòng người đó là người làm: thay `actor_name` ở đầu `summary`, đổi `actor_name`, bỏ khoá `note` khỏi `details`. Dòng người đó là `target_user_id`: trong `summary` thay `' của ' || tên` bằng `' của Người dùng đã xoá'`;
  5. xoá ở schema `auth`: `sessions`, `refresh_tokens`, `identities`, `one_time_tokens`, `mfa_factors`, `flow_state` của người đó, và `audit_log_entries` có `payload->>'actor_id'` là người đó (bảng này đang lưu email);
  6. `auth.users`: `email`, `phone`, `encrypted_password` = `null`; `raw_user_meta_data`, `raw_app_meta_data` = `{}`; `email_change`, `phone_change`, `confirmation_token`, `recovery_token` và các token đổi email, điện thoại = chuỗi rỗng; `deleted_at` = `now()`; `banned_until` = `now() + 100 năm`;
  7. ghi nhật ký `user_erase`, `target_user_id` = người đó, câu: `Hệ thống xoá tài khoản <8 ký tự đầu của id> theo yêu cầu`;
  8. trả đường dẫn các file trong thư mục của người đó mà `photo_path_in_use` là sai, để user xoá trong Studio (xoá file bằng SQL bị Storage chặn).
- `revoke execute` hàm này từ `public`, `anon`, `authenticated`, `service_role`.

**H. Siết quyền (P7)**
- `anon`: `revoke all` trên mọi bảng, mọi sequence. `revoke execute` trên mọi hàm của schema `public` từ cả vai trò `anon` lẫn `PUBLIC`: Postgres tự cấp quyền gọi cho `PUBLIC` khi tạo hàm, nên chỉ thu từ `anon` thì `anon` vẫn gọi được. Quyền riêng của `authenticated` không bị ảnh hưởng.
- `authenticated`: `revoke truncate, references, trigger` trên mọi bảng; `revoke all` trên mọi sequence; `revoke update on public.swipe_events`; `revoke execute` trên `apply_swipe_event_to_score()`, `set_place_review_status()`, `set_updated_at()` (thu cả từ `public`).
- `alter function public.set_updated_at() set search_path = public`.
- Quyền mặc định của vai trò `postgres`: trong schema `public` thu hồi quyền trên bảng, sequence, hàm từ `anon`, `authenticated`; và (không giới hạn schema) thu hồi `execute` trên hàm từ `public`. Không đụng quyền mặc định của `supabase_admin` (vai trò `postgres` không sửa được, và migration không tạo gì bằng vai trò đó).
- Sau cùng `grant execute` cho `authenticated` trên `set_user_blocked`, `list_users` (hàm vừa tạo lại nên mất quyền cũ). Ba hàm định nghĩa lại bằng `create or replace` (`audit_user_label`, `can_upload_place_photo`, `prepare_place_payload`) giữ quyền cũ.

### 2.2 File kiểm: `supabase/checks/20261223000100_verify.sql`

CHỈ ĐỌC, trình bày như file kiểm 2c: mỗi phần là MỘT câu select, cột `muc | so_luong`, ghi "(mong đợi …)" trong tên mục. Ở GATE A, Claude tách mỗi phần thành một file đánh số trong scratchpad để user chép cả file. Số dữ liệu đọc ngày 2026-12-23; user dùng app sau ngày này thì có thể khác, Claude đối chiếu lại qua SSH.

| Mục | TRƯỚC | SAU |
|---|---|---|
| `anon_quyen_bang` (số cặp bảng–quyền trong 7 quyền) | 56 | 0 |
| `authenticated_quyen_bang` | 51 | 26 |
| `authenticated_quyen_thua` (`TRUNCATE`, `REFERENCES`, `TRIGGER`) | 24 | 0 |
| `quyen_sequence` (`anon` và `authenticated` có `USAGE`) | 2 | 0 |
| `anon_goi_ham` | 3 | 0 |
| `authenticated_goi_ham` | 26 | 24 |
| `quyen_mac_dinh` (mục của `anon`, `authenticated` trong quyền mặc định của `postgres` ở `public`) | 24 | 0 |
| `tong_ham` (hàm trong `public`) | 35 | 43 |
| `trigger_gioi_han` | 0 | 1 |
| `bang_chua_bat_rls` | 0 | 0 |
| `policy_public`, `policy_storage` | 18, 3 | 18, 3 |
| `gioi_han_file_byte` | 26214400 | 10485760 |
| `quan`, `quan_da_xoa` | 9, 2 | Không đổi |
| `phien_ban`, `de_xuat`, `nhat_ky` | 15, 4, 29 | Không đổi |
| `anh`, `nguoi_dung`, `vai_tro` | 3, 4, 2 | Không đổi |

`PHẦN SAU` cũng là phần chạy lại sau mỗi lần khôi phục từ bản sao lưu (P7).

### 2.3 File xử lý yêu cầu xoá tài khoản: `supabase/ops/erase_account/`

Thư mục mới. Mỗi file là một bước trong Studio, có chú thích đầu file: làm gì, sửa chỗ nào, mong đợi gì.

- **`1_xem_truoc.sql`** (chỉ đọc). User thay một chỗ: email hoặc mã tài khoản 8 ký tự. Trả một dòng: id, tên, email, vai trò, số quán đã duyệt (giữ lại), số quán chưa duyệt (xoá hẳn), số đề xuất, số đánh giá, số lượt vuốt, số lần đi, số file ảnh. Ra 0 dòng hoặc nhiều hơn 1 dòng thì dừng.
- **`2_xoa.sql`**. User dán id đầy đủ từ file 1. Gọi `erase_user_account`. Trả danh sách file ảnh phải xoá. Chú thích ghi rõ: không hoàn tác được (chỉ còn trong bản sao lưu 14 ngày); xoá các file đó ở Studio → Storage → `place-photos`.

### 2.4 Thử bằng giao dịch ROLLBACK (Claude, qua SSH, sau PHẦN SAU)

- Kịch bản viết trong scratchpad, không đưa vào repo. Mỗi phép thử là một giao dịch riêng, kết thúc bằng ROLLBACK.
- Người lạ giả lập **E**: tạo dòng `auth.users` và `auth.identities` ngay trong giao dịch, rồi `set local role authenticated` và `request.jwt.claims` với `sub` là id của E.

| # | Ai | Thử | Mong đợi |
|---|---|---|---|
| T1 | E | Đọc cả 13 bảng | `places` chỉ có quán đã duyệt chưa xoá (7); nhóm, nhãn đọc được; `audit_log`, `place_versions`, `place_proposals`, `place_user_state`, `visits`, `swipe_events` 0 dòng; `user_roles`, `app_owner` báo 42501 |
| T2 | E | Ghi thẳng vào `places`, `photos`, `place_categories`, `place_tags`, `audit_log`, `place_versions`, `place_proposals`, `user_roles`; thêm, sửa, xoá nhóm và nhãn | Báo 42501, hoặc 0 dòng bị đổi |
| T3 | E | Gọi 10 hàm của manager/admin: duyệt, từ chối quán; duyệt, từ chối đề xuất; khôi phục bản, khôi phục quán; đổi vai trò; chặn; `list_users`; `list_user_labels` | Đều 42501 |
| T4 | E | Gọi các hàm nội bộ, gồm `erase_user_account`, `write_audit_log`, `is_blocked`, `apply_place_payload` | Đều 42501 |
| T5 | E | Sửa, xoá quán của A; ghi đánh giá thay A; ghi đánh giá cho quán đã xoá | Đều bị từ chối |
| T6 | E | `storage.objects`: tạo trong thư mục của A; tạo trong thư mục của mình; đọc ảnh của quán đã duyệt và của quán đã xoá | Từ chối; được; thấy ảnh quán đã duyệt, không thấy ảnh quán đã xoá |
| T7 | `anon` | Đọc 13 bảng, gọi `create_place`, `my_role` | Đều 42501 |
| T8 | E | `create_place` với từng dữ liệu sai: link `javascript:`, link `https://google.com.evil.com`, link `https://maps.google.com@evil.com`, giờ mở cửa sai dạng, thiếu tên, giá là chữ, chỉ có vĩ độ, dữ liệu 70 000 byte | Đều 22023. Dữ liệu đúng thì được, trạng thái `pending` |
| T9 | E, rồi A | Tạo 21 quán liên tiếp | E: quán thứ 21 báo `PT429`, không để lại quán hay phiên bản. A: được cả 21 |
| T10 | E | Đã có 30 dòng `proposal_submit` trong 24 giờ rồi gửi đề xuất; 100 dòng `place_update` rồi sửa quán của mình; 30 dòng cũ hơn 24 giờ | `PT429`; `PT429`; được |
| T11 | E, rồi A | Tải ảnh khi đã có 299, rồi 300 file; khi cả kho đủ 5 GB | Được; từ chối (A vẫn được); từ chối cả hai |
| T12 | E | Sửa `raw_user_meta_data.full_name` thành tên của A | `audit_user_label` vẫn trả tên Google của E |
| T13 | A, C | A chặn E; E tạo quán, tải ảnh; A bỏ chặn; A chặn B và chặn chính mình; C chặn E | Được, có nhật ký; `PT403`, từ chối; được; 42501; 42501 |
| T14 | `postgres` | E có 1 quán đã duyệt, 1 quán chờ, 1 đề xuất, đánh giá, lượt vuốt, lần đi, 2 file ảnh; chạy `erase_user_account` | Quán đã duyệt còn, người tạo "Người dùng đã xoá"; các thứ khác hết; không còn tên và email của E trong `audit_log`, `auth.users`, `auth.identities`, `auth.audit_log_entries`; sửa `audit_log` vẫn báo 42501; danh sách file đúng |
| T15 | `postgres` | `erase_user_account` với A, B, id không có | 42501; 42501; P0002 |
| T16 | `postgres` | Chạy `assert_valid_place_payload` trên cả 15 phiên bản hiện có | Không lỗi |
| T17 | C, A | Luồng cũ: C thêm quán → A duyệt → C đề xuất sửa → A duyệt → A khôi phục bản 1; C vuốt một quán | Chạy như trước 2d, điểm vuốt được cộng |

Sau cùng chạy lại PHẦN SAU: số không đổi.

---

## 3. Web

### 3.1 File mới

| File | Nội dung |
|---|---|
| `web/src/lib/privacyPolicy.ts` | Hằng `PRIVACY_POLICY_URL` = `BASE_URL` + `privacy.html` |
| `web/src/lib/errors.test.ts` | Test `toUserMessage` cho `PT429`, `PT403`, `upload_denied` |
| `web/src/features/users/userActions.ts` | Kiểu `UserAction` = `change_role` / `block` / `unblock`. Hàm thuần `getUserActions(user)`: chủ → rỗng; đang bị chặn → chỉ `unblock`; vai trò `user` → `change_role`, `block`; còn lại → `change_role` |
| `web/src/features/users/userActions.test.ts` | 4 trường hợp trên |
| `web/src/features/users/useUserActionSheet.ts` | Hook trả `{ openActions(user), isPending }`: mở `useIonActionSheet` theo `getUserActions`, hộp chọn vai trò (chuyển nguyên từ `UsersPage`), hộp hỏi lại khi chặn / bỏ chặn, toast và hộp lỗi |

Câu chữ của `useUserActionSheet`:
- Bảng chọn: tiêu đề là tên người; nút "Đổi vai trò", "Chặn tài khoản" (màu đỏ), "Bỏ chặn", "Huỷ".
- Hỏi lại khi chặn: tiêu đề "Chặn tài khoản", nội dung `Chặn "<tên>"? Người này không thêm quán, gửi đề xuất, tải ảnh được nữa, và bị đăng xuất trong tối đa 1 giờ.`, nút "Huỷ", "Chặn".
- Hỏi lại khi bỏ chặn: tiêu đề "Bỏ chặn", nội dung `Cho "<tên>" dùng lại WhereToGo?`, nút "Huỷ", "Bỏ chặn".
- Toast: "Đã chặn tài khoản.", "Đã bỏ chặn.".

### 3.2 File sửa

| File | Sửa gì |
|---|---|
| `features/auth/authRedirectError.ts`, `.test.ts` | Hai câu của P12; hằng `USER_BANNED_CODE`; test cả hai mã |
| `features/auth/LoginPage.tsx` | Câu phụ và dòng đồng ý kèm link (P9) |
| `features/settings/SettingsPage.tsx` | Dòng "Mã tài khoản" (P11). Nhóm "Ứng dụng" thêm "Chính sách quyền riêng tư" (`IonItem` có `href`, `detail={false}`). Cập nhật JSDoc |
| `features/users/userLabels.ts`, `.test.ts` | Tách và export `shortUserId(id)`; `getUserLabel` dùng lại hàm này |
| `features/users/types.ts` | `AppUser` thêm `isBlocked` |
| `features/users/userRepository.ts` | Đọc `is_blocked`; hàm `setUserBlockedRecord(userId, blocked)` |
| `features/users/userService.ts` | `setUserBlocked(userId, blocked)`: `assertOnline` rồi gọi repository |
| `features/users/userQueries.ts` | `useSetUserBlocked`: thành công thì làm mới `users`, `auditLog` |
| `features/users/UsersPage.tsx` | Chỉ còn vẽ danh sách; bấm dòng gọi `openActions`. Người bị chặn có nhãn đỏ "Đã chặn". Dòng bấm được khi online, không đang ghi, và `getUserActions` khác rỗng |
| `lib/errors.ts` | `PT429` → "Bạn đã đạt giới hạn trong 24 giờ, hãy thử lại sau."; `PT403` → "Tài khoản của bạn đã bị chặn, không làm được việc này."; lý do ảnh mới `upload_denied` → "Không tải ảnh lên được: bạn đã đủ 300 ảnh, kho ảnh đã đầy, hoặc tài khoản bị chặn." |
| `features/photos/photoStorage.ts`, `.test.ts` | Hàm thuần `toUploadError(error)`: `statusCode` là `'403'` → `upload_denied`, còn lại `upload_failed`. Storage trả HTTP 400 kèm `statusCode: "403"` khi policy từ chối (đã đọc mã nguồn storage v1.98.7) |
| `features/proposals/proposalState.ts`, `.test.ts` | Hàm thuần `canApproveNow(state, isPlaceLoaded)`: đúng khi `state.canApprove` và (không cần so sánh, hoặc đã tải quán). Hàm thuần `describeProposalTarget(proposal)`: `đề xuất sửa quán "X"`, hoặc `đề xuất sửa của một quán đã bị xoá` |
| `features/proposals/ProposalDetailPage.tsx` | P16 (a): `placeQuery` lỗi và chưa có dữ liệu → `EmptyState` "Không tải được nội dung hiện tại", nút "Thử lại" gọi `refetch`. Truyền `canApprove` tính bằng `canApproveNow` |
| `features/proposals/ProposalDecisionButtons.tsx` | P16 (b): dùng `describeProposalTarget` |
| `features/versions/VersionDetailPage.tsx` | P16 (c): `version.placeId !== id` → `EmptyState` "Không tìm thấy phiên bản", "Phiên bản này không thuộc quán đang xem.", không vẽ phần so sánh và nút |
| `web/public/privacy.html` | Mục 3.4 |
| `web/vite.config.ts` | `description` của manifest (P9) |
| `web/package.json`, `web/package-lock.json` (dòng 3 và 9) | `0.7.0` |

Các đường dẫn không ghi `web/` ở đầu đều nằm trong `web/src/`.

### 3.3 Không đổi

`server/`, `jobs/`, `selfhost/`, `.github/`, route trong `App.tsx`, `AuthProvider.tsx`, `authService.ts`, form quán, trang vuốt, `docs/DESIGN-IDEAS-2026-12.md`.

### 3.4 Nội dung trang quyền riêng tư

Giữ phần `<style>` và khung trang. Thêm link "← Về WhereToGo" (`./`) phía trên tiêu đề. Dòng hiệu lực: ngày Claude sửa file. Nội dung:

- **Mở đầu:** WhereToGo là kho địa điểm ăn uống, vui chơi dùng chung, do một cá nhân vận hành. Trang này nói ứng dụng lưu gì, ai xem được, và cách xoá.
- **1. Dữ liệu được lưu**
  - Tài khoản Google: email, tên, ảnh đại diện. Dùng để đăng nhập và để người quản lý biết ai gửi nội dung.
  - Nội dung bạn đóng góp: quán, ảnh, đề xuất sửa hoặc xoá.
  - Dữ liệu riêng: số sao, ghi chú, trạng thái, yêu thích, lượt vuốt, các lần đi.
  - Nhật ký thao tác: ai thêm, sửa, xoá, duyệt gì và lúc nào.
  - Vị trí hiện tại: chỉ dùng ngay trên máy bạn để tính khoảng cách. Chỉ được lưu khi bạn bấm lấy vị trí hiện tại cho một quán rồi lưu quán đó.
- **2. Ai xem được**
  - Quán đã duyệt và ảnh của quán: mọi người đã đăng nhập. Ứng dụng không hiện tên người thêm cho người dùng thường.
  - Quán chờ duyệt và đề xuất: bạn và người quản lý. Người quản lý thấy tên của bạn; quản trị viên thấy cả email và nhật ký.
  - Dữ liệu riêng: trong ứng dụng chỉ bạn xem được. Người vận hành máy chủ có thể truy cập cơ sở dữ liệu khi bảo trì.
- **3. Ảnh:** được nén trên máy bạn (JPEG, cạnh dài tối đa 2560 px) và vẽ lại, nên thông tin chụp kèm trong file gốc không được gửi đi. Đừng tải ảnh có mặt người khác khi chưa được họ đồng ý.
- **4. Nơi lưu và chia sẻ:** giữ đoạn hiện có (không bán, không quảng cáo, không theo dõi; Supabase tự vận hành, Tailscale, Vercel, GitHub Pages, Google). Thêm: Tailscale, Vercel, GitHub Pages và Google là dịch vụ nước ngoài; dữ liệu được sao lưu hằng ngày, giữ 14 bản gần nhất.
- **5. Xoá tài khoản**
  - Tạo yêu cầu theo mục 6, ghi "Mã tài khoản" trong Cài đặt. Đừng ghi email ở nơi công khai. Người vận hành sẽ gửi email xác nhận tới địa chỉ của tài khoản trước khi xoá.
  - Bị xoá: email, tên, dữ liệu riêng, đề xuất, quán chưa duyệt.
  - Được giữ, không còn gắn tên: quán đã duyệt cùng ảnh, và các dòng nhật ký.
  - Bản sao lưu cũ tự hết sau khoảng 14 ngày.
  - Thu hồi quyền của ứng dụng: link Google như hiện có.
- **6. Liên hệ:** GitHub Issues như hiện có.
- **Summary (English):** một đoạn cùng nội dung với các mục trên.

---

## 4. Tài liệu

- **`docs/SELFHOST.md`**
  - Mục 5, bảng `.env`: `DISABLE_SIGNUP` = `true` khi cài; đổi thành `false` khi mở đăng ký (mục 12.1).
  - Mục 6, bảng kiểm: `"disable_signup"` là `true` khi đóng, `false` khi mở.
  - Mục 12, thêm 4 mục con:
    - **12.1 Mở / đóng đăng ký:** sửa một dòng `.env`, chạy `sh run.sh recreate auth`, kiểm bằng lệnh `settings`.
    - **12.2 Người dùng phá:** chặn trong app; quán và đề xuất đang chờ thì từ chối trong Hàng chờ duyệt; bảng giới hạn của P2, P3 và tên hàm chứa từng con số.
    - **12.3 Yêu cầu xoá tài khoản:** xác nhận qua email, chạy 2 file ở `supabase/ops/erase_account/`, xoá file ảnh trong Studio. Ghi rõ **không** dùng nút xoá người dùng của Studio (H6).
    - **12.4 Sau khi khôi phục từ bản sao lưu:** chạy PHẦN SAU của file kiểm 2d; sai mục quyền thì chạy lại phần H của migration.
  - Mục 12, câu về quản lý: khôi phục bản cũ làm ở trang chi tiết quán, không phải Cài đặt.
- **`docs/SETUP.md`**
  - Bước 5: thêm migration và file kiểm mới, theo cách ghi của các đợt trước.
  - Bước 10: ghi rằng bản tự host mở / đóng đăng ký theo mục 12.1 của `SELFHOST.md`; sửa câu báo lỗi trích ở đó theo P12.

---

## 5. Thứ tự triển khai và GATE

1. **Code** (checklist 1–14). Chạy lint, typecheck, test, build, check:size, prettier.
2. **GATE A — migration** (đăng ký vẫn đóng)
   - `[USER]` sao lưu, rồi chạy trong Studio: PHẦN TRƯỚC → migration → PHẦN SAU. Studio cảnh báo có lệnh xoá (`drop function`, `drop constraint`) thì chọn chạy tiếp.
   - Claude đối chiếu số, kiểm định nghĩa hàm qua SSH, chạy T1–T17, chạy lại PHẦN SAU.
   - Web 0.6.0 đang chạy trên iPhone: user mở app, thấy danh sách quán và ảnh.
3. **GATE B — dev server**

   Tài khoản A trong khung Browser. Tài khoản C trong một cửa sổ ẩn danh của Chrome trên máy user, mở `http://localhost:5173`. User tự đăng nhập; sau đó Claude bấm phần của A, user bấm phần của C.

   | # | Ai | Làm | Mong đợi |
   |---|---|---|---|
   | B1 | Chưa đăng nhập | Mở trang đăng nhập, bấm "Chính sách quyền riêng tư", rồi "← Về WhereToGo" | Đúng câu P9; trang quyền riêng tư đúng mục 3.4; về lại trang đăng nhập; console không lỗi |
   | B2 | A | Cài đặt | Có "Mã tài khoản" và "Chính sách quyền riêng tư" |
   | B3 | A | Người dùng: bấm dòng của mình, của B, của C | Không có gì; chỉ "Đổi vai trò"; "Đổi vai trò" và "Chặn tài khoản" |
   | B4 | A | Chặn C | Toast; dòng C có nhãn "Đã chặn"; Nhật ký có dòng chặn |
   | B5 | C | Đăng nhập | Về trang đăng nhập, câu "Tài khoản này đã bị chặn…" |
   | B6 | A | Bỏ chặn C; khôi phục P1 | Hết nhãn; Nhật ký có dòng bỏ chặn |
   | B7 | C | Đăng nhập; thêm quán "P3 thử 2d" có 1 ảnh; gửi đề xuất đổi giá P1 | P3 "Chờ duyệt"; đề xuất gửi được |
   | B8 | A | Mở đề xuất của C khi yêu cầu tải quán bị chặn (Claude chặn trong trang bằng JavaScript); bỏ chặn, bấm "Thử lại" | Khung lỗi, không có "Duyệt", vẫn có "Từ chối"; sau "Thử lại" thì có so sánh và "Duyệt" |
   | B9 | A | Từ chối đề xuất; tải thẳng trang ở địa chỉ phiên bản ghép id của một quán khác | Đã từ chối; "Phiên bản này không thuộc quán đang xem.", không có nút khôi phục |
   | B10 | A | Xoá P3, xoá P1 | Cả hai ở "Quán đã xoá" |

   Sau B10 (nếu không có thao tác nào khác): 10 quán (3 đã xoá), 16 phiên bản, 5 đề xuất, 37 dòng nhật ký, 4 ảnh.
4. **Commit, push.** Claude `git add` đúng các file của 2d. `[USER]` commit và push. Claude kiểm ci, deploy-web, Pages phục vụ 0.7.0.
5. **GATE C — iPhone, đăng ký vẫn đóng.** `[USER]` mở app tới khi Cài đặt ghi 0.7.0; mở một quán có ảnh; sửa rồi huỷ; mở trang quyền riêng tư và quay lại; mở "Người dùng".
6. **GATE D — mở đăng ký**
   1. `[USER]` Google Cloud → Google Auth Platform → Audience: trạng thái phải là **In production**.
   2. `[USER]` trên laptop: sửa `DISABLE_SIGNUP=false`, chạy `sh run.sh recreate auth`.
   3. Claude kiểm từ ngoài: `settings` có `"disable_signup":false`, `"google":true`, email / điện thoại / ẩn danh `false`; gọi đăng ký bằng email và đăng ký ẩn danh đều bị từ chối. Khoá publishable lấy từ bản web công khai, không mở `.env`.
   4. `[USER]` đăng nhập tài khoản **D** trên trang Pages (cửa sổ ẩn danh): vai trò "Người dùng", chỉ thấy quán đã duyệt, không có nhóm "Quản lý".
   5. `[USER]` D thêm quán "P4 thử 2d" có ảnh, đánh giá một quán, vuốt vài thẻ. A thấy P4 trong hàng chờ, đúng tên D.
   6. `[USER]` A chặn D trên iPhone. D thêm một quán không kèm ảnh: bị báo đã bị chặn ngay. D đăng xuất rồi đăng nhập: câu bị chặn. A bỏ chặn.
   7. `[USER]` chạy thử việc xoá tài khoản với D: file 1 → file 2 → xoá file ảnh trong Studio. P4 biến mất; nhật ký ghi "Người dùng đã xoá".
   8. `[USER]` D đăng nhập lại: thành tài khoản mới, trống.
   9. Claude kiểm database và Storage qua SSH.
   10. Bất kỳ bước nào sai: `[USER]` đặt lại `DISABLE_SIGNUP=true`, chạy lại lệnh ở bước 2, quay về PLAN.
7. **Ghi kết quả.** Claude ghi mục "Kết quả" của file này, dòng nhật ký `SELFHOST.md` mục 13, memory; `[USER]` commit, push.

---

## 6. Rủi ro và cách xử lý

| Rủi ro | Cách xử lý |
|---|---|
| Migration lỗi giữa chừng | Cả file là một giao dịch: lỗi thì không đổi gì. Gửi lỗi cho Claude, quay về PLAN |
| Thu hồi quyền làm hỏng luồng đang chạy | T17 và GATE B chạy lại luồng cũ; web chỉ đọc dữ liệu sau khi đăng nhập nên không dùng `anon`. Cần lùi thì cấp lại đúng quyền bị thiếu bằng migration mới |
| Trigger trên `audit_log` lỗi thì mọi lần ghi quán đều lỗi | Trigger ngắn, không ghi gì. T9, T10, T13, T17 kiểm trước khi web dùng |
| Sửa thẳng bảng của GoTrue (`auth.users`) khi nâng cấp Supabase | Chỉ dùng cột `banned_until`, `deleted_at` mà GoTrue đang dùng. Nâng cấp Supabase xong thì chạy lại T13, T14 |
| Người bị chặn vẫn đọc được tối đa 1 giờ | Chấp nhận: chỉ đọc kho chung và dữ liệu của chính họ |
| Một người tạo nhiều tài khoản Google để vượt giới hạn | Mọi quán vẫn phải qua duyệt; kho ảnh có trần 5 GB; đóng đăng ký bằng một dòng cấu hình |
| Kho ảnh chạm 5 GB thì không ai tải ảnh được | Câu báo nói rõ "kho ảnh đã đầy". Tăng số trong `photo_quota_available` bằng migration mới, sau khi xem ổ laptop |
| Lượt vuốt, lần đi, lượt đọc không có giới hạn | Mỗi dòng rất nhỏ và chỉ chủ dòng thấy. Thấy bất thường thì chặn tài khoản, hoặc đóng đăng ký |
| Laptop tắt hoặc Wi-Fi yếu | Người mới không đăng nhập được. Đã chấp nhận từ P32 |
| Pháp lý: khi có người lạ, chủ app là bên xử lý dữ liệu cá nhân của họ. Theo tìm hiểu tháng 10/2026, Luật 91/2025 áp dụng cả với cá nhân và có yêu cầu nộp hồ sơ | Ngoài phạm vi code. Đây không phải tư vấn pháp lý. User nên hỏi người có chuyên môn trước khi mời rộng; trong lúc đó chỉ gửi link cho nhóm nhỏ quen biết |
| Bản build vượt giới hạn precache 2 MiB | `check:size` ở bước 1; vượt thì dừng, quay về PLAN |

---

## 7. Checklist

```
IMPLEMENTATION CHECKLIST:
1. Tạo supabase/migrations/20261223000100_open_registration.sql đúng mục 2.1 (A–H).
2. Tạo supabase/checks/20261223000100_verify.sql đúng mục 2.2 (PHẦN TRƯỚC, PHẦN SAU).
3. Tạo supabase/ops/erase_account/1_xem_truoc.sql và 2_xoa.sql đúng mục 2.3.
4. Viết kịch bản T1–T17 (mục 2.4) trong scratchpad, không đưa vào repo.
5. Sửa lib/errors.ts; tạo lib/errors.test.ts, lib/privacyPolicy.ts.
6. Sửa features/photos/photoStorage.ts và photoStorage.test.ts (toUploadError).
7. Sửa features/auth/authRedirectError.ts, authRedirectError.test.ts, LoginPage.tsx.
8. Sửa features/users/userLabels.ts, userLabels.test.ts, types.ts, userRepository.ts, userService.ts, userQueries.ts.
9. Tạo features/users/userActions.ts, userActions.test.ts, useUserActionSheet.ts; sửa UsersPage.tsx.
10. Sửa features/settings/SettingsPage.tsx.
11. Sửa features/proposals/proposalState.ts, proposalState.test.ts, ProposalDetailPage.tsx, ProposalDecisionButtons.tsx; sửa features/versions/VersionDetailPage.tsx.
12. Viết lại web/public/privacy.html (mục 3.4); sửa description trong web/vite.config.ts.
13. Đổi phiên bản web 0.7.0 (package.json, package-lock.json dòng 3 và 9).
14. Chạy lint, typecheck, test, build, check:size, prettier --check trên file code đã đổi; kiểm file mới dùng LF; sửa tới khi đạt.
15. Sửa docs/SELFHOST.md và docs/SETUP.md (mục 4).
16. [USER] Chạy sao lưu thủ công; Claude kiểm có bản sao lưu mới.
17. [GATE A] [USER] Studio: PHẦN TRƯỚC → migration → PHẦN SAU, gửi kết quả; mở app 0.6.0 trên iPhone. Claude đối chiếu, chạy T1–T17 (ROLLBACK), chạy lại PHẦN SAU. Sai thì dừng, quay về PLAN.
18. [GATE B] Claude chạy web-dev trong Browser pane; kiểm B1–B10 với tài khoản A và C; Claude kiểm số dòng trong database sau B10.
19. Claude git add các file của 2d (không add docs/DESIGN-IDEAS-2026-12.md); [USER] commit (không git add .) và push.
20. Claude kiểm ci, deploy-web và phiên bản 0.7.0 trên Pages; đỏ thì dừng.
21. [GATE C] [USER] Kiểm trên iPhone (mục 5, bước 5).
22. [GATE D] [USER] Kiểm trạng thái In production của Google; sửa DISABLE_SIGNUP=false và chạy sh run.sh recreate auth trên laptop. Claude kiểm từ ngoài (mục 5, bước 6.3).
23. [GATE D] [USER] Đăng nhập tài khoản D và làm các bước 6.4–6.8; Claude kiểm database và Storage. Sai thì đóng đăng ký lại, quay về PLAN.
24. Claude ghi mục Kết quả của file này, dòng Nhật ký SELFHOST.md mục 13, cập nhật memory, git add 2 file; [USER] commit, push.
```

---

## Kết quả

**Kết quả kiểm (2026-12-23).**

- Bước 14, chạy lại trước khi commit: prettier, typecheck, lint (0 lỗi, 1 cảnh báo có sẵn ở `PlaceFormPage.tsx`), vitest (38 file, 262 test), build, check:size đều đạt.
- Bước 16: bản sao lưu `2026-12-23_090036`, trước khi migration chạy (09:01:08).
- GATE A đạt:
  - PHẦN TRƯỚC và PHẦN SAU khớp cả 21 mục. 12 hàm trên database khớp nội dung với file migration.
  - T1–T17 đạt, mỗi phép thử kết thúc bằng ROLLBACK. Chạy lại PHẦN SAU không đổi.
  - Web 0.6.0 trên iPhone vẫn hiện danh sách quán (user báo).
- GATE B đạt đủ B1–B10 (dev server; Claude bấm phần của A, user bấm phần của C). Sau B10 đúng số kế hoạch: 10 quán (3 đã xoá), 16 phiên bản, 5 đề xuất, 37 dòng nhật ký, 4 ảnh.
- Bước 19–20: commit `61fb451` (35 file); ci và deploy-web xanh; GitHub Pages phục vụ 0.7.0.
- GATE C đạt trên iPhone (user báo).
- GATE D đạt, **đăng ký mở từ 09:23 ngày 2026-12-23**:
  - Từ ngoài: `disable_signup` là `false`, chỉ Google bật; đăng ký bằng email, đăng ký ẩn danh và link đăng nhập qua email đều bị từ chối; `anon` không đọc được bảng `places`.
  - D (`3713f246`) đăng nhập lần đầu thành "Người dùng"; P4 vào hàng chờ duyệt đúng tên D.
  - Chặn: D không thêm được quán, đăng nhập lại bị từ chối. Bỏ chặn: đăng nhập lại được.
  - Xoá tài khoản: hết P4, ảnh, đánh giá, lượt vuốt, email, tên, phiên đăng nhập của D; nhật ký ghi "Người dùng đã xoá". D đăng nhập lại thành tài khoản mới (`52a0b222`), trống.
- Số dòng cuối: 10 quán (7 hiện, 3 đã xoá mềm là P1, P2, P3), 16 phiên bản, 5 đề xuất (0 đang chờ), 41 dòng nhật ký, 4 dòng `photos`, 6 file ảnh, 2 dòng `user_roles`, 6 dòng `auth.users` (5 tài khoản và 1 dòng ẩn danh của D cũ).

**Lệch so với kế hoạch (để REVIEW).**

- Phép thử:
  - T1 và T7 đọc 14 bảng, không phải 13: database có 14 bảng.
  - T11, phần kho đủ 5 GB: dùng C thay cho E, để không phải tắt khoá chống xoá file của Storage.
  - Thêm hai bước chỉ đọc trước GATE A: biên dịch thử 12 hàm, và chạy trước PHẦN TRƯỚC qua SSH.
- Web:
  - `ProposalDetailPage.tsx`: trong lúc app tự thử lại thì vẫn ghi "Đang tải nội dung hiện tại…"; khung lỗi hiện sau khoảng 15–20 giây.
  - `VersionDetailPage.tsx`: phiên bản không thuộc quán đang xem thì tiêu đề trang là "Phiên bản".
- GATE A và C, phần xem ảnh: cả 3 ảnh lúc đó đều thuộc P1 đã xoá, nên GATE A chỉ kiểm danh sách; GATE C xem ảnh ở trang P1 trong "Quán đã xoá".
- GATE B: B1 chạy trước khi user báo kết quả xem app trên iPhone của GATE A. B8: Claude xoá thêm P1 khỏi cache trong trang, vì A vừa xem P1.
- GATE D:
  - Kiểm thêm hai mục từ ngoài: link đăng nhập qua email, và `anon` đọc bảng.
  - Claude điền sẵn mã của D vào bản sao của hai file xoá tài khoản; hai file trong repo giữ nguyên chỗ cần thay.

**Ghi chú (không phải lệch).**

- Người đang bị chặn bấm "Đăng xuất": máy chủ từ chối (403 `user_banned`), app vẫn đăng xuất trên máy họ, dòng phiên cũ còn trong database. Khi còn bị chặn thì phiên đó không gia hạn được.
- Xoá file ảnh trong Studio thì Studio để lại một file rỗng `.emptyFolderPlaceholder` trong thư mục. Xoá cả thư mục thì sạch.
- Dòng `auth.users` của người đã xoá được giữ lại, không còn thông tin cá nhân (P8).
- P3 có 1 ảnh, quán đã xoá mềm: file còn trong kho, quản lý vẫn xem được.
