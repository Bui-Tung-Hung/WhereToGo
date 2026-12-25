# KẾ HOẠCH Y2: HIỆN QUÁN THEO NƠI NGƯỜI DÙNG ĐANG Ở

Ngày: 2026-12-25. Chế độ: **PLAN**. Chưa thực hiện cho tới khi user gõ `ENTER EXECUTE MODE`.

**Nguồn:** ý Y2 trong danh sách ý tưởng thiết kế. User chốt hướng ngày 2026-12-24: 1A + 2A (63 tỉnh/thành cũ) + 3B + 4B + 5A, Yêu thích cũng ẩn quán ở xa.

**Quy ước:**
- `[USER]` = bước chỉ user làm được. `[GATE]` = dừng, chờ kết quả để đối chiếu. `P#` = mặc định, user duyệt cùng kế hoạch.
- User tự commit và push. Claude chỉ `git add` đúng file.
- Code theo skill `code-design-principles`: hàm thuần có test, dùng lại thứ đã có, không thêm thư viện vào app.
- Chỉ sửa app (`web/`) và tài liệu. Không đổi database, không đổi máy chủ đọc link, nên không có bước sao lưu hay Studio.
- "Khu vực" = vùng đang xem. "Tâm" = điểm ở giữa khu vực: chỗ người dùng đang đứng, hoặc địa chỉ đã chọn.

---

## 0. Phạm vi

### 0.1 Hai chặng, mỗi chặng dùng được ngay

| Chặng | Web | Có gì |
|---|---|---|
| **A** | 0.9.0 | Thanh khu vực, lục giác 3 km, "Tìm xa thêm", "Hiện tất cả quán", chọn tỉnh/thành, màn giải thích xin vị trí; áp dụng cho mọi trang |
| **B** | 0.10.0 | Ô tìm địa chỉ, quán mới bắt buộc có vị trí, danh sách gợi ý khi gõ |

Chặng B chỉ bắt đầu khi GATE của chặng A đạt.

### 0.2 Người dùng thấy gì khác

| Chỗ | Trước | Sau |
|---|---|---|
| Đầu mọi trang có quán | Không có gì | Thanh "Gần tôi · 3 km ▾". Bấm vào để đổi nơi xem; đổi một lần, mọi trang theo |
| Thẻ "Hôm nay thử quán này" | Bốc trong tất cả quán | Chỉ bốc quán trong khu vực đang xem |
| Thẻ nhóm ở trang chủ | Đếm tất cả quán | Chỉ đếm quán trong khu vực |
| Vuốt thẻ, Tìm kiếm, Yêu thích, trang nhóm | Tất cả quán | Chỉ quán trong khu vực; cuối danh sách có nút "Tìm xa thêm" |
| Gõ tìm | Lọc trong danh sách | Tìm cả quán ở xa; (chặng B) có danh sách gợi ý thả xuống |
| Lần đầu mở app | Vào thẳng trang chủ | Một màn giải thích vì sao cần vị trí, rồi mới xin quyền |
| Thêm quán mới | Vị trí không bắt buộc | (chặng B) Bắt buộc, có thêm cách "Tìm theo địa chỉ" |

### 0.3 Không có trong đợt này

| Việc | Lý do |
|---|---|
| Bản đồ, chấm điểm trên bản đồ | U12, làm cùng Y4 |
| Trang ngẫu nhiên | Chưa có trang này. Khi làm sẽ dùng khu vực của Y2 (thay câu "không lọc khoảng cách" ở U19) |
| Bổ sung vị trí cho quán cũ | User: "Kệ" |
| Nhớ các địa chỉ đã chọn, địa chỉ nhà | Chưa có yêu cầu |
| Quãng đường theo đường đi thật | App tính đường chim bay như hiện nay |
| Database cũng bắt buộc có vị trí | Chỉ cần chặn ở form; đổi database phải sao lưu và chạy Studio mà không thêm lợi ích |
| Ô hỏi bán kính (U11), lọc theo khoảng cách ở Tìm kiếm (U10) | Khu vực dùng chung đã thay hai việc này |

---

## 1. Bảng mặc định

### 1.1 Khu vực đang xem (chặng A)

| # | Hạng mục | Mặc định |
|---|---|---|
| P1 | Khu vực gồm hai phần | **Tâm**: vị trí của tôi, một địa chỉ (chặng B), hoặc một tỉnh/thành. **Độ rộng**: gần (lục giác), hoặc cả tỉnh/thành |
| P2 | Lúc mở app | Luôn bắt đầu bằng "Gần tôi · 3 km". Lựa chọn khác giữ tới khi tắt hẳn app, không lưu xuống máy |
| P3 | Chữ trên thanh | "Gần tôi · 3 km"; "Gần Đường Nguyễn Văn Linh · 3 km"; "Cả Nghệ An"; "Cả nước"; "Đang tìm vị trí…" |
| P4 | Lục giác | Cạnh 3 km, tâm đúng tại người dùng. Lớp 1 phủ 2,6–3 km, lớp 2 phủ 6–7,9 km, lớp 3 phủ 10,8–13,1 km. Số trên thanh là chỗ xa nhất của lớp, làm tròn: 3, 8, 13, 18… km |
| P5 | "Tìm xa thêm" | Nằm cuối danh sách, kèm câu "Quán gần nhất ngoài vùng này cách 14 km". Bấm thì mở tới lớp gần nhất **có thêm quán khớp bộ lọc của trang đó**. Hết quán ở ngoài thì không hiện |
| P6 | Độ rộng dùng chung | Mở rộng ở một trang thì mọi trang cùng rộng ra (thanh ghi số km mới). Bấm lại "Chỉ hiện các quán gần tôi" thì về 3 km; đổi tâm cũng về 3 km |
| P7 | "Hiện tất cả quán" | Quán trong cùng tỉnh/thành với tâm, theo 63 tỉnh/thành cũ. Chưa biết vị trí, hoặc đang ở ngoài Việt Nam, thì là quán cả nước |
| P8 | Chọn một tỉnh/thành | Hiện mọi quán của tỉnh/thành đó, không có lục giác |
| P9 | Quán chưa có vị trí | "Gần tôi": ẩn, cuối danh sách ghi "6 quán chưa có vị trí nên không hiện ở đây. Gõ tên để tìm." "Hiện tất cả quán" và chọn tỉnh/thành: **vẫn hiện**, vì không biết nó ở đâu để loại ra |
| P10 | Điểm nằm sát biên, ngoài biển | Không nằm trong tỉnh nào thì lấy tỉnh gần nhất trong 30 km; xa hơn thì coi như không biết tỉnh |

### 1.2 Vị trí người dùng (chặng A)

| # | Hạng mục | Mặc định |
|---|---|---|
| P11 | Màn giải thích | Hiện một lần cho mỗi máy, sau khi đăng nhập, khi quyền vị trí chưa được cấp hay từ chối. Tiêu đề "Bật vị trí để thấy quán gần bạn". Nội dung: "WhereToGo chọn quán theo chỗ bạn đang đứng, nên vị trí ảnh hưởng rất lớn đến những gì bạn thấy. Không có vị trí, app sẽ hiện quán cả nước." và "Vị trí chỉ dùng trên máy bạn, không gửi đi đâu." Hai nút: "Bật vị trí" (rồi iPhone mới hỏi quyền) và "Để sau" |
| P12 | Bấm "Để sau", hoặc từ chối quyền | Hiện quán cả nước. Dưới thanh khu vực có một dòng nhỏ: "Bật vị trí để thấy quán gần bạn". Bấm vào thì xin quyền; đã từ chối hẳn thì hiện các bước bật lại trong Cài đặt của iPhone |
| P13 | Đã bấm "Bật vị trí" | Từ lần mở sau app tự lấy vị trí, không hiện lại màn giải thích. iPhone có thể tự hỏi lại quyền, app không điều khiển được việc này |
| P14 | Chờ vị trí | Lần đầu trong phiên: hiện vòng xoay, không hiện quán cả nước rồi đổi. Chờ tối đa 10 giây; không được thì hiện quán cả nước và dòng "Chưa lấy được vị trí. Thử lại" |
| P15 | Cập nhật khi di chuyển | Lấy lại khi quay lại app sau hơn 5 phút, hoặc khi kéo xuống để làm mới. Chỉ đổi tâm nếu đã đi xa hơn 200 m, để danh sách và bộ thẻ không nhảy lung tung |
| P16 | Độ chính xác | Khu vực dùng vị trí loại nhanh (sai vài trăm mét không ảnh hưởng vùng 3 km). Nút "Dùng vị trí hiện tại" trong form giữ loại chính xác cao |
| P17 | Riêng tư | Vị trí và tỉnh/thành đều tính trên máy. Không gửi vị trí cho dịch vụ nào, kể cả dịch vụ tìm địa chỉ |

### 1.3 Từng trang (chặng A)

| # | Trang | Mặc định |
|---|---|---|
| P18 | Trang chủ | Thẻ "Hôm nay", số đếm, ảnh và thứ tự thẻ nhóm đều tính theo khu vực. Quán đã bốc vẫn giữ nguyên trong phiên nếu còn nằm trong khu vực |
| P19 | Trang chủ, khu vực không có quán | Chỗ thẻ "Hôm nay" thay bằng một thẻ: "Chưa có quán nào quanh đây" kèm câu và nút của P5. Ở chế độ tỉnh/thành: "Chưa có quán nào ở Nghệ An", nút "Đổi nơi xem". Các thẻ nhóm vẫn hiện, số đếm 0 |
| P20 | Thẻ "Gần tôi" ở trang chủ | Bấm vào thì chuyển khu vực về "vị trí của tôi, gần tôi" rồi mở trang. Đang xem gần tôi sẵn thì giữ nguyên số km đang mở; đang xem nơi khác hoặc cả tỉnh/thành thì về 3 km |
| P21 | Trang Gần tôi | Sắp gần trước, xa sau, tính từ tâm. Đang xem một tỉnh/thành đã chọn thì không có tâm, xếp mới cập nhật trước. Tâm là vị trí của tôi mà chưa có vị trí thì giữ màn "Chưa có quyền vị trí" như hiện nay |
| P22 | Tìm kiếm, Yêu thích, nhóm | Giữ cách sắp hiện nay (mới cập nhật, đánh giá cao). Thẻ quán ghi thêm khoảng cách tới tâm, nếu có tâm |
| P23 | Đang gõ ở ô tìm | Bỏ qua khu vực: quán trong khu vực đứng trước, rồi tới tiêu đề "Ở xa hơn" và các quán còn lại, gần trước. Bộ lọc nhóm, nhãn, trạng thái, Yêu thích vẫn giữ |
| P24 | Vuốt thẻ | Bộ thẻ chỉ gồm quán trong khu vực. Đổi khu vực thì xáo bộ thẻ mới |
| P25 | Vuốt hết thẻ rồi "Tìm xa thêm" | Bộ thẻ mới chỉ gồm quán mới mở thêm, không lặp lại quán vừa vuốt. "Xem lại từ đầu" thì gồm tất cả |
| P26 | Trang chi tiết, bảng trượt | Dòng "Cách bạn …" vẫn tính từ vị trí thật của người dùng, không theo địa chỉ đã chọn |
| P27 | Bảng "Chọn nơi xem" | Mở từ thanh khu vực. Trên cùng: hai lựa chọn "Chỉ hiện các quán gần tôi" (đang ở tâm khác thì ghi "Chỉ hiện các quán gần đó") và "Hiện tất cả quán" (dòng phụ ghi "Trong Nghệ An" hoặc "Cả nước"). Đang xem nơi khác thì có thêm "Về vị trí của tôi". Dưới: ô tìm và danh sách 63 tỉnh/thành, 5 thành phố trực thuộc trung ương đứng đầu, còn lại theo bảng chữ cái |

### 1.4 Địa chỉ, quán mới, gợi ý (chặng B)

| # | Hạng mục | Mặc định |
|---|---|---|
| P28 | Tìm địa chỉ | Trong "Chọn nơi xem", gõ chữ thì lọc tỉnh/thành ngay trên máy, và có dòng `Tìm địa chỉ "…"`. **Chỉ gửi chữ đi khi bấm dòng đó** hoặc phím Tìm, không gửi lúc đang gõ. Tối đa 5 kết quả, chỉ ở Việt Nam |
| P29 | Chọn một địa chỉ | Tâm chuyển tới đó, rộng 3 km. Thanh ghi tên ngắn của địa chỉ |
| P30 | Dịch vụ lỗi hoặc không có mạng | "Chưa tìm được địa chỉ lúc này. Thử lại sau, hoặc chọn tỉnh, thành." Các phần khác của app không bị ảnh hưởng |
| P31 | Quán mới | Thiếu vị trí thì không lưu được, báo "Cần có vị trí của quán" và cuộn tới mục Vị trí |
| P32 | Sửa, đề xuất sửa | Quán đang có vị trí thì không được để trống. Quán cũ chưa có vị trí vẫn lưu được như trước |
| P33 | Cách lấy vị trí trong form | Dán link Google Maps có toạ độ (như cũ); "Dùng vị trí hiện tại" (như cũ); mới: "Tìm theo địa chỉ" |
| P34 | "Tìm theo địa chỉ" | Mở bảng có ô tìm, điền sẵn địa chỉ đã rút gọn (số nhà, đường, tỉnh/thành), sửa được. Ô này cũng nhận chuỗi "vĩ độ, kinh độ" chép từ Google Maps (U36), nhận ngay trên máy, không gửi đi |
| P35 | Sau khi chọn kết quả | Hiện "Theo địa chỉ: 13, Phố Lò Đúc, Hai Bà Trưng, Hà Nội. Có thể lệch vài trăm mét." Không tự sửa ô Địa chỉ. Dưới danh sách kết quả luôn có câu "Không thấy đúng đường? Bỏ số nhà rồi tìm lại." |
| P36 | Link không có toạ độ | Dòng nhắc đổi thành: `Link này không có vị trí. Bấm "Tìm theo địa chỉ", hoặc "Dùng vị trí hiện tại" nếu bạn đang ở đó.` |
| P37 | Gợi ý khi gõ | Ô tìm đang được chọn và có chữ thì phần dưới thành danh sách gợi ý: tối đa 6 quán, mỗi dòng gồm tên, địa chỉ, khoảng cách; dòng cuối "Xem tất cả N kết quả". Bấm một quán thì mở trang quán; bấm dòng cuối hoặc phím Tìm thì hiện danh sách đầy đủ như P23. Chỉ gợi ý quán trong app |
| P38 | Thứ tự gợi ý | Tên bắt đầu bằng chữ đã gõ → một từ trong tên bắt đầu bằng chữ đó → tên có chứa → khớp ở địa chỉ, ghi chú, câu chuyện, nhãn. Cùng hạng thì gần trước |

### 1.5 Chung

| # | Hạng mục | Mặc định |
|---|---|---|
| P39 | Trang quyền riêng tư | Chặng A: ghi vị trí dùng để chọn quán gần và biết tỉnh/thành, tính trên máy. Chặng B: thêm Photon vào danh sách dịch vụ, ghi rõ nó nhận chữ bạn gõ khi bấm tìm địa chỉ và địa chỉ IP, không nhận vị trí. Đổi ngày hiệu lực. Sửa cả phần tiếng Anh |
| P40 | Ghi nguồn dữ liệu | Cài đặt → phần thông tin ứng dụng: "Ranh giới tỉnh: OCHA, geoBoundaries (CC BY 3.0 IGO), đã gộp và rút gọn". Chặng B: dưới kết quả tìm địa chỉ ghi "© OpenStreetMap" |
| P41 | Tên tỉnh/thành | Theo tên 63 tỉnh/thành trước 01/07/2025; riêng "Hồ Chí Minh" ghi "TP. Hồ Chí Minh" |

### 1.6 Sửa sau REVIEW (2026-12-25, web 0.10.1)

REVIEW thấy 8 chỗ lệch chưa ghi. User chọn sửa lệch 1 và 2, các chỗ còn lại để nguyên.

| # | Hạng mục | Lỗi và cách sửa |
|---|---|---|
| P42 | Bộ thẻ vuốt không chạy lại từ đầu khi chưa có vị trí | **Lỗi:** chưa có vị trí (thanh ghi "Cả nước"), bấm "Thử lại" hoặc "Bật vị trí" ở trang vuốt thì vòng xoay thay chỗ bộ thẻ. Không lấy được vị trí thì bộ thẻ dựng lại từ thẻ đầu: quán vừa vuốt hiện lại, mất Hoàn tác. Tự lấy lại vị trí khi quay lại app cũng bị như vậy. **Sửa:** đang xem quán cả nước mà app tìm lại vị trí thì trang vuốt giữ nguyên bộ thẻ, vẫn vuốt được. Không lấy được thì vuốt tiếp chỗ cũ; lấy được thì mới đổi sang bộ thẻ gần đây (P24). Thanh khu vực vẫn ghi "Đang tìm vị trí…". Trang chủ và các trang danh sách không đổi |
| P43 | Câu "Cần có vị trí của quán" tự mất khi vị trí về | **Lỗi:** bấm "Dùng vị trí hiện tại" (hoặc dán link rút gọn) rồi bấm Lưu khi máy chưa trả lời: toạ độ về rồi mà câu báo lỗi vẫn còn, phải bấm Lưu lần nữa. **Sửa:** cứ có vị trí mới, bằng cách nào cũng vậy, thì kiểm lại riêng mục Vị trí. Xoá vị trí thì như cũ: chỉ báo lỗi sau lần bấm Lưu đầu tiên |

---

## 2. Những gì đã kiểm (2026-12-25)

### 2.1 Ranh giới 63 tỉnh/thành cũ

| Nguồn | Giấy phép | Kết quả thử |
|---|---|---|
| Free-GIS-Data | Không ghi | Loại |
| geoBoundaries cấp tỉnh (2008) | Công hữu | Xếp nhầm Từ Sơn, Văn Giang vào Hà Nội; thiếu Phú Quốc, Cát Bà. Loại |
| simplemaps cấp tỉnh | CC BY 4.0 | Sai tên (Đồng Nai thành "Đông Nam Bộ"), Ninh Kiều vào Hậu Giang, thiếu Phú Quốc, Côn Đảo. Loại |
| OCHA (Liên Hợp Quốc) bản hiện hành | CC BY-IGO | Đã theo 34 tỉnh mới. Loại |
| OpenStreetMap thời điểm 2025-06 | ODbL | Máy chủ không trả lời trong 170 giây. Bỏ |
| **geoBoundaries cấp huyện (2020)**, nguồn OCHA và Chính phủ Việt Nam | **CC BY 3.0 IGO**, dùng được nếu ghi nguồn | 708 huyện. Gộp lại thành đủ 63 tỉnh. **Chọn** |

Thử gộp 708 huyện:
- 25 điểm kiểm thì 24 điểm đúng tỉnh, gồm Phú Quốc, Cát Bà, Côn Đảo, Lý Sơn, Hoàng Sa, Từ Sơn, Văn Giang, Dĩ An, Ninh Kiều. Điểm còn lại (đảo Trường Sa Lớn) mất do bước thử bỏ đảo nhỏ, nên bản thật giữ vòng lớn nhất của mỗi huyện.
- 21 huyện không khớp tên (12 quận số của TP.HCM, và các huyện đã nhập hoặc đổi tên) có bảng chỉnh tay. 3 huyện trùng tên bị xếp nhầm, cũng chỉnh tay: Kỳ Sơn (Hoà Bình), Tân Thành (Bà Rịa - Vũng Tàu), Châu Thành (Long An).
- Sau khi rút gọn sai số 250 m: khoảng 345 KB, nén còn khoảng 93 KB. Giới hạn mỗi file là 2 MB.

### 2.2 Dịch vụ tìm địa chỉ Photon

- Điều khoản: cho dùng trong dự án của mình, yêu cầu dùng vừa phải, dùng nhiều sẽ bị giảm tốc, không cam kết luôn chạy ([Photon](https://photon.komoot.io/)). Người bảo trì nói máy chủ công cộng chủ yếu để dùng thử ([thảo luận 539](https://github.com/komoot/photon/discussions/539), 2021), nên app không được phụ thuộc vào nó: hỏng thì vẫn chọn được tỉnh/thành và dùng GPS.
- Gọi thẳng từ trình duyệt được (cho phép mọi trang gọi), mỗi lần khoảng 1 giây.
- Phải gửi `lang=default`. Không gửi thì trình duyệt tiếng Việt nhận tên tiếng Anh ("Hoàn Kiếm Lake"); gửi `lang=vi` thì bị báo lỗi 400.
- "13 Lò Đúc, Hà Nội" ra đúng số nhà. "260 Đ. Pasteur, Phường Võ Thị Sáu, Quận 3, Hồ Chí Minh, Việt Nam" ra **sai đường**, còn "260 Đ. Pasteur, Hồ Chí Minh" ra đúng số nhà. Vì vậy P34 bỏ phường, quận trước khi điền sẵn.
- Số nhà không có trong dữ liệu thì có thể ra **đường khác**: "45 Nguyễn Huệ, Hồ Chí Minh" không ra đường Nguyễn Huệ. Vì vậy P35 có câu nhắc bỏ số nhà rồi tìm lại, và người dùng luôn tự chọn kết quả, app không tự nhận kết quả đầu tiên.

### 2.3 Link Google Maps

Link "Chia sẻ" từ trang địa điểm trên iPhone không có toạ độ, nhưng có tên và địa chỉ. Form đã lấy được địa chỉ này, nên P34 chỉ còn một lần bấm và một lần chọn.

---

## 3. Thiết kế code

### 3.1 Chặng A: hình học dùng chung

| File | Nội dung |
|---|---|
| `web/src/shared/geo/hexLayers.ts` (mới) | `HEX_EDGE_METERS` = 3000. `hexLayerOf(origin, point)`: đổi điểm sang mặt phẳng quanh tâm (kinh độ nhân cos vĩ độ tâm, dùng cùng bán kính Trái Đất với `distance.ts`), tìm ô lục giác đỉnh hướng bắc chứa điểm, trả số lớp từ 1. `hexLayerReachKm(layer)`: khoảng cách tới đỉnh xa nhất của lớp, làm tròn km |
| `web/src/shared/geo/polygon.ts` (mới) | Kiểu `Ring` = dãy cặp [kinh độ, vĩ độ]. `isInsideRings(point, rings)`: đếm chẵn lẻ trên mọi vòng, nên lỗ và đảo đều đúng. `distanceToRingsMeters(point, rings)`: tới cạnh gần nhất |
| `web/src/shared/geo/distance.ts` | Xuất `EARTH_RADIUS_METERS` để hai file trên dùng lại |

### 3.2 Chặng A: tỉnh/thành

| File | Nội dung |
|---|---|
| `web/scripts/build-provinces.mjs` (mới) | Chạy tay một lần, không nằm trong build. Tải dữ liệu huyện của geoBoundaries (địa chỉ cố định theo mã snapshot) và bảng huyện → tỉnh của `madnh/hanhchinhvn` (cố định theo commit, chỉ đọc làm bảng tra, không chép vào repo vì repo đó không ghi giấy phép). Ghép tên; trùng tên thì chọn tỉnh có chung biên nhiều nhất; áp hai bảng chỉnh tay ở mục 2.1; **dừng với lỗi** nếu còn huyện chưa ghép, nếu không đủ 63 tỉnh, hoặc nếu có huyện không giáp huyện nào cùng tỉnh mà không nằm trong danh sách đảo. Gộp và rút gọn bằng `mapshaper` 0.8.31 qua `npx` (MPL-2.0, không thêm vào `package.json`), sai số 250 m, giữ biên chung, giữ vòng lớn nhất của mỗi huyện, bỏ các đảo khác dưới 1 km², làm tròn 3 chữ số thập phân. Đầu file ghi nguồn và giấy phép |
| `web/src/features/provinces/provinces.generated.json` (mới) | Mảng `{ code, name, rings }` do script tạo. Không quá 450 KB |
| `web/.prettierignore` (mới) | Bỏ qua file trên, `dist`, `node_modules` |
| `web/src/features/provinces/provinceIndex.ts` (mới) | `parseProvinces(raw)`: đọc chuỗi JSON, tính khung bao mỗi tỉnh. `findProvince(provinces, point)`: P10. `sortProvincesForPicker(provinces)`: P27 |
| `web/src/features/provinces/useProvinces.ts` (mới) | Tải dữ liệu một lần khi cần, bằng `import()` file trên dạng chuỗi (`?raw`) để thành file riêng được lưu offline và để TypeScript không phải suy kiểu cả mảng. Trả `null` khi đang tải; lỗi thì ghi log và trả mảng rỗng |

### 3.3 Chặng A: vị trí người dùng

| File | Thay đổi |
|---|---|
| `web/src/features/location/geolocation.ts` | `getCurrentPosition(precision)` với `'precise'` (mặc định, như cũ) và `'coarse'` (không bật độ chính xác cao, chờ 10 giây, nhận vị trí cũ tới 5 phút) |
| `web/src/features/location/locationConsent.ts` (mới) | Đọc, ghi `accepted` / `declined` vào localStorage khoá `wtg-location-consent`. Trình duyệt chặn localStorage thì coi như chưa trả lời |
| `web/src/features/location/useCurrentPosition.ts` | Viết lại cho một nơi dùng duy nhất là `PlaceScopeProvider`: `enabled`, `refresh()`, `refreshIfStale()`; giữ vị trí cũ trong lúc lấy lại; bỏ `onlyIfPermissionGranted` |
| `web/src/features/places/usePlaceDistance.ts` | Lấy vị trí từ `usePlaceScope()` thay vì tự gọi định vị; bỏ tham số `enabled`. Sửa hai nơi gọi: `PlaceDetailPage.tsx`, `PlaceInfoSheet.tsx` |

### 3.4 Chặng A: khu vực (`web/src/features/place-scope/`, mới)

| File | Nội dung |
|---|---|
| `placeScope.ts` | Hàm thuần. Kiểu `ScopeCenter` (`me` / `spot` / `province`; chặng A chưa có chỗ nào tạo `spot`), `ScopeChoice` (tâm, độ rộng, lớp), `ResolvedScope` (`locating` / `near` / `province` / `everywhere`). `resolveScope(choice, position, provinces)`; `splitByScope(places, scope, provinces)` trả ba danh sách: quán trong, quán ngoài, quán bị ẩn vì chưa có vị trí; `findNextLayer(outside, origin)` trả lớp và khoảng cách của P5, hoặc `null`; `scopeLabel(...)` cho P3; `scopeKey(scope)` để biết khi nào phải xáo bộ thẻ; `shouldMoveOrigin(previous, next)` cho P15 |
| `placeScopeContext.ts`, `usePlaceScope.ts` | Context và hook đọc, theo cách của `features/auth` |
| `PlaceScopeProvider.tsx` | Giữ lựa chọn, vị trí, tỉnh/thành; đặt trong `AuthProvider`, bọc router. Chỉ lấy vị trí khi đã đăng nhập và (đã đồng ý, hoặc quyền đã cấp sẵn). Nghe `visibilitychange` cho P15. Đăng xuất hoặc đổi tài khoản thì về P2. Vẽ một `LocationIntro` và một `ScopePickerModal` cho cả app |
| `useScopedPlaces.ts` | Nhận danh sách đã lọc của trang, trả kết quả `splitByScope` và `findNextLayer` |
| `LocationBar.tsx` | Thanh P3 và dòng nhắc P12, P14. Đặt trong `IonHeader`, dưới thanh tiêu đề |
| `LocationIntro.tsx` | Màn P11, `IonModal` toàn màn hình, không vuốt tắt được |
| `ScopePickerModal.tsx` | Bảng P27, `IonModal` toàn màn hình có nút "Đóng" (không dùng bảng trượt, để bàn phím iPhone không che) |
| `FartherPlaces.tsx` | Câu và nút của P5, dùng cho cuối danh sách, trang chủ và trang vuốt |
| `placeScope.css` | Kiểu cho các phần trên, dùng biến màu sẵn có của từng trang, mọi vùng bấm từ 44 điểm |

### 3.5 Chặng A: các trang

| File | Thay đổi |
|---|---|
| `web/src/app/App.tsx` | Thêm `PlaceScopeProvider` |
| `web/src/features/home/HomePage.tsx`, `NearbyCard.tsx` | P18–P20; kéo làm mới thì lấy lại vị trí |
| `web/src/features/home/EmptyAreaCard.tsx` (mới) | Thẻ của P19 |
| `web/src/features/home/dailyPick.ts` | Chỉ sửa mô tả: bốc trong các quán được truyền vào |
| `web/src/features/places/PlaceListPage.tsx` | Giữ khung trang và bộ lọc, thêm `LocationBar` |
| `web/src/features/places/PlaceListBody.tsx` (mới) | Tách phần `renderList` hiện có ra (file cũ đã 304 dòng), thêm P21–P23, P5, P9. Nhóm "Ở xa hơn" dùng `sortPlaces('distance')` sẵn có, quán chưa có vị trí xếp sau cùng; không có tâm thì xếp mới cập nhật trước. `placeFilters.ts` không đổi |
| `web/src/features/swipe/SwipePage.tsx`, `SwipeDeckView.tsx`, `SwipeEmptyState.tsx` | P24, P25; thêm trạng thái "Chưa có quán nào quanh đây"; `SwipePage` nhớ các quán đã vuốt khi bấm "Tìm xa thêm", quên khi đổi bộ lọc hoặc "Xem lại từ đầu" |
| `web/src/features/settings/SettingsPage.tsx` | Dòng nguồn dữ liệu P40 |
| `web/public/privacy.html` | P39 phần chặng A |
| `docs/UI-REDESIGN.md` | Ghi ở U10, U11, U19: đã thay bằng khu vực của Y2 |
| `web/package.json`, `package-lock.json` | 0.9.0 |

### 3.6 Chặng B

| File | Thay đổi |
|---|---|
| `web/src/features/address-search/photonResponse.ts` (mới) | Schema zod của phần cần dùng; `toAddressResults(json)`: chỉ nhận `countrycode` VN, ghép nhãn từ tên, số nhà, đường, phường, thành phố, bỏ phần lặp, bỏ kết quả trùng nhãn, tối đa 5 |
| `web/src/features/address-search/addressQuery.ts` (mới) | `simplifyAddress(address)`: bỏ "Việt Nam" và mã bưu chính, rồi chỉ giữ đoạn đầu (số nhà, đường) và đoạn cuối (tỉnh/thành) |
| `web/src/features/address-search/photonClient.ts` (mới) | `searchAddress(query, fetchImpl)`: gọi Photon với `limit`, khung bao Việt Nam, `lang=default`, hết giờ sau 8 giây. **Không gửi vị trí.** Lỗi mạng thành `NetworkError`, lỗi máy chủ thành `ApiError` |
| `web/src/features/address-search/AddressSearchResults.tsx` (mới) | Dòng `Tìm địa chỉ "…"`, vòng xoay, kết quả, câu nhắc của P35, câu lỗi P30, dòng ghi nguồn. Dùng ở cả bảng chọn nơi và form |
| `web/src/features/address-search/AddressSearchModal.tsx` (mới) | Bảng của P34 |
| `web/src/features/maps-link/parseGoogleMapsUrl.ts` | Xuất `parseLatLngPair` cho P34 |
| `web/src/features/place-scope/ScopePickerModal.tsx` | Thêm P28, P29 |
| `web/src/features/places/PlaceFormLocation.tsx` (mới) | Tách mục "Vị trí" khỏi `PlaceFormPage.tsx` (đang 753 dòng), thêm P33–P36 |
| `web/src/features/places/PlaceFormPage.tsx` | Dùng phần tách ra; chọn schema theo P31, P32; lưu lỗi vì thiếu vị trí thì cuộn tới mục Vị trí |
| `web/src/features/places/placeSchema.ts` | Thêm `placeFormSchemaWithLocation` = schema cũ cộng điều kiện P31 |
| `web/src/features/places/placeSuggestions.ts` (mới) | `suggestPlaces(places, query, tagNameById, origin)`: P38. Dùng lại phần tách từ và chuỗi tìm của `placeFilters.ts` (xuất hai hàm đang để riêng trong file đó, không đổi cách chạy) |
| `web/src/features/places/PlaceSuggestionList.tsx` (mới) | Danh sách P37. Giữ ô tìm không mất chọn khi chạm vào gợi ý, để lần chạm đầu đã mở được quán |
| `web/src/features/places/PlaceListPage.tsx` | Bật, tắt danh sách gợi ý theo ô tìm |
| `web/public/privacy.html` | P39 phần chặng B |
| `web/package.json`, `package-lock.json` | 0.10.0 |

### 3.7 Sửa sau REVIEW

| File | Thay đổi |
|---|---|
| `web/src/features/place-scope/placeScope.ts` | (P42) Thêm hàm thuần `holdScope(shown, next)`: `next` là `locating` và `shown` là `everywhere` thì trả `shown`; còn lại trả `next` |
| `web/src/features/place-scope/useScopedPlaces.ts` | (P42) Thêm tham số thứ hai không bắt buộc: khu vực dùng để chia, không truyền thì lấy khu vực chung như hiện nay |
| `web/src/features/swipe/SwipePage.tsx` | (P42) Nhớ khu vực đang hiện bằng `useState`, mỗi lần vẽ tính lại bằng `holdScope`, đổi thì ghi lại ngay lúc vẽ (cùng cách với `origin` trong `PlaceScopeProvider`). Mọi chỗ trong trang đang dùng khu vực chung thì đổi sang khu vực này: chia quán, khoá bộ thẻ, "Tìm xa thêm", vòng xoay |
| `web/src/features/places/PlaceFormPage.tsx` | (P43) `setLocation`: trường `latitude` kiểm lại khi có vị trí mới, hoặc khi đã bấm Lưu. Sửa chú thích của hàm |

**Không đổi ở cả hai chặng:** `supabase/`, `server/`, `jobs/`, `selfhost/`, `.github/`, `placeRepository.ts`, `placePayload.ts`, cách lưu và duyệt quán.

---

## 4. Test hàm thuần

### 4.1 Chặng A

| # | Hàm | Trường hợp | Mong đợi |
|---|---|---|---|
| X1 | `hexLayerOf` | Trùng tâm | 1 |
| X2 | | Cách 2,59 km, 36 hướng | Luôn 1 |
| X3 | | Cách 3,01 km, 36 hướng | Luôn 2 |
| X4 | | Cách 2,9 km về bắc / về đông | 1 / 2 (đỉnh hướng bắc) |
| X5 | | Cách 5,9 km / 8,0 km, 36 hướng | Không quá 2 / ít nhất 3 |
| X6 | | Vinh tới Bến Thành | Từ 150 tới 250 |
| X7 | `hexLayerReachKm` | Lớp 1, 2, 3, 4 | 3, 8, 13, 18 |
| G1 | `isInsideRings` | Trong, ngoài một hình vuông | Đúng, sai |
| G2 | | Trong lỗ; trên đảo thứ hai | Sai; đúng |
| G3 | `distanceToRingsMeters` | Cách cạnh một đoạn biết trước | Sai số dưới 1% |
| V1 | dữ liệu tỉnh | Số tỉnh, mã không trùng, tên không rỗng | 63 |
| V2 | `findProvince` | Bến Thành, Suối Tiên, Cần Giờ | TP. Hồ Chí Minh |
| V3 | | Dĩ An; Biên Hoà; Đức Hoà; Vũng Tàu; Phú Mỹ (10,58; 107,06) | Bình Dương; Đồng Nai; Long An; Bà Rịa - Vũng Tàu; Bà Rịa - Vũng Tàu |
| V4 | | Vinh; Nghi Xuân; Kỳ Anh | Nghệ An; Hà Tĩnh; Hà Tĩnh |
| V5 | | Hồ Gươm, Hà Đông; Từ Sơn; Văn Giang; Kỳ Sơn (20,91; 105,39) | Hà Nội; Bắc Ninh; Hưng Yên; Hoà Bình |
| V6 | | Phú Quốc; Côn Đảo; Cát Bà; Lý Sơn; Hoàng Sa; Trường Sa Lớn | Kiên Giang; Bà Rịa - Vũng Tàu; Hải Phòng; Quảng Ngãi; Đà Nẵng; Khánh Hòa |
| V7 | | Ninh Kiều; Bình Minh; Vị Thanh; Cao Lãnh; Mỹ Tho; Châu Thành (10,455; 106,489) | Cần Thơ; Vĩnh Long; Hậu Giang; Đồng Tháp; Tiền Giang; Long An |
| V8 | | Ngoài khơi Vũng Tàu 10 km; Bangkok | Bà Rịa - Vũng Tàu; `null` |
| R1 | `resolveScope` | Tâm `me`, đang tìm, chưa có vị trí cũ | `locating` |
| R2 | | Đang tìm lại nhưng đã có vị trí cũ | `near` theo vị trí cũ |
| R3 | | Từ chối / hết giờ / để sau | `everywhere` |
| R4 | | Cả tỉnh, ở Vinh; ở Bangkok; dữ liệu tỉnh đang tải; tải lỗi | Nghệ An; `everywhere`; `locating`; `everywhere` |
| R5 | | Tâm là địa chỉ, không có GPS | `near` quanh địa chỉ |
| R6 | | Tâm là tỉnh | `province` |
| R7 | `splitByScope` | `near`: quán trong lớp, ngoài lớp, chưa có vị trí | Đúng ba phần |
| R8 | | `province`: cùng tỉnh, khác tỉnh, chưa có vị trí | Trong, ngoài, trong |
| R9 | | `everywhere` | Tất cả ở trong |
| R10 | `findNextLayer` | Không còn quán ngoài; quán ở lớp 3 và 5; hai quán cùng lớp 3 | `null`; lớp 3; khoảng cách quán gần hơn |
| R11 | `scopeLabel` | Các dòng của P3 | Đúng chữ |
| R12 | `scopeKey` | Đổi lớp, đổi tâm; vẽ lại không đổi gì | Khác; giống |
| R13 | `shouldMoveOrigin` | Đi 150 m; đi 250 m; chưa có vị trí cũ | Không; có; có |
| C1 | `locationConsent` | Chưa có; giá trị lạ; localStorage ném lỗi | Chưa trả lời |

Test cũ của `dailyPick`, `placeFilters`, `swipeDeck`, `distance` phải còn đạt.

### 4.2 Chặng B

| # | Hàm | Trường hợp | Mong đợi |
|---|---|---|---|
| Q1 | `simplifyAddress` | "260 Đ. Pasteur, Phường Võ Thị Sáu, Quận 3, Hồ Chí Minh, Việt Nam" | "260 Đ. Pasteur, Hồ Chí Minh" |
| Q2 | | "13 Lò Đúc, Phạm Đình Hổ, Hai Bà Trưng, Hà Nội" | "13 Lò Đúc, Hà Nội" |
| Q3 | | "…, Hồ Chí Minh 700000, Việt Nam" | Không còn mã bưu chính |
| Q4 | | Chỉ một đoạn; chuỗi rỗng | Giữ nguyên; rỗng |
| Q5 | | "12 Đường 3 Tháng 2, Quận 10, Hồ Chí Minh" | "12 Đường 3 Tháng 2, Hồ Chí Minh" |
| H1 | `toAddressResults` | Kết quả có số nhà, đường, phường | Nhãn đúng thứ tự |
| H2 | | Tên trùng thành phố; ba kết quả cùng nhãn; nước khác | Không lặp chữ; còn một; bỏ |
| H3 | | Thiếu trường, sai kiểu | Báo lỗi có kiểm soát, không vỡ trang |
| H4 | `searchAddress` | Địa chỉ gọi đi | Có `lang=default`, khung bao; không có `lat`, `lon` |
| H5 | | Mất mạng; máy chủ trả 429 | `NetworkError`; `ApiError` |
| L1 | `placeFormSchemaWithLocation` | Thiếu vị trí; đủ vị trí | Lỗi "Cần có vị trí của quán" ở `latitude`; đạt |
| L2 | `placeFormSchema` | Thiếu vị trí | Vẫn đạt |
| N1 | `suggestPlaces` | Bốn hạng của P38 | Đúng thứ tự |
| N2 | | Gõ không dấu; hai từ; quá 6 kết quả; chuỗi trắng | Khớp; phải khớp cả hai; 6 và tổng số đúng; rỗng |
| N3 | | Cùng hạng, có và không có vị trí | Gần trước, thiếu vị trí sau cùng |

### 4.3 Sửa sau REVIEW

| # | Hàm | Trường hợp | Mong đợi |
|---|---|---|---|
| S1 | `holdScope` | Đang hiện cả nước, app tìm lại vị trí | Giữ đúng khu vực đang hiện |
| S2 | | Đang hiện cả nước, đã có vị trí; chọn một tỉnh/thành | Đổi sang khu vực mới |
| S3 | | Đang hiện gần tôi, một tỉnh/thành, hoặc đang chờ; app chờ vị trí | Chờ (vòng xoay như hiện nay) |

---

## 5. Thứ tự triển khai và GATE

**Laptop** phải bật và có mạng từ bước kiểm trong trình duyệt trở đi. Không cần SSH.

### 5.1 Chặng A

1. Tạo dữ liệu tỉnh, viết code, kiểm cục bộ.
2. **Kiểm trong trình duyệt của Claude**, `http://localhost:5173`, khổ 428 × 926 và 375 × 812, sáng và tối. Vị trí được giả bằng script trong trang. `[USER]` đăng nhập nếu cần. **Không bấm Lưu hay Gửi, không vuốt thẻ thật** (vuốt có ghi điểm hứng thú).

   | # | Kiểm | Mong đợi |
   |---|---|---|
   | K1 | Mở lần đầu, chưa trả lời | Màn P11; chưa hỏi quyền trước khi bấm nút |
   | K2 | "Để sau" | Quán cả nước, dòng nhắc P12; mở lại không hiện màn P11 |
   | K3 | "Bật vị trí", đứng gần một quán có vị trí | "Gần tôi · 3 km"; trang chủ, vuốt, danh sách chỉ có quán gần |
   | K4 | Đứng ở Vinh | Trang chủ P19; câu ghi đúng khoảng cách; bấm "Tìm xa thêm" thì có thêm quán, thanh đổi số km, trang khác cũng đổi |
   | K5 | "Hiện tất cả quán" ở TP.HCM và ở Vinh | Đúng tỉnh; quán chưa có vị trí vẫn hiện |
   | K6 | Chọn tỉnh/thành; "Về vị trí của tôi" | Đúng P8, P27 |
   | K7 | Yêu thích khi "Gần tôi" | Quán ở xa bị ẩn, có "Tìm xa thêm" |
   | K8 | Gõ tên quán ở xa, gõ tên quán chưa có vị trí | Đều ra, dưới tiêu đề "Ở xa hơn" |
   | K9 | Trang vuốt: khu vực rỗng, đổi khu vực, đổi bộ lọc | Đúng P24; thanh khu vực không làm thẻ bị cắt ở 375 × 812 |
   | K10 | Quyền bị từ chối; hết giờ | Đúng P12, P14 |
   | K11 | Tắt mạng rồi mở bản build | Khu vực và tỉnh/thành vẫn chạy |
   | K12 | Trang chi tiết, bảng trượt, form thêm quán | "Cách bạn …" và "Dùng vị trí hiện tại" vẫn đúng |
   | K13 | Bảng lỗi và danh sách yêu cầu mạng | Không có lỗi mới; không yêu cầu nào chứa toạ độ người dùng |

3. **Commit, push.** Claude `git add`; `[USER]` commit, push. Claude kiểm ci, deploy-web, Pages 0.9.0.
4. **GATE A — iPhone.** `[USER]`:
   1. Mở app tới khi Cài đặt ghi 0.9.0; thấy màn giải thích, bấm "Bật vị trí", cho phép.
   2. Thanh ghi "Gần tôi · 3 km"; trang chủ, vuốt thẻ, một nhóm và Yêu thích đều theo khu vực.
   3. Bấm "Tìm xa thêm", rồi "Hiện tất cả quán", rồi chọn một tỉnh khác, rồi "Về vị trí của tôi".
   4. Tắt hẳn app, mở lại: bắt đầu bằng "Gần tôi · 3 km". Báo lại iPhone có hỏi quyền lần nữa không.

### 5.2 Chặng B

5. Viết code, kiểm cục bộ, rồi kiểm trong trình duyệt như bước 2:

   | # | Kiểm | Mong đợi |
   |---|---|---|
   | K14 | Gõ địa chỉ trong "Chọn nơi xem" | Chưa bấm tìm thì không có yêu cầu nào tới Photon; bấm thì có kết quả; chọn thì thanh đổi theo P29 |
   | K15 | Photon lỗi (chặn yêu cầu) | Câu P30, chọn tỉnh vẫn được |
   | K16 | Form mới: dán link không có toạ độ | Dòng nhắc P36; "Tìm theo địa chỉ" điền sẵn địa chỉ rút gọn; chọn kết quả thì có toạ độ và câu P35 |
   | K17 | Form mới: dán "10.77253, 106.69804" vào ô tìm | Nhận ngay, không gọi mạng |
   | K18 | Form mới thiếu vị trí, bấm Lưu | Chặn trước khi gửi, báo lỗi, cuộn tới mục Vị trí |
   | K19 | Sửa quán cũ chưa có vị trí; sửa quán có vị trí rồi xoá vị trí | Không báo lỗi vị trí; báo lỗi vị trí. Kiểm bằng hàm kiểm tra của form, không gửi đi |
   | K20 | Gợi ý: gõ, chạm một gợi ý, "Xem tất cả", phím Tìm | Đúng P37, chạm một lần là mở |
   | K21 | Yêu cầu tới Photon | Chỉ có chữ đã gõ, không có toạ độ |

6. **Commit, push** như bước 3, Pages 0.10.0.
7. **GATE B — iPhone.** `[USER]`:
   1. "Chọn nơi xem" → gõ tên đường nhà một người quen → chọn: thấy quán quanh đó.
   2. Thêm một quán có thật bằng link "Chia sẻ" của Google Maps, bấm "Tìm theo địa chỉ", chọn, lưu. Mở Google Maps so vị trí: lệch khoảng bao nhiêu.
   3. Gõ vài chữ ở Tìm kiếm, chạm một gợi ý.
8. **Ghi kết quả.** Claude ghi mục "Kết quả", ghi "đã hoàn thành" vào Y2 trong file ý tưởng (không add file đó), cập nhật ghi nhớ; `[USER]` commit và push file này.

### 5.3 Sửa sau REVIEW

Kiểm trong trình duyệt ở khổ 428 × 926, vị trí giả bằng script. **Không ghi dữ liệu:** mọi yêu cầu ghi bị chặn trong trang; riêng yêu cầu ghi lượt vuốt và hoàn tác thì trang tự trả lời giả, không gửi tới máy chủ.

| # | Kiểm | Mong đợi |
|---|---|---|
| K22 | Trang vuốt, chưa có vị trí: vuốt 3 thẻ, bấm "Thử lại", hết giờ | Số thẻ còn lại và thẻ trên cùng không đổi; Hoàn tác vẫn lấy lại được thẻ thứ ba |
| K23 | Như K22 nhưng bị từ chối quyền | Bộ thẻ không đổi, có bảng chỉ cách bật lại |
| K24 | Như K22 nhưng lấy được vị trí; mở thẳng trang vuốt khi đã có quyền; từ một tỉnh/thành bấm "Về vị trí của tôi" | Bộ thẻ mới chỉ gồm quán gần; vòng xoay trước, không hiện quán cả nước rồi đổi; vòng xoay, không còn bộ thẻ cũ |
| K25 | Form mới để trống: bấm "Dùng vị trí hiện tại", bấm Lưu trước khi có vị trí; làm lại với link rút gọn | Vị trí về thì câu lỗi vị trí mất, lỗi các ô khác vẫn còn; xoá vị trí thì câu lỗi hiện lại |
| K26 | Form mới, chưa bấm Lưu, lấy vị trí | Không ô nào báo lỗi |

Không cần GATE trên iPhone: hai lỗi đều dựng lại và kiểm được trong trình duyệt.

---

## 6. Rủi ro và cách xử lý

| Rủi ro | Cách xử lý |
|---|---|
| **Lúc mới lên 0.9.0, "Gần tôi" gần như trống**, vì 6 trong 8 quán chưa có vị trí (số ngày 24/12) | Có câu báo số quán bị ẩn (P9), "Hiện tất cả quán" vẫn thấy hết, gõ tên vẫn ra. Muốn quán cũ hiện lại ở "Gần tôi" thì mở quán đó → Sửa → thêm vị trí |
| iPhone hỏi quyền vị trí mỗi lần mở app | Không điều khiển được từ web. GATE A bước 4 ghi lại thực tế; nếu phiền thì chỉ cách đặt "Cho phép" trong Cài đặt |
| Photon ngừng hoặc giảm tốc | P30. Vẫn còn GPS, link có toạ độ, dán toạ độ và chọn tỉnh/thành |
| Vị trí theo địa chỉ bị lệch | Người thêm nhìn thấy tên kết quả trước khi chọn, có câu P35. GATE B bước 2 đo độ lệch thật |
| Người dùng không lưu được quán vì không tìm ra vị trí | Bốn cách lấy vị trí (P33, P34). Còn vướng thì dừng, quay về PLAN |
| Ranh giới sai ở sát biên tỉnh | Sai số khoảng 250 m, chỉ ảnh hưởng "Hiện tất cả quán", không ảnh hưởng "Gần tôi" |
| Bộ thẻ đang vuốt bị xáo lại khi vị trí đổi | P15: phải rời app hơn 5 phút và đi hơn 200 m |
| App nặng thêm | Khoảng 100 KB sau khi nén, tải riêng, chỉ một lần |
| Chức năng hỏng sau khi lên bản mới | `git revert` commit của chặng rồi push. Dữ liệu không đổi định dạng nên bản cũ đọc được hết |

---

## 7. Checklist

```
IMPLEMENTATION CHECKLIST:

CHẶNG A (web 0.9.0)
1. Tạo shared/geo/hexLayers.ts, polygon.ts và hai file test; sửa distance.ts (mục 3.1, bảng X, G).
2. Tạo web/scripts/build-provinces.mjs và web/.prettierignore; chạy script một lần để tạo provinces.generated.json; kiểm đủ 63 tỉnh, không quá 450 KB (mục 3.2). Script báo lỗi ngoài dự kiến thì dừng, quay về PLAN.
3. Tạo features/provinces/provinceIndex.ts, useProvinces.ts và test (bảng V).
4. Sửa geolocation.ts, tạo locationConsent.ts và test, viết lại useCurrentPosition.ts (mục 3.3, C1).
5. Tạo features/place-scope/placeScope.ts và test (bảng R).
6. Tạo placeScopeContext.ts, usePlaceScope.ts, useScopedPlaces.ts, PlaceScopeProvider.tsx (mục 3.4).
7. Tạo LocationBar.tsx, LocationIntro.tsx, ScopePickerModal.tsx, FartherPlaces.tsx, placeScope.css (P3, P5, P11, P12, P27).
8. Gắn PlaceScopeProvider vào App.tsx; sửa usePlaceDistance.ts, PlaceDetailPage.tsx, PlaceInfoSheet.tsx (P26).
9. Sửa trang chủ: HomePage.tsx, NearbyCard.tsx, EmptyAreaCard.tsx, dailyPick.ts (P18–P20).
10. Tách PlaceListBody.tsx khỏi PlaceListPage.tsx mà chưa đổi hành vi, chạy test; rồi thêm P5, P9, P21–P23.
11. Sửa trang vuốt: SwipePage.tsx, SwipeDeckView.tsx, SwipeEmptyState.tsx (P24, P25).
12. Sửa SettingsPage.tsx (P40), privacy.html (P39, chặng A), docs/UI-REDESIGN.md (U10, U11, U19).
13. Đổi phiên bản web 0.9.0 (package.json dòng 3, package-lock.json dòng 3 và 9).
14. Chạy song song lint, typecheck, test, prettier --check trên file đã đổi; rồi build và check:size; kiểm file mới dùng LF. Sửa tới khi đạt.
15. Kiểm trong trình duyệt K1–K13, không ghi dữ liệu; [USER] đăng nhập nếu cần. Sai so với kế hoạch thì sửa code; cần đổi kế hoạch thì quay về PLAN.
16. Claude git add các file của chặng A và docs/PLAN-Y2.md (không add docs/DESIGN-IDEAS-2026-12.md); [USER] commit (không git add .) và push.
17. Claude kiểm ci, deploy-web và phiên bản 0.9.0 trên Pages; đỏ thì dừng.
18. [GATE A] [USER] Kiểm trên iPhone (mục 5.1, bước 4). Không đạt thì dừng, không sang chặng B.

CHẶNG B (web 0.10.0)
19. Tạo features/address-search/photonResponse.ts, addressQuery.ts, photonClient.ts và test (bảng Q, H).
20. Tạo AddressSearchResults.tsx, AddressSearchModal.tsx; xuất parseLatLngPair (P34).
21. Thêm tìm địa chỉ vào ScopePickerModal.tsx (P28–P30).
22. Tách PlaceFormLocation.tsx khỏi PlaceFormPage.tsx mà chưa đổi hành vi, chạy test; rồi thêm P33–P36.
23. Thêm placeFormSchemaWithLocation và test (L1, L2); PlaceFormPage.tsx chọn schema theo P31, P32 và cuộn tới mục Vị trí khi thiếu.
24. Tạo placeSuggestions.ts và test (bảng N), PlaceSuggestionList.tsx; gắn vào PlaceListPage.tsx (P37, P38).
25. Sửa privacy.html (P39, chặng B). Đổi phiên bản web 0.10.0.
26. Chạy lại mục 14.
27. Kiểm trong trình duyệt K14–K21 và chạy lại K3, K8, K12; không ghi dữ liệu.
28. Claude git add các file của chặng B và file này; [USER] commit, push.
29. Claude kiểm ci, deploy-web và phiên bản 0.10.0 trên Pages; đỏ thì dừng.
30. [GATE B] [USER] Kiểm trên iPhone (mục 5.2, bước 7).
31. Claude ghi mục Kết quả của file này, ghi "đã hoàn thành" vào Y2 trong docs/DESIGN-IDEAS-2026-12.md, cập nhật ghi nhớ, git add file này; [USER] commit, push.

SỬA SAU REVIEW (web 0.10.1)
32. (P42) placeScope.ts: thêm holdScope, có chú thích; placeScope.test.ts: thêm S1–S3. useScopedPlaces.ts: thêm tham số khu vực không bắt buộc. SwipePage.tsx: dùng khu vực đã giữ ở mọi chỗ (mục 3.7), cập nhật chú thích.
33. (P43) PlaceFormPage.tsx, hàm setLocation: shouldValidate của latitude = có vị trí mới, hoặc đã bấm Lưu; cập nhật chú thích.
34. Đổi phiên bản web 0.10.1 (package.json dòng 3, package-lock.json dòng 3 và 9).
35. Chạy lại mục 14.
36. Kiểm trong trình duyệt K22–K26 (mục 5.3) và chạy lại K18; không ghi dữ liệu.
37. Claude ghi kết quả REVIEW và kết quả 32–36 vào mục Kết quả; git add placeScope.ts, placeScope.test.ts, useScopedPlaces.ts, SwipePage.tsx, PlaceFormPage.tsx, package.json, package-lock.json và file này; [USER] commit, push một lần.
38. Claude kiểm ci, deploy-web, Pages 0.10.1, báo trong chat và cập nhật ghi nhớ. Đợt Y2 đóng.
```

---

## Kết quả

**Kết quả kiểm (2026-12-25).**

Chặng A (web 0.9.0):

- Mục 2: script tạo đủ 63 tỉnh/thành, file 345 KB; chạy hai lần ra kết quả giống hệt.
- Mục 14: prettier, typecheck, lint (0 lỗi, 1 cảnh báo có sẵn ở `PlaceFormPage.tsx`), vitest (446 test), build, check:size đều đạt.
- Mục 15: K1–K13 đạt trong trình duyệt, với vị trí giả và không ghi dữ liệu. Không yêu cầu mạng nào chứa toạ độ người dùng.
- Mục 16–17: commit `4a07116` (49 file); ci và deploy-web xanh; GitHub Pages phục vụ 0.9.0.
- Mục 18, GATE A trên iPhone: user báo đạt.

Chặng B (web 0.10.0):

- Mục 26: các bước như mục 14 đều đạt, vitest 479 test.
- Mục 27: K14–K21 đạt trong trình duyệt, không ghi dữ liệu. Photon chỉ nhận chữ đã gõ, `limit`, khung bao Việt Nam và `lang`; chưa bấm tìm thì không có yêu cầu nào. K3, K8, K12 chạy lại vẫn đạt.
- Mục 28–29: commit `fc3ec85` (26 file); ci và deploy-web xanh; GitHub Pages phục vụ 0.10.0.
- Mục 30, GATE B trên iPhone: user báo đạt.

Sửa sau REVIEW (web 0.10.1):

- Mục 32–34: sửa xong bộ thẻ vuốt (P42) và câu báo lỗi vị trí (P43).
- Mục 35: các bước như mục 14 đều đạt, vitest 482 test (thêm S1–S3).
- Mục 36: K22–K26 và K18 đạt trong trình duyệt, với vị trí giả; sáu yêu cầu ghi lượt vuốt và hoàn tác được trả lời giả trong trang, không yêu cầu ghi nào tới máy chủ. K22 thử thêm hai trường hợp: vuốt trong lúc app đang tìm vị trí, và app tự lấy lại sau 5 phút. K25 phần link rút gọn dùng câu trả lời giả của máy chủ đọc link.

**Chưa đo được.**

- GATE B bước 2: user không xem được vị trí tìm theo địa chỉ lệch bao nhiêu mét so với Google Maps. Câu "Có thể lệch vài trăm mét" của P35 vẫn là ước lượng.
- GATE A bước 4: user không nói iPhone có hỏi lại quyền vị trí khi mở lại app hay không.

**Lệch so với kế hoạch (để REVIEW).**

- P27: đang xem một tỉnh/thành đã chọn thì bảng không có dòng "Chỉ hiện các quán gần đó", vì cả tỉnh/thành không có tâm (P8).
- P12: thiết bị từ chối quyền thì app cũng nhớ là "để sau", nên lần mở sau không tự xin lại.
- P14: app tự đếm 10 giây song song với hạn 10 giây của trình duyệt, phòng khi trình duyệt không trả lời; vị trí về trễ hơn vẫn được dùng.
- P30: trong form, câu lỗi đổi đuôi thành "hoặc lấy vị trí bằng cách khác", vì form không chọn được tỉnh/thành.
- Form: tiêu đề ghi "Vị trí *" khi bắt buộc; bảng tìm địa chỉ có thêm câu nhắc dán được toạ độ.
- File ngoài bảng. Chặng A sửa thêm `HomeHeader.tsx`, `home.css`, `global.css`, `PlaceCard.tsx`. Chặng B thêm `useAddressSearch.ts`, `addressSearch.css`, `shared/keyboard/submitOnEnter.ts`, `FieldError.tsx`.
- Hàm và thuộc tính ngoài bảng: `queryLocationPermission`, `LOCATION_PERMISSION_STEPS`, `chooseCenter`, `chooseRange`, `chooseNearMe`, `scopeOrigin`, `locationOf`, `emptyScopeTitle`; `SwipeDeckView` nhận `emptyReason` thay `hasAnyPlace`. Có thêm vài test ngoài bảng.
- K11: trình duyệt trong app không cài được service worker nên kiểm làm hai phần. Khu vực và tỉnh/thành thử với mạng bị chặn trong trang; file tỉnh/thành đọc offline thử bằng Playwright, chưa đăng nhập.
- P39: trang quyền riêng tư giữ ngày hiệu lực 25/12/2026 ở chặng B, vì hai chặng lên cùng ngày.

**REVIEW (2026-12-25): `IMPLEMENTATION DEVIATES FROM PLAN`, thêm 8 chỗ lệch ngoài danh sách trên.** User chọn sửa 1 và 2, các chỗ còn lại để nguyên.

1. P24, P25: chưa có vị trí mà bấm "Thử lại" hoặc "Bật vị trí" không được thì bộ thẻ vuốt chạy lại từ đầu. Đã sửa ở P42.
2. P31: vị trí về sau lúc bấm Lưu thì câu "Cần có vị trí của quán" không tự mất. Đã sửa ở P43.
3. P5: câu "Quán gần nhất ngoài vùng này cách…" có lúc không phải quán gần nhất (0,6% trong 200.000 cặp điểm ngẫu nhiên, lệch nhiều nhất khoảng 3,3 km).
4. P38: chữ đứng sau dấu gạch nối bị xếp thấp hơn trong gợi ý tìm kiếm.
5. P15: 5 phút tính từ lần lấy vị trí gần nhất, không phải từ lúc rời app.
6. P21: "Gần tôi" không còn câu riêng cho trường hợp hết giờ chờ.
7. Mục 3.6: tên địa chỉ có kèm tỉnh/thành.
8. Vài câu và nút kế hoạch không nhắc: "Không tìm thấy địa chỉ nào.", "Đổi nơi xem" khi ngoài khu vực không còn quán, danh sách dự phòng khi không gợi ý nào khớp.
