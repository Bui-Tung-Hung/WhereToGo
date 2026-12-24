# KẾ HOẠCH TỰ HOST — ĐỢT 2e: VÁ 4 CHỖ HỞ SAU KHI MỞ ĐĂNG KÝ

Ngày: 2026-12-23. Chế độ: **PLAN**. Chưa thực hiện cho tới khi user gõ `ENTER EXECUTE MODE`.

**Nguồn:** REVIEW đợt 2d ngày 2026-12-23 thấy 4 chỗ hở nằm trong chính kế hoạch 2d (code làm đúng kế hoạch). Đăng ký đang mở từ 09:23 cùng ngày. User xác nhận Google Auth Platform đang ở trạng thái "In production".

**Quy ước, ký hiệu tài khoản, bảo mật khi làm:** như `docs/PLAN-SELFHOST-2D.md`. Nhắc lại các điểm chính:
- `[USER]` = bước chỉ user làm được. `[GATE]` = dừng, chờ kết quả để đối chiếu. `P#` = mặc định kỹ thuật, user duyệt cùng kế hoạch.
- SSH chỉ để đọc và chạy lệnh kiểm. Phép thử ghi dữ liệu chỉ chạy trong một giao dịch kết thúc bằng ROLLBACK.
- User tự commit và push. Mỗi bước trong Studio là một file có đánh số.
- Code theo skill `code-design-principles`: hàm thuần có test, dùng lại hàm đã có, không thêm thư viện.

---

## 0. Phạm vi

### 0.1 Bốn chỗ hở

| # | Hiện trạng | Hậu quả |
|---|---|---|
| L1 | Phép kiểm link Google Maps (database và web) nhận mọi tên miền dạng `google.<2–3 chữ>.<2–3 chữ>`, ví dụ `google.abc.xyz`. Phép kiểm ở database không xét phần đường dẫn; web nhận cả `www.google.com/url?q=<trang khác>` vì có tham số `q` | Người lạ gửi được link dẫn ra trang ngoài Google. Quán phải qua duyệt, nên người dễ bấm nhầm là quản lý |
| L2 | Tên quán chỉ gồm ký tự xuống dòng, khoảng trắng đặc biệt hoặc ký tự vô hình vẫn qua: `trim()` của Postgres chỉ cắt dấu cách | Hàng chờ duyệt có quán không thấy tên |
| L3 | Giá dạng `20.0` qua phép kiểm nhưng lỗi khi ghi vào cột số nguyên. Toạ độ cực nhỏ (ví dụ `1e-400`) cũng cùng loại | Đề xuất gửi được nhưng không duyệt được, chỉ từ chối được. Chỉ xảy ra khi gọi thẳng API |
| L4 | `erase_user_account` chỉ thay tên **hiện tại** của người bị xoá trong nhật ký do người khác ghi | Ai đổi tên Google trước khi xin xoá thì tên cũ còn trong nhật ký, trái với trang quyền riêng tư |

Đã thử trực tiếp trên database: L1 (tên miền), L2, L3 (cả giá và toạ độ). Chỉ đọc mã: L4. Với `www.google.com/url?q=…`: Google trả một trang của chính họ (HTTP 200), không tự chuyển đi.

### 0.2 Hành vi sau 2e

| Ai | Thấy gì khác |
|---|---|
| Người dùng bình thường | Không khác. Link từ nút "Chia sẻ" của Google Maps, và link `google.com`, `google.com.vn`, vẫn dùng được |
| Người dán link của tên miền Google nước khác (ví dụ `google.co.jp`) | "Link Google Maps không hợp lệ". Dùng nút "Chia sẻ" trong Google Maps để lấy link khác |
| Người gọi thẳng API với dữ liệu sai | "Dữ liệu không hợp lệ." ngay lúc gửi |
| Admin | Xoá tài khoản thì mọi tên từng dùng của người đó đều được thay trong câu nhật ký |

### 0.3 Không có trong 2e

| Việc | Lý do |
|---|---|
| Sửa `server/` (cũng dùng mẫu tên miền rộng) | Server chỉ đi theo link bắt đầu từ `maps.app.goo.gl` và `goo.gl/maps`, và web kiểm lại kết quả bằng phép kiểm mới. Không phải deploy lại Vercel |
| Danh sách đủ 187 tên miền của Google | Phải giữ hai bản giống nhau ở database và web, trong khi link "Chia sẻ" luôn là `maps.app.goo.gl` |
| Chặn tên vô hình ngay ở form web | Không gõ ra được bằng bàn phím thường; database đã chặn |
| Tên người do quản lý tự gõ trong lý do từ chối | Chữ tự do, không nhận ra chắc chắn được |
| Tự nối lại Wi-Fi trên laptop (mất mạng từ 12:23 ngày 2026-12-23 tới 08:02 ngày 2026-12-24, máy chỉ thử nối lại một lần) | User quyết định không làm (2026-12-24) |
| Các việc ở mục 0.4 của kế hoạch 2d, và Y1 | Như cũ |

---

## 1. Bảng mặc định kỹ thuật của 2e

| # | Hạng mục | Mặc định |
|---|---|---|
| P1 | Tên miền được nhận | Đúng 4 nhóm: `google.com` và `google.com.vn` (mỗi cái có thể kèm `www.` hoặc `maps.`), `maps.app.goo.gl`, `goo.gl`. **Danh sách cố định, không dùng mẫu.** Lý do: có những đuôi như `co.nl` do tư nhân bán tên miền con, nên mẫu nào cũng còn kẽ hở |
| P2 | Đường dẫn được nhận | Host `google.*`: `/maps` (ngay sau là `/`, `?`, `#` hoặc hết chuỗi), hoặc trang gốc kèm tham số (dạng `maps.google.com/?q=…`). Host `goo.gl`: `/maps`, cùng cách xét đó. Host `maps.app.goo.gl`: mọi đường dẫn |
| P3 | Chống lách đường dẫn | Từ chối link có khoảng trắng, ký tự điều khiển hoặc dấu `\`. Từ chối đường dẫn có đoạn `.` hoặc `..`, kể cả viết `%2e`. Lý do: trình duyệt rút gọn `/maps/../url` thành `/url`, còn database chỉ thấy chuỗi thô. Tên quán có `...` ở giữa vẫn qua |
| P4 | Web khớp database | `isSupportedMapsUrl` theo P1–P3 (trình duyệt đã tự rút gọn `..`, nên web xét đường dẫn sau khi rút gọn). Schema của form cắt khoảng trắng hai đầu link trước khi kiểm, để link dán dư dấu cách vẫn lưu được |
| P5 | Tên quán | Thêm điều kiện: có ít nhất một ký tự nhìn thấy được. Liệt kê rõ mã Unicode của các ký tự vô hình (mục 2.1 B), không dựa vào cài đặt ngôn ngữ của database. Tên chỉ có emoji vẫn hợp lệ |
| P6 | Giá, toạ độ | Kiểm theo **dạng chữ**: giá chỉ gồm 1–10 chữ số; toạ độ gồm dấu trừ (nếu có), 1–3 chữ số, và tối đa 30 chữ số thập phân. Giữ nguyên các phép kiểm khoảng giá trị. Form web luôn gửi đúng dạng này |
| P7 | Tên trong nhật ký | Thêm cột `audit_log.target_name` (chữ, có thể trống): tên của người được nhắc tới, chụp đúng lúc ghi. `write_audit_log` tự điền, nên không phải sửa hàm nào gọi nó. Hàm xoá tài khoản thay theo cột này, tức là đúng cái tên đã nằm trong câu |
| P8 | Dòng nhật ký cũ | Migration điền `target_name` cho các dòng đã có, chỉ khi câu nhật ký chứa đúng " của " + tên hiện tại. Dòng không khớp thì để trống, và khi xoá tài khoản sẽ dùng tên hiện tại như cách cũ. Phải tắt trigger chống sửa nhật ký trong giao dịch đó, giống cách `erase_user_account` đang làm |
| P9 | Dữ liệu cũ | Không tự sửa quán nào. PHẦN SAU báo số quán và đề xuất đang chờ không đạt luật mới; mong đợi 0 |
| P10 | Đăng ký trong lúc làm | Giữ **mở**. Migration là một giao dịch ngắn. Web 0.7.0 vẫn chạy được sau migration |
| P11 | Phiên bản web | `0.7.0` → `0.7.1` |
| P12 | Sao lưu | `[USER]` chạy sao lưu thủ công ngay trước migration |

---

## 2. Database

### 2.1 Migration: `supabase/migrations/20261223000200_tighten_place_checks.sql`

Một giao dịch (`begin` … `commit`), chú thích tiếng Việt đầu file trỏ tới kế hoạch này. Mọi hàm giữ nguyên tên, tham số, kiểu trả, `language`, tính chất (`immutable` / `security definer`…) và `set search_path = public`; dùng `create or replace` nên quyền đang có không đổi. Không thêm hàm mới (tổng vẫn 43).

**A. `is_google_maps_url(p_url text)` (L1)** — đúng khi thoả cả ba:
1. Không chứa khoảng trắng, ký tự điều khiển (U+0001–U+0020, U+007F) hoặc dấu `\`.
2. Khớp P1 và P2, bắt đầu bằng `https://`, không phân biệt hoa thường, ngay sau host phải là `/`, `?` hoặc `#` theo P2 (không nhận cổng, không nhận `tên@`).
3. Phần trước `?` và `#` không có đoạn `.` hoặc `..`, kể cả `%2e`.

**B. `assert_valid_place_payload(p_payload jsonb)` (L2, L3)** — sửa đúng ba chỗ, phần còn lại chép nguyên từ `20261223000100`:
1. Tên: sau phép kiểm độ dài hiện có, thêm P5. Ký tự coi là vô hình: U+0001–U+0020, U+007F–U+00A0, U+00AD, U+034F, U+061C, U+115F–U+1160, U+1680, U+17B4–U+17B5, U+180B–U+180F, U+2000–U+200F, U+2028–U+202F, U+205F–U+206F, U+2800, U+3000, U+3164, U+FE00–U+FE0F, U+FEFF, U+FFA0.
2. Giá: kiểm dạng chữ theo P6 trước, rồi mới ép kiểu và so khoảng. Bỏ phép so với `trunc` vì không còn cần.
3. Toạ độ: kiểm dạng chữ theo P6 trước, rồi mới ép kiểu và so khoảng.

Mọi trường hợp sai vẫn báo `invalid_payload` / 22023.

**C. Cột `target_name` và `write_audit_log` (L4)**
1. Thêm cột `target_name text` vào `public.audit_log`, không có giá trị mặc định, kèm `comment on column`.
2. `write_audit_log`: ghi `target_name` = `audit_user_label(p_target_user_id)`, hoặc trống khi `p_target_user_id` trống. Phần còn lại giữ nguyên.
3. Điền dòng cũ theo P8: tắt trigger `audit_log_no_update_delete`, cập nhật một lần, bật lại trigger.

**D. `erase_user_account(p_user_id uuid)` (L4)** — sửa đúng câu cập nhật thứ hai của phần nhật ký, phần còn lại chép nguyên:
- Với mọi dòng có `target_user_id` là người đó: thay " của " + (`target_name`, trống thì tên hiện tại) bằng " của Người dùng đã xoá", rồi đặt `target_name` thành "Người dùng đã xoá" nếu đang có giá trị.

Quyền: cột mới theo quyền sẵn có của bảng. Chỉ admin đọc được `audit_log` (RLS); web không đọc cột này.

### 2.2 File kiểm: `supabase/checks/20261223000200_verify.sql`

Chỉ đọc, 2 phần, mỗi phần là một câu `select`, cột `muc | so_luong`. Đăng ký đang mở nên số dữ liệu có thể tăng; số ghi dưới đây đọc ngày 2026-12-24, dùng để so sánh.

| Mục | TRƯỚC | SAU |
|---|---|---|
| `cot_target_name` | 0 | 1 |
| `tong_ham` | 43 | 43 |
| `trigger_nhat_ky_dang_bat` | 3 | 3 |
| `authenticated_quyen_nhat_ky` (chỉ SELECT) | 1 | 1 |
| `web_goi_ham_noi_bo` (`is_google_maps_url`, `assert_valid_place_payload`, `write_audit_log`, `erase_user_account`; cả `anon` và `authenticated`) | 0 | 0 |
| `nhat_ky` | 41 (hoặc hơn) | bằng hoặc hơn TRƯỚC |
| `nhat_ky_nhac_ten` (7 loại: `place_approve`, `place_reject`, `proposal_approve`, `proposal_reject`, `role_change`, `user_block`, `user_unblock`) | 14 (hoặc hơn) | bằng hoặc hơn TRƯỚC |
| `nhat_ky_nhac_ten_lech` (TRƯỚC: câu không chứa " của " + tên hiện tại; SAU: `target_name` trống) | 0 | 0 |
| `quan_sai_link` (tính cả quán đã xoá) | — | 0 |
| `de_xuat_cho_sai_link` | — | 0 |

`nhat_ky_nhac_ten_lech` khác 0 thì chưa dừng ngay: Claude xem các dòng đó và báo user trước khi đi tiếp.

### 2.3 Phép thử qua SSH (kịch bản trong scratchpad, không đưa vào repo)

Mỗi phép thử ghi dữ liệu nằm trong một giao dịch ROLLBACK. Chia thành các nhóm độc lập, chạy song song, cả bộ trong khoảng một phút.

| # | Kiểm | Mong đợi |
|---|---|---|
| T1 | Link phải nhận: `maps.app.goo.gl/…`, `goo.gl/maps/…`, `www.google.com/maps/place/…` (có dấu tiếng Việt, có `...` trong tên), `maps.google.com?q=…`, `maps.google.com/?daddr=…`, `www.google.com.vn/maps/…`, `google.com/maps`, chữ hoa ở host | Đúng hết |
| T2 | Link phải từ chối: `google.abc.xyz`, `www.google.abc.xyz`, `google.co.nl`, `google.de/maps`, `google.com.evil.com/maps`, `google.com@evil.com`, `www.google.com/url?q=…`, `/maps/../url?q=…`, `/maps/%2e%2e/url?q=…`, `/maps\..\url`, `/maps/.` + xuống dòng + `./url`, `/mapsfoo`, `goo.gl/mapsfoo`, `goo.gl/abc`, `goo.gl/maps/../abc`, `http://…`, `javascript:…`, chuỗi rỗng | Sai hết |
| T3 | Tên: xuống dòng, U+00A0, U+200B, U+2800, U+3164, U+FEFF, hỗn hợp các ký tự này → từ chối. "Phở", "A", chỉ emoji, tên có xuống dòng ở giữa → nhận | Như cột bên |
| T4 | Giá `20.0`, `-1`, `2147483648`, `1.5` → từ chối; `0`, `20000`, `2147483647`, trống → nhận. Toạ độ `1e-400`, `91` → từ chối; `10.776912345678902`, `1e-7`, `-0.5` → nhận | Như cột bên |
| T5 | `assert_valid_place_payload(place_snapshot(id))` cho **mọi quán hiện có**, kể cả đã xoá | Không quán nào lỗi |
| T6 | Vai C: tạo quán và gửi đề xuất sửa với dữ liệu đúng → được; A duyệt được cả hai. Vai C gửi đề xuất với giá `20.0`, link `google.abc.xyz` → 22023 | Như cột bên |
| T7 | Vai C tạo quán; A duyệt; đổi tên Google của C; A duyệt một đề xuất của C; xoá tài khoản C. Tìm cả tên cũ và tên mới trong `summary`, `actor_name`, `target_name` của các dòng liên quan C | Không còn tên nào; trigger chống sửa nhật ký vẫn bật |
| T8 | Như T7 nhưng một dòng có `target_name` trống (giả dòng cũ) | Tên hiện tại vẫn được thay |
| T9 | Vai C đọc `audit_log`, gọi thẳng 4 hàm nội bộ | 0 dòng; 42501 |
| T10 | So nội dung 4 hàm trên database với file migration (bỏ ký tự CR), và chạy lại PHẦN SAU | Giống hệt; không đổi |

---

## 3. Web

| File | Sửa gì |
|---|---|
| `web/src/features/maps-link/parseGoogleMapsUrl.ts` | Thay `GOOGLE_MAPS_HOST_PATTERN` bằng danh sách host cố định (P1). `isSupportedMapsUrl`: từ chối link có khoảng trắng hoặc `\`; host `google.*` cần `/maps` đứng trọn một đoạn, hoặc trang gốc kèm một khoá trong `MAPS_QUERY_KEYS` (P2). Phép xét "`/maps` đứng trọn một đoạn" tách thành một hàm nhỏ, dùng chung cho cả `isShortMapsLink` (host `goo.gl`). Cập nhật JSDoc, nhắc rằng luật này phải khớp `is_google_maps_url` ở database |
| `web/src/features/maps-link/parseGoogleMapsUrl.test.ts` | Thêm nhóm test `isSupportedMapsUrl`: bảng link nhận và bảng link từ chối, cùng danh sách với T1, T2. 12 test cũ giữ nguyên và phải đạt |
| `web/src/features/places/placeSchema.ts` | `googleMapsUrl`: cắt khoảng trắng hai đầu trước khi kiểm; chỉ bỏ qua phép kiểm khi giá trị là `null` (chuỗi rỗng là không hợp lệ, vì database cũng từ chối) |
| `web/src/features/places/placeSchema.test.ts` | Thêm: link dư khoảng trắng hai đầu được cắt và nhận; link `google.abc.xyz` bị từ chối với câu "Link Google Maps không hợp lệ"; `null` hợp lệ |
| `web/package.json`, `web/package-lock.json` (dòng 3 và 9) | `0.7.1` |

**Không đổi:** `server/`, `jobs/`, `selfhost/`, `.github/`, `PlaceFormPage.tsx`, `mapsLinkService.ts`, `auditRepository.ts`, `web/public/privacy.html` (nội dung vẫn đúng), hai file trong `supabase/ops/erase_account/`, `docs/DESIGN-IDEAS-2026-12.md`.

---

## 4. Tài liệu

- `docs/SETUP.md` bước 5: thêm mục 16 cho migration và file kiểm mới, theo cách ghi của mục 15.
- `docs/SELFHOST.md` mục 13: thêm dòng nhật ký sau khi xong. Mục 12.4 giữ nguyên: PHẦN SAU của file kiểm 2d vẫn đúng vì số hàm và quyền không đổi.

---

## 5. Thứ tự triển khai và GATE

1. **Laptop phải bật và có mạng.** Đã đọc dữ liệu thật ngày 2026-12-24: cả 7 link đang có đều đạt P1–P3, cả 10 tên quán đạt P5, giá và toạ độ đều đạt P6, 14 dòng nhật ký nhắc tên đều khớp tên hiện tại (P8 điền được hết), không có đề xuất nào đang chờ.
2. **Code** (checklist 2–8), kiểm cục bộ.
3. **Kiểm lại ngay trước GATE A, chỉ đọc** (có thể đã có dữ liệu mới): Claude chạy PHẦN TRƯỚC qua SSH, đếm quán và đề xuất đang chờ có link nằm ngoài P1, P2. Khác 0 thì dừng, báo user.
4. **GATE A — database.** `[USER]` sao lưu, rồi chạy lần lượt trong Studio 3 file đánh số: `1_phan_truoc.sql`, `2_migration.sql`, `3_phan_sau.sql`. Studio có thể cảnh báo vì có lệnh `alter table`: chọn chạy tiếp. Claude đối chiếu và chạy T1–T10.
5. **Commit, push.** Claude `git add` đúng các file của 2e; `[USER]` commit và push. Claude kiểm ci, deploy-web, Pages phục vụ 0.7.1.
6. **GATE B — iPhone.** `[USER]`:
   1. Mở app tới khi Cài đặt ghi 0.7.1.
   2. Google Maps → một quán → Chia sẻ → Sao chép. Trong app: Thêm quán → dán link: tên và toạ độ tự điền. Bấm huỷ, không lưu.
   3. Mở một quán có sẵn, bấm "Chỉ đường": Google Maps mở đúng quán.
7. **Ghi kết quả.** Claude ghi mục "Kết quả", dòng nhật ký `SELFHOST.md`, memory; `[USER]` commit, push.

---

## 6. Rủi ro và cách xử lý

| Rủi ro | Cách xử lý |
|---|---|
| Migration lỗi giữa chừng | Một giao dịch: lỗi thì không đổi gì. Quay về PLAN |
| Luật mới chặn nhầm link thật | T1, T5 và GATE B. Thiếu tên miền nào thì thêm vào hai danh sách ở P1 bằng migration và bản web mới |
| Danh sách ở database và ở web lệch nhau về sau | Test web và T1, T2 dùng cùng danh sách; JSDoc và chú thích SQL trỏ sang nhau |
| `write_audit_log` lỗi thì mọi lần ghi quán đều lỗi | T6, T7 chạy đủ luồng tạo, duyệt, đề xuất trước khi báo GATE A đạt |
| Có người ghi dữ liệu trong lúc chạy migration | `alter table` khoá bảng nhật ký trong thời gian rất ngắn; thao tác của họ chờ rồi chạy tiếp |
| Cần lùi lại | Chạy lại định nghĩa 4 hàm trong `20261215000100` và `20261223000100`. Cột mới để nguyên, không ảnh hưởng gì |

---

## 7. Checklist

```
IMPLEMENTATION CHECKLIST:
1. Claude kiểm laptop trả lời qua SSH và địa chỉ công khai, các container đều healthy.
2. Tạo supabase/migrations/20261223000200_tighten_place_checks.sql đúng mục 2.1 (A–D).
3. Tạo supabase/checks/20261223000200_verify.sql đúng mục 2.2.
4. Viết kịch bản T1–T10 (mục 2.3) trong scratchpad, không đưa vào repo.
5. Sửa features/maps-link/parseGoogleMapsUrl.ts và parseGoogleMapsUrl.test.ts (mục 3).
6. Sửa features/places/placeSchema.ts và placeSchema.test.ts (mục 3).
7. Đổi phiên bản web 0.7.1 (package.json, package-lock.json dòng 3 và 9); sửa docs/SETUP.md bước 5.
8. Chạy lint, typecheck, test, build, check:size, prettier --check trên file code đã đổi; kiểm file mới dùng LF; sửa tới khi đạt.
9. Claude chạy PHẦN TRƯỚC và đếm link cũ ngoài P1, P2 qua SSH (chỉ đọc). Khác mong đợi thì dừng, báo user.
10. [USER] Chạy sao lưu thủ công; Claude kiểm có bản sao lưu mới.
11. [GATE A] [USER] Studio: 1_phan_truoc.sql → 2_migration.sql → 3_phan_sau.sql, gửi kết quả. Claude đối chiếu, chạy T1–T10 (ROLLBACK). Sai thì dừng, quay về PLAN.
12. Claude git add các file của 2e (không add docs/DESIGN-IDEAS-2026-12.md); [USER] commit (không git add .) và push.
13. Claude kiểm ci, deploy-web và phiên bản 0.7.1 trên Pages; đỏ thì dừng.
14. [GATE B] [USER] Kiểm trên iPhone (mục 5, bước 6).
15. Claude ghi mục Kết quả của file này, dòng Nhật ký SELFHOST.md mục 13, cập nhật memory, git add 2 file; [USER] commit, push.
```

---

## Kết quả

**Kết quả kiểm (2026-12-24).**

- Bước 8: prettier, typecheck, lint (0 lỗi, 1 cảnh báo có sẵn ở `PlaceFormPage.tsx`), vitest (38 file, 292 test, thêm 30 test), build, check:size đều đạt.
- Bước 9: PHẦN TRƯỚC qua SSH đúng cả 8 mục; không có quán hay đề xuất đang chờ nào có link ngoài P1, P2.
- Bước 10: bản sao lưu `2026-12-24_082551`.
- GATE A đạt:
  - PHẦN TRƯỚC 8/8 mục, PHẦN SAU 10/10 mục đúng số mong đợi (user chạy trong Studio).
  - T1–T10 đạt, mỗi phép thử ghi dữ liệu kết thúc bằng ROLLBACK. 4 hàm trên database khớp nội dung với file migration. Chạy lại PHẦN SAU không đổi.
  - Cả 14 dòng nhật ký cũ có nhắc tên người đều đã có `target_name`.
- Bước 12–13: commit `ae6bb1c` (10 file); ci và deploy-web xanh; GitHub Pages phục vụ 0.7.1.
- GATE B đạt trên iPhone (user báo).
- Số dòng cuối: 11 quán (8 hiện, 3 đã xoá mềm), 17 phiên bản, 5 đề xuất (0 đang chờ), 42 dòng nhật ký, 4 dòng `photos`, 5 tài khoản.

**Lệch so với kế hoạch (để REVIEW).**

- Phép thử:
  - T6, T7, T8 chạy lần lượt thay vì song song, vì T7 và T8 khoá bảng `audit_log`. Các nhóm còn lại vẫn chạy song song.
  - Kiểm thêm ngoài kế hoạch: T6 có đề xuất với tên vô hình; T7 và T8 thử sửa một dòng nhật ký sau khi xoá tài khoản (bị chặn, đúng như mong đợi).
- GATE B: kế hoạch ghi dán link rồi huỷ, không lưu. Tài khoản chủ đã thêm một quán lúc 08:38, có link Google Maps thật; quán lưu được với luật mới.

**Ghi chú (không phải lệch).**

- Phép kiểm khoảng trắng trong link hơi khác nhau giữa hai bên: web từ chối mọi loại khoảng trắng, database chỉ từ chối dấu cách và ký tự điều khiển. Không ảnh hưởng an toàn: trình duyệt mã hoá các khoảng trắng khác, không bỏ chúng đi.
- Số `id` trong `audit_log` nhảy cóc vì các phép thử ROLLBACK vẫn dùng số của sequence.
