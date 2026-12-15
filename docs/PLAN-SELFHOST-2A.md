# KẾ HOẠCH TỰ HOST — ĐỢT 2a: KHO CHUNG VÀ VAI TRÒ

Ngày: 2026-12-11. Chế độ: **PLAN** (chưa thực hiện cho tới khi user gõ `ENTER EXECUTE MODE`).
Nguồn quyết định: hội thoại RESEARCH/INNOVATE ngày 2026-12-08 và 2026-12-11 (user chọn "Theo gợi ý" cho 10 vùng, bỏ nhóm "Nhà", tự xoá quán "Chung cư The Easter City" sau).
Quy ước giống PLAN-SELFHOST-1.md: `[USER]` = bước chỉ user làm được; `[GATE]` = dừng, chờ user gửi kết quả và Claude đối chiếu; `P#` = mặc định kỹ thuật do kế hoạch này đặt, user duyệt cùng kế hoạch.
Ký hiệu: `<owner_id>` = id tài khoản chủ (tài khoản Google chính của user). Claude gửi giá trị trong chat; KHÔNG ghi vào repo.
Nguyên tắc code: skill `code-design-principles`; JSDoc tiếng Việt; component `export function X(props: XProps): React.JSX.Element`; test Vitest tên tiếng Việt.
Bảo mật khi làm: Claude không mở, không in file `.env*`, không gõ mật khẩu, không đăng nhập thay user. SSH chỉ để đọc và chạy lệnh kiểm; phép thử ghi dữ liệu chỉ chạy trong một giao dịch kết thúc bằng ROLLBACK.

---

## 0. Phạm vi

**Có trong 2a**

1. Ba vai trò `user`, `manager`, `admin` lưu trong bảng; tài khoản chủ được bảo vệ ở mức database.
2. Kho quán chung:
   - quán đã duyệt: mọi người đăng nhập đều thấy;
   - quán chưa duyệt: chỉ người tạo và manager/admin thấy.
3. Tách dữ liệu riêng mỗi người (sao, ghi chú, trạng thái, điểm vuốt, Yêu thích) sang bảng `place_user_state`. Lần đi và lượt vuốt vẫn riêng như cũ.
4. Nhóm và nhãn thành bộ chung, chỉ admin tạo, sửa, xoá. Gộp các bộ cũ theo tên, bỏ nhóm "Nhà".
5. 5 quán hiện có thành quán chung đã duyệt. Phần riêng của mỗi quán chuyển sang dữ liệu riêng của người đã tạo quán.
6. Quyền xem ảnh theo quyền xem quán.
7. Giao diện tối thiểu:
   - ẩn những gì vai trò không được làm;
   - nhãn "Chờ duyệt" / "Bị từ chối";
   - sheet "Sửa đánh giá" cho người không sửa được quán;
   - Cài đặt hiện vai trò.

**Hành vi sau 2a**
- Tài khoản chủ (admin) dùng app gần như cũ. Quán admin thêm được duyệt ngay.
- Tài khoản khác thấy cả 5 quán, có sao, ghi chú, trạng thái, Yêu thích, lần đi và điểm vuốt riêng.
- Tài khoản khác thêm quán thì quán ở trạng thái "Chờ duyệt", chỉ người đó và admin thấy.
- Chưa có cách duyệt trong app: quán chờ duyệt cứ ở đó tới đợt 2b.
- Đăng ký vẫn TẮT. Vai trò chỉ đổi được bằng Studio.

**Không có trong 2a**

| Hạng mục | Đợt |
|---|---|
| Duyệt / từ chối, đề xuất sửa hoặc xoá quán chung, gửi duyệt lại | 2b |
| Lưu phiên bản quán (`place_versions`), khôi phục bản cũ, xoá mềm | 2b |
| Nhật ký thao tác, hàm đổi vai trò | 2b |
| Trang hàng chờ duyệt, lịch sử phiên bản, quản lý người dùng, nhật ký, "Đề xuất của tôi" | 2c |
| Mở đăng ký cho người lạ | 2c (cuối) |
| "Hot" chung, sao trung bình | Sau |

---

## 1. Bảng mặc định kỹ thuật của 2a

| # | Hạng mục | Mặc định |
|---|---|---|
| P1 | Vai trò | `user` < `manager` < `admin`. Bảng `public.user_roles` (mỗi tài khoản tối đa 1 dòng). Không có dòng = `user` |
| P2 | Tài khoản chủ | Bảng `public.app_owner` đúng 1 dòng. Id KHÔNG nằm trong migration: user chạy đoạn "đặt chủ" trong Studio (mục 2.2) |
| P3 | Bảo vệ chủ | Trigger trên `user_roles`: không ai sửa hay xoá dòng của chủ (kể cả admin, kể cả qua hàm ở 2b). Chèn dòng của chủ chỉ được với vai trò `admin` |
| P4 | Kiểm quyền | Hàm `security definer` đọc bảng mỗi lần (đổi vai trò có hiệu lực ngay): `my_role()`, `has_role(text)`, `can_view_place(uuid)`, `can_edit_place(uuid)` |
| P5 | Ai thấy quán | `review_status = 'approved'`: mọi người đăng nhập. `pending` / `rejected`: người tạo và manager/admin |
| P6 | Ai sửa, xoá quán | Manager/admin: mọi quán. User: chỉ quán mình tạo mà chưa được duyệt. Xoá vẫn là xoá hẳn trong 2a (xoá mềm ở 2b) |
| P7 | Trạng thái duyệt khi thêm quán | Trigger: người thêm là manager/admin thì `approved`, còn lại `pending`. App không ghi được `review_status`, `user_id`, `created_at` (quyền theo cột) |
| P8 | `places.user_id` | Giữ tên cột, nghĩa mới là "người tạo quán". Không đổi tên |
| P9 | Dữ liệu riêng | Bảng `place_user_state` (khoá `user_id` + `place_id`). Web vẫn gộp vào kiểu `Place` như hiện nay. Chưa có dòng thì dùng mặc định: `not_visited`, sao `null`, ghi chú `null`, điểm 0, không Yêu thích |
| P10 | Sắp xếp "Mới cập nhật" | `places.updated_at` chỉ đổi khi lưu trường chung. Thêm lần đi (đổi trạng thái thành "Đã đi") và lưu sheet "Sửa đánh giá" không còn đẩy quán lên đầu (khác hiện tại). Lưu form "Sửa" vẫn đẩy lên như cũ, vì form luôn gửi lại các trường chung |
| P11 | Danh sách ở trang chủ, vuốt thẻ, tìm, Yêu thích, Gần tôi | Quán đã duyệt + quán chưa duyệt do CHÍNH MÌNH tạo. Manager không thấy quán chờ duyệt của người khác trong các danh sách này (xem ở trang duyệt của 2c); mở thẳng link vẫn xem được |
| P12 | Gộp nhóm, nhãn | Theo tên không phân biệt hoa thường; giữ dòng có `created_at` sớm nhất, bằng nhau thì `id` nhỏ hơn. Xoá nhóm "Nhà". Tên duy nhất toàn hệ thống |
| P13 | Quyền nhóm, nhãn | Mọi người đăng nhập đọc được. Chỉ admin tạo, sửa, xoá. Chip "Nhóm mới" / "Nhãn mới" và mục "Quản lý nhóm" / "Quản lý nhãn" chỉ hiện với admin; vào thẳng đường dẫn thì chuyển về Cài đặt |
| P14 | Ảnh | Giữ đường dẫn `<người tải>/<quán>/<ảnh>.jpg`. Xem: ai thấy quán thì thấy ảnh. Tải lên: chỉ vào thư mục của mình và chỉ khi sửa được quán. Xoá file: file trong thư mục của mình, hoặc manager/admin xoá file đang có dòng `photos` |
| P15 | Lần đi, lượt vuốt, dữ liệu riêng | Mỗi người chỉ đọc, ghi dòng của mình, và chỉ cho quán mình thấy |
| P16 | Người không sửa được quán | Nút "Sửa" ở trang chi tiết thành "Sửa đánh giá", mở sheet có trạng thái, sao, ghi chú của mình. Vào thẳng `#/places/:id/edit` thì hiện "Bạn không sửa được địa điểm này" |
| P17 | Nhãn trạng thái duyệt | `pending`: "Chờ duyệt" (màu `warning`); `rejected`: "Bị từ chối" (màu `danger`); `approved`: không hiện. Ở trang chi tiết và thẻ quán |
| P18 | Nhãn của trường riêng trong form | "Trạng thái của bạn", "Đánh giá của bạn" (đã có), "Ghi chú của bạn". Trang chi tiết: "Ghi chú của bạn" |
| P19 | Vai trò trong Cài đặt | Nhóm "Tài khoản" thêm dòng "Vai trò": `user` = "Người dùng", `manager` = "Quản lý", `admin` = "Quản trị viên" |
| P20 | Triển khai | 2 migration. Migration 1 chỉ THÊM và đổi quyền: web cũ vẫn chạy. Migration 2 xoá cột và hàm cũ, chạy SAU khi web mới đã lên và thử trên iPhone |
| P21 | Khoảng giữa migration 1 và lúc web mới lên | Không sửa sao, ghi chú, trạng thái, Yêu thích bằng app (web cũ còn ghi vào cột cũ, migration 2 sẽ xoá). Vuốt thẻ thì vẫn đúng (đã ghi sang bảng mới) |
| P22 | Hàm seed nhóm, nhãn mặc định | Migration 1 đổi thành hàm rỗng (web cũ gọi không lỗi). Web mới thôi gọi. Migration 2 xoá hẳn |
| P23 | Quán không còn nhóm | "Chung cư The Easter City" mất nhóm "Nhà" thành 0 nhóm. Migration không chặn; user tự xoá sau. Muốn sửa quán này thì form vẫn bắt chọn ít nhất 1 nhóm |
| P24 | Phiên bản web | `0.3.1` → `0.4.0`. Cache cũ đã lưu tự bỏ (buster theo phiên bản) |
| P25 | Sao lưu | `[USER]` chạy sao lưu thủ công ngay trước migration 1 |

---

## 2. Database

### 2.1 Migration 1: `supabase/migrations/20261211000100_shared_catalog_roles.sql`

Một giao dịch `begin; … commit;`. Đầu file ghi chú:
- mục đích (2a, file kế hoạch này);
- chạy SAU "PHẦN TRƯỚC" của file kiểm và TRƯỚC đoạn "đặt chủ";
- chạy lại sẽ lỗi ở bước A (bảng đã có) và không đổi gì.

Mọi policy và hàm có truy vấn con đều ghi rõ tên bảng cho mọi cột (bài học P30).

**A. Vai trò**
1. Bảng `public.user_roles`:
   - `user_id uuid primary key references auth.users(id) on delete cascade`
   - `role text not null check (role in ('user','manager','admin'))`
   - `created_at timestamptz not null default now()`, `updated_at timestamptz not null default now()`
   - trigger `user_roles_set_updated_at` (before update, `public.set_updated_at()`).
2. Bảng `public.app_owner`:
   - `user_id uuid primary key references auth.users(id) on delete restrict`
   - `singleton boolean not null default true unique check (singleton)`.
3. Bật RLS cho cả 2 bảng, KHÔNG tạo policy. `revoke all … from anon, authenticated`; `grant select … to service_role`.
4. Hàm `public.my_role() returns text` (`language sql stable security definer set search_path = public`): vai trò của `auth.uid()` trong `user_roles`, không có dòng thì `'user'`.
5. Hàm `public.has_role(required text) returns boolean` (cùng thuộc tính):
   - `array_position(array['user','manager','admin'], my_role()) >= array_position(array['user','manager','admin'], required)`;
   - kết quả `null` (tên vai trò sai) thì `false`.
6. Hàm trigger `public.protect_owner_role()` (`plpgsql security definer set search_path = public`), gắn `before insert or update or delete on public.user_roles for each row`:
   - INSERT: nếu `new.user_id` là chủ mà `new.role <> 'admin'` thì `raise exception 'owner_role_locked'`;
   - UPDATE, DELETE: nếu `old.user_id` là chủ thì `raise exception 'owner_role_locked'`;
   - "là chủ" = `exists (select 1 from public.app_owner ao where ao.user_id = …)`.
7. `revoke execute` hàm 4–5 khỏi `public, anon`; `grant execute` cho `authenticated`. `revoke execute` hàm 6 khỏi `public, anon, authenticated`.

**B. Trạng thái duyệt của quán**
1. `alter table public.places add column review_status text not null default 'pending' check (review_status in ('pending','approved','rejected'))`.
2. `update public.places set review_status = 'approved'` (cả 5 quán).
3. Hàm trigger `public.set_place_review_status()` (`plpgsql security invoker set search_path = public`), gắn `before insert on public.places`: `new.review_status := case when public.has_role('manager') then 'approved' else 'pending' end`.
4. Hàm `public.can_view_place(p_place_id uuid) returns boolean` (`sql stable security definer set search_path = public`): `exists (select 1 from public.places p where p.id = p_place_id and (p.review_status = 'approved' or p.user_id = auth.uid() or public.has_role('manager')))`.
5. Hàm `public.can_edit_place(p_place_id uuid) returns boolean` (cùng thuộc tính): `exists (select 1 from public.places p where p.id = p_place_id and (public.has_role('manager') or (p.user_id = auth.uid() and p.review_status <> 'approved')))`.
6. `revoke execute` hàm 4–5 khỏi `public, anon`; `grant execute` cho `authenticated`.
7. Quyền theo cột trên `places`:
   - `revoke insert, update on public.places from authenticated`;
   - `grant insert (name, address, latitude, longitude, google_maps_url, google_place_ref, price_min_vnd, price_max_vnd, opening_hours, story, rating, notes, status) on public.places to authenticated`;
   - `grant update (` cùng danh sách `, favorited_at) on public.places to authenticated`;
   - `rating, notes, status, favorited_at` chỉ để web cũ chạy trong khoảng giữa (P21); migration 2 xoá cột thì quyền tự mất.

**C. Dữ liệu riêng**
1. Bảng `public.place_user_state`:
   - `user_id uuid not null default auth.uid() references auth.users(id) on delete cascade`
   - `place_id uuid not null references public.places(id) on delete cascade`
   - `rating smallint check (rating between 1 and 5)`
   - `notes text check (char_length(notes) <= 5000)`
   - `status text not null default 'not_visited' check (status in ('interested','not_visited','visited'))`
   - `interest_score integer not null default 0`
   - `favorited_at timestamptz`
   - `updated_at timestamptz not null default now()`
   - `primary key (user_id, place_id)`.
2. Index `place_user_state_place_idx on public.place_user_state (place_id)`.
3. Trigger `place_user_state_set_updated_at` (before update, `public.set_updated_at()`).
4. Chép dữ liệu: `insert into public.place_user_state (user_id, place_id, rating, notes, status, interest_score, favorited_at) select user_id, id, rating, notes, status, interest_score, favorited_at from public.places` (5 dòng).
5. Quyền: `revoke all … from anon, authenticated`; `grant select, insert, update, delete … to authenticated`; `grant select … to service_role`.

**D. Lượt vuốt cộng vào dữ liệu riêng**

`create or replace function public.apply_swipe_event_to_score()` (giữ `security invoker`, giữ 2 trigger cũ):
- INSERT: `insert into public.place_user_state (user_id, place_id, interest_score) values (new.user_id, new.place_id, new.delta) on conflict (user_id, place_id) do update set interest_score = public.place_user_state.interest_score + excluded.interest_score`; `return new`.
- DELETE: `update public.place_user_state set interest_score = interest_score - old.delta where user_id = old.user_id and place_id = old.place_id` (0 dòng là bình thường); `return old`.

**E. Nhóm, nhãn chung**
1. Bảng tạm `category_map` (`on commit drop`): `old_id`, `keep_id` = `first_value(id) over (partition by lower(name) order by created_at, id)` trên `public.categories`.
2. `insert into public.place_categories (place_id, category_id, user_id) select pc.place_id, m.keep_id, pc.user_id from public.place_categories pc join category_map m on m.old_id = pc.category_id where m.old_id <> m.keep_id on conflict do nothing`.
3. `delete from public.categories c using category_map m where c.id = m.old_id and m.old_id <> m.keep_id` (cascade gỡ dòng nối cũ).
4. `delete from public.categories where lower(name) = lower('Nhà')`.
5. Làm y hệt 1–3 cho `tags` / `place_tags` với bảng tạm `tag_map`.
6. `drop index public.categories_user_name_uidx`; `create unique index categories_name_uidx on public.categories (lower(name))`. Tương tự `tags_user_name_uidx` → `tags_name_uidx`.
7. `create or replace function public.seed_default_categories()` và `public.seed_default_tags()`: giữ chữ ký `returns void`, thân rỗng (`language plpgsql`, `begin return; end`), ghi chú "xoá ở migration 2".

**F. RLS các bảng public**

Xoá policy `owner_all` ở 8 bảng: `places`, `tags`, `place_tags`, `photos`, `visits`, `categories`, `place_categories`, `swipe_events`. Tạo policy mới, tất cả `to authenticated`. Các lệnh gọi `auth.uid()` và `has_role(…)` không phụ thuộc dòng thì bọc `(select …)`.

| Bảng | Policy | Điều kiện |
|---|---|---|
| `places` | `places_select` (select) | `review_status = 'approved' or user_id = auth.uid() or has_role('manager')` |
| | `places_insert` (insert) | check `user_id = auth.uid()` |
| | `places_update` (update) | using và check: `has_role('manager') or (user_id = auth.uid() and review_status <> 'approved')` |
| | `places_delete` (delete) | using như update |
| `place_user_state` | `place_user_state_own` (all) | using `user_id = auth.uid()`; check `user_id = auth.uid() and can_view_place(place_id)` |
| `categories`, `tags` | `<bảng>_select` (select) | `true` |
| | `<bảng>_insert` / `_update` / `_delete` | `has_role('admin')` (update: cả using và check) |
| `place_categories`, `place_tags` | `<bảng>_select` (select) | `can_view_place(place_id)` |
| | `<bảng>_insert` (insert) | check `can_edit_place(place_id)` |
| | `<bảng>_delete` (delete) | using `can_edit_place(place_id)` (không có policy update: app không sửa dòng nối) |
| `photos` | `photos_select` (select) | `can_view_place(place_id)` |
| | `photos_insert` (insert) | check `user_id = auth.uid() and can_edit_place(place_id)` |
| | `photos_update` (update) | using và check `can_edit_place(place_id)` |
| | `photos_delete` (delete) | using `can_edit_place(place_id)` |
| `visits`, `swipe_events` | `<bảng>_own` (all) | using `user_id = auth.uid()`; check `user_id = auth.uid() and can_view_place(place_id)` |

**G. Storage**

Xoá `place_photos_select_own`, `place_photos_insert_own`, `place_photos_delete_own`. Tạo trên `storage.objects`, `to authenticated`:
- `place_photos_select` (select): `bucket_id = 'place-photos' and ((storage.foldername(objects.name))[1] = auth.uid()::text or exists (select 1 from public.photos ph where ph.storage_path = objects.name and public.can_view_place(ph.place_id)))`.
- `place_photos_insert` (insert, check): `bucket_id = 'place-photos' and (storage.foldername(objects.name))[1] = auth.uid()::text and exists (select 1 from public.places p where p.id::text = (storage.foldername(objects.name))[2] and public.can_edit_place(p.id))`.
- `place_photos_delete` (delete): `bucket_id = 'place-photos' and ((storage.foldername(objects.name))[1] = auth.uid()::text or (public.has_role('manager') and exists (select 1 from public.photos ph where ph.storage_path = objects.name)))`.

Hàm `list_orphan_photo_paths` (P33) không đổi: vẫn chỉ tìm trong thư mục của chính mình.

### 2.2 Đoạn "đặt chủ" (chạy tay trong Studio, sau migration 1)

User thay `<owner_id>` bằng id Claude gửi trong chat. Thứ tự bắt buộc: dòng vai trò trước, rồi mới tới dòng chủ.
1. `insert into public.user_roles (user_id, role) values ('<owner_id>', 'admin');`
2. `insert into public.app_owner (user_id) values ('<owner_id>');`

Ghi đoạn này (để nguyên `<owner_id>`) vào `docs/SELFHOST.md` mục 9 và `docs/SETUP.md` bước 5. 3 tài khoản còn lại không có dòng nên là `user`.

### 2.3 Migration 2: `supabase/migrations/20261211000200_drop_personal_columns.sql`

Một giao dịch. Ghi chú đầu file: CHỈ chạy sau GATE C; an toàn khi chạy lại (`if exists`).
1. `drop trigger if exists places_set_updated_at on public.places`. Tạo lại `before update of name, address, latitude, longitude, google_maps_url, google_place_ref, price_min_vnd, price_max_vnd, opening_hours, story on public.places for each row execute function public.set_updated_at()`.
2. `alter table public.places drop column if exists rating, drop column if exists notes, drop column if exists status, drop column if exists interest_score, drop column if exists favorited_at`.
3. `alter table … drop column if exists user_id` cho `public.categories`, `public.tags`, `public.place_categories`, `public.place_tags`.
4. `drop function if exists public.seed_default_categories()`; `drop function if exists public.seed_default_tags()`.

### 2.4 File kiểm: `supabase/checks/20261211000100_verify.sql`

CHỈ ĐỌC, mỗi phần là MỘT câu select, cùng cách trình bày file kiểm đợt 1.
- **PHẦN TRƯỚC** (trước migration 1). Cột `bang | so_dong`, đếm: `places`, `categories`, `tags`, `place_categories`, `place_tags`, `photos`, `visits`, `swipe_events`, `auth.users`. Mong đợi: 5, 13, 3, 5, 0, 0, 0, 7, 4.
- **PHẦN SAU-1** (sau migration 1 và đoạn đặt chủ). Cột `muc | chi_tiet | so_luong`:

  | Mục | Mong đợi |
  |---|---|
  | `quan_da_duyet` | 5 |
  | `quan_chua_duyet` | 0 |
  | `du_lieu_rieng` (dòng `place_user_state`) | 5 |
  | `diem_lech` (quán có `places.interest_score` khác `place_user_state.interest_score` của người tạo) | 0 |
  | `nhom` (chi tiết = tên nhóm, cách nhau bằng dấu phẩy) | 4: Chỗ chơi, Du lịch, Quán ăn, Quán uống |
  | `nhan` | 1: Hẹn hò |
  | `quan_nhom` (dòng `place_categories`) | 4 |
  | `quan_khong_nhom` (chi tiết = tên quán) | 1: Chung cư The Easter City |
  | `admin` | 1 |
  | `chu` | 1 |
  | `policy_owner_all` (còn lại trong schema public) | 0 |
  | `policy_storage_cu` (3 tên `place_photos_*_own`) | 0 |

- **PHẦN SAU-2** (sau migration 2). Mọi mục mong đợi 0:
  - `cot_rieng_con_lai`: số cột `rating`, `notes`, `status`, `interest_score`, `favorited_at` còn trong `places`;
  - `cot_user_id_thua`: số cột `user_id` còn ở 4 bảng `categories`, `tags`, `place_categories`, `place_tags`;
  - `ham_seed_con_lai`.

### 2.5 Thử quyền bằng giao dịch ROLLBACK (Claude, qua SSH, sau đoạn đặt chủ)

**Cách chạy:**
- Một phiên `psql`, mỗi phép thử nằm trong `begin; … rollback;`.
- Đóng vai người dùng bằng `set local role authenticated` và `set_config('request.jwt.claims', '{"sub":"<id>","role":"authenticated"}', true)`.
- Tài khoản: A = chủ (admin), B = `ec57d1bc…` (user), C = `e9be8a2d…` (user).
- Dữ liệu thử tạo trong giao dịch nên mất hết khi ROLLBACK. Sau cùng Claude đếm lại để chắc PHẦN SAU-1 không đổi.

| # | Vai | Việc | Mong đợi |
|---|---|---|---|
| T1 | B | đếm `places` | 5 |
| T2 | B | `update` tên một quán của A | 0 dòng |
| T3 | B | chèn quán mới X | `review_status = 'pending'`; B đếm được 6 |
| T4 | B | gắn nhóm cho X; chèn một nhóm mới | gắn nhóm được; chèn nhóm lỗi `42501` |
| T5 | B | upsert `place_user_state` cho một quán của A, rồi đọc `place_user_state` | ghi được; chỉ thấy dòng của B |
| T6 | C | đếm `places`; đọc `place_user_state` của B | 5; 0 dòng |
| T7 | A | đếm `places`; `update` X; chèn nhóm; gọi `my_role()` | 6; 1 dòng; được; `admin` |
| T8 | postgres | đổi vai trò của A thành `user`; xoá dòng vai trò của A | cả hai lỗi `owner_role_locked` |
| T9 | B | chèn object `B/<X>/t.jpg` và object `B/<quán của A>/t.jpg` | được; lỗi policy |
| T10 | A rồi C | A chèn dòng `photos` và object cho một quán đã duyệt; C đếm object đó; C đếm object của X | 1; 0 |
| T11 | B | chèn `swipe_events` +1 cho một quán của A, rồi xoá lượt vuốt đó | điểm của B: 1, rồi 0; điểm của A không đổi |
| T12 | B | chèn quán Y, vuốt Y (+1), xoá Y | xoá được, không lỗi; không còn dòng `place_user_state`, `swipe_events` nào của Y |

Sai bất kỳ mục nào: dừng, quay về PLAN.

---

## 3. Web

### 3.1 File mới

| File | Nội dung |
|---|---|
| `web/src/features/roles/roleRepository.ts` | `export type Role = 'user' \| 'manager' \| 'admin'`. `fetchMyRole(): Promise<Role>` gọi `supabase.rpc('my_role')`; lỗi thì ném `mapPostgrestError`; giá trị lạ thì `logger.warn('unknown_role', { role })` và trả `'user'` |
| `web/src/features/roles/permissions.ts` | Hàm thuần:<br>• `ROLE_LABELS: Record<Role, string>` (P19)<br>• `hasRole(role, required): boolean` theo thứ tự P1<br>• `canManageTaxonomy(role)` = `hasRole(role, 'admin')`<br>• `canEditPlace(place: Pick<Place, 'userId' \| 'reviewStatus'>, role, currentUserId: string \| null)` = `hasRole(role, 'manager') \|\| (place.userId === currentUserId && place.reviewStatus !== 'approved')` |
| `web/src/features/roles/permissions.test.ts` | Bảng thử `hasRole` (9 cặp); `canEditPlace`: manager với quán người khác, user với quán mình chờ duyệt / đã duyệt, user với quán người khác chờ duyệt, `currentUserId` null; `canManageTaxonomy` cho 3 vai |
| `web/src/features/roles/roleQueries.ts` | `ROLE_QUERY_KEY = ['my-role'] as const`; `useMyRole()` = `useQuery({ queryKey: ROLE_QUERY_KEY, queryFn: fetchMyRole })` |
| `web/src/features/roles/RequireRole.tsx` | Props `{ minRole: Role; children: ReactNode }`. Chưa có dữ liệu vai trò thì không vẽ gì. Không đủ vai trò thì `<Navigate to="/settings" replace />`. Đủ thì vẽ `children` |
| `web/src/features/places/placeStatusOptions.ts` | `PLACE_STATUS_OPTIONS` (chuyển nguyên từ `STATUS_OPTIONS` trong `PlaceFormPage.tsx`) |
| `web/src/features/places/ReviewStatusBadge.tsx` | Props `{ status: PlaceReviewStatus }`; vẽ `IonBadge` theo P17; `approved` trả `null` |
| `web/src/features/places/PersonalStateSheet.tsx` | Props `{ place: PlaceWithRelations; isOpen: boolean; onDismiss: () => void }`.<br>• `IonModal` dạng sheet, tiêu đề "Đánh giá của bạn", nút "Huỷ" và "Lưu" trên header.<br>• Nội dung: `IonSegment` trạng thái (`PLACE_STATUS_OPTIONS`), `StarRatingInput`, `IonTextarea` ghi chú (tối đa 5000, có bộ đếm).<br>• Giá trị đầu lấy từ `place` mỗi lần mở.<br>• "Lưu" gọi `useUpdatePersonalState`: thành công thì toast "Đã lưu" và đóng; lỗi thì alert `toUserMessage` |
| `web/src/features/places/placeRepository.test.ts` | `mapPlaceRow`:<br>• có 1 dòng `place_user_state` thì lấy đúng 5 trường;<br>• mảng rỗng thì ra mặc định P9;<br>• `reviewStatus` và `userId` đúng;<br>• ảnh vẫn sắp theo `position` |

### 3.2 File sửa

| File | Thay đổi |
|---|---|
| `features/places/types.ts` | • Thêm `PlaceReviewStatus = 'pending' \| 'approved' \| 'rejected'`; `Place.reviewStatus`.<br>• JSDoc: `userId` = người tạo quán; 5 trường riêng là của người đang đăng nhập (`place_user_state`), mặc định theo P9.<br>• Thêm `PersonalStateInput { status; rating; notes }` |
| `features/places/placeRepository.ts` | • `PLACE_COLUMNS` chỉ còn cột chung + `review_status`; nhúng `place_user_state(rating, notes, status, interest_score, favorited_at)`.<br>• `mapPlaceRow` gộp phần tử đầu (hoặc mặc định P9).<br>• `toColumns` → `toPlaceColumns` (chỉ cột chung).<br>• `insertPlace` / `updatePlace` trả `Promise<string>` (id).<br>• `listPlaces(currentUserId)` thêm `.or('review_status.eq.approved,user_id.eq.<id>')` (P11).<br>• Hàm mới `upsertPersonalState(userId, placeId, patch)`: `upsert` vào `place_user_state` với `onConflict: 'user_id,place_id'`, chỉ gửi các trường có trong `patch`.<br>• `updatePlaceFavorite(userId, id, favoritedAt)` dùng upsert, trả `favorited_at`.<br>• Cập nhật JSDoc |
| `features/places/placeService.ts` | • `SavePlaceResult { placeId; photoErrors }`.<br>• `createPlace`: chèn quán → nhãn → nhóm → `upsertPersonalState` (trạng thái, sao, ghi chú của form) → ảnh.<br>• `updatePlace`: như cũ + `upsertPersonalState`.<br>• Hàm mới `updatePersonalState(placeId, input: PersonalStateInput)`.<br>• `setFavorite` lấy `userId` qua `getCurrentUserId()`.<br>• JSDoc ghi rõ quyền (P6) |
| `features/places/placeQueries.ts` | • `usePlaces` gọi `listPlaces(await getCurrentUserId())`.<br>• Thêm `useUpdatePersonalState()`: thành công thì làm mới `['places']` và `['places', id]` |
| `features/places/PlaceFormPage.tsx` | • Dùng `PLACE_STATUS_OPTIONS`.<br>• `navigate` theo `result.placeId`.<br>• Chế độ sửa mà `!canEditPlace(place, role, user?.id ?? null)` (sau khi tải xong quán và vai trò) thì vẽ `EmptyState` "Bạn không sửa được địa điểm này", có nút quay lại.<br>• Đổi tiêu đề nhóm theo P18 |
| `features/places/PlaceDetailPage.tsx` | • `ReviewStatusBadge` ngay dưới tên quán.<br>• Nút cuối trang: `canEditPlace` thì "Sửa" như cũ; ngược lại "Sửa đánh giá" (icon `starOutline`) mở `PersonalStateSheet`.<br>• "Ghi chú" → "Ghi chú của bạn" |
| `features/places/PlaceCard.tsx` | `ReviewStatusBadge` cạnh `StatusChip` |
| `features/visits/visitService.ts` | `addVisit` dùng `upsertPersonalState(userId, placeId, { status: 'visited' })` thay cho `update places`; cập nhật JSDoc |
| `features/swipe/swipeRepository.ts` | Chỉ JSDoc: trigger cộng vào `place_user_state.interest_score` của người vuốt |
| `features/categories/categoryRepository.ts` | Xoá `seedDefaultCategories` (và import thừa). JSDoc: nhóm chung, chỉ admin tạo/sửa/xoá |
| `features/tags/tagRepository.ts` | Xoá `seedDefaultTags` (và import thừa). JSDoc như trên |
| `features/auth/AuthProvider.tsx` | Bỏ 2 lệnh seed và import. Effect chỉ còn `cleanupOrphanPhotos`. Cập nhật JSDoc và comment |
| `features/categories/CategoryPicker.tsx`, `features/tags/TagPicker.tsx` | Chip "Nhóm mới" / "Nhãn mới" chỉ vẽ khi `canManageTaxonomy(role)` (`useMyRole`, chưa có dữ liệu coi là `user`). Cập nhật JSDoc |
| `features/settings/SettingsPage.tsx` | • Nhóm "Tài khoản" thêm dòng "Vai trò" + `IonNote` theo `ROLE_LABELS`.<br>• "Quản lý nhóm" và "Quản lý nhãn" chỉ hiện khi `canManageTaxonomy(role)` |
| `app/App.tsx` | `/settings/categories`, `/settings/tags` bọc `RequireRole minRole="admin"` bên trong `authed(…)`. Cập nhật JSDoc |
| Test: `categories/categoryRules.test.ts`, `home/dailyPick.test.ts`, `places/placeCache.test.ts`, `places/placeFilters.test.ts` | Thêm `reviewStatus: 'approved'` vào hàm dựng `Place` trong test |
| `web/package.json`, `web/package-lock.json` | `0.4.0` (dòng 3 và 9 của lock; không đụng dòng khác) |

Không đổi: `HomePage.tsx`, swipe deck, trang tìm, Yêu thích, Gần tôi, quản lý nhóm, quản lý nhãn (chỉ còn admin vào được), server, jobs, CI.

---

## 4. Tài liệu

| File | Thay đổi |
|---|---|
| `docs/SETUP.md` bước 5 | Thêm dòng 10 `…20261211000100_shared_catalog_roles.sql`, đoạn "đặt chủ" (mục 2.2, để nguyên `<owner_id>`), dòng 11 `…20261211000200_drop_personal_columns.sql` |
| `docs/SELFHOST.md` mục 9 bước 2 | Thêm câu chạy migration 1, đoạn đặt chủ, migration 2 cho lần cài mới |
| `docs/SELFHOST.md` mục 13 | Dòng Nhật ký (bước cuối) |
| File kế hoạch này | Mục "Kết quả" (bước cuối) |

---

## 5. Thứ tự triển khai và GATE

1. Claude viết code, migration, file kiểm, tài liệu; chạy kiểm cục bộ (lint, typecheck, test, build, check:size, prettier trên file đổi). Chưa `git add`.
2. `[USER]` Sao lưu: `sudo systemctl start wheretogo-backup.service`. Claude kiểm qua SSH có thư mục sao lưu mới.
3. **GATE A** (laptop):
   - `[USER]` Trong Studio, chạy lần lượt và gửi kết quả: PHẦN TRƯỚC → migration 1 → đoạn đặt chủ → PHẦN SAU-1.
   - Claude đối chiếu, kiểm cấu trúc qua SSH (policy, hàm, quyền theo cột), chạy T1–T12.
4. **GATE B** (dev server trỏ laptop). Claude chạy `web-dev` trong Browser pane.
   - `[USER]` Đăng nhập tài khoản chủ và kiểm:
     - B1: Cài đặt ghi "Quản trị viên", có Quản lý nhóm/nhãn.
     - B2: trang chủ có 4 nhóm, đủ quán.
     - B3: sao, trạng thái, Yêu thích của 3 quán cũ giữ nguyên.
     - B4: thêm quán thử → không có nhãn "Chờ duyệt".
     - B5: thêm một quán thử thứ hai; thêm lần đi cho quán thử thứ nhất → trạng thái thành "Đã đi", và khi sắp "Mới cập nhật" quán thử thứ hai vẫn đứng trước (P10).
     - B6: vuốt thẻ, Hoàn tác.
     - B7: Yêu thích rồi bỏ Yêu thích một quán thử.
   - `[USER]` Đăng xuất, đăng nhập 1 tài khoản phụ và kiểm:
     - B8: "Người dùng", không có Quản lý nhóm/nhãn.
     - B9: thấy quán thử của chủ, nút "Sửa đánh giá" mở sheet và lưu được.
     - B10: form thêm quán không có chip "Nhóm mới"; quán thêm có nhãn "Chờ duyệt".
     - B11: tài khoản chủ thấy quán chờ duyệt khi mở link trực tiếp, nhưng không thấy trong danh sách trang chủ.
   - Xoá các quán thử sau khi kiểm.
5. Claude `git add` đúng các file ở mục 3–4 và 2 migration, file kiểm, file kế hoạch này. `[USER]` commit (không chạy `git add .`), push.
6. Claude kiểm `ci` và `deploy-web` qua GitHub API. Đỏ thì dừng.
7. **GATE C** (iPhone). `[USER]` Đóng hẳn rồi mở lại app và kiểm:
   - Cài đặt ghi `0.4.0` và "Quản trị viên";
   - danh sách, ảnh, Yêu thích, vuốt thẻ, sửa một quán;
   - offline vẫn xem được danh sách.
8. **GATE D**:
   - `[USER]` Studio: migration 2 → PHẦN SAU-2 (gửi kết quả).
   - Claude kiểm qua SSH.
   - `[USER]` Mở lại app trên iPhone: danh sách và "Sửa đánh giá" vẫn chạy.
9. Claude ghi kết quả vào mục "Kết quả" của file này và Nhật ký `SELFHOST.md`, cập nhật memory, `git add`. `[USER]` commit, push.

---

## 6. Rủi ro và cách xử lý

| Rủi ro | Cách xử lý |
|---|---|
| Migration 1 lỗi giữa chừng | Cả file trong một giao dịch: lỗi thì không đổi gì. Gửi lỗi cho Claude, quay về PLAN |
| Policy sai làm lộ hoặc khoá dữ liệu | T1–T12 trước khi đụng tới web. Có bản sao lưu ở bước 2 |
| Web cũ ghi sao/ghi chú/trạng thái/Yêu thích vào cột cũ trong khoảng giữa | P21: không sửa các trường này cho tới GATE C |
| Xoá ảnh do người khác tải lên mà Storage chặn xoá file (Storage không báo lỗi khi policy chặn) | Manager/admin có policy xoá riêng (mục 2.1 G). Trường hợp còn lại: user xoá ảnh do manager tải lên quán chờ duyệt của mình. File sót trong thư mục của manager và hàm P33 của manager dọn khi manager mở app (file cũ hơn 1 giờ) |
| Hàm P33 chạy bằng quyền người gọi. Nếu một manager bị hạ thành user, các dòng `photos` của quán chờ duyệt người khác sẽ bị ẩn với người đó, và P33 có thể xoá nhầm file ảnh người đó đã tải lên các quán này | 2a chưa có cách hạ vai trò trong app (chỉ đổi bằng Studio). Xử lý ở 2b, cùng với hàm đổi vai trò |
| Mất mạng laptop lúc chạy SQL trong Studio | Giao dịch không commit thì không đổi gì; chạy lại cả file |

---

## 7. Checklist

```
IMPLEMENTATION CHECKLIST:
1. Tạo supabase/migrations/20261211000100_shared_catalog_roles.sql đúng mục 2.1 (A–G).
2. Tạo supabase/migrations/20261211000200_drop_personal_columns.sql đúng mục 2.3.
3. Tạo supabase/checks/20261211000100_verify.sql đúng mục 2.4 (PHẦN TRƯỚC, SAU-1, SAU-2).
4. Tạo web/src/features/roles/: roleRepository.ts, permissions.ts, permissions.test.ts, roleQueries.ts, RequireRole.tsx (mục 3.1).
5. Sửa features/places/types.ts (mục 3.2).
6. Sửa features/places/placeRepository.ts; tạo placeRepository.test.ts.
7. Sửa features/places/placeService.ts và placeQueries.ts.
8. Tạo placeStatusOptions.ts, ReviewStatusBadge.tsx, PersonalStateSheet.tsx.
9. Sửa PlaceFormPage.tsx, PlaceDetailPage.tsx, PlaceCard.tsx.
10. Sửa visitService.ts và JSDoc swipeRepository.ts.
11. Sửa categoryRepository.ts, tagRepository.ts, AuthProvider.tsx (bỏ seed).
12. Sửa CategoryPicker.tsx, TagPicker.tsx, SettingsPage.tsx, App.tsx.
13. Thêm reviewStatus vào hàm dựng Place trong 4 file test.
14. Đổi phiên bản web 0.4.0 (package.json, package-lock.json dòng 3 và 9).
15. Chạy lint, typecheck, test, build, check:size, prettier --check trên file đổi; sửa tới khi đạt.
16. Sửa docs/SETUP.md bước 5 và docs/SELFHOST.md mục 9 (mục 4).
17. [USER] Chạy sao lưu thủ công; Claude kiểm có bản sao lưu mới.
18. [GATE A] [USER] Studio: PHẦN TRƯỚC → migration 1 → đoạn đặt chủ (Claude gửi <owner_id>) → PHẦN SAU-1, gửi kết quả. Claude đối chiếu, kiểm cấu trúc, chạy T1–T12 (ROLLBACK). Sai thì dừng, quay về PLAN.
19. [GATE B] Claude chạy web-dev trong Browser pane; [USER] đăng nhập tài khoản chủ rồi tài khoản phụ, kiểm B1–B11; xoá quán thử.
20. Claude git add các file của 2a; [USER] commit (không git add .) và push.
21. Claude kiểm ci và deploy-web; đỏ thì dừng.
22. [GATE C] [USER] Kiểm trên iPhone (0.4.0, Quản trị viên, danh sách, ảnh, Yêu thích, vuốt, sửa quán, offline).
23. [GATE D] [USER] Studio: migration 2 → PHẦN SAU-2; Claude kiểm qua SSH; [USER] mở lại app kiểm danh sách và "Sửa đánh giá".
24. Claude ghi mục Kết quả của file này, dòng Nhật ký SELFHOST.md mục 13, cập nhật memory, git add 2 file; [USER] commit, push.
```

---

## Kết quả

**Kết quả kiểm (2026-12-11 → 2026-12-14).**

- Bước 15: prettier, typecheck, lint (0 lỗi, 1 cảnh báo có sẵn ở `PlaceFormPage.tsx`), vitest (27 file, 182 test), build, check:size (36 file precache) đều đạt.
- Bước 17: bản sao lưu `2026-12-11_150005` (`db.dump` 474 594 byte).
- GATE A đạt:
  - Migration 1 chạy trong Studio lúc 22:01 giờ VN ngày 11/12. Studio báo `42P01: relation "category_map" does not exist`, nhưng `pg_stat_statements` cho thấy mọi câu của migration chạy đúng 1 lần và giao dịch đã commit (mọi dòng `place_user_state` cùng một `updated_at`). Lỗi đến từ phần chạy sau `commit` trong cùng request, nguyên nhân chưa rõ. User chấp nhận trạng thái, không chạy lại.
  - Đoạn đặt chủ chạy ngày 14/12; PHẦN SAU-1 khớp cả 12 dòng.
  - Cấu trúc đúng mục 2.1: thuộc tính hàm, trigger, quyền theo cột, RLS bật ở 11 bảng.
  - T1–T12 đạt; sau ROLLBACK số dòng không đổi.
- GATE B đạt (dev server, tài khoản chủ rồi tài khoản phụ):
  - B1–B5 đạt. B6, B7 lần đầu chưa bấm Hoàn tác và bỏ Yêu thích; làm lại thì đạt.
  - B8–B11 đạt. Quán do tài khoản phụ tạo ở trạng thái `pending`; tài khoản chủ không thấy nó trong danh sách, mở link trực tiếp thì thấy, và xoá được.
  - Dọn: xoá quán chờ duyệt của tài khoản phụ trong app; xoá 1 lần vuốt thừa bằng SQL trong Studio (điểm quán về 0). Hai quán thử của chủ (Bánh Mì Chấm Hung Tubes, OM Nướng - Ba Son) không xoá, còn trong danh mục.
  - Môi trường thử cần chạy API local ở cổng 8000, vì `web/.env.local` trỏ tới đó.
- Bước 20–21: commit `26882f3` (37 file); ci và deploy-web xanh; GitHub Pages phục vụ 0.4.0.
- GATE C đạt trên iPhone; database không còn lần vuốt hay Yêu thích dư.
- GATE D đạt:
  - Bản sao lưu gần nhất trước migration 2: `2026-12-14_030015`.
  - Migration 2 chạy ngày 14/12, kết quả "Success. No rows returned". Sau đó user chạy nhầm PHẦN SAU-1 (lỗi `column p.interest_score does not exist`, không đổi gì); Claude chạy PHẦN SAU-2 qua SSH: cả 3 dòng = 0.
  - `places` chỉ còn cột chung và `review_status`; trigger `places_set_updated_at` chỉ theo cột chung; quyền ghi theo cột chỉ còn trên cột chung.
  - Sau migration: tài khoản chủ sửa quán trên iPhone được; tài khoản phụ "Sửa đánh giá" đổi 3 → 5 sao, `places.updated_at` không đổi.
- Số dòng cuối: 7 quán, 8 dòng `place_user_state`, 4 nhóm, 1 nhãn, 6 dòng quán–nhóm, 7 lần vuốt.

**Lệch so với kế hoạch (để REVIEW).**

- Migration 1: bật RLS trên `place_user_state` (mục 2.1 ngầm định, không ghi rõ); policy Storage dùng `(select auth.uid())`.
- Web: nút Lưu của sheet "Đánh giá của bạn" khoá khi offline; trang chi tiết và Cài đặt coi vai trò là `user` khi chưa tải xong; Prettier định dạng lại vài dòng có sẵn của `PlaceCard.tsx`.
- Tài liệu: `docs/SETUP.md` thêm ghi chú chủ phải đăng nhập app một lần trước khi chạy đoạn đặt chủ.
- Bước 15: 20 file bị đổi sang CRLF khi sửa bằng Python, đã đổi lại LF.
- Bước 18: lỗi `category_map` ở Studio (xem trên). T1–T12 chạy trong một giao dịch duy nhất, dùng savepoint cho các câu mong đợi lỗi, thay vì mỗi phép thử một giao dịch như mục 2.5.
- Bước 20: dòng "Tài khoản" ở mục 2.5 có 8 ký tự đầu mã của 2 tài khoản phụ; user chọn giữ nguyên và commit.
