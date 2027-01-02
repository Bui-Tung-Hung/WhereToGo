# KẾ HOẠCH Y7: NÚT LỌC "CÁ NHÂN"

Ngày: 2026-12-29. Chế độ: **PLAN**. Chưa thực hiện cho tới khi user gõ `ENTER EXECUTE MODE`.

**Nguồn:** ý Y7 trong danh sách ý tưởng thiết kế, đã làm rõ xong ngày 2026-12-26. User đã chốt:
- Hai lựa chọn Toàn bộ / Cá nhân, chọn một lần dùng chung cho mọi trang có quán. App nhớ lựa chọn cả khi tắt hẳn; lần đầu là Toàn bộ.
- Cá nhân = quán mình đăng, **hoặc** có ngôi sao (Yêu thích), **hoặc** đã từng thả tim ở trang Vuốt. Thả tim rồi bị bỏ qua thì vẫn còn, cho tới khi người dùng gỡ.
- Cá nhân cũng chỉ hiện quán trong khu vực đang chọn.
- Mỗi quán trong Cá nhân có nhãn phân biệt ngôi sao với chỉ thả tim; có cả hai thì ghi ngôi sao.
- Gỡ ngay trong danh sách. Quán có sao thì bỏ luôn sao. Quán mình đăng không gỡ được. Thả tim hoặc gắn sao lại thì vào lại.
- Bỏ nút tim trên đầu trang chủ. Nút lọc: trang chủ đặt ở chỗ nút tim cũ, các trang khác đặt trên thanh khu vực.

**Quy ước:**
- `[USER]` = bước chỉ user làm được. `[GATE]` = dừng, chờ kết quả. `P#` = mặc định, user duyệt cùng kế hoạch.
- User tự commit và push. Claude chỉ `git add` đúng file.
- Code theo skill `code-design-principles`: hàm thuần có test, dùng lại thứ đã có, không thêm thư viện.
- "Máy chủ" = Supabase trên laptop Ubuntu. "Thả tim" = vuốt phải hoặc bấm nút tim ở trang Vuốt.

---

## 0. Phạm vi

### 0.1 Một chặng, web 0.17.0

Database thêm một cột, web đổi sau. Có hai lần dừng: GATE 1 (chạy file trong Studio) và GATE 2 (thử trên iPhone).

### 0.2 Người dùng thấy gì khác

| Chỗ | Trước | Sau |
|---|---|---|
| Đầu trang chủ | Nút tim mở trang Yêu thích | Nút "Cá nhân" bật/tắt, bật thì tô kín màu |
| Thanh khu vực ở Tìm kiếm, từng nhóm, Gần tôi, Vuốt | Nửa phải trống | Có cùng nút "Cá nhân" |
| Bật "Cá nhân" | Chưa có | Mọi trang có quán chỉ còn quán của mình; số quán trên thẻ nhóm, ghim trên bản đồ, bộ thẻ Vuốt đều theo |
| Thẻ quán trong danh sách, khi bật | Không biết quán nào có sao, có tim | Có nhãn "Yêu thích", "Đã thả tim", "Tôi đăng" |
| Thẻ quán của người khác, khi bật | Không gỡ được | Có nút "Gỡ"; gỡ xong có "Hoàn tác" |
| Chỗ trống, khi bật | Không nói lý do | Có câu "Đang chỉ xem quán cá nhân." và nút "Xem toàn bộ" |
| Trang Yêu thích riêng | Có | Không còn |

### 0.3 Không có trong đợt này

| Việc | Lý do |
|---|---|
| Lọc riêng chỉ ngôi sao, hoặc chỉ thả tim | User chọn nhãn, không chọn nút con |
| Nhãn trên thẻ Vuốt, ghim bản đồ, thẻ "Hôm nay thử quán này", danh sách gợi ý lúc gõ tìm | User nói nhãn trong danh sách. Trang Vuốt đã có ngôi sao sáng ở hàng nút |
| Gỡ ở trang chi tiết | User chọn gỡ trong danh sách. Bỏ ngôi sao ở trang chi tiết vẫn như cũ |
| Đổi chữ "Hứng thú" ở trạng thái và ở trang Vuốt | Thuộc mục U2 của Y11, chưa chốt |
| Lựa chọn đi theo tài khoản sang máy khác | Chưa cần. Nhớ trên từng máy là đủ |

### 0.4 Đã kiểm khi lập kế hoạch (2026-12-29, chỉ đọc)

| Việc | Kết quả |
|---|---|
| Quán đang có | 9 quán: 8 do tài khoản chính đăng, 1 do tài khoản B đăng ("Xảo Ni Chân gà sốt thái"). **Vì vậy với tài khoản chính, bật Cá nhân lúc này chỉ ẩn đúng một quán** |
| Quán đó có vị trí không | Không. Nên khi khu vực là "Gần tôi" thì nó không hiện dù bật hay tắt. Muốn thấy phải bấm tên khu vực rồi chọn "Hiện tất cả quán", hoặc gõ tên |
| Lượt vuốt | 16 lượt, 7 lượt thả tim, thuộc 5 quán, đều của tài khoản chính và đều là quán tự đăng |
| Ngôi sao | 2, đều ở quán đã xoá |
| Dữ liệu riêng của từng người | Bảng `place_user_state`, 16 dòng. Người dùng tự sửa được dòng của mình, không sửa được của người khác. Mọi cặp người–quán có lượt vuốt đều đã có dòng ở đây |
| Có chỗ nào ghi "đã từng thả tim" không | Không. Chỉ có điểm tổng: tim cộng 1, bỏ qua trừ 1, nên không suy ngược được |
| Thông báo nổi của Ionic | Mỗi chỗ gọi giữ thông báo riêng: cùng một chỗ, đang mở mà gọi thêm thì cái sau **không hiện**; khác chỗ thì hai cái chồng lên nhau. Vì vậy việc gỡ phải đặt ở một chỗ chung cho cả app |

---

## 1. Bảng mặc định

### 1.1 Dữ liệu

| # | Hạng mục | Mặc định |
|---|---|---|
| P1 | Ghi "đã từng thả tim" | Thêm một số đếm cho mỗi người với mỗi quán: số lượt thả tim còn tính. Lớn hơn 0 là đã từng thả tim. Dùng số đếm, không dùng có/không, để Hoàn tác đúng khi đã thả tim nhiều lần |
| P2 | Khi nào đổi | Thả tim: +1. Bỏ qua: không đổi. Hoàn tác một lượt thả tim: −1, không xuống dưới 0. Hoàn tác một lượt bỏ qua: không đổi. Gỡ: về 0. Database tự làm, trừ việc gỡ |
| P3 | Lượt thả tim cũ | Đếm lại từ lịch sử vuốt: 7 lượt, 5 quán |
| P4 | Gỡ thì đổi gì | Số đếm về 0 và bỏ ngôi sao. Không xoá lịch sử vuốt, không đổi điểm hứng thú, số sao tự chấm, ghi chú, trạng thái |

### 1.2 Nút "Cá nhân"

| # | Hạng mục | Mặc định |
|---|---|---|
| P5 | Kiểu nút | **Một nút bật/tắt chữ "Cá nhân"**, cùng kiểu với các nút lọc đang có ("Đang mở"). Tắt là Toàn bộ: nút chỉ có viền. Bật là Cá nhân: nút tô kín màu, để không quên là đang lọc. Chữ trên nút không đổi, vì nút ghi "Toàn bộ" thì không rõ là đang xem toàn bộ hay bấm vào mới xem toàn bộ |
| P6 | Chỗ đặt | Trang chủ: giữa biểu tượng offline và ảnh đại diện. Tìm kiếm, từng nhóm, Gần tôi, Vuốt: mép phải thanh khu vực, cùng hàng với "Gần tôi · 3 km". Tên khu vực dài thì tự rút gọn bằng "…", nút không bị đẩy ra ngoài |
| P7 | Nhớ lựa chọn | Lưu trên máy, riêng cho từng tài khoản. Đăng xuất rồi đăng nhập lại cùng tài khoản thì vẫn như trước. Trình duyệt chặn lưu thì vẫn bật tắt được, chỉ không nhớ sang lần sau |
| P8 | Áp dụng ở đâu | Trang chủ, Tìm kiếm (kể cả gợi ý lúc gõ), từng nhóm, Gần tôi (bản đồ và danh sách), Vuốt. **Không** áp dụng cho nhắc quán trùng, số quán ở trang quản lý nhóm và bộ lọc, các trang duyệt và quản lý, trang chi tiết |
| P9 | Đi cùng khu vực và bộ lọc | Cộng dồn: phải là quán cá nhân, trong khu vực, và khớp bộ lọc. "Bỏ lọc" không tắt Cá nhân. "Tìm xa thêm" chỉ tính quán cá nhân |
| P10 | "Hôm nay thử quán này" | Bốc trong quán cá nhân. Bật mà quán đang hiện không thuộc Cá nhân thì bốc quán khác, tắt đi thì giữ quán vừa bốc. Giống lúc đổi khu vực |
| P11 | Trang Vuốt | Bật hoặc tắt là có bộ thẻ mới. "Đã thích N quán" vẫn giữ. Đang vuốt trong Cá nhân mà bỏ sao một quán thì thẻ đó vẫn ở lại tới khi vuốt xong |

### 1.3 Nhãn

| # | Hạng mục | Mặc định |
|---|---|---|
| P12 | Chữ và biểu tượng | "Yêu thích" kèm ngôi sao; "Đã thả tim" kèm trái tim; "Tôi đăng" không có biểu tượng. Tránh chữ "Hứng thú" vì trùng trạng thái |
| P13 | Quán có mấy nhãn | "Tôi đăng" nếu là quán mình đăng, cộng nhiều nhất một trong hai nhãn kia: có sao thì "Yêu thích", chỉ thả tim thì "Đã thả tim". Có "Tôi đăng" để hiểu vì sao quán nằm đây mà không có nút "Gỡ" |
| P14 | Hiện ở đâu | Thẻ quán ở Tìm kiếm, từng nhóm và danh sách Gần tôi, chỉ khi đang bật Cá nhân. Đứng cùng hàng với trạng thái, trước khoảng cách |

### 1.4 Gỡ

| # | Hạng mục | Mặc định |
|---|---|---|
| P15 | Nút | Chữ "Gỡ" ở mép phải thẻ quán, bấm được cả vùng 44 px. Không dùng dấu ✕ vì dễ hiểu nhầm là xoá quán khỏi app. Không dùng cách vuốt ngang vì khó biết là có |
| P16 | Bấm "Gỡ" | Không hỏi lại. Thẻ biến mất ngay. Lưu xong thì hiện 5 giây ở cạnh dưới: "Đã gỡ khỏi Cá nhân: ‹tên quán›." và nút "Hoàn tác". Quán có sao: "Đã gỡ khỏi Cá nhân và bỏ Yêu thích: ‹tên quán›." |
| P17 | "Hoàn tác" | Trả lại đúng ngôi sao (cả thời điểm gắn) và số đếm cũ, rồi báo "Đã hoàn tác". Gỡ quán khác, kể cả ở trang khác, thì thông báo cũ được thay: chỉ hoàn tác được lần gỡ cuối. Trong 5 giây đó mà đã gắn sao hoặc thả tim lại quán ấy thì "Hoàn tác" không ghi gì, chỉ báo "Quán này đã có lại trong Cá nhân.", để không xoá ngôi sao vừa gắn |
| P18 | Không lưu được | Thẻ hiện lại, báo lỗi màu đỏ như chỗ khác |
| P19 | Mất mạng hoặc máy chủ nghỉ | Ẩn nút "Gỡ". Lọc và nhãn vẫn chạy bằng dữ liệu đã lưu |

### 1.5 Chỗ trống khi bật Cá nhân

| # | Trường hợp | Hiện |
|---|---|---|
| P20 | Trang chủ, bản đồ Gần tôi, Vuốt: không có quán cá nhân nào trong cả kho. Tìm kiếm, từng nhóm, danh sách Gần tôi: không có quán cá nhân nào cho trang đó, và không gõ tìm, không lọc gì thêm (ở danh sách Gần tôi, chọn nhóm cũng là lọc thêm, như app đang tính) | "Chưa có quán cá nhân nào", "Quán bạn đăng, gắn sao hoặc thả tim sẽ nằm ở đây.", nút "Xem toàn bộ". Riêng phần dưới bản đồ chật nên dùng bản ngắn: "Chưa có quán cá nhân nào." rồi tới câu và nút của P21 |
| P21 | Có quán cá nhân nhưng ngoài khu vực, không khớp nhóm hoặc bộ lọc, gõ tìm không ra quán nào, hoặc đã vuốt hết bộ thẻ. Danh sách khi không gõ tìm: cả khi chỉ còn quán "Chưa rõ". Bản đồ còn ghim mờ của quán "Chưa rõ" thì không thêm | Câu và nút như hiện nay, thêm bên dưới, sau nút "Tìm xa thêm" nếu có: "Đang chỉ xem quán cá nhân." và nút "Xem toàn bộ" |
| P22 | "Xem toàn bộ" | Tắt Cá nhân cho cả app, như bấm vào nút |
| P23 | Thẻ nhóm không có quán cá nhân | Vẫn ghi "Chưa có địa điểm" như khi khu vực không có quán |

### 1.6 Khác

| # | Hạng mục | Mặc định |
|---|---|---|
| P24 | Trang `#/favorites` | Xoá, vì không còn đường vào. Mở link cũ thì về trang chủ |
| P25 | Quán đã lưu trên máy | Dữ liệu có thêm trường nên app bỏ bản đã lưu một lần khi lên 0.17.0 (quy tắc từ web 0.16.1). **Laptop phải đang bật lúc điện thoại cập nhật**, nếu không thì chưa có quán để xem cho tới khi máy chủ chạy |
| P26 | Sao lưu | `[USER]` chạy sao lưu ngay trước GATE 1 |

### 1.7 Sửa sau GATE 2 (web 0.17.1)

User gửi ảnh chụp iPhone ngày 2027-01-02: ở Tìm kiếm, "Xảo Ni Chân gà sốt thái" nằm cuối danh sách và dấu "+" nổi che mất nút "Gỡ", cuộn hết cỡ vẫn không bấm được. Dựng lại trong trình duyệt ở khổ 428 × 926 thì đúng như vậy: dấu "+" chiếm dọc từ 860 tới 916, nút "Gỡ" từ 846 tới 890, bấm giữa nút "Gỡ" thì trúng dấu "+". Nguyên nhân: phần danh sách không chừa chỗ trống nào ở cuối (`paddingBottom: 0`, có từ trước Y7); trước đây thẻ cuối chỉ bị che góc nên không vướng gì, từ 0.17.0 góc đó có nút bấm.

| # | Điểm | Chọn |
|---|---|---|
| P27 | Dấu "+" che nút "Gỡ" | Cuối danh sách chừa 82 px: 10 px dấu "+" cách mép dưới, 56 px chiều cao của nó, 16 px khoảng hở. Cuộn hết cỡ thì thẻ cuối nằm hẳn trên dấu "+". Áp dụng cho Tìm kiếm, từng nhóm và danh sách Gần tôi, kể cả khi tắt Cá nhân và khi mất mạng (không có dấu "+"). Giữ nguyên chỗ của nút "Gỡ" và dấu "+". Giữa chừng lúc cuộn, dấu "+" vẫn có thể đè lên một thẻ; cuộn thêm là hết |
| P28 | Đuôi chữ "g" ở tên khu vực bị cắt (có từ trước Y7, thấy rõ ở "Cả Nghệ An" trong ảnh của user) | Dòng chữ cao 1,4 lần cỡ chữ. Hàng khu vực vẫn cao 44 px |

Đã thử hai số này bằng cách chèn kiểu tạm vào trang đang mở: ở Tìm kiếm và trang nhóm, thẻ cuối cách dấu "+" 16 px, bấm giữa nút "Gỡ" trúng đúng nút; tên khu vực không còn bị cắt (21 px đủ cho 21 px chữ, trước là 15 px cho 17 px). Danh sách Gần tôi chưa đo vì trình duyệt thử không có vị trí; kiểm ở K15.

---

## 2. Database

### 2.1 Migration: `supabase/migrations/20261229000100_personal_likes.sql`

Một giao dịch, chú thích tiếng Việt đầu file trỏ tới kế hoạch này, ghi rõ web 0.16.2 vẫn chạy được sau migration và chạy lại thì báo lỗi, không đổi gì.

1. **Khoá `swipe_events`** ở mức chặn mọi lệnh ghi (`share row exclusive`) trước tiên, để không có lượt vuốt nào lọt giữa lúc đếm và lúc đổi hàm. Vẫn đọc được. Thứ tự khoá (`swipe_events` rồi `place_user_state`) giống thứ tự của một lượt vuốt, nên không kẹt lẫn nhau.
2. **Thêm cột** `like_count integer not null default 0` vào `public.place_user_state`, ràng buộc `like_count >= 0`, kèm chú thích cột: số lượt thả tim còn tính, về 0 khi người dùng gỡ quán khỏi Cá nhân.
3. **Đếm lượt cũ:** đặt `like_count` bằng số dòng `swipe_events` có `delta = 1` của cùng người, cùng quán; chỉ đụng các dòng có ít nhất một lượt.
4. **Thay thân hàm `public.apply_swipe_event_to_score()`** (cùng tên, cùng chữ ký, vẫn `security invoker`, vẫn `set search_path = public`; quyền gọi giữ nguyên):

   | Sự kiện | `interest_score` | `like_count` |
   |---|---|---|
   | Thêm lượt, `delta = 1` | +1 (như cũ) | +1; dòng mới thì bằng 1 |
   | Thêm lượt, `delta = -1` | −1 (như cũ) | giữ nguyên; dòng mới thì bằng 0 |
   | Xoá lượt, `delta = 1` | −1 (như cũ) | −1, thấp nhất là 0 |
   | Xoá lượt, `delta = -1` | +1 (như cũ) | giữ nguyên |

Không thêm hàm, policy, quyền hay trigger. Quyền ở mức bảng đang có tự bao cả cột mới. Hàm xoá tài khoản không phải sửa: nó xoá lượt vuốt trước rồi xoá dòng riêng.

### 2.2 File kiểm: `supabase/checks/20261229000100_verify.sql`

Chỉ đọc, 2 phần, mỗi phần là một câu `select`, cột `muc | so_luong`, trình bày như `20261226000100_verify.sql`. Số đọc ngày 2026-12-29; có người vuốt thêm trước lúc chạy thì các mục đánh dấu * tăng theo, khi đó so PHẦN SAU với PHẦN TRƯỚC.

| Mục | TRƯỚC | SAU |
|---|---|---|
| `cot_like_count` | 0 | 1 |
| `rang_buoc_khong_am` | 0 | 1 |
| `tong_ham` | 45 | 45 |
| `trigger_luot_vuot_dang_bat` | 2 | 2 |
| `dong_du_lieu_rieng` * | 16 | bằng TRƯỚC |
| `ngoi_sao` * | 2 | bằng TRƯỚC |
| `tong_diem_hung_thu` * | −2 | bằng TRƯỚC |
| `luot_vuot` * | 16 | bằng TRƯỚC |
| `luot_tha_tim` * | 7 | bằng TRƯỚC |
| `cap_vuot_thieu_dong_rieng` (khác 0 thì dừng) | 0 | 0 |
| `tong_like_count` | — | bằng `luot_tha_tim` |
| `quan_da_tha_tim` * (TRƯỚC: số cặp người–quán có lượt thả tim; SAU: số dòng có `like_count > 0`) | 5 | bằng TRƯỚC |
| `like_count_lech` (dòng có số đếm khác số lượt thả tim thật) | — | 0 |
| `goi_thang_ham_trigger` (`anon`, `authenticated` có quyền gọi) | 0 | 0 |

### 2.3 Phép thử qua SSH

Kịch bản nằm trong scratchpad. Mỗi phép thử chạy sau khi nạp thử migration, trong một giao dịch kết thúc bằng ROLLBACK. A = tài khoản chính, C và D = hai tài khoản người dùng thường.

- **Bản nạp thử phải bỏ hai dòng `begin;` và `commit;` của file migration.** Để nguyên thì `commit;` sẽ lưu thật trước GATE 1. Kịch bản tự kiểm hai dòng này đã mất trước khi gửi đi, và sau mỗi lần chạy đọc lại `cot_like_count`: phải là 0.
- Quán dùng để thử là một quán của A đã duyệt và chưa xoá. Quán đã xoá thì người dùng thường không ghi được, phép thử sẽ báo sai.

| # | Kiểm | Mong đợi |
|---|---|---|
| T1 | Vai C thả tim quán của A, rồi bỏ qua chính quán đó | Số đếm 1, vẫn 1; điểm +1 rồi về cũ |
| T2 | Vai C thả tim hai lần, hoàn tác một, hoàn tác nốt | 2, 1, 0 |
| T3 | Vai C bỏ qua, rồi hoàn tác lượt bỏ qua | Số đếm không đổi ở cả hai bước |
| T4 | Vai C thả tim, gỡ (ghi đúng như web sẽ ghi), hoàn tác lượt thả tim đó | 1, 0, vẫn 0, không báo lỗi |
| T5 | Vai C gắn sao, thả tim, gỡ, rồi ghi lại giá trị cũ | Gỡ: hết sao, 0. Ghi lại: đúng thời điểm gắn sao cũ, 1. Ghi chú, trạng thái, sao tự chấm không đổi |
| T6 | Vai C gỡ rồi thả tim lại, hoàn tác lượt mới | 0, 1, 0 |
| T7 | Vai C ghi số đếm âm; vai C sửa dòng của A | Lỗi 23514; không đổi dòng nào |
| T8 | Như web 0.16.2: vai C chỉ ghi ngôi sao, chỉ ghi trạng thái | Được, số đếm giữ nguyên |
| T9 | Xoá tài khoản D sau khi D có một lượt thả tim | Chạy hết, không còn dòng nào của D |

---

## 3. Thiết kế code

Mọi đường dẫn tính từ `web/src/`.

### 3.1 Phần dùng chung

| File | Việc |
|---|---|
| `shared/storage/localStore.ts` (mới) | `getLocalStorage()`: `localStorage` của trang, hoặc `null` khi trình duyệt chặn. Chuyển nguyên từ hàm riêng `getStorage` trong `features/location/locationConsent.ts`; file đó đổi sang dùng hàm này |
| `shared/components/ActionHint.tsx`, `actionHint.css` (mới) | Một câu và một nút viền, xếp dọc ở giữa. Nhận `text`, `label`, `onClick`. Chuyển nguyên phần vẽ và kiểu `.wtg-farther` từ `FartherPlaces.tsx`, `place-scope/placeScope.css`, đổi tên lớp thành `.wtg-action-hint`; sửa hai chỗ dùng tên cũ ở `home/home.css`, `nearby/nearby.css` |
| `features/place-scope/FartherPlaces.tsx` | Vẫn quyết định câu và lúc nào ẩn, phần vẽ giao cho `ActionHint`. Nhìn không đổi |

### 3.2 Thư mục mới `features/personal-view/`

| File | Việc |
|---|---|
| `personalMarks.ts` | Hàm thuần. `personalMarks(place, userId)` trả danh sách nhãn theo P13, thứ tự `own` rồi `starred` hoặc `liked`; rỗng là quán không thuộc Cá nhân. `isPersonal(place, userId)`: có ít nhất một nhãn. `canRemove(place, userId)`: có nhãn và không có `own`. `userId` là `null` thì không quán nào là `own`. |
| `personalText.ts` | Các câu dùng ở nhiều chỗ: tiêu đề và câu của P20, câu của P21, chữ "Xem toàn bộ" |
| `personalViewStorage.ts` | `readPersonalView(userId, storage?)` trả đúng/sai; `savePersonalView(userId, isPersonal, storage?)`. Khoá `wtg-personal-view:<userId>`; bật thì ghi `on`, tắt thì xoá khoá. Bị chặn hoặc lỗi thì coi là tắt và bỏ qua, như `locationConsent.ts` |
| `personalViewContext.ts`, `usePersonalView.ts` | Giá trị `isPersonal`, `toggle`, `showAll`, `removePlace(place)`. Gọi ngoài provider thì báo lỗi, như `useFacetFilter` |
| `PersonalViewProvider.tsx` | Giữ lựa chọn kèm `userId` như `FacetFilterProvider`; đổi tài khoản thì đọc lại từ máy cho tài khoản mới ngay trong lần vẽ đó. Chưa đăng nhập thì luôn tắt, và `toggle`, `showAll` không làm gì. Gọi `useRemoveFromPersonal` **một lần** ở đây rồi đưa ra dưới tên `removePlace`, nên cả app chỉ có một thông báo gỡ, và thông báo không mất khi rời trang (P17) |
| `useViewedPlaces.ts` | Nhận danh sách quán, trả danh sách theo lựa chọn. Tắt thì trả đúng mảng nhận vào; bật thì lọc bằng `isPersonal`, giữ tham chiếu giữa các lần vẽ |
| `PersonalViewChip.tsx`, `personalView.css` | Dùng `ToggleChip` chữ "Cá nhân", bọc trong một thẻ `span`. Bật thì thẻ bọc có thêm lớp để chip tô kín màu `--ion-color-primary`, chữ `--ion-color-primary-contrast`. Bỏ lề 4 px của chip để thanh vẫn cao 44 px. Không dựa vào `aria-pressed` để tô màu |
| `PersonalViewHint.tsx` | Câu và nút của P21, vẽ bằng `ActionHint`. Đang tắt thì không hiện gì |
| `NoPersonalPlaces.tsx` | Trạng thái trống của P20, vẽ bằng `EmptyState`, biểu tượng `personOutline` |
| `PersonalBadges.tsx` | Các nhãn của P12, vẽ bằng `IonBadge`: "Yêu thích" và "Đã thả tim" màu `primary`, "Tôi đăng" màu `light`. Biểu tượng `star`, `heart` ẩn với trình đọc màn hình |
| `useRemoveFromPersonal.ts` | Trả hàm gỡ một quán; chỉ `PersonalViewProvider` gọi. Chi tiết ở dưới bảng |

**`useRemoveFromPersonal`:** một mutation dùng cho cả gỡ và hoàn tác, `networkMode: 'always'`, nhận id, tên, giá trị trước, giá trị sau (ngôi sao và số đếm), loại thao tác. Gỡ: giá trị sau là không sao, số đếm 0.

1. Bấm "Hoàn tác" mà trong bộ nhớ tạm quán đã có sao hoặc số đếm lớn hơn 0 thì dừng, chỉ báo theo P17.
2. Bắt đầu: huỷ lượt tải danh sách đang dở, ghi ngay giá trị sau vào bộ nhớ tạm của danh sách và của quán (`applyPlacePatch`).
3. Lưu xong: **ghi lại giá trị sau một lần nữa** như `useSetFavorite`, để lượt tải chen vào giữa chừng không làm quán vừa gỡ hiện lại; rồi cho tải lại danh sách (đánh dấu cũ `QUERY_KEYS.places`), vì lượt tải bị huỷ ở bước 2 có thể đang mang thay đổi khác về. Báo theo P16 hoặc P17.
4. Lỗi: trả lại giá trị trước của đúng hai trường đó, rồi báo lỗi đỏ bằng `toUserMessage`. Không tải lại, vì thường là do mất mạng.
5. Các hàm báo đặt ở phần cài đặt của mutation, không đặt ở lời gọi.
6. Thông báo: đóng cái đang mở rồi mới hiện cái mới. Các lần đóng–mở xếp hàng, lần sau chờ lần trước xong, để hai lần gỡ lưu xong cùng lúc không mở hai thông báo.

### 3.3 Dữ liệu quán (`features/places/`, `features/swipe/`)

| File | Việc |
|---|---|
| `places/types.ts` | `Place` thêm `likeCount: number`: số lượt thả tim còn tính, về 0 khi gỡ khỏi Cá nhân. Sửa docstring của `Place`: 6 trường riêng, mặc định số đếm 0. Kiểu mới `PersonalLinks` = `favoritedAt` và `likeCount` của `Place` |
| `places/placeRepository.ts` | Thêm `like_count` vào kiểu dòng riêng, danh sách cột đọc, giá trị mặc định (0), `mapPlaceColumns`. `PersonalStatePatch` thêm `likeCount`; `upsertPersonalState` gửi `like_count` khi có |
| `places/placeService.ts` | Thêm `savePersonalLinks(placeId, links)`: báo `OfflineError` khi mất mạng, rồi ghi `favoritedAt` và `likeCount` của người đang đăng nhập |
| `places/placeCache.ts` | Thay `withInterestDelta` bằng `withCounts(place, change)`: cộng `change.score` vào điểm và `change.likes` vào số đếm, số đếm thấp nhất là 0. Thêm `withPersonalLinks(place, links)`: đặt ngôi sao và số đếm, dùng khi gỡ và hoàn tác gỡ |
| `swipe/swipeQueries.ts` | Lượt thả tim đổi điểm +1, số đếm +1; lượt bỏ qua đổi điểm −1, số đếm 0; hoàn tác thì đổi dấu cả hai. Phải tách hai số vì "bỏ qua" và "hoàn tác thả tim" đều trừ 1 điểm nhưng khác nhau ở số đếm. Lúc bắt đầu nhớ số đếm **thực sự** đã đổi bao nhiêu (đang 0 mà trừ thì là 0); lỗi thì cộng ngược điểm và đúng lượng đó, không trả về ảnh chụp cũ, để hai lượt chồng nhau cùng lỗi vẫn ra đúng. Sửa docstring |
| `places/placeFilters.ts` | Bỏ `favoritesOnly` khỏi tiêu chí, phần lọc và docstring |
| `app/queryClient.ts` | `SAVED_DATA_VERSION` thành `0.17.0` (P25) |

### 3.4 Các trang

| File | Việc |
|---|---|
| `app/App.tsx` | Thêm `PersonalViewProvider` trong `PlaceScopeProvider`, bọc `FacetFilterProvider`. Xoá route `/favorites`. Sửa docstring |
| `place-scope/LocationBar.tsx`, `placeScope.css` | Nhận thêm `end` (không bắt buộc): phần đứng ở mép phải. Nút khu vực và `end` chung một hàng, nút khu vực co lại được; dòng nhắc vị trí vẫn nằm hàng dưới. Thanh khu vực không biết gì về Cá nhân |
| `home/HomeHeader.tsx`, `home/home.css` | Thay nút tim bằng `PersonalViewChip`; bỏ kiểu `.wtg-home-icon-button`. `LocationBar` của trang chủ không có `end` |
| `home/HomePage.tsx` | Khu vực và quán bốc tính trên `useViewedPlaces`. Bảng thông tin vẫn tìm trong mọi quán. Chỗ thẻ đầu tiên: có quán bốc thì như cũ; không có quán cá nhân nào thì `NoPersonalCard`; còn lại `EmptyAreaCard` |
| `home/NoPersonalCard.tsx` (mới) | Nội dung P20 trong khung của `EmptyAreaCard` (cùng lớp kiểu) |
| `home/EmptyAreaCard.tsx` | Thêm `PersonalViewHint` ở cuối |
| `places/PlaceListPage.tsx` | `LocationBar` có `end` là `PersonalViewChip`; bỏ `favoritesOnly`; sửa docstring |
| `places/PlaceListContent.tsx` | Lọc từ `useViewedPlaces`; bỏ `favoritesOnly`. `hasAnyPlace` vẫn tính trên mọi quán |
| `places/PlaceListBody.tsx` | Đang bật thì truyền nhãn cho thẻ, và truyền `removePlace` khi `canRemove` và kết nối đang tốt (`useConnection`). Không có quán khớp: bật và không lọc gì thêm thì `NoPersonalPlaces`; các trường hợp khác như cũ, thêm `PersonalViewHint` bên dưới. Danh sách theo khu vực mà không có quán khớp ở trong (kể cả khi còn quán "Chưa rõ"): thêm `PersonalViewHint` ngay sau `FartherPlaces`, trước dòng "… quán chưa có vị trí". Đang gõ tìm mà có kết quả, kể cả chỉ có quán "Chưa rõ", thì không thêm |
| `places/PlaceCard.tsx`, `theme/global.css` | Nhận thêm `marks` và `onRemove`, đều không bắt buộc. Khung thẻ bên ngoài; phần bấm mở quán và nút "Gỡ" nằm cạnh nhau bên trong, không lồng nhau, để trình đọc màn hình và bàn phím dùng được cả hai. Nút có tên đọc "Gỡ ‹tên quán› khỏi Cá nhân". Không truyền hai thứ này thì thẻ trông y như cũ |
| `nearby/NearbyPage.tsx` | `LocationBar` có `end`; ghim và phần dưới bản đồ tính trên `useViewedPlaces`. Quán đang mở vẫn tìm trong mọi quán |
| `nearby/mapPanel.ts` | Đầu vào thêm `isPersonal` và `viewedCount` (số quán theo lựa chọn, chưa xét nhóm và bộ lọc). Bật mà `viewedCount` là 0: câu "Chưa có quán cá nhân nào." đứng sau kiểm "chưa có địa điểm nào" và trước "đang tìm vị trí". Loại `message` và `places` thêm `offersAll`: đúng khi đang bật, kho có quán và không có ghim nào, tính cả ghim mờ |
| `nearby/NearbyMapPanel.tsx`, `nearby.css` | `offersAll` thì thêm `PersonalViewHint` ở cuối |
| `swipe/SwipePage.tsx` | `LocationBar` có `end`; bộ thẻ tính trên `useViewedPlaces`, còn `placesById` vẫn là mọi quán. Khoá bộ lọc thêm lựa chọn Cá nhân, nên bật tắt là có bộ thẻ mới và quên quán đã xem ở vùng hẹp. Lý do trống thêm `no-personal`, xét ngay sau `no-places`: đang bật và `useViewedPlaces` trả danh sách rỗng, chưa xét nhóm, bộ lọc, khu vực. Danh sách đó không rỗng thì `no-area`, `no-match` tính như cũ. Chấp nhận: bỏ sao một thẻ "Chưa rõ" khi đang bật thì thẻ ở lại nhưng mất chữ "Chưa rõ" |
| `swipe/swipeDeck.ts`, `swipe/SwipeEmptyState.tsx`, `swipe/swipe.css` | Thêm lý do `no-personal` → `NoPersonalPlaces`. `no-area`, `no-match` và cả hai kiểu "Đã xem hết" (có và không có danh sách vừa thích) thêm `PersonalViewHint` ở cuối, sau `FartherPlaces`. Vùng trống (`.wtg-swipe-empty`) hiện không cuộn được nên trên máy thấp nút cuối bị cắt: cho cuộn khi nội dung cao hơn chỗ trống, vẫn ở giữa khi đủ chỗ và không che phần đầu |

### 3.5 Tài liệu và phiên bản

- `docs/SETUP.md`: thêm mục 18 cho migration này, ghi "chạy trước khi đưa bản web 0.17.0 lên" và file kiểm.
- `docs/UI-REDESIGN.md`: ghi chú ở U24 và U34 rằng từ web 0.17.0 không còn nút tim và trang Yêu thích riêng; chỗ nút tim là nút "Cá nhân", quán có sao xem trong đó.
- Phiên bản web 0.17.0: `web/package.json` dòng 3, `web/package-lock.json` dòng 3 và 9.

### 3.6 Sửa sau GATE 2 (web 0.17.1)

| File | Đổi |
|---|---|
| `theme/global.css` | Ngay sau `.wtg-page`: thêm lớp `.wtg-page--above-fab` có `padding-bottom: 82px`, kèm ghi chú vì sao là số này (P27) |
| `features/places/PlaceListContent.tsx` | Khung ngoài dùng `className="wtg-page wtg-page--above-fab"`, bỏ `style={{ paddingBottom: 0 }}`; docstring thêm một câu về chỗ trống cuối trang |
| `features/place-scope/placeScope.css` | `.wtg-location-bar__label` thêm `line-height: 1.4` (P28) |
| `web/package.json`, `web/package-lock.json` | 0.17.1 |

Không đổi dữ liệu đọc về nên không đổi `SAVED_DATA_VERSION`; app lên 0.17.1 vẫn giữ quán đã lưu. Không đụng database. Không thêm test tự động: môi trường test không dựng bố cục thật, nên kiểm bằng K15–K17.

---

## 4. Test tự động

| # | File | Kiểm |
|---|---|---|
| M1 | `personalMarks.test.ts` | Bảng nhãn: tự đăng; tự đăng có sao; tự đăng có tim; tự đăng có cả hai; người khác có sao, có tim, có cả hai; người khác điểm cao nhưng số đếm 0; chưa đăng nhập |
| M2 | cùng file | `canRemove` cho từng trường hợp ở M1 |
| M3 | `personalViewStorage.test.ts` | Chưa có, giá trị lạ, bị chặn, ném lỗi đều là tắt; ghi rồi đọc lại; tắt thì xoá khoá; hai tài khoản không lẫn nhau |
| M4 | `PersonalViewProvider.test.tsx` | Lần đầu tắt; đã lưu thì bật ngay lần vẽ đầu; `toggle`, `showAll` có ghi; đổi tài khoản thì theo lựa chọn của tài khoản đó, đổi lại vẫn đúng; đăng xuất thì tắt và không ghi gì; gỡ từ hai chỗ dùng khác nhau thì chỉ còn một thông báo |
| M5 | `useViewedPlaces.test.tsx` | Tắt thì trả đúng mảng cũ; bật thì lọc đúng và giữ tham chiếu khi vẽ lại |
| M6 | `places/placeCache.test.ts` | `withCounts` cộng đúng hai số, số đếm không xuống dưới 0; `withPersonalLinks` chỉ đổi hai trường. Thay test của `withInterestDelta` |
| M7 | `places/placeRepository.test.ts` | Đọc `like_count`; chưa có dòng riêng thì 0 |
| M8 | `swipe/swipeQueries.test.tsx` | Bộ nhớ tạm sau khi thả tim, bỏ qua, ghi lỗi, hoàn tác, hoàn tác lỗi; theo đúng bảng mục 2.1; số đếm đang 0 mà hoàn tác một lượt thả tim bị lỗi thì vẫn 0; hai lượt thả tim chồng nhau cùng lỗi thì về đúng số ban đầu |
| M9 | `useRemoveFromPersonal.test.tsx` | Biến mất ngay; lưu xong mới báo; câu báo có và không có sao; "Hoàn tác" gửi đúng giá trị cũ; lỗi thì trả lại và báo đỏ; gỡ hai quán liền nhau, kể cả lưu xong cùng lúc, thì chỉ còn thông báo thứ hai; lượt tải mang dữ liệu cũ về giữa lúc đang ghi thì lưu xong vẫn đúng (cả gỡ và hoàn tác); lưu xong có tải lại danh sách, lỗi thì không; đã gắn sao lại rồi mới bấm "Hoàn tác" thì không gửi gì |
| M10 | `PersonalViewHint.test.tsx` | Tắt thì không hiện; bật thì có câu và nút; `NoPersonalPlaces` có nút gọi `showAll` |
| M11 | `places/PlaceCard.test.tsx` | Không truyền gì thêm: không có nhãn, không có nút "Gỡ". Có `onRemove`: nút không nằm trong phần bấm mở quán; bấm "Gỡ" không mở quán; bấm và phím Enter, dấu cách trên phần kia vẫn mở quán |
| M12 | `nearby/mapPanel.test.ts` | Bật mà không có quán cá nhân; bật mà bộ lọc không khớp; bật mà ngoài khu vực; bật mà chỉ còn ghim mờ thì không mời; tắt thì `offersAll` luôn sai; kho trống hoặc chưa có dữ liệu thì không mời "Xem toàn bộ" |
| M13 | `app/savedDataVersion.test.ts`, `app/queryClient.test.ts` | Thêm khoá `0.17.0` có `likeCount`, giữ nguyên khoá `0.16.0`; dấu lưu trên máy là `0.17.0` |
| M14 | `shared/components/ActionHint.test.tsx` | Có câu, có nút, bấm thì gọi hàm |
| M15 | `swipe/SwipeEmptyState.test.tsx` (mới) | `no-personal` hiện P20; `no-area`, `no-match`, hai kiểu "Đã xem hết" có câu của P21 khi bật và không có khi tắt; `no-places` không bao giờ có |

Trong `placeFilters.test.ts`: bỏ test "favoritesOnly chỉ giữ địa điểm đã Yêu thích"; giữ test ở dòng 79, đổi tên thành "không truyền categoryIds thì không lọc thêm". Tám file test có quán mẫu thêm `likeCount: 0`: `categoryRules`, `dailyPick`, `placeCache`, `placeFilters`, `placePayload`, `placeRepository` (phần dòng riêng), `placeSuggestions`, `placeShareText`.

---

## 5. Thứ tự triển khai và GATE

1. Viết migration, file kiểm. Claude chạy PHẦN TRƯỚC qua SSH để đối chiếu, nạp thử migration và chạy T1–T9 trong giao dịch ROLLBACK.
2. Viết code, test; chạy kiểm cục bộ.
3. **`[GATE 1: database]`** `[USER]` sao lưu trên laptop, rồi chạy trong Studio lần lượt ba file `1_phan_truoc.sql`, `2_migration.sql`, `3_phan_sau.sql` (Claude chuẩn bị sẵn, chép cả file, mỗi file bấm Run một lần), gửi kết quả. Claude đối chiếu. Sai thì dừng.
4. Kiểm trong trình duyệt, khổ 428 × 926. **Mọi lệnh ghi bị chặn** bằng cách thay hàm gọi mạng của trang trước khi thử: lệnh không tới máy chủ, trang nhận câu trả lời thành công giả đúng dạng, và lần đọc danh sách sau đó trả lại giá trị vừa ghi giả. Chỉ phép giả lập lỗi mới trả lỗi. Trường hợp cần quán có sao, có tim của người khác thì sửa câu trả lời trong bộ nhớ trình duyệt, thử xong thì tải lại dữ liệu thật.

   | # | Kiểm | Mong đợi |
   |---|---|---|
   | K1 | Trang chủ, bật và tắt. Trình duyệt thử không cho vị trí nên khu vực là "Cả nước" | Không còn nút tim; chỉ có một nút "Cá nhân"; thẻ "Quán ăn" từ 7 còn 6 quán. Giả lập để thẻ "Hôm nay thử quán này" đang là quán không thuộc Cá nhân: bật thì đổi sang quán cá nhân, tắt thì giữ quán vừa bốc |
   | K2 | Bật ở một trang, sang Tìm kiếm, nhóm, Gần tôi, Vuốt rồi quay về | Nút ở mọi trang cùng trạng thái; danh sách, ghim, bộ thẻ cùng đổi |
   | K3 | Bề ngang 428, 375, 320; tên khu vực dài; có dòng nhắc vị trí; có biểu tượng offline. Khổ thấp 375 × 667: trang Vuốt khi ngoài khu vực và khi đã xem hết | Không tràn, không che chữ; hàng khu vực vẫn cao 44 px; cuộn tới được nút "Xem toàn bộ" |
   | K4 | Tải lại trang khi đang bật | Vẫn bật, không chớp danh sách đầy đủ |
   | K5 | Nhãn với đủ trường hợp ở M1 | Đúng P13; tắt thì không có nhãn |
   | K6 | Gỡ quán có tim, quán có sao; "Hoàn tác"; giả lập lỗi; gỡ hai quán liền nhau; rời trang rồi bấm "Hoàn tác"; gỡ, gắn sao lại ở trang chi tiết rồi bấm "Hoàn tác" | Dữ liệu định gửi chỉ có người, quán, `like_count`, `favorited_at`; đúng P16–P18; gỡ ở Tìm kiếm rồi sang trang nhóm gỡ tiếp thì chỉ còn một thông báo; ngôi sao vừa gắn lại không mất |
   | K7 | Giả lập mất mạng, máy chủ nghỉ | Không có nút "Gỡ"; lọc và nhãn vẫn chạy |
   | K8 | Không có quán cá nhân nào (giả lập): trang chủ, Tìm kiếm, nhóm, Gần tôi bản đồ và danh sách, Vuốt | Đúng P20, bản đồ dùng bản ngắn; "Xem toàn bộ" tắt lọc ở mọi trang |
   | K9 | Có quán cá nhân nhưng ngoài khu vực; gõ tên quán của người khác; lọc không khớp; chỉ còn quán "Chưa rõ"; ở trang Vuốt chọn nhóm không có quán cá nhân; vuốt hết bộ thẻ | Đúng P21; nút "Bỏ lọc", "Tìm xa thêm" vẫn như cũ |
   | K10 | Vuốt khi bật: chỉ có quán cá nhân; bỏ sao thẻ đang xem; bật tắt giữa chừng; thả tim rồi về Tìm kiếm | Đúng P11; quán vừa thả tim có trong Cá nhân, hoàn tác thì mất |
   | K11 | Mở `#/favorites` | Về trang chủ |
   | K12 | Sáng, tối; bàn phím; tên cho trình đọc màn hình | Chữ trên nút (bật và tắt, ba bảng màu) và trên nhãn đạt tương phản 4,5; bấm được bằng phím; "Gỡ" là nút riêng |
   | K13 | Form thêm quán trùng với quán của người khác, khi đang bật; trang quản lý nhóm | Vẫn nhắc trùng; số quán vẫn là toàn bộ |
   | K14 | Kết thúc | Không lệnh ghi nào tới máy chủ, số dòng trong database không đổi, bản lưu trên máy không có dữ liệu giả |

5. `[USER]` commit, push. Claude kiểm ci, deploy-web, Pages 0.17.0.
6. **`[GATE 2]`** `[USER]` trên iPhone, laptop đang bật:
   1. Cài đặt ghi 0.17.0. Còn số cũ thì tắt hẳn app rồi mở lại.
   2. Trang chủ: không còn nút tim, có nút "Cá nhân". Bấm tên khu vực, chọn "Hiện tất cả quán". Bật "Cá nhân": thẻ "Quán ăn" bớt một quán.
   3. Vào Tìm kiếm: nút đang bật, quán có nhãn "Tôi đăng", không có "Xảo Ni Chân gà sốt thái".
   4. Tắt "Cá nhân", vào trang Vuốt. Gặp quán khác thì vuốt trái (bỏ qua, không làm quán đó mất khỏi Cá nhân), gặp "Xảo Ni Chân gà sốt thái" thì vuốt phải. Vào Tìm kiếm, bật "Cá nhân": quán đó có nhãn "Đã thả tim" và nút "Gỡ".
   5. Bấm "Gỡ", rồi "Hoàn tác": quán mất rồi hiện lại. Bấm "Gỡ" lần nữa: mất hẳn.
   6. Tắt "Cá nhân", mở quán đó, gắn sao, quay lại, bật "Cá nhân": quán vào lại với nhãn "Yêu thích". Bấm "Gỡ". Tắt "Cá nhân", mở quán đó: ngôi sao không còn sáng.
   7. Bật "Cá nhân", tắt hẳn app, mở lại: vẫn bật.
7. Claude ghi Kết quả, đánh dấu Y7 đã xong trong danh sách ý tưởng, `[USER]` commit và push phần tài liệu.

### 5.1 Sửa sau GATE 2 (web 0.17.1)

Kiểm trong trình duyệt, chặn mọi lệnh ghi như bước 4. Khổ 428 × 926, riêng K15 thêm 375 × 667 và 320 × 568.

| # | Kiểm | Mong đợi |
|---|---|---|
| K15 | Bật Cá nhân, khu vực "Nghệ An" để "Xảo Ni" nằm cuối: Tìm kiếm, nhóm "Quán ăn", danh sách Gần tôi (vị trí giả lập). Cuộn hết cỡ, **bấm bằng chuột vào giữa nút "Gỡ"**, rồi bấm "Hoàn tác" trên thông báo | Nút "Gỡ" không bị gì che; quán mất, thông báo hiện, "Hoàn tác" bấm được và quán trở lại |
| K16 | Cuộn hết cỡ khi: tắt Cá nhân; đang gõ tìm; có câu "… quán chưa có vị trí …" ở cuối; danh sách trống; mất mạng | Dòng hoặc nút cuối cùng không bị dấu "+" che; trang trống không thừa chỗ tới mức phải cuộn mới thấy nút |
| K17 | Tên khu vực "Cả Nghệ An", "Gần tôi · 3 km", tên dài ở bề ngang 320; trang chủ, Tìm kiếm, Gần tôi, Vuốt | Không cắt đuôi chữ; tên dài vẫn rút gọn bằng "…"; hàng khu vực vẫn cao 44 px |
| K18 | Kết thúc | Như K14 |

**`[GATE 3]`** `[USER]` trên iPhone, máy chủ đang bật:
1. Cài đặt ghi 0.17.1. Còn số cũ thì tắt hẳn app rồi mở lại.
2. Tìm kiếm, bật "Cá nhân", khu vực "Cả Nghệ An" hoặc "Cả nước". Cuộn xuống hết: nút "Gỡ" của "Xảo Ni Chân gà sốt thái" nằm hẳn trên dấu "+".
3. Bấm "Gỡ": quán mất, thông báo hiện. Bấm "Hoàn tác" trong 5 giây: quán hiện lại với nhãn "Yêu thích".
4. Bấm "Gỡ" lần nữa, không hoàn tác: quán mất hẳn. Muốn giữ sao thì gắn lại ở trang chi tiết.

Claude đối chiếu nhật ký máy chủ: phải có đủ ba lệnh ghi của bước 3 và 4.

---

## 6. Rủi ro và cách xử lý

| Rủi ro | Cách xử lý |
|---|---|
| Migration lỗi giữa chừng | Một giao dịch: lỗi thì không đổi gì. Chạy thử trước GATE 1. Có bản sao lưu |
| Web mới lên trước database | Mọi trang có quán sẽ lỗi vì thiếu cột. Vì vậy GATE 1 đứng trước commit |
| Điện thoại còn web 0.16.2 | Vẫn chạy: bản cũ không đọc cột mới, database tự đếm |
| Web 0.17.0 có lỗi nặng | Quay lại bản web trước. Cột mới để lại không ảnh hưởng gì |
| Quên là đang bật Cá nhân rồi tưởng mất quán | Nút tô kín màu ở mọi trang; mọi chỗ trống đều có "Xem toàn bộ" |
| Cập nhật app đúng lúc laptop tắt | Chưa có quán để xem cho tới khi máy chủ chạy (P25). Nhắc ở bước GATE 2 |
| Bấm nhầm "Gỡ" | "Hoàn tác" 5 giây; sau đó thả tim hoặc gắn sao lại |
| Thả tim và gỡ cùng lúc trên hai máy | Số đếm không bao giờ âm; lần tải danh sách sau lấy lại số đúng của máy chủ |
| Thẻ quán đổi cấu trúc làm lệch giao diện | M11, và so ảnh trước sau ở K5 khi đang tắt |

---

## 7. Checklist

```
IMPLEMENTATION CHECKLIST:

DATABASE
1. Viết supabase/migrations/20261229000100_personal_likes.sql (mục 2.1).
2. Viết supabase/checks/20261229000100_verify.sql (mục 2.2).
3. Claude chạy PHẦN TRƯỚC, nạp thử migration kèm PHẦN SAU và T1–T9 qua SSH (ROLLBACK); tách ba file đánh số cho Studio. Sai thì sửa file rồi chạy lại.

CODE
4. shared/storage/localStore.ts; locationConsent.ts dùng lại (mục 3.1).
5. shared/components/ActionHint.tsx, actionHint.css (test M14); FartherPlaces.tsx, placeScope.css, home.css, nearby.css.
6. places/types.ts, placeRepository.ts, placeService.ts, placeCache.ts; swipe/swipeQueries.ts (test M6, M7, M8); thêm likeCount vào các quán mẫu trong test.
7. app/queryClient.ts, savedDataVersion.test.ts, queryClient.test.ts (test M13).
8. personal-view/personalMarks.ts, personalText.ts, personalViewStorage.ts (test M1–M3).
9. personal-view/useRemoveFromPersonal.ts (test M9).
10. personal-view/personalViewContext.ts, usePersonalView.ts, PersonalViewProvider.tsx, useViewedPlaces.ts (test M4, M5).
11. personal-view/PersonalViewChip.tsx, personalView.css, PersonalViewHint.tsx, NoPersonalPlaces.tsx, PersonalBadges.tsx (test M10).
12. place-scope/LocationBar.tsx, placeScope.css: phần end.
13. app/App.tsx: provider, bỏ route /favorites, docstring.
14. home/HomeHeader.tsx, HomePage.tsx, NoPersonalCard.tsx, EmptyAreaCard.tsx, home.css.
15. places/PlaceCard.tsx, theme/global.css (test M11).
16. places/placeFilters.ts, PlaceListPage.tsx, PlaceListContent.tsx, PlaceListBody.tsx; sửa placeFilters.test.ts (mục 4).
17. nearby/mapPanel.ts (test M12), NearbyMapPanel.tsx, NearbyPage.tsx.
18. swipe/swipeDeck.ts, SwipeEmptyState.tsx (test M15), swipe.css, SwipePage.tsx.
19. docs/SETUP.md, docs/UI-REDESIGN.md; phiên bản web 0.17.0 (mục 3.5).
20. Chạy song song lint, typecheck, test (chia hai phần), prettier --check trên file đã đổi; rồi build và check:size; kiểm file mới dùng LF. Sửa tới khi đạt.

TRIỂN KHAI
21. [GATE 1] [USER] Sao lưu; chạy ba file trong Studio, gửi kết quả. Claude đối chiếu, chạy lại PHẦN SAU qua SSH. Sai thì dừng, quay về PLAN.
22. Kiểm trong trình duyệt K1–K14, chặn mọi lệnh ghi; [USER] đăng nhập nếu cần. Sai so với kế hoạch thì sửa code; cần đổi kế hoạch thì quay về PLAN.
23. Claude git add các file của đợt này và docs/PLAN-Y7.md (không add docs/DESIGN-IDEAS-2026-12.md); [USER] commit và push.
24. Claude kiểm ci, deploy-web, Pages 0.17.0; đỏ thì dừng.
25. [GATE 2] [USER] Thử trên iPhone theo mục 5 bước 6. Sai thì quay về PLAN.
26. Claude ghi mục Kết quả, đánh dấu Y7 đã xong trong danh sách ý tưởng, git add docs/PLAN-Y7.md; [USER] commit và push.

SỬA SAU GATE 2 (web 0.17.1)
27. theme/global.css: lớp .wtg-page--above-fab; places/PlaceListContent.tsx dùng lớp này, bỏ paddingBottom: 0, sửa docstring (P27, mục 3.6).
28. place-scope/placeScope.css: line-height 1.4 cho .wtg-location-bar__label (P28).
29. Phiên bản 0.17.1 trong web/package.json và web/package-lock.json.
30. Chạy song song lint, typecheck, test, prettier --check trên file đã đổi; rồi build và check:size. Sửa tới khi đạt.
31. Kiểm trong trình duyệt K15–K18, chặn mọi lệnh ghi; dọn dẹp, tắt máy chủ thử. Sai so với kế hoạch thì quay về PLAN.
32. Claude git add các file đã đổi và docs/PLAN-Y7.md; [USER] commit và push.
33. Claude kiểm ci, deploy-web, Pages 0.17.1; đỏ thì dừng.
34. [GATE 3] [USER] Thử trên iPhone theo mục 5.1. Claude đối chiếu nhật ký máy chủ. Sai thì quay về PLAN.
35. Claude ghi kết quả 27–34 vào mục Kết quả, git add docs/PLAN-Y7.md; [USER] commit và push.
```

---

## Kết quả

**Kết quả kiểm (2026-12-29, web 0.17.0).**

- Mục 1–3: PHẦN TRƯỚC khớp; nạp thử migration, PHẦN SAU và T1–T9 đạt, tất cả kết thúc bằng ROLLBACK, dữ liệu thật không đổi.
- Mục 4–19: làm đúng mục 3 và 4. Ba lượt soát chéo code với kế hoạch không thấy chỗ lệch nào.
- Mục 20: prettier, typecheck, lint (0 lỗi, 1 cảnh báo có sẵn ở `PlaceFormPage.tsx`), vitest (874 test, trước đợt này là 807), build, check:size đều đạt; không file nào dùng CRLF.
- Mục 21, GATE 1: user sao lưu lúc 09:26, chạy ba file trong Studio. PHẦN TRƯỚC và PHẦN SAU khớp; Claude chạy lại PHẦN SAU qua SSH ra cùng số: 16 dòng dữ liệu riêng, 7 lượt thả tim, tổng `like_count` 7, lệch 0. GATE 1 đạt. **Migration đã chạy, không chạy lại.**
- Mục 22: K1–K14 đạt, chặn mọi lệnh ghi, database không đổi. Vị trí, mất mạng, lỗi ghi, sao và tim trên quán của người khác là giả lập. Tương phản thấp nhất trên nút là 4,70 (trang chủ, lúc bật); nhãn thấp nhất là 14,5.
- Mục 23–24: commit `8ce094a` (74 file); ci và deploy-web xanh; GitHub Pages phục vụ 0.17.0.
- Mục 25, GATE 2 trên iPhone: ngày 2026-12-29 user báo đạt, nhưng thử lại ngày 2027-01-02 thì **không đạt**: dấu "+" che nút "Gỡ" của quán cuối danh sách (mục 1.7). K3 và K12 đã bỏ sót chỗ này. Nhật ký máy chủ ngày 2026-12-29:
  - Có nhận: 12 lượt vuốt, 4 lần hoàn tác lượt vuốt, một lần gắn sao cho "Xảo Ni Chân gà sốt thái". Cơ chế đếm chạy đúng trên dữ liệu thật: lượt thả tim và tổng `like_count` cùng là 8, lệch 0.
  - Không thấy: lượt thả tim cho "Xảo Ni" (bước 4) và lệnh "Gỡ" nào (bước 5, 6). Quán này vẫn còn sao. Vậy "Gỡ" mới chạy với máy chủ giả lập (K6) và bằng lệnh SQL (T4–T6), chưa chạy thật từ app.

Sửa sau GATE 2 (web 0.17.1, 2027-01-02):

- Mục 27–29: làm đúng mục 1.7 và 3.6, không lệch.
- Mục 30: các bước như mục 20 đều đạt, vitest 874 test.
- Mục 31: K15–K18 đạt, chặn mọi lệnh ghi, database không đổi. K15 bấm chuột vào đúng toạ độ của nút ở Tìm kiếm, nhóm "Quán ăn" và danh sách Gần tôi: "Gỡ" và "Hoàn tác" đều chạy, thẻ cuối cách dấu "+" khoảng 16 px. Hai khổ nhỏ (375 × 667, 320 × 568) chỉ đo ở Tìm kiếm và Gần tôi, nút "Gỡ" không bị che.
- Mục 32–33: commit `83e6f1d` (6 file); ci và deploy-web xanh; GitHub Pages phục vụ 0.17.1.
- Mục 34, GATE 3 trên iPhone: user báo đạt. Nhật ký máy chủ có đủ ba lệnh ghi từ iPhone: "Gỡ" lúc 22:23:25, "Hoàn tác" lúc 22:23:26, "Gỡ" lúc 22:23:38. Sau đó "Xảo Ni" không còn sao, `like_count` 0. Vậy "Gỡ" và "Hoàn tác" đã chạy thật từ app.
- Chưa thử trên iPhone: thả tim một quán của người khác rồi thấy nhãn "Đã thả tim" trong Cá nhân (GATE 2 bước 4). Phần này đạt ở K10 (giả lập) và T1–T6.

**REVIEW (2027-01-02): `IMPLEMENTATION DEVIATES FROM PLAN`, 6 chỗ lệch nhỏ.** User chấp nhận hết.

1. `PlaceListBody.tsx`: danh sách Gần tôi, chưa có vị trí và không có quán cá nhân thì hiện câu về vị trí trước.
2. `placeCache.ts`: có thêm hàm phụ `getCachedPlace`.
3. `personalMarks.test.ts`: M2 thiếu hai trường hợp của `canRemove` (chưa đăng nhập; điểm cao mà số lượt thả tim bằng 0).
4. Phần "hai nơi gọi, một thông báo" của M4 nằm ở `useRemoveFromPersonal.test.tsx`.
5. Ghi chú chưa chính xác ở `PlaceListBody.tsx`, `swipeDeck.ts`, `SwipeEmptyState.tsx`.
6. K15 không đo trang nhóm ở hai khổ 375 × 667 và 320 × 568.

**Thấy khi kiểm, có từ trước Y7, đã sửa ở web 0.17.1 (P28).** Đuôi chữ "g", "p" ở tên khu vực trên thanh khu vực bị cắt khoảng 2 px (`.wtg-location-bar__label`: dòng cao 15 px và ẩn phần tràn). Bản 0.16.2 cũng vậy.
