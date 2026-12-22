# KẾ HOẠCH TỰ HOST — ĐỢT 2c: GIAO DIỆN QUẢN LÝ VÀ ĐỀ XUẤT

Ngày: 2026-12-21. Chế độ: **PLAN**. Chưa thực hiện cho tới khi user gõ `ENTER EXECUTE MODE`.

**Nguồn quyết định**
- Bảng "Không có trong 2b" và mục 6 của `docs/PLAN-SELFHOST-2B.md`: hàng chờ duyệt, giao diện đề xuất, lịch sử phiên bản, đổi vai trò, nhật ký làm ở 2c.
- Quyết định cũ: 9A (giao diện đơn giản theo kiểu trang cũ, vào từ Cài đặt); user đề xuất sửa/xoá được MỌI quán chung, đề xuất sửa có cả ảnh; không giới hạn số quán, số ảnh mỗi người (2026-12-08).
- Trả lời ngày 2026-12-21:
  - Phạm vi 2c = chỉ giao diện. Mở đăng ký cho người lạ tách sang **đợt 2d**.
  - Ý tưởng Y1 (thanh trượt giá và giờ mở cửa, `docs/DESIGN-IDEAS-2026-12.md`) để đợt riêng.

**Quy ước** (giống các kế hoạch trước)
- `[USER]` = bước chỉ user làm được.
- `[GATE]` = dừng, chờ user gửi kết quả để Claude đối chiếu.
- `P#` = mặc định kỹ thuật do kế hoạch này đặt; user duyệt cùng kế hoạch.

**Ký hiệu tài khoản**
- A = tài khoản chủ (admin).
- B = `ec57d1bc…` (user).
- C = `b88010a2…` (user, tài khoản phụ của user).
- Id đầy đủ chỉ gửi trong chat, không ghi vào repo.

**Quán thử:** P1 = "P1 thử 2b sửa" (3 ảnh, 4 phiên bản, đang xoá mềm), P2 = "P2 thử 2b" (đang xoá mềm). 2c khôi phục P1 để thử, cuối đợt xoá mềm lại.

**Nguyên tắc code:** skill `code-design-principles`.
- Thư mục theo tính năng. Logic quyết định (so sánh, trạng thái nút, phân trang) là hàm thuần có test.
- Dùng lại thứ đã có: `buildPlacePayload`, `uploadPhotos`, `discardUploadedPhotos`, `formatVndRange`, `formatRanges`, `WEEKDAYS`, `WEEKDAY_LABELS`, `ROLE_LABELS`, `hasRole`, `canEditPlace`, `AuthedImage`, `EmptyState`, `RequireRole`, `unwrap`, `assertNoError`, `assertOnline`, `toUserMessage`.
- Không có thư viện mới.
- JSDoc tiếng Việt.
- Component viết `export function X(props: XProps): React.JSX.Element`.
- Tên test Vitest bằng tiếng Việt.

**Bảo mật khi làm**
- Claude không mở, không in file `.env*`, không gõ mật khẩu, không đăng nhập thay user.
- SSH chỉ để đọc và chạy lệnh kiểm.
- Phép thử ghi dữ liệu chỉ chạy trong một giao dịch kết thúc bằng ROLLBACK.

---

## 0. Phạm vi

**Có trong 2c**

1. Hai hàm database chỉ đọc:
   - `list_user_labels`: tên người, cho manager/admin;
   - `list_users`: danh sách tài khoản, chỉ admin.
2. Lối vào ở Cài đặt:
   - nhóm "Đóng góp" cho mọi người;
   - nhóm "Quản lý" cho manager/admin.
3. **Hàng chờ duyệt** (manager/admin): quán mới chờ duyệt của mọi người, và đề xuất đang chờ.
4. **Trang một đề xuất**:
   - so sánh trước/sau, cảnh báo "đề xuất dựa trên bản cũ";
   - nút Duyệt, Từ chối (manager/admin), Rút (người gửi).
5. **Đề xuất sửa** (trang form ở chế độ mới) và **đề xuất xoá** (hộp thoại), từ trang chi tiết quán.
6. **Đề xuất của tôi** (mọi người).
7. **Lịch sử phiên bản** của một quán và **trang một phiên bản**: so với hiện tại, nút "Khôi phục bản này" (manager/admin).
8. **Quán đã xoá** (manager/admin).
9. **Người dùng** (admin): xem tài khoản, đổi vai trò.
10. **Nhật ký** (admin): xem từng trang, "Tải thêm".
11. Tách bớt `PlaceFormPage.tsx` trước khi thêm chế độ đề xuất (P16).

**Hành vi sau 2c**

| Ai | Thấy gì mới |
|---|---|
| User | Ở quán đã duyệt mà mình không sửa thẳng được: nhóm "Góp ý cho quán" có "Đề xuất sửa", "Đề xuất xoá". Cài đặt có "Đề xuất của tôi" |
| Manager | Cài đặt có nhóm "Quản lý": "Hàng chờ duyệt" (kèm số đang chờ), "Quán đã xoá". Trang chi tiết quán có nút "Lịch sử phiên bản" |
| Admin | Như manager, thêm "Người dùng" và "Nhật ký" |

**Không có trong 2c**

| Việc | Làm ở |
|---|---|
| Mở đăng ký cho người lạ: siết quyền mặc định, kiểm RLS bằng tài khoản mới, cấu hình đăng ký GoTrue trên laptop | Đợt 2d |
| Y1: thanh trượt giá và giờ mở cửa | Đợt riêng |
| Báo cho manager khi có việc chờ duyệt (push, email) | Sau |
| Lọc, tìm trong nhật ký | Sau |
| So sánh nội dung của đề xuất đã xử lý; so sánh giữa hai bản cũ | Sau |
| Dọn phiên bản cũ, ảnh cũ | Sau |
| Đổi quyền ghi, bảng, policy | Không cần: 2c chỉ thêm 2 hàm đọc |

---

## 1. Bảng mặc định kỹ thuật của 2c

| # | Hạng mục | Mặc định |
|---|---|---|
| P1 | Phạm vi database | Chỉ THÊM 2 hàm đọc `security definer` (mục 2.1). Không đổi bảng, policy, quyền ghi, hàm 2b |
| P2 | Lối vào | **Cài đặt** thêm 2 nhóm, đặt sau nhóm "Tài khoản". **"Đóng góp"** (mọi người): "Đề xuất của tôi". **"Quản lý"** (manager/admin): "Hàng chờ duyệt", "Quán đã xoá", và cho admin thêm "Người dùng", "Nhật ký". "Quản lý nhóm", "Quản lý nhãn" giữ ở nhóm "Dữ liệu" như cũ. Route quản lý bọc `RequireRole`: vai trò không đủ thì về Cài đặt |
| P3 | Hàng chờ duyệt | **Hai phần**, cũ nhất trước. **"Quán mới chờ duyệt":** quán `pending` chưa xoá của mọi người, ghi người tạo và lúc tạo. Bấm vào thì mở trang chi tiết, nơi khung "Duyệt quán" của 2b đã có Duyệt / Từ chối. **"Đề xuất đang chờ":** ghi loại (Sửa / Xoá), tên quán, người gửi, lúc gửi; bấm vào thì mở trang đề xuất. **Số trên Cài đặt:** tổng 2 phần, chỉ hiện khi lớn hơn 0. Kéo xuống để tải lại |
| P4 | Trang một đề xuất | **Ai mở được:** người gửi và manager/admin (RLS của 2b). **Thông tin:** loại, quán (bấm mở quán), trạng thái, người gửi (chỉ manager thấy tên), lúc gửi, ghi chú người gửi, lúc xử lý, lý do từ chối. **So sánh:** chỉ khi đề xuất sửa đang chờ và còn thấy quán. Trước = nội dung HIỆN TẠI của quán, sau = đề xuất, tức là đúng thứ sẽ đổi khi duyệt. **Cảnh báo bản cũ** (chỉ manager): đề xuất đang chờ có `base_version_no` nhỏ hơn số bản mới nhất. Câu: "Quán đã được sửa sau khi đề xuất này được gửi (đề xuất dựa trên bản N, quán đã có bản M). Duyệt sẽ ghi đè các thay đổi đó." **Nút** (chỉ khi online và đề xuất đang chờ): Duyệt (manager/admin, quán chưa xoá, hỏi lại); Từ chối (manager/admin, lý do không bắt buộc); Rút đề xuất (người gửi, hỏi lại). Quán đã xoá thì hiện "Quán đã bị xoá: chỉ từ chối được." **Đề xuất đã xử lý:** chỉ hiện thông tin, không so sánh |
| P5 | So sánh nội dung | Một hàm thuần so hai dữ liệu quán (dạng P3 của 2b), **theo chuỗi hiển thị**: hai bên hiện giống nhau thì coi là không đổi. **Mục, theo thứ tự:** Tên; Địa chỉ; Vị trí (`vĩ độ, kinh độ`, 6 chữ số sau dấu phẩy); Link Google Maps; Mã quán trên Google; Khoảng giá (`formatVndRange`); Giờ mở cửa (7 ngày theo `WEEKDAYS`, mỗi ngày `T2: 08:00–22:00`, nối bằng `; `); Câu chuyện; Nhóm; Nhãn. Nhóm và nhãn hiện tên, xếp theo chữ cái, nối bằng `, `. **Giá trị trống:** "(trống)"; giờ mở cửa trống: "(chưa có)"; nhóm/nhãn đã bị xoá: "(nhóm đã xoá)" / "(nhãn đã xoá)". **Ảnh:** ảnh thêm (có ở sau, không có ở trước), ảnh bỏ (ngược lại), đổi thứ tự (các ảnh chung đứng khác thứ tự), hiện bằng ảnh nhỏ. Không có gì khác: "Không có gì khác nhau." |
| P6 | Đề xuất sửa | **Nút "Đề xuất sửa" hiện khi:** quán đã duyệt, chưa xoá, mình không sửa thẳng được (`canEditPlace` sai), đang online. Đã có đề xuất sửa đang chờ cho quán này thì nút thành "Xem đề xuất sửa đang chờ", mở trang đề xuất (DB chỉ cho 1 đề xuất chờ mỗi loại, mỗi quán, mỗi người). **Trang form, route `#/places/:id/propose`:** như trang sửa, nhưng tiêu đề "Đề xuất sửa"; không có "Trạng thái của bạn", "Đánh giá của bạn", "Ghi chú của bạn", nút xoá; thêm ô "Ghi chú cho quản lý" (không bắt buộc, tối đa 1000 ký tự); nút "Gửi" thay "Lưu". **Bấm Gửi khi chưa đổi gì:** báo "Chưa có thay đổi nào để đề xuất." **Ảnh:** như P7 của 2b, tải TRƯỚC vào thư mục của mình rồi gọi `submit_edit_proposal`; hàm lỗi thì xoá ngay file vừa tải. **Xong:** toast "Đã gửi đề xuất. Quản lý sẽ xem và duyệt.", về trang quán. **Mở link `/propose` khi:** sửa thẳng được → chuyển sang `/edit`; quán chưa duyệt hoặc đã xoá → trang báo "Không đề xuất sửa được quán này"; đã có đề xuất sửa đang chờ → trang báo, kèm nút "Xem đề xuất". Phần riêng (trạng thái, sao, ghi chú) KHÔNG ghi khi gửi đề xuất |
| P7 | Đề xuất xoá | Hiện cùng điều kiện với P6. Hộp thoại "Đề xuất xoá" hỏi lý do (không bắt buộc, tối đa 1000 ký tự), nút "Gửi". Xong: toast "Đã gửi đề xuất xoá." Đã có đề xuất xoá đang chờ thì nút thành "Xem đề xuất xoá đang chờ". Nút "Xem …" hiện cả khi offline; nút gửi chỉ hiện khi online |
| P8 | Đề xuất của tôi | Mọi đề xuất của mình, mới nhất trước. Mỗi dòng: loại và tên quán, nhãn trạng thái (Chờ duyệt / Đã duyệt / Bị từ chối / Đã rút), lúc gửi, lý do từ chối nếu có. Quán không còn thấy được (đã xoá) thì ghi "(quán đã bị xoá)". Người gửi không thấy tên người duyệt (P13). Trống: "Bạn chưa gửi đề xuất nào." |
| P9 | Lịch sử phiên bản | **Ai:** manager/admin. **Nút:** "Lịch sử phiên bản" ở nhóm "Quản lý" cuối trang chi tiết quán, kể cả quán đã xoá. **Trang lịch sử** (`#/places/:id/history`): mới nhất trước, mỗi dòng "Bản N · <lý do>", người tạo, lúc tạo; bản mới nhất có nhãn "Hiện tại". **Nhãn lý do:** `migration` = Dữ liệu ban đầu, `create` = Tạo quán, `update` = Sửa, `proposal` = Duyệt đề xuất, `restore` = Khôi phục bản cũ. **Trang một bản** (`#/places/:id/versions/:versionId`): so sánh P5, với trước = "Hiện tại", sau = "Bản N", tiêu đề phần "Khôi phục bản này sẽ đổi:". Không khác gì thì hiện "Bản này giống nội dung hiện tại." **Nút "Khôi phục bản này":** hiện khi online, quán chưa xoá, có khác biệt; hỏi lại trước. Xong thì toast "Đã khôi phục bản N." và về trang quán |
| P10 | Quán đã xoá | **Ai:** manager/admin. Mới xoá nhất trước. Mỗi dòng: tên, lúc xoá, người xoá. Bấm vào thì mở trang chi tiết, nơi khung "Duyệt quán" của 2b đã có nút "Khôi phục". Trống: "Không có quán nào bị xoá." |
| P11 | Người dùng | **Ai:** admin. **Dữ liệu:** qua hàm `list_users`. **Mỗi dòng:** tên, email, nhãn vai trò, nhãn "Chủ" cho tài khoản chủ, "Đăng nhập gần nhất: …" (hoặc "Chưa đăng nhập"). **Đổi vai trò:** bấm dòng mở hộp chọn 3 vai trò (đánh dấu vai trò hiện tại) → "Lưu" → gọi `set_user_role` → toast "Đã đổi vai trò.". Dòng tài khoản chủ không bấm được. Đổi vai trò khi đang offline thì không bấm được. Đổi vai trò của chính mình thì app đọc lại vai trò; mất quyền admin thì `RequireRole` đưa về Cài đặt |
| P12 | Nhật ký | **Ai:** admin. Mới nhất trước, mỗi lần 50 dòng, nút "Tải thêm" khi còn. **Mỗi dòng:** câu tiếng Việt (`summary`) và thời điểm. Dòng có quán: bấm thì mở quán. Kéo xuống để tải lại. Trống: "Chưa có dòng nhật ký nào." |
| P13 | Tên người | **Nguồn:** hàm `list_user_labels`, cùng thứ tự lấy tên như P13 của 2b (`full_name`, `name`, email, id). **Ai gọi được:** chỉ manager/admin, tối đa 200 id mỗi lần. User thường không gọi được, nên giao diện của họ không hiện tên người khác: người gửi ghi "Bạn". Người không còn (id rỗng do tài khoản bị xoá) ghi "Người dùng đã xoá" |
| P14 | Offline | Các trang mới đọc từ cache đã lưu như các trang khác. Mọi nút ghi chỉ hiện (hoặc chỉ bấm được) khi online. Mọi hàm service ghi đều gọi `assertOnline` |
| P15 | Làm mới cache | **Một hàm chung `invalidatePlaceData`** làm mới `places`, `review`, `proposals`, `versions`, `audit-log`. Gọi sau mọi lần ghi quán: tạo, sửa, xoá, các việc của khung "Duyệt quán", Duyệt / Từ chối / Rút đề xuất, khôi phục bản. **Gửi đề xuất:** làm mới `proposals`, `audit-log`. **Đổi vai trò:** làm mới `users`, `audit-log`; đổi chính mình thì làm mới cả `['my-role']`. Phiên bản không đổi sau khi tạo, nên `['version', id]` không cần làm mới |
| P16 | Tách `PlaceFormPage.tsx` (759 dòng) | Trước khi thêm chế độ đề xuất: (a) tách trang báo dùng chung `PlaceFormMessagePage` (thay 2 khối gần giống nhau hiện có); (b) tách phần ảnh thành hook `usePlaceFormPhotos` và component `PlaceFormPhotos`. Chế độ do route truyền vào bằng prop `mode` (`create` / `edit` / `propose`), không đoán từ `id` nữa. Hành vi tạo/sửa giữ nguyên. Sau khi thêm chế độ đề xuất, file không dài hơn hiện nay. Tách sâu hơn để "Sau" |
| P17 | Hộp thoại nhập lý do | Một hook dùng chung `useNoteAlert` cho 3 chỗ: Từ chối quán (2b, sửa lại để dùng hook), Từ chối đề xuất, Đề xuất xoá. Ô nhập nhiều dòng, tối đa 1000 ký tự (khớp ràng buộc DB). Để trống thì gửi `null` |
| P18 | Hiện thời điểm | `dd/mm/yyyy HH:mm` theo giờ của máy (`Intl.DateTimeFormat` `vi-VN`), một hàm dùng chung |
| P19 | Triển khai | **1 migration** chỉ thêm 2 hàm: web 0.5.0 không bị ảnh hưởng. Chạy migration (GATE A) TRƯỚC khi thử bằng dev server (GATE B cần 2 hàm mới). Không có migration thứ hai |
| P20 | Phiên bản web | `0.5.0` → `0.6.0` (cache cũ tự bỏ) |
| P21 | Sao lưu | `[USER]` chạy sao lưu thủ công ngay trước migration |
| P22 | Kiểm giao diện | Nút chỉ user thường thấy (Góp ý cho quán, trang form đề xuất, Rút) kiểm bằng tài khoản C. Thử trên P1: khôi phục ở B4, xoá mềm lại ở B18. Không dán link Maps, nên không cần chạy API cục bộ. Không cần đủ 50 dòng nhật ký: phân trang kiểm bằng test của hàm thuần (P12) |
| P23 | Sửa lỗi form đen (thấy ở GATE B, B8) | **Hiện tượng:** mở "Đề xuất sửa" (và "Sửa") ra màn hình đen: trang kẹt lớp `ion-page-invisible`. **Nguyên nhân:** P16 (a) đưa cả `IonPage` vào `PlaceFormMessagePage`, nên khi chuyển từ trang báo "Đang tải…" sang form, React thay bằng một `IonPage` khác; Ionic chỉ chạy hiệu ứng hiện trang cho `IonPage` đầu tiên của route. **Sửa:** `PlaceFormMessagePage` chỉ vẽ `IonHeader` + `IonContent`, không có `IonPage`; `PlaceFormPage` bọc `IonPage` ở cả hai nhánh (trang báo, form), để React giữ nguyên một `IonPage` như trước 2c |
| P24 | Sửa hiển thị nhỏ (thấy ở GATE B, B6) | (a) Chữ sát mép trái ở 8 trang mới: `wtg-page` đặt trên `IonContent` không tạo lề. Bỏ lớp này khỏi `IonContent`, bọc nội dung bằng `<div className="wtg-page">` như `SettingsPage`; `IonRefresher` vẫn là con trực tiếp của `IonContent`. (b) Mũi tên kép ở Cài đặt (có từ trước 2c): thêm `detail={false}` vào `IonItem` của `SettingsLinkItem`. Không sửa `ManageTagsPage`, `ManageCategoriesPage`, và mục "Xoá ảnh đã lưu tạm" |

---

## 2. Database

Áp dụng cho cả 2 hàm:
- `set search_path = public`.
- Mọi cột ghi rõ tên bảng hoặc bí danh (bài học P30). Hai hàm trả bảng có cột tên `user_id`, `created_at`, nên mọi tham chiếu cột bên trong phải có bí danh để không trùng với biến trả về của plpgsql.
- Lỗi tự báo theo dạng P14 của 2b: `raise exception '<mã chữ>' using errcode = '<mã>'`.
- Không ghi nhật ký (chỉ đọc).

### 2.1 Migration: `supabase/migrations/20261221000100_management_reads.sql`

Cả file nằm trong MỘT giao dịch (`begin` … `commit`), có chú thích tiếng Việt đầu file trỏ tới kế hoạch này.

**A. `public.list_user_labels(p_user_ids uuid[])`**
- Trả bảng `(user_id uuid, label text)`.
- `language plpgsql`, `stable`, `security definer`.
- **Kiểm:**
  - chưa đăng nhập (`auth.uid()` rỗng) hoặc không phải manager/admin (`has_role('manager')` sai) → `not_allowed` / 42501;
  - `p_user_ids` rỗng (`null`) hoặc nhiều hơn 200 phần tử → `invalid_user_ids` / 22023.
- **Trả:** mỗi id KHÁC NHAU trong mảng một dòng, `label` = `public.audit_user_label(id)`. Id không có trong `auth.users` trả chính id dạng chữ (hành vi sẵn có của `audit_user_label`). Mảng rỗng trả 0 dòng.

**B. `public.list_users()`**
- Trả bảng `(user_id uuid, label text, email text, role text, is_owner boolean, created_at timestamptz, last_sign_in_at timestamptz)`.
- `language plpgsql`, `stable`, `security definer`.
- **Kiểm:** chưa đăng nhập hoặc không phải admin (`has_role('admin')` sai) → `not_allowed` / 42501.
- **Trả:** mọi dòng `auth.users` có `deleted_at` rỗng và `is_anonymous` không đúng, xếp theo `created_at` tăng dần.
  - `label` = `audit_user_label(u.id)`;
  - `role` = vai trò trong `user_roles`, không có dòng thì `'user'`;
  - `is_owner` = id có trong `app_owner`.

**C. Quyền gọi**
- `revoke execute` cả 2 hàm `from public, anon`.
- `grant execute` cả 2 hàm `to authenticated`.

### 2.2 File kiểm: `supabase/checks/20261221000100_verify.sql`

CHỈ ĐỌC, trình bày như file kiểm 2b. Mỗi phần là MỘT câu select, cột `muc | so_luong`, ghi "(mong đợi …)" ở đầu phần. Ở GATE A, Claude tách mỗi phần thành một file đánh số trong scratchpad để user chép cả file.

**PHẦN TRƯỚC** (trước migration). Số đọc ngày 2026-12-21; nếu user đã dùng app sau ngày này thì số dữ liệu có thể khác, Claude đối chiếu lại qua SSH.

| Mục | Mong đợi |
|---|---|
| `ham_moi` (số hàm `list_user_labels`, `list_users` trong schema `public`) | 0 |
| `quan` | 9 |
| `quan_da_xoa` | 2 |
| `phien_ban` | 12 |
| `de_xuat` | 0 |
| `nhat_ky` | 14 |
| `nguoi_dung` (`auth.users` chưa xoá, không ẩn danh) | 4 |
| `vai_tro` (dòng `user_roles`) | 1 |

**PHẦN SAU** (sau migration):

| Mục | Mong đợi |
|---|---|
| `ham_moi` | 2 |
| `ham_moi_definer` (2 hàm là `security definer`) | 2 |
| `authenticated_goi_duoc` | 2 |
| `anon_goi_duoc` | 0 |
| `public_goi_duoc` (quyền gọi mặc định của `PUBLIC` còn lại) | 0 |
| 7 mục dữ liệu như PHẦN TRƯỚC | Không đổi |

### 2.3 Thử quyền bằng giao dịch ROLLBACK (Claude, qua SSH, sau PHẦN SAU)

- Mỗi phép thử là một giao dịch riêng: đặt `role authenticated` (hoặc `anon`) và `request.jwt.claims` (`sub` = id tài khoản) bằng `set local`, như 2b, rồi kết thúc bằng ROLLBACK.
- Kịch bản viết trong scratchpad, không đưa vào repo.

| # | Ai | Gọi | Mong đợi |
|---|---|---|---|
| T1 | C | `list_user_labels` với id của A | 42501 |
| T2 | C | `list_users()` | 42501 |
| T3 | `anon` | `list_users()` | 42501 (không có quyền gọi) |
| T4 | A | `list_users()` | 4 dòng; đúng 1 dòng `is_owner`, là A, vai trò `admin`; 3 tài khoản còn lại `user`; không dòng nào thiếu `label` |
| T5 | A | `list_user_labels` với A, B, C và một id ngẫu nhiên | 4 dòng; dòng id ngẫu nhiên có `label` = chính id đó |
| T6 | A | `list_user_labels` với cùng một id lặp 3 lần | 1 dòng |
| T7 | A | `list_user_labels` với 201 id; rồi với `null` | 22023 cả hai |
| T8 | B tạm thành manager (trong giao dịch, chèn dòng `user_roles` bằng `postgres` trước) | `list_user_labels` với C; rồi `list_users()` | 1 dòng; rồi 42501 |

Sau T1–T8: chạy lại PHẦN SAU, số không đổi (`vai_tro` vẫn 1).

---

## 3. Web

Đường dẫn dưới đây tính từ `web/src/`.

### 3.1 Khoá cache (`features/places/queryKeys.ts`)

Thêm vào `QUERY_KEYS`. Mọi khoá con bắt đầu bằng khoá nhóm, để làm mới theo tiền tố:

| Khoá | Giá trị |
|---|---|
| `review` | `['review']` |
| `pendingPlaces` | `['review', 'pending-places']` |
| `deletedPlaces` | `['review', 'deleted-places']` |
| `proposals` | `['proposals']` |
| `pendingProposals` | `['proposals', 'pending']` |
| `myProposals` | `['proposals', 'mine']` |
| `proposal(id)` | `['proposals', 'detail', id]` |
| `versions` | `['versions']` |
| `placeVersions(placeId)` | `['versions', placeId]` |
| `version(versionId)` | `['version', versionId]` |
| `users` | `['users']` |
| `userLabels(ids)` | `['user-labels', ...ids]` (ids đã bỏ trùng và xếp thứ tự) |
| `auditLog` | `['audit-log']` |

### 3.2 File mới

**Dùng chung**

| File | Nội dung |
|---|---|
| `shared/time/dateTime.ts` | `formatDateTime(iso: string): string`: chuỗi `dd/mm/yyyy HH:mm` theo P18 (một `Intl.DateTimeFormat` dựng một lần ở cấp module) |
| `shared/time/dateTime.test.ts` | Thời điểm giữa trưa UTC có ngày đúng; có giờ và phút 2 chữ số |
| `shared/hooks/useNoteAlert.ts` | Hằng `NOTE_MAX_LENGTH = 1000`. `useNoteAlert()` trả hàm `presentNoteAlert(options)`. `options`: `header`, `message`, `confirmText`, `destructive` (không bắt buộc), `placeholder` (mặc định "Lý do (không bắt buộc)"), `onConfirm(note: string \| null)`. Dùng `useIonAlert`, ô `textarea` có `maxlength`, nút "Huỷ" và nút xác nhận. Cắt khoảng trắng hai đầu; rỗng thì `null` |

**`features/places/`**

| File | Nội dung |
|---|---|
| `placeDataInvalidation.ts` | `invalidatePlaceData(queryClient: QueryClient): void`: làm mới 5 khoá nhóm `places`, `review`, `proposals`, `versions`, `auditLog` (P15) |
| `PlaceFormMessagePage.tsx` | `PlaceFormMessagePage({ title, onCancel, children })`: `IonPage`, thanh trên có nút "Huỷ" (gọi `onCancel`) và tiêu đề, `IonContent className="ion-padding"` chứa `children`. Thay 2 khối trang báo hiện có trong `PlaceFormPage` |
| `usePlaceFormPhotos.ts` | Hook `usePlaceFormPhotos()`, chuyển nguyên từ `PlaceFormPage`. **State:** `existingPhotos`, `removedPhotos`, `newPhotoFiles`, `previewUrls`, cùng hiệu ứng tạo và giải phóng object URL. **Trả về:** 4 giá trị trên, `setInitialPhotos(photos)`, `pickPhotos(files)`, `removeNewPhoto(index)`, `removeExistingPhoto(photo)`, `hasPhotoChanges` (có ảnh mới hoặc ảnh bị gỡ) |
| `PlaceFormPhotos.tsx` | `PlaceFormPhotos({ existingPhotos, newPhotoFiles, previewUrls, onPick, onRemoveNew, onRemoveExisting })`: nhóm "Ảnh", chuyển NGUYÊN JSX hiện có (bộ sưu tập ảnh cũ, ảnh xem trước có nút bỏ, `PhotoPicker`) |

**`features/place-diff/`** (thư mục mới: so sánh dùng cho cả đề xuất và phiên bản)

| File | Nội dung |
|---|---|
| `placeDiff.ts` | **Kiểu:** `PlaceDiffNames` (`categories`, `tags`: bản ghi id → tên), `PlaceFieldChange` (`key`, `label`, `before`, `after`, đều là chuỗi), `PlacePhotoChanges` (`added`, `removed`: mảng `PlacePayloadPhoto`; `reordered`: boolean), `PlaceDiff` (`fields`, `photos`, `hasChanges`). **Hằng:** `EMPTY_VALUE = '(trống)'`. **Hàm:** `buildDiffNames(categories, tags)` (mảng `{id, name}` → `PlaceDiffNames`); `diffPlacePayloads(before, after, names): PlaceDiff` theo đúng mục và cách hiện ở P5. Hàm định dạng từng mục là hàm riêng trong file, không xuất ra ngoài |
| `placeDiff.test.ts` | Hai bên giống nhau → `hasChanges` sai, 0 mục. Đổi tên → 1 mục "Tên". Đổi giá → "Khoảng giá" hiện bằng `formatVndRange`. Thêm/bỏ địa chỉ → "(trống)". Toạ độ chỉ khác ở chữ số thứ 7 → không đổi. Giờ mở cửa `null` → "(chưa có)"; đổi giờ một ngày → hiện đủ 7 ngày. Nhóm cùng tập khác thứ tự → không đổi; nhóm không còn tên → "(nhóm đã xoá)". Ảnh thêm, ảnh bỏ, chỉ đổi thứ tự → đúng `added`, `removed`, `reordered` |
| `PlaceDiffView.tsx` | `PlaceDiffView({ diff, beforeLabel, afterLabel })`. **Mỗi mục đổi:** một nhóm `wtg-group` có tiêu đề là nhãn mục, dòng `<beforeLabel>:` và `<afterLabel>:`, chữ giữ xuống dòng (`white-space: pre-wrap`). **Ảnh:** nhóm "Ảnh" gồm "Thêm N ảnh" và "Bỏ N ảnh" (ảnh nhỏ `AuthedImage` cỡ 400, lớp `wtg-list-thumb`), và dòng "Đổi thứ tự ảnh". **Không khác:** dòng `wtg-caption` "Không có gì khác nhau." |

**`features/proposals/`** (thư mục mới)

| File | Nội dung |
|---|---|
| `types.ts` | **Kiểu:** `ProposalKind` (`edit` / `delete`), `ProposalStatus` (`pending` / `approved` / `rejected` / `withdrawn`). **`ProposalSummary`:** `id`, `placeId`, `placeName` (`null` khi không còn thấy quán), `placeDeleted` (đúng khi quán đã xoá hoặc không còn thấy), `kind`, `status`, `note`, `baseVersionNo`, `createdBy` (luôn có: cột DB `not null`), `createdAt`, `decidedBy`, `decidedAt`, `decisionNote`. **`ProposalDetail`:** như trên, thêm `payload: PlacePayload \| null`. **Hằng:** `PROPOSAL_KIND_LABELS` (`edit` = Sửa, `delete` = Xoá) |
| `proposalRepository.ts` | **Cột:** hằng cột danh sách (mọi cột trừ `payload`, kèm nhúng `places(name, deleted_at)`); hằng cột chi tiết (thêm `payload`). **Đổi dòng:** `mapProposalRow`, `mapProposalDetailRow` (dùng `parsePlacePayload`). **Hàm đọc:** `listPendingProposals()` (`status = pending`, cũ nhất trước); `listMyProposals(userId)` (`created_by = userId`, mới nhất trước); `getProposal(id)` (`.single()`). **Hàm gọi RPC:** `submitEditProposalRecord(placeId, payload, note)` và `submitDeleteProposalRecord(placeId, note)` (trả id đề xuất); `withdrawProposalRecord(id)`; `approveProposalRecord(id)`; `rejectProposalRecord(id, note)`. JSDoc ghi mã lỗi P14 của 2b |
| `proposalRepository.test.ts` | Đổi dòng: quán nhúng có tên → `placeName`, `placeDeleted` sai; nhúng `null` → `placeName` `null`, `placeDeleted` đúng; `deleted_at` có giá trị → `placeDeleted` đúng; chi tiết có `payload` hỏng → ném lỗi |
| `proposalService.ts` | `submitEditProposal(placeId, input, newPhotos, removedPhotos, note, onProgress)`: `assertOnline`; đọc lại quán (`getPlace`); ảnh giữ lại bằng `keptPayloadPhotos`; `withUploadedPhotos` gọi `submitEditProposalRecord` với `buildPlacePayload`. Trả `{ proposalId, photoErrors }`. `submitDeleteProposal(placeId, note)`: `assertOnline` rồi gọi RPC. `ProposalDecision` = `approve` \| `reject` (kèm `note`) \| `withdraw`; `runProposalDecision(proposalId, decision)`: `assertOnline` rồi gọi đúng hàm |
| `proposalQueries.ts` | **Đọc:** `usePendingProposals(options?: { enabled?: boolean })`; `useMyProposals(options?: { enabled?: boolean })` (lấy id bằng `getCurrentUserId` như `usePlaces`); `useProposal(id)`. **Ghi:** `useSubmitEditProposal()` và `useSubmitDeleteProposal()`, thành công thì làm mới `proposals`, `auditLog`; `useProposalDecision()` với biến `{ proposalId, decision }`, thành công thì gọi `invalidatePlaceData` |
| `proposalState.ts` | **`getPlaceProposalActions(place, canEdit, myProposals)`** trả `{ kind: 'hidden' }` hoặc `{ kind: 'available', pendingEditId, pendingDeleteId }`. `hidden` khi `canEdit` đúng, quán chưa duyệt, hoặc đã xoá. Hai id là đề xuất đang chờ của mình cho quán này theo từng loại, không có thì `null`. **`getProposalDetailState({ proposal, role, currentUserId, latestVersionNo })`** trả `canDecide`, `canApprove`, `canWithdraw`, `isStale`, `showDiff`, đúng điều kiện P4: `isStale` chỉ khi đang chờ, loại sửa, `latestVersionNo` khác `null` và lớn hơn `baseVersionNo`; `showDiff` khi đang chờ, loại sửa, `placeName` khác `null` |
| `proposalState.test.ts` | Mỗi nhánh của 2 hàm: sửa thẳng được, quán chưa duyệt, đã xoá, đã có đề xuất chờ từng loại, đề xuất của quán khác không tính; manager/user, người gửi/người khác, đề xuất đã xử lý, quán đã xoá, bản cũ/không cũ, `latestVersionNo` `null` |
| `ProposalStatusBadge.tsx` | Như `ReviewStatusBadge`. `pending` = Chờ duyệt / `warning`, `approved` = Đã duyệt / `success`, `rejected` = Bị từ chối / `danger`, `withdrawn` = Đã rút / `medium` |
| `PlaceProposalActions.tsx` | `PlaceProposalActions({ place, canEdit, isOnline })`. Dùng `useMyProposals`, `getPlaceProposalActions`, `useSubmitDeleteProposal`, `useNoteAlert`. `hidden` thì không vẽ gì. Ngược lại: nhóm "Góp ý cho quán", dòng `wtg-caption` "Quản lý sẽ xem và duyệt góp ý của bạn.", 2 nút theo P6, P7 |
| `ProposalDecisionButtons.tsx` | `ProposalDecisionButtons({ proposal, state, isOnline })`: nút Duyệt (hỏi lại "Duyệt đề xuất <loại> quán <tên>?"), Từ chối (`useNoteAlert`), Rút đề xuất (hỏi lại). Toast thành công: "Đã duyệt đề xuất." / "Đã từ chối đề xuất." / "Đã rút đề xuất.". Lỗi: hộp "Lỗi" với `toUserMessage`. Nút tắt khi đang chạy |
| `ProposalDetailPage.tsx` | Route `#/proposals/:id`. Đọc: `useProposal`, `usePlace(placeId)` (chỉ khi `showDiff`), `useCategories`, `useTags`, `useMyRole`, `useAuth`; manager thêm `usePlaceVersions(placeId)` và `useUserLabels`. Bố cục: thông tin (P4), cảnh báo bản cũ, `PlaceDiffView` (trước = "Hiện tại" lấy bằng `placeToPayload`, sau = "Đề xuất"), `ProposalDecisionButtons`. Tiêu đề "Đề xuất sửa" / "Đề xuất xoá". Nút quay lại mặc định về `/settings`. Đang tải / lỗi tải: `EmptyState` như các trang khác |
| `MyProposalsPage.tsx` | Route `#/settings/my-proposals`, theo P8. Mỗi dòng bấm mở `#/proposals/:id`. Kéo xuống để tải lại |

**`features/review/`** (đã có)

| File | Nội dung |
|---|---|
| `ReviewQueuePage.tsx` | Route `#/settings/review`, theo P3. Dùng `usePendingPlaces`, `usePendingProposals`, `useUserLabels` (người tạo và người gửi). Hai phần có tiêu đề kèm số; trống cả hai: "Không có gì chờ duyệt." Kéo xuống thì tải lại cả hai |
| `DeletedPlacesPage.tsx` | Route `#/settings/deleted`, theo P10. Dùng `useDeletedPlaces`, `useUserLabels` (người xoá) |

**`features/versions/`** (thư mục mới)

| File | Nội dung |
|---|---|
| `types.ts` | `VersionReason` (5 giá trị), `PlaceVersionSummary` (`id`, `placeId`, `versionNo`, `reason`, `proposalId`, `restoredFrom`, `createdBy`, `createdAt`), `PlaceVersionDetail` (thêm `snapshot: PlacePayload`), `VERSION_REASON_LABELS` (P9) |
| `versionRepository.ts` | `listPlaceVersions(placeId)` (mới nhất trước); `getPlaceVersion(versionId)` (có `snapshot`, đọc bằng `parsePlacePayload`); `restorePlaceVersionRecord(versionId)` (RPC `restore_place_version`); `mapVersionRow` |
| `versionRepository.test.ts` | Đổi dòng đúng tên trường; `snapshot` hỏng → ném lỗi |
| `versionService.ts` | `restorePlaceVersion(versionId)`: `assertOnline` rồi gọi RPC |
| `versionQueries.ts` | `usePlaceVersions(placeId, options?: { enabled?: boolean })`, `usePlaceVersion(versionId)`, `useRestorePlaceVersion()` (biến `{ versionId }`, thành công thì gọi `invalidatePlaceData`) |
| `PlaceHistoryPage.tsx` | Route `#/places/:id/history`, theo P9. Dòng `wtg-caption` dưới tiêu đề là tên quán (`usePlace`). Dùng `useUserLabels` cho người tạo bản |
| `VersionDetailPage.tsx` | Route `#/places/:id/versions/:versionId`, theo P9. Dùng `usePlaceVersion`, `usePlace`, `useCategories`, `useTags`, `useRestorePlaceVersion`. Hỏi lại: "Khôi phục <tên quán> về bản N? Nội dung hiện tại vẫn còn trong lịch sử." Xong thì về `/places/:id` (thay trang) |

**`features/users/`** (thư mục mới)

| File | Nội dung |
|---|---|
| `types.ts` | `AppUser` (`id`, `label`, `email`, `role: Role`, `isOwner`, `createdAt`, `lastSignInAt`), `UserLabels` (bản ghi id → tên; dùng bản ghi thường, không dùng `Map`, để cache lưu vào IndexedDB được) |
| `userRepository.ts` | `listUsers()` (RPC `list_users`; vai trò lạ thì coi là `user` và ghi `logger.warn` như `fetchMyRole`); `setUserRoleRecord(userId, role)` (RPC `set_user_role`); `listUserLabels(ids)` (RPC `list_user_labels` → `UserLabels`) |
| `userLabels.ts` | `uniqueUserIds(ids)`: bỏ `null`, bỏ trùng, xếp thứ tự. `getUserLabel(labels, userId)`: `null` → "Người dùng đã xoá"; có tên → tên; chưa có → 8 ký tự đầu của id |
| `userLabels.test.ts` | Các nhánh của 2 hàm |
| `userService.ts` | `setUserRole(userId, role)`: `assertOnline` rồi gọi RPC |
| `userQueries.ts` | `useUsers()`; `useSetUserRole()` (biến `{ userId, role }`; thành công làm mới `users`, `auditLog`, và `ROLE_QUERY_KEY` khi `userId` là chính mình); `useUserLabels(ids)` (khoá `userLabels(uniqueUserIds(ids))`, chỉ chạy khi có ít nhất 1 id) |
| `UsersPage.tsx` | Route `#/settings/users`, theo P11. Hộp chọn: `useIonAlert` với 3 ô `radio` theo `ROLE_ORDER` và `ROLE_LABELS`; nút "Huỷ", "Lưu". Chọn đúng vai trò cũ thì không gọi gì |

**`features/audit/`** (thư mục mới)

| File | Nội dung |
|---|---|
| `auditRepository.ts` | `AUDIT_PAGE_SIZE = 50`. `AuditLogEntry` (`id: number`, `createdAt`, `actorName`, `action`, `placeId`, `summary`). `listAuditLog(beforeId: number \| null)`: các cột trên, `id` giảm dần, giới hạn 50; có `beforeId` thì lấy `id` nhỏ hơn. `mapAuditRow` |
| `auditPaging.ts` | `getNextAuditCursor(lastPage, pageSize)`: trang đủ `pageSize` dòng thì trả `id` của dòng cuối; ngược lại `undefined` (hết) |
| `auditPaging.test.ts` | Trang đủ 50 → id dòng cuối; trang 49 dòng → `undefined`; trang rỗng → `undefined` |
| `auditQueries.ts` | `useAuditLog()`: `useInfiniteQuery`, khoá `auditLog`, trang đầu `null`, trang sau bằng `getNextAuditCursor` |
| `AuditLogPage.tsx` | Route `#/settings/audit`, theo P12. Chữ dài được xuống dòng (`ion-text-wrap`). Nút "Tải thêm" tắt khi đang tải |

**`features/settings/`**

| File | Nội dung |
|---|---|
| `SettingsLinkItem.tsx` | `SettingsLinkItem({ label, to, badgeCount })`: đúng mẫu mục hiện có (`IonItem lines="none" button className="wtg-tap-target"`, `IonLabel`, icon `chevronForwardOutline`). Có thêm `IonBadge` khi `badgeCount` lớn hơn 0 |

### 3.3 File sửa

| File | Sửa |
|---|---|
| `app/App.tsx` | **Route:** `/places/new` → `PlaceFormPage mode="create"`; `/places/:id/edit` → `mode="edit"`; thêm `/places/:id/propose` (`mode="propose"`), `/proposals/:id`, `/settings/my-proposals`. **Bọc `RequireRole minRole="manager"`:** `/places/:id/history`, `/places/:id/versions/:versionId`, `/settings/review`, `/settings/deleted`. **Bọc `RequireRole minRole="admin"`:** `/settings/users`, `/settings/audit`. Mọi route mới đều qua `authed`. Cập nhật JSDoc danh sách route |
| `features/places/queryKeys.ts` | Mục 3.1 |
| `features/places/placePayload.ts` | Thêm 3 hàm. `placeToPayload(place: PlaceWithRelations): PlacePayload` (nội dung hiện tại của quán, ảnh qua `toPayloadPhoto`). `keptPayloadPhotos(current, removed)` (ảnh hiện có trừ ảnh bị gỡ, giữ thứ tự, qua `toPayloadPhoto`). `parsePlacePayload(value: unknown): PlacePayload` (kiểm nhẹ: là object, `name` là chuỗi, `category_ids`, `tag_ids`, `photos` là mảng; sai thì ném `ValidationError` "Dữ liệu quán không đọc được.") |
| `features/places/placePayload.test.ts` | Test cho 3 hàm trên |
| `features/photos/photoService.ts` | Thêm `withUploadedPhotos(placeId, keptPhotos, newPhotos, onProgress, save)`. Các bước: tải ảnh mới bằng `uploadPhotos`, với số ảnh đã có = số ảnh giữ lại; gọi `save` với ảnh giữ lại nối ảnh mới. `save` lỗi thì `discardUploadedPhotos` rồi ném lại lỗi. Trả `{ result, photoErrors }`. JSDoc trỏ P7 của 2b |
| `features/places/placeService.ts` | `createPlace` và `updatePlace` dùng `withUploadedPhotos`; `updatePlace` dùng `keptPayloadPhotos`. Hành vi giữ nguyên |
| `features/places/placeQueries.ts` | `useCreatePlace`, `useUpdatePlace`, `useDeletePlace` gọi `invalidatePlaceData` thay cho các lệnh làm mới hiện có |
| `features/places/PlaceFormPage.tsx` | Xem mục 3.4 |
| `features/places/PlaceDetailPage.tsx` | **Thêm `PlaceProposalActions`** (truyền `place`, `canEdit`, `isOnline`) sau phần "Các lần đi". **Thêm nhóm "Quản lý" cho manager/admin** (`hasRole(role, 'manager')`): nút viền "Lịch sử phiên bản" → `/places/:id/history`. Footer giữ nguyên |
| `features/review/reviewRepository.ts` | **Kiểu:** `PendingPlaceSummary` (`id`, `name`, `userId`, `createdAt`), `DeletedPlaceSummary` (`id`, `name`, `deletedAt`, `deletedBy`). **Hàm:** `listPendingPlaces()` (`review_status = pending`, `deleted_at` rỗng, cũ nhất trước); `listDeletedPlaces()` (`deleted_at` có giá trị, mới xoá nhất trước) |
| `features/review/reviewQueries.ts` | Thêm `usePendingPlaces(options?: { enabled?: boolean })`, `useDeletedPlaces()`. `useReviewAction` gọi `invalidatePlaceData` |
| `features/review/PlaceReviewPanel.tsx` | `handleReject` dùng `useNoteAlert`; bỏ hằng độ dài riêng (dùng `NOTE_MAX_LENGTH`). Câu chữ và hành vi giữ nguyên |
| `features/settings/SettingsPage.tsx` | **Thêm nhóm** "Đóng góp" và "Quản lý" theo P2, dùng `SettingsLinkItem`. Số chờ = độ dài `usePendingPlaces` + `usePendingProposals`, cả hai `enabled` chỉ khi manager/admin. **Sửa** 2 mục "Quản lý nhóm", "Quản lý nhãn" sang `SettingsLinkItem` (giữ chỗ, giữ chữ). Cập nhật JSDoc |
| `package.json`, `package-lock.json` (dòng 3 và 9) | `0.6.0` |

### 3.4 `PlaceFormPage.tsx`: chi tiết sửa

1. **Props.**
   - Thêm kiểu xuất `PlaceFormMode` = `create` \| `edit` \| `propose`, và `PlaceFormPageProps { mode }`.
   - Bỏ `isEditMode = Boolean(id)`. Thay bằng `needsExistingPlace` (`mode` khác `create`, dùng cho việc tải quán và nạp form) và so `mode === 'edit'` ở các chỗ chỉ dành cho sửa.
2. **Ảnh.** State, hiệu ứng và 3 hàm xử lý ảnh chuyển sang `usePlaceFormPhotos`. Nhóm "Ảnh" thay bằng `PlaceFormPhotos`. Chỗ nạp form gọi `setInitialPhotos`. `hasUnsavedChanges` dùng `hasPhotoChanges`.
3. **Trang báo.** Hai khối trang báo dùng `PlaceFormMessagePage`, với tiêu đề theo chế độ. Thêm các trang báo của chế độ đề xuất (P6):
   - "Không đề xuất sửa được quán này", lời "Chỉ đề xuất được cho quán đã duyệt và chưa bị xoá.";
   - "Bạn đã có một đề xuất sửa đang chờ", nút "Xem đề xuất" → `/proposals/:id`.

   Sửa thẳng được thì `Navigate` sang `/places/:id/edit` (thay trang). Đề xuất đang chờ lấy bằng `useMyProposals` (chỉ bật khi `mode` là `propose`) và `getPlaceProposalActions`.
4. **Tiêu đề và nút.**
   - Tiêu đề: `create` = "Địa điểm mới", `edit` = "Sửa địa điểm", `propose` = "Đề xuất sửa".
   - Nút góc phải: "Lưu", riêng `propose` là "Gửi".
   - Chữ chờ: "Đang lưu…", riêng `propose` là "Đang gửi…" (vẫn kèm "Đang tải ảnh i/n").
5. **Phần riêng.** Ở chế độ `propose`, ẩn "Trạng thái của bạn", "Đánh giá của bạn" và "Ghi chú của bạn". Giá trị vẫn ở trong form nhưng không được gửi.
6. **Ghi chú cho quản lý.** Chỉ ở `propose`: nhóm "Ghi chú cho quản lý" ngay sau "Câu chuyện", `IonTextarea` tối đa `NOTE_MAX_LENGTH`, có bộ đếm, giữ bằng `useState` riêng (không vào schema zod).
7. **Nút xoá.** Chỉ ở `edit` (như cũ).
8. **Lưu.**
   - `onSubmit` tách phần gọi lưu thành hàm trong `saveByMode(values, onProgress)`, chia 3 nhánh:
     - `create`: như cũ;
     - `edit`: như cũ;
     - `propose`: `useSubmitEditProposal` với ghi chú đã cắt khoảng trắng, rỗng thì `null`.
   - Riêng `propose`:
     - chưa đổi gì (`hasUnsavedChanges` sai) thì báo "Chưa có thay đổi nào để đề xuất." và dừng;
     - xong thì toast P6 rồi về `/places/:id` (thay trang).
   - Toast "N ảnh không thêm được." giữ cho cả 3 nhánh.
   - Log lỗi: `save_place_failed`, riêng `propose` là `submit_proposal_failed`.
   - `isSaving` tính cả lần gửi đề xuất.
9. **Kích thước.** Sau khi sửa, file không dài hơn 759 dòng (P16).

### 3.5 Không đổi

- Mọi file khác.
- `lib/errors.ts`: mã lỗi của 2 hàm mới đã nằm trong P14 của 2b.
- Hàm và policy của 2a, 2b.
- Trang danh sách, vuốt thẻ, trang chủ.

---

## 4. Tài liệu

| File | Sửa |
|---|---|
| `docs/SETUP.md` bước 5 | Thêm mục 14: `supabase/migrations/20261221000100_management_reads.sql` (hàm đọc cho trang quản lý, `docs/PLAN-SELFHOST-2C.md`) |
| `docs/SELFHOST.md` mục 12 | Thêm 1 gạch đầu dòng: việc duyệt, khôi phục, đổi vai trò, xem nhật ký làm trong app (Cài đặt → nhóm "Quản lý"), không cần Studio; Studio chỉ còn cho việc xoá hẳn |
| `docs/SELFHOST.md` mục 13 | Dòng nhật ký 2c (ở bước ghi kết quả) |
| File này | Mục "Kết quả" (ở bước ghi kết quả) |

---

## 5. Thứ tự triển khai và GATE

1. **Claude viết code, migration, file kiểm, tài liệu, và kịch bản T1–T8** (trong scratchpad).
   - Chạy kiểm cục bộ: lint, typecheck, test, build, check:size, prettier `--check` trên các file code đã đổi.
   - Đếm dòng `PlaceFormPage.tsx` (P16).
   - Chưa `git add`.
2. **Sao lưu.** `[USER]` chạy `sudo systemctl start wheretogo-backup.service`. Claude kiểm qua SSH: có thư mục sao lưu mới.
3. **GATE A** (laptop)
   - `[USER]` Trong Studio, chạy lần lượt 3 file Claude đưa: PHẦN TRƯỚC → migration → PHẦN SAU, gửi kết quả.
   - Claude đối chiếu. Rồi kiểm qua SSH thuộc tính và quyền gọi của 2 hàm.
   - Claude chạy T1–T8 (ROLLBACK), chạy lại PHẦN SAU.
4. **GATE B** (dev server trỏ laptop)
   - Claude chạy `web-dev` trong Browser pane. Không dán link Maps (P22).
   - Sau mỗi bước có ghi "DB", Claude kiểm qua SSH.
   - `[USER]` **Tài khoản A:**
     - B1: Cài đặt ghi `0.6.0`, "Quản trị viên"; có nhóm "Đóng góp" ("Đề xuất của tôi") và nhóm "Quản lý" ("Hàng chờ duyệt" không có số, "Quán đã xoá", "Người dùng", "Nhật ký").
     - B2: "Nhật ký" có 14 dòng, mới nhất trên cùng, không có "Tải thêm". Bấm một dòng có quán thì mở được quán.
     - B3: "Người dùng" có 4 tài khoản. A có nhãn "Chủ", bấm không mở hộp chọn. 3 tài khoản còn lại ghi "Người dùng".
     - B4: "Quán đã xoá" có P1 và P2, kèm lúc xoá và người xoá. Mở P1 → "Khôi phục" → P1 về trang chủ. DB: P1 hết xoá mềm; 15 dòng nhật ký.
     - B5: P1 → "Lịch sử phiên bản": 4 bản, bản 4 ghi "Hiện tại". Chỉ xem.
   - `[USER]` **Đăng xuất, đăng nhập C:**
     - B6: Cài đặt ghi "Người dùng"; có "Đóng góp", không có "Quản lý". Mở link `#/settings/review` (Claude gửi) → về Cài đặt. "Đề xuất của tôi" ghi "Bạn chưa gửi đề xuất nào."
     - B7: P1 có nhóm "Góp ý cho quán" với "Đề xuất sửa" và "Đề xuất xoá". Chân trang chỉ có "Sửa đánh giá". Không có "Lịch sử phiên bản".
     - B8: "Đề xuất sửa" → tiêu đề "Đề xuất sửa"; không có 3 phần "… của bạn", không có nút xoá.
       - Bấm "Gửi" ngay → "Chưa có thay đổi nào để đề xuất."
       - Đổi giá 30.000–70.000, gỡ 1 ảnh, thêm 1 ảnh, ghi chú "Thử đề xuất sửa" → Gửi → toast, về P1. Giá P1 chưa đổi; nút thành "Xem đề xuất sửa đang chờ".
       - DB: 1 đề xuất sửa `pending`, `base_version_no` 4; payload 3 ảnh, trong đó 1 ảnh mới nằm trong thư mục của C; có file mới; P1 chưa đổi; 16 dòng nhật ký.
     - B9: "Xem đề xuất sửa đang chờ" → "Chờ duyệt"; so sánh "Khoảng giá" (Hiện tại 20.000–60.000, Đề xuất 30.000–70.000); "Ảnh": thêm 1, bỏ 1; có nút "Rút đề xuất". Không bấm.
     - B10: P1 → "Đề xuất xoá", lý do "Thử rút" → Gửi → nút thành "Xem đề xuất xoá đang chờ".
       - Mở → "Rút đề xuất" → "Đã rút". Quay về P1 → nút lại là "Đề xuất xoá".
       - Gửi lần nữa với lý do "Thử từ chối xoá".
       - DB: 2 đề xuất xoá (1 `withdrawn`, 1 `pending`); 19 dòng nhật ký.
   - `[USER]` **Tài khoản A:**
     - B11: Cài đặt: "Hàng chờ duyệt" có số 2.
       - Trang hàng chờ: không có quán mới; "Đề xuất đang chờ" có 2 dòng (Sửa P1, Xoá P1), tên C.
       - Mở đề xuất sửa → thấy tên C, ghi chú, so sánh như B9, KHÔNG có cảnh báo bản cũ → "Duyệt" (có hỏi lại) → "Đã duyệt".
       - DB: P1 giá 30/70; 3 dòng ảnh, ảnh mới có `user_id` của C; phiên bản 5 lý do `proposal`; 20 dòng nhật ký.
     - B12: Mở đề xuất xoá → "Từ chối", lý do "Không xoá" → "Bị từ chối". Hàng chờ ghi "Không có gì chờ duyệt."; số ở Cài đặt mất. DB: 21 dòng nhật ký.
   - `[USER]` **Tài khoản C:**
     - B13: "Đề xuất của tôi" có 3 dòng, mới nhất trước: Xoá "Bị từ chối" (lý do "Không xoá"), Xoá "Đã rút", Sửa "Đã duyệt". P1 có giá mới và ảnh mới.
       - Gửi đề xuất sửa mới: chỉ đổi tên thành "P1 thử 2c". DB: 22 dòng nhật ký.
   - `[USER]` **Tài khoản A:**
     - B14: Sửa thẳng P1: giá 40.000–80.000 → Lưu (phiên bản 6).
       - Mở đề xuất đổi tên ở hàng chờ → CÓ cảnh báo "dựa trên bản 5, quán đã có bản 6".
       - So sánh có "Tên" và "Khoảng giá" (40.000–80.000 → 30.000–70.000).
       - Từ chối, không ghi lý do.
       - DB: 24 dòng nhật ký.
     - B15: P1 → "Lịch sử phiên bản": 6 bản (6 "Sửa" Hiện tại, 5 "Duyệt đề xuất", 4 "Sửa", …).
       - Mở bản 4: so sánh "Hiện tại → Bản 4" có Khoảng giá 40.000–80.000 → 20.000–60.000 và ảnh thêm/bỏ.
       - "Khôi phục bản này" (hỏi lại) → về P1, giá 20.000–60.000.
       - Mở lại lịch sử → bản 7 "Khôi phục bản cũ" là "Hiện tại". Mở bản 7 → "Bản này giống nội dung hiện tại.", không có nút.
       - DB: phiên bản 7 lý do `restore`, `restored_from` = id bản 4; 25 dòng nhật ký.
     - B16: "Người dùng" → C → chọn "Quản lý" → Lưu → C ghi "Quản lý". DB: `user_roles` 2 dòng; 26 dòng nhật ký.
   - `[USER]` **Tài khoản C:**
     - B17: Cài đặt ghi "Quản lý"; nhóm "Quản lý" có "Hàng chờ duyệt", "Quán đã xoá", KHÔNG có "Người dùng", "Nhật ký".
       - P1 không còn "Góp ý cho quán"; có nút "Sửa" và "Lịch sử phiên bản".
       - Mở link `#/settings/audit` → về Cài đặt.
   - `[USER]` **Tài khoản A:**
     - B18: Đổi C về "Người dùng".
       - "Nhật ký": các dòng mới ở trên cùng, đọc được.
       - Xoá mềm P1 (Sửa → Xoá địa điểm). "Quán đã xoá" có P1, P2.
       - DB cuối: 9 quán (2 xoá mềm); 15 phiên bản (P1 có 7); 4 đề xuất, 0 đang chờ; 28 dòng nhật ký; 3 dòng ảnh; 5 file; `user_roles` 1 dòng.
5. **Commit.**
   - Claude `git add` đúng các file ở mục 3–4, migration, file kiểm, file kế hoạch này.
   - KHÔNG add `docs/DESIGN-IDEAS-2026-12.md`: file của phiên khác.
   - `[USER]` commit (không chạy `git add .`), rồi push.
6. **CI.** Claude kiểm `ci` và `deploy-web` qua GitHub API. Đỏ thì dừng.
7. **GATE C** (iPhone, tài khoản A). `[USER]` Đóng hẳn rồi mở lại app và kiểm:
   - Cài đặt ghi `0.6.0`, có 2 nhóm mới;
   - "Hàng chờ duyệt" trống;
   - "Quán đã xoá" có P1, P2;
   - "Người dùng" có 4 tài khoản;
   - "Nhật ký" có các dòng của GATE B;
   - mở một quán thật → "Lịch sử phiên bản" (chỉ xem, không khôi phục);
   - "Đề xuất của tôi" trống;
   - bật chế độ máy bay: "Nhật ký" vẫn mở được từ cache, không có nút ghi.
8. **Ghi kết quả.**
   - Claude ghi mục "Kết quả" của file này và dòng nhật ký trong `SELFHOST.md`, cập nhật memory, `git add` 2 file.
   - `[USER]` commit, push.

---

## 6. Rủi ro và cách xử lý

| Rủi ro | Cách xử lý |
|---|---|
| Migration lỗi giữa chừng | Cả file là một giao dịch: lỗi thì không đổi gì. Gửi lỗi cho Claude, quay về PLAN |
| Hàm mới làm lộ email, tên | `list_users` chỉ admin; `list_user_labels` chỉ manager/admin. T1–T3, T8 kiểm trước khi dùng web |
| Tách `PlaceFormPage` làm hỏng tạo/sửa quán | Chuyển nguyên JSX và state, không viết lại. GATE B có sửa thẳng (B14) và xoá (B18); GATE C dùng app thật |
| Duyệt đề xuất cũ ghi đè thay đổi mới hơn | Cảnh báo bản cũ (P4), so sánh với nội dung HIỆN TẠI; bản trước vẫn còn trong lịch sử để khôi phục |
| Ảnh của đề xuất bị từ chối hoặc bị rút thành mồ côi | P33 (định nghĩa 2b) dọn khi người gửi mở app, sau 1 giờ |
| Hàng chờ cũ vì cache 30 giây | Kéo xuống để tải lại; mọi lần ghi gọi `invalidatePlaceData` |
| Email người dùng nằm trong cache IndexedDB của máy admin | Chỉ máy của admin có; đăng xuất thì xoá cache (sẵn có). Chấp nhận |
| Bản build vượt giới hạn precache 2 MiB | `check:size` ở bước 1; vượt thì dừng, quay về PLAN |
| Hai manager xử lý cùng một đề xuất | Hàm 2b khoá dòng; người sau nhận 55000 "Địa điểm đã thay đổi, hãy tải lại trang." |
| Admin tự hạ vai trò của mình | Chọn rồi bấm "Lưu" đã là một bước xác nhận; chủ không bị đổi (trigger 2a). Admin khác có thể đặt lại |

---

## 7. Checklist

```
IMPLEMENTATION CHECKLIST:
1. Tạo supabase/migrations/20261221000100_management_reads.sql đúng mục 2.1 (A, B, C).
2. Tạo supabase/checks/20261221000100_verify.sql đúng mục 2.2 (PHẦN TRƯỚC, PHẦN SAU).
3. Viết kịch bản T1–T8 (mục 2.3) trong scratchpad, không đưa vào repo.
4. Sửa features/places/queryKeys.ts (mục 3.1).
5. Tạo shared/time/dateTime.ts và dateTime.test.ts.
6. Tạo shared/hooks/useNoteAlert.ts.
7. Tạo features/places/placeDataInvalidation.ts.
8. Sửa features/places/placePayload.ts (placeToPayload, keptPayloadPhotos, parsePlacePayload) và placePayload.test.ts.
9. Sửa features/photos/photoService.ts (withUploadedPhotos).
10. Sửa features/places/placeService.ts (dùng withUploadedPhotos, keptPayloadPhotos) và placeQueries.ts (invalidatePlaceData).
11. Tạo features/place-diff/: placeDiff.ts, placeDiff.test.ts, PlaceDiffView.tsx.
12. Tạo features/users/: types.ts, userRepository.ts, userLabels.ts, userLabels.test.ts, userService.ts, userQueries.ts, UsersPage.tsx.
13. Tạo features/versions/: types.ts, versionRepository.ts, versionRepository.test.ts, versionService.ts, versionQueries.ts, PlaceHistoryPage.tsx, VersionDetailPage.tsx.
14. Tạo features/proposals/: types.ts, proposalRepository.ts, proposalRepository.test.ts, proposalService.ts, proposalQueries.ts, proposalState.ts, proposalState.test.ts, ProposalStatusBadge.tsx, PlaceProposalActions.tsx, ProposalDecisionButtons.tsx, ProposalDetailPage.tsx, MyProposalsPage.tsx.
15. Sửa features/review/reviewRepository.ts, reviewQueries.ts, PlaceReviewPanel.tsx; tạo ReviewQueuePage.tsx, DeletedPlacesPage.tsx.
16. Tạo features/audit/: auditRepository.ts, auditPaging.ts, auditPaging.test.ts, auditQueries.ts, AuditLogPage.tsx.
17. Tạo features/places/PlaceFormMessagePage.tsx, usePlaceFormPhotos.ts, PlaceFormPhotos.tsx; sửa PlaceFormPage.tsx đúng mục 3.4.
18. Sửa features/places/PlaceDetailPage.tsx (PlaceProposalActions, nút Lịch sử phiên bản).
19. Tạo features/settings/SettingsLinkItem.tsx; sửa SettingsPage.tsx (P2).
20. Sửa app/App.tsx (route và JSDoc, mục 3.3).
21. Đổi phiên bản web 0.6.0 (package.json, package-lock.json dòng 3 và 9).
22. Chạy lint, typecheck, test, build, check:size, prettier --check trên file code đã đổi; đếm dòng PlaceFormPage.tsx; sửa tới khi đạt.
23. Sửa docs/SETUP.md bước 5 và docs/SELFHOST.md mục 12 (mục 4).
24. [USER] Chạy sao lưu thủ công; Claude kiểm có bản sao lưu mới.
25. [GATE A] [USER] Studio: PHẦN TRƯỚC → migration → PHẦN SAU, gửi kết quả. Claude đối chiếu, kiểm 2 hàm qua SSH, chạy T1–T8 (ROLLBACK), chạy lại PHẦN SAU. Sai thì dừng, quay về PLAN.
26. [GATE B] Claude chạy web-dev trong Browser pane; [USER] kiểm B1–B18 bằng tài khoản A và C; Claude kiểm database sau các bước có ghi DB.
27. Claude git add các file của 2c (không add docs/DESIGN-IDEAS-2026-12.md); [USER] commit (không git add .) và push.
28. Claude kiểm ci và deploy-web; đỏ thì dừng.
29. [GATE C] [USER] Kiểm trên iPhone (mục 5, bước 7).
30. Claude ghi mục Kết quả của file này, dòng Nhật ký SELFHOST.md mục 13, cập nhật memory, git add 2 file; [USER] commit, push.
```

### 7.1 Checklist bổ sung (P23, P24), chạy giữa bước 26, trước khi làm tiếp B8

```
26a. `web/src/features/places/PlaceFormMessagePage.tsx`: bỏ `IonPage` (cả import), trả fragment gồm `IonHeader` và `IonContent`; cập nhật JSDoc: phải đặt bên trong `IonPage` của `PlaceFormPage`, nêu lý do P23.
26b. `web/src/features/places/PlaceFormPage.tsx`: nhánh `blockedMessage` trả `<IonPage><PlaceFormMessagePage …>…</PlaceFormMessagePage></IonPage>`. Không dài hơn 759 dòng.
26c. P24 (a), 8 file: `audit/AuditLogPage.tsx`, `proposals/MyProposalsPage.tsx`, `proposals/ProposalDetailPage.tsx`, `review/DeletedPlacesPage.tsx`, `review/ReviewQueuePage.tsx`, `users/UsersPage.tsx`, `versions/PlaceHistoryPage.tsx`, `versions/VersionDetailPage.tsx`.
26d. P24 (b): `web/src/features/settings/SettingsLinkItem.tsx`.
26e. Chạy lint, typecheck, test, build, check:size, prettier `--check` trên các file vừa sửa.
26f. Trong khung Browser, tài khoản C: mở lại "Đề xuất sửa" của P1 bằng cách bấm trong app, form phải hiện mà không cần can thiệp; xem lại Cài đặt và "Đề xuất của tôi". Rồi làm tiếp B8–B10. Chế độ "Sửa" kiểm ở B14 (tài khoản A).
```

---

## Kết quả

**Kết quả kiểm (2026-12-21 → 2026-12-22).**

- Bước 22 (21/12): prettier, typecheck, lint (0 lỗi, 1 cảnh báo có sẵn ở `PlaceFormPage.tsx`), vitest (36 file, 245 test), build, check:size đều đạt. `PlaceFormPage.tsx` còn 751 dòng.
- Bước 24: bản sao lưu `2026-12-22_231150`.
- GATE A đạt (22/12):
  - PHẦN TRƯỚC khớp cả 8 dòng. Migration chạy trong Studio. PHẦN SAU khớp cả 12 dòng.
  - `list_user_labels`, `list_users` là security definer, `search_path = public`; `authenticated` gọi được, `anon` và public không gọi được.
  - T1–T8 đạt, mỗi phép thử kết thúc bằng ROLLBACK. Chạy lại PHẦN SAU không đổi.
- GATE B đạt đủ B1–B18 (22/12, dev server, tài khoản A và C):
  - B1–B5 user bấm. B6–B18 Claude bấm trong Browser pane theo yêu cầu của user; user tự đăng nhập mỗi lần đổi tài khoản.
  - B8 lần đầu lộ lỗi form đen. Dừng, về PLAN, user duyệt P23 và P24, sửa xong mới làm tiếp (mục 7.1). Sau khi sửa: "Đề xuất sửa" (B8, B13) và "Sửa" (B14, B18) đều hiện bình thường; `PlaceFormPage.tsx` 753 dòng.
  - Đề xuất: sửa giá và ảnh → duyệt → P1 bản 5 `proposal`; xoá → rút; xoá lần 2 → từ chối có lý do; đổi tên → cảnh báo bản cũ (bản 5, quán đã có bản 6) → từ chối không lý do.
  - Khôi phục bản 4 → bản 7 `restore`, `restored_from` trỏ đúng bản 4.
  - C lên "Quản lý" rồi về "Người dùng". P1 xoá mềm lại.
- Bước 26e và lần kiểm cuối trước commit: mọi mục của bước 22 đạt lại (245 test).
- Bước 27–28: commit `a583cc8` (64 file); ci và deploy-web xanh; GitHub Pages phục vụ 0.6.0.
- GATE C đạt trên iPhone (22/12, user báo). Số dòng trong database không đổi sau GATE C.
- Số dòng cuối: 9 quán (7 hiện, 2 đã xoá mềm là P1 và P2), 15 phiên bản (P1 có 7), 4 đề xuất (1 duyệt, 1 rút, 2 từ chối, 0 đang chờ), 29 dòng nhật ký, 3 dòng `photos`, 5 file ảnh, 2 dòng `user_roles`.

**Lệch so với kế hoạch (để REVIEW).**

- Bổ sung giữa chừng, user đã duyệt: P23 (sửa form đen) và P24 (lề 8 trang mới, mũi tên kép ở Cài đặt).
- Web:
  - `mapVersionDetailRow` cũng được export từ `versionRepository.ts` để viết test.
  - Trang lịch sử có thêm câu "Quán này chưa có phiên bản nào." khi danh sách rỗng.
  - `userRepository.ts` tự kiểm vai trò bằng hàm `toRole` riêng trong file; `roleRepository.ts` có sẵn đoạn kiểm giống vậy nhưng không export.
  - `proposalRepository.ts` dùng `overrideTypes`, vì kiểu suy ra coi quán lồng trong đề xuất là mảng.
  - Đề xuất của quán đã xoá: ẩn nút "Duyệt" thay vì làm mờ.
  - `PlaceFormPage.tsx`: thêm component `FieldError` trong file và gộp các trang báo vào `renderBlockedMessage` để giữ giới hạn 759 dòng.
  - `usePlaceFormPhotos.ts` có 1 dòng `eslint-disable-next-line` kèm lý do (đoạn mã chuyển nguyên từ `PlaceFormPage.tsx`).
- GATE B:
  - B được user đổi thành "Quản lý" lúc B3–B4 và giữ nguyên theo ý user. Vì vậy số dòng nhật ký và `user_roles` từ B4 trở đi đều nhiều hơn kế hoạch 1.
  - Giá thật của P1 trong database là 20 và 60 đồng, không phải 20.000 và 60.000 như kế hoạch ghi; B9 và B15 hiện "20 ₫ – 60 ₫".
  - B17: đổi địa chỉ thành `#/settings/audit` khi app đang mở thì app hiện trang chủ (Ionic coi là thao tác quay lại); tải lại trang tại địa chỉ đó thì về Cài đặt đúng kế hoạch. Cả hai lần không hiện nội dung Nhật ký.
- GATE C: thêm bước mở form "Sửa" của một quán thật rồi "Huỷ", để kiểm P23 trên iPhone.

**Ghi chú (không phải lệch).**

- Mỗi route chỉ được giữ một `IonPage`: đổi sang component có `IonPage` khác theo trạng thái thì trang mới kẹt ở `ion-page-invisible` (P23).
- Nút quay lại, không sửa: lưu form "Sửa" xong rồi quay lại từ quán thì về thẳng trang chủ (đoạn điều hướng có từ trước 2c); khôi phục bản cũ xong rồi quay lại từ quán thì qua trang lịch sử một lần nữa rồi mới thoát.
- `ManageTagsPage`, `ManageCategoriesPage` và mục "Xoá ảnh đã lưu tạm" chưa sửa hiển thị (ngoài phạm vi P24).
- `service_role` gọi được 2 hàm mới (mặc định của Supabase).
