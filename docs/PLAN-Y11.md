# KẾ HOẠCH Y11, ĐỢT ĐẦU: GIỜ MỞ CỬA, QUÁN VỪA THÍCH, GỬI QUÁN, QUÁN TRÙNG, LAPTOP TẮT

Ngày: 2026-12-27. Chế độ: **PLAN**. Chưa thực hiện cho tới khi user gõ `ENTER EXECUTE MODE`.

**Nguồn:** ý Y11 trong danh sách ý tưởng thiết kế, 5 mục user chọn cho đợt đầu. User đã chốt:
- U16: form thêm quán để sẵn "Chưa rõ giờ", có nút chọn giờ nhanh, chỉnh lại được. Sáng 06:00–10:00; Trưa và tối 10:00–21:00; Tối đến khuya 17:00–01:00; Cả ngày 07:00–22:00. Quán cũ giữ nguyên giờ, user tự rà lại.
- U1: danh sách quán vừa thích hiện khi vuốt hết thẻ và xem được giữa chừng; mỗi quán có nút "Chỉ đường".
- U7: gửi từng quán, hoặc gửi cả danh sách vừa thích trong một tin có đánh số. App không đếm phiếu. Không kèm ghi chú riêng.
- U15: nhắc "Có vẻ đã có quán này", không chặn.
- U24: nói rõ máy chủ đang nghỉ, vẫn cho xem quán đã lưu trên máy.

**Quy ước:**
- `[USER]` = bước chỉ user làm được. `[GATE]` = dừng, chờ kết quả. `P#` = mặc định, user duyệt cùng kế hoạch.
- User tự commit và push. Claude chỉ `git add` đúng file.
- Code theo skill `code-design-principles`: hàm thuần có test, dùng lại thứ đã có, không thêm thư viện.
- "Máy chủ" = Supabase trên laptop Ubuntu.

---

## 0. Phạm vi

### 0.1 Hai chặng

| Chặng | Web | Có gì |
|---|---|---|
| **A: chọn và gửi quán** | 0.15.0 | U16 giờ mở cửa, U1 quán vừa thích, U7 gửi quán |
| **B: dữ liệu và máy chủ** | 0.16.0 | U15 quán trùng, U24 laptop tắt |

Không chặng nào đụng database, nên không có bước Studio. Chặng B chỉ bắt đầu khi GATE A đạt.

### 0.2 Người dùng thấy gì khác

| Chỗ | Trước | Sau |
|---|---|---|
| Form thêm quán, mục giờ | Điền sẵn 08:00–22:00 cả tuần | Để sẵn "Chưa rõ giờ" |
| Mục giờ ở cả ba form | Chỉ có thanh kéo và bánh xe | Thêm 4 nút chọn nhanh, có ghi giờ trên nút |
| Trang Vuốt, dòng "Còn N địa điểm" | Chỉ có số thẻ còn lại | Thích ít nhất một quán thì có thêm "Đã thích 2 quán · Xem" |
| Trang Vuốt, khi hết thẻ | "Đã xem hết" và "Xem lại từ đầu" | Có thêm danh sách quán vừa thích, mỗi quán có "Chỉ đường", và nút "Gửi danh sách" |
| Sau mỗi lần vuốt | Dòng báo "+1 điểm hứng thú" che đầu trang | Không còn dòng này |
| Bảng thông tin nhanh, trang chi tiết | Không gửi được | Có nút "Gửi" |
| Form thêm quán, khung duyệt quán | (B) Không nhắc gì | (B) "Có vẻ đã có quán này" kèm tên quán, bấm để xem |
| Lưu lại sau khi lỗi mạng | (B) Có thể tạo hai quán giống nhau | (B) Bấm Lưu lại ngay trên form đó thì chỉ có một quán |
| Laptop tắt | (B) Chờ rất lâu, rồi báo "Đã có lỗi xảy ra" hoặc "Phiên đăng nhập đã hết hạn" | (B) Vài giây, chậm nhất 13 giây, là có dòng "Máy chủ đang nghỉ", vẫn xem được quán đã lưu; máy chủ chạy lại thì app tự kết nối |

### 0.3 Không có trong đợt này

| Việc | Lý do |
|---|---|
| Tự sửa giờ của quán cũ | User đã chọn tự rà. Đang có 6 quán ghi 08:00–22:00 cả tuần: Bánh Mì Chấm Hung Tubes, Cơm Niêu Ngọc Lâm, Hỷ Ký Mì Gia, OM Nướng - Ba Son, Phở khô Hồng, Xuyên Việt Quán |
| Lưu danh sách vừa thích sau khi rời trang Vuốt | Để dành cho "Cá nhân" (Y7) |
| Nút "Chốt luôn", "Chọn giúp"; đếm phiếu | User không chọn |
| Chọn tay quán nào được gửi | Chưa cần; gửi từng quán đã có |
| Gửi link mở thẳng vào app | Cần U8 trước (đăng nhập xong quay lại đúng link). Đợt này gửi link Google Maps |
| Nhắc trùng với quán người khác đang chờ duyệt | Danh sách quán trong app không có các quán đó, kể cả với quản lý. Hai người cùng gửi một quán: duyệt quán đầu xong, mở quán sau để duyệt thì có lời nhắc |
| Gộp hai quán trùng | Người quản lý từ chối hoặc xoá bớt như hiện nay |
| Tải trước ảnh để xem lúc laptop tắt | Ảnh đã xem vẫn hiện; ảnh chưa xem thì hiện biểu tượng như hiện nay |
| Giữ dữ liệu đã lưu qua lần đổi phiên bản web | Đổi phiên bản là app bỏ dữ liệu cũ, để tránh lệch cấu trúc. Vừa cập nhật app xong mà laptop tắt thì chưa có gì để xem. **Đã đưa vào làm sau GATE B lần 1, xem mục 1.7** |

### 0.4 Đã kiểm khi lập kế hoạch (2026-12-27, chỉ đọc)

| Việc | Kết quả |
|---|---|
| Quán đang có | 9 quán, đều có mã Google; chỉ 4 quán có vị trí. Không có hai quán nào trùng. Hai quán gần nhau nhất cách 460 m |
| Link Google Maps đã lưu | Dài 310–574 ký tự, quá dài cho một tin nhắn |
| Link ngắn `https://maps.google.com/?cid=<số>` tính từ mã Google | Mở thử một quán trong trình duyệt: ra đúng trang quán đó |
| Quán đã lưu trên máy | **Lỗi thật:** chỉ cần một lần tải lại bị lỗi là app thôi giữ danh sách quán trên máy, lần mở app sau không còn gì để xem. Cách sửa đã chạy thử và được: vẫn giữ bản đã tải trước đó |
| Số lần thử lại khi máy chủ không trả lời | Thư viện Supabase thử 4 lần, app thử lại 2 lần nữa: tới 12 lần. Không có hạn chờ nào |
| Phiên đăng nhập | Quá khoảng 1 giờ thì app phải xin lại quyền ở máy chủ. Máy chủ tắt thì app hiểu nhầm là hết phiên |
| Hỏi thử database bằng khoá công khai của app | Trả lời "không có quyền" sau khoảng 0,25 giây, 190 byte: đủ để biết máy chủ và database đang chạy |
| Gọi máy chủ khi chưa có quyền | Bị từ chối, không trả danh sách rỗng, nên không đè mất dữ liệu đã lưu |
| Mã Google đã lưu | Cả 9 quán: mã nằm ngay trong link đã lưu. Cột mã riêng có thể cũ, vì đổi sang link không có mã thì form giữ mã trước đó. Nên đợt này đọc mã từ link, không dùng cột này |
| Dán link rút gọn lúc laptop tắt | Nơi đọc link nằm ngoài laptop nhưng cần laptop để kiểm đăng nhập. Laptop tắt thì nó trả lỗi, app báo nhầm "Phiên đăng nhập đã hết hạn" |
| Lưu lại sau lỗi | Mỗi lần bấm Lưu app tạo một mã quán mới, nên có thể ra hai quán. Gửi lại cùng một mã thì database từ chối (trùng khoá `places_pkey`), và hàm sửa quán nhận quán chưa duyệt của chính người tạo |

---

## 1. Bảng mặc định

### 1.1 U16, giờ mở cửa (chặng A)

| # | Hạng mục | Mặc định |
|---|---|---|
| P1 | Form thêm quán | Giờ để trống, công tắc "Chưa rõ giờ" bật sẵn |
| P2 | Nút chọn nhanh | 4 nút ngay dưới công tắc, có ghi giờ: "Sáng 06:00–10:00", "Trưa và tối 10:00–21:00", "Tối đến khuya 17:00–01:00", "Cả ngày 07:00–22:00". Ghi giờ trên nút để không nhầm "Cả ngày" với "Mở 24h" |
| P3 | Bấm một nút | Tắt "Chưa rõ giờ" và điền giờ đó cho cả tuần. Đã có ngày khác giờ hoặc nghỉ thì các ngày đó giữ nguyên. Nút đang khớp với giờ chung thì có màu; bấm lại không đổi gì. (**P43–P46 thay phần chọn một nút**, từ web 0.15.1) |
| P4 | Nút hiện ở đâu | Cả ba form (thêm, sửa, đề xuất sửa), để rà quán cũ cho nhanh. Ở form sửa và đề xuất, giờ đang có không đổi cho tới khi bấm |
| P5 | Tự tắt "Chưa rõ giờ" mà không bấm nút nào | Khung ban đầu là 08:00–22:00 như hiện nay, hoặc giờ vừa nhập trước đó. Lúc này người dùng đã chủ động mở và thấy giờ trên màn hình |

### 1.2 U1, quán vừa thích (chặng A)

| # | Hạng mục | Mặc định |
|---|---|---|
| P6 | Danh sách tính từ lúc nào | Từ lúc mở trang Vuốt tới khi về trang chủ. Đổi bộ lọc, đổi nơi xem hoặc bấm "Tìm xa thêm" thì giữ nguyên. "Xem lại từ đầu" thì xoá. Mở một quán rồi quay lại thì vẫn còn |
| P7 | Quán nào có trong danh sách | Quán có lần vuốt gần nhất là thích. Hoàn tác, hoặc lưu lượt vuốt bị lỗi, thì quán rời danh sách. Quán đã bị xoá thì không hiện |
| P8 | Thứ tự | Thích trước đứng trước, để số thứ tự không nhảy khi thích thêm. Gặp lại một quán đã thích rồi thích lần nữa thì quán giữ chỗ cũ; bỏ qua thì rời danh sách |
| P9 | Dòng "Đã thích 2 quán · Xem" | Cùng hàng với "Còn N địa điểm", chỉ hiện khi có ít nhất 1 quán. Hiện cả khi khu vực hoặc bộ lọc không còn thẻ. Hàng này cao cố định 32 px để thẻ không nhảy; chồng thẻ thấp đi 18 px ở điện thoại màn hình ngắn, máy của user không đổi |
| P10 | Bấm "Xem" | Mở bảng trượt lên "Đã thích 2 quán". Mỗi dòng: số thứ tự, tên, giá và khoảng cách (thiếu thì bỏ), nút "Chỉ đường". Bấm vào tên thì đóng bảng này rồi mở bảng thông tin nhanh của quán |
| P11 | Hết thẻ | Có quán đã thích: tiêu đề "Đã xem hết", câu "Bạn đã thích 2 quán:", danh sách như ở P10, rồi "Gửi danh sách", "Xem lại từ đầu", "Tìm xa thêm" (nếu có). Không có biểu tượng lớn; cả khối này cuộn được, hàng nút vuốt ở dưới đứng yên và nút Hoàn tác vẫn bấm được. Chưa thích quán nào: như hiện nay |
| P12 | Dòng báo "+1 điểm hứng thú", "−1 điểm hứng thú" | Bỏ. Hướng vuốt đã có dấu trên thẻ, quán thích đã có dòng đếm. Điểm vẫn được ghi như cũ. Giữ dòng "Đã hoàn tác", các dòng về Yêu thích và mọi dòng báo lỗi |

### 1.3 U7, gửi quán (chặng A)

| # | Hạng mục | Mặc định |
|---|---|---|
| P13 | Chỗ có nút | Bảng thông tin nhanh (trang chủ, Vuốt, Gần tôi): nút "Gửi" cạnh "Xem đầy đủ". Trang chi tiết: biểu tượng chia sẻ ở góc trên, cạnh ngôi sao, hiện cả khi mất mạng. Danh sách vừa thích: "Gửi danh sách" |
| P14 | Tin một quán | Bốn dòng: tên; địa chỉ; "Giá: …"; link. Thiếu phần nào thì bỏ dòng đó. Không có ghi chú, sao, trạng thái, câu chuyện, tên người thêm |
| P15 | Tin nhiều quán | Dòng đầu "Đi quán nào? Trả lời bằng số nhé.", rồi mỗi quán một khối bắt đầu bằng "1. ", "2. "…, cách nhau một dòng trống. Danh sách chỉ có một quán thì gửi như P14 |
| P16 | Link trong tin | (1) Link đã lưu có mã Google: link ngắn `maps.google.com/?cid=…`. (2) Link đã lưu không có mã: chính link đó. (3) Không thì link theo vị trí. (4) Không có cả ba thì không có link: tìm theo tên dễ ra nhầm quán. Vì vậy quán chưa có vị trí nhưng có link Google Maps thì tin vẫn có link đúng |
| P17 | Quán không gửi được | Chờ duyệt, bị từ chối, đã xoá: không có nút "Gửi", và không vào tin nhiều quán. Danh sách có quán như vậy thì ghi thêm "Quán chưa duyệt không có trong tin nhắn." Không còn quán nào gửi được thì ẩn nút "Gửi danh sách", chỉ còn câu này |
| P18 | Giới hạn | Tối đa 10 quán một tin, lấy 10 quán đầu. Dài hơn thì ghi "Tin nhắn chỉ gồm 10 quán đầu." Số trên màn hình khớp số trong tin; quán không vào tin thì không có số |
| P19 | Cách gửi | Mở bảng chia sẻ của điện thoại. Người dùng tự đóng bảng thì không báo gì |
| P20 | Không có bảng chia sẻ, hoặc bảng lỗi | Chép vào bộ nhớ tạm và báo "Đã chép. Dán vào tin nhắn để gửi." Chép cũng không được thì báo "Không gửi được, hãy thử lại." |

### 1.4 U15, quán trùng (chặng B)

| # | Hạng mục | Mặc định |
|---|---|---|
| P21 | Coi là giống khi | Một trong ba: (a) link của hai quán có cùng mã Google, kể cả khi ghi mã theo kiểu khác nhau; (b) tên gần giống và cách nhau không quá 200 m; (c) tên giống hệt, từ 2 từ trở lên, và ít nhất một bên chưa có vị trí |
| P22 | Tên gần giống | Bỏ dấu, hoa thường, dấu câu; "cafe" và "coffee" coi như "cà phê". Mọi từ của tên ngắn hơn đều có trong tên kia. Ví dụ "OM Nướng" và "OM Nướng - Ba Son" là giống; "Quán cơm gà" và "Quán cơm tấm" thì không |
| P23 | So với quán nào | Quán có trong danh sách của người đó: đã duyệt, và đang chờ duyệt của chính mình. Không tính quán bị từ chối và chính quán đang thêm hay đang duyệt |
| P24 | Khi thêm | Chỉ ở form thêm, ngay dưới mục Vị trí. Tiêu đề "Có vẻ đã có quán này", tối đa 3 quán, mỗi quán có tên và địa chỉ; cùng mã Google đứng trước, rồi tới gần nhất. Bấm một quán thì mở bảng thông tin nhanh, form không mất gì. Tự hiện và tự mất theo nội dung form. Không chặn, không hỏi lại lúc Lưu |
| P25 | Khi duyệt | Khung "Duyệt quán" ở trang chi tiết, khi người xem có quyền duyệt và quán đang chờ: cùng lời nhắc, đặt trên hai nút Duyệt và Từ chối |
| P26 | Lưu lại sau lỗi | Bấm Lưu lại trên cùng form không tạo quán thứ hai: quán đã được tạo từ lần trước thì app sửa quán đó cho khớp với form. Đóng form rồi mở lại thì tính là quán khác. Quản lý đã kịp duyệt quán đó thì giữ bản đã duyệt, chỉ lưu thêm phần riêng (trạng thái, sao, ghi chú), báo "Quán này đã được lưu và duyệt từ lần trước. Muốn đổi gì thì mở quán để đề xuất sửa." rồi về trang quán |
| P27 | Ảnh khi lưu lại | Ảnh trong form được tải lên lần nữa và thay ảnh của lần trước. File của lần trước còn trong lịch sử phiên bản và vẫn tính vào giới hạn 300 ảnh. Ảnh nào lần này tải lên bị lỗi thì quán không có ảnh đó và app báo "N ảnh không thêm được" như hiện nay; thêm lại ở form sửa. Hiếm gặp nên chấp nhận |

### 1.5 U24, laptop tắt (chặng B)

| # | Hạng mục | Mặc định |
|---|---|---|
| P28 | Ba tình trạng | "Bình thường", "Mất mạng" (điện thoại), "Máy chủ nghỉ" (laptop) |
| P29 | Cách phân biệt | Điện thoại báo không có mạng: "Mất mạng". Có mạng thì app hỏi máy chủ, chờ tối đa 8 giây. Máy chủ không đáp mà trang web của app vẫn tải được: "Máy chủ nghỉ". Cả hai đều không được: "Mất mạng". Máy chủ đáp nhưng chưa lấy lại được phiên đăng nhập: vẫn tính là "Máy chủ nghỉ" |
| P30 | Kiểm lúc nào | Khi mở app, khi quay lại app, khi điện thoại có mạng lại, khi một lần tải hoặc lưu không gọi được máy chủ. Đang không bình thường và app đang mở thì kiểm lại mỗi 30 giây |
| P31 | Máy chủ chạy lại | App tự tải lại dữ liệu và dòng báo tự mất. Phiên đăng nhập đã quá hạn thì dòng báo ở lại thêm tới khoảng 1 phút rưỡi, vì thư viện đăng nhập chờ 60 giây mới xin lại quyền; chờ xong mới tải lại để không báo nhầm "Bạn không có quyền" |
| P32 | Dòng báo | "Mất mạng": giữ câu "Đang offline — chỉ xem được". "Máy chủ nghỉ": "Máy chủ đang nghỉ. Chỉ xem được quán đã lưu trên máy này." Hiện ở trang chủ, các trang danh sách, Gần tôi, Vuốt, chi tiết và form. Trang chủ khi mất mạng vẫn chỉ có biểu tượng như đã chốt trước đây; biểu tượng này không hiện khi máy chủ nghỉ |
| P33 | Trang chưa có gì để xem | "Máy chủ đang nghỉ", "Máy này chưa lưu danh sách quán nào. App tự thử lại khi máy chủ chạy.", nút "Thử lại". Áp dụng cho trang chủ, Vuốt, danh sách và bản đồ. Trang danh sách hiện đang báo nhầm "Chưa có địa điểm nào" trong lúc tải và khi lỗi: sửa luôn |
| P34 | Giữ quán đã lưu | Tải lại bị lỗi thì vẫn giữ bản đã lưu trên máy (tối đa 7 ngày như hiện nay) |
| P35 | Hạn chờ | Chỉ cho việc đọc dữ liệu: 10 giây không có câu trả lời thì dừng và báo. Đã bắt đầu nhận dữ liệu thì không cắt. Không áp dụng cho lưu quán, tải ảnh lên, tải ảnh về, đăng nhập và xin lại phiên. Phần xin lại phiên có thể chờ lâu, nhưng việc kiểm ở P29 chạy riêng nên dòng báo vẫn hiện đúng lúc |
| P36 | Thử lại | Không gọi được máy chủ thì app không thử thêm 2 vòng nữa; việc kiểm ở P30 lo phần đó |
| P37 | Trang Vuốt | "Máy chủ nghỉ" thì khoá vuốt, như khi mất mạng, vì lượt vuốt không lưu được |
| P38 | Bấm Lưu trong form | Điện thoại báo không có mạng: nút Lưu bị khoá như hiện nay. Các trường hợp khác vẫn bấm được. App đang biết là không bình thường thì kiểm lại trước, trong lúc đó khoá nút và hiện "Đang kiểm tra máy chủ…" (tối đa 13 giây, thường dưới 1 giây). Vẫn không được thì báo "Máy chủ đang nghỉ, chưa lưu được. Cứ để trang này mở, khi máy chủ chạy lại thì bấm Lưu." và không tải ảnh lên. Có Wi-Fi mà không ra được Internet thì câu đầu là "Máy bạn đang mất mạng, chưa lưu được." Đang lưu dở thì không bao giờ tự cắt |
| P39 | Câu báo lỗi chung | "Không kết nối được máy chủ. Máy chủ có thể đang nghỉ, hãy thử lại sau ít phút." Thay cho "Đã có lỗi xảy ra" và "Phiên đăng nhập đã hết hạn" khi nguyên nhân là không gọi được máy chủ. Riêng dán link Google Maps rút gọn: "Máy chủ đang nghỉ, chưa đọc được link này." |
| P40 | Đăng nhập | Bấm "Tiếp tục với Google" thì kiểm máy chủ trước. Đang nghỉ thì báo ở trang đăng nhập: "Máy chủ đang nghỉ, hãy thử lại sau." Mất mạng: "Máy bạn đang mất mạng, hãy thử lại sau." Cả hai trường hợp đều không sang Google, để không rơi vào trang lỗi của trình duyệt |
| P41 | Bản đồ | Bản đồ lấy từ nơi khác nên vẫn chạy khi laptop tắt; trang Gần tôi không chuyển sang danh sách |
| P42 | Các nút khác | Nút ＋, ngôi sao, nút sửa, duyệt giữ như hiện nay: chỉ ẩn hoặc khoá khi điện thoại báo mất mạng. Máy chủ nghỉ mà bấm thì có câu báo của P39 |

### 1.6 Sửa sau GATE A: chọn nhiều nút giờ (web 0.15.1)

GATE A đạt ngày 2026-12-27. User muốn chọn được nhiều khung giờ cùng lúc, vì P3 chỉ cho chọn một trong bốn nút. Bốn khung có đoạn chồng nhau, mà app không cho lưu các khung chồng nhau trong một ngày, nên chọn nhiều thì phải gộp giờ.

| # | Hạng mục | Mặc định |
|---|---|---|
| P43 | Chọn nhiều nút | Bấm nút chưa có màu thì thêm khung đó, bấm nút đang có màu thì bỏ. Bốn nút kết hợp tự do. Hai khung chồng hoặc nối nhau thì gộp thành một, tách rời thì giữ thành hai khung. Áp dụng cho giờ chung, ngày khác giờ và ngày nghỉ giữ nguyên như P3 |
| P44 | Bỏ nút cuối cùng | Về "Chưa rõ giờ". Ngày khác giờ, ngày nghỉ đã nhập được nhớ lại khi bấm nút khác hoặc tắt công tắc |
| P45 | Giờ đang có không khớp với nút nào (quán cũ 08:00–22:00, "Mở 24h", giờ đã chỉnh tay) | Không nút nào có màu. Bấm một nút thì thay giờ đang có, như P3, để rà quán cũ chỉ cần một lần bấm. Vì vậy muốn chỉnh tay thì chọn đủ nút trước, chỉnh sau |
| P46 | Mở form của quán có giờ đúng bằng một cách kết hợp | Các nút đó tự có màu. Có nhiều cách ra cùng một giờ thì lấy cách ít nút nhất, bằng nhau thì theo thứ tự nút trên form |

Giờ nhận được khi chọn nhiều nút:

| Chọn | Giờ |
|---|---|
| Sáng + Trưa và tối | 06:00–21:00 |
| Sáng + Tối đến khuya | 06:00–10:00 và 17:00–01:00 |
| Trưa và tối + Tối đến khuya | 10:00–01:00 |
| Sáng + Trưa và tối + Tối đến khuya | 06:00–01:00 |
| Cả ngày + Sáng | 06:00–22:00 |
| Cả ngày + Tối đến khuya | 07:00–01:00 |
| Cả ngày + Sáng + Tối đến khuya | 06:00–01:00 |
| Cả ngày + Trưa và tối | 07:00–22:00, không đổi vì "Trưa và tối" nằm trong "Cả ngày"; cả hai nút vẫn có màu |

### 1.7 Sửa sau GATE B: giữ quán đã lưu khi app lên phiên bản mới (web 0.16.1)

GATE B lần 1 (2026-12-28) không đạt ở bước 4: dòng "Máy chủ đang nghỉ" hiện đúng nhưng app ghi "Máy này chưa lưu danh sách quán nào".

Nguyên nhân: từ bản đầu tiên, dữ liệu lưu trên máy được đánh dấu bằng phiên bản app (`buster: __APP_VERSION__`, `App.tsx`). Khác phiên bản thì lần mở app đầu tiên xoá hết dữ liệu cũ, rồi mới tải lại. App tự cập nhật từ GitHub Pages kể cả khi laptop tắt, nên cập nhật đúng lúc đó là mất danh sách. Đã tái hiện trên máy Windows lúc laptop tắt thật: dữ liệu mang dấu 0.15.1 thì ra đúng màn hình trên; mang dấu 0.16.0 thì đủ 9 quán, kể cả khi phiên đăng nhập đã quá hạn và khi mở lại lần nữa.

Mục 0.3 đã ghi giới hạn này và để ngoài đợt. GATE B cho thấy nó làm hỏng đúng việc U24 muốn có, và app cập nhật thường xuyên nên sẽ còn gặp lại.

Dấu này có lý do: dữ liệu cũ thiếu trường mới có thể làm app hỏng khi vẽ. Nhưng trong 25 phiên bản chỉ khoảng 7 bản đổi trường của dữ liệu đã lưu, lần cuối là 0.13.0.

| # | Hạng mục | Mặc định |
|---|---|---|
| P47 | Dấu của dữ liệu đã lưu | Một hằng số riêng, chỉ đổi khi dữ liệu lưu trên máy đổi trường hoặc đổi kiểu, không đổi theo phiên bản app. Giá trị đầu tiên là `0.16.0`, để máy đang ở 0.16.0 lên 0.16.1 không mất dữ liệu |
| P48 | Máy đang ở bản 0.15.1 trở về trước | Lên 0.16.1 thì mất danh sách đã lưu thêm một lần cuối, có lại khi mở app lúc máy chủ chạy. Bản sau này có đổi trường cũng vậy; khi đó kế hoạch của bản ấy phải ghi rõ |
| P49 | Quên đổi dấu khi thêm trường | Test SV1 nhắc: thêm, bớt, đổi tên trường của dữ liệu đã lưu thì typecheck và test đỏ cho tới khi ghi danh sách trường mới dưới một dấu mới. Không được sửa chuỗi của dấu cũ; câu báo lỗi và chú thích của test nói rõ điều này. Test không bắt được trường giữ tên nhưng đổi kiểu; phần này ghi ở chú thích của hằng số |

### 1.8 Sửa sau REVIEW (web 0.16.2)

REVIEW (2026-12-28) thấy 12 chỗ lệch chưa ghi (danh sách ở mục Kết quả). User chọn sửa lệch 1–4, các chỗ còn lại để nguyên.

| # | Hạng mục | Mặc định |
|---|---|---|
| P50 | Tải lỗi mà máy chủ vẫn chạy (lệch 1) | Một lần tải quá 10 giây hoặc bị lỗi 502, 504, app kiểm máy chủ thấy vẫn bình thường: app tự tải lại phần bị lỗi ngay. Vẫn lỗi thì mỗi phần cứ 30 giây tải lại một lần, chỉ khi app đang hiện, tới khi được. Trang đang hiện dữ liệu cũ thì vẫn hiện dữ liệu cũ trong lúc đó. Trang chưa có gì để xem thì hiện vòng quay hoặc "Đang tải…", lỗi nữa mới hiện lại câu báo và nút "Thử lại". P36 không đổi: vẫn không thử thêm trong cùng một lần tải, để lúc máy chủ nghỉ thì báo sớm |
| P51 | Mở quán chưa lưu trên máy lúc mất mạng hoặc máy chủ nghỉ (lệch 2) | Trang chi tiết, trang sửa và trang đề xuất sửa có dòng báo của P32 ở đầu trang. Bên dưới ghi "Quán này chưa lưu trên máy này", kèm "Có mạng lại thì app tự tải." hoặc "Máy chủ chạy lại thì app tự tải."; máy chủ nghỉ thì có thêm nút "Thử lại". Báo ngay, không chờ lần tải đang dở. Trang sửa và trang đề xuất sửa có thêm nút "Thử lại" khi tải lỗi, như trang chi tiết |
| P52 | Bảng "Đã thích N quán" hết quán khi đang mở (lệch 3) | Bảng tự đóng. Câu báo lỗi lưu lượt vuốt vẫn hiện như cũ. Còn ít nhất một quán thì bảng vẫn mở |
| P53 | Bấm "Gửi" lần nữa khi bảng chia sẻ đang mở (lệch 4) | Trong 3 giây từ lần bấm trước mà bảng chưa đóng thì bỏ qua: không chép, không báo gì. Bảng đã đóng thì bấm lại là gửi ngay. Quá 3 giây thì làm như P20, để máy nào không báo lại là bảng đã đóng thì nút "Gửi" vẫn dùng được |

Cách sửa P50 đã chạy thử ngoài repo với các file thật: lỗi một lần thì có dữ liệu ngay sau lần kiểm; lỗi liên tục 5 phút thì mỗi phần tải 11–12 lần; lúc máy chủ nghỉ hoặc app ẩn thì không tải thêm; các test có sẵn của `ConnectionProvider` vẫn đạt.

---

## 2. Database

Không có thay đổi. Không có bước nào trong Studio.

---

## 3. Thiết kế code

Đường dẫn tính từ `web/src/`.

### 3.1 U16 (chặng A)

| File | Việc |
|---|---|
| `features/opening-hours/hourPresets.ts` (mới) | `HOUR_PRESETS`: 4 nút của P2 (`id`, `name`, `range`). Hàm thuần `presetLabel(preset)` ghép tên với `formatRanges`; `matchingPresetId(ranges)` trả nút khớp đúng một khung, không có thì `null` |
| `features/opening-hours/OpeningHoursEditor.tsx` | Dưới công tắc, trên phần giờ: hàng `ToggleChip` xuống dòng được, một chip cho mỗi nút. Bấm: `applyCommonRanges(value ?? tuần gần nhất, ngày đặc biệt, [khung của nút])` rồi gọi `onChange` (P3). Chip chọn khi `value` có và giờ chung khớp. Cập nhật docstring |
| `features/places/placeFormDefaults.ts` | `openingHours: null`; bỏ import `createDefaultWeek`; sửa docstring |
| `features/opening-hours/openingHours.ts` | Chỉ sửa docstring của `createDefaultWeek` và `DEFAULT_RANGE`: giờ ban đầu khi người dùng tự tắt "Chưa rõ giờ" (P5) |

### 3.2 U1 (chặng A)

| File | Việc |
|---|---|
| `features/swipe/swipeLog.ts` (mới) | Hàm thuần trên mảng `DeckEntry`: `addEntry(log, entry)` (trùng `eventId` thì trả nguyên), `removeEntry(log, eventId)`, `likedPlaceIds(log)`: đi từ đầu nhật ký, `like` thì thêm quán nếu chưa có, `skip` thì bỏ quán ra (P7, P8) |
| `features/swipe/useLikedPlaces.ts` (mới) | Hook giữ nhật ký lượt vuốt của lần mở trang (P6). Nhận `placesById`; trả `likedPlaces`, `recordSwipe(entry)`, `revertSwipe(eventId)`, `clear()` |
| `features/swipe/swipeQueries.ts` | `useRecordSwipe(onFailed)`, `useUndoSwipe(onUndone)`: gọi hai hàm này với `eventId` ngay trong `onError`, `onSuccess` của `useMutation`. Không gọi ở `mutate(…)`, vì bộ thẻ có thể đã bị dựng lại trong lúc đang ghi (đổi bộ lọc ngay sau khi vuốt), khi đó hàm truyền cho `mutate` không chạy |
| `features/swipe/useSwipeDeckController.ts` | Nhận thêm `onSwiped(entry)`, `onReverted(eventId)`. Gọi `onSwiped` cùng lúc với `applySwipe`; đưa `onReverted` cho hai hook trên. Bỏ `onSuccess` hiện dòng điểm (P12). Phần còn lại giữ nguyên |
| `features/swipe/LikedPlaceList.tsx` (mới) | Danh sách P10, dùng ở cả bảng trượt lên và lúc hết thẻ. Props: `places`, `onOpenInfo(placeId)`. Mỗi dòng dùng `formatVndRange`, `usePlaceDistance`, `buildGoogleMapsLink`, `openMapsLink`. Cuối danh sách: nút "Gửi danh sách" và các câu của P17, P18, lấy từ `share/` (mục 3.3). Dòng là component con trong cùng file |
| `features/swipe/LikedPlacesSheet.tsx` (mới) | `IonModal` theo mẫu `FacetFilterSheet` (mốc 0, 0.6, 1; nút "Xong"), lớp `wtg-theme-swipe`. Bấm một quán: đóng xong bảng này rồi mới gọi `onOpenInfo` (P10) |
| `features/swipe/SwipeStatusLine.tsx` (mới) | Hàng P9: "Còn N địa điểm" (bỏ khi không có bộ thẻ) và nút "Đã thích N quán · Xem" (bỏ khi N = 0, hoặc khi danh sách đang hiện ngay bên dưới) |
| `features/swipe/SwipeDeckView.tsx` | Dùng `SwipeStatusLine` thay thẻ `p` hiện nay, cả ở nhánh trống; truyền danh sách đã thích xuống `SwipeEmptyState`; chuyển tiếp `onSwiped`, `onReverted` |
| `features/swipe/SwipeEmptyState.tsx` | `finished` có quán đã thích: hiện P11 bằng khối riêng, không dùng `EmptyState` (biểu tượng 48 px và lề 48 px làm danh sách hết chỗ trên máy nhỏ). Các trường hợp khác giữ nguyên |
| `features/swipe/SwipePage.tsx` | Gọi `useLikedPlaces`; giữ trạng thái mở bảng; `restart()` gọi thêm `clear()`; vẽ `LikedPlacesSheet` cạnh `PlaceInfoSheet` |
| `features/swipe/swipe.css` | Hàng trạng thái cao 32 px, vùng bấm của nút mở rộng thành 44 px mà không đẩy thẻ; chồng thẻ `clamp(262px, 44vh − 18px, 380px)`; phần hết thẻ có danh sách: `min-height: 0`, `overflow-y: auto`, bắt đầu từ trên |

Nhật ký nằm ở `SwipePage` chứ không ở bộ thẻ, vì bộ thẻ dựng lại từ đầu mỗi khi đổi bộ lọc hoặc khu vực.

### 3.3 U7 (chặng A)

| File | Việc |
|---|---|
| `features/maps-link/parseGoogleMapsUrl.ts` | Thêm hàm thuần `placeRefFromLink(url)`: mã Google trong một link, dùng lại `tryParseUrl` và `extractPlaceRef` đang có; link trống, sai, không có mã, link chỉ đường (`/maps/dir/`) hoặc có hai mã khác nhau thì `null`, vì mã đầu tiên có thể là nơi xuất phát. `extractPlaceRef` giữ nguyên |
| `features/maps-link/placeRef.ts` (mới) | Hàm thuần `googleCid(ref)`: `0x…:0x…` → nửa sau đổi sang số thập phân bằng `BigInt`; `cid:<số>` → số đó; dạng khác hoặc `null` → `null`. `isSameGooglePlace(a, b)`: cùng `cid`, hoặc hai mã giống hệt nhau (dùng ở chặng B) |
| `features/places/buildGoogleMapsLink.ts` | Tách `exactMapsLink(place)` (link đã lưu, rồi vị trí, không có thì `null`); `buildGoogleMapsLink` gọi hàm này rồi mới tìm theo tên. Kết quả như cũ |
| `features/share/placeShareText.ts` (mới) | Hàm thuần: `canSharePlace(place)` (P17), `sharedPlaces(places)` (bỏ quán không gửi được, lấy 10 quán đầu), `placeShareText(place)` (P14), `placeListShareText(places)` (P15), và link của P16: `googleCid(placeRefFromLink(link đã lưu))`, rồi `exactMapsLink`. `sharedPlaces` rỗng thì nơi gọi ẩn nút, không dựng tin. Kiểu đầu vào chỉ gồm các trường được gửi, nên ghi chú và sao không lọt vào được. Xuống dòng trong tên và địa chỉ đổi thành dấu cách |
| `shared/share/shareText.ts` (mới) | `shareText(text)` trả `'shared' \| 'copied' \| 'cancelled'`: có `navigator.share` thì gọi `navigator.share({ text })` ngay trong cú chạm; lỗi `AbortError` là `cancelled`; lỗi khác hoặc không có thì `navigator.clipboard.writeText`. Cả hai hỏng thì ném lỗi |
| `features/share/useSharePlaces.ts` (mới) | Hook trả hàm gửi một mảng quán: dựng tin, gọi `shareText`, hiện dòng báo của P20, ghi log `share_failed` khi lỗi |
| `features/places/PlaceInfoSheet.tsx`, `placeInfoSheet.css` | Nút "Gửi" có biểu tượng `shareOutline`, chỉ rộng bằng nội dung; hai nút kia chia phần còn lại |
| `features/places/PlaceDetailPage.tsx` | Nút biểu tượng ở đầu trang, tên cho trình đọc màn hình "Gửi quán cho bạn bè"; ngôi sao vẫn chỉ hiện khi có mạng |

Tin chỉ dùng trường `text`, link nằm trong chữ: gửi kèm trường `url` riêng thì vài app chỉ giữ link và bỏ chữ.

### 3.4 U15 (chặng B)

| File | Việc |
|---|---|
| `features/duplicates/similarPlaces.ts` (mới) | Hàm thuần `findSimilarPlaces(candidate, places)` theo P21–P24. `candidate`: `id`, `name`, `googleMapsUrl`, `latitude`, `longitude`. Mã Google của hai bên lấy bằng `placeRefFromLink`. Bỏ quán `rejected` (P23). Dùng `isSameGooglePlace`, `normalizeVi`, `locationOf`, `haversineMeters`. Hằng: 200 m, tối đa 3 quán |
| `features/duplicates/SimilarPlacesHint.tsx` (mới) | Lời nhắc và `PlaceInfoSheet` của nó (`theme="home"`). Nhận `candidate`; lấy quán từ `usePlaces()`; không có quán giống thì không vẽ gì. Có `role="status"` |
| `features/duplicates/NewPlaceDuplicateHint.tsx` (mới) | Đọc 4 trường của form bằng `useWatch`, thêm mã quán mới nhận từ form làm `id`, rồi đưa cho `SimilarPlacesHint`. Có `id` thì quán vừa được tạo ở lần lưu lỗi không bị nhắc là trùng với chính nó. Tách riêng để gõ tên không vẽ lại cả form |
| `features/places/PlaceFormPage.tsx` | Vẽ `NewPlaceDuplicateHint` dưới `PlaceFormLocation` khi `mode === 'create'`; giữ mã quán mới bằng `useState`, truyền vào `NewPlaceDuplicateHint` và `createPlace`, đổi mã sau khi lưu xong; kết quả có `keptApproved` thì hiện câu của P26 |
| `features/places/placeService.ts` | `createPlace(placeId, input, photos, onProgress)`: mã do nơi gọi đưa. Bước lưu gọi `saveNewPlaceRecord`; phần riêng (`upsertPersonalState`) luôn được ghi sau đó. `SavePlaceResult` thêm `keptApproved` (không bắt buộc) |
| `features/places/placeRepository.ts` | `saveNewPlaceRecord(placeId, payload)`: gọi `create_place`; lỗi `23505` có `places_pkey` trong thông báo thì gọi `update_place` với cùng dữ liệu. `update_place` trả `42501` nghĩa là quán đã được duyệt: trả `'kept_approved'`, không ném lỗi. Các trường hợp ghi được trả `'saved'`; lỗi khác ném tiếp |
| `features/places/placeQueries.ts` | `CreatePlaceVariables` thêm `placeId` |
| `features/review/PlaceReviewPanel.tsx` | `pending` và có quyền duyệt: vẽ `SimilarPlacesHint` trên hai nút (P25) |

### 3.5 U24 (chặng B)

| File | Việc |
|---|---|
| `lib/serverReachability.ts` (mới) | `isUnreachableStatus(status)`: 0, 502, 503, 504. Dùng chung cho hai file dưới |
| `lib/errors.ts` | Lớp `ServerUnreachableError` (mã `server_unreachable`) và câu P39 trong `toUserMessage` |
| `lib/supabaseResult.ts` | `unwrap`, `assertNoError` nhận thêm `status` (không bắt buộc) từ câu trả lời của supabase-js; mã thuộc nhóm trên thì ném `ServerUnreachableError`. Mã khác giữ như hiện nay |
| `lib/fetchWithReadDeadline.ts` (mới) | `createFetchWithReadDeadline(fetchImpl, restUrl, deadlineMs)`: chỉ với `GET`, `HEAD` tới `<supabase>/rest/v1/`, và khi lời gọi chưa có `signal` riêng. Quá hạn mà chưa có câu trả lời thì huỷ bằng `AbortController`, lỗi mang tên `AbortError` nên thư viện không thử lại. Có câu trả lời là bỏ đồng hồ (P35) |
| `features/roles/roleRepository.ts`, `users/userRepository.ts`, `photos/photoRepository.ts` | Bốn hàm chỉ đọc `my_role`, `list_users`, `list_user_labels`, `list_orphan_photo_paths` gọi bằng `GET` (tuỳ chọn `{ get: true }` của supabase-js) để cũng có hạn chờ. Cả bốn đều là `stable` trong database nên gọi được, không phải sửa database |
| `lib/supabaseClient.ts` | `global.fetch` = hàm trên, 10 giây. Hàm bọc gọi `fetch` của trang ngay lúc chạy, không giữ sẵn tham chiếu, để cách chặn lệnh ghi khi kiểm trong trình duyệt vẫn có tác dụng; `checkConnection` cũng vậy |
| `features/auth/authService.ts` | `getSupabaseAccessToken`, `getCurrentUserId` dùng chung một hàm lấy phiên: lỗi `AuthRetryableFetchError` thì ném `ServerUnreachableError`, không có phiên thì `AuthRequiredError` như cũ |
| `app/queryClient.ts` | `isRetryableError` trả `false` với `ServerUnreachableError` (P36); thêm hàm `shouldKeepQuery(query)`: còn dữ liệu là giữ (P34) |
| `app/App.tsx` | `persistOptions.dehydrateOptions.shouldDehydrateQuery = shouldKeepQuery`; bọc `ConnectionProvider` trong `AuthProvider`, ngoài `PlaceScopeProvider` |
| `features/connection/checkConnection.ts` (mới) | Kiểu `ConnectionStatus = 'online' \| 'offline' \| 'server_down'`. `checkConnection(deps)` theo P29. `deps`: `fetchImpl`, địa chỉ và khoá công khai của Supabase, địa chỉ file của trang web, hàm hỏi điện thoại có mạng không, hàm hỏi phiên có dùng được không. Bước 1: đọc `/rest/v1/categories?select=id&limit=1` bằng khoá công khai; mọi câu trả lời ngoài 502, 503, 504 (kể cả 401) nghĩa là máy chủ và database đang chạy. Không hỏi `/auth/v1/health`, vì phần đăng nhập có thể lên trước database. Bước 2: `getSession()`; `AuthRetryableFetchError` là `server_down`, chưa đăng nhập là bình thường. Hai bước dùng chung một hạn 8 giây. Bước 3, khi bước 1 không được: tải `${BASE_URL}favicon.ico?ping` (498 byte), hạn 5 giây, `cache: 'no-store'` để không lấy nhầm bản lưu sẵn của app hay của trình duyệt (GitHub Pages cho giữ 10 phút) |
| `features/connection/connectionContext.ts`, `ConnectionProvider.tsx`, `useConnection.ts` (mới) | Giữ tình trạng và `recheck()`. Nghe các sự kiện của P30, gồm lỗi `ServerUnreachableError` từ cả `QueryCache` (tải) và `MutationCache` (lưu, vuốt, sao, duyệt). Nhiều nơi cùng yêu cầu thì chỉ kiểm một lần. Chỉ khi chuyển từ không bình thường sang bình thường mới `invalidateQueries()` (P31). Nhận hàm kiểm qua prop để test |
| `features/connection/ConnectionBanner.tsx` (mới) | Thay `shared/components/OfflineBanner.tsx` (xoá): tự biết khi nào hiện, theo P32 |
| `features/connection/connectionText.ts` (mới) | Các câu của P32, P38, P39 (dán link), P40 theo tình trạng |
| `features/places/PlacesLoadState.tsx` (mới) | Gom phần "chưa có danh sách quán" đang chép ở `HomePage` và `SwipePage`: mất mạng, máy chủ nghỉ, đang tải, lỗi (P33) |
| `features/home/HomePage.tsx` | Dùng `PlacesLoadState`; hiện `ConnectionBanner` khi máy chủ nghỉ |
| `shared/components/OfflineIndicator.tsx`, `features/home/HomeHeader.tsx` | Chuyển vào `features/connection/`, chỉ hiện khi tình trạng là `offline`; `HomeHeader` đổi import |
| `features/swipe/SwipePage.tsx` | Dùng `PlacesLoadState`, `ConnectionBanner`; `isOnline` của bộ thẻ = tình trạng bình thường (P37) |
| `features/places/PlaceListContent.tsx`, `PlaceListPage.tsx` | Chưa có dữ liệu thì hiện `PlacesLoadState` thay cho danh sách; dùng `ConnectionBanner` |
| `features/nearby/mapPanel.ts`, `NearbyPage.tsx` | `mapPanelState` nhận tình trạng thay cho `isOnline`, thêm câu của P33 cho bản đồ; phần chọn bản đồ hay danh sách vẫn dựa vào mạng của điện thoại (P41); thay `OfflineBanner` bằng `ConnectionBanner` |
| `features/places/PlaceDetailPage.tsx` | `ConnectionBanner`; chưa có dữ liệu và lỗi là `ServerUnreachableError` thì ghi "Không tải được địa điểm" kèm câu P39 và "Thử lại", không ghi "có thể đã bị xoá" |
| `features/places/PlaceFormPage.tsx` | `ConnectionBanner` ở đầu nội dung; đầu `onSubmit`: tình trạng không bình thường thì `recheck()`, vẫn không được thì báo P38 và dừng. Trạng thái "đang kiểm" khoá nút Lưu và mở `IonLoading` với câu của P38, nên không bấm được hai lần |
| `features/maps-link/useMapsLinkErrorText.ts` (mới) | Hook trả hàm đổi lỗi đọc link thành câu báo: lỗi do chính link thì như cũ; lỗi khác thì `recheck()` rồi chọn câu P39 hoặc câu cũ. Dùng ở hai nơi đang báo lỗi này: `PasteMapsLinkButton.tsx`, `PlaceFormPage.tsx` (`handleMapsUrlBlur`) |
| `features/auth/LoginPage.tsx` | `recheck()` trước khi sang Google (P40) |

Mọi chỗ còn lại đang dùng `useOnlineStatus` giữ như cũ (P42): `AddPlaceFab`, `PlaceListBody`, `HomeDock`, ngôi sao và các nút sửa ở `PlaceDetailPage`, `PersonalStateSheet`, phần lần đi, Cài đặt, duyệt, lịch sử. Các trang này tự có câu lỗi mới nhờ `toUserMessage`.

### 3.6 P43–P46 (web 0.15.1)

| File | Việc |
|---|---|
| `features/opening-hours/hourPresets.ts` | Thêm kiểu `HourPresetId`. Hàm thuần `presetHours(ids)`: khung của các nút, xếp theo giờ mở, gộp khung chồng hoặc nối nhau; dùng `toMinuteInterval` (`openingHours.ts`), `minutesToTime` và `formatBarMinutes` (`hoursBar.ts`), không viết lại phép đổi giờ. Hàm thuần `selectedPresetIds(ranges, pressedIds)`: `presetHours(pressedIds)` bằng `ranges` thì trả `pressedIds`; không thì trả cách kết hợp ít nút nhất cho ra đúng `ranges` (P46); không có thì rỗng. So bằng `formatRanges`, như `weekSchedule.ts`, sau khi xếp một bản sao của `ranges` theo giờ mở: khung thêm tay có thể nằm ngược thứ tự; không đổi `value`. 15 cách kết hợp tính sẵn một lần trong một hằng số của module, xếp theo số nút rồi theo thứ tự nút. Xoá `matchingPresetId` |
| `features/opening-hours/OpeningHoursEditor.tsx` | State `pressedIds`, ban đầu rỗng: chỉ để biết người dùng đã bấm nút nào khi nhiều cách ra cùng một giờ; `value` vẫn là nguồn duy nhất về giờ. Các nút có màu = `selectedPresetIds(giờ chung, pressedIds)`, `value` là `null` thì rỗng. Bấm một nút: từ các nút đang có màu, thêm hoặc bỏ nút đó; ghi `pressedIds`; còn nút thì `onChange(applyCommonRanges(value ?? tuần gần nhất, ngày đặc biệt, presetHours(...)))`, hết nút thì `onChange(null)` (P44). `aria-label` của hàng nút: "Chọn giờ nhanh, chọn được nhiều". Cập nhật docstring |
| `docs/PLAN.md` | Dòng D18 thêm: từ web 0.15.1 có 4 nút chọn giờ nhanh, chọn được nhiều nút (P43 PLAN-Y11.md) |

### 3.7 P47–P49 (web 0.16.1)

| File | Việc |
|---|---|
| `app/queryClient.ts` | Thêm hằng số `SAVED_DATA_VERSION = '0.16.0'`, chú thích nói khi nào phải đổi (P47, P49) và đổi thành số phiên bản web đang làm. Thêm hàm `createPersistOptions()` trả `{ persister, maxAge, buster: SAVED_DATA_VERSION, dehydrateOptions: { shouldDehydrateQuery: shouldKeepQuery } }`; `PERSIST_MAX_AGE_MS` chuyển từ `App.tsx` sang. `createPersister` thôi `export` vì chỉ còn dùng trong file |
| `app/App.tsx` | `persistOptions={persistOptions}`, tạo một lần ở đầu file như `persister` hiện nay. Bỏ `__APP_VERSION__`, sửa phần chú thích về `buster` |
| `docs/PLAN.md` | Dòng "`App.tsx`: `PersistQueryClientProvider`…": `buster` = `SAVED_DATA_VERSION`, chỉ đổi khi dữ liệu đã lưu đổi trường (P47 PLAN-Y11.md). Các kế hoạch cũ giữ nguyên vì là lịch sử |

`__APP_VERSION__` vẫn dùng ở trang Cài đặt. Không đổi khoá IndexedDB, không đổi cách đăng xuất xoá dữ liệu.

### 3.8 P50–P53 (web 0.16.2)

| File | Việc |
|---|---|
| `connection/failedReadReloader.ts` (mới) | `createFailedReadReloader(queryClient)` trả `{ reload, cancel }` (P50). `reload()`: app đang ẩn thì thôi; tìm truy vấn `type: 'active'`, `fetchStatus: 'idle'`, `state.error` là `ServerUnreachableError`. Truy vấn chưa được tự tải lại trong 30 giây gần nhất thì ghi giờ (`WeakMap<Query, number>`) và gọi `queryClient.refetchQueries({ predicate }, { cancelRefetch: false })` một lần cho cả nhóm; còn truy vấn chưa tới hạn thì đặt một hẹn giờ gọi lại `reload()` đúng lúc truy vấn gần nhất tới hạn. Mỗi lần `reload()` xoá hẹn giờ cũ trước. `cancel()` xoá hẹn giờ. Khoảng 30 giây là hằng số trong file |
| `connection/ConnectionProvider.tsx` | Tạo bộ tải lại một lần bằng `useMemo` theo `queryClient`. Trong `runCheck`: vừa trở lại bình thường thì `invalidateQueries()` như cũ; vốn đang bình thường và kiểm vẫn bình thường thì `reloader.reload()`; không bình thường thì `reloader.cancel()`. Hàm dọn của `useEffect` gọi `reloader.cancel()`. Sửa chú thích đầu component: đang bình thường mà kiểm vẫn bình thường thì chỉ tải lại phần bị lỗi, mỗi phần cách nhau ít nhất 30 giây |
| `app/queryClient.ts` | Chỉ sửa chú thích của `isRetryableError`: `ConnectionProvider` tự kiểm rồi tải lại, cả khi máy chủ vẫn chạy (P36, P50) |
| `connection/connectionText.ts` | Thêm `UNSAVED_PLACE_TITLE` và `UNSAVED_PLACE_TEXT` (kiểu `ProblemText`) với các câu của P51 |
| `places/SinglePlaceLoadState.tsx` (mới) | Hiện thay cho một quán chưa có trên máy (P51). Props: `error: unknown` (`null` là đang tải), `onRetry: () => void`. Tự lấy `status`, `recheck` từ `useConnection()`. Bảng câu ở dưới |
| `places/PlaceDetailPage.tsx` | Gộp hai nhánh `isLoading` và `!place` thành một nhánh `!place`, vẫn trả `IonPage` ngay trong file này (P23 `PLAN-SELFHOST-2C.md`). `IonContent` bỏ lớp `ion-padding`, bên trong là `<ConnectionBanner />` rồi `<div className="ion-padding">`. Đang tải (`placeQuery.isPending`) hoặc lỗi là `ServerUnreachableError` thì vẽ `SinglePlaceLoadState` với `error={placeQuery.error}`, `onRetry` là `placeQuery.refetch()`; còn lại giữ "Không tìm thấy địa điểm". Bỏ `retryLoad` và `useConnection` vì hết dùng; `ServerUnreachableError`, `EmptyState`, `alertCircleOutline`, `toUserMessage` vẫn dùng |
| `places/PlaceFormMessagePage.tsx` | `IonContent` bỏ lớp `ion-padding`, bên trong là `<ConnectionBanner />` rồi `<div className="ion-padding">{children}</div>` |
| `places/PlaceFormPage.tsx` | Trong `renderBlockedMessage`, nhánh chưa nạp xong form: đã có dữ liệu quán thì "Đang tải…", chưa có thì `SinglePlaceLoadState` với lỗi và `refetch` của `existingPlaceQuery` |
| `swipe/LikedPlacesSheet.tsx` | `isOpen={isOpen && places.length > 0}` (P52). `SwipePage.tsx` không đổi: bảng đóng xong thì `onDidDismiss` đặt lại `isLikedOpen` như cũ. Trong khoảng 0,3 giây trượt xuống, bảng có thể kịp ghi số 0 |
| `shared/share/shareText.ts` | Biến của module giữ giờ mở bảng chia sẻ, đặt ngay trước `navigator.share`, xoá trong `finally`. Đầu hàm: biến còn giá trị và `Date.now()` trừ giờ đó nhỏ hơn 3000 thì trả `'cancelled'` (P53). Không dựa vào tên lỗi, vì iOS cũ và mới trả hai tên khác nhau. Sửa chú thích của `ShareOutcome`: `cancelled` gồm cả trường hợp bảng đang mở. `useSharePlaces.ts` không đổi |

`SinglePlaceLoadState` vẽ theo bảng này, xét từ trên xuống:

| Tình trạng | Lỗi | Hiện |
|---|---|---|
| Mất mạng | Đang tải, hoặc `ServerUnreachableError` | Biểu tượng `cloudOfflineOutline`, "Quán này chưa lưu trên máy này", "Có mạng lại thì app tự tải.", không có nút |
| Máy chủ nghỉ | Như trên | Như trên, câu "Máy chủ chạy lại thì app tự tải.", nút "Thử lại" gọi `recheck()` |
| Bất kỳ | Đang tải | "Đang tải…" như hiện nay |
| Bất kỳ | Có lỗi | Biểu tượng `alertCircleOutline`, "Không tải được địa điểm", câu của `toUserMessage(error)`, nút "Thử lại" gọi `onRetry` |

Không đổi trường nào của dữ liệu đã lưu, nên `SAVED_DATA_VERSION` giữ `0.16.0` và máy đang dùng 0.16.1 không mất dữ liệu.

---

## 4. Test tự động

### 4.1 Chặng A

| # | File test | Ca |
|---|---|---|
| H1 | `hourPresets.test.ts` | Đủ 4 nút, đúng giờ đã chốt, mỗi khung hợp lệ theo `validateWeek` |
| H2 | `hourPresets.test.ts` | Nhãn "Tối đến khuya 17:00–01:00"; `matchingPresetId`: khớp, lệch 5 phút, hai khung, rỗng, "Mở 24h" |
| H3 | `OpeningHoursEditor.test.tsx` (mới) | Đang chưa rõ, bấm "Sáng": cả 7 ngày 06:00–10:00. Có ngày nghỉ rồi bấm: ngày nghỉ giữ nguyên. Tắt công tắc mà không bấm nút: 08:00–22:00 |
| H4 | `placeFormDefaults.test.ts` (mới) | Form thêm có giờ `null`; form sửa giữ giờ của quán |
| H5 | `hourPresets.test.ts` (P43, thay H2) | `presetHours`: đủ 8 dòng của bảng ở mục 1.6; thứ tự bấm không ảnh hưởng; rỗng → rỗng; cả 15 cách kết hợp hợp lệ theo `validateWeek` |
| H6 | `hourPresets.test.ts` (P45, P46, thay H2) | `selectedPresetIds`: khớp một nút, khớp hai nút; `pressedIds` khớp thì giữ đúng các nút đã bấm (Cả ngày + Trưa và tối; Cả ngày + Sáng + Tối đến khuya); không khớp thì lấy cách ít nút nhất, 06:00–01:00 → Sáng, Trưa và tối, Tối đến khuya; hai khung nằm ngược thứ tự vẫn nhận ra; lệch 5 phút, rỗng, "Mở 24h", 08:00–22:00 → rỗng |
| H7 | `OpeningHoursEditor.test.tsx` (P43, P44) | Bấm Sáng rồi Tối đến khuya: hai khung, cả hai nút đang chọn (tìm chip bằng chữ, đọc `aria-pressed`: `'false'` là không chọn, khác `'false'` là chọn, vì `IonChip` ghi `true` thành chuỗi rỗng); bấm lại Sáng: còn 17:00–01:00; bấm lại nút cuối: `null`; có ngày nghỉ thì ngày nghỉ giữ nguyên, kể cả sau khi về `null` rồi bấm nút khác |
| H8 | `OpeningHoursEditor.test.tsx` (P43, P45, P46) | Quán 08:00–22:00: không nút nào có màu, bấm Sáng thì thay thành 06:00–10:00. Quán 10:00–01:00: Trưa và tối, Tối đến khuya có màu ngay. Cả ngày rồi Trưa và tối: giờ không đổi, cả hai nút có màu |
| V1 | `swipeLog.test.ts` (mới) | Thích, bỏ qua, thích: đúng hai quán, đúng thứ tự |
| V2 | `swipeLog.test.ts` | Gỡ lượt cuối thì quán rời danh sách; gỡ lượt "bỏ qua" sau một lượt "thích" cùng quán thì quán trở lại |
| V3 | `swipeLog.test.ts` | Thích A, B rồi thích lại A: vẫn là A, B, không lặp; thích rồi bỏ qua: không còn; bỏ qua rồi thích lại: đứng cuối. Trùng `eventId`: không đổi |
| V4 | `useLikedPlaces.test.tsx` (mới) | Quán bị xoá khỏi kho thì không còn; `clear()` về rỗng |
| V5 | `SwipeStatusLine.test.tsx` (mới) | 0 quán: không có nút. 2 quán: có nút, bấm gọi đúng hàm |
| V6 | `swipeQueries.test.tsx` (mới) | Component đã gỡ trong lúc đang ghi: ghi lỗi vẫn gọi `onFailed`; hoàn tác xong vẫn gọi `onUndone` |
| R1 | `placeRef.test.ts` (mới) | Ba mã thật: `…:0x157fd10f883d27db` → `1549186661479163867`; `…:0xf301d3afd6504a1a` → `17510509578361522714` (vượt số nguyên thường); `cid:123` → `123` |
| R2 | `placeRef.test.ts` | Mã `ChIJ…`, chuỗi lạ, `null` → `null`; so hai kiểu ghi của cùng một quán → giống |
| R3 | `parseGoogleMapsUrl.test.ts` | `placeRefFromLink`: link có mã, cả kiểu `!1s` và kiểu `ftid` → mã; link chỉ đường có hai mã, link chỉ có toạ độ, link rút gọn, chữ không phải link, `null` → `null` |
| S1 | `placeShareText.test.ts` (mới) | Đủ phần; thiếu địa chỉ; thiếu giá; chỉ có giá thấp nhất |
| S2 | `placeShareText.test.ts` | Link theo thứ tự P16, và không có link nào. Link đã lưu không có mã mà cột mã còn mã cũ → dùng link đã lưu |
| S3 | `placeShareText.test.ts` | Quán có ghi chú, sao, câu chuyện: không có phần nào trong tin |
| S4 | `placeShareText.test.ts` | Nhiều quán: dòng đầu, số, dòng trống; một quán thì như S1; 12 quán thì còn 10; quán chờ duyệt bị bỏ và số không bị hụt; toàn quán chờ duyệt thì `sharedPlaces` rỗng; địa chỉ có xuống dòng |
| S5 | `shareText.test.ts` (mới) | Có `navigator.share`: gọi đúng một lần với đúng chữ, không có `url`; người dùng đóng bảng → `cancelled`, không chép |
| S6 | `shareText.test.ts` | Không có `navigator.share`, hoặc lỗi khác → `copied`; chép cũng lỗi → ném lỗi |
| S7 | `buildGoogleMapsLink.test.ts` | Các ca cũ giữ nguyên; `exactMapsLink` không tìm theo tên |

### 4.2 Chặng B

| # | File test | Ca |
|---|---|---|
| D1 | `similarPlaces.test.ts` (mới) | Cùng mã Google, tên khác, cách 5 km → giống |
| D2 | `similarPlaces.test.ts` | Cặp tên thật: "OM Nướng" với "OM Nướng - Ba Son", "cafe trứng 3T" với "Cà Phê Trứng 3T", "Quán Xuyên Việt" với "Xuyên Việt Quán" cách 50 m → giống; "Quán cơm gà" với "Quán cơm tấm" cách 10 m → không |
| D3 | `similarPlaces.test.ts` | Ranh giới 200 m: 199 m có, 201 m không |
| D4 | `similarPlaces.test.ts` | Một bên không có vị trí: tên giống hệt → có; chỉ gần giống → không; tên một từ → không |
| D5 | `similarPlaces.test.ts` | Bỏ chính nó và quán bị từ chối; giữ quán đang chờ duyệt; tối đa 3; cùng mã đứng trước, rồi gần nhất; tên trống và không có mã → rỗng |
| D6 | `saveNewPlaceRecord.test.ts` (mới) | Tạo được → không gọi sửa; `23505` của `places_pkey` → gọi sửa với cùng mã và dữ liệu; sửa bị `42501` → `'kept_approved'`; `55000`, `23505` khác và lỗi khác → ném tiếp |
| D7 | `SimilarPlacesHint.test.tsx` (mới) | Không giống thì không vẽ gì; có thì hiện tên, bấm mở bảng thông tin; quán có đúng mã đang giữ thì không hiện |
| C1 | `checkConnection.test.ts` (mới) | Đủ các nhánh P29: điện thoại mất mạng (không gọi gì); 200; 401 là bình thường; 503 mà trang web tải được; máy chủ lỗi mà trang web cũng lỗi; máy chủ treo quá 8 giây; máy chủ tốt mà phiên trả `AuthRetryableFetchError`, hoặc treo tới hết hạn chung 8 giây; chưa đăng nhập. File thử được gọi với `cache: 'no-store'` |
| C2 | `ConnectionProvider.test.tsx` (mới, đồng hồ giả) | Kiểm khi mở, khi quay lại app, khi một truy vấn lỗi và khi một lần lưu lỗi vì máy chủ; mỗi 30 giây khi đang nghỉ, dừng khi bình thường và khi app ẩn; hai yêu cầu cùng lúc chỉ kiểm một lần |
| C3 | `ConnectionProvider.test.tsx` | Từ nghỉ về bình thường: tải lại dữ liệu đúng một lần. Đang bình thường mà kiểm lại vẫn bình thường: không tải lại, nên không lặp vô hạn |
| C4 | `ConnectionBanner.test.tsx` (mới) | Ba tình trạng, đúng câu |
| E1 | `supabaseResult.test.ts` | `status` 0, 502, 503, 504 → `ServerUnreachableError`; không có `status`, 400, 500 → như cũ |
| E2 | `errors.test.ts` | Câu P39 |
| E3 | `authService.test.ts` (mới) | Lỗi mạng khi xin lại phiên → `ServerUnreachableError`; không có phiên → `AuthRequiredError` |
| E4 | `useMapsLinkErrorText.test.tsx` (mới) | Link sai → câu cũ, không kiểm máy chủ; lỗi 401 khi máy chủ nghỉ → câu P39; lỗi 401 khi máy chủ tốt → câu cũ |
| E5 | `LoginPage.test.tsx` (mới) | Máy chủ nghỉ, mất mạng: không gọi `signInWithGoogle`, hiện đúng câu P40, nút bấm lại được. Bình thường: gọi đúng một lần |
| T1 | `fetchWithReadDeadline.test.ts` (mới, đồng hồ giả) | Đọc treo: huỷ ở 10 giây, lỗi tên `AbortError`. Có câu trả lời ở giây 9 rồi nhận dữ liệu tới giây 30: không huỷ |
| T2 | `fetchWithReadDeadline.test.ts` | `POST`, `PATCH`, `DELETE`, địa chỉ ảnh và đăng nhập, lời gọi có `signal` riêng: không bao giờ huỷ |
| T3 | `fetchWithReadDeadline.test.ts` | Thay `fetch` của trang sau khi đã tạo hàm bọc: hàm mới được gọi |
| Q1 | `queryClient.test.ts` (mới) | Tải tốt rồi tải lỗi: vẫn được ghi xuống máy, mở lại vẫn có. Lỗi từ đầu, chưa có dữ liệu: không ghi |
| Q2 | `queryClient.test.ts` | `ServerUnreachableError` không thử lại; lỗi khác vẫn thử lại 2 lần |
| N1 | `mapPanel.test.ts` | Các ca cũ đổi theo tham số mới; máy chủ nghỉ, chưa có dữ liệu → câu P33 có "Thử lại"; có dữ liệu → như thường |
| N2 | `PlacesLoadState.test.tsx` (mới) | Bốn trạng thái; máy chủ nghỉ thì báo ngay, không chờ tải xong |

### 4.3 P47–P49 (web 0.16.1)

| # | File | Kiểm |
|---|---|---|
| SV1 | `app/savedDataVersion.test.ts` (mới) | Danh sách trường của mọi kiểu được lưu, mỗi kiểu là một `Record<keyof T, true>` nên thiếu hoặc thừa trường là typecheck đỏ: `PlaceWithRelations`, `PhotoRef`, `TimeRange`, `Category`, `Tag`, `Visit`, `AppUser`, `PendingPlaceSummary`, `DeletedPlaceSummary`, `ProposalDetail`, `PlaceVersionDetail`, `PlacePayload`, `PlacePayloadPhoto`, `AuditLogEntry`; riêng `Weekday` là union nên dùng `Record<Weekday, true>`. Bản tóm tắt của đề xuất và phiên bản đã nằm trong kiểu chi tiết; `my-role` và `user-labels` không có trường. Test ghép tên kiểu và tên trường đã xếp thứ tự thành một chuỗi, rồi so với chuỗi đã ghi dưới khoá `SAVED_DATA_VERSION`; khoá chưa có hoặc chuỗi khác thì đỏ, kèm câu nhắc: đổi `SAVED_DATA_VERSION` và thêm khoá mới, không sửa chuỗi của khoá cũ |
| SV2 | `queryClient.test.ts` | Bộ nhớ giả thay `idb-keyval` (`vi.mock`). `vi.stubGlobal('__APP_VERSION__', '1.0.0')`, `createPersistOptions()`, `persistQueryClientSave`; đổi thành `'2.0.0'`, gọi lại `createPersistOptions()`, `persistQueryClientRestore` vào `QueryClient` mới → còn dữ liệu, chuỗi đã lưu có `buster` là `0.16.0`. Sửa `buster` trong chuỗi đã lưu thành `0.15.1` → bỏ, và bản lưu bị xoá |

### 4.4 P50–P53 (web 0.16.2)

| # | File | Kiểm |
|---|---|---|
| C5 | `connection/failedReadReloader.test.ts` (mới) | Đồng hồ giả, `createQueryClient()`, truy vấn đang có người dùng (`QueryObserver`). Lỗi `ServerUnreachableError` → gọi `reload()` thì tải lại ngay một lần; gọi `reload()` thêm lần nữa trong 30 giây thì không tải, đúng 30 giây thì tự tải. Hai truy vấn lỗi lệch giờ → truy vấn sau vẫn được tải ngay. Truy vấn đang tốt, đang tải, lỗi khác (`ApiError`), hoặc không ai dùng → không tải. App ẩn → không tải. `cancel()` → hẹn giờ không chạy |
| C6 | `ConnectionProvider.test.tsx` | Có một `useQuery` đang gắn trên trang; dùng `createQueryClient()` thay cho `new QueryClient()`, vì mặc định của thư viện tự thử lại 3 lần nên test sẽ đạt cả khi chưa có P50. Đang bình thường, tải lỗi `ServerUnreachableError` một lần rồi tốt → có dữ liệu mà không cần bấm gì, `invalidateQueries` không được gọi. Lỗi hai lần lúc bình thường (đã có hẹn giờ), rồi kiểm ra `server_down`, chạy thêm 60 giây → số lần tải không đổi; về bình thường thì tải lại. Các ca C2, C3 giữ nguyên |
| N3 | `places/SinglePlaceLoadState.test.tsx` (mới) | Từng dòng của bảng ở mục 3.8: đúng câu, đúng nút; "Thử lại" lúc máy chủ nghỉ gọi `recheck` và không gọi `onRetry`, lúc bình thường thì ngược lại; mất mạng mà lỗi là `ApiError` thì vẫn là "Không tải được địa điểm" |
| V7 | `swipe/LikedPlacesSheet.test.tsx` (mới) | Thay `IonModal` bằng thẻ thường chỉ ghi lại `isOpen` (như cách `OpeningHoursEditor.test.tsx` thay `IonToggle`), không vẽ phần bên trong. `isOpen` và có quán → mở; danh sách về rỗng → đóng; `isOpen` là `false` → đóng |
| S8 | `shareText.test.ts` | Lần gửi đầu chưa xong, gọi lần hai sau 1 giây → `cancelled`, `navigator.share` chỉ được gọi một lần, không chép. Lần đầu xong rồi (gửi được hoặc người dùng đóng) → gọi lại thì mở bảng mới. Lần đầu không bao giờ xong, gọi lại sau đúng 3000 ms → vẫn gọi `navigator.share` |

---

## 5. Thứ tự triển khai và GATE

### 5.1 Chặng A

1. Viết code, test; chạy kiểm cục bộ: lint, typecheck, test, prettier, build, check:size.
2. Kiểm trong trình duyệt, khổ 428 × 926. **Mọi lệnh ghi bị chặn** bằng cách thay hàm gọi mạng của trang ngay trước khi thử. Bảng chia sẻ được thay bằng hàm giả để đọc nội dung tin.

   | # | Kiểm | Mong đợi |
   |---|---|---|
   | K1 | Mở form thêm quán; bấm từng nút giờ; thêm một ngày nghỉ rồi bấm nút khác; bật lại "Chưa rõ giờ" rồi tắt | P1–P5; ngày nghỉ giữ nguyên |
   | K2 | Form sửa một quán 08:00–22:00; form đề xuất sửa | Giờ không đổi khi chưa bấm; nút không có màu; bấm thì đổi |
   | K3 | Lưu quán mới không đụng tới giờ; lưu sau khi bấm "Tối đến khuya" | Dữ liệu định gửi: `opening_hours` là `null`; 7 ngày 17:00–01:00 |
   | K4 | Vuốt: thích 0, 1, 2 quán; hoàn tác; ghi lượt bị lỗi (giả lập) | P7, P9, P12; thẻ không nhảy khi dòng "Đã thích" hiện ra; dòng lỗi vẫn hiện |
   | K5 | Thích 2 quán; đổi nhóm, đổi bộ lọc, đổi nơi xem, "Tìm xa thêm"; mở trang chi tiết rồi quay lại; "Xem lại từ đầu"; về trang chủ rồi vào lại | P6 |
   | K6 | Bấm "Xem": số, giá, khoảng cách; "Chỉ đường"; bấm tên quán; "Xem đầy đủ" | P10; không còn bảng nào nằm đè lên trang chi tiết |
   | K7 | Hết thẻ với 0, 2 và 12 quán đã thích | P11; 12 quán thì cuộn được, nút đều bấm được |
   | K8 | "Gửi" ở bảng thông tin nhanh (trang chủ, Vuốt, Gần tôi) và trang chi tiết | Tin đúng P14, P16; mở thử link của 3 quán, ra đúng quán |
   | K9 | "Gửi danh sách" với 1, 3, 12 quán, có quán chờ duyệt (giả lập) | P15, P17, P18; số trên màn hình khớp số trong tin |
   | K10 | Người dùng đóng bảng chia sẻ; không có bảng chia sẻ; chép bị từ chối | P19, P20 |
   | K11 | Khổ 375 × 667 và 390 × 844: trang Vuốt lúc còn thẻ và lúc hết thẻ có danh sách, bảng thông tin nhanh | Không nút nào bị che thêm so với 0.14.1 (đo trước và sau) |
   | K12 | Chế độ tối; bàn phím; tên cho trình đọc màn hình | Đọc được; nút có tên và trạng thái |

3. `[USER]` commit, push. Claude kiểm ci, deploy-web, Pages 0.15.0.
4. **`[GATE A]`** `[USER]` trên iPhone, trong app đã cài lên màn hình chính:
   1. Cài đặt ghi 0.15.0. Còn số cũ thì tắt hẳn app rồi mở lại.
   2. Thêm quán: mục giờ ghi "Chưa rõ giờ"; bấm "Tối đến khuya". Bấm Huỷ.
   3. Vuốt: thích 2 quán, bấm "Xem", bấm "Chỉ đường" ở một quán. Vuốt hết thẻ, xem danh sách.
   4. Gửi một quán qua Zalo và một danh sách qua Messenger. Mở link trên máy người nhận: ra đúng quán.
   5. App nào không có trong bảng chia sẻ, hoặc chỉ nhận link mà mất chữ, thì ghi lại tên app. Khi đó bấm "Sao chép" trong bảng chia sẻ rồi dán.

   Mục 5 không đạt ở một app thì vẫn tính GATE đạt, nếu cách "Sao chép" dùng được. Mất chữ ở cả Zalo và Messenger thì dừng, quay về PLAN.

### 5.1b Sửa sau GATE A (web 0.15.1)

1. Viết code, test; chạy kiểm cục bộ như mục 5.1, bước 1.
2. Kiểm trong trình duyệt, chặn mọi lệnh ghi:

   | # | Kiểm | Mong đợi |
   |---|---|---|
   | K27 | Form thêm: bấm lần lượt và bỏ từng nút, đủ 8 cách ở mục 1.6; bỏ nút cuối; thêm ngày nghỉ rồi bấm thêm nút; kéo thanh giờ sau khi chọn hai nút | P43–P45; thanh kéo và con số đúng giờ đã gộp |
   | K28 | Form sửa một quán 08:00–22:00, một quán có giờ lấy từ nút (giả lập); lưu với hai khung | P45, P46; `opening_hours` định gửi có đúng hai khung mỗi ngày |
   | K29 | Khổ 375 × 667 và 428 × 926, giao diện sáng và tối; bàn phím; tên cho trình đọc màn hình | Nút có màu nhìn rõ; Enter và phím cách bấm được; trạng thái chọn đọc như các hàng nút khác trong app |

3. `[USER]` commit, push. Claude kiểm ci, deploy-web, Pages 0.15.1.
4. `[USER]` thử trên iPhone: thêm quán, bấm "Sáng" rồi "Tối đến khuya", thấy hai khung giờ; bấm lại từng nút, về "Chưa rõ giờ"; bấm Huỷ. Việc này không chặn chặng B: Claude bắt đầu chặng B ngay sau bước 3, user báo lúc nào tiện, muộn nhất là ở GATE B.

### 5.2 Chặng B

5. Viết code, test; chạy kiểm cục bộ.
6. Kiểm trong trình duyệt như bước 2. Trước khi bấm Lưu lần đầu, gọi thử một lệnh ghi vô hại để chắc là nó bị chặn. Laptop tắt được giả lập bằng cách cho hàm gọi mạng của trang lỗi ngay, hoặc treo mãi, hoặc trả 502.

   | # | Kiểm | Mong đợi |
   |---|---|---|
   | K13 | Form thêm: dán link của quán đang có; gõ tay tên gần giống và chọn vị trí gần đó; đổi tên khác | P21–P24; lời nhắc tự hiện, tự mất |
   | K14 | Bấm quán trong lời nhắc, đóng bảng, "Xem đầy đủ" rồi quay lại | Form còn nguyên nội dung |
   | K15 | Bấm Lưu khi đang có lời nhắc | Lưu bình thường, không hỏi |
   | K16 | Trang chi tiết của một quán chờ duyệt (giả lập) giống một quán đang có | P25 |
   | K17 | Lưu quán mới có 1 ảnh: lần đầu trả lỗi mạng, bấm Lưu lại; lần hai trả `23505`. Làm lại với lệnh sửa trả `42501` | Hai lần gửi cùng một mã; sau đó gửi lệnh sửa, ảnh trong lệnh sửa là ảnh vừa tải lên lần hai (P27); về trang quán. Thêm quán tiếp theo có mã khác. Lần làm lại: câu báo của P26, phần riêng vẫn được gửi |
   | K18 | Có dữ liệu đã lưu, máy chủ lỗi ngay; máy chủ treo; trả 502 | Dòng báo hiện sau vài giây, chậm nhất 13 giây; quán vẫn xem được ở trang chủ, danh sách, Gần tôi, chi tiết |
   | K19 | Như K18, rồi đọc bộ nhớ máy của trang (IndexedDB) và tải lại app | Danh sách quán vẫn nằm trong bộ nhớ máy (P34). Mở lại app lúc máy chủ tắt thật thì kiểm ở GATE B, bước 4 |
   | K20 | Không có dữ liệu đã lưu, máy chủ lỗi | P33 ở trang chủ, Vuốt, Tìm kiếm, bản đồ; "Thử lại" chạy được |
   | K21 | Đang "Máy chủ nghỉ" thì cho máy chủ trả lời lại | Trong 30 giây dòng báo tự mất, dữ liệu mới về |
   | K22 | Mất mạng thật ở điện thoại (giả lập `navigator.onLine`), và có Wi-Fi mà không ra được Internet (mọi lời gọi đều lỗi) | "Đang offline", không ghi "Máy chủ đang nghỉ" |
   | K23 | Vuốt khi máy chủ nghỉ; Lưu form khi máy chủ nghỉ; đang lưu dở thì máy chủ treo 30 giây rồi trả lời | P37, P38; lúc đang kiểm bấm Lưu thêm không có tác dụng; không tự cắt, lưu xong bình thường. Dán link rút gọn: câu P39 |
   | K24 | Trang đăng nhập khi máy chủ nghỉ | Kiểm bằng test E5. Chỉ thử thật khi user đồng ý đăng xuất |
   | K24b | Trang Người dùng, tên người gửi, vai trò, dọn ảnh mồ côi sau khi đổi sang `GET` | Dữ liệu như 0.15.0 |
   | K25 | Dòng báo ở 375 px, chế độ tối, trình đọc màn hình | Đọc được, không che nút |
   | K26 | Chạy lại K4, K6, K8 | Như chặng A |

7. `[USER]` commit, push. Claude kiểm ci, deploy-web, Pages 0.16.0.
8. **`[GATE B]`** `[USER]` trên iPhone, có laptop Ubuntu ngay bên cạnh:
   1. Laptop đang chạy: mở app, Cài đặt ghi 0.16.0. Xem trang chủ và vài quán, để app lưu danh sách. Chờ khoảng 5 giây rồi tắt hẳn app.
   2. Thêm quán, dán link của một quán đang có: thấy "Có vẻ đã có quán này". Bấm Huỷ.
   3. Tắt laptop thật bằng `sudo poweroff`, báo Claude. Claude đo từ máy Windows xem máy chủ tắt thì trả lời thế nào, mất bao lâu.
   4. Mở app: có dòng "Máy chủ đang nghỉ", vẫn xem được quán. Vào Vuốt: không vuốt được. Tắt hẳn app rồi mở lần nữa: quán vẫn còn.
   5. Mở form thêm, điền đủ, bấm Lưu: báo máy chủ đang nghỉ. Để nguyên trang đó.
   6. Nếu tiện: để laptop tắt hơn 1 giờ rồi mở lại app. Phải thấy "Máy chủ đang nghỉ", không thấy "Phiên đăng nhập đã hết hạn".
   7. Bật laptop, chờ 3–5 phút: dòng báo tự mất. Còn form ở bước 5 thì bấm Huỷ, không lưu quán thử.
   8. Bật chế độ máy bay: "Đang offline". Tắt chế độ máy bay.

   Laptop từng mất Wi-Fi sau khi khởi động lại. Gặp lại thì tắt hẳn, rút sạc, giữ nút nguồn 40 giây, rồi bật lên.

### 5.2b Sửa sau GATE B lần 1 (web 0.16.1)

1. Khi laptop bật lại, Claude đọc nhật ký cổng vào của máy chủ (chỉ đọc) để đối chiếu nguyên nhân: từ lúc có bản 0.16.0 tới lúc tắt laptop, iPhone chưa tải danh sách quán bằng bản mới. Bản 0.16.0 gọi `my_role` bằng `GET`, bản cũ bằng `POST`, nên phân biệt được. Chỉ tính các dòng của iPhone (User-Agent), vì trình duyệt trên máy Windows cũng đã gọi bằng bản mới. iPhone đã tải được danh sách bằng bản mới trước lúc tắt laptop thì dừng, vì còn nguyên nhân khác.
2. Viết code, test; chạy kiểm cục bộ như mục 5.1, bước 1.
3. Kiểm trong trình duyệt, chặn mọi lệnh ghi:

   | # | Kiểm | Mong đợi |
   |---|---|---|
   | K30 | Dữ liệu trên máy mang dấu 0.16.0, app 0.16.1, máy chủ lỗi: mở app, tải lại hai lần | Lần nào cũng đủ quán, nhóm, bộ lọc |
   | K31 | Dữ liệu mang dấu 0.15.1, máy chủ lỗi; rồi cho máy chủ chạy lại | Câu P33; máy chủ chạy lại thì có quán và được lưu với dấu mới |
   | K32 | Bản đóng gói (`npm run build`) | Dấu là `0.16.0`, trang Cài đặt là 0.16.1 |

4. `[USER]` bật laptop, mở app (còn 0.16.0), thấy quán, chờ 5 giây, tắt hẳn app. Từ đây chưa mở app cho tới bước 6.
5. `[USER]` commit, push. Claude kiểm ci, deploy-web, Pages 0.16.1.
6. **`[GATE B, lần 2]`** `[USER]` tắt laptop bằng `sudo poweroff`, rồi trên iPhone:
   1. Mở app, chờ 20 giây (app tự tải bản mới), tắt hẳn app. Mở lại: Cài đặt ghi 0.16.1 và **vẫn còn quán**. Còn số cũ thì tắt, mở thêm một lần.
   2. Làm tiếp các bước 4–8 của mục 5.2, bước 8. Bước nào đã báo đạt ở lần 1 thì không phải làm lại.

### 5.2c Sửa sau REVIEW (web 0.16.2)

1. Viết code, test; chạy kiểm cục bộ như mục 5.1, bước 1.
2. Kiểm trong trình duyệt với máy chủ giả lập, khổ 428 × 926, chặn mọi lệnh ghi:

   | # | Kiểm | Mong đợi |
   |---|---|---|
   | K33 | Máy chưa lưu gì, lần tải danh sách quán đầu tiên bị 504, việc kiểm máy chủ vẫn tốt, lần tải sau tốt. Làm lại khi máy đã lưu 9 quán và lần tải sau có thêm một quán giả | Quán tự hiện, không phải bấm gì. Lần hai: quán giả tự có thêm |
   | K34 | Như K33 nhưng danh sách quán lỗi mãi trong 2 phút | "Không tải được dữ liệu" và nút "Thử lại", trong lúc đang tự tải lại thì là vòng quay; mỗi phần tải lại nhiều nhất một lần mỗi 30 giây, không tính lần tự bấm |
   | K35 | Mở trang chi tiết, trang sửa, trang đề xuất sửa của một quán chưa lưu trên máy: lúc mất mạng, lúc máy chủ nghỉ; rồi cho bình thường lại | Dòng báo ở đầu trang và câu của P51; bình thường lại thì quán tự hiện, không bị màn hình đen |
   | K36 | Như K35 nhưng quán đã lưu trên máy; và mở một mã quán không có thật lúc bình thường | Như 0.16.1: vẫn xem được, có dòng báo; mã không có thật thì "Không tìm thấy địa điểm" |
   | K37 | Vuốt: thích một quán, mở bảng, lượt thích bị lỗi; làm lại với hai quán mà chỉ một lượt lỗi | Bảng tự đóng, có câu báo lỗi, bấm vuốt tiếp được; lần hai bảng vẫn mở và còn một quán |
   | K38 | Bảng chia sẻ giả: bấm "Gửi" hai lần nhanh; đóng bảng rồi bấm lại | Chỉ mở một lần, không chép, không có câu "Đã chép"; bấm lại thì mở được |
   | K39 | Dòng báo và câu của P51 ở chế độ sáng, chế độ tối, khổ 375 × 667 | Đọc được, dòng báo sát hai mép màn hình như ở trang chi tiết bình thường |

3. `[USER]` commit, push. Claude kiểm ci, deploy-web, Pages 0.16.2.
4. `[USER]` thử trên iPhone, không chặn việc đóng đợt: mở một quán, bấm "Gửi" hai lần thật nhanh, đóng bảng chia sẻ rồi bấm "Gửi" lại. Mong đợi: không có câu "Đã chép", và lần bấm sau vẫn mở được bảng. Đây là chỗ duy nhất không thử được từ máy Windows.

---

## 6. Rủi ro và cách xử lý

| Rủi ro | Cách xử lý |
|---|---|
| Messenger hoặc Zalo trên iPhone không nhận chữ từ bảng chia sẻ | Chưa kiểm được từ máy Windows, nên có GATE A. Bảng chia sẻ của iPhone luôn có "Sao chép" |
| Google đổi cách mở link `cid` | Đây là dạng link chính Google trả về cho mỗi quán. Hỏng thì chỉ cần bỏ bước (1) của P16, còn link đã lưu |
| Mọi quán mới đều "Chưa rõ giờ" vì người thêm lười chọn | Nút nhanh giảm việc phải gõ. Quán chưa rõ vẫn hiện ở phần "Chưa rõ" khi lọc "Đang mở" |
| Nhắc trùng nhầm | Chỉ là lời nhắc. Ngưỡng 200 m chưa có dữ liệu thật để thử, vì chưa có hai quán nào gần nhau và gần giống tên; nằm ở một hằng số, đổi được sau |
| Lần lưu đầu thật ra đã thành công, rồi người dùng xoá form gõ quán khác và Lưu | Quán thứ hai sẽ đè lên quán đầu. Rất hiếm; bản đầu còn trong lịch sử phiên bản |
| Mạng yếu bị hiểu là máy chủ nghỉ | Phải chậm quá 8 giây mới tính. 30 giây kiểm lại một lần. Bấm Lưu thì kiểm lại ngay |
| Quán lưu lần đầu đã bị quản lý xoá trước khi bấm Lưu lại | App báo "Địa điểm đã thay đổi, hãy tải lại trang." như hiện nay; tải lại thì form có mã mới. Rất hiếm |
| Laptop vừa bật lại, phiên đã quá hạn, mở một trang quản lý chưa có dữ liệu | Trong tối đa 1 phút rưỡi trang đó có thể báo "Bạn không có quyền", dù dòng "Máy chủ đang nghỉ" vẫn còn. Dòng báo mất thì trang tự tải lại |
| Hỏi thăm máy chủ làm tốn dữ liệu 4G | Mỗi lần dưới 1 KB; chỉ lặp khi đang có dòng báo và app đang mở |
| Hạn chờ cắt mất lần tải chậm nhưng tốt | Chỉ tính tới lúc máy chủ bắt đầu trả lời; bình thường mất khoảng 0,2 giây |
| Tắt laptop thật thì cách lỗi khác với giả lập | GATE B đo thật. Lệch với thiết kế thì dừng, quay về PLAN |
| Sau này thêm trường mà quên đổi dấu, app gặp dữ liệu cũ thiếu trường | Test SV1 làm CI đỏ (P49). Đổi kiểu mà giữ tên trường thì phải tự nhớ, ghi ở chú thích |
| `PlaceFormPage.tsx` đang 765 dòng, vượt mức nên có | Chỉ thêm phần nối; phần mới nằm ở file riêng |
| Phải quay lại bản cũ | Hai chặng là hai commit riêng, chỉ đổi web. Quay lại một commit là đủ |
| Chỉnh giờ bằng tay rồi mới bấm thêm một nút (P45) | Giờ chỉnh tay bị thay, vì app không phân biệt được với giờ sai của quán cũ. Giờ mới hiện ngay trên thanh kéo nên người dùng thấy được; bấm Huỷ thì không lưu gì |
| Máy chủ chạy nhưng luôn trả lời chậm hơn 10 giây (P50) | Mỗi phần chỉ tải lại một lần mỗi 30 giây, lúc app đang hiện, nên không dồn thêm nhiều việc cho laptop |
| Lần tải lại danh sách quán vừa lỗi, người dùng bấm sao ngay sau đó (P50) | Thư viện coi danh sách là vừa cập nhật nên app thôi tự tải lại phần đó; lần mở trang hoặc quay lại app sau 30 giây thì tải như thường. Chấp nhận, vì dữ liệu cũ vẫn xem được |
| iPhone không báo lại là bảng chia sẻ đã đóng (P53) | Chỉ bỏ qua lần bấm trong 3 giây đầu; sau đó nút "Gửi" chạy như cũ |

---

## 7. Checklist

```
IMPLEMENTATION CHECKLIST:

CHẶNG A (web 0.15.0)
1. (P1–P5) opening-hours/hourPresets.ts (test H1, H2); OpeningHoursEditor.tsx (test H3); placeFormDefaults.ts (test H4); docstring openingHours.ts (mục 3.1).
2. (P16) maps-link/placeRef.ts (test R1, R2), parseGoogleMapsUrl.ts (test R3); places/buildGoogleMapsLink.ts (test S7).
3. (P14–P20) share/placeShareText.ts (test S1–S4); shared/share/shareText.ts (test S5, S6); share/useSharePlaces.ts (mục 3.3).
4. (P13) places/PlaceInfoSheet.tsx, placeInfoSheet.css, PlaceDetailPage.tsx.
5. (P6–P8) swipe/swipeLog.ts (test V1–V3); useLikedPlaces.ts (test V4).
6. (P9–P11) swipe/LikedPlaceList.tsx, LikedPlacesSheet.tsx, SwipeStatusLine.tsx (test V5).
7. (P6–P12) swipe/swipeQueries.ts (test V6), useSwipeDeckController.ts, SwipeDeckView.tsx, SwipeEmptyState.tsx, SwipePage.tsx, swipe.css (mục 3.2).
8. Tài liệu: docs/PLAN.md dòng D18 (giờ mặc định của quán mới), docs/UI-REDESIGN.md dòng U16 (thêm: từ web 0.15.0 không hiện dòng báo điểm).
9. Đổi phiên bản web 0.15.0 (package.json dòng 3, package-lock.json dòng 3 và 9).
10. Chạy song song lint, typecheck, test (chia hai phần), prettier --check trên file đã đổi; rồi build và check:size; kiểm file mới dùng LF. Sửa tới khi đạt.
11. Kiểm trong trình duyệt K1–K12, chặn mọi lệnh ghi; [USER] đăng nhập nếu cần. Sai so với kế hoạch thì sửa code; cần đổi kế hoạch thì quay về PLAN.
12. Claude git add các file của chặng A và docs/PLAN-Y11.md (không add docs/DESIGN-IDEAS-2026-12.md); [USER] commit và push.
13. Claude kiểm ci, deploy-web, Pages 0.15.0; đỏ thì dừng.
14. [GATE A] [USER] Kiểm trên iPhone (mục 5.1, bước 4). Không đạt thì dừng, không sang chặng B.

SỬA SAU GATE A (web 0.15.1)
14a. (P43, P45, P46) opening-hours/hourPresets.ts: presetHours, selectedPresetIds, bỏ matchingPresetId (test H5, H6 thay H2).
14b. (P43–P46) opening-hours/OpeningHoursEditor.tsx (test H3 giữ nguyên, thêm H7, H8).
14c. Tài liệu: docs/PLAN.md dòng D18. Đổi phiên bản web 0.15.1 (package.json dòng 3, package-lock.json dòng 3 và 9).
14d. Chạy lại mục 10.
14e. Kiểm trong trình duyệt K27–K29; không ghi dữ liệu.
14f. Claude git add các file của phần này và file kế hoạch; [USER] commit và push.
14g. Claude kiểm ci, deploy-web, Pages 0.15.1; đỏ thì dừng.
14h. [USER] Thử trên iPhone (mục 5.1b, bước 4); không chặn chặng B, báo muộn nhất ở GATE B.

CHẶNG B (web 0.16.0)
15. (P21–P23) duplicates/similarPlaces.ts (test D1–D5).
16. (P24, P25) duplicates/SimilarPlacesHint.tsx (test D7), NewPlaceDuplicateHint.tsx; review/PlaceReviewPanel.tsx.
17. (P26, P27) places/placeRepository.ts (test D6), placeService.ts, placeQueries.ts, PlaceFormPage.tsx.
18. (P35, P39) lib/serverReachability.ts, errors.ts (test E2), supabaseResult.ts (test E1), fetchWithReadDeadline.ts (test T1–T3), supabaseClient.ts; roles/roleRepository.ts, users/userRepository.ts, photos/photoRepository.ts gọi bằng GET.
19. (P34, P36, P39) auth/authService.ts (test E3); app/queryClient.ts (test Q1, Q2).
20. (P28–P31) connection/checkConnection.ts (test C1), connectionContext.ts, ConnectionProvider.tsx (test C2, C3), useConnection.ts; app/App.tsx.
21. (P32, P33) connection/connectionText.ts, ConnectionBanner.tsx (test C4), OfflineIndicator.tsx; places/PlacesLoadState.tsx (test N2); xoá shared/components/OfflineBanner.tsx và OfflineIndicator.tsx.
22. (P32, P33, P37, P41, P42) HomePage.tsx, HomeHeader.tsx, SwipePage.tsx, PlaceListContent.tsx, PlaceListPage.tsx, nearby/mapPanel.ts (test N1), NearbyPage.tsx, PlaceDetailPage.tsx.
23. (P32, P38–P40) PlaceFormPage.tsx, LoginPage.tsx (test E5); maps-link/useMapsLinkErrorText.ts (test E4), PasteMapsLinkButton.tsx.
24. Tài liệu: docs/SELFHOST.md dòng "Khi laptop tắt…" ở mục 12.
25. Đổi phiên bản web 0.16.0 (package.json dòng 3, package-lock.json dòng 3 và 9).
26. Chạy lại mục 10.
27. Kiểm trong trình duyệt K13–K26; không ghi dữ liệu.
28. Claude git add các file của chặng B và file này; [USER] commit và push.
29. Claude kiểm ci, deploy-web, Pages 0.16.0; đỏ thì dừng.
30. [GATE B] [USER] Tắt laptop thật và kiểm trên iPhone (mục 5.2, bước 8); Claude đo từ máy Windows. Không đạt thì dừng, quay về PLAN.

SỬA SAU GATE B LẦN 1 (web 0.16.1)
30a. Claude đọc nhật ký máy chủ khi laptop bật lại (mục 5.2b, bước 1). Không khớp nguyên nhân thì dừng, quay về PLAN.
30b. (P47, P48) app/queryClient.ts, App.tsx (test SV2); docs/PLAN.md dòng về buster.
30c. (P49) app/savedDataVersion.test.ts (test SV1).
30d. Đổi phiên bản web 0.16.1 (package.json dòng 3, package-lock.json dòng 3 và 9). Chạy lại mục 10.
30e. Kiểm trong trình duyệt K30–K32; không ghi dữ liệu lên máy chủ.
30f. Claude git add các file của phần này và file kế hoạch; [USER] mở app một lần khi laptop bật (mục 5.2b, bước 4), rồi commit và push.
30g. Claude kiểm ci, deploy-web, Pages 0.16.1; đỏ thì dừng.
30h. [GATE B, lần 2] [USER] Mục 5.2b, bước 6. Không đạt thì dừng, quay về PLAN.

31. Claude ghi mục Kết quả của file này; đánh dấu 5 mục đợt đầu của Y11 đã hoàn thành trong docs/DESIGN-IDEAS-2026-12.md (không git add file đó); git add docs/PLAN-Y11.md; [USER] commit, push. Claude cập nhật ghi nhớ.

SỬA SAU REVIEW (web 0.16.2)
32. (P50) connection/failedReadReloader.ts (test C5), ConnectionProvider.tsx (test C6); chú thích trong app/queryClient.ts.
33. (P51) connection/connectionText.ts; places/SinglePlaceLoadState.tsx (test N3), PlaceDetailPage.tsx, PlaceFormMessagePage.tsx, PlaceFormPage.tsx.
34. (P52) swipe/LikedPlacesSheet.tsx (test V7).
35. (P53) shared/share/shareText.ts (test S8).
36. Đổi phiên bản web 0.16.2 (package.json dòng 3, package-lock.json dòng 3 và 9).
37. Chạy lại mục 10.
38. Kiểm trong trình duyệt K33–K39 (mục 5.2c); không ghi dữ liệu.
39. Claude ghi kết quả 32–38 vào mục Kết quả; git add các file của phần này và file này; [USER] commit, push một lần.
40. Claude kiểm ci, deploy-web, Pages 0.16.2; đỏ thì dừng. Báo trong chat và cập nhật ghi nhớ. Đợt Y11 đầu tiên đóng.
41. [USER] Thử trên iPhone (mục 5.2c, bước 4); không chặn mục 40. Không đạt thì quay về PLAN.
```

---

## Kết quả

**Kết quả kiểm (2026-12-27 đến 2026-12-28).**

Chặng A (web 0.15.0):

- Mục 10: prettier, typecheck, lint (0 lỗi, 1 cảnh báo có sẵn ở `PlaceFormPage.tsx`), vitest (674 test), build, check:size đều đạt.
- Mục 11: K1–K12 đạt trong trình duyệt, chặn mọi lệnh ghi. Vị trí, 12 quán thêm và bảng chia sẻ là giả lập. Khi kiểm tìm ra hai lỗi, đã sửa trước khi commit: về trang chủ rồi mở lại Vuốt thì danh sách vừa thích còn nguyên (trái P6); tên quán trong danh sách bị cắt phần dưới của chữ.
- Mục 12–13: commit `cbc458b` (41 file); ci và deploy-web xanh; GitHub Pages phục vụ 0.15.0.
- Mục 14, GATE A trên iPhone: user báo đạt, đề nghị cho chọn nhiều khung giờ cùng lúc.

Sửa sau GATE A (web 0.15.1):

- Mục 14a–14c: làm đúng mục 1.6 và 3.6, không lệch.
- Mục 14d–14e: các bước như mục 10 đều đạt, vitest 693 test; K27–K29 đạt.
- Mục 14f–14g: commit `934b94c` (8 file); ci và deploy-web xanh; GitHub Pages phục vụ 0.15.1.

Chặng B (web 0.16.0):

- Mục 26: các bước như mục 10 đều đạt, vitest 782 test.
- Mục 27: K13–K26 đạt, trừ một chỗ của K18 ở "Khác với kế hoạch". Chặn mọi lệnh ghi, database không đổi.
- Mục 28–29: commit `2670a6f` (57 file); ci và deploy-web xanh; GitHub Pages phục vụ 0.16.0.
- Mục 30, GATE B lần 1 (2026-12-28): **không đạt**. Dòng "Máy chủ đang nghỉ" hiện đúng, nhưng app không còn quán đã lưu. Nguyên nhân và cách sửa ở mục 1.7.
- Đo từ máy Windows lúc laptop tắt: máy chủ không từ chối mà im lặng tới hết hạn chờ, cả 4 địa chỉ công khai lẫn đường Tailscale; trang web vẫn tải bình thường. Laptop bật lại thì tự vào mạng, máy chủ trả lời được trong chưa đầy một phút.

Sửa sau GATE B lần 1 (web 0.16.1):

- Mục 30a: nhật ký khớp nguyên nhân. Từ lúc có bản 0.16.0 tới lúc laptop tắt, iPhone không gửi yêu cầu nào tới máy chủ.
- Mục 30b–30d: làm đúng mục 3.7, không lệch. Các bước như mục 10 đều đạt, vitest 785 test. Cố ý làm sai ba kiểu (dấu theo phiên bản app; thêm trường mà không khai báo; khai báo mà không đổi dấu) đều bị typecheck hoặc test bắt.
- Mục 30e: K30–K32 đạt.
- Mục 30f–30g: commit `ed3b387` (8 file); ci và deploy-web xanh; GitHub Pages phục vụ 0.16.1.
- Kiểm thêm trước GATE B lần 2: lấy bản 0.16.0 và 0.16.1 thật từ GitHub Pages, chạy lần lượt trên máy Windows với máy chủ giả lập im lặng. Lên 0.16.1 rồi mở lại vẫn đủ 9 quán.
- Mục 30h, GATE B lần 2 trên iPhone, laptop tắt thật (2026-12-28): user báo bước 1–5 đúng hết: app lên 0.16.1 vẫn còn quán, có dòng báo, không vuốt được, mở lại vẫn còn quán, bấm Lưu thì báo máy chủ nghỉ và giữ form. Máy chủ ngừng khoảng 2 phút rưỡi trong lần thử này. Bật laptop lại, user báo bước 6–8 cũng đúng: dòng báo tự mất, dán link quán đã có thì thấy lời nhắc trùng, chọn hai nút giờ ra hai khung giờ (mục 14h), chế độ máy bay thì ghi "Đang offline". GATE B đạt.

Sửa sau REVIEW (web 0.16.2):

- Mục 32–36: làm đúng mục 3.8, không lệch. Cố ý làm sai hai kiểu ở P50 (không tải lại phần lỗi; không bỏ hẹn giờ khi máy chủ nghỉ) đều bị test C6 bắt.
- Mục 37: các bước như mục 10 đều đạt, vitest 807 test.
- Mục 38: K33–K39 đạt, chặn mọi lệnh ghi, database không đổi. K33: quán tự hiện khoảng 0,2 giây sau lần lỗi đầu. K34: danh sách lỗi mãi trong 2 phút thì được tải ở giây 1,5; 1,7; 31,7; 61,7; 91,7; 121,7.
- Soát chéo code với kế hoạch: ba lượt độc lập (từng câu của kế hoạch; tải lại lặp hoặc sót; các trang, bảng vừa thích, nút Gửi), không thấy chỗ lệch hay lỗi nào.
- Mở app thẳng vào trang của một quán đã lưu lúc mất mạng hoặc máy chủ nghỉ: câu "Quán này chưa lưu trên máy này" nháy khoảng 0,1 giây trong lúc app đọc dữ liệu đã lưu, rồi quán hiện ra. Bản 0.16.1 cũng nháy như vậy, khoảng 0,15 giây, với câu "Không tìm thấy địa điểm". Mở quán từ trong app thì không nháy. Chưa sửa.

**Khác với kế hoạch.**

- P29, K18: app đang mở sẵn mà laptop mới tắt, và máy chủ im lặng, thì dòng báo hiện sau khoảng 18 giây kể từ lần tải kế tiếp (10 giây hạn đọc cộng 8 giây kiểm); kế hoạch ghi chậm nhất 13 giây. Khi mở app hoặc quay lại app thì 8–9 giây. Đã báo user, không sửa.

**Lựa chọn nhỏ khi làm.**

- Link có mã Google rỗng (`…:0x0`) coi như không có mã.
- Danh sách vừa thích tự xoá mỗi lần mở trang Vuốt, bằng `useOnPageOpen`.
- Câu của P38 khi điện thoại mất mạng có thêm "khi có mạng lại thì bấm Lưu"; hộp báo có tiêu đề "Chưa lưu được". Câu của P26 hiện trong hộp báo có tiêu đề "Địa điểm mới".
- Tình trạng máy chủ được kiểm lại cả khi điện thoại báo mất mạng. Bấm "Thử lại" lúc máy chủ nghỉ thì app kiểm máy chủ trước.
- Lời nhắc quán trùng nằm trong khung `wtg-group`; ở trang chủ, dòng báo cách phần dưới 14 px.

**Chưa đo được.**

- Tắt laptop hơn 1 giờ rồi mở lại app ở lần 2. Lần 1 đã có ca tương tự: phiên đăng nhập trên iPhone quá hạn từ hôm trước, app vẫn ghi "Máy chủ đang nghỉ", không báo hết phiên đăng nhập.

**Lỗi có sẵn, tìm ra khi kiểm, chưa sửa.**

- Lượt vuốt bị lỗi ngay lúc thẻ đang bay thì dấu "HỨNG THÚ" còn dính trên thẻ tới lần kéo sau (`SwipeCard.tsx`). Chỉ sai hình hiển thị.

**REVIEW (2026-12-28): `IMPLEMENTATION DEVIATES FROM PLAN`, thêm 12 chỗ lệch ngoài danh sách trên.** Không chỗ nào làm mất dữ liệu. User chọn sửa 1–4, các chỗ còn lại để nguyên.

1. P31, P36: một lần tải quá 10 giây hoặc bị 502, 504 mà việc kiểm vẫn thấy máy chủ bình thường thì app không tự tải lại. Code đúng P36, nhưng P36 không tính tới trường hợp này. Sửa ở P50.
2. P32: trang chi tiết và trang sửa của quán chưa lưu trên máy không có dòng báo; mất mạng mà vẫn ghi "Máy chủ có thể đang nghỉ". Sửa ở P51.
3. P7, P10: lượt thích duy nhất bị lỗi lúc bảng đang mở thì bảng ghi "Đã thích 0 quán" và trống. Sửa ở P52.
4. P20: bấm "Gửi" hai lần nhanh thì app chép tin và báo "Đã chép" trong lúc bảng chia sẻ đang mở. Sửa ở P53.
5. P15, P18: danh sách chỉ có một quán gửi được thì màn hình ghi số 1, tin nhắn không có số.
6. P21: quán tên đúng một từ "Cafe" hoặc "Coffee" được tính là hai từ ("cà phê"), nên vẫn bị nhắc trùng khi thiếu vị trí.
7. P42: chưa có quán nào mà máy chủ nghỉ thì trang Vuốt ẩn nút "Thêm địa điểm"; nút ＋ ở trang chủ vẫn còn.
8. Test E5 không kiểm được ý "nút bấm lại được": bỏ dòng mở lại nút thì test vẫn đạt. Code đúng.
9. Test SV1 so một danh sách chuỗi, kế hoạch ghi một chuỗi ghép.
10. Mục 3.2: `swipe.css` có thêm màu cho nút viền lúc hết thẻ.
11. Mục 3.5: `connectionText.ts` chứa thêm câu của P33.
12. Mục 3.6: `hourPresets.ts` dùng thêm hàm `timeToMinutes`.
