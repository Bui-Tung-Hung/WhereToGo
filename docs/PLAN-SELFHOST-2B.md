# KẾ HOẠCH TỰ HOST — ĐỢT 2b: DUYỆT, PHIÊN BẢN, NHẬT KÝ

Ngày: 2026-12-15. Chế độ: **PLAN**. Chưa thực hiện cho tới khi user gõ `ENTER EXECUTE MODE`.

**Nguồn quyết định**
- Hội thoại RESEARCH/INNOVATE ngày 2026-12-08 và 2026-12-11 (user chọn "Theo gợi ý"): vùng 2B, 3A, 4A, 7, 9A.
- Bảng "Không có trong 2a" của `docs/PLAN-SELFHOST-2A.md`.
- REVIEW 2a: sửa lỗi kế hoạch. Nút chỉ người dùng thường thấy phải kiểm bằng tài khoản phụ.

**Quy ước** (giống PLAN-SELFHOST-1.md và 2A)
- `[USER]` = bước chỉ user làm được.
- `[GATE]` = dừng, chờ user gửi kết quả để Claude đối chiếu.
- `P#` = mặc định kỹ thuật do kế hoạch này đặt; user duyệt cùng kế hoạch.

**Ký hiệu tài khoản**
- A = tài khoản chủ (admin).
- B = `ec57d1bc…` (user).
- C = `b88010a2…` (user, tài khoản phụ của user).
- Id đầy đủ chỉ gửi trong chat, không ghi vào repo.

**Nguyên tắc code:** skill `code-design-principles`; JSDoc tiếng Việt; component viết `export function X(props: XProps): React.JSX.Element`; tên test Vitest bằng tiếng Việt.

**Bảo mật khi làm**
- Claude không mở, không in file `.env*`, không gõ mật khẩu, không đăng nhập thay user.
- SSH chỉ để đọc và chạy lệnh kiểm.
- Phép thử ghi dữ liệu chỉ chạy trong một giao dịch kết thúc bằng ROLLBACK.

---

## 0. Phạm vi

**Có trong 2b**

1. Mọi thay đổi phần chung của quán đi qua hàm Postgres. Một lần lưu là một giao dịch, gồm thay đổi, một phiên bản và một dòng nhật ký. Phần chung gồm trường chung, nhóm, nhãn và danh sách ảnh.
2. Lưu phiên bản quán (`place_versions`), mỗi phiên bản là ảnh chụp đầy đủ. Có hàm khôi phục về bản cũ.
3. Xoá mềm quán, và hàm khôi phục quán đã xoá.
4. Duyệt hoặc từ chối quán mới (kèm lý do), và gửi duyệt lại quán bị từ chối.
5. Đề xuất sửa và đề xuất xoá quán chung (`place_proposals`): gửi, rút, duyệt, từ chối.
6. Hàm đổi vai trò.
7. Nhật ký thao tác (`audit_log`): chỉ được thêm, giữ mãi, câu tiếng Việt dễ đọc.
8. Định nghĩa mới cho "ảnh mồ côi" (P33): không xoá file mà phiên bản cũ hoặc đề xuất đang chờ còn dùng.
9. Giao diện tối thiểu ở trang chi tiết quán:
   - khung "Duyệt quán" có Duyệt, Từ chối, Gửi duyệt lại, Khôi phục;
   - nút "Xoá địa điểm" thành xoá mềm.

**Hành vi sau 2b**
- App dùng như cũ. Mỗi lần thêm hoặc sửa quán tạo một phiên bản và một dòng nhật ký.
- Xoá quán là xoá mềm: quán biến khỏi danh sách và người dùng thường không thấy nữa. Manager/admin mở link quán đã xoá thì thấy "Quán này đã bị xoá" và nút "Khôi phục".
- Mở quán chờ duyệt:
  - manager/admin (bằng link) thấy Duyệt / Từ chối;
  - người tạo thấy "Quán đang chờ quản lý duyệt";
  - với quán bị từ chối, người tạo thấy lý do và nút "Gửi duyệt lại".
- Có trong database nhưng chưa có nút trong app (đợi 2c): đề xuất sửa/xoá, lịch sử phiên bản, khôi phục bản cũ, đổi vai trò, xem nhật ký.
- Đăng ký vẫn TẮT.

**Không có trong 2b**

| Hạng mục | Đợt |
|---|---|
| Trang hàng chờ duyệt: quán mới, đề xuất sửa có so sánh trước/sau và cảnh báo "đề xuất dựa trên bản cũ", đề xuất xoá | 2c |
| Nút "Đề xuất sửa", "Đề xuất xoá" cho user; trang "Đề xuất của tôi" | 2c |
| Trang lịch sử phiên bản, nút khôi phục bản cũ | 2c |
| Trang quản lý người dùng (đổi vai trò), trang nhật ký | 2c |
| Danh sách quán đã xoá (gợi ý thêm vào 2c: ở 2b chỉ mở được bằng link) | 2c |
| Giới hạn số quán, ảnh, đề xuất mỗi người (câu hỏi còn mở từ 2026-12-08) | 2c, trước khi mở đăng ký |
| Mở đăng ký cho người lạ | 2c (cuối) |
| Dọn phiên bản cũ, dọn file ảnh không còn phiên bản nào dùng | Sau |
| "Hot" chung, sao trung bình | Sau |

---

## 1. Bảng mặc định kỹ thuật của 2b

| # | Hạng mục | Mặc định |
|---|---|---|
| P1 | Phạm vi giao diện 2b | Chỉ phần cần để app chạy đúng với database mới và thử được bằng tay: xoá mềm, khung "Duyệt quán" (mục 0, ý 9). Phần còn lại chỉ có hàm database, thử bằng ROLLBACK, giao diện làm ở 2c |
| P2 | Ghi quán qua hàm | Thêm, sửa, xoá quán đều qua hàm `security definer`. Sau migration 2, app KHÔNG còn quyền ghi thẳng vào `places`, `place_categories`, `place_tags`, `photos`. Dữ liệu riêng, lần đi, lượt vuốt vẫn ghi thẳng như cũ |
| P3 | Dữ liệu một quán (payload) | Một object JSON. **Trường chung** (10 trường): `name`, `address`, `latitude`, `longitude`, `google_maps_url`, `google_place_ref`, `price_min_vnd`, `price_max_vnd`, `opening_hours`, `story`. **Danh sách:** `category_ids`, `tag_ids`, `photos` (theo thứ tự hiện, vị trí = chỉ số). Mỗi ảnh: `id`, `storage_path`, `mime_type`, `width`, `height`, `size_bytes`. App luôn gửi đủ trạng thái, không gửi riêng phần đổi. Ảnh chụp của phiên bản có cùng dạng, nên khôi phục bản cũ là áp lại ảnh chụp đó |
| P4 | Phiên bản | Bảng `place_versions`. Số thứ tự tăng riêng theo từng quán, bắt đầu từ 1. Migration tạo phiên bản 1 (lý do `migration`) cho 7 quán hiện có. **Ghi** khi tạo quán, sửa quán, duyệt đề xuất sửa, khôi phục bản cũ. **Không ghi** khi duyệt, từ chối, gửi lại, xoá, khôi phục quán đã xoá (nội dung không đổi). Giữ mãi. Chỉ manager/admin đọc |
| P5 | Ảnh và phiên bản | Gỡ ảnh khỏi quán chỉ xoá dòng `photos`, GIỮ file để còn khôi phục bản cũ. Khi khôi phục hoặc duyệt đề xuất: ảnh nào file còn thì gắn lại, file đã mất thì bỏ qua, không báo lỗi |
| P6 | File ảnh "đang dùng" và ảnh mồ côi | **Đang dùng** = có dòng `photos`, hoặc nằm trong ảnh chụp của một phiên bản, hoặc nằm trong một đề xuất sửa đang chờ. **Mồ côi** = file trong thư mục của mình, tạo hơn 1 giờ trước, không đang dùng (tối đa 100 file mỗi lần như cũ). Hàm `list_orphan_photo_paths` chuyển sang `security definer`, sửa luôn rủi ro "hạ vai trò" ghi ở mục 6 của 2a. Không ai xoá được file đang dùng |
| P7 | Tải ảnh lên | Tải file TRƯỚC, rồi mới gọi hàm lưu. Chỉ tải vào thư mục của mình `<mình>/<quán>/<ảnh>.jpg`, và chỉ khi: (a) quán chưa có (đang tạo mới), hoặc (b) mình thấy quán và quán chưa bị xoá. Web tự sinh id cho quán mới để tải ảnh trước. Hàm lưu lỗi thì web xoá ngay các file vừa tải; file nào còn sót thì P33 dọn |
| P8 | Xoá mềm | Thêm cột `deleted_at`, `deleted_by`. **Ai xoá được:** như P6 của 2a (manager/admin xoá mọi quán; user xoá quán mình tạo mà chưa được duyệt). **Ai thấy quán đã xoá:** user không thấy, kể cả người tạo; dữ liệu riêng, lần đi, ảnh của quán cũng ẩn theo. Manager/admin vẫn mở được bằng link. Mọi danh sách không hiện quán đã xoá, kể cả với manager. Không sửa được quán đã xoá, phải khôi phục trước. App không còn xoá hẳn; xoá hẳn chỉ làm bằng Studio |
| P9 | Duyệt quán mới | **Duyệt, từ chối:** manager/admin, chỉ với quán `pending` chưa xoá. Bấm "Duyệt" thì app hỏi lại trước khi duyệt. Từ chối thì lý do không bắt buộc, tối đa 1000 ký tự, lưu ở `places.review_note`. Người tạo và manager/admin thấy lý do. **Gửi duyệt lại:** chỉ người tạo; quán `rejected` thành `pending` và xoá lý do. Duyệt cũng xoá lý do. Người tạo vẫn sửa được quán bị từ chối trước khi gửi lại |
| P10 | Đề xuất (2b chỉ có ở database) | Bảng `place_proposals`, gồm 2 loại: `edit` (kèm payload đủ trạng thái, P3) và `delete`. **Gửi:** ai đăng nhập cũng gửi được, nhưng chỉ cho quán đã duyệt chưa xoá. Mỗi người tối đa 1 đề xuất đang chờ cho mỗi loại, mỗi quán; nhiều người được đề xuất cùng một quán. Lưu `base_version_no` (phiên bản lúc gửi) để 2c cảnh báo "đề xuất dựa trên bản cũ". **Trạng thái:** `pending`, `approved`, `rejected`, `withdrawn`. Người gửi rút được khi đề xuất đang chờ. Manager/admin duyệt hoặc từ chối (lý do không bắt buộc, tối đa 1000 ký tự). **Duyệt đề xuất sửa** = áp payload, ghi đè cả các thay đổi sau bản gốc, và tạo phiên bản mới. **Duyệt đề xuất xoá** = xoá mềm. Đề xuất của quán đã xoá: không duyệt được, vẫn rút hoặc từ chối được. **Ai đọc:** người gửi đọc đề xuất của mình; manager/admin đọc tất cả |
| P11 | Đổi vai trò | Hàm `set_user_role`, chỉ admin gọi được. Admin đổi được mọi người, kể cả admin khác và chính mình, trừ tài khoản chủ (trigger của 2a chặn). Đặt `user` thì xoá dòng vai trò. Vai trò mới giống vai trò cũ thì không làm gì và không ghi nhật ký |
| P12 | Nhật ký | Bảng `audit_log`, chỉ được thêm: trigger chặn sửa, xoá, truncate với mọi vai trò, kể cả `postgres`. Giữ mãi. Chỉ admin đọc (chủ là admin). Không có khoá ngoại, nên người hoặc quán bị xoá hẳn vẫn còn dòng nhật ký. **Mỗi dòng có:** thời điểm, người làm (id và tên lúc đó), mã việc, quán / người / đề xuất / phiên bản liên quan, câu tiếng Việt (mục 2.2), chi tiết JSON. **Ghi khi:** gọi các hàm ở P2, P8–P11, và khi nhóm/nhãn bị thêm, sửa, xoá (trigger). **Không ghi:** dữ liệu riêng, lần đi, lượt vuốt, đăng nhập |
| P13 | Tên người trong nhật ký | Lấy theo thứ tự: `full_name` trong metadata Google; nếu không có thì `name`; rồi email; rồi id. Thao tác từ Studio (không có người đăng nhập) ghi là "Hệ thống" |
| P14 | Mã lỗi của hàm | **42501** = không đủ quyền (`not_allowed`). **55000** = trạng thái không cho phép, ví dụ `place_not_pending`, `place_deleted`. **P0002** = không tìm thấy (`place_not_found`, …). **22023** = dữ liệu sai (`invalid_payload`, `invalid_photo`, `too_many_photos`, `invalid_role`). **Web hiện:** "Bạn không có quyền làm việc này." / "Địa điểm đã thay đổi, hãy tải lại trang." / "Không tìm thấy dữ liệu, có thể đã bị xoá." / "Dữ liệu không hợp lệ." |
| P15 | Ảnh mỗi quán | Hàm cũng chặn quá 20 ảnh (D23) |
| P16 | Triển khai | 2 migration như 2a. Migration 1 chỉ THÊM và nới quyền, web 0.4.0 vẫn chạy. Migration 2 bỏ quyền ghi thẳng, chạy SAU khi iPhone đã lên web 0.5.0 |
| P17 | Khoảng giữa migration 1 và lúc web mới lên | Không thêm, sửa, xoá quán bằng app 0.4.0. App cũ ghi thẳng nên không tạo phiên bản và nhật ký; nút xoá của app cũ còn xoá hẳn |
| P18 | Phiên bản web | `0.4.0` → `0.5.0` (cache cũ tự bỏ) |
| P19 | Sao lưu | `[USER]` chạy sao lưu thủ công ngay trước migration 1 |
| P20 | Kiểm giao diện | Nút chỉ người dùng thường thấy (khung chờ duyệt, Gửi duyệt lại, Sửa đánh giá) kiểm bằng tài khoản phụ C. Thêm quán thử không dán link Maps, nên không cần chạy API cục bộ |

---

## 2. Database

Áp dụng cho mọi hàm và policy:
- Mọi hàm và policy có truy vấn con đều ghi rõ tên bảng hoặc bí danh cho mọi cột (bài học P30).
- Mọi hàm đặt `set search_path = public`.
- Hàm cho app không nhận id người gọi từ app mà luôn dùng `auth.uid()`. Riêng `set_user_role` nhận id người bị đổi vai trò.
- Mỗi hàm sửa dữ liệu một quán đều khoá dòng `places` đó trước (`for update`), để số phiên bản không bị trùng khi hai người lưu cùng lúc.
- Lỗi do hàm tự báo dùng `raise exception '<mã chữ>' using errcode = '<mã P14>'`.

### 2.1 Migration 1: `supabase/migrations/20261215000100_review_versions_audit.sql`

Toàn bộ file là một giao dịch `begin; … commit;`, không dùng bảng tạm. Ghi chú đầu file:
- mục đích (đợt 2b, tên file kế hoạch này);
- chạy SAU "PHẦN TRƯỚC" của file kiểm;
- chạy lại sẽ lỗi ở bước A (cột đã có) và không đổi gì.

**A. Cột mới của `places`**
1. `review_note text check (char_length(review_note) <= 1000)`.
2. `deleted_at timestamptz`.
3. `deleted_by uuid references auth.users(id) on delete set null`.

Không cột nào trong 3 cột này nằm trong trigger `places_set_updated_at`, nên đổi chúng không đẩy quán lên "Mới cập nhật".

**B. Nhật ký**

1. Bảng `public.audit_log`:

   | Cột | Kiểu và ràng buộc |
   |---|---|
   | `id` | `bigint generated always as identity primary key` |
   | `created_at` | `timestamptz not null default now()` |
   | `actor_id` | `uuid` (không khoá ngoại) |
   | `actor_name` | `text not null` |
   | `action` | `text not null`, check thuộc 19 mã ở mục 2.2 |
   | `place_id`, `target_user_id`, `proposal_id`, `version_id` | `uuid`, không khoá ngoại |
   | `summary` | `text not null` |
   | `details` | `jsonb not null default '{}'` |

2. Index `audit_log_created_idx (created_at desc)` và `audit_log_place_idx (place_id)`.
3. Chặn sửa và xoá:
   - hàm trigger `public.prevent_audit_log_change()` (`plpgsql`), luôn `raise exception 'audit_log_append_only' using errcode = '42501'`;
   - trigger `audit_log_no_update_delete`: `before update or delete … for each row`;
   - trigger `audit_log_no_truncate`: `before truncate … for each statement`.
4. Quyền:
   - bật RLS;
   - policy `audit_log_select` (select, `to authenticated`), điều kiện `(select public.has_role('admin'))`;
   - `revoke all … from anon, authenticated`;
   - `grant select … to authenticated, service_role`.
5. Hàm nội bộ `public.audit_user_label(p_user_id uuid) returns text` (`sql stable security definer`). Trả tên người theo P13:
   - `p_user_id` là null → `'Hệ thống'`;
   - không có trong `auth.users` → id dạng chữ.
6. Hàm nội bộ `public.write_audit_log(p_action text, p_summary text, p_place_id uuid, p_target_user_id uuid, p_proposal_id uuid, p_version_id uuid, p_details jsonb) returns void` (`plpgsql security definer`):
   - chèn 1 dòng với `actor_id = auth.uid()`, `actor_name = audit_user_label(auth.uid())`;
   - `details` null thì dùng `'{}'`.
7. `revoke execute` hàm 3, 5, 6 khỏi `public, anon, authenticated`.

**C. Phiên bản**

1. Bảng `public.place_versions`:

   | Cột | Kiểu và ràng buộc |
   |---|---|
   | `id` | `uuid primary key default gen_random_uuid()` |
   | `place_id` | `uuid not null references public.places(id) on delete cascade` |
   | `version_no` | `integer not null check (version_no >= 1)` |
   | `snapshot` | `jsonb not null` (dạng P3) |
   | `reason` | `text not null check (reason in ('migration','create','update','proposal','restore'))` |
   | `proposal_id` | `uuid` (khoá ngoại thêm ở D.3) |
   | `restored_from` | `uuid references public.place_versions(id) on delete set null` |
   | `created_by` | `uuid references auth.users(id) on delete set null` |
   | `created_at` | `timestamptz not null default now()` |

   Thêm `unique (place_id, version_no)`.

2. Quyền:
   - bật RLS;
   - policy `place_versions_select` (select), điều kiện `(select public.has_role('manager'))`;
   - `revoke all … from anon, authenticated`;
   - `grant select … to authenticated, service_role`.

**D. Đề xuất**

1. Bảng `public.place_proposals`:

   | Cột | Kiểu và ràng buộc |
   |---|---|
   | `id` | `uuid primary key default gen_random_uuid()` |
   | `place_id` | `uuid not null references public.places(id) on delete cascade` |
   | `kind` | `text not null check (kind in ('edit','delete'))` |
   | `payload` | `jsonb` |
   | `base_version_no` | `integer not null` |
   | `note` | `text check (char_length(note) <= 1000)` |
   | `status` | `text not null default 'pending' check (status in ('pending','approved','rejected','withdrawn'))` |
   | `created_by` | `uuid not null default auth.uid() references auth.users(id) on delete cascade` |
   | `created_at` | `timestamptz not null default now()` |
   | `decided_by` | `uuid references auth.users(id) on delete set null` |
   | `decided_at` | `timestamptz` |
   | `decision_note` | `text check (char_length(decision_note) <= 1000)` |

   Thêm check `(kind = 'edit') = (payload is not null)`.

2. Index:
   - `place_proposals_one_pending_uidx`: unique trên `(place_id, created_by, kind) where status = 'pending'`;
   - `place_proposals_status_idx (status, created_at)`;
   - `place_proposals_place_idx (place_id)`.
3. Khoá ngoại `place_versions.proposal_id references public.place_proposals(id) on delete set null`.
4. Quyền:
   - bật RLS;
   - policy `place_proposals_select` (select), điều kiện `created_by = (select auth.uid()) or (select public.has_role('manager'))`;
   - `revoke all … from anon, authenticated`;
   - `grant select … to authenticated, service_role`.

**E. Hàm nội bộ cho dữ liệu quán**

Cả 4 hàm là `security definer` và bị `revoke execute` khỏi `public, anon, authenticated`.

1. `public.place_snapshot(p_place_id uuid) returns jsonb` (`sql stable`). Trả object dạng P3:
   - 10 trường chung lấy từ `places`;
   - `category_ids`, `tag_ids`: mảng id sắp tăng dần, rỗng thì `[]`;
   - `photos`: mảng object 6 khoá, sắp theo `position, created_at, id`, rỗng thì `[]`.
2. `public.prepare_place_payload(p_place_id uuid, p_payload jsonb) returns jsonb` (`plpgsql stable`). Kiểm payload app gửi lên, theo thứ tự:
   1. `p_payload` là object; `category_ids`, `tag_ids`, `photos` là mảng. Sai thì lỗi `invalid_payload` (22023).
   2. `photos` nhiều hơn 20 phần tử thì lỗi `too_many_photos` (22023).
   3. Hai ảnh trùng `id` thì lỗi `invalid_photo` (22023).
   4. Với từng ảnh:
      - đã có dòng `photos` cùng `id` và cùng `place_id` → thay phần tử bằng dữ liệu của dòng đó (6 khoá);
      - nếu không: `storage_path` phải khớp mẫu `^<auth.uid()>/<p_place_id>/<id>\.(jpg|png|webp)$` và file phải có trong `storage.objects` (bucket `place-photos`) → giữ `mime_type`, `width`, `height`, `size_bytes` app gửi;
      - còn lại → lỗi `invalid_photo` (22023).
   5. Trả `p_payload` đã thay `photos` bằng mảng vừa chuẩn hoá.
3. `public.apply_place_payload(p_place_id uuid, p_payload jsonb) returns void` (`plpgsql`). Áp payload đã kiểm (hoặc ảnh chụp của phiên bản):
   1. Ghi 10 trường chung vào `places`:
      - số thì ép kiểu (`double precision`, `integer`);
      - `opening_hours = nullif(p_payload->'opening_hours', 'null'::jsonb)`.
   2. Nhóm: xoá dòng `place_categories` không có trong `category_ids`. Chèn id còn thiếu, chỉ những id còn trong `categories` (id của nhóm đã bị xoá thì bỏ qua), `on conflict do nothing`.
   3. Nhãn: làm như nhóm, với `place_tags` / `tags`.
   4. Ảnh:
      - xoá dòng `photos` của quán không có trong `photos` (chỉ xoá dòng, file giữ lại, P5);
      - duyệt `photos` theo thứ tự, chỉ số `i` bắt đầu từ 0:
        - đã có dòng → đặt `position = i`;
        - chưa có dòng, `storage_path` khớp `^[0-9a-f-]{36}/<p_place_id>/<id>\.(jpg|png|webp)$` và file còn trong `storage.objects` → chèn dòng `photos` (`user_id` = phần đầu của đường dẫn, `position = i`);
        - còn lại → bỏ qua.
4. `public.record_place_version(p_place_id uuid, p_reason text, p_proposal_id uuid, p_restored_from uuid) returns public.place_versions` (`plpgsql`):
   - chèn phiên bản với `version_no` = số lớn nhất của quán + 1 (chưa có thì 1);
   - `snapshot = place_snapshot(p_place_id)`, `created_by = auth.uid()`;
   - trả dòng vừa chèn.

**F. Đổi hàm và policy có sẵn, thêm 2 hàm hỗ trợ**

1. `can_view_place` (giữ thuộc tính): đổi điều kiện thành `public.has_role('manager') or (p.deleted_at is null and (p.review_status = 'approved' or p.user_id = auth.uid()))`.
2. `can_edit_place` (giữ thuộc tính): thêm `p.deleted_at is null and (…)` bọc ngoài điều kiện cũ.
3. Xoá policy `places_select`, tạo lại với cùng điều kiện như mục 1. `auth.uid()` và `has_role` bọc trong `(select …)`.
4. Hàm mới `public.can_upload_place_photo(p_place_id text) returns boolean` (`sql stable security definer`). Trả true khi `p_place_id` có dạng uuid và:
   - không có dòng `places` nào có `id::text = p_place_id`; hoặc
   - có dòng đó, `deleted_at is null` và `can_view_place(id)`.
5. Hàm mới `public.photo_path_in_use(p_path text) returns boolean` (`sql stable security definer`). Trả true khi có một trong ba:
   - dòng `photos` với `storage_path = p_path`;
   - phần tử trong `place_versions.snapshot->'photos'` có `storage_path = p_path`;
   - phần tử trong `place_proposals.payload->'photos'` có `storage_path = p_path`, với `status = 'pending'` và `kind = 'edit'`.
6. Quyền của hàm 4–5: `revoke execute … from public, anon`; `grant execute … to authenticated` (policy Storage gọi bằng quyền người dùng).
7. `create or replace function public.list_orphan_photo_paths()`:
   - đổi sang `security definer`, giữ `sql stable` và `search_path`;
   - thay điều kiện `not exists (… public.photos …)` bằng `not public.photo_path_in_use(o.name)`;
   - giữ nguyên thư mục của mình, ngưỡng 1 giờ, tối đa 100, thứ tự cũ nhất trước;
   - quyền gọi giữ như cũ.
8. Storage (`storage.objects`, `to authenticated`). Xoá `place_photos_select`, `place_photos_insert`, `place_photos_delete`, rồi tạo lại:
   - `place_photos_select` (select): `bucket_id = 'place-photos' and (<thư mục của mình> or (select public.has_role('manager')) or exists (select 1 from public.photos ph where ph.storage_path = objects.name and public.can_view_place(ph.place_id)))`. Manager xem được mọi ảnh để duyệt đề xuất và xem lịch sử ở 2c.
   - `place_photos_insert` (insert, check): `bucket_id = 'place-photos' and <thư mục của mình> and public.can_upload_place_photo((storage.foldername(objects.name))[2])`.
   - `place_photos_delete` (delete): `bucket_id = 'place-photos' and <thư mục của mình> and not public.photo_path_in_use(objects.name)`. Bỏ điều khoản riêng cho manager của 2a, vì web không còn xoá file đang dùng.
   - `<thư mục của mình>` = `(storage.foldername(objects.name))[1] = (select auth.uid())::text`.

**G. Hàm cho app**

Tất cả là `plpgsql security definer`, `revoke execute … from public, anon`, `grant execute … to authenticated`.

**Bước chung**
- Chưa đăng nhập (`auth.uid()` null) → `not_allowed` (42501).
- "Khoá quán" = đọc dòng `places` `for update`. Không có dòng → `place_not_found` (P0002).
- "Ghi nhật ký" = gọi `write_audit_log` với mã và câu ở mục 2.2.

**Thứ tự kiểm** trong mỗi hàm: đăng nhập → vai trò → khoá → tồn tại → đã xoá → quyền theo dòng → trạng thái.

| # | Hàm | Ai gọi được | Kiểm | Làm |
|---|---|---|---|---|
| 1 | `create_place(p_place_id uuid, p_payload jsonb) returns uuid` | Mọi người đăng nhập | `prepare_place_payload` | Chèn `places (id, name)`: người tạo do mặc định `auth.uid()`, trạng thái duyệt do trigger 2a. Rồi `apply_place_payload` → phiên bản `create` → nhật ký `place_create`. Trả `p_place_id`. Id đã có thì lỗi `23505` |
| 2 | `update_place(p_place_id uuid, p_payload jsonb) returns void` | Như `can_edit_place` | Khoá; đã xoá → `place_deleted` (55000); `can_edit_place` sai → 42501; `prepare_place_payload` | `apply_place_payload` → phiên bản `update` → nhật ký `place_update` |
| 3 | `delete_place(p_place_id uuid) returns void` | Như `can_edit_place` | Khoá; đã xoá → 55000; `can_edit_place` sai → 42501 | `deleted_at = now()`, `deleted_by = auth.uid()` → nhật ký `place_delete` |
| 4 | `undelete_place(p_place_id uuid) returns void` | manager | Khoá; chưa xoá → `place_not_deleted` (55000) | Xoá `deleted_at`, `deleted_by` → nhật ký `place_undelete` |
| 5 | `approve_place(p_place_id uuid) returns void` | manager | Khoá; đã xoá → 55000; khác `pending` → `place_not_pending` (55000) | `review_status = 'approved'`, `review_note = null` → nhật ký `place_approve` (`target_user_id` = người tạo) |
| 6 | `reject_place(p_place_id uuid, p_note text) returns void` | manager | Như 5 | `review_status = 'rejected'`, `review_note = nullif(trim(p_note), '')` → nhật ký `place_reject` |
| 7 | `resubmit_place(p_place_id uuid) returns void` | Người tạo | Khoá; đã xoá → 55000; không phải người tạo → 42501; khác `rejected` → `place_not_rejected` (55000) | `review_status = 'pending'`, `review_note = null` → nhật ký `place_resubmit` |
| 8 | `submit_edit_proposal(p_place_id uuid, p_payload jsonb, p_note text) returns uuid` | Mọi người đăng nhập | Khoá; đã xoá → 55000; khác `approved` → `place_not_approved` (55000); `prepare_place_payload` | Chèn đề xuất `edit`: payload đã chuẩn hoá, `base_version_no` = số phiên bản lớn nhất hiện tại, `note = nullif(trim(p_note), '')`. Trùng đề xuất đang chờ → `23505`. Nhật ký `proposal_submit`. Trả id |
| 9 | `submit_delete_proposal(p_place_id uuid, p_note text) returns uuid` | Mọi người đăng nhập | Như 8, không có payload | Chèn đề xuất `delete` → nhật ký `proposal_submit`. Trả id |
| 10 | `withdraw_proposal(p_proposal_id uuid) returns void` | Người gửi | Khoá đề xuất; không có → `proposal_not_found` (P0002); không phải người gửi → 42501; khác `pending` → `proposal_not_pending` (55000) | `status = 'withdrawn'`, `decided_by = auth.uid()`, `decided_at = now()` → nhật ký `proposal_withdraw` |
| 11 | `approve_proposal(p_proposal_id uuid) returns void` | manager | Khoá đề xuất như 10 (không kiểm người gửi); khoá quán; quán đã xoá → 55000 | `edit`: `apply_place_payload(payload)` → phiên bản `proposal` (kèm `proposal_id`). `delete`: xoá mềm như 3, không ghi thêm `place_delete`. Rồi `status = 'approved'`, `decided_by`, `decided_at` → nhật ký `proposal_approve` (`target_user_id` = người gửi) |
| 12 | `reject_proposal(p_proposal_id uuid, p_note text) returns void` | manager | Khoá đề xuất như 11; quán đã xoá vẫn từ chối được | `status = 'rejected'`, `decision_note = nullif(trim(p_note), '')`, `decided_by`, `decided_at` → nhật ký `proposal_reject` |
| 13 | `restore_place_version(p_version_id uuid) returns void` | manager | Phiên bản không có → `version_not_found` (P0002); khoá quán; đã xoá → 55000 | `apply_place_payload(snapshot)` → phiên bản `restore` (`restored_from = p_version_id`) → nhật ký `version_restore` |
| 14 | `set_user_role(p_user_id uuid, p_role text) returns void` | admin | `p_role` ngoài 3 vai → `invalid_role` (22023); không có trong `auth.users` → `user_not_found` (P0002) | Vai cũ = dòng `user_roles` (không có thì `user`); giống vai mới thì dừng. `user` → xoá dòng; còn lại → `insert … on conflict (user_id) do update set role`. Trigger 2a chặn tài khoản chủ (`owner_role_locked`). Nhật ký `role_change` |

**H. Nhật ký nhóm, nhãn**
1. Hàm trigger `public.log_taxonomy_change()` (`plpgsql security definer`, `revoke execute` khỏi `public, anon, authenticated`). Theo bảng gây ra trigger (`TG_TABLE_NAME`):
   - mã việc: `category_*` hoặc `tag_*`;
   - chữ trong câu: "nhóm" hoặc "nhãn";
   - ghi nhật ký theo mục 2.2, `details` theo bảng ở đó.
2. Trigger `categories_audit` và `tags_audit`: `after insert or update or delete … for each row execute function public.log_taxonomy_change()`.

**I. Phiên bản 1 cho các quán hiện có**

`insert into public.place_versions (place_id, version_no, snapshot, reason) select p.id, 1, public.place_snapshot(p.id), 'migration' from public.places p` (7 dòng). `created_by` để null. Không ghi nhật ký.

### 2.2 Câu trong nhật ký

**Quy ước cho câu**
- `{người}` = `audit_user_label(auth.uid())`; `{người tạo}` và `{người gửi}` lấy bằng cùng hàm.
- `{tên}` = tên quán TRƯỚC khi đổi.
- `{sửa/xoá}` theo loại đề xuất.
- Dòng liên quan tới quán có `place_id`, và `details` của dòng đó có `place_name` cộng các khoá ghi trong bảng.
- Dòng nhóm, nhãn và `role_change` không có `place_id`; `role_change` có `target_user_id`.

| Mã việc | Câu | `details` thêm |
|---|---|---|
| `place_create` | "{người} thêm quán {tên}", thêm " (chờ duyệt)" khi quán ở trạng thái `pending` | `review_status` |
| `place_update` | "{người} sửa quán {tên}", thêm " (đổi tên thành {tên mới})" khi đổi tên | `new_name`, `version_no` |
| `place_delete` | "{người} xoá quán {tên}" | — |
| `place_undelete` | "{người} khôi phục quán đã xoá {tên}" | — |
| `place_approve` | "{người} duyệt quán {tên} của {người tạo}" | — |
| `place_reject` | "{người} từ chối quán {tên} của {người tạo}", thêm ": {lý do}" khi có lý do | `note` |
| `place_resubmit` | "{người} gửi duyệt lại quán {tên}" | — |
| `proposal_submit` | "{người} đề xuất {sửa/xoá} quán {tên}" | `kind`, `note` |
| `proposal_withdraw` | "{người} rút đề xuất {sửa/xoá} quán {tên}" | `kind` |
| `proposal_approve` | "{người} duyệt đề xuất {sửa/xoá} quán {tên} của {người gửi}", thêm " (đổi tên thành {tên mới})" khi đổi tên | `kind`, `base_version_no`, `version_no` (chỉ khi là `edit`) |
| `proposal_reject` | "{người} từ chối đề xuất {sửa/xoá} quán {tên} của {người gửi}", thêm ": {lý do}" khi có lý do | `kind`, `note` |
| `version_restore` | "{người} khôi phục quán {tên} về phiên bản {số}" | `from_version_no`, `version_no` |
| `role_change` | "{người} đổi vai trò của {người kia}: {vai cũ} → {vai mới}". Tên vai giống P19 của 2a: Người dùng / Quản lý / Quản trị viên | `old_role`, `new_role` |
| `category_create` / `tag_create` | "{người} thêm nhóm {tên}" / "… nhãn …" | `new_name` |
| `category_update` / `tag_update` | Đổi tên: "{người} đổi tên nhóm {cũ} thành {mới}". Không đổi tên: "{người} sửa nhóm {tên}" | `old_name`, `new_name` |
| `category_delete` / `tag_delete` | "{người} xoá nhóm {tên}" | `old_name` |

### 2.3 Migration 2: `supabase/migrations/20261215000200_place_writes_via_functions.sql`

Một giao dịch. Ghi chú đầu file: CHỈ chạy sau GATE C; chạy lại vẫn an toàn.
1. `drop policy if exists` 10 policy sau: `places_insert`, `places_update`, `places_delete`, `place_categories_insert`, `place_categories_delete`, `place_tags_insert`, `place_tags_delete`, `photos_insert`, `photos_update`, `photos_delete`.
2. `revoke insert, update, delete on public.places, public.place_categories, public.place_tags, public.photos from authenticated`. Lệnh này cũng gỡ các quyền theo cột trên `places` mà 2a đã cấp.

### 2.4 File kiểm: `supabase/checks/20261215000100_verify.sql`

CHỈ ĐỌC. Mỗi phần là MỘT câu select, trình bày như file kiểm 2a. Ghi "(mong đợi …)" ở đầu mỗi phần.

**PHẦN TRƯỚC** (trước migration 1). Cột `bang | so_dong`. Mong đợi:

| Bảng | Số dòng |
|---|---|
| `places` | 7 |
| `place_user_state` | 8 |
| `categories` | 4 |
| `tags` | 1 |
| `place_categories` | 6 |
| `place_tags` | 0 |
| `photos` | 0 |
| `visits` | 1 |
| `swipe_events` | 7 |
| file trong bucket `place-photos` | 0 |
| `user_roles` | 1 |

**PHẦN SAU-1** (sau migration 1). Cột `muc | chi_tiet | so_luong`:

| Mục | Mong đợi |
|---|---|
| `quan` | 7 |
| `phien_ban` | 7 |
| `quan_khong_co_dung_1_phien_ban` | 0 |
| `nhat_ky` | 0 |
| `de_xuat` | 0 |
| `quan_da_xoa` | 0 |
| `cot_moi` (`review_note`, `deleted_at`, `deleted_by`) | 3 |
| `ham_app` (14 hàm ở G, đều `security definer`) | 14 |
| `ham_noi_bo_goi_duoc` (`authenticated` gọi được một trong 6 hàm: `audit_user_label`, `write_audit_log`, `place_snapshot`, `prepare_place_payload`, `apply_place_payload`, `record_place_version`) | 0 |
| `ham_anh_mo_coi_definer` (`list_orphan_photo_paths` là `security definer`) | 1 |
| `trigger_moi` (`audit_log_no_update_delete`, `audit_log_no_truncate`, `categories_audit`, `tags_audit`) | 4 |
| `policy_storage` (3 tên `place_photos_*`) | 3 |

**PHẦN SAU-2** (sau migration 2). Mọi mục mong đợi 0:
- `quyen_ghi_bang`: số cặp (bảng, quyền) `insert` / `update` / `delete` của `authenticated` trên 4 bảng ở 2.3;
- `quyen_ghi_cot`: số quyền theo cột `insert` / `update` của `authenticated` trên `places`;
- `policy_ghi_cu`: số policy còn lại trong 10 tên ở 2.3.

### 2.5 Thử quyền bằng giao dịch ROLLBACK (Claude, qua SSH, sau PHẦN SAU-1)

**Cách chạy**
- Kịch bản viết trong scratchpad, không đưa vào repo.
- Một phiên `psql`, một giao dịch. Phép thử nào chờ lỗi thì bọc trong savepoint. Cuối cùng là `rollback`.
- Đóng vai người dùng như 2a: `set local role authenticated` và `set_config('request.jwt.claims', …)`.
- Object Storage dùng trong phép thử chỉ là dòng `storage.objects`, không có file thật.
- Sau ROLLBACK, Claude chạy lại PHẦN SAU-1: kết quả phải y như trước.

| # | Vai | Việc | Mong đợi |
|---|---|---|---|
| T1 | B | `create_place(X)` với 1 nhóm, không ảnh | X `pending`, người tạo là B; phiên bản 1 lý do `create`; 1 dòng `place_create`, `actor_name` không rỗng, câu có " (chờ duyệt)" |
| T2 | B | `update_place(X)` đổi tên; `update_place` một quán của A; `approve_place(X)` | phiên bản 2 lý do `update`, câu có "đổi tên thành"; 42501; 42501 |
| T3 | C | đếm `places`; `update_place(X)` | 7; 42501 |
| T4 | A rồi B, C | A `reject_place(X, 'Thiếu địa chỉ')`; B đọc `review_note`; C `resubmit_place(X)`; B `resubmit_place(X)`; A `approve_place(X)` hai lần | `rejected`; B đọc được lý do; 42501; `pending` và lý do mất; lần 1 `approved`, lần 2 55000 |
| T5 | B, C | B `update_place(X)`; C đếm `places` | 42501; 8 |
| T6 | C, B | C `submit_edit_proposal(X, đổi tên thành X2)`; C đọc `place_proposals`; B đọc; C gửi đề xuất sửa X lần nữa; B `submit_edit_proposal(X, khác)` | có id, `base_version_no` = 2; 1 dòng; 0 dòng; 23505; được (X có 2 đề xuất chờ) |
| T7 | A | `approve_proposal` (của C); `reject_proposal` (của B, 'Trùng') | X tên X2, phiên bản 3 lý do `proposal` đúng `proposal_id`, đề xuất `approved`, câu có tên C; đề xuất của B `rejected` kèm lý do |
| T8 | C, B, A | C `submit_delete_proposal(X)`; B `withdraw_proposal` (của C); C `withdraw_proposal`; C gửi lại đề xuất xoá X; A `approve_proposal` | có id; 42501; `withdrawn`; được; X có `deleted_at`; B và C không thấy X; A vẫn đọc được X |
| T9 | A | `update_place(X)`; `submit_edit_proposal(X)`; `undelete_place(X)` hai lần | 55000; 55000; lần 1 C thấy lại X, lần 2 55000 |
| T10 | A, B | A `restore_place_version` (phiên bản 1 của X); B gọi lại hàm này | X về tên ban đầu, phiên bản 4 lý do `restore`, `restored_from` = phiên bản 1, câu "về phiên bản 1"; 42501 |
| T11 | B | `create_place(Y)`, `delete_place(Y)`, đếm thấy Y không, `undelete_place(Y)` | xoá được; không thấy Y; 42501; có dòng `place_delete` |
| T12 | B (và `postgres` để dựng dữ liệu) | Chèn object: `B/<Z chưa có>/p1.jpg`; `B/<quán của A>/p3.jpg`; `C/<Z>/p.jpg`; `B/<Y đã xoá>/p.jpg`. Rồi `create_place(Z, ảnh p1)`; `create_place(W, ảnh trong thư mục C)` (object do `postgres` chèn); `update_place(Z, không ảnh)`; xoá object p1 | được; được; lỗi policy; lỗi policy; 1 dòng `photos` (người tải B, vị trí 0); 22023; 0 dòng `photos` nhưng object p1 còn; không object nào bị xoá (p1 đang dùng ở phiên bản 1 của Z) |
| T13 | B, A (`postgres` đặt `created_at` lùi 2 giờ cho p1, p3 và object mới o2 trong thư mục B) | B `submit_edit_proposal(quán của A, thêm ảnh p3)`; B `list_orphan_photo_paths()`; A `reject_proposal`; B gọi lại `list_orphan_photo_paths()` | được; chỉ có o2; `rejected`; có o2 và p3 |
| T14 | A, B | A `set_user_role(B, 'manager')`; B `my_role()`; B `set_user_role(C, 'manager')`; A `set_user_role(A, 'user')`; A `set_user_role(B, 'manager')` lần nữa; A `set_user_role(B, 'user')`; A `set_user_role(B, 'boss')`; A `set_user_role(<uuid không có>, 'user')` | được, câu "Người dùng → Quản lý"; `manager`; 42501; `owner_role_locked`; không thêm dòng nhật ký; không còn dòng `user_roles` của B; 22023; P0002 |
| T15 | `postgres`, B, A | `postgres` sửa / xoá / truncate `audit_log`; B đọc `audit_log`; B chèn `audit_log`; A đọc | cả ba lỗi `audit_log_append_only`; 0 dòng; 42501; có dòng của T1–T14 |
| T16 | A | Chèn nhóm "Nhóm thử", đổi tên thành "Nhóm thử 2", xoá; chèn nhãn "Nhãn thử" | 3 dòng `category_create` / `category_update` (câu "đổi tên") / `category_delete`; 1 dòng `tag_create` |
| T17 | A, B | Kiểu web 0.4.0: A `update places set name` thẳng; B chèn thẳng `places`; B chèn thẳng `photos` cho quán đó | 1 dòng; được (`pending`); được |

Sai bất kỳ mục nào: dừng, quay về PLAN.

### 2.6 Thử sau migration 2 (Claude, qua SSH, ROLLBACK)

| # | Vai | Việc | Mong đợi |
|---|---|---|---|
| D1 | B | chèn thẳng `places` | 42501 |
| D2 | A | `update` thẳng `places`; chèn thẳng `photos`; xoá thẳng `place_categories` | cả ba 42501 |
| D3 | A | `update_place` một quán thử (gửi lại đúng ảnh chụp hiện tại) | được, thêm 1 phiên bản |
| D4 | B | `create_place` một quán mới | được, `pending` |

---

## 3. Web

### 3.1 File mới

| File | Nội dung |
|---|---|
| `web/src/features/places/placePayload.ts` | **Kiểu**<br>• `PlacePayloadPhoto { id; storage_path; mime_type: string \| null; width: number \| null; height: number \| null; size_bytes: number \| null }`.<br>• `PlacePayload`: 10 trường chung (tên cột DB) + `category_ids`, `tag_ids`, `photos: PlacePayloadPhoto[]` (P3).<br>**Hàm thuần**<br>• `buildPlacePayload(input: PlaceInput, photos: readonly PlacePayloadPhoto[]): PlacePayload` thay cho `toPlaceColumns`. Không có trạng thái, sao, ghi chú.<br>• `toPayloadPhoto(photo: PhotoRef): PlacePayloadPhoto`: chỉ `id`, `storage_path`, còn lại `null`. Database tự điền ảnh đã có (2.1 E.2).<br>JSDoc nêu P3 |
| `web/src/features/places/placePayload.test.ts` | • `buildPlacePayload` chép đúng 10 trường, nhóm, nhãn.<br>• Không có `status`, `rating`, `notes`.<br>• Giữ thứ tự ảnh.<br>• `toPayloadPhoto` trả `null` cho 4 trường phụ |
| `web/src/features/review/reviewRepository.ts` | 4 hàm gọi RPC qua `assertNoError(supabase.rpc(…))`:<br>• `approvePlace(placeId)` → `approve_place`<br>• `rejectPlace(placeId, note: string \| null)` → `reject_place`<br>• `resubmitPlace(placeId)` → `resubmit_place`<br>• `undeletePlace(placeId)` → `undelete_place` |
| `web/src/features/review/reviewService.ts` | • `export type ReviewAction = { kind: 'approve' } \| { kind: 'reject'; note: string \| null } \| { kind: 'resubmit' } \| { kind: 'undelete' }`.<br>• `runReviewAction(placeId, action): Promise<void>`: `assertOnline()`, rồi gọi đúng hàm repository theo `kind`.<br>• JSDoc nêu quyền (P8, P9) |
| `web/src/features/review/reviewQueries.ts` | `useReviewAction()` = `useMutation<void, unknown, { placeId: string; action: ReviewAction }>`. Thành công thì làm mới `QUERY_KEYS.places` và `QUERY_KEYS.place(placeId)` |
| `web/src/features/review/reviewPanelState.ts` | Hàm thuần `getReviewPanelState(place: Pick<Place, 'userId' \| 'reviewStatus' \| 'reviewNote' \| 'deletedAt'>, role: Role, currentUserId: string \| null): ReviewPanelState`.<br>Kết quả là một trong:<br>• `{ kind: 'none' }`<br>• `{ kind: 'deleted'; canUndelete }`<br>• `{ kind: 'pending'; canDecide }`<br>• `{ kind: 'rejected'; note; canResubmit }`<br>Thứ tự xét:<br>1. `deletedAt` khác null → `deleted`, `canUndelete = hasRole(role, 'manager')`.<br>2. `pending` → `canDecide = hasRole(role, 'manager')`.<br>3. `rejected` → `canResubmit = userId === currentUserId`.<br>4. Còn lại → `none` |
| `web/src/features/review/reviewPanelState.test.ts` | • Quán đã duyệt → `none`.<br>• `pending`: manager được duyệt; người tạo là user thì không.<br>• `rejected`: người tạo được gửi lại, có lý do; manager không phải người tạo thì không được gửi lại.<br>• Đã xoá: manager được khôi phục.<br>• Đã xoá được xét trước `pending` |
| `web/src/features/review/PlaceReviewPanel.tsx` | **Props** `{ place: PlaceWithRelations; role: Role; currentUserId: string \| null; isOnline: boolean }`. Kết quả `none` thì trả `null`. Còn lại vẽ nhóm `wtg-group`, tiêu đề "Duyệt quán".<br>**Nội dung theo kết quả**<br>• `deleted`: "Quán này đã bị xoá." Nếu `canUndelete && isOnline` thì có nút "Khôi phục".<br>• `pending` + `canDecide`: "Quán đang chờ duyệt." Nếu online thì có nút "Duyệt" (màu `success`) và "Từ chối" (`danger`, `fill="outline"`) cạnh nhau.<br>• `pending` mà không `canDecide`: "Quán đang chờ quản lý duyệt."<br>• `rejected`: "Lý do từ chối: {note}", hoặc "Quán bị từ chối, không có lý do." Nếu `canResubmit && isOnline` thì có nút "Gửi duyệt lại".<br>**Khi bấm nút**<br>• "Duyệt": `useIonAlert` hỏi lại. Tiêu đề "Duyệt quán", nội dung `Duyệt "{tên}"? Mọi người sẽ thấy quán này.`, nút Huỷ / Duyệt.<br>• "Từ chối": `useIonAlert`. Tiêu đề "Từ chối quán", nội dung `Từ chối "{tên}"?`, ô `textarea` tên `note`, gợi ý "Lý do (không bắt buộc)", tối đa 1000 ký tự. Nút Huỷ / Từ chối (`destructive`). Lý do trống sau `trim` thì gửi `null`.<br>• "Gửi duyệt lại", "Khôi phục": chạy ngay, không hỏi.<br>**Kết quả**<br>• Thành công: toast 1500 ms "Đã duyệt" / "Đã từ chối" / "Đã gửi duyệt lại" / "Đã khôi phục".<br>• Lỗi: alert "Lỗi", nội dung `toUserMessage`, nút "Đóng".<br>• Các nút tắt khi `isPending`.<br>Mọi nút có `className="wtg-tap-target"` |

### 3.2 File sửa

| File | Thay đổi |
|---|---|
| `features/places/types.ts` | `Place` thêm 2 trường:<br>• `reviewNote: string \| null`: lý do từ chối; chỉ người tạo và manager/admin thấy.<br>• `deletedAt: string \| null`: thời điểm xoá mềm; chỉ manager/admin thấy quán đã xoá.<br>Cập nhật JSDoc |
| `features/places/placeRepository.ts` | **Đọc**<br>• `PLACE_COLUMNS` và `PlaceColumnsRow` thêm `review_note`, `deleted_at`; `mapPlaceColumns` chép 2 trường mới.<br>• `listPlaces` thêm `.is('deleted_at', null)` (P8).<br>**Xoá** (không còn ghi thẳng): `toPlaceColumns`, `insertPlace`, `updatePlace`, `deletePlaceRow`, `replaceJoinRows`, `replacePlaceTags`, `replacePlaceCategories`, kiểu `JoinTable` / `JoinColumn`.<br>**Thêm**, mỗi hàm gọi RPC qua `assertNoError(supabase.rpc(…))`:<br>• `createPlaceRecord(placeId, payload: PlacePayload)` → `create_place`<br>• `updatePlaceRecord(placeId, payload)` → `update_place`<br>• `softDeletePlace(placeId)` → `delete_place`<br>Cập nhật JSDoc |
| `features/places/placeRepository.test.ts` | Hàm dựng dòng thêm `review_note: null`, `deleted_at: null`. Thêm 1 test: `reviewNote`, `deletedAt` chép đúng |
| `features/photos/photoService.ts` | • `addPhotos` → `uploadPhotos(placeId, files, existingCount: number, onProgress?)` trả `UploadPhotosResult { uploaded: PlacePayloadPhoto[]; errors: PhotoUploadFailure[] }`. Chỉ tải file lên, không chèn dòng `photos`. Còn lại giữ nguyên luật: tối đa `20 − existingCount` ảnh, 25 MB, tuần tự, nén JPEG, đường dẫn `<user_id>/<place_id>/<photo_id>.jpg`. Ảnh tải lên được thì thêm `{ id, storage_path, mime_type: 'image/jpeg', width, height, size_bytes }`.<br>• Xoá `removePhoto` (file đang dùng không xoá được nữa, P5–P6).<br>• Thêm `discardUploadedPhotos(photos: readonly PlacePayloadPhoto[]): Promise<void>`: gọi `removePhotoObjects`; lỗi thì `logger.error('uploaded_photo_cleanup_failed', { count, message })`, không ném lỗi.<br>• JSDoc của `cleanupOrphanPhotos` theo định nghĩa mới (P6) |
| `features/photos/photoRepository.ts` | Xoá `insertPhoto`, `InsertPhotoInput`, `deletePhotoRow`. Cập nhật JSDoc `listOrphanPhotoPaths` (P6) |
| `features/photos/photoStorage.ts` | Xoá `removePhotoObject` (không còn ai gọi) |
| `features/places/placeService.ts` | **`createPlace(input, photos, onProgress)`**<br>1. `assertOnline()`; `placeId = crypto.randomUUID()`.<br>2. `uploadPhotos(placeId, photos, 0, onProgress)`.<br>3. `createPlaceRecord(placeId, buildPlacePayload(input, uploaded))`. Lỗi thì `discardUploadedPhotos(uploaded)` rồi ném lại.<br>4. `upsertPersonalState`.<br>5. Trả `{ placeId, photoErrors }`.<br>**`updatePlace(id, input, newPhotos, removedPhotos, onProgress)`**<br>1. `assertOnline()`; `getPlace(id)`.<br>2. Ảnh giữ lại = ảnh hiện có trừ `removedPhotos` (so theo id), đổi bằng `toPayloadPhoto`.<br>3. `uploadPhotos(id, newPhotos, số ảnh giữ lại, onProgress)`.<br>4. `updatePlaceRecord(id, buildPlacePayload(input, [...giữ lại, ...uploaded]))`. Lỗi thì xoá file vừa tải như trên.<br>5. `upsertPersonalState`.<br>6. Trả `{ placeId: id, photoErrors }`.<br>**`deletePlace(placeId: string)`**: `assertOnline()`, `softDeletePlace`.<br>Cập nhật JSDoc: một lần lưu = một phiên bản (P2, P4); ảnh bị gỡ giữ file (P5); xoá mềm (P8) |
| `features/places/placeQueries.ts` | `useDeletePlace`: biến của mutation đổi thành `placeId: string`. Thành công thì làm mới `['places']` và `['places', id]` |
| `features/places/PlaceFormPage.tsx` | `handleDelete`:<br>• nội dung hỏi lại đổi thành `Xoá "{tên}"? Quản lý có thể khôi phục lại địa điểm này.`;<br>• gọi `deletePlaceMutation.mutateAsync(current.id)` |
| `features/places/PlaceDetailPage.tsx` | • Vẽ `<PlaceReviewPanel place={place} role={role} currentUserId={user?.id ?? null} isOnline={isOnline} />` ngay dưới hàng nhãn duyệt / trạng thái / sao.<br>• Nút "Sửa" và "Sửa đánh giá" chỉ hiện khi `place.deletedAt === null`.<br>• Cập nhật JSDoc |
| `features/roles/permissions.ts` | `canEditPlace`: kiểu `Pick` thêm `'deletedAt'`, điều kiện thành `place.deletedAt === null && (…)` (khớp `can_edit_place` mới). Cập nhật JSDoc |
| `features/roles/permissions.test.ts` | Thêm `deletedAt: null` vào các quán thử. Thêm test: quán đã xoá thì manager cũng không sửa được |
| `lib/errors.ts` | Nhánh `ApiError` của `toUserMessage` thêm 4 mã của P14 (giữ `23505`). Cập nhật comment |
| Test: `categories/categoryRules.test.ts`, `home/dailyPick.test.ts`, `places/placeCache.test.ts`, `places/placeFilters.test.ts` | Thêm `reviewNote: null, deletedAt: null` vào hàm dựng `Place` |
| `web/package.json`, `web/package-lock.json` | `0.5.0` (dòng 3 và 9 của lock, không đụng dòng khác) |

**Không đổi:** `HomePage`, swipe deck, trang tìm, Yêu thích, Gần tôi, `PersonalStateSheet`, `ReviewStatusBadge`, `PlaceCard`, `SettingsPage`, `App.tsx`, `AuthProvider` (vẫn gọi `cleanupOrphanPhotos`), server, jobs, CI.

---

## 4. Tài liệu

| File | Thay đổi |
|---|---|
| `docs/SETUP.md` bước 5 | Thêm dòng 12: `supabase/migrations/20261215000100_review_versions_audit.sql` (duyệt, phiên bản, nhật ký, `docs/PLAN-SELFHOST-2B.md`). Thêm dòng 13: `supabase/migrations/20261215000200_place_writes_via_functions.sql`, **chỉ chạy khi web 0.5.0 trở lên đã lên** |
| `docs/SELFHOST.md` mục 9 bước 2 | Sau câu "Cài mới: … đợt 2a …", thêm câu cho cài mới: chạy migration 2b-1, rồi 2b-2 (chỉ khi web 0.5.0 trở lên đã lên) |
| `docs/SELFHOST.md` mục 13 | Dòng Nhật ký (bước cuối) |
| File kế hoạch này | Mục "Kết quả" (bước cuối) |

---

## 5. Thứ tự triển khai và GATE

1. **Claude viết** code, migration, file kiểm, tài liệu, và kịch bản T1–T17, D1–D4 trong scratchpad.
   - Chạy kiểm cục bộ: lint, typecheck, test, build, check:size, prettier `--check` trên các file code đã đổi.
   - Chưa `git add`.
2. **Sao lưu.** `[USER]` chạy `sudo systemctl start wheretogo-backup.service`. Claude kiểm qua SSH: có thư mục sao lưu mới.
3. **GATE A** (laptop)
   - `[USER]` Trong Studio, chạy lần lượt và gửi kết quả: PHẦN TRƯỚC → migration 1 → PHẦN SAU-1.
   - Claude đối chiếu. Rồi kiểm cấu trúc qua SSH: thuộc tính và quyền gọi của hàm, policy, trigger, quyền trên bảng mới.
   - Claude chạy T1–T17 (ROLLBACK) rồi chạy lại PHẦN SAU-1.
4. **GATE B** (dev server trỏ laptop). Claude chạy `web-dev` trong Browser pane. Không dán link Maps (P20). Sau mỗi bước, Claude kiểm database qua SSH.
   - `[USER]` Tài khoản chủ A:
     - B1: Cài đặt ghi `0.5.0` và "Quản trị viên".
     - B2: thêm quán thử P1 (1 nhóm, 2 ảnh bất kỳ trên máy) → mở P1 thấy 2 ảnh. DB: phiên bản 1, dòng `place_create`.
     - B3: sửa P1: đổi tên, gỡ 1 ảnh, thêm 1 ảnh → đúng 2 ảnh. DB: phiên bản 2; file ảnh bị gỡ vẫn còn.
     - B4: xoá P1 → P1 biến khỏi trang chủ. Mở link P1 (Claude gửi) → "Quán này đã bị xoá" → bấm "Khôi phục" → P1 về lại danh sách.
   - `[USER]` Đăng xuất, đăng nhập tài khoản phụ C:
     - B5: thêm quán thử P2 → nhãn "Chờ duyệt", khung ghi "Quán đang chờ quản lý duyệt.", không có nút Duyệt.
   - `[USER]` Tài khoản A:
     - B6: mở link P2 → có Duyệt / Từ chối → Từ chối với lý do "Thử từ chối".
   - `[USER]` Tài khoản C:
     - B7: P2 có nhãn "Bị từ chối", dòng "Lý do từ chối: Thử từ chối" → bấm "Gửi duyệt lại" → nhãn thành "Chờ duyệt".
   - `[USER]` Tài khoản A:
     - B8: mở P2 → Duyệt (có hỏi lại) → nhãn mất; P2 hiện ở trang chủ.
   - `[USER]` Tài khoản C:
     - B9: P2 chỉ còn nút "Sửa đánh giá", lưu được. Vuốt thẻ và Yêu thích vẫn chạy.
   - Giữ P1 và P2 tới GATE D.
5. **Commit.** Claude `git add` đúng các file ở mục 3–4, 2 migration, file kiểm, file kế hoạch này. `[USER]` commit (không chạy `git add .`), rồi push.
6. **CI.** Claude kiểm `ci` và `deploy-web` qua GitHub API. Đỏ thì dừng.
7. **GATE C** (iPhone, tài khoản A). `[USER]` Đóng hẳn rồi mở lại app và kiểm:
   - Cài đặt ghi `0.5.0`;
   - danh sách; ảnh của P1;
   - sửa P1 và thêm 1 ảnh chụp bằng iPhone;
   - Yêu thích, vuốt thẻ;
   - offline vẫn xem được danh sách.
8. **GATE D**
   - `[USER]` Studio: migration 2 → PHẦN SAU-2, gửi kết quả.
   - Claude kiểm qua SSH và chạy D1–D4 (ROLLBACK).
   - `[USER]` Trên iPhone: sửa P1 lần nữa (lưu được), rồi xoá P1 và P2 (xoá mềm) → cả hai biến khỏi danh sách.
9. **Ghi kết quả.** Claude ghi mục "Kết quả" của file này và dòng Nhật ký trong `SELFHOST.md`, cập nhật memory, `git add` 2 file. `[USER]` commit, push.

---

## 6. Rủi ro và cách xử lý

| Rủi ro | Cách xử lý |
|---|---|
| Migration 1 lỗi giữa chừng | Cả file là một giao dịch, không dùng bảng tạm (tránh lỗi `category_map` của 2a): lỗi thì không đổi gì. Gửi lỗi cho Claude, quay về PLAN |
| Hàm hoặc policy sai làm lộ hay khoá dữ liệu | T1–T17 trước khi đụng tới web; có bản sao lưu ở bước 2 |
| App 0.4.0 ghi thẳng trong khoảng giữa (không có phiên bản, nhật ký; xoá là xoá hẳn) | P17: không thêm, sửa, xoá quán cho tới GATE C |
| Ảnh bị gỡ và ảnh của quán đã xoá giữ file mãi, tốn đĩa | Với số quán hiện nay, dung lượng không đáng kể. Dọn phiên bản cũ là việc "Sau" |
| Ảnh của đề xuất bị từ chối hoặc bị rút thành mồ côi | P33 (định nghĩa mới) dọn khi người gửi mở app, sau 1 giờ |
| Manager xem được mọi file ảnh (policy select) | Chấp nhận: manager được tin, và cần xem ảnh đề xuất, lịch sử ở 2c |
| Tài khoản `postgres` vẫn tắt được trigger nhật ký | Chỉ người vào được laptop mới làm được; nhật ký chặn mọi vai trò của app. Chấp nhận |
| Hai người lưu cùng một quán cùng lúc | Hàm khoá dòng quán trước. Người lưu sau ghi đè người trước, như hiện nay, nhưng cả hai bản đều còn trong lịch sử phiên bản |
| Id quán do web tự sinh bị trùng | Gần như không xảy ra; nếu trùng thì `create_place` lỗi `23505` ("Dữ liệu này đã tồn tại.") |
| Ở 2b manager chưa có hàng chờ duyệt | Như 2a: mở bằng link. Hàng chờ có ở 2c |
| Tên người trên Google đổi sau này | Nhật ký giữ tên lúc ghi (P13) |
| Mất mạng laptop lúc chạy SQL trong Studio | Giao dịch không commit thì không đổi gì; chạy lại cả file |

---

## 7. Checklist

```
IMPLEMENTATION CHECKLIST:
1. Tạo supabase/migrations/20261215000100_review_versions_audit.sql đúng mục 2.1 (A–I), dùng đúng câu nhật ký ở mục 2.2.
2. Tạo supabase/migrations/20261215000200_place_writes_via_functions.sql đúng mục 2.3.
3. Tạo supabase/checks/20261215000100_verify.sql đúng mục 2.4 (PHẦN TRƯỚC, SAU-1, SAU-2).
4. Viết kịch bản T1–T17 (mục 2.5) và D1–D4 (mục 2.6) trong scratchpad, không đưa vào repo.
5. Sửa features/places/types.ts (reviewNote, deletedAt).
6. Tạo features/places/placePayload.ts và placePayload.test.ts.
7. Sửa features/photos/photoService.ts, photoRepository.ts, photoStorage.ts.
8. Sửa features/places/placeRepository.ts và placeRepository.test.ts.
9. Sửa features/places/placeService.ts và placeQueries.ts.
10. Sửa features/places/PlaceFormPage.tsx (hỏi lại khi xoá, gọi bằng id).
11. Sửa features/roles/permissions.ts và permissions.test.ts (deletedAt).
12. Tạo features/review/: reviewRepository.ts, reviewService.ts, reviewQueries.ts, reviewPanelState.ts, reviewPanelState.test.ts, PlaceReviewPanel.tsx.
13. Sửa features/places/PlaceDetailPage.tsx (khung Duyệt quán, ẩn nút sửa khi quán đã xoá).
14. Sửa lib/errors.ts (4 mã lỗi P14).
15. Thêm reviewNote, deletedAt vào hàm dựng Place trong 4 file test.
16. Đổi phiên bản web 0.5.0 (package.json, package-lock.json dòng 3 và 9).
17. Chạy lint, typecheck, test, build, check:size, prettier --check trên file code đã đổi; sửa tới khi đạt.
18. Sửa docs/SETUP.md bước 5 và docs/SELFHOST.md mục 9 (mục 4).
19. [USER] Chạy sao lưu thủ công; Claude kiểm có bản sao lưu mới.
20. [GATE A] [USER] Studio: PHẦN TRƯỚC → migration 1 → PHẦN SAU-1, gửi kết quả. Claude đối chiếu, kiểm cấu trúc, chạy T1–T17 (ROLLBACK), chạy lại PHẦN SAU-1. Sai thì dừng, quay về PLAN.
21. [GATE B] Claude chạy web-dev trong Browser pane; [USER] kiểm B1–B9 bằng tài khoản A và tài khoản phụ C; Claude kiểm database sau mỗi bước; giữ P1, P2.
22. Claude git add các file của 2b; [USER] commit (không git add .) và push.
23. Claude kiểm ci và deploy-web; đỏ thì dừng.
24. [GATE C] [USER] Kiểm trên iPhone (0.5.0, danh sách, ảnh P1, sửa P1 và thêm ảnh, Yêu thích, vuốt, offline).
25. [GATE D] [USER] Studio: migration 2 → PHẦN SAU-2; Claude kiểm qua SSH và chạy D1–D4 (ROLLBACK); [USER] trên iPhone sửa P1, rồi xoá P1 và P2.
26. Claude ghi mục Kết quả của file này, dòng Nhật ký SELFHOST.md mục 13, cập nhật memory, git add 2 file; [USER] commit, push.
```

---

## Kết quả

**Kết quả kiểm (2026-12-15 → 2026-12-19).**

- Bước 17: prettier, typecheck, lint (0 lỗi, 1 cảnh báo có sẵn ở `PlaceFormPage.tsx`), vitest (29 file, 195 test), build, check:size đều đạt. File mới và file sửa không có ký tự CR.
- Bước 19: bản sao lưu `2026-12-15_144616`.
- GATE A đạt (16/12):
  - PHẦN TRƯỚC khớp cả 11 dòng. Migration 1 chạy trong Studio. PHẦN SAU-1 khớp cả 12 dòng.
  - Cấu trúc đúng mục 2.1: 27 hàm có `search_path = public`; hàm nội bộ không gọi được bằng `authenticated`, `anon`; policy, trigger, khoá ngoại đúng.
  - T1–T17 đạt (24 lỗi mong đợi, đúng chỗ). Sau ROLLBACK, PHẦN SAU-1 và số dòng không đổi.
- GATE B đạt (16–17/12, dev server, tài khoản A và tài khoản phụ C):
  - B1–B5 đạt. P1 có phiên bản 1 `create`, rồi phiên bản 2 `update`. File ảnh bị gỡ ở B3 vẫn còn và vẫn tính là đang dùng (có trong phiên bản 1). Xoá rồi khôi phục P1 được.
  - B6 lần đầu: từ chối P2 nhưng `review_note` rỗng. Claude thử riêng ô nhập của `useIonAlert` trong Browser pane: gõ chữ thì nút Từ chối nhận đúng lý do, nên code chạy đúng; lần đó trình duyệt không ghi nhận phím nào. User chọn làm lại: C gửi duyệt lại, A từ chối với lý do "thử từ chối".
  - B7–B9 đạt. C chấm P2 3 sao, vuốt P1; P2 vẫn trong Yêu thích của C.
- Bước 22–23: commit `1480166` (33 file); ci và deploy-web xanh; GitHub Pages phục vụ 0.5.0.
- GATE C đạt trên iPhone (17/12): P1 có 3 ảnh, phiên bản 3 `update`, dòng `place_update`; có 1 lần vuốt mới của A.
- GATE D đạt (19/12):
  - Migration 2 chạy trong Studio, kết quả "Success. No rows returned". PHẦN SAU-2 cả 3 dòng = 0.
  - Qua SSH: 4 bảng `places`, `place_categories`, `place_tags`, `photos` chỉ còn policy `*_select`, RLS vẫn bật. `authenticated` chỉ còn REFERENCES, SELECT, TRIGGER, TRUNCATE trên 4 bảng, không còn quyền ghi theo cột.
  - D1–D4 đạt: D1, D2 bốn lần 42501; D3 phiên bản của P1 từ 3 lên 4; D4 `pending`. Sau ROLLBACK, P1 vẫn 3 phiên bản, không có quán thử của D4, nhật ký vẫn 11 dòng.
  - iPhone, tài khoản A: sửa giá P1 → phiên bản 4 `update`, dòng `place_update`. Xoá P1 rồi P2 → `deleted_at` có giá trị, người xoá là A, 2 dòng `place_delete`; cả hai biến khỏi danh sách.
  - Sao lưu tự động lúc 03:00 vẫn chạy mỗi ngày (bản gần nhất `2026-12-19_030008`).
- Số dòng cuối: 9 quán (7 hiện, 2 đã xoá mềm là P1 và P2), 12 phiên bản, 14 dòng nhật ký, 0 đề xuất, 3 dòng `photos` (của P1), 4 file ảnh, 11 dòng `place_user_state`, 9 lần vuốt.

**Lệch so với kế hoạch (để REVIEW).**

- Migration 1:
  - `set_user_role` báo `owner_role_locked` bằng mã `P0001`, không thuộc 4 mã của P14, nên web hiện thông báo lỗi chung.
  - Câu nhật ký lấy tên người từ `full_name` của tài khoản Google.
- Web: khung "Duyệt quán" thêm `marginTop: 16` và `whiteSpace: pre-line` cho dòng lý do (mục 3.1 không ghi).
- Kịch bản thử:
  - T12 bật `storage.allow_delete_query` bằng `set_config` để giả lời gọi xoá của Storage API, vì trigger `protect_objects_delete` chặn xoá thẳng `storage.objects`.
  - T17 chèn quán không đặt id (để database tự sinh).
- GATE A: user dán cả file kiểm vào Studio, rồi chạy PHẦN SAU-1 trước migration 1; cả hai lần báo `42P01 relation "public.place_versions" does not exist`, database không đổi (Claude kiểm qua SSH). Theo đề nghị của user, Claude tách thành 5 file, mỗi file một bước, trong scratchpad (chép nguyên từ repo, so bằng `cmp`). User không gửi thông báo Studio của migration 1, chỉ gửi kết quả PHẦN SAU-1.
- GATE B: B6 làm lại, thêm 2 bước ngoài kế hoạch (C gửi duyệt lại, A từ chối lần 2).
- GATE C: ảnh thêm vào P1 là 619×495, 28 KB, có thể không phải ảnh vừa chụp bằng camera iPhone. Lưu vẫn đúng.

**Ghi chú (không phải lệch).**

- `service_role` có mọi quyền trên `audit_log`, `place_versions`, `place_proposals` (mặc định của Supabase). Trigger vẫn chặn sửa, xoá nhật ký.
- `anon` vẫn có INSERT, UPDATE, DELETE trên 4 bảng quán; `anon` và `authenticated` có TRUNCATE (mặc định của Supabase; kế hoạch chỉ thu quyền ghi của `authenticated`). Ghi bằng `anon` vẫn bị chặn vì RLS bật và không còn policy ghi; TRUNCATE không gọi được qua API.
- Đường SSH qua VPN (`10.10.0.42`) hết thời gian chờ vài lần khi VPN tắt; dùng đường Tailscale thay thế.
