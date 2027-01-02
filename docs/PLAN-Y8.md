# KẾ HOẠCH Y8 + Y6: BỘ LỌC 6 TẦNG VÀ FORM TỰ CUỘN TỚI LỖI

Ngày: 2026-12-26. Chế độ: **PLAN**. Chưa thực hiện cho tới khi user gõ `ENTER EXECUTE MODE`.

**Nguồn:** ý Y6 và Y8 trong danh sách ý tưởng thiết kế, bảng lựa chọn theo nhóm user đã duyệt. User đã chốt:
- Y6: tự cuộn cho mọi mục bị lỗi; nhiều lỗi thì tới mục trên cùng.
- Y8: 6 tầng; khớp mọi tầng đã chọn, trong một tầng khớp một lựa chọn là đủ, riêng Tiện ích phải có đủ. Quán mới bắt buộc có Mục đích. Quán chưa điền để riêng ở phần "Chưa rõ"; ở trang Vuốt và bản đồ vẫn hiện, có đánh dấu.
- Mỗi tầng một nút, trên một hàng cuộn ngang. Lựa chọn dùng chung mọi trang, giữ tới khi tắt hẳn app. Giá và "Đang mở" nằm chung trong bộ lọc này.

**Quy ước:**
- `[USER]` = bước chỉ user làm được. `[GATE]` = dừng, chờ kết quả. `P#` = mặc định, user duyệt cùng kế hoạch.
- User tự commit và push. Claude chỉ `git add` đúng file.
- Code theo skill `code-design-principles`: hàm thuần có test, dùng lại thứ đã có, không thêm thư viện.
- "Tầng" = một trong 6 loại (Mục đích, Số người…). "Lựa chọn" = một mục trong tầng (Ăn no, Một mình…). Trong database, lựa chọn vẫn nằm ở bảng `tags` (nhãn cũ).

---

## 0. Phạm vi

### 0.1 Hai chặng

| Chặng | Web | Có gì |
|---|---|---|
| **A: điền** | 0.13.0 | Database, form thêm/sửa quán có 6 tầng, form tự cuộn tới lỗi (Y6), trang chi tiết và thẻ quán, trang quản lý lựa chọn |
| **B: lọc** | 0.14.0 | Hàng nút lọc mới ở mọi trang có danh sách quán, trang Vuốt và bản đồ; phần "Chưa rõ" |

Tách như vậy để giữa hai chặng user điền Mục đích cho các quán cũ, nên lúc có bộ lọc là có dữ liệu để lọc. Chặng B chỉ bắt đầu khi GATE A đạt.

### 0.2 Người dùng thấy gì khác

| Chỗ | Trước | Sau |
|---|---|---|
| Form quán | Mục "Nhãn" có đúng "Hẹn hò" | Mục "Mục đích \*" luôn mở, và "Đặc điểm" gồm 5 tầng gập lại. Chỉ hiện lựa chọn hợp với nhóm đã chọn |
| Bấm Lưu khi còn lỗi | Chỉ cuộn khi thiếu Vị trí | Cuộn tới mục lỗi nằm trên cùng, cất bàn phím |
| Trang chi tiết | Hàng nhãn | Mỗi tầng một dòng, tầng trống thì không hiện |
| Thẻ quán, bảng thông tin nhanh | Nhãn | Mục đích |
| Cài đặt (admin) | "Quản lý nhãn" | "Quản lý bộ lọc": xếp theo tầng; thêm, sửa tên, đổi tầng, chọn nhóm được hiện, xoá |
| Lọc ở danh sách, Vuốt, Gần tôi | (B) Hàng nhãn, chọn nhiều là lấy hết; giá chỉ có ở Gần tôi | (B) Một hàng nút: 6 tầng, Giá, Đang mở, "Bỏ lọc" |
| Quán thiếu thông tin đang lọc | (B) Biến mất | (B) Danh sách: phần "Chưa rõ" ở cuối. Vuốt: xếp sau, có chữ "Chưa rõ". Bản đồ: ghim mờ |

### 0.3 Không có trong đợt này

| Việc | Lý do |
|---|---|
| Tự điền lựa chọn cho quán cũ | Chỉ "Hẹn hò" được chuyển tự động. Các quán khác user điền tay ở GATE A |
| Lọc ở trang chủ | Trang chủ không có hàng lọc; lọc ngầm sẽ khó hiểu. Thẻ nhóm và "Hôm nay thử quán này" như cũ |
| Bắt buộc Mục đích ở database | Máy còn bản web cũ trong bộ nhớ sẽ không thêm được quán. Form bắt là đủ, giống Vị trí |
| Kéo để đổi thứ tự lựa chọn; chọn lựa chọn từ trang sửa nhóm | Chưa cần: sửa từ phía lựa chọn là đủ |
| Đổi chữ "nhãn" trong nhật ký hoạt động | Dòng cũ đã ghi "nhãn"; giữ một cách gọi |
| Y7 (Cá nhân / Toàn bộ), Y5 | Có kế hoạch riêng |

---

## 1. Bảng mặc định

### 1.1 Dữ liệu (chặng A)

| # | Hạng mục | Mặc định |
|---|---|---|
| P1 | Chỗ lưu | Dùng lại bảng `tags`, thêm cột tầng (`facet`) và thứ tự (`position`); bảng mới `tag_categories` ghi lựa chọn hiện ở nhóm nào. Vì vậy phiên bản, đề xuất, nhật ký và bản web cũ chạy tiếp không phải sửa |
| P2 | Danh sách ban đầu | 32 lựa chọn, 74 cặp lựa chọn–nhóm, theo bảng ở mục 2.2. "Hẹn hò" đang có thành một Mục đích, quán đã gắn giữ nguyên |
| P3 | Tên tầng | Cố định trong app, không sửa được: Mục đích, Số người, Không khí, Chỗ ngồi, Tiện ích, Món chính |
| P4 | Nhóm mới do admin tạo | Tự gắn mọi Mục đích, Số người, Không khí đang có. Admin bỏ bớt ở "Quản lý bộ lọc" |
| P5 | Ai thêm, sửa, xoá | Chỉ admin, ở Cài đặt. Bỏ nút "＋ Nhãn mới" trong form vì lựa chọn mới cần cả tầng và nhóm |
| P6 | Xoá, hoặc chuyển khỏi tầng Mục đích | Chặn khi còn quán chỉ có đúng Mục đích đó, báo số quán. Giống luật xoá nhóm. Bỏ bớt nhóm của một lựa chọn thì không chặn: quán đang gắn vẫn giữ, theo P11 |
| P7 | Khôi phục bản cũ, duyệt đề xuất cũ | Lựa chọn về đúng như bản đó, nên có thể mất phần điền sau này. Trang so sánh hiện rõ từng tầng sẽ đổi gì trước khi bấm |

### 1.2 Form và hiển thị (chặng A)

| # | Hạng mục | Mặc định |
|---|---|---|
| P8 | Bắt buộc Mục đích | Quán mới, và quán đang có Mục đích. Quán cũ chưa có thì sửa bình thường. Nhóm không có Mục đích nào để chọn thì không bắt. Danh sách lựa chọn chưa tải xong hoặc tải lỗi: mục này ghi "Đang tải…" hoặc "Không tải được danh sách lựa chọn." kèm "Thử lại"; quán mới thì chưa lưu được, quán cũ vẫn lưu được và giữ nguyên lựa chọn đang có |
| P9 | Chưa chọn nhóm | Mục "Mục đích" ghi "Chọn nhóm trước."; "Đặc điểm" chưa hiện |
| P10 | Quán nhiều nhóm | Gộp lựa chọn của các nhóm, không lặp; một Mục đích là đủ |
| P11 | Lựa chọn không hợp nhóm | Đổi nhóm trong form: lựa chọn không còn hợp thì ẩn, bấm lại nhóm cũ thì hiện lại, lúc lưu mới bỏ hẳn; không còn Mục đích hợp thì báo lỗi như thiếu. Riêng lựa chọn quán đã có sẵn mà nhóm của quán không cho hiện (admin vừa bỏ nhóm đó, hoặc tạo từ bản web cũ) thì vẫn hiện trong form và được giữ khi lưu, để không mất dữ liệu mà người sửa không thấy |
| P12 | 5 tầng còn lại | Gập, bấm để mở; mở được nhiều tầng. Đầu mỗi tầng ghi các lựa chọn đang có. Tầng không có lựa chọn cho nhóm thì không hiện |
| P13 | Chú thích | Số người: "Đông đúc: nhóm từ 7 người." Tiện ích ở bộ lọc: "Quán phải có đủ các tiện ích đã chọn." |
| P14 | Tự cuộn (Y6) | Bấm Lưu hoặc Gửi mà có lỗi: cất bàn phím, đưa dòng lỗi trên cùng vào giữa màn hình. Không tự mở bàn phím. Sửa ô khác sau đó không làm trang tự cuộn |
| P15 | Thẻ quán, bảng thông tin nhanh | Chỉ lấy Mục đích thay cho nhãn, số lượng tối đa như cũ (3, dư thì "+N") |
| P16 | Ô tìm | Vẫn tìm được theo tên mọi lựa chọn, ví dụ gõ "com" ra quán có Món chính Cơm |
| P17 | Trang so sánh (đề xuất, phiên bản) | Mỗi tầng một dòng thay cho dòng "Nhãn". Lựa chọn đã bị xoá thì không tính là khác biệt, vì duyệt hay khôi phục đều bỏ qua nó (trước đây hiện "(nhãn đã xoá)") |
| P18 | Hàng lọc trong lúc chờ chặng B | Giữ hàng nhãn cũ nhưng chỉ hiện Mục đích, để không thành một hàng 32 nút |

### 1.3 Bộ lọc (chặng B)

| # | Hạng mục | Mặc định |
|---|---|---|
| P19 | Thứ tự nút | Mục đích, Số người, Không khí, Chỗ ngồi, Tiện ích, Món chính, Giá, Đang mở, rồi "Bỏ lọc" (chỉ hiện khi đang lọc) |
| P20 | Chữ trên nút | Chưa chọn: tên tầng. Chọn một: tên lựa chọn. Chọn nhiều: "Mục đích · 2". Đang lọc thì nút có màu |
| P21 | Bấm nút | Mở bảng trượt lên có các lựa chọn, bấm là áp dụng ngay; có "Bỏ chọn" và "Xong". "Đang mở" bật/tắt ngay, không mở bảng. Giá chọn một mức |
| P22 | Trang có nhóm (trang nhóm; Vuốt, Gần tôi khi đã chọn nhóm) | Chỉ hiện tầng và lựa chọn của nhóm đó. Lựa chọn không thuộc nhóm tạm không áp dụng, vẫn được nhớ cho trang khác |
| P23 | Trang không có nhóm (Tìm kiếm, Yêu thích, "Tất cả") | Hiện lựa chọn của mọi nhóm |
| P24 | Quán khớp, chưa rõ, bị ẩn | Theo bảng ở mục 3.4. Điểm chính: quán thuộc nhóm không có lựa chọn đang lọc thì ẩn (lọc "Cơm" thì quán nước không vào "Chưa rõ"); quán chưa có nhóm thì "Chưa rõ" |
| P25 | Giá, Đang mở | Chưa có giá, chưa có giờ → "Chưa rõ" (trước đây lọc giá thì ẩn). "Đang mở" tính lại mỗi phút và khi mở lại app; bộ thẻ Vuốt đang xem thì giữ nguyên tới khi mở bộ mới |
| P26 | Danh sách | Quán khớp trước, rồi tiêu đề "Chưa rõ" kèm câu "Các quán này chưa ghi đủ thông tin bạn đang lọc." Gợi ý lúc gõ có cả quán chưa rõ, không đánh dấu; cùng mức khớp tên thì quán khớp đứng trước |
| P27 | "Tìm xa thêm" | Tính theo quán khớp trước, câu ghi "Quán khớp gần nhất ngoài vùng này cách…"; hết quán khớp ở xa mới tính tới quán chưa rõ, với câu như cũ |
| P28 | Vuốt | Quán khớp xáo trước, quán chưa rõ xáo riêng và xếp sau, thẻ có chữ "Chưa rõ" |
| P29 | Bản đồ | Ghim mờ, nằm dưới ghim thường; đang chọn thì hiện rõ; phần dưới bản đồ ghi "Ghim mờ: quán chưa rõ thông tin đang lọc." |
| P30 | Không có quán nào | Danh sách và Vuốt có nút "Bỏ lọc" ngay trong câu báo |
| P31 | Nhớ lựa chọn | Chỉ trong bộ nhớ, không lưu xuống máy. Đổi tài khoản hoặc đăng xuất thì về trống |
| P32 | Gần tôi | Hàng nhóm và hàng lọc là hai hàng, nên bản đồ thấp đi khoảng 52 pt |

### 1.4 Chung

| # | Hạng mục | Mặc định |
|---|---|---|
| P33 | Sao lưu | `[USER]` chạy sao lưu ngay trước migration |
| P34 | Thứ tự | Database trước, web sau. Web 0.12.1 vẫn chạy sau migration, chỉ là tạm hiện 32 nhãn trong một hàng |
| P35 | Đường dẫn | Trang quản lý giữ `#/settings/tags` |

### 1.5 Sửa sau GATE A (web 0.13.1)

GATE A đạt 2026-12-26. User báo: sửa quán, bấm Lưu, rồi phải quay về hai lần mới ra khỏi trang quán. Lỗi có từ trước đợt này, không do chặng A. Đã dựng lại trong trình duyệt và trong test: Lưu xong, app đặt thêm một trang quán thứ hai lên trên trang quán đang có sẵn.

| # | Việc | Mặc định |
|---|---|---|
| P36 | Lưu form quán (thêm, sửa, đề xuất sửa) | Nếu trang ngay trước form chính là trang quán đó thì **lùi về trang đó**, giữ chỗ đang cuộn, nội dung mới. Nếu không phải (thêm quán mới, vào form từ chỗ khác) thì trang quán thay chỗ form, như hiện nay. Cả hai trường hợp, quay về một lần là tới trang trước |
| P37 | Khôi phục bản cũ | Cùng loại lỗi: xong rồi phải quay về ba lần (Lịch sử → trang quán cũ → danh sách). Sửa: xong thì lùi về **Lịch sử phiên bản**, nơi thấy bản vừa khôi phục nằm trên cùng với nhãn "Hiện tại"; quay về một lần là trang quán, lần nữa là danh sách. **Đổi so với P9 của `PLAN-SELFHOST-2C.md`** (khi đó ghi về trang quán) |
| P38 | Rời form khi app còn đang lưu | **Tìm ra khi soát P36, đã dựng lại:** Lưu quán một lần, sửa tiếp, Lưu, rồi vuốt khỏi form lúc đang lưu. Lưu xong, P36 lùi thêm một trang mà người dùng không bấm; lần vuốt sau bỏ qua danh sách, về thẳng trang chủ. 0.13.0 không bị vậy. **Sửa:** đã rời form thì lưu xong **không tự chuyển trang nữa**, ở nguyên chỗ đang xem; dữ liệu vẫn được lưu và tự hiện nội dung mới. Áp dụng cho cả form thêm quán: hiện nay về danh sách rồi mà lưu xong thì bị kéo sang trang quán mới |

Không đổi:
- Xoá quán vẫn về trang chủ. Quay về từ đó vẫn đi ngược qua trang quán vừa xoá.
- App bị tải lại đúng lúc đang mở form sửa: Ionic không còn nhớ trang trước, nên Lưu xong vẫn dư một lần quay về. Hiếm gặp.

### 1.6 Sửa sau REVIEW (web 0.14.1)

REVIEW thấy 9 chỗ lệch chưa ghi (danh sách ở mục Kết quả). User chọn sửa chỗ 1, các chỗ còn lại để nguyên.

| # | Việc | Mặc định |
|---|---|---|
| P39 | Vuốt đang lọc, cả vùng không có quán nào thì câu báo có nút "Bỏ lọc" | **Lệch:** P30 ghi cả danh sách và Vuốt có nút này trong câu báo. Danh sách có ở cả hai trường hợp: không quán nào khớp, và quán khớp hoặc chưa rõ chỉ có ở ngoài vùng. Vuốt chỉ có ở trường hợp đầu. **Nguyên nhân:** dòng `SwipeEmptyState.tsx` ở mục 3.5 chỉ ghi trường hợp đầu; hai trang lại viết riêng cùng một câu báo, nên lúc làm chặng B chỉ danh sách được sửa. **Sửa:** gom câu báo này vào một component dùng chung, Vuốt có đúng câu và nút như danh sách |

Không đổi:
- Danh sách: câu, nút và thứ tự các phần như 0.14.0.
- Vuốt khi không lọc: như 0.14.0. Chỉ chọn nhóm thì không tính là đang lọc.
- "Tìm xa thêm" vẫn ở ngay dưới câu báo. Đang lọc mà không còn quán ở xa thì nút là "Bỏ lọc" thay cho "Đổi nơi xem", giống danh sách; đổi nơi xem bằng thanh khu vực ở đầu trang.
- Vuốt đã xem hết thẻ ("Đã xem hết") và danh sách chỉ có quán chưa rõ: vẫn còn quán, nên không thêm nút.
- Trang chủ (không có bộ lọc) và phần dưới bản đồ (P30 không nêu; hàng nút lọc nằm ngay trên bản đồ).

---

## 2. Database (chặng A)

### 2.1 Migration: `supabase/migrations/20261226000100_place_facets.sql`

Một giao dịch, chú thích tiếng Việt đầu file trỏ tới kế hoạch này. Chỉ thêm, không sửa hàm hay policy đang có.

**A. Bảng `tags`:** thêm hai cột.
- `facet text not null default 'purpose'`, chỉ nhận `purpose`, `people`, `vibe`, `seating`, `amenity`, `dish`. Có giá trị mặc định để bản web cũ còn tạo nhãn được.
- `position smallint not null default 0`, thứ tự trong tầng.

**B. Bảng `tag_categories`** (`tag_id`, `category_id`; khoá chính là cặp này; hai khoá ngoại `on delete cascade`; thêm chỉ mục theo `category_id`). Bật RLS. Ai đăng nhập cũng đọc được; `authenticated` chỉ có quyền `SELECT`, mọi lần ghi đi qua hàm. `anon` không có quyền gì.

**C. Dữ liệu ban đầu (mục 2.2):**
1. Dừng và báo lỗi nếu không tìm thấy đủ 4 nhóm Quán ăn, Quán uống, Chỗ chơi, Du lịch theo tên.
2. Tắt trigger `tags_audit` trong lúc chèn, để nhật ký không có 31 dòng "Hệ thống thêm nhãn"; bật lại ngay sau đó.
3. Chèn 32 lựa chọn; tên đã có (so theo `lower(name)`) thì chỉ cập nhật tầng và thứ tự.
4. Chèn 74 cặp lựa chọn–nhóm.

**D. Hàm trigger `link_default_tags()`** và trigger `categories_link_default_tags` (sau khi thêm một nhóm): gắn mọi lựa chọn thuộc `purpose`, `people`, `vibe` vào nhóm mới (P4). `security definer`, `set search_path = public`, không ai gọi trực tiếp được.

**E. Hàm `save_tag(p_tag_id uuid, p_name text, p_facet text, p_category_ids uuid[]) returns uuid`:** thêm (`p_tag_id` trống) hoặc sửa một lựa chọn cùng danh sách nhóm trong một giao dịch. `security definer`, `set search_path = public`. Chỉ `authenticated` được gọi. Thứ tự kiểm:

| Trường hợp | Mã lỗi |
|---|---|
| Chưa đăng nhập, hoặc không phải admin | 42501 |
| Tên trống hoặc quá 50 ký tự sau khi cắt khoảng trắng; tầng sai; danh sách nhóm trống, quá 50, hoặc có nhóm không tồn tại | 22023 |
| Sửa một lựa chọn không còn | P0002 |
| Trùng tên | 23505 (chỉ mục đang có tự báo) |

Id nhóm bị lặp trong danh sách thì gộp lại trước khi kiểm và ghi.

Lựa chọn mới, hoặc vừa đổi tầng, đứng cuối tầng của nó. Nhật ký do trigger `tags_audit` đang có tự ghi, kể cả khi chỉ đổi nhóm.

Tổng số hàm: 43 → 45.

### 2.2 Danh sách ban đầu

Ă = Quán ăn, U = Quán uống, C = Chỗ chơi, D = Du lịch. Thứ tự trong ô là `position`, từ 1.

| Tầng | Lựa chọn (nhóm được hiện) | Số lựa chọn | Số cặp |
|---|---|---|---|
| `purpose` | Ăn no (Ă), Ăn vặt (Ă), Giải khát (U), Nhậu (ĂU), Tám chuyện (ĂU), Hẹn hò (ĂUCD), Sinh nhật (ĂUC), Học tập (U), Sống ảo (UCD), Vui chơi (CD), Vận động (CD), Tham quan (D), Nghỉ dưỡng (D) | 13 | 24 |
| `people` | Một mình, Hai người, Nhóm bạn, Đông đúc (đều ĂUCD) | 4 | 16 |
| `vibe` | Yên tĩnh, Chill, Náo nhiệt (đều ĂUCD) | 3 | 12 |
| `seating` | Máy lạnh (ĂUC), Ngoài trời (ĂUC), Vỉa hè (ĂU), Phòng riêng (ĂUC) | 4 | 11 |
| `amenity` | Có ổ cắm (U), Đậu ô tô (ĂUCD) | 2 | 5 |
| `dish` | Cơm, Món nước, Lẩu nướng, Ốc hải sản, Đồ ngọt, Món chay (đều Ă) | 6 | 6 |
| **Tổng** | | **32** | **74** |

Theo nhóm: Quán ăn 24, Quán uống 20, Chỗ chơi 16, Du lịch 14.

### 2.3 File kiểm: `supabase/checks/20261226000100_verify.sql`

Chỉ đọc, 2 phần, mỗi phần là một câu `select`, cột `muc | so_luong`, trình bày như file kiểm 2e. Số đọc ngày 2026-12-26.

| Mục | TRƯỚC | SAU |
|---|---|---|
| `cot_moi_cua_tags` | 0 | 2 |
| `bang_tag_categories` | 0 | 1 |
| `tong_ham` | 43 | 45 |
| `trigger_tags_audit_dang_bat` | 1 | 1 |
| `trigger_nhom_moi` | 0 | 1 |
| `nhom` (4 nhóm theo tên) | 4 | 4 |
| `tong_nhom` (khác 4 thì dừng: có nhóm chưa được gắn lựa chọn) | 4 | 4 |
| `lua_chon` | 1 | 32 |
| `cap_lua_chon_nhom` | — | 74 |
| `cap_moi_nhom_sai` (số nhóm có số cặp khác 24, 20, 16, 14) | — | 0 |
| `quan_gan_hen_ho` | 1 | bằng TRƯỚC |
| `dong_nhat_ky_nhan` (chỉ các dòng `tag_…`, vì đăng ký đang mở nên các dòng khác có thể tăng) | ghi lại | bằng TRƯỚC |
| `anon_quyen_tag_categories` | — | 0 |
| `authenticated_ghi_tag_categories` (INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER) | — | 0 |
| `anon_goi_ham_moi` | — | 0 |
| `authenticated_goi_ham_moi` (chỉ `save_tag`) | — | 1 |

### 2.4 Phép thử qua SSH

Kịch bản nằm trong scratchpad. Mỗi phép thử nằm trong một giao dịch kết thúc bằng ROLLBACK.

| # | Kiểm | Mong đợi |
|---|---|---|
| T1 | Vai C gọi `save_tag`; vai C chèn thẳng `tag_categories`; `anon` đọc `tag_categories` | 42501 cả ba |
| T2 | Vai A thêm lựa chọn mới ở `dish` với 1 nhóm | Đứng cuối tầng, đúng 1 cặp, có 1 dòng nhật ký |
| T3 | Vai A sửa: chỉ đổi nhóm; đổi tầng; đổi tên | Đúng cặp mới; về cuối tầng mới; nhật ký có cả lần chỉ đổi nhóm |
| T4 | Vai A: tên trống, 51 ký tự, trùng tên khác hoa thường, tầng lạ, nhóm trống, nhóm không tồn tại, id không tồn tại | 22023, 22023, 23505, 22023, 22023, 22023, P0002; không đổi gì |
| T5 | Vai A thêm một nhóm | 20 cặp (13 + 4 + 3) |
| T6 | Vai A xoá nhóm vừa thêm; xoá một lựa chọn | Các cặp tương ứng mất theo; quán chỉ mất lựa chọn đó |
| T7 | Như bản web cũ: vai A chèn thẳng `tags` chỉ có tên | Được, tầng `purpose`, không thuộc nhóm nào |
| T8 | Vai C tạo quán; A duyệt quán; C gửi đề xuất sửa với 10 lựa chọn; A duyệt đề xuất; A khôi phục bản 1 | Được; đề xuất và phiên bản có đủ `tag_ids`; khôi phục thì về đúng bản 1 |
| T9 | Vai C đọc `tags` kèm `tag_categories` qua đúng câu web sẽ gọi | 32 dòng, 74 cặp |

---

## 3. Thiết kế code

### 3.1 Chặng A: dữ liệu lựa chọn (`web/src/features/tags/`)

| File | Việc |
|---|---|
| `facets.ts` (mới) | Kiểu `FacetId`, bảng `FACETS` (id, tên tầng, cách khớp `any`/`all`, chú thích P13). Hàm thuần: `groupByFacet`, `offeredTags` (lựa chọn hiện ở các nhóm đã cho), `formTags` (lựa chọn hiện trong form: `offeredTags` của nhóm đang chọn, cộng những cái quán đã có lúc mở form mà nhóm lúc đó không cho hiện — P11), `isMissingPurpose` (trong `formTags` có Mục đích mà chưa chọn cái nào; danh sách chưa tải được thì tính là thiếu), `hasPurpose`, `dropHiddenTagIds` (bỏ lựa chọn không nằm trong `formTags`; id không có trong danh sách tải về thì giữ, để danh sách chưa tải xong không làm mất dữ liệu), `namesByFacet` (tên theo từng tầng, bỏ tầng trống), `purposeNames` (id → tên, chỉ Mục đích), `findPlacesOnlyWithPurpose` |
| `tagRepository.ts` | `Tag` thêm `facet`, `position`, `categoryIds`. `listTags` lấy kèm `tag_categories`, xếp theo thứ tự tầng rồi `position`, rồi tên. `createTag`, `renameTag` thay bằng `saveTag` gọi hàm `save_tag`. `deleteTag` giữ nguyên |
| `tagQueries.ts` | `useCreateTag`, `useRenameTag` thay bằng `useSaveTag`; ba chỗ làm mới giống nhau gom vào một hàm |
| `tagSchema.ts` (mới) | Zod cho form lựa chọn: tên 1–50 ký tự, tầng, ít nhất một nhóm |
| `TagChips.tsx` (mới) | Dãy nút bật/tắt xuống dòng cho một danh sách lựa chọn, dùng `ToggleChip`. Dùng ở form quán (A) và bảng lọc (B) |
| `ManageTagsPage.tsx` | Viết lại theo mẫu `ManageCategoriesPage`: mỗi tầng một phần; mỗi dòng có tên, số quán, các nhóm được hiện ("Chưa hiện ở nhóm nào" khi trống); bấm để sửa, "＋" để thêm, vuốt trái để xoá có hỏi lại; chặn theo P6; mất mạng thì khoá việc ghi |
| `TagEditorSheet.tsx`, `TagEditorForm.tsx` (mới) | Theo mẫu `CategoryEditorSheet`, `CategoryEditorForm`: tên, tầng (chọn một), nhóm được hiện (chọn nhiều); kiểm trùng tên bằng `validateName`; đổi khỏi tầng Mục đích thì kiểm P6 |
| `TagPicker.tsx` | Xoá, thay bằng `PlaceFormFacets` |
| `TagFilterBar.tsx` | Chỉ hiện Mục đích (P18). Chặng B xoá file này |
| `shared/lists/idLists.ts` (mới) | `toggleId`: thêm hoặc bỏ một id trong danh sách, dùng ở form quán, form lựa chọn và bộ lọc. `hasSameIds`: hai danh sách cùng tập id, không kể thứ tự |

`categories/categoryQueries.ts`: thêm, sửa, xoá nhóm thì làm mới cả `['tags']`, vì danh sách nhóm của lựa chọn đổi theo.

### 3.2 Chặng A: form quán và Y6 (`web/src/features/places/`)

| File | Việc |
|---|---|
| `placeSchema.ts` | Thêm hàm `withPurposeRule(schema, isMissing, câu lỗi)`: gắn điều kiện thiếu Mục đích ở cấp cả form (câu "Chọn ít nhất một mục đích", hoặc "Chưa tải được danh sách mục đích" khi danh sách chưa có), lỗi đặt tại `tagIds`. Bình thường zod bỏ qua điều kiện cấp form khi có ô sai, nên dùng tuỳ chọn `when` của zod: xét khi `categoryIds` là mảng không trống. Đã chạy thử trên zod 4.6.5 với `placeFormSchemaWithLocation`: lỗi Mục đích hiện cùng lúc với lỗi tên và vị trí; chưa chọn nhóm thì chỉ báo thiếu nhóm. `placeFormSchema`, `placeFormSchemaWithLocation` giữ nguyên |
| `placeFormDefaults.ts` (mới) | Chuyển `buildCreateDefaults`, `buildEditDefaults` từ trang form sang, không đổi nội dung |
| `PlaceFormFacets.tsx` (mới) | Hai mục "Mục đích" và "Đặc điểm" (P8–P13). 5 tầng gập bằng `IonAccordionGroup` có sẵn của Ionic. Nhận lựa chọn hiện có, nhóm đang chọn, giá trị, có bắt buộc không, câu lỗi |
| `useScrollToFirstError.ts` (mới) | Nhận khung form và số lần bấm Lưu (`submitCount` của react-hook-form). Số lần tăng thì bỏ chọn ô đang gõ, tìm phần tử có dấu lỗi đầu tiên theo thứ tự trên trang, cuộn vào giữa. Không có lỗi thì không làm gì. Chạy sau khi trang đã vẽ dòng lỗi, vì thư viện cập nhật lỗi và số lần trong cùng một lượt |
| `FieldError.tsx` | Gắn dấu lỗi (thuộc tính `data-field-error`) để hook trên tìm được |
| `PlaceFormPage.tsx` | Thay mục "Nhãn" bằng `PlaceFormFacets`; điều kiện bắt buộc P8, gắn bằng `withPurposeRule`; đổi nhóm, hoặc danh sách lựa chọn vừa tải xong, sau lần bấm Lưu đầu thì kiểm lại Mục đích; lúc lưu dùng `dropHiddenTagIds`; ở chế độ đề xuất, nếu chỉ có nhóm hoặc lựa chọn bị tính là đã đổi mà sau khi bỏ phần ẩn vẫn cùng tập id (`hasSameIds`) thì báo "Chưa có thay đổi nào để đề xuất." như hiện nay; bỏ `locationRef`, `handleInvalid`, dùng `useScrollToFirstError`; tắt tự chọn ô lỗi của thư viện (`shouldFocusError`), để không bật bàn phím; lỗi giờ mở cửa dùng `FieldError`, giữ nguyên câu |
| `PlaceFormLocation.tsx` | Bỏ `ref` vì không còn dùng |

### 3.3 Chặng A: hiển thị

| File | Việc |
|---|---|
| `places/PlaceFacetLines.tsx` (mới), `PlaceDetailPage.tsx` | Mục "Đặc điểm": mỗi tầng một dòng "Số người: Một mình, Hai người", đứng sau các nhóm; không có gì thì không hiện mục |
| `places/PlaceCard.tsx`, `PlaceListContent.tsx`, `PlaceListBody.tsx` | Thẻ nhận bảng tên Mục đích thay cho bảng tên mọi nhãn; ô tìm vẫn dùng tên mọi lựa chọn (P16) |
| `places/PlaceInfoSheet.tsx`, `PlaceInfoHeader.tsx` | Chip lấy nhóm rồi Mục đích, tối đa 3 |
| `place-diff/placeDiff.ts` | Mục `tags` tách thành 6 mục theo tầng, bỏ qua id không còn trong danh sách (P17); `buildDiffNames` nhận thêm tầng |
| `proposals/ProposalDetailPage.tsx`, `versions/VersionDetailPage.tsx` | Chờ danh sách lựa chọn tải xong mới so sánh, dùng dòng "Đang tải…" và câu báo lỗi đang có của trang. Nếu không, lúc chưa tải xong trang sẽ báo nhầm là không có gì khác |
| `settings/SettingsPage.tsx` | "Quản lý nhãn" → "Quản lý bộ lọc" |
| `swipe/SwipeEmptyState.tsx` | Câu khi không khớp: "Thử chọn nhóm khác hoặc bớt bộ lọc." |

### 3.4 Chặng B: luật lọc (`web/src/features/facet-filter/`, mới)

**`facetFilter.ts` (hàm thuần).** Lựa chọn của người dùng gồm: các id lựa chọn, mức giá, có lọc "Đang mở" không.
- `resolvePageFilter(selection, tags, categoryId)`: phần áp dụng cho trang (P22, P23); bỏ id không còn trong danh sách.
- `isFilterActive`, `pageFilterKey` (chuỗi đổi khi và chỉ khi phần áp dụng đổi, cho bộ thẻ Vuốt), `filterButtonLabel` (P20).
- `fitOf(place, filter, now)`: `match`, `unclear` hoặc `no`. Với mỗi tầng đang lọc, xét bảng sau từ trên xuống, dừng ở dòng đúng đầu tiên:

| Quán so với một tầng đang lọc | Kết quả |
|---|---|
| Có ít nhất một lựa chọn đang lọc. Riêng Tiện ích: có đủ mọi lựa chọn đang lọc | `match` |
| Có ít nhất một lựa chọn bất kỳ trong tầng này, kể cả cái đang lọc (tức là đã điền mà không khớp) | `no` |
| Chưa điền tầng này, quán không thuộc nhóm nào | `unclear` |
| Chưa điền tầng này, các nhóm của quán có lựa chọn đang lọc (có ít nhất một; Tiện ích thì có đủ) | `unclear` |
| Còn lại: chưa điền, và nhóm của quán không có lựa chọn đang lọc | `no` |

  Giá: chưa có giá → `unclear`; chạm mức giá (`overlapsSegment`) → `match`; còn lại → `no`. Đang mở (`isOpenAt`): chưa có giờ → `unclear`; đang mở → `match`; còn lại → `no`.

  Ghép lại: có một `no` là `no`; không thì có một `unclear` là `unclear`; còn lại `match`. Không lọc gì thì mọi quán `match`.
- `splitByFit(places, filter, now)`: hai danh sách `matching`, `unclear`, giữ thứ tự.

**Trạng thái dùng chung:**

| File | Việc |
|---|---|
| `facetFilterContext.ts`, `FacetFilterProvider.tsx`, `useFacetFilter.ts` | Giữ lựa chọn cho cả app, kèm tài khoản đã chọn như `PlaceScopeProvider` (P31). Có `toggleTag`, `clearTags(các id)`, `choosePrice`, `toggleOpenNow`, `clearAll`, và giờ hiện tại |
| `shared/hooks/useNow.ts` (mới) | Giờ hiện tại, cập nhật mỗi phút và khi mở lại app, chỉ chạy khi đang bật; có hàm lấy lại ngay lúc bấm "Đang mở" |
| `useFitSplit.ts` | Lọc một danh sách theo lựa chọn chung và nhóm của trang; trả hai danh sách và phần áp dụng |
| `useScopedFit.ts` | Chia cả hai danh sách theo khu vực bằng `useScopedPlaces`; tính lớp tiếp theo cho "Tìm xa thêm" theo P27. Nhận khu vực trang đang giữ như `useScopedPlaces`: Vuốt và bản đồ truyền kết quả `useHeldScope`, danh sách không truyền, nên bộ thẻ và ghim không bị dựng lại lúc app tìm lại vị trí. Dùng ở cả ba nơi |
| `place-scope/placeScope.ts`, `FartherPlaces.tsx` | `NextLayer` thêm cờ không bắt buộc `isMatch`, do `useScopedFit` đặt khi đang lọc và lớp này tính từ quán khớp; có cờ thì `FartherPlaces` dùng câu ở P27. Trang chủ không đổi |
| `app/App.tsx` | Bọc `FacetFilterProvider` trong `PlaceScopeProvider` |

**Giao diện:**

| File | Việc |
|---|---|
| `FacetFilterBar.tsx` | Hàng nút (P19–P23), nhận nhóm của trang; dùng `ToggleChip` và lớp `.wtg-chip-row` có sẵn |
| `FacetFilterSheet.tsx` | Bảng trượt lên, theo mẫu `GroupSheet` (nút "Xong"); nội dung là `TagChips` hoặc các mức giá (`segmentOptionLabel`); "Bỏ chọn" khi có lựa chọn; chú thích P13 |

### 3.5 Chặng B: các trang

| File | Việc |
|---|---|
| `places/placeFilters.ts` | Bỏ `tagIds`, `priceSegment` khỏi `filterPlaces`; giữ ô tìm, trạng thái, nhóm, Yêu thích |
| `places/PlaceListContent.tsx` | Thay `TagFilterBar` bằng `FacetFilterBar`, chỉ ở chế độ `explore` vì trang Gần tôi đã có hàng này ở đầu trang. Bỏ `priceSegment`. Gợi ý lúc gõ lấy cả quán khớp và chưa rõ |
| `places/placeSuggestions.ts` | `suggestPlaces` nhận thêm tập id quán chưa rõ (không bắt buộc): xếp theo mức khớp tên, rồi quán khớp trước quán chưa rõ, rồi như cũ (P26) |
| `places/PlaceListBody.tsx` | Nhận hai danh sách; thêm phần "Chưa rõ" (P26). Đang gõ tìm: khớp ở gần, "Ở xa hơn", rồi "Chưa rõ". Trong khu vực chỉ có quán chưa rõ: thay tiêu đề trống bằng câu "Chưa có quán nào khớp hết bộ lọc ở đây.", rồi tới "Chưa rõ" và "Tìm xa thêm". Số quán chưa có vị trí tính cả hai danh sách. Nút "Bỏ lọc" khi trống (P30) |
| `swipe/swipeDeck.ts` | `createDeck` nhận thêm danh sách xếp sau, xáo riêng bằng cùng nguồn ngẫu nhiên; không truyền thì như cũ. Thêm hàm thuần `holdDeck(đang giữ, mới nhất)`: cùng khoá và bộ đang giữ có thẻ thì giữ nguyên; khoá đổi, hoặc bộ đang giữ trống, thì lấy bộ mới nhất |
| `swipe/SwipePage.tsx` | Dùng `FacetFilterBar`, `useFitSplit`, `useScopedFit`. Khoá bộ thẻ gồm seed (như hiện nay, để "Xem lại từ đầu" lấy lại đủ quán), khu vực, nhóm và phần áp dụng. Danh sách thẻ và lý do trống lấy qua `holdDeck` (giữ trong state như `useHeldScope`), nên "Đang mở" tự tính lại thì bộ thẻ đang vuốt không đổi và không bị thay bằng câu báo trống. `key` của `SwipeDeckView` là khoá này cộng với việc bộ đang giữ có thẻ hay trống, vì phần điều khiển chỉ đọc danh sách một lần lúc dựng: bộ đang trống mà có quán vừa mở cửa thì `key` đổi và bộ mới được dựng. "Đã xem ở vùng hẹp hơn" ghi kèm nhóm và phần áp dụng lúc đó, và bị xoá ngay khi nhóm hoặc phần áp dụng đổi, kể cả đổi rồi đổi lại hay đổi ở trang khác. Đây đúng là cách đang chạy, chỉ chuyển từ lúc bấm sang lúc giá trị đổi vì bộ lọc giờ nằm ngoài trang |
| `swipe/SwipeDeckView.tsx`, `useSwipeDeckController.ts`, `SwipeCard.tsx` | Nhận danh sách chưa rõ; thẻ có chip "Chưa rõ" theo dữ liệu mới nhất |
| `swipe/SwipeEmptyState.tsx` | Nút "Bỏ lọc" ở trạng thái không khớp khi đang lọc |
| `nearby/NearbyPage.tsx` | Bỏ mức giá riêng của trang; ghim gồm quán khớp và quán chưa rõ, mỗi ghim có cờ chưa rõ |
| `nearby/NearbyFilters.tsx`, `nearby.css` | Hai hàng: nhóm, bộ lọc. Bỏ ô giá cũ |
| `nearby/mapPanel.ts`, `NearbyMapPanel.tsx` | Tính cả quán chưa rõ khi đếm; thêm câu P29 khi có ghim mờ |
| `map/PlacePin.tsx`, `map.css` | Ghim mờ; tên cho trình đọc màn hình là "Tên quán (chưa rõ)". Xếp lớp bằng `z-index` trong khung bản đồ (đã tách lớp sẵn bằng `isolation`): ghim mờ 0, ghim thường và các dấu khác 1, ghim đang chọn 2. Không dựa vào thứ tự trong danh sách, vì ghim chỉ được gắn vào bản đồ một lần |
| `tags/TagFilterBar.tsx` | Xoá |

### 3.6 Sửa sau GATE A (P36, P37, P38)

| File | Việc |
|---|---|
| `web/src/shared/hooks/useReturnToPage.ts` (mới) | `useReturnToPage(): (path: string) => void`. Lấy `push` của `useIonRouter()`, gọi `push(path, 'none', 'replace')`. Chú thích nêu lý do: Ionic so đường dẫn với trang ngay trước, trùng thì lùi về, không trùng thì thay trang; `navigate(path, { replace: true })` của react-router không so nên để lại hai trang giống nhau. Hướng `'none'` là hướng Ionic đang dùng khi thay trang, nên trường hợp thêm quán mới không đổi hiệu ứng |
| `web/src/features/places/PlaceFormPage.tsx` | Trong `onSubmit`, thay `navigate(..., { replace: true })` bằng hàm trên với `/places/<id>`. Các chỗ `navigate` khác giữ nguyên |
| `web/src/features/versions/VersionDetailPage.tsx` | Khôi phục xong gọi hàm trên với `/places/<id>/history`; bỏ `useNavigate` nếu không còn chỗ dùng |
| `web/src/shared/hooks/useReturnToPage.ts` (P38) | Nhớ đường dẫn của trang lúc trang vừa mở (`useState`), so với đường dẫn hiện tại trong `useEffect`, ghi vào một `useRef`: `true` khi trùng, `false` khi khác hoặc khi trang bị gỡ. Hàm trả về chỉ gọi `push` khi ref là `true`. Dùng `useRef` vì hàm được gọi sau khi lưu xong, lúc đó trang có thể đã bị gỡ và giá trị trong lần vẽ cũ đã cũ. Đường dẫn lấy từ `useLocation()` của react-router, **không** lấy từ `useIonRouter().routeInfo`: lúc trang vừa mở, `routeInfo` có thể còn là của trang trước (đã thử, sai). Cập nhật chú thích |

### 3.7 Sửa sau REVIEW (P39)

| File | Việc |
|---|---|
| `web/src/features/place-scope/EmptyArea.tsx` (mới) | Component `EmptyArea`: câu báo khi khu vực đang xem không có quán nào. Props: `nextLayer: NextLayer \| null`; `onClearFilter: (() => void) \| null` (`null` khi trang không lọc gì). Dùng `EmptyState` với icon `locationOutline` và tiêu đề `emptyScopeTitle(scope)`; `scope` và `openPicker` lấy từ `usePlaceScope()`, như hai trang đang làm. Câu và nút theo bảng dưới. Không vẽ `FartherPlaces`, vì danh sách đặt phần "Chưa rõ" ở giữa. Không nhập gì từ `facet-filter`: nơi gọi tự biết mình có đang lọc hay không |
| `web/src/features/places/PlaceListBody.tsx` | Trong `renderMatching`, thay hai khối `EmptyState` cuối bằng `<EmptyArea nextLayer={nextLayer} onClearFilter={isFiltering ? clearAll : null} />`. Bỏ hằng `clearFilterAction`, ghi thẳng nút ở chỗ duy nhất còn dùng (câu "Không tìm thấy địa điểm"). Bỏ `openPicker` và phần nhập `emptyScopeTitle` vì hết dùng |
| `web/src/features/swipe/SwipeEmptyState.tsx` | Trường hợp `no-area` trả về `<EmptyArea nextLayer={nextLayer} onClearFilter={onClearFilter} />`. Bỏ `usePlaceScope` và phần nhập `emptyScopeTitle`, `locationOutline` vì hết dùng. Chú thích của `onClearFilter` đổi thành dùng ở `no-area` và `no-match`. Thay cho dòng của file này ở mục 3.5. `SwipePage.tsx`, `SwipeDeckView.tsx` không đổi vì đã truyền sẵn `onClearFilter` |

| Đang lọc | Còn quán ở xa (`nextLayer`) | Câu | Nút |
|---|---|---|---|
| Không | Có | Thử tìm xa hơn, hoặc đổi nơi xem. | (không có) |
| Không | Không | Thử đổi nơi xem. | Đổi nơi xem |
| Có | Có | Thử bỏ lọc, tìm xa hơn, hoặc đổi nơi xem. | Bỏ lọc |
| Có | Không | Thử bỏ lọc, hoặc đổi nơi xem. | Bỏ lọc |

---

## 4. Test hàm thuần

### 4.1 Chặng A

| # | File test | Ca |
|---|---|---|
| F1 | `facets.test.ts` | `groupByFacet`: đúng thứ tự tầng, bỏ tầng trống |
| F2 | | `offeredTags`: một nhóm; hai nhóm gộp không lặp; không nhóm nào → rỗng. `formTags`: thêm lựa chọn quán đã có mà nhóm lúc mở form không cho; không thêm cái chỉ thành không hợp vì vừa đổi nhóm |
| F3 | | `isMissingPurpose`: chưa chọn; chỉ chọn Mục đích không hợp nhóm; đã chọn cái hợp; nhóm không có Mục đích nào → không thiếu; danh sách chưa tải được → thiếu |
| F4 | | `dropHiddenTagIds`: bỏ cái đang ẩn, giữ thứ tự, giữ id lạ, giữ cái quán có sẵn theo P11 |
| F5 | | `namesByFacet`, `purposeNames` |
| F6 | | `findPlacesOnlyWithPurpose`: một Mục đích; hai Mục đích; lựa chọn không phải Mục đích → rỗng |
| F7 | `placeSchema.test.ts` | Thiếu Mục đích báo cùng lúc với thiếu tên và vị trí; chưa chọn nhóm thì chỉ báo thiếu nhóm; có Mục đích thì hợp lệ; không gắn điều kiện thì như cũ |
| F8 | `tagSchema.test.ts` | Tên trống, quá dài, không chọn nhóm, hợp lệ |
| F9 | `placeDiff.test.ts` | Đổi ở hai tầng ra hai dòng; chỉ khác nhau ở lựa chọn đã xoá thì không có thay đổi. Sửa ca cũ đang mong dòng "Nhãn" |
| F10 | `useScrollToFirstError.test.tsx` | Hai lỗi thì cuộn tới lỗi trên cùng; bấm Lưu lần nữa cuộn lại; lỗi đổi mà không bấm Lưu thì không cuộn; không lỗi thì không cuộn |
| F11 | `idLists.test.ts` | `toggleId`: thêm, bỏ, không sửa mảng cũ. `hasSameIds`: khác thứ tự → giống; thiếu một → khác |

### 4.1b Sửa sau GATE A

Test chạy trên bộ điều hướng thật của Ionic (`IonReactMemoryRouter`), không giả lập. Đã thử: với cách cũ thì F12 và F14 sai đúng như lỗi user gặp, với cách mới thì đúng.

| # | File test | Ca |
|---|---|---|
| F12 | `useReturnToPage.test.tsx` | Danh sách → trang quán → form sửa → về trang quán; quay về một lần → danh sách |
| F13 | | Danh sách → form thêm → trang quán mới; quay về một lần → danh sách |
| F14 | | Danh sách → trang quán → Lịch sử → một bản → về Lịch sử; quay về lần lượt → trang quán → danh sách |
| F15 | | (P38) Lưu một lần, mở lại form sửa, rời form rồi mới gọi hàm → vẫn ở trang quán; quay về một lần → danh sách |
| F16 | | (P38) Rời form thêm rồi mới gọi hàm → vẫn ở danh sách |

Vì P38 so đường dẫn của trang chứa hàm, test đặt hàm trong đúng trang của nó: các `Route` của react-router nằm trong `IonReactMemoryRouter`, thay cho cách gọi một hàm chung cho mọi trang. Mong đợi của F12–F14 giữ nguyên. Đã thử F15, F16: không có P38 thì sai, có P38 thì đúng.

### 4.2 Chặng B

| # | File test | Ca |
|---|---|---|
| L1 | `facetFilter.test.ts` | Từng dòng của bảng ở mục 3.4 |
| L2 | | Hai tầng: khớp cả hai; khớp một và chưa rõ một → `unclear`; khớp một và sai một → `no` |
| L3 | | Tiện ích: có một trong hai → `no`; đủ → `match`; trống ở Quán uống → `unclear`; lọc "Có ổ cắm", quán chỉ thuộc Quán ăn → `no` |
| L4 | | "Cơm": quán nước → `no`; Quán ăn chưa điền → `unclear`; quán chưa có nhóm → `unclear` |
| L5 | | Giá và Đang mở: có, không, chưa ghi; đúng hai mốc giờ quanh lúc mở cửa |
| L6 | | `resolvePageFilter`: trang nhóm bỏ lựa chọn ngoài nhóm; id đã xoá; không nhóm thì giữ hết |
| L7 | | `pageFilterKey` không phụ thuộc thứ tự bấm; `filterButtonLabel` ba dạng |
| L8 | `swipeDeck.test.ts` | Quán xếp sau luôn đứng sau mọi quán khớp; cùng seed cùng thứ tự; không truyền thì thứ tự như cũ. `holdDeck`: đang có thẻ mà danh sách mới trống → giữ; đang trống mà có quán → lấy mới; khoá đổi, kể cả chỉ đổi seed → lấy mới; hai bên cùng trống, cùng lý do → giữ (không vẽ lại mãi) |
| L9 | `mapPanel.test.ts` | Có ghim mờ thì có câu P29, kể cả khi trước đó phần dưới ẩn; chỉ có quán chưa rõ ở ngoài khu vực |
| L10 | `placeFilters.test.ts` | Bỏ hai ca nhãn và giá (đã chuyển sang L1, L5) và dòng nhập `PRICE_SEGMENTS`; các ca còn lại chỉ bỏ `tagIds: []` khỏi điều kiện lọc, mong đợi giữ nguyên |
| L11 | `useNow.test.tsx` | Tắt thì không chạy đồng hồ; bật thì đổi sau một phút; mở lại app thì đổi ngay |
| L12 | `FacetFilterProvider.test.tsx` | Chọn rồi đổi tài khoản, đăng xuất, đăng nhập lại → về trống (P31) |
| L13 | `placeSuggestions.test.ts` | Cùng mức khớp tên: quán khớp trước quán chưa rõ dù xa hơn; khớp tên tốt hơn thì vẫn đứng đầu; các ca cũ giữ nguyên |

### 4.3 Sửa sau REVIEW

| # | File test | Ca |
|---|---|---|
| L14 | `EmptyArea.test.tsx` | Bốn dòng của bảng ở mục 3.7: đúng câu, đúng nút hoặc không có nút. Bấm "Bỏ lọc" gọi `onClearFilter`, bấm "Đổi nơi xem" gọi `openPicker`. Giả lập `usePlaceScope` như cách `FacetFilterProvider.test.tsx` giả lập `useAuth`. Bấm nút bằng `fireEvent.click(screen.getByText(…))` (đã thử với `EmptyState`: nút của Ionic nhận được cú bấm trong môi trường test) |

---

## 5. Thứ tự triển khai và GATE

### 5.1 Chặng A

1. Viết migration, file kiểm, code, test; chạy kiểm cục bộ.
2. Claude chạy PHẦN TRƯỚC qua SSH để đối chiếu, và biên dịch thử migration trong giao dịch ROLLBACK.
3. **`[GATE 1: database]`** `[USER]` sao lưu trên laptop, rồi chạy trong Studio lần lượt ba file `1_phan_truoc.sql`, `2_migration.sql`, `3_phan_sau.sql` (Claude chuẩn bị sẵn, chép cả file), gửi kết quả. Claude đối chiếu và chạy T1–T9. Sai thì dừng.
4. Kiểm trong trình duyệt, khổ 428 × 926. **Mọi lệnh ghi bị chặn** bằng cách thay hàm gọi mạng của trang ngay trước khi thử, nên bấm Lưu cũng không ghi gì; Claude xem dữ liệu định gửi.

   | # | Kiểm | Mong đợi |
   |---|---|---|
   | K1 | Form thêm quán: chưa chọn nhóm; chọn từng nhóm trong 4 nhóm; chọn hai nhóm | P9; đúng bảng 2.2; gộp không lặp |
   | K2 | Chọn lựa chọn riêng của Quán ăn, bỏ Quán ăn, chọn lại. Quán có sẵn một lựa chọn mà nhóm của nó không cho hiện (giả lập) | Ẩn rồi hiện lại; lưu lúc đang ẩn thì không gửi đi. Vẫn thấy trong form, bỏ được, không bỏ thì được gửi đi |
   | K3 | Bấm Lưu với form trống, rồi sửa dần từng lỗi | Lần lượt cuộn tới Tên, Vị trí, Nhóm, Mục đích; giá ngược; giờ sai. Không bật bàn phím; ô đang gõ bị bỏ chọn |
   | K4 | Bấm Lưu có lỗi, rồi sửa ô khác | Trang không tự cuộn |
   | K5 | Sửa quán chưa có Mục đích; sửa quán có "Hẹn hò" rồi bỏ hết Mục đích | Lưu được; bị chặn và cuộn tới |
   | K6 | Đề xuất sửa (tài khoản không phải quản lý; không có thì sửa vai trò trong bộ nhớ trình duyệt); thêm nhóm, chọn lựa chọn riêng của nhóm, bỏ nhóm rồi Gửi | Như sửa; dữ liệu gửi có đủ lựa chọn. Báo "Chưa có thay đổi nào để đề xuất." |
   | K7 | Cài đặt → "Quản lý bộ lọc" | Đúng tầng, số quán, nhóm; form thêm, sửa; trùng tên; P6 chặn khi xoá và khi đổi tầng |
   | K8 | Trang chi tiết, thẻ quán, bảng thông tin nhanh, so sánh phiên bản | Đúng P15, P17 (dữ liệu nhiều tầng: sửa câu trả lời mạng trong bộ nhớ trình duyệt) |
   | K9 | Danh sách, Vuốt, Gần tôi, ô tìm gõ "hen ho" và "com" | Hàng cũ chỉ có Mục đích; tìm được |
   | K10 | Danh sách lựa chọn tải chậm và tải lỗi (giả lập): form thêm, form sửa, trang so sánh | Đúng P8, P17; "Thử lại" chạy được |
   | K10b | Chế độ tối; bàn phím; tên cho trình đọc màn hình ở phần gập | Đọc được; mở, đóng, chọn được bằng phím |

5. `[USER]` commit, push. Claude kiểm ci, deploy-web, Pages 0.13.0.
6. **`[GATE A]`** `[USER]` trên iPhone:
   1. Cài đặt ghi 0.13.0. Còn số cũ thì tắt hẳn app rồi mở lại, vì bản mới tải ngầm và chỉ dùng từ lần mở sau.
   2. Thêm quán: bấm Lưu khi chưa điền gì, trang tự cuộn tới Tên. Chọn "Quán ăn", mở vài tầng trong "Đặc điểm". Bấm Huỷ.
   3. Điền Mục đích cho 9 quán chưa có (Claude liệt kê tên); tầng khác điền được bao nhiêu thì điền. Một quán chưa có nhóm nên phải chọn nhóm trước.
   4. Mở một quán vừa điền, xem mục "Đặc điểm".

### 5.1b Sửa sau GATE A (web 0.13.1)

Làm xong và lên Pages rồi mới sang chặng B. Kiểm trong trình duyệt, khổ 428 × 926, mọi lệnh ghi bị chặn và trả lời giả là thành công:

| # | Kiểm | Mong đợi |
|---|---|---|
| K25 | Danh sách → quán → Sửa → Lưu; quay về bằng lịch sử trình duyệt (như vuốt) và bằng nút ‹ | Một lần là về danh sách; trang quán giữ chỗ cuộn, có nội dung mới |
| K26 | Sửa, Lưu hai lần liên tiếp rồi quay về | Một lần là về danh sách |
| K27 | Như K25 với "Đề xuất sửa"; mở quán từ trang Vuốt; thêm quán mới | Một lần là về đúng trang trước |
| K28 | Khôi phục bản cũ; quay về | Về Lịch sử, rồi trang quán, rồi danh sách; không trang nào lặp |
| K29 | Sửa rồi bấm Huỷ (có và không có thay đổi); Lưu bị lỗi | Như hiện nay; lỗi thì ở lại form, không mất nội dung |
| K30 | (P38) Lưu, sửa tiếp, Lưu chậm (giả lập), vuốt khỏi form trước khi lưu xong; thử cả lúc lưu xong đúng khi trang đang trượt | Ở nguyên trang quán, không còn lớp "Đang lưu"; vuốt tiếp ra danh sách |
| K31 | (P38) Như K30 với form thêm quán | Ở nguyên danh sách |
| K32 | (P38) Manager vào `/propose` bị chuyển sang `/edit` rồi Lưu; tải lại app ở form sửa rồi Lưu | Vẫn về trang quán như thường |

`[USER]` trên iPhone, sau khi Cài đặt ghi 0.13.1: sửa một quán, Lưu, vuốt về một lần → ra danh sách. Claude làm chặng B luôn, không chờ kết quả này; không đạt thì dừng và quay về PLAN.

### 5.2 Chặng B

7. Viết code, kiểm cục bộ, rồi kiểm trong trình duyệt như bước 4. Trường hợp dữ liệu thật không có thì sửa câu trả lời mạng trong bộ nhớ trình duyệt.

   | # | Kiểm | Mong đợi |
   |---|---|---|
   | K11 | Hàng nút ở Tìm kiếm, Yêu thích, cả 4 trang nhóm, Vuốt, Gần tôi | Đúng P19, P22, P23; cuộn ngang được, trang không cuộn ngang theo |
   | K12 | Chọn một, chọn nhiều, "Bỏ chọn", "Bỏ lọc", "Đang mở" | Chữ và màu P20; danh sách sau bảng đổi ngay |
   | K13 | Chọn "Cơm" ở Tìm kiếm → trang Quán uống → về Tìm kiếm; mở Vuốt, Gần tôi | P22; lựa chọn còn nguyên ở mọi trang |
   | K14 | Tải lại app; đăng xuất rồi đăng nhập (chỉ làm nếu user đồng ý lúc đó) | Về trống. Không đăng xuất được thì dựa vào L12 |
   | K15 | Danh sách: có quán khớp và chưa rõ; chỉ có chưa rõ; không có gì; đang gõ tìm | P26, P30; "Ở xa hơn" đứng trước "Chưa rõ" |
   | K16 | "Tìm xa thêm" khi quán khớp ở xa hơn quán chưa rõ, và ngược lại | P27 |
   | K17 | Vuốt: có cả hai loại; đổi bộ lọc; mở rộng khu vực; sau khi mở rộng thì đổi bộ lọc rồi đổi lại | P28; bộ thẻ mới khi đổi; mở rộng thì không lặp quán đã xem; đổi rồi đổi lại, hoặc "Xem lại từ đầu", thì có đủ quán, như hiện nay |
   | K18 | Gần tôi: ghim thường và ghim mờ chồng nhau, đổi bộ lọc để một ghim đang rõ thành mờ; bấm ghim mờ; lọc ở bản đồ rồi sang danh sách | P29; ghim mờ luôn nằm dưới; bản đồ không dời; hai bên khớp nhau |
   | K19 | "Đang mở" với giờ giả trước và sau lúc đóng cửa một phút; để nguyên trang Vuốt qua mốc đó, cả khi mọi quán vừa đóng cửa, và khi đang trống mà có quán vừa mở cửa | Danh sách tự đổi; bộ thẻ đang vuốt giữ nguyên, không thành câu báo trống; đang trống thì tự có thẻ |
   | K20 | Lọc giá: quán có giá, không giá | P25 |
   | K21 | Admin xoá một lựa chọn đang được lọc (giả lập) | Lựa chọn tự hết hiệu lực, không lỗi |
   | K22 | Mất mạng | Lọc vẫn chạy trên dữ liệu đã lưu |
   | K23 | Chế độ tối ở mọi trang có hàng nút và bảng; bàn phím; trình đọc màn hình | Đọc được; nút có tên và trạng thái |
   | K24 | Chạy lại K1, K3, K6, K9 của `PLAN-Y4.md` | Bản đồ như cũ |

8. `[USER]` commit, push. Claude kiểm ci, deploy-web, Pages 0.14.0.
9. **`[GATE B]`** `[USER]` trên iPhone:
   1. Cài đặt ghi 0.14.0 (còn số cũ thì tắt hẳn app rồi mở lại). Tìm kiếm: chọn một Mục đích, thêm "Hai người"; xem quán khớp và phần "Chưa rõ".
   2. Mở Vuốt và Gần tôi: lựa chọn vẫn còn; thẻ "Chưa rõ" và ghim mờ.
   3. Bật "Đang mở". Bấm "Bỏ lọc".
   4. Tắt hẳn app, mở lại: không còn lọc.

### 5.3 Sửa sau REVIEW (web 0.14.1)

Kiểm trong trình duyệt với quán giả, khổ 428 × 926, mọi lệnh ghi bị chặn:

| # | Kiểm | Mong đợi |
|---|---|---|
| K33 | Vuốt, đang lọc: trong vùng có quán nhưng không quán nào khớp hay chưa rõ, ngoài vùng có quán khớp. Làm riêng với một lựa chọn, với Giá, với "Đang mở", và khi ngoài vùng chỉ có quán chưa rõ. Mỗi ca dựng câu báo hai lần: (a) bấm "Bỏ lọc", (b) bấm "Tìm xa thêm" | Câu "Thử bỏ lọc, tìm xa hơn, hoặc đổi nơi xem.", nút "Bỏ lọc", dưới là "Tìm xa thêm". (a) Hàng nút về chưa chọn, bộ thẻ có đủ quán trong vùng. (b) Ra quán ở xa, vẫn đang lọc |
| K34 | Vuốt: đang lọc, xem cả một tỉnh không có quán khớp hay chưa rõ, tỉnh khác có quán khớp (mọi quán giả đều có vị trí); không lọc, vùng trống; chỉ chọn nhóm, vùng trống | "Thử bỏ lọc, hoặc đổi nơi xem." với nút "Bỏ lọc"; hai trường hợp sau như 0.14.0, không có "Bỏ lọc" |
| K35 | Danh sách ở Tìm kiếm và Gần tôi: bốn dòng của bảng ở mục 3.7 | Như 0.14.0 |
| K36 | K33 ở chế độ tối và ở khổ 375 × 667 | Đọc được; hai nút nằm trọn trong màn hình (trang Vuốt không cuộn) |

Không có GATE trên iPhone: chỉ thêm một nút vào câu báo có sẵn.

---

## 6. Rủi ro và cách xử lý

| Rủi ro | Cách xử lý |
|---|---|
| Migration lỗi giữa chừng | Một giao dịch: lỗi thì không đổi gì. Biên dịch thử trước GATE 1. Có bản sao lưu |
| Tên nhóm đã bị đổi trước lúc chạy | Migration tự dừng (bước C.1), không gắn nhầm |
| Web mới lên trước database | Danh sách lựa chọn sẽ lỗi. Vì vậy GATE 1 đứng trước commit |
| Máy còn web 0.12.1 | Vẫn chạy: hiện một hàng 32 nhãn, sửa quán không làm mất lựa chọn vì form cũ gửi lại đủ |
| Lọc nhiều tầng thì kết quả ít | Quán chưa điền vẫn nằm trong "Chưa rõ"; có "Bỏ lọc" và "Tìm xa thêm" |
| Quên là đang lọc, vì lựa chọn giữ qua các trang | Nút có màu ở mọi trang; câu báo trống có "Bỏ lọc"; tắt app là hết |
| `PlaceFormPage.tsx` đang 720 dòng, vượt mức nên có | Đợt này đưa giá trị mặc định, phần chọn và phần cuộn ra file riêng, nên file ngắn đi. Không tách phần khác để tránh đổi thứ đang chạy tốt |
| Tự cuộn đúng lúc bàn phím iPhone đang đóng | Bỏ chọn ô trước khi cuộn; kiểm ở GATE A |

---

## 7. Checklist

```
IMPLEMENTATION CHECKLIST:

CHẶNG A (web 0.13.0)
1. Viết supabase/migrations/20261226000100_place_facets.sql (mục 2.1, 2.2).
2. Viết supabase/checks/20261226000100_verify.sql (mục 2.3).
3. shared/lists/idLists.ts (test F11); features/tags/facets.ts (test F1–F6); tagSchema.ts (test F8).
4. features/tags/tagRepository.ts, tagQueries.ts; categories/categoryQueries.ts làm mới ['tags'].
5. features/tags/TagChips.tsx, TagEditorForm.tsx, TagEditorSheet.tsx, ManageTagsPage.tsx; TagFilterBar.tsx chỉ hiện Mục đích; SettingsPage.tsx đổi tên mục.
6. places/placeSchema.ts: withPurposeRule (test F7); places/placeFormDefaults.ts.
7. places/useScrollToFirstError.ts, FieldError.tsx (test F10).
8. places/PlaceFormFacets.tsx; PlaceFormPage.tsx, PlaceFormLocation.tsx theo mục 3.2; xoá tags/TagPicker.tsx.
9. places/PlaceFacetLines.tsx, PlaceDetailPage.tsx, PlaceCard.tsx, PlaceListContent.tsx, PlaceListBody.tsx, PlaceInfoSheet.tsx, PlaceInfoHeader.tsx; swipe/SwipeEmptyState.tsx (mục 3.3).
10. place-diff/placeDiff.ts (test F9); proposals/ProposalDetailPage.tsx, versions/VersionDetailPage.tsx.
11. Tài liệu: docs/SETUP.md bước 5 mục 17; docs/UI-REDESIGN.md ghi chú U39, U40, U44.
12. Đổi phiên bản web 0.13.0 (package.json dòng 3, package-lock.json dòng 3 và 9).
13. Chạy song song lint, typecheck, test (chia hai phần), prettier --check trên file đã đổi; rồi build và check:size; kiểm file mới dùng LF. Sửa tới khi đạt.
14. Claude chạy PHẦN TRƯỚC và biên dịch thử migration qua SSH (ROLLBACK); tách ba file đánh số cho Studio.
15. [GATE 1] [USER] Sao lưu; chạy ba file trong Studio, gửi kết quả. Claude đối chiếu, chạy T1–T9 (ROLLBACK), chạy lại PHẦN SAU. Sai thì dừng, quay về PLAN.
16. Kiểm trong trình duyệt K1–K10b, chặn mọi lệnh ghi; [USER] đăng nhập nếu cần. Sai so với kế hoạch thì sửa code; cần đổi kế hoạch thì quay về PLAN.
17. Claude git add các file của chặng A và docs/PLAN-Y8.md (không add docs/DESIGN-IDEAS-2026-12.md); [USER] commit và push.
18. Claude kiểm ci, deploy-web, Pages 0.13.0; đỏ thì dừng.
19. [GATE A] [USER] Kiểm trên iPhone và điền Mục đích cho quán cũ (mục 5.1, bước 6). Không đạt thì dừng, không sang chặng B.

SỬA SAU GATE A (web 0.13.1), làm trước mục 20
34. (P36, P37) shared/hooks/useReturnToPage.ts (test F12–F14).
35. (P36) places/PlaceFormPage.tsx; (P37) versions/VersionDetailPage.tsx (mục 3.6).
36. Đổi phiên bản web 0.13.1 (package.json dòng 3, package-lock.json dòng 3 và 9).
37. Chạy lại mục 13.
38. Kiểm trong trình duyệt K25–K29; không ghi dữ liệu.
39. Claude git add các file của phần này và docs/PLAN-Y8.md (không add docs/DESIGN-IDEAS-2026-12.md); [USER] commit và push.
40. Claude kiểm ci, deploy-web, Pages 0.13.1; đỏ thì dừng. [USER] thử trên iPhone (mục 5.1b).

BỔ SUNG P38 (vẫn là web 0.13.1), làm sau mục 38 và trước mục 39
41. (P38) shared/hooks/useReturnToPage.ts; useReturnToPage.test.tsx viết lại cách dựng trang, thêm F15, F16 (mục 3.6, 4.1b).
42. Chạy lại mục 13.
43. Kiểm trong trình duyệt K30–K32, chạy lại K25, K27, K28; không ghi dữ liệu. Rồi làm mục 39, 40.

CHẶNG B (web 0.14.0)
20. features/facet-filter/facetFilter.ts (test L1–L7); shared/hooks/useNow.ts (test L11).
21. facet-filter: facetFilterContext.ts, FacetFilterProvider.tsx (test L12), useFacetFilter.ts, useFitSplit.ts, useScopedFit.ts; place-scope/placeScope.ts, FartherPlaces.tsx; app/App.tsx.
22. facet-filter: FacetFilterBar.tsx, FacetFilterSheet.tsx.
23. places/placeFilters.ts (test L10), placeSuggestions.ts (test L13), PlaceListContent.tsx, PlaceListBody.tsx.
24. swipe/swipeDeck.ts (test L8), useSwipeDeckController.ts, SwipeDeckView.tsx, SwipeCard.tsx, SwipePage.tsx, SwipeEmptyState.tsx.
25. nearby/mapPanel.ts (test L9), NearbyMapPanel.tsx, NearbyFilters.tsx, nearby.css, NearbyPage.tsx; map/PlacePin.tsx, map.css.
26. Xoá tags/TagFilterBar.tsx.
27. Đổi phiên bản web 0.14.0 (package.json dòng 3, package-lock.json dòng 3 và 9).
28. Chạy lại mục 13.
29. Kiểm trong trình duyệt K11–K24; không ghi dữ liệu.
30. Claude git add các file của chặng B và file này; [USER] commit và push.
31. Claude kiểm ci, deploy-web, Pages 0.14.0; đỏ thì dừng.
32. [GATE B] [USER] Kiểm trên iPhone (mục 5.2, bước 9).
33. Claude ghi mục Kết quả của file này và dòng nhật ký docs/SELFHOST.md mục 13; đánh dấu Y6, Y8 đã hoàn thành trong docs/DESIGN-IDEAS-2026-12.md (không git add file đó); git add docs/PLAN-Y8.md, docs/SELFHOST.md; [USER] commit, push. Claude cập nhật ghi nhớ.

SỬA SAU REVIEW (web 0.14.1)
44. (P39) features/place-scope/EmptyArea.tsx, EmptyArea.test.tsx (test L14).
45. (P39) places/PlaceListBody.tsx, swipe/SwipeEmptyState.tsx dùng EmptyArea (mục 3.7).
46. Đổi phiên bản web 0.14.1 (package.json dòng 3, package-lock.json dòng 3 và 9).
47. Chạy lại mục 13.
48. Kiểm trong trình duyệt K33–K36 (mục 5.3), chạy lại K15 và K17; không ghi dữ liệu.
49. Claude ghi kết quả 44–48 vào mục Kết quả; git add EmptyArea.tsx, EmptyArea.test.tsx, PlaceListBody.tsx, SwipeEmptyState.tsx, package.json, package-lock.json và file này; [USER] commit, push một lần.
50. Claude kiểm ci, deploy-web, Pages 0.14.1, báo trong chat và cập nhật ghi nhớ. Đợt Y8 + Y6 đóng.
```

---

## Kết quả

**Kết quả kiểm (2026-12-26 đến 2026-12-27).**

Chặng A (web 0.13.0):

- Mục 13: prettier, typecheck, lint (0 lỗi, 1 cảnh báo có sẵn ở `PlaceFormPage.tsx`), vitest (579 test), build, check:size đều đạt.
- Mục 14: chạy thử migration qua SSH trong một giao dịch rồi ROLLBACK: 16 mục của PHẦN SAU và T1–T9 đều đúng, sau đó database vẫn như cũ.
- Mục 15, GATE 1: bản sao lưu `2026-12-26_222438` có `backup_done`; user chạy `2_migration.sql` trong Studio ngày 2026-12-26. File này bị bấm Run thêm một lần nên Studio báo `column "facet" already exists`; lần hai bị huỷ trọn, không đổi gì. Claude tự chạy PHẦN SAU (16 mục đúng) và T1–T9 (đúng, đã ROLLBACK).
- Mục 16: K1–K10b đạt trong trình duyệt, chặn mọi lệnh ghi.
- Rà soát chéo code tìm ra ba lỗi, đã sửa trước khi commit: dấu * ở "Mục đích" hiện cả khi nhóm không có mục đích nào; trang quản lý cho xoá lựa chọn khi danh sách quán chưa tải xong; `docs/SETUP.md` thiếu bước tạo 4 nhóm cho database mới.
- Mục 17–18: commit `344f34c` (48 file); ci và deploy-web xanh; GitHub Pages phục vụ 0.13.0.
- Mục 19, GATE A trên iPhone: user báo đạt, đã điền Mục đích cho cả 9 quán cũ. Trong đó 8 quán chọn đủ 6 mục, nên lọc theo các mục này chưa phân biệt được chúng.

Sửa sau GATE A (web 0.13.1):

- User báo sửa quán, bấm Lưu, rồi phải quay về hai lần. Lỗi có từ trước đợt này, sửa ở P36, P37. Lúc soát P36 tìm ra lỗi rời form khi app còn đang lưu, sửa ở P38. Làm đúng mục 3.6, không lệch.
- Mục 37, 42: các bước như mục 13 đều đạt, vitest 584 test. Mục 38, 43: K25–K32 đạt.
- Mục 39–40: commit `19fee58` (7 file); ci và deploy-web xanh; GitHub Pages phục vụ 0.13.1. Phép thử trên iPhone được gửi cùng các bước của GATE B, user không báo lỗi gì.

Chặng B (web 0.14.0):

- Mục 28: các bước như mục 13 đều đạt, vitest 616 test.
- Mục 29: K11–K24 đạt trong trình duyệt, trừ hai phần ở "Chưa đo được". Kiểm ở khổ 428 × 926, sáng và tối, với quán giả; chặn mọi lệnh ghi, database không đổi. Bản đóng gói đã kiểm Gần tôi (K1 của `PLAN-Y4.md`), Vuốt và Tìm kiếm khi đang lọc.
- Rà soát chéo code không tìm ra lỗi nào trái kế hoạch. Có một ca hẹp, để nguyên: đang lọc "Đang mở" ở trang Vuốt, một quán trong vùng mở cửa đúng lúc đang vuốt, rồi bấm "Tìm xa thêm" thì quán đó bị tính là đã xem. "Xem lại từ đầu" hoặc đổi bộ lọc thì nó hiện ra. Cách tính "đã xem" này có từ trước và mục 3.5 giữ nguyên.
- Mục 30–31: commit `fc6ee4f` (40 file); ci và deploy-web xanh; GitHub Pages phục vụ 0.14.0.
- Mục 32, GATE B trên iPhone: user báo đạt.

Sửa sau REVIEW (web 0.14.1):

- Mục 44–46: làm đúng mục 3.7, không lệch.
- Mục 47: các bước như mục 13 đều đạt, vitest 620 test.
- Mục 48: K33–K36 đạt; K15, K17 chạy lại vẫn đạt. Kiểm bằng quán giả; lệnh ghi lượt vuốt bị chặn, database không đổi.
- Rà soát chéo code không tìm ra lỗi. Chú thích của `kind` trong `SwipeEmptyState.tsx` có từ trước chưa nhắc tới quán chưa rõ, để nguyên.

**Chưa đo được.**

- K14, P31: đăng xuất rồi đăng nhập lại thì hết lọc. Mới có test tự động (L12), chưa bấm đăng xuất thật vì bấm xong user phải đăng nhập lại.
- K24, phần ẩn app 30 giây lúc bản đồ đang tải (K9 của `PLAN-Y4.md`): không chạy lại, vì chặng B không đổi phần tải bản đồ.

**Lỗi có sẵn, tìm ra khi kiểm, chưa sửa.**

- Bấm Xoá ở trang quản lý mà máy chủ báo lỗi trong khoảng 0,35 giây thì hộp báo lỗi không hiện. Dữ liệu không sai.
- Rời form thêm quán lúc app đang lưu rồi bấm ＋ lại ngay: form còn nội dung vừa lưu, bấm Lưu lần nữa thì thêm trùng một quán. Đã sửa ở web 0.17.2 (`docs/PLAN-VUOT-VE.md`).
- Xoá quán xong, quay về vẫn đi qua trang quán vừa xoá. App bị tải lại đúng lúc đang ở form sửa thì Lưu xong vẫn dư một lần quay về.

**Lệch so với kế hoạch (để REVIEW).**

Chặng A:

- `PlaceFormPage.tsx` dài thêm khoảng 45 dòng, trong khi mục 6 ghi là sẽ ngắn đi.
- `proposalState.ts` (ngoài bảng): nút Duyệt chỉ hiện khi danh sách lựa chọn đã tải xong.
- Thêm câu "Nhóm này chưa có mục đích nào để chọn." cho trường hợp kế hoạch chưa ghi chữ.
- T1–T9 chạy thêm một lần trong lượt chạy thử ở mục 14, trước GATE 1.
- `theme/global.css` (ngoài bảng): lớp `wtg-row-detail`; tên tầng trong form và tên lựa chọn ở trang quản lý đổi cách viết để đậm hơn, vì chữ quá mờ ở chế độ tối.

Chặng B:

- Danh sách đang lọc mà cả vùng không có quán nào: nút trong câu báo là "Bỏ lọc", thay cho "Đổi nơi xem"; câu ghi "Thử bỏ lọc, tìm xa hơn, hoặc đổi nơi xem."
- `FacetFilterProvider` xoá hẳn lựa chọn lúc đổi tài khoản, thay vì chỉ coi là hết hiệu lực như `PlaceScopeProvider`, để đăng nhập lại cùng tài khoản cũng bắt đầu từ trống.
- Kiểu `EmptyDeckReason` chuyển từ `SwipeEmptyState.tsx` sang `swipeDeck.ts`, thêm kiểu `DeckSource`. Đầu vào `matching` của `mapPanelState` đổi tên thành `filtered`.
- Nút "Bỏ lọc" ở hàng lọc có thêm biểu tượng ✕.
- `theme/global.css` (ngoài bảng): hai lớp nhỏ cho câu dưới tiêu đề "Chưa rõ" và câu "Chưa có quán nào khớp hết bộ lọc ở đây."

**REVIEW (2026-12-27): `IMPLEMENTATION DEVIATES FROM PLAN`, thêm 9 chỗ lệch ngoài danh sách trên.** Không chỗ nào làm sai dữ liệu hay sai kết quả lọc. User chọn sửa 1, các chỗ còn lại để nguyên.

1. P30: Vuốt đang lọc, quán khớp hoặc chưa rõ chỉ có ở ngoài vùng thì câu báo không có nút "Bỏ lọc". Sửa ở P39.
2. P12: tầng chưa chọn gì trong form có thêm chữ "Chưa chọn".
3. P21: bấm lại mức giá đang chọn thì bỏ lọc giá.
4. Mục 3.1: trang "Quản lý bộ lọc" khoá việc ghi cả khi chưa tải được danh sách quán, để không xoá nhầm Mục đích cuối cùng của một quán.
5. Mục 2.1 B: `tag_categories` cho thêm quyền đọc với `service_role`, giống các bảng khác.
6. Mục 2.3: PHẦN SAU, dòng `quan_gan_hen_ho` ghi "mong đợi 1" thay vì "bằng TRƯỚC".
7. Mục 3: thêm `lastPurposeMessage`, `filterHint` (`facets.ts`) và `pageTags` (`facetFilter.ts`); `PlaceFormFacets` nhận `hasCategory` thay cho danh sách nhóm.
8. Mục 4: thêm 3 ca test ngoài bảng (`hasPurpose`, các thao tác của `FacetFilterProvider`, lấy lại giờ lúc bật "Đang mở").
9. Ngoài bảng: sửa một dòng chú thích ở `permissions.ts`, và một dòng ở `SwipePage.tsx` ngay từ chặng A.
