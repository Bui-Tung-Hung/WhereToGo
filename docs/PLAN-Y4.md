# KẾ HOẠCH Y4: BẢN ĐỒ GẦN TÔI VÀ TÌM QUÁN Ở GIỮA CẢ NHÓM

Ngày: 2026-12-25. Chế độ: **PLAN**. Chưa thực hiện cho tới khi user gõ `ENTER EXECUTE MODE`.

**Nguồn:** ý Y4 trong danh sách ý tưởng thiết kế, và U11–U13, U35 trong `UI-REDESIGN.md`. User đã chốt:
- 1A trước: một người nhập vị trí của mọi người. 2A: điểm giữa là trung bình các vị trí. 3A: dùng chung trang bản đồ với Gần tôi, có nút "+ Thêm người".
- 2026-12-25: thẻ "Gần tôi" mở thẳng bản đồ; cả app theo điểm giữa; không nhớ vị trí bạn bè cho lần sau.

**Quy ước:**
- `[USER]` = bước chỉ user làm được. `[GATE]` = dừng, chờ kết quả. `P#` = mặc định, user duyệt cùng kế hoạch.
- User tự commit và push. Claude chỉ `git add` đúng file.
- Code theo skill `code-design-principles`: hàm thuần có test, dùng lại thứ đã có. Đợt này thêm đúng **một** thư viện: `maplibre-gl`.
- Chỉ sửa app (`web/`) và tài liệu. Không đổi database, không có bước sao lưu hay Studio.
- "Khu vực", "tâm", "lớp" dùng như trong `PLAN-Y2.md`.

---

## 0. Phạm vi

### 0.1 Hai chặng, mỗi chặng dùng được ngay

| Chặng | Web | Có gì |
|---|---|---|
| **A** | 0.11.0 | Trang Gần tôi thành bản đồ có ghim, lọc nhóm và tầm giá, nút chuyển sang danh sách |
| **B** | 0.12.0 | "+ Thêm người", điểm giữa, cả app theo điểm giữa, số km từng người phải đi |

Chặng B chỉ bắt đầu khi GATE của chặng A đạt.

### 0.2 Người dùng thấy gì khác

| Chỗ | Trước | Sau |
|---|---|---|
| Bấm thẻ "Gần tôi" | Danh sách quán gần | Bản đồ: chỗ bạn đứng, lục giác 3 km, ghim các quán. Nút "Danh sách" mở danh sách như cũ |
| Lọc ở Gần tôi | Nhãn, trạng thái, ô tìm | Thêm nhóm và tầm giá, áp dụng cho cả bản đồ lẫn danh sách |
| Bấm một ghim | Không có | Bảng thông tin nhanh trượt lên, có nút "Chỉ đường" |
| Hẹn bạn bè | Không có | (chặng B) "+ Thêm người": gõ địa chỉ hoặc chấm trên bản đồ. App đặt lục giác ở điểm giữa |
| Trang chủ, vuốt thẻ, tìm kiếm khi có nhóm | Không có | (chặng B) Thanh khu vực ghi "Giữa 3 người · 3 km", chỉ hiện quán ở giữa |

### 0.3 Không có trong đợt này

| Việc | Lý do |
|---|---|
| Phòng hẹn, gửi link cho bạn bè tự gửi vị trí (1B) | User chọn 1A trước |
| Nhớ vị trí, đặt tên bạn bè | User chọn không nhớ |
| Quãng đường đi thật, kẹt xe, chỉ đường trong app | App tính đường chim bay; "Chỉ đường" mở Google Maps như hiện nay |
| Bản đồ dùng khi mất mạng | Mất mạng thì có danh sách |
| Gộp nhiều ghim gần nhau thành một số | Chưa đủ quán để cần; xem mục 6 |
| Chấm vị trí quán trên bản đồ ở form thêm quán | Chưa có yêu cầu; làm sau dễ vì đã có bản đồ |

---

## 1. Bảng mặc định

### 1.1 Bản đồ (chặng A)

| # | Hạng mục | Mặc định |
|---|---|---|
| P1 | Thư viện | `maplibre-gl` ghim đúng bản `6.23.1` (không dấu `^`), vì thư viện ra bản mới rất dày và có nhiều sửa đổi cho iPhone. Giấy phép BSD-3 |
| P2 | Nguồn bản đồ | OpenFreeMap: miễn phí, không cần khoá, không giới hạn lượt; không cam kết chạy liên tục |
| P3 | Kiểu bản đồ | Sáng: `bright` (giống Google Maps nhất). Tối: `dark`, chữ tên đường và phường được làm sáng lên vì chữ gốc quá mờ. Theo chế độ sáng/tối của máy; máy đổi chế độ khi đang mở thì bản đồ đổi màu tại chỗ, giữ nguyên vùng đang xem. Đổi không được (mất mạng) thì giữ màu cũ |
| P4 | Tên trên bản đồ | Tên tiếng Việt trước, không có thì tên gốc. Bỏ biểu tượng quán ăn, quán nước có sẵn của bản đồ để không lẫn với ghim của app |
| P5 | **Hoàng Sa, Trường Sa** | Dữ liệu gốc ghi "Tam Sa" và chữ Trung Quốc ở Hoàng Sa, không có tên ở Trường Sa (mục 2.3). App bỏ mọi chữ và đường biên của dữ liệu gốc trong vùng hai quần đảo, bỏ mọi đường biên trên biển, và tự ghi "Quần đảo Hoàng Sa (Việt Nam)", "Quần đảo Trường Sa (Việt Nam)" không giới hạn mức thu phóng |
| P6 | Ghi nguồn | Góc bản đồ có dòng "OpenFreeMap © OpenMapTiles Data from OpenStreetMap" (bắt buộc), tự thu gọn thành chữ ⓘ khi kéo bản đồ. Cài đặt cũng ghi nguồn |
| P7 | Thao tác | Kéo, chụm hai ngón, chạm hai lần để phóng; nút + và − ở góc trên phải. Không xoay, không nghiêng. Kéo bản đồ từ sát mép trái **không** làm quay lại trang trước (cách của P31, `PLAN-Y1-Y3.md`); vuốt ở phần đầu trang vẫn quay lại |
| P8 | Dung lượng | Thư viện khoảng 425 KB sau khi nén, tải một lần và giữ trong máy cùng app. Mỗi màn hình bản đồ mới tải khoảng 0,5 MB; vùng đã xem thì trình duyệt giữ lại |

### 1.2 Trang Gần tôi (chặng A)

| # | Hạng mục | Mặc định |
|---|---|---|
| P9 | Mở trang | Có mạng thì mở ở bản đồ. Nút góc trên phải đổi giữa "Danh sách" và "Bản đồ"; đổi qua lại không tải lại bản đồ, không mất chữ đang tìm và bộ lọc của danh sách |
| P10 | Danh sách | Như hiện nay: ô tìm, nhãn, trạng thái, sắp gần trước, kéo xuống để làm mới, nút ＋ thêm quán, lời nhắc bật vị trí khi chưa có. Thêm bộ lọc nhóm và tầm giá dùng chung với bản đồ. Ô tìm, nhãn, trạng thái chỉ lọc danh sách. Bản đồ không có nút ＋ và không kéo để làm mới |
| P11 | Bộ lọc | Một hàng dưới thanh khu vực, thấy ở cả bản đồ lẫn danh sách: "Mọi giá ▾" rồi tới các nhóm. Không bắt buộc chọn (thay "nhóm bắt buộc" của U11). Mỗi lần chọn một nhóm, một phân khúc giá. Trong danh sách giá, mỗi dòng ghi tên và số tiền, ví dụ "Sinh viên RMIT (50.000 ₫ – 100.000 ₫)" |
| P12 | Lọc theo giá | Quán khớp khi khoảng giá của quán có phần chung với phân khúc. Quán không ghi giá thì ẩn khi đang lọc giá. Chỉ chạm nhau ở một đầu (quán 100–200 nghìn, phân khúc 50–100 nghìn) thì không tính. "Sinh viên" gồm cả quán rẻ hơn 20 nghìn, và ghi "Đến 50.000 ₫" |
| P13 | Ghim | Quán có vị trí, trong khu vực đang xem, khớp bộ lọc. Mỗi ghim có biểu tượng của nhóm đầu tiên |
| P14 | Bấm ghim | Mở bảng thông tin nhanh đang dùng ở trang chủ. Bản đồ dời để ghim nằm giữa phần còn thấy phía trên bảng, không đổi mức phóng |
| P15 | Hình trên bản đồ | Chấm xanh là chỗ bạn đứng. Viền lục giác bao các lớp đang mở. Xem cả tỉnh/thành hoặc cả nước thì không vẽ viền |
| P16 | Lúc bản đồ tự dời | Mở trang, đổi khu vực, "Tìm xa thêm", nhóm thay đổi. Đổi bộ lọc thì không dời. Phóng gần nhất tới mức thấy tên đường (mức 15), kể cả khi chỉ có một ghim. Nút ◎ đưa về khu vực đang xem |
| P17 | Phần dưới bản đồ | Nằm dưới bản đồ, không che bản đồ. Bình thường: "Quán gần nhất ngoài vùng này cách 14 km" và nút "Tìm xa thêm". Có quán khớp bộ lọc mà thiếu vị trí thì thêm "6 quán chưa có vị trí nên không có ghim.", kể cả khi xem cả tỉnh hay cả nước. Các trường hợp khác: bảng V ở mục 4.1. Không có gì để nói thì ẩn |
| P18 | Chưa có vị trí | Bản đồ hiện ghim cả nước; thanh khu vực có dòng nhắc bật vị trí như các trang khác. Bấm "Thử lại" thì ghim giữ nguyên trong lúc chờ (như P42 `PLAN-Y2.md`). Danh sách vẫn hiện lời nhắc bật vị trí như hiện nay, nên lúc này hai bên khác nhau là cố ý |
| P19 | Mất mạng, không mở được bản đồ | Mở trang lúc mất mạng: hiện danh sách, không có nút "Bản đồ". Có mạng lại thì nút hiện ra, app không tự nhảy sang bản đồ. Đang xem bản đồ mà mất mạng: giữ bản đồ. Bản đồ không mở được sau 15 giây (chỉ tính lúc app đang hiện), máy không hỗ trợ, hoặc iPhone thu hồi bộ nhớ đồ hoạ: hiện danh sách kèm "Không mở được bản đồ." và nút "Thử lại" (có khi có mạng) |

### 1.3 Tìm quán ở giữa (chặng B)

| # | Hạng mục | Mặc định |
|---|---|---|
| P20 | Nút "+ Thêm người" | Góc dưới trái bản đồ (danh sách không có). Bấm thì mở bảng "Ai cùng đi?". Có nhóm rồi thì nút ghi "3 người" |
| P21 | Người đầu tiên | Đã có vị trí thì "Tôi" có sẵn trong bảng. Vị trí của "Tôi" được chụp lại lúc mở bảng, không chạy theo khi bạn di chuyển, để điểm hẹn không đổi giữa chừng. Mở bảng mà chưa thêm ai thì khu vực chưa đổi |
| P22 | Thêm một người | Ba cách: "Tìm theo địa chỉ" (bảng có sẵn, dán toạ độ cũng được), "Chấm trên bản đồ", và "Vị trí của tôi" khi chưa có "Tôi". "Tôi" luôn đứng đầu bảng: thêm sau thì số của những người khác lùi một bậc. Trong bảng, mỗi người có tên và một dòng phụ: địa chỉ đã chọn, "Toạ độ đã dán", "Điểm chấm trên bản đồ", hoặc "Vị trí lúc thêm" với "Tôi" |
| P23 | Chấm trên bản đồ | Bảng đóng lại, một dấu ngắm đứng yên giữa bản đồ, kéo bản đồ để đưa đúng chỗ, bấm "Đặt ở đây" thì bảng mở lại với người mới. Có nút "Huỷ" |
| P24 | Số người và tên | Tối đa 10. Đủ 10 thì ba cách thêm ẩn đi, thay bằng câu "Tối đa 10 người." Tên theo thứ tự trong bảng: "Tôi", "Người 2", "Người 3"…; trên bản đồ ghi "Tôi" hoặc số đó. Không đặt tên riêng; sửa thì xoá rồi thêm lại, xoá thì số dồn lên |
| P25 | Điểm giữa | Trung bình vị trí mọi người (2A). Lục giác 3 km đặt tâm tại đó, "Tìm xa thêm" như bình thường |
| P26 | Cả app theo điểm giữa | Thanh khu vực ghi "Giữa 3 người · 3 km". Bấm "Hiện tất cả quán" thì vẫn còn nhóm, thanh ghi "Giữa 3 người · cả TP. Hồ Chí Minh". Tắt hẳn app, đăng xuất, chọn nơi khác hoặc bấm "Về vị trí của tôi" thì hết nhóm |
| P27 | Còn một người | Còn lại "Tôi" thì về "Gần tôi". Còn một người khác thì xem quanh người đó, thanh ghi "Gần Người 1 · 3 km". Xoá hết thì về "Gần tôi" |
| P28 | Thẻ "Gần tôi" khi đang có nhóm | Tên thẻ và tiêu đề trang ghi "Giữa 3 người" (một người: "Gần Người 1"); câu phụ của thẻ giữ nguyên. Bấm vào vẫn giữ nhóm; đang xem cả tỉnh thì về 3 km, như thẻ "Gần tôi" hiện nay |
| P29 | Số km từng người | Bảng thông tin nhanh (bản đồ, trang chủ, vuốt thẻ) có thêm dòng "Người 2: 4,0 km · Người 3: 5,2 km". Khoảng cách của bạn vẫn là "cách bạn 3,1 km" như hiện nay, tính từ chỗ bạn đang đứng. Danh sách Gần tôi sắp theo khoảng cách tới điểm giữa; các trang khác sắp như cũ |
| P30 | Ở quá xa nhau | Có người cách điểm giữa hơn 50 km thì bảng "Ai cùng đi?" ghi "Mọi người ở khá xa nhau, điểm giữa có thể không tiện." Vẫn dùng được |

### 1.4 Chung

| # | Hạng mục | Mặc định |
|---|---|---|
| P31 | Trang quyền riêng tư | Sửa mọi câu không còn đúng và thêm OpenFreeMap; câu chữ ở mục 3.5. Đổi ngày hiệu lực |
| P32 | Màn giải thích vị trí | Câu "Vị trí chỉ dùng trên máy bạn, không gửi đi đâu." đổi thành "App không gửi toạ độ của bạn đi đâu. Khi mở bản đồ, dịch vụ bản đồ biết vùng đang hiện trên màn hình." |

### 1.5 Bổ sung 2026-12-26, sau khi kiểm trong trình duyệt (chặng A)

Ba chỗ dưới đây chỉ lộ ra khi chạy thật và phải đổi kế hoạch, nên chờ user duyệt.

| # | Hạng mục | Đang bị gì | Sửa thành |
|---|---|---|---|
| P33 | Lúc nào thì coi là bản đồ đã mở được | Mất mạng giữa lúc đang tải thì màn hình có viền và ghim trên nền trống, app vẫn coi là đã mở được. Sự kiện `load` của thư viện phát cả khi mọi mảnh bản đồ đều hỏng (đã đo: danh mục mảnh hỏng, mọi mảnh hỏng) | Tính từ lúc **mảnh bản đồ đầu tiên về tới**. Mạng chậm thì bản đồ hiện ra sớm hơn, không phải chờ đủ mọi mảnh. Quá 15 giây không có mảnh nào thì hiện danh sách kèm "Không mở được bản đồ." như P19 |
| P34 | Khoảng chừa quanh ghim | Xem cả tỉnh hay cả nước thì ghim ở góc nằm dưới nút ◎, ghim ở mép trên bị cắt đầu | Khung nhìn tính theo ghim hoặc có người khác: chừa trên 64, phải 80, dưới 72, trái 32. Chỉ có viền lục giác thì giữ 32 đều bốn phía để vùng nằm giữa màn hình |
| P35 | Tuyến tàu biển ở kiểu sáng | Dữ liệu gốc vẽ các tuyến tàu bằng nét đứt nối đảo Hải Nam với Hoàng Sa, Trường Sa, nhìn như đường ranh | Bỏ lớp vẽ tuyến tàu, phà ở mọi nơi. Phà trong nước (Cát Bà, Phú Quốc) cũng không còn vẽ; đường, cầu không đổi |

Đã sửa trong code theo đúng kế hoạch hiện có, không cần duyệt lại:
- **P9:** Ionic chỉ ẩn trang khi bấm ‹, nên mở lại "Gần tôi" ra đúng phần xem dở. Giờ mở lại luôn ra bản đồ khi có mạng; quay lại từ trang chi tiết thì vẫn giữ phần đang xem.
- **P4:** dữ liệu gốc xếp một số quán cà phê, quán trà, tiệm bánh vào loại "cửa hàng", nên còn sót biểu tượng. Giờ bỏ nốt theo `subclass`.
- **P16:** vị trí về lúc trang đang ẩn thì bản đồ dời sai khung. Giờ chờ khung có kích thước rồi mới dời.

### 1.6 Sửa sau REVIEW (2026-12-26, web 0.12.1)

REVIEW thấy 11 chỗ lệch chưa ghi (danh sách ở mục Kết quả). User chọn sửa lệch 1, các chỗ còn lại để nguyên. P37 tìm ra khi viết P36: hai lỗi dùng chung một chỗ nhận biết "mở trang", sửa P36 mà bỏ P37 thì vuốt về từ trang chi tiết sẽ mất chỗ đang xem trên bản đồ.

| # | Hạng mục | Lỗi và cách sửa |
|---|---|---|
| P36 | Mở lại "Gần tôi" thì bản đồ về đúng khu vực | **Lỗi:** đã kéo hoặc phóng bản đồ, bấm ‹ rồi bấm lại thẻ "Gần tôi" thì bản đồ vẫn ở chỗ đã kéo, có khi không còn ghim nào trên màn hình, trong khi P16 ghi mở trang thì bản đồ tự về khu vực đang xem. **Sửa:** mỗi lần mở trang, bản đồ về khu vực đang xem ngay khi trang bắt đầu hiện, không có chuyển động. Đổi qua lại với danh sách, đổi bộ lọc thì vẫn giữ chỗ đang xem như hiện nay |
| P37 | Vuốt về từ trang mở sau "Gần tôi" thì giữ phần đang xem | **Lỗi (đã dựng lại ở 0.12.0):** đang xem danh sách, mở một quán rồi **vuốt mép trái** để về thì ra bản đồ; bấm ‹ thì vẫn ra danh sách, đúng P9 ở mục 1.5. Lúc bắt đầu vuốt, app nhận nhầm là người dùng mở trang. **Sửa:** vuốt về, vuốt nửa chừng rồi thả, hay bấm ‹ đều giữ nguyên phần đang xem (bản đồ hoặc danh sách) và chỗ đang xem trên bản đồ |

---

## 2. Những gì đã kiểm (2026-12-25)

Kiểm bằng bản vẽ thử ngoài dự án, vị trí giả, không đụng tới app.

### 2.1 Thư viện

- Bản 6.23.1 (ra ngày 21/12/2026). Đóng gói bằng Vite của dự án: file chính 1.037 KB, file chạy nền 505 KB, CSS 71 KB; đều dưới mức 2 MB mỗi file. Sau khi nén khoảng 270 + 144 + 10 KB.
- File chạy nền phải nạp bằng `maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url` rồi `setWorkerUrl` trước khi tạo bản đồ. Đã chạy bản đóng gói ở đúng đường dẫn `/WhereToGo/` và chế độ dev: hiện bản đồ, không lỗi, không phải chỉnh gì thêm.
- Đã đóng gói với cách chia file của dự án: trang mở đầu không nạp trước thư viện, chỉ nạp khi gọi.
- Cần WebGL2. Không có thì lúc tạo bản đồ sẽ ném lỗi, nên phải bắt lỗi.
- Kéo bản đồ bắt đầu trên một ghim (chuột và chạm) không bị tính là bấm ghim.
- Có báo cáo bản 6 bị trắng trên iPhone thật iOS 26.5, nhóm phát triển đóng mà không tìm ra nguyên nhân ([issue 8002](https://github.com/maplibre/maplibre-gl-js/issues/8002)). Vì vậy có GATE 0.

### 2.2 OpenFreeMap

- Điều khoản ([tos](https://openfreemap.org/tos/)): miễn phí, dùng thương mại được, có thể ngừng bất cứ lúc nào. Chính sách riêng tư ghi nhật ký thường không lưu IP và đường dẫn, không cookie ([privacy](https://openfreemap.org/privacy/)).
- Mọi thứ tải từ một tên miền `tiles.openfreemap.org`. Mảnh bản đồ được trình duyệt giữ lâu dài.
- Tháng 5/2026 từng chặn nhầm vài trang web thật trong khi `localhost` vẫn chạy, nên phải kiểm lại trên GitHub Pages.
- Phương án thay nếu ngừng: máy chủ công cộng VersaTiles (miễn phí, không khoá), nhưng tên trường dữ liệu khác nên phải sửa `mapStyle.ts`.

### 2.3 Chữ trên bản đồ

- Mặc định hiện tên tiếng Anh ("Ho Chi Minh City"). Đổi sang `name:vi` rồi `name` thì đủ dấu tiếng Việt.
- Hoàng Sa: hiện "Tam Sa", "七连屿", "永乐群岛". Trường Sa: không có tên quần đảo. Kiểu tối còn vẽ đường biên quanh hai quần đảo. Đã thử đúng vùng và đúng cách của P5 trên cả `bright` và `dark`, 9 khung nhìn, mức 3,6 tới 12,5: trong vùng chỉ còn hai nhãn tiếng Việt, không chữ Trung Quốc, không đường biên; Puerto Princesa và Sabah vẫn hiện bình thường; không lỗi.
- Báo chí đã đưa tin doanh nghiệp bị phạt vì đăng bản đồ thiếu hai quần đảo ([Nhân Dân](https://nhandan.vn/ocop/xu-phat-mot-doanh-nghiep-dang-hinh-ban-do-viet-nam-khong-the-hien-day-du-chu-quyen-quoc-gia-post813938.html)). Chưa tra kỹ quy định nào áp dụng cho app.

---

## 3. Thiết kế code

### 3.1 Chặng A: phần dùng chung

| File | Thay đổi |
|---|---|
| `web/package.json` | Thêm `"maplibre-gl": "6.23.1"` vào `dependencies` |
| `web/vite.config.ts` | `VENDOR_CHUNKS` thêm nhóm `maplibre` với đường dẫn `/node_modules/maplibre-gl/`. Không cần sửa gì khác: đã thử cả chế độ dev lẫn bản đóng gói (mục 2.1) |
| `web/src/shared/geo/hexLayers.ts` | Tách hai hàm nội bộ `toPlane(origin, point)`, `fromPlane(origin, x, y)` từ công thức đang có. Thêm `hexAreaOutline(origin, layer): LatLng[]`: các đỉnh của viền ngoài vùng gồm các lớp 1 tới `layer`, đi một vòng, không lặp đỉnh đầu; số đỉnh là `12 × (layer − 1) + 6` (đã tính thử, khớp với `hexLayerOf` hiện có). Lớp 1 là 6 đỉnh của một ô. Từ lớp 2: đi theo thứ tự các ô của lớp ngoài cùng, ô ở góc góp 3 cạnh, ô ở giữa cạnh góp 2 cạnh |
| `web/src/shared/money/priceSegments.ts` | Thêm `overlapsSegment(price: BarEnds<number \| null>, segment: PriceSegment): boolean` theo P12. Cả hai đầu trống thì `false`. Giá từ trống tính là 0, giá đến trống là vô hạn (như `isWithin`). Phân khúc đầu tiên thì đầu dưới tính là 0. Khoảng thật thì so sánh chặt hai đầu; một mức giá duy nhất (từ bằng đến) thì tính cả hai mép. Thêm `segmentOptionLabel(segment)`: tên kèm `formatVndRange`, phân khúc đầu tiên ghi "Đến 50.000 ₫" |
| `web/src/features/places/placeFilters.ts` | `PlaceFilterCriteria` thêm `priceSegment?: PriceSegment \| null`; `filterPlaces` dùng `overlapsSegment` |
| `web/src/shared/hooks/useMediaQuery.ts` (mới) | `useMediaQuery(query): boolean`, chuyển phần thân của `usePrefersReducedMotion` sang. `usePrefersReducedMotion.ts` gọi lại hook này, giữ nguyên tên và kết quả |
| `web/src/shared/hooks/useKeepTouchesInside.ts` (mới) | `useKeepTouchesInside(ref)`: chuyển `useEffect` của P31 từ `RangeBar.tsx` sang. `RangeBar.tsx` dùng lại hook |
| `web/src/shared/hooks/useIsPageActive.ts` (mới) | `useIsPageActive(): boolean`: app đang hiện (`visibilitychange`) và trang đang mở (`useIonViewDidEnter`, `useIonViewDidLeave`). Lúc đầu coi trang là đang mở. Không dùng `useIonViewWillLeave`: vuốt quay lại rồi thả ra giữa chừng vẫn phát sự kiện đó, làm trang bị coi là đã đóng |
| `web/src/features/place-scope/useHeldScope.ts` (mới) | `useHeldScope(): ResolvedScope`: chuyển đoạn `useState` + `holdScope` từ `SwipePage.tsx` sang. `SwipePage.tsx` dùng lại hook |

### 3.2 Chặng A: bản đồ (`web/src/features/map/`, mới)

Chỉ `mapLibrary.ts` nạp thư viện lúc chạy, bằng `import()`; các file khác chỉ dùng `import type`, nên trang chủ không phải tải thư viện vào bộ nhớ.

| File | Nội dung |
|---|---|
| `mapLibrary.ts` | `loadMapLibrary()`: nạp song song thư viện, đường dẫn file chạy nền và CSS; gọi `setWorkerUrl`; trả về module |
| `mapStyle.ts` | Hàm thuần `adaptMapStyle(style, theme): StyleSpecification`, không sửa đối số: (a) lớp chữ có dùng `name` thì đổi `text-field` thành `coalesce(name:vi, name)`, lớp chỉ dùng `ref` giữ nguyên; (b) mọi lớp chữ thêm điều kiện không nằm trong vùng hai quần đảo (`within`); (c) mọi lớp của `boundary` thêm điều kiện đó và `maritime` khác 1; (d) lớp `poi` bỏ các loại chỗ ăn uống; (e) kiểu tối thì chữ tên thành `#a8a29e`, viền chữ `#0c0a09`; (f) thêm nguồn và lớp hai nhãn quần đảo, luôn hiện. Vùng Hoàng Sa: khung kinh độ 110,8–113,2, vĩ độ 15,4–17,5. Vùng Trường Sa: đa giác (111; 6,5) (113,5; 6,5) (116,3; 8,3) (117; 9,5) (117,5; 12,2) (111; 12,2), tránh Palawan và Sabah. Nhãn đặt tại (112; 16,5) và (114; 9,8) |
| `fetchMapStyle.ts` | `fetchMapStyle(theme, signal)`: tải `https://tiles.openfreemap.org/styles/bright` hoặc `/dark`, không gửi kèm đăng nhập, rồi `adaptMapStyle`. Lỗi mạng hoặc HTTP thì ném `new AppError('map_unavailable', 'Map style unavailable', cause)`. `errors.ts` không đổi vì trang luôn hiện câu cố định của P19 |
| `mapCamera.ts` | Hàm thuần `cameraPoints(scope, pins, people): LatLng[]`: xem "gần" thì là viền lục giác và mọi người; `locating` thì khung Việt Nam; còn lại là các ghim; rỗng thì trả hai góc của khung Việt Nam. `toBounds(points)`: góc tây nam và đông bắc. Hằng số `CAMERA_OPTIONS = { padding: 32, maxZoom: 15 }`. **P34 đổi:** xem mục 3.6 |
| `useMapInstance.ts` | Hook giữ một bản đồ. Nhận phần tử chứa, `theme`, khung nhìn ban đầu; trả `{ map, status }` với `status` là `loading` / `ready` / `failed`. Nạp thư viện và kiểu song song, tạo `Map` trong `try/catch` với `bounds` ban đầu. Thành `failed` khi: nạp lỗi; tạo lỗi; 15 giây chưa có sự kiện `load` (**P33 đổi:** xem mục 3.6); hoặc mất ngữ cảnh đồ hoạ quá 3 giây. Hai bộ đếm này chỉ chạy khi `isActive` (app đang hiện và trang đang mở); hết `isActive` thì dừng, `isActive` lại thì đếm từ đầu. `isActive` lấy từ `useIsPageActive`. Đổi `theme`: tải kiểu mới rồi `setStyle`; lỗi thì giữ kiểu cũ; bỏ kết quả của lần đổi cũ hơn. Gỡ thì `map.remove()`. Ghi `logger.warn('map_failed', { reason })`, không ghi toạ độ |
| `mapOptions.ts` | Hằng số tuỳ chọn khi tạo bản đồ: `dragRotate: false`, `pitchWithRotate: false`, `touchPitch: false`, `maxPitch: 0`, tắt xoay của `touchZoomRotate` và bàn phím, `attributionControl: { compact: true }`, `NavigationControl({ showCompass: false })` ở góc trên phải, `locale` tiếng Việt |
| `MapMarker.tsx` | Gắn nội dung React vào bản đồ: tạo một `div` một lần, thêm `Marker`, vẽ con bằng `createPortal`; đổi toạ độ thì `setLngLat`; gỡ thì `remove()` |
| `PlacePin.tsx` | Ghim quán: `<button>` vùng bấm 44 × 44, `aria-label` là tên quán, biểu tượng nhóm; ghim đang chọn to hơn và nằm trên |
| `AreaOutline.tsx` | Vẽ và cập nhật viền lục giác bằng một nguồn GeoJSON, một lớp nền rất nhạt và một lớp viền. Nối thêm đỉnh đầu vào cuối để khép vòng; toạ độ theo thứ tự kinh độ, vĩ độ. Thêm lại nguồn và lớp ở mỗi sự kiện `style.load`, vì đổi sáng/tối làm mất chúng |
| `PlaceMap.tsx` | Ghép các phần trên. Props: `theme`, `scope`, `pins`, `userPosition`, `selectedPlaceId`, `onSelect`, `onStatusChange`, `children` (phần nằm đè lên bản đồ). Dời bản đồ (P16) khi `scopeKey` khác với lần dời gần nhất, hoặc khi có ghim lần đầu mà khu vực không có lục giác. Trang đang ẩn thì chờ tới khi `isActive`, gọi `map.resize()` rồi mới dời. (**P36 thêm:** mỗi lần mở trang, xem mục 3.7.) Lần dời đầu không có chuyển động. Khi chọn ghim: phần còn thấy là từ mép trên bản đồ tới 40% chiều cao màn hình (bảng cao 60%), `panTo` với `offset` để ghim vào giữa phần đó. Đang `loading` thì có vòng xoay "Đang mở bản đồ". Có nút ◎. Dùng `useKeepTouchesInside`. Nơi gọi đặt `key` theo số lần thử lại |
| `map.css` | Màu ghim, chấm vị trí, nút đè lên bản đồ; dòng ghi nguồn chừa `safe-area` dưới khi không có phần dưới bản đồ |

### 3.3 Chặng A: các trang

| File | Thay đổi |
|---|---|
| `web/src/features/places/PlaceListContent.tsx` (mới) | Chuyển từ `PlaceListPage` khối `.wtg-page`: ô tìm, gợi ý, nhãn, trạng thái, sắp xếp, `PlaceListBody`, cùng mọi `useState` của chúng. Props: `mode`, `categoryId`, `priceSegment`, `favoritesOnly`, `emptyTitle`, `emptyMessage`. Đang lọc nhóm hoặc giá từ trang Gần tôi thì `hasExtraFilter` là `true` |
| `web/src/features/places/AddPlaceFab.tsx` (mới) | Nút ＋ đang nằm trong `PlaceListPage` |
| `web/src/features/places/PlaceListPage.tsx` | Còn khung trang, tiêu đề lớn, thanh khu vực, kéo làm mới, `OfflineBanner`, `PlaceListContent`, `AddPlaceFab`. Bỏ prop `mode` (luôn là `explore`). Không đổi gì với người dùng |
| `web/src/features/places/useRefreshPlaces.ts` (mới) | `handleRefresh` đang nằm trong `PlaceListPage` (lấy lại vị trí, quán, nhãn), dùng cho cả hai trang |
| `web/src/features/nearby/NearbyFilters.tsx` (mới) | Hàng lọc P11 trong một `IonToolbar`: `IonSelect` kiểu `action-sheet` cho giá, rồi `CategoryFilterBar` cuộn ngang |
| `web/src/features/nearby/mapPanel.ts` (mới) | Hàm thuần `mapPanelState(input)`: chọn câu và nút cho phần dưới bản đồ theo bảng V (mục 4.1). `countWithoutPin(places)`: số quán có `locationOf` là `null` |
| `web/src/features/nearby/NearbyMapPanel.tsx` (mới) | Vẽ kết quả của `mapPanelState`; dùng lại `FartherPlaces` |
| `web/src/features/nearby/NearbyPage.tsx` (mới) | Trang duy nhất của `/nearby`, theo cây và bảng trạng thái ngay dưới đây. Giữ `view`, nhóm, phân khúc giá, `mapStatus`, số lần thử lại, id quán đang mở bảng. Khu vực của bản đồ lấy từ `useHeldScope`; danh sách tự lấy như hiện nay |
| `web/src/app/App.tsx`, `web/src/features/categories/CategoryPlacesPage.tsx` | `/nearby` → `NearbyPage`; các nơi khác bỏ `mode`. Sửa chú thích của `App`, `NearbyCard` cho khớp |
| `web/src/features/settings/SettingsPage.tsx` | Phần nguồn dữ liệu thêm "Bản đồ: OpenFreeMap, © OpenMapTiles, © OpenStreetMap" |
| `web/src/features/place-scope/LocationIntro.tsx` | Câu của P32 |
| `web/public/privacy.html` | Mục 3.5, các dòng chặng A |
| `docs/UI-REDESIGN.md` | U11: trang hỏi được thay bằng bộ lọc trên bản đồ (user chọn 2026-12-25). U12, U13, U35: làm ở `PLAN-Y4.md` |

**Cây của `NearbyPage`:**
- `IonHeader`: thanh tiêu đề (nút quay lại, "Gần tôi", nút đổi "Danh sách"/"Bản đồ" ở `slot="end"`) → `LocationBar` → `NearbyFilters` → `OfflineBanner` khi mất mạng. Không dùng tiêu đề lớn thu gọn (`collapse="condense"`), vì bản đồ không cuộn nên tiêu đề sẽ không bao giờ hiện.
- `IonContent`, `scrollY` chỉ bật ở danh sách:
  - Khung bản đồ ở `slot="fixed"`, chiếm hết phần nội dung, xếp dọc: `PlaceMap` lấy phần còn lại, `NearbyMapPanel` ở dưới. Đã gắn thì **giữ nguyên** khi xem danh sách, chỉ ẩn bằng `visibility: hidden`.
  - `IonRefresher`, tắt ở bản đồ.
  - Danh sách: khối "Không mở được bản đồ." (nếu có), rồi `PlaceListContent mode="nearby"`. Gắn từ lần đầu được xem và giữ luôn, ẩn bằng `display: none`; quay lại thì danh sách ở đầu trang.
  - `AddPlaceFab`, chỉ ở danh sách.
- `PlaceInfoSheet theme="home"`.

**Trạng thái của `NearbyPage`:** `view` ban đầu là `map` khi có mạng, `list` khi không. `isMapStarted` bật lần đầu `view` là `map`, rồi giữ luôn.

| Tình huống | Đang hiện | Nút đổi | Câu báo |
|---|---|---|---|
| Có mạng, bản đồ đang tải hoặc đã xong | Theo `view` | Có | Không |
| Mất mạng, bản đồ chưa bắt đầu | Danh sách | Ẩn | `OfflineBanner` |
| Mất mạng, bản đồ đã bắt đầu | Theo `view`; đang tải dở thì thành `failed` sau 15 giây | Có | `OfflineBanner` |
| Bản đồ `failed` | Danh sách | Ẩn | "Không mở được bản đồ." và "Thử lại" (ẩn khi mất mạng). Bấm thì tạo lại bản đồ và chuyển `view` về `map` |

### 3.4 Chặng B

| File | Thay đổi |
|---|---|
| `web/src/shared/geo/distance.ts` | Thêm `averagePoint(points): LatLng` (trung bình vĩ độ và kinh độ). Mảng rỗng thì ném lỗi |
| `web/src/features/place-scope/placeScope.ts` | Kiểu `GroupPerson` (`id`, `isMe`, `label` là dòng phụ ở P22, toạ độ). `ScopeCenter` thêm `{ kind: 'group'; people: readonly GroupPerson[] }`. Hàm thuần `chooseGroup(people): ScopeChoice` theo P27. `groupLabel(people)`: "Giữa N người", một người thì "Gần Người 1". `resolveScope`: tâm của nhóm là `averagePoint`. `scopeLabel`: `groupLabel` kèm "· 3 km", "· cả {tỉnh}" hoặc "· cả nước". `chooseNearMe`: đang có nhóm thì giữ nhóm; độ rộng là cả tỉnh thì về "gần", lớp 1 (P28) |
| `web/src/features/place-scope/placeScopeContext.ts`, `PlaceScopeProvider.tsx` | Thêm `chooseGroup(people)`. `requestLocation` trả về vị trí vừa lấy, `null` khi không lấy được; nơi gọi cũ không đổi |
| `web/src/features/location/useCurrentPosition.ts` | `refresh` trả vị trí khi lấy được, `LocationError` khi lỗi, `null` khi đã có lần gọi mới hơn mà lần này lỗi |
| `web/src/features/group/groupPeople.ts` (mới) | Hàm thuần: `MAX_PEOPLE = 10`; `startingPeople(choice, position)`: nhóm đang có, hoặc `[Tôi]`, hoặc rỗng (P21); `personName(person, index)`: "Tôi" hoặc "Người {index + 1}"; `addPerson(people, person)`: "Tôi" vào đầu, người khác vào cuối, đủ 10 thì giữ nguyên; `isFarApart(people)` (P30, 50 km); `groupDistances(people, place): { name, meters }[]`, bỏ "Tôi" (P29) |
| `web/src/features/group/GroupSheet.tsx` (mới) | `IonModal` mốc như `PlaceInfoSheet`, tiêu đề "Ai cùng đi?" (P20–P24, P30): mỗi người có tên, dòng phụ, khoảng cách tới điểm giữa (từ 2 người), nút xoá; ba nút thêm; nút "Xong". Nhận `people`, `onChange`; `NearbyPage` cập nhật danh sách nháp rồi gọi `chooseGroup` ngay. Dùng lại `AddressSearchModal`. "Vị trí của tôi" dùng `position` đang có, chưa có thì `requestLocation()`; trả `null` thì hiện "Không lấy được vị trí hiện tại. Thử lại, hoặc nhập địa chỉ." |
| `web/src/features/group/PersonPin.tsx` (mới) | Chấm tròn ghi "Tôi" hoặc số, nằm trên chấm xanh; không bấm được; có tên cho trình đọc màn hình |
| `web/src/features/map/MapPointPicker.tsx` (mới) | P23: dấu ngắm giữa bản đồ, "Đặt ở đây", "Huỷ"; nhận `map` từ `PlaceMap`, đọc `map.getCenter()` |
| `web/src/features/map/PlaceMap.tsx` | Nhận thêm `people`: vẽ `PersonPin` và chấm điểm giữa; khung nhìn gồm cả mọi người. Nhận `picking: { onPick, onCancel } \| null`: khác `null` thì vẽ `MapPointPicker`, tắt nút ◎ và không cho bấm ghim |
| `web/src/features/nearby/NearbyPage.tsx` | Nút "+ Thêm người" (chỉ khi bản đồ `ready`), mở `GroupSheet`, chế độ chấm trên bản đồ (P23). Giữ danh sách nháp `draftPeople`: lấy bằng `startingPeople` khi bấm nút, bảng và chế độ chấm cùng sửa danh sách này, bỏ khi bảng đóng hẳn. Nhờ vậy xoá "Tôi" rồi chấm bản đồ thì "Tôi" không tự hiện lại. "Huỷ" thì mở lại bảng với danh sách cũ. Đang chấm thì ẩn phần dưới, nút đổi và nút "+ Thêm người", ghim không bấm được. Tiêu đề trang theo P28 |
| `web/src/features/home/NearbyCard.tsx` | P28: `label` và `ariaLabel` là `groupLabel` khi có nhóm; `prompt` giữ nguyên |
| `web/src/features/places/PlaceInfoSheet.tsx`, `PlaceInfoHeader.tsx` | P29: `PlaceInfoSheet` tự lấy nhóm từ `usePlaceScope`; `PlaceInfoHeader` nhận thêm `groupText` không bắt buộc, vẽ một dòng dưới dòng giá |
| `web/public/privacy.html` | Mục 3.5, các dòng chặng B |

### 3.5 Câu chữ trang quyền riêng tư

| Chỗ | Chặng | Câu mới |
|---|---|---|
| Mục 1, "Vị trí hiện tại", từ "Vị trí không được gửi đi đâu" tới hết | A | "Ứng dụng không gửi toạ độ của bạn đi đâu; chỉ lưu khi bạn bấm lấy vị trí hiện tại cho một quán rồi lưu quán đó. Khi bạn mở bản đồ, dịch vụ bản đồ biết vùng đang hiện trên màn hình, thường là quanh chỗ bạn (mục 4)." |
| Mục 4, danh sách dịch vụ | A | "…, Google (đăng nhập), Photon (tìm địa chỉ) và OpenFreeMap (bản đồ). Tailscale, Vercel, GitHub Pages, Google, Photon và OpenFreeMap là dịch vụ nước ngoài." |
| Mục 4, đoạn mới sau đoạn Photon | A | "OpenFreeMap chỉ được gọi khi bạn mở bản đồ. Nó nhận yêu cầu tải hình của vùng đang hiện trên màn hình và địa chỉ IP của bạn, **không nhận toạ độ hay tài khoản của bạn**." |
| Tiếng Anh, câu "It is not sent anywhere…" | A | "The app does not send your coordinates anywhere, unless you save them as a place's location. When you open the map, the map service can tell which area is on your screen, usually around you." |
| Tiếng Anh, danh sách dịch vụ | A | "…, Google (sign-in), Photon (address search) and OpenFreeMap (map); the last six are foreign services." |
| Tiếng Anh, sau câu Photon | A | "OpenFreeMap is called only when you open the map; it receives requests for the area on your screen and your IP address, not your coordinates or account." |
| Mục 1, dòng mới sau "Vị trí hiện tại" | B | "**Vị trí của người đi cùng** mà bạn nhập để tìm quán ở giữa: chỉ nằm trong bộ nhớ của ứng dụng trên máy bạn, mất khi bạn đóng ứng dụng, không được lưu và không gửi lên máy chủ. Nếu bạn tìm bằng địa chỉ thì Photon nhận địa chỉ đó." |
| Mục 4, đoạn OpenFreeMap | B | Thêm: "Vùng đó có thể là quanh chỗ người đi cùng." |
| Tiếng Anh, sau câu về vị trí | B | "Locations you enter for people going with you stay in the app's memory on your device and are lost when you close it; if you search by address, Photon receives that address." |

**Không đổi ở cả hai chặng:** `supabase/`, `server/`, `jobs/`, `selfhost/`, `.github/`, `placeRepository.ts`, `placePayload.ts`, form quán, cách lưu và duyệt quán.

### 3.6 Bổ sung cho chặng A (P33–P35)

| File | Thay đổi |
|---|---|
| `web/src/features/map/useMapInstance.ts` | P33: hàm trong file `onFirstTile(map, onShown)` nghe `sourcedata`; gặp sự kiện có `source.type` là `vector` và `tile.state` là `loaded` thì gỡ mình ra rồi gọi `onShown`. Thay cho `map.once('load', …)`. Bộ đếm 15 giây không đổi. P34: nhận `initialFraming` thay cho `initialBounds`, tạo `Map` với `bounds` và `fitBoundsOptions` lấy từ đó |
| `web/src/features/map/mapCamera.ts` | P34: kiểu `MapFraming = { bounds, options: { padding, maxZoom } }` và hàm thuần `frameArea(scope, pins, people): MapFraming`, gộp `cameraPoints`, `toBounds` và khoảng chừa. `scope.kind` là `near` và `people` rỗng thì chừa 32 đều; còn lại `{ top: 64, right: 80, bottom: 72, left: 32 }`. `maxZoom` luôn 15. Bỏ `CAMERA_OPTIONS` |
| `web/src/features/map/mapOptions.ts` | Bỏ `fitBoundsOptions` |
| `web/src/features/map/PlaceMap.tsx` | Một `framing` (`useMemo`) dùng cho lần tạo, mọi lần dời và nút ◎ |
| `web/src/features/map/mapStyle.ts` | P35: bỏ hẳn lớp có `source-layer` là `transportation` mà điều kiện lọc có `"ferry"`. Không thêm điều kiện vào các lớp đường khác, vì lớp đường sắt dùng kiểu điều kiện cũ, trộn hai kiểu thì thư viện báo lỗi |

Chặng B dùng `frameArea` với `people` thật, không thêm hằng số nào.

### 3.7 Sửa sau REVIEW (P36, P37)

| File | Thay đổi |
|---|---|
| `web/src/shared/hooks/useOnPageOpen.ts` (mới) | Chuyển hàm `useOnPageOpen(onOpen)` từ `NearbyPage.tsx` sang. P37: ghi lại `routeInfo.pathname` ở lần vẽ đầu (`useState`), đó là đường dẫn của trang; chỉ gọi `onOpen` khi `routeAction` là `push` **và** `routeInfo.pathname` hiện tại bằng đường dẫn đó. Danh sách phụ thuộc của `useIonViewWillEnter` gồm mọi giá trị đang dùng. Cập nhật chú thích: lúc bắt đầu vuốt về, Ionic đã báo trang sắp hiện trong khi thông tin đường dẫn còn là của trang đang rời |
| `web/src/features/nearby/NearbyPage.tsx` | Dùng lại hook trên, bỏ hai import không còn dùng |
| `web/src/features/map/PlaceMap.tsx` | P36, đều trong `useFollowScope`: (a) gộp phần dời bản đồ thành một hàm trong hook (`useCallback`), nhận bản đồ và có chuyển động hay không, làm theo thứ tự: khung chưa có kích thước thì thôi, không ghi nhớ gì; ghi nhớ khu vực; `map.resize()`; `fitBounds` theo `framing`. (b) `follow` giữ nguyên điều kiện và cách chọn chuyển động, chỉ gọi hàm này. (c) Thêm `useOnPageOpen`: bản đồ đã tạo thì gọi hàm này, không chuyển động; không xét `isActive` hay đang chấm, vì lúc trang bắt đầu hiện hai giá trị đó còn là của lần trước. Cập nhật chú thích |

- **Ghi nhớ khu vực trước `map.resize()`**, vì hàm đó luôn phát sự kiện `resize` mà `follow` đang nghe.
- **Đã từng có ghim** (`hadPins`) ghi là: đang có ghim, hoặc vẫn khu vực đó và lần trước đã có ghim. Nếu không, mở lại trang lúc bộ lọc không khớp quán nào (xem cả nước) rồi đổi bộ lọc thì bản đồ dời, trái P16.
- Lúc trang bắt đầu hiện thì khung bản đồ đã có đủ kích thước (đo được 428 × 690), nên bản đồ đúng chỗ trước khi trang trượt vào. Đã thử `resize` rồi `fitBounds` đúng lúc đó trên trang đang chạy: đúng khu vực, không lỗi.
- Đo lúc trang sắp hiện: bấm thẻ thì đường dẫn là `/nearby`, `push`; bắt đầu vuốt về thì là `/places/…`, `push`; vuốt xong hoặc bấm ‹ thì là `/nearby`, `pop`.
- Không chọn cách chỉ xoá khu vực đã nhớ rồi chờ trang hiện xong: trang trượt vào với chỗ cũ rồi mới nhảy; và nếu bản đồ tạo xong trước khi trang báo mở thì lần đổi bộ lọc kế tiếp sẽ làm bản đồ dời, trái P16.
- Không có hàm thuần mới nên không thêm test ở mục 4.

---

## 4. Test hàm thuần

### 4.1 Chặng A

| # | Hàm | Trường hợp | Mong đợi |
|---|---|---|---|
| H1 | `hexAreaOutline` | Lớp 1 | 6 đỉnh, mỗi đỉnh cách tâm 3.000 m (sai số dưới 1%) |
| H2 | | Lớp 2, 3 | 18 và 30 đỉnh, không trùng nhau |
| H3 | | Đỉnh xa nhất của lớp 1–4, đổi ra km rồi làm tròn | Bằng `hexLayerReachKm` (3, 8, 13, 18) |
| H4 | | Trung điểm mỗi cạnh, dịch 50 m vào trong và ra ngoài | `hexLayerOf` ra đúng lớp đó và lớp kế tiếp |
| M1 | `adaptMapStyle` | Lớp chữ dùng `name`; lớp chỉ dùng `ref` | Đổi sang `coalesce(name:vi, name)`; giữ nguyên |
| M2 | | Mọi lớp chữ gốc | Có điều kiện `within` của hai quần đảo, giữ điều kiện cũ |
| M3 | | Lớp `boundary` | Có `within` và `maritime` khác 1 |
| M4 | | Hai nhãn quần đảo | Có đủ "Hoàng Sa", "Trường Sa", đều kèm "(Việt Nam)", nằm trong hai vùng, không giới hạn mức thu phóng |
| M5 | | Lớp `poi` | Loại các chỗ ăn uống |
| M6 | | Kiểu tối; kiểu sáng | Đổi màu chữ; không đổi |
| M7 | | Đối số truyền vào | Không bị sửa |
| M9 | `adaptMapStyle` | Lớp `transportation` lọc `ferry`; lớp đường khác của `transportation` | Bỏ hẳn; giữ nguyên |
| M8 | Vùng hai quần đảo | Phú Lâm, Trường Sa Lớn, Song Tử Tây; Phú Quý, Côn Đảo, Puerto Princesa, Kota Kinabalu | Trong vùng; ngoài vùng |
| G1 | `overlapsSegment` | Quán 40–80 nghìn với 20–50 và 50–100 | Khớp cả hai |
| G2 | | Quán 100–200 nghìn với 50–100 | Không khớp |
| G3 | | Quán đúng 50 nghìn với 20–50 và 50–100 | Khớp cả hai |
| G4 | | Không ghi giá; chỉ ghi "đến 30 nghìn"; chỉ ghi "từ 300 nghìn" | Không khớp; khớp 20–50; khớp 200–500 và "Sang" |
| G4b | | Quán 10–20 nghìn; đúng 15 nghìn; "đến 20 nghìn" | Đều khớp "Sinh viên", không khớp phân khúc khác |
| G4c | `segmentOptionLabel` | Sinh viên; Sinh viên RMIT; Sang | "Sinh viên (Đến 50.000 ₫)"; "Sinh viên RMIT (50.000 ₫ – 100.000 ₫)"; "Sang (Từ 500.000 ₫)" |
| G5 | `filterPlaces` | Có `priceSegment`; không truyền | Lọc cùng các điều kiện khác; như hiện nay |
| C1 | `cameraPoints` | Gần, có người | Viền lục giác và mọi người |
| C2 | | Tỉnh/thành, cả nước có ghim; không ghim; đang tìm vị trí | Các ghim; khung Việt Nam; khung Việt Nam |
| C3 | `toBounds` | Một điểm; nhiều điểm | Hai góc trùng nhau; đúng góc |
| C4 | `frameArea` | Gần, không có ai khác; gần, có người; tỉnh/thành; cả nước; đang tìm vị trí | Chừa 32 đều; bốn trường hợp sau chừa 64, 80, 72, 32; `maxZoom` luôn 15; `bounds` khớp `toBounds(cameraPoints(…))` |

**Bảng V, phần dưới bản đồ** (`mapPanelState`, xét từ trên xuống, gặp dòng đúng đầu tiên thì dừng):

| # | Tình huống | Hiện |
|---|---|---|
| V1 | Chưa có dữ liệu quán, mất mạng | "Đang offline. Chưa có dữ liệu đã lưu trên máy này." |
| V2 | Chưa có dữ liệu quán, đang tải | Vòng xoay, "Đang tải quán…" |
| V3 | Chưa có dữ liệu quán, tải lỗi | Câu của `toUserMessage` và nút "Thử lại" |
| V4 | Kho chưa có quán nào | "Chưa có địa điểm nào." |
| V5 | Đang tìm vị trí | Vòng xoay, "Đang tìm vị trí…" |
| V6 | Bộ lọc không khớp quán nào | "Không có quán nào khớp bộ lọc." |
| V7 | Khu vực không có quán khớp | `emptyScopeTitle`, kèm "Tìm xa thêm" nếu có quán ở xa hơn, và câu thiếu vị trí nếu có |
| V8 | Có quán | "Tìm xa thêm" nếu có, câu thiếu vị trí nếu có. Không có cả hai thì ẩn |

Test: mỗi dòng một trường hợp; thêm V7 và V8 khi xem cả nước mà có quán thiếu vị trí.

Test cũ giữ nguyên.

### 4.2 Chặng B

| # | Hàm | Trường hợp | Mong đợi |
|---|---|---|---|
| A1 | `averagePoint` | Hai điểm | Đúng chính giữa |
| A2 | | Bốn người gần nhau, một người cách 12 km | Nghiêng về bốn người |
| A3 | | Mảng rỗng | Ném lỗi |
| N1 | `chooseGroup` | 3 người | Tâm `group`, "gần", lớp 1 |
| N2 | | Chỉ "Tôi"; rỗng | Về lựa chọn mặc định "Gần tôi" |
| N3 | | Một người khác | Nhóm một người |
| N4 | `resolveScope` | Nhóm, chưa có GPS | Vẫn ra "gần" quanh điểm giữa |
| N5 | `scopeLabel` | 3 người, lớp 1 và 2; cả tỉnh; cả nước; một người | "Giữa 3 người · 3 km", "… · 8 km"; "Giữa 3 người · cả TP. Hồ Chí Minh"; "Giữa 3 người · cả nước"; "Gần Người 1 · 3 km" |
| N6 | `chooseNearMe` | Nhóm đang xem 8 km; nhóm đang xem cả tỉnh; đang xem một địa chỉ | Giữ nguyên; giữ nhóm, về 3 km; về "Gần tôi" |
| N7 | `scopeKey` | Thêm một người | Khoá đổi |
| T1 | `startingPeople` | Có nhóm; có vị trí; chưa có vị trí | Nhóm đó; `[Tôi]`; rỗng |
| T2 | `personName` | "Tôi" ở đầu; người thứ hai; nhóm không có "Tôi" | "Tôi"; "Người 2"; "Người 1" |
| T2b | `addPerson` | Thêm người khác; thêm "Tôi" vào nhóm hai người; đã đủ 10 người | Xuống cuối; lên đầu; giữ nguyên |
| T3 | `isFarApart` | TP.HCM và Vinh; hai điểm trong TP.HCM | Có; không |
| T4 | `groupDistances` | Quán có vị trí; chưa có; nhóm có "Tôi" | Mỗi người một số; rỗng; không có "Tôi", người sau giữ đúng số thứ tự |

---

## 5. Thứ tự triển khai và GATE

### 5.1 GATE 0: thử thư viện trên iPhone trước khi viết code

`[USER]` mở hai trang này bằng Safari trên iPhone, mỗi trang chờ khoảng 10 giây:
1. <https://maplibre.org/maplibre-gl-js/docs/examples/display-a-map/>: trang mẫu chính thức, đang chạy đúng bản 6.23.1. Phải thấy bản đồ thế giới; kéo, chụm hai ngón được.
2. <https://openfreemap.org/>: trang của nguồn bản đồ. Phải thấy bản đồ.
3. Về màn hình chính 1 phút rồi quay lại trang 1: bản đồ vẫn còn, kéo được.

Trang 1 trắng thì dừng, quay về PLAN để xét bản 5.24.2 (vẫn được cập nhật).

### 5.2 Chặng A

1. Viết code và test, chạy kiểm cục bộ.
2. Kiểm trong trình duyệt ở khổ 428 × 926, vị trí giả bằng script, không ghi dữ liệu:

   | # | Kiểm | Mong đợi |
   |---|---|---|
   | K1 | Mở "Gần tôi", đứng cạnh một quán có vị trí | Bản đồ, chấm xanh, lục giác 3 km, ghim đúng số quán; không lỗi. Cả chế độ dev lẫn bản đóng gói |
   | K2 | Trang chủ, trước khi mở bản đồ | Không có yêu cầu nào tới OpenFreeMap; thư viện chưa chạy |
   | K3 | Bấm ghim | Bảng đúng quán; ghim nằm phần trên; đóng bảng thì hết chọn. Bấm "Xem đầy đủ" rồi quay lại: bản đồ còn nguyên chỗ |
   | K4 | Lọc nhóm, lọc giá | Khi đã có vị trí: ghim và danh sách khớp nhau (trừ quán thiếu vị trí); bản đồ không dời |
   | K5 | "Tìm xa thêm", "Hiện tất cả quán", chọn tỉnh, "Về vị trí của tôi" | Viền và khung nhìn theo khu vực; đúng P15, P16 |
   | K6 | Đổi Bản đồ và Danh sách 5 lần, đang gõ dở ở ô tìm | Không tạo lại bản đồ; còn chữ đã gõ. Danh sách có đủ ô tìm, nhãn, trạng thái, kéo làm mới, nút ＋ |
   | K7 | Chưa có vị trí: hết giờ, bị từ chối, "Thử lại" | P18; ghim không nháy |
   | K8 | Mở lúc mất mạng rồi có mạng; mất mạng khi đang xem bản đồ | Đúng bảng trạng thái ở mục 3.3; không tự nhảy trang |
   | K9 | Chặn OpenFreeMap; để yêu cầu treo quá 15 giây; tắt WebGL2; ép mất ngữ cảnh đồ hoạ (`WEBGL_lose_context`) | Danh sách kèm "Không mở được bản đồ."; "Thử lại" chạy được khi hết chặn. Ẩn app 30 giây lúc đang tải rồi quay lại: không báo lỗi oan |
   | K10 | Thu nhỏ hết cỡ, tới Hoàng Sa, Trường Sa; cả hai kiểu sáng, tối | Hai nhãn tiếng Việt; không chữ Trung Quốc, không đường biên trong vùng |
   | K11 | Kéo bản đồ từ sát mép trái; vuốt mép trái ở phần đầu trang; vuốt nửa chừng rồi thả, sau đó bấm "Tìm xa thêm" | Không quay lại; quay lại; bản đồ vẫn dời |
   | K12 | Tên đường, phường ở kiểu tối | Tương phản chữ từ 4,5:1 |
   | K13 | Các trang Tìm kiếm, Yêu thích, nhóm, vuốt thẻ, thanh giá và giờ trong form | Như trước khi tách code |
   | K14 | Bàn phím và trình đọc màn hình | Ghim, nút ◎, + và − có tên tiếng Việt, bấm được bằng phím |
   | K15 | Dòng ghi nguồn; tên tiếng Việt; biểu tượng quán ăn có sẵn | Thấy được, không bị che; đủ dấu; không còn |
   | K16 | Phần dưới bản đồ: V1–V8 | Đúng câu, đúng nút |
   | K17 | Đổi sáng/tối khi đang mở, có mạng và mất mạng | Đổi màu tại chỗ, còn viền lục giác và vùng đang xem; mất mạng thì giữ màu cũ |
   | K18 | Tỉnh chỉ có một quán có vị trí | Phóng tới mức 15, thấy tên đường |
   | K19 | "Xem đầy đủ" → đổi vị trí giả đi 5 km → ẩn app quá 5 phút (giả đồng hồ) rồi mở lại → quay lại bản đồ | Bản đồ dời đúng khu vực mới, không vỡ khung |

3. `[USER]` commit, push. Claude kiểm ci, deploy-web, Pages 0.11.0, và mở bản đồ trên trang thật để chắc OpenFreeMap không chặn tên miền này.
4. **`[GATE A]`** `[USER]` trên iPhone:
   1. Cài đặt ghi 0.11.0. Bấm "Gần tôi": thấy bản đồ và chấm xanh đúng chỗ.
   2. Kéo từ mép trái, chụm hai ngón, bấm một ghim, bấm "Chỉ đường".
   3. Lọc một nhóm, đổi sang danh sách rồi quay lại bản đồ.
   4. Khoá máy 2 phút rồi mở lại: bản đồ còn chạy. Ra vào trang 10 lần: app không tự tải lại.
   5. Bật chế độ tối: chữ đọc được.

### 5.3 Chặng B

5. Viết code, kiểm cục bộ, rồi kiểm trong trình duyệt như bước 2:

   | # | Kiểm | Mong đợi |
   |---|---|---|
   | K20 | Thêm một người bằng địa chỉ | "Tôi" có sẵn; thanh ghi "Giữa 2 người · 3 km"; lục giác ở giữa; khung nhìn thấy đủ mọi người |
   | K21 | Thêm bằng cách chấm; "Huỷ" | Đúng điểm giữa màn hình (sai dưới 20 m); huỷ thì không đổi |
   | K22 | Chưa có vị trí: thêm hai người khác; bấm "Vị trí của tôi" bị từ chối | P22; có câu báo |
   | K23 | Xoá lần lượt tới hết; xoá "Tôi" rồi thêm hai người bằng cách chấm | P27; "Tôi" không tự hiện lại |
   | K24 | Trang chủ, vuốt thẻ, tìm kiếm khi có nhóm; "Hiện tất cả quán" | Đúng quán ở giữa; bộ thẻ mới khi nhóm đổi; thanh ghi đúng P26 |
   | K25 | Bảng thông tin ở bản đồ, trang chủ, vuốt thẻ | Có dòng số km từng người, đúng số thứ tự; "cách bạn" chỉ một lần |
   | K26 | TP.HCM và Vinh | Có câu P30 |
   | K27 | Đủ 10 người | Ba cách thêm ẩn đi, có câu "Tối đa 10 người." |
   | K28 | Tải lại app; xem bộ nhớ lưu trên máy và mọi yêu cầu mạng | Hết nhóm; không chỗ nào lưu hay gửi vị trí bạn bè |
   | K29 | Thẻ "Gần tôi", "Về vị trí của tôi", đăng xuất | P26, P28 |

6. `[USER]` commit, push. Claude kiểm ci, deploy-web, Pages 0.12.0.
7. **`[GATE B]`** `[USER]` trên iPhone: thêm một bạn bằng địa chỉ và một bạn bằng cách chấm; xem bảng thông tin của một quán; mở vuốt thẻ; "Về vị trí của tôi".

### 5.4 Sửa sau REVIEW

Kiểm trong trình duyệt ở khổ 428 × 926, vị trí giả bằng script, không ghi dữ liệu. Vuốt mép trái làm bằng chuột kéo từ sát mép, dùng đúng phần xử lý vuốt của Ionic.

| # | Kiểm | Mong đợi |
|---|---|---|
| K30 | Kéo bản đồ đi xa, bấm ‹, bấm lại thẻ "Gần tôi". Làm ở cả ba kiểu: gần tôi 3 km, cả nước (chưa có vị trí), có nhóm | Đọc tâm và mức phóng lúc trang đang trượt vào và sau khi vào xong: hai lần như nhau, đúng khu vực. Không lỗi |
| K31 | Kéo bản đồ, bấm ghim → "Xem đầy đủ", rồi về bằng ba cách: bấm ‹; vuốt mép trái; vuốt nửa chừng rồi thả, sau đó bấm ‹ | Cả ba: vẫn ở bản đồ, đúng chỗ đang xem trước khi mở quán |
| K32 | Đang ở danh sách, mở một quán rồi về bằng ba cách như K31; mở form thêm quán bằng nút ＋ rồi vuốt về | Vẫn ở danh sách, còn chữ đang tìm |
| K33 | Đổi sang danh sách rồi quay lại bản đồ đã kéo; đổi bộ lọc sau khi mở lại trang. Lúc xem cả nước (chưa có vị trí): chọn bộ lọc không có ghim, bấm ‹, mở lại, đổi sang bộ lọc có ghim | Bản đồ không dời |
| K34 | Bấm ‹ lúc đang ở danh sách, và lúc đang chấm trên bản đồ, rồi mở lại; ở trang chủ chọn một tỉnh/thành rồi bấm thẻ "Gần tôi" | Ra bản đồ, đúng "Gần tôi · 3 km" hoặc đúng nhóm đang có |

Không cần GATE trên iPhone: cả hai lỗi đều dựng lại được trong trình duyệt.

---

## 6. Rủi ro và cách xử lý

| Rủi ro | Cách xử lý |
|---|---|
| **Bản đồ gần như trống**, vì mới 3 quán có vị trí mà máy đọc được ngày 25/12 | P17 nói rõ số quán thiếu vị trí. Muốn có ghim thì sửa quán, thêm vị trí |
| Bản đồ trắng trên iPhone | GATE 0, P19 (tự về danh sách), GATE A. Không đạt thì quay về PLAN, xét bản 5.24.2 |
| iPhone thu hồi bộ nhớ khi để nền, hoặc đầy bộ nhớ sau nhiều lần mở | Một bản đồ cho mỗi lần vào trang, `map.remove()` khi rời; tự nhận biết và cho "Thử lại"; GATE A bước 4 |
| OpenFreeMap ngừng hoặc chặn | Về danh sách; đổi sang VersaTiles ở một đợt sửa nhỏ |
| Dữ liệu bản đồ đổi hằng tuần, chữ lạ xuất hiện ở vùng khác | P5 chặn theo vùng, không theo tên. Chỗ khác thì chưa chặn được |
| Nhiều ghim chồng lên nhau | Phóng to, hoặc xem danh sách. Khi một khu vực có trên khoảng 200 ghim thì mới làm gộp ghim |
| Tách code làm hỏng trang cũ | K13 và test cũ |
| Điện thoại nhỏ xoay ngang: phần bản đồ quá thấp so với khoảng chừa của P34 nên bản đồ không tự dời | Xoay dọc rồi bấm ◎. App vốn dùng dọc |
| Điểm giữa rơi xuống sông, biển | Lục giác vẫn bao vùng quanh; "Tìm xa thêm" |
| Tốn dữ liệu 4G | P8. Cài thư viện trên máy tính ở mục 2 tải thêm khoảng 6 MB; user báo nếu đang dùng 4G |
| Chức năng hỏng sau khi lên bản mới | `git revert` commit của chặng rồi push. Dữ liệu không đổi định dạng |

---

## 7. Checklist

```
IMPLEMENTATION CHECKLIST:

GATE 0
1. [GATE 0] [USER] Thử hai trang mẫu trên iPhone (mục 5.1). Trang 1 trắng thì dừng, quay về PLAN.

CHẶNG A (web 0.11.0)
2. Chạy npm install --save-exact maplibre-gl@6.23.1 trong web/; sửa vite.config.ts (mục 3.1).
3. shared/geo/hexLayers.ts: toPlane, fromPlane, hexAreaOutline; test H1–H4, test cũ giữ nguyên.
4. shared/money/priceSegments.ts: overlapsSegment, segmentOptionLabel; placeFilters.ts: priceSegment; test G1–G5.
5. Tách hook: useMediaQuery, useKeepTouchesInside, useHeldScope; hook mới useIsPageActive; usePrefersReducedMotion, RangeBar, SwipePage dùng lại, không đổi hành vi.
6. features/map: mapStyle.ts (test M1–M8), mapCamera.ts (test C1–C3).
7. features/map: mapLibrary.ts, mapOptions.ts, fetchMapStyle.ts, useMapInstance.ts.
8. features/map: MapMarker.tsx, PlacePin.tsx, AreaOutline.tsx, PlaceMap.tsx, map.css.
9. features/places: tách PlaceListContent.tsx, AddPlaceFab.tsx, useRefreshPlaces.ts; rút gọn PlaceListPage.tsx; CategoryPlacesPage.tsx bỏ mode.
10. features/nearby: mapPanel.ts (test V1–V8), NearbyFilters.tsx, NearbyMapPanel.tsx, NearbyPage.tsx theo cây và bảng trạng thái ở mục 3.3; App.tsx đổi route /nearby.
11. SettingsPage.tsx ghi nguồn bản đồ; LocationIntro.tsx câu P32; privacy.html (mục 3.5, các dòng chặng A; ngày hiệu lực là ngày làm).
12. docs/UI-REDESIGN.md: ghi chú U11, U12, U13, U35.
13. Đổi phiên bản web 0.11.0 (package.json dòng 3, package-lock.json dòng 3 và 9).
14. Chạy song song lint, typecheck, test (chia hai phần), prettier --check trên file đã đổi; rồi build và check:size; kiểm file mới dùng LF. Sửa tới khi đạt.
15. Kiểm trong trình duyệt K1–K19, không ghi dữ liệu; [USER] đăng nhập nếu cần. Sai so với kế hoạch thì sửa code; cần đổi kế hoạch thì quay về PLAN.
   Bổ sung (P33–P35), làm sau khi user duyệt mục 1.5:
15a. mapStyle.ts: bỏ lớp tuyến tàu, phà (P35); test M9.
15b. mapCamera.ts: MapFraming, frameArea, bỏ CAMERA_OPTIONS; mapOptions.ts bỏ fitBoundsOptions; test C4.
15c. useMapInstance.ts: onFirstTile (P33), initialFraming; PlaceMap.tsx dùng một framing.
15d. Chạy lại mục 14.
15e. Kiểm lại trong trình duyệt: K1 (dev và bản đóng gói), K3, K5, K18 (không ghim nào nằm dưới nút hay bị cắt), K9 thêm hai ca "danh mục mảnh hỏng" và "mọi mảnh hỏng" (sau 15 giây hiện "Không mở được bản đồ."), K10 kiểu sáng (không còn nét đứt trên Biển Đông), K17.
16. Claude git add các file của chặng A và docs/PLAN-Y4.md (không add docs/DESIGN-IDEAS-2026-12.md); [USER] commit và push.
17. Claude kiểm ci, deploy-web, Pages 0.11.0 và bản đồ trên trang thật; đỏ thì dừng.
18. [GATE A] [USER] Kiểm trên iPhone (mục 5.2, bước 4). Không đạt thì dừng, không sang chặng B.

CHẶNG B (web 0.12.0)
19. shared/geo/distance.ts: averagePoint; test A1–A3.
20. placeScope.ts: GroupPerson, tâm group, chooseGroup, resolveScope, scopeLabel, chooseNearMe; test N1–N7. placeScopeContext.ts, PlaceScopeProvider.tsx, useCurrentPosition.ts: chooseGroup, requestLocation trả vị trí.
21. features/group/groupPeople.ts; test T1–T4.
22. features/group: GroupSheet.tsx, PersonPin.tsx; features/map/MapPointPicker.tsx; PlaceMap.tsx nhận people.
23. NearbyPage.tsx: nút "+ Thêm người", bảng, chế độ chấm, tiêu đề; NearbyCard.tsx (P28).
24. PlaceInfoSheet.tsx, PlaceInfoHeader.tsx: số km từng người (P29).
25. privacy.html (mục 3.5, các dòng chặng B; ngày hiệu lực là ngày làm).
26. Đổi phiên bản web 0.12.0 (package.json dòng 3, package-lock.json dòng 3 và 9).
27. Chạy lại mục 14.
28. Kiểm trong trình duyệt K20–K29 và chạy lại K1, K3, K6, K10, K17; không ghi dữ liệu.
29. Claude git add các file của chặng B và file này; [USER] commit và push.
30. Claude kiểm ci, deploy-web, Pages 0.12.0; đỏ thì dừng.
31. [GATE B] [USER] Kiểm trên iPhone (mục 5.3, bước 7).
32. Claude ghi mục Kết quả của file này, đánh dấu Y4 đã hoàn thành trong docs/DESIGN-IDEAS-2026-12.md (không git add file đó), git add docs/PLAN-Y4.md; [USER] commit, push. Claude cập nhật ghi nhớ.

SỬA SAU REVIEW (web 0.12.1)
33. (P37) shared/hooks/useOnPageOpen.ts: chuyển hàm từ NearbyPage.tsx sang, thêm điều kiện đường dẫn (mục 3.7); NearbyPage.tsx dùng lại.
34. (P36) PlaceMap.tsx, useFollowScope: đưa bản đồ về khu vực mỗi lần mở trang (mục 3.7), cập nhật chú thích.
35. Đổi phiên bản web 0.12.1 (package.json dòng 3, package-lock.json dòng 3 và 9).
36. Chạy lại mục 14.
37. Kiểm trong trình duyệt K30–K34 (mục 5.4) và chạy lại K1, K5, K11, K19; không ghi dữ liệu.
38. Claude ghi kết quả 33–37 vào mục Kết quả; git add useOnPageOpen.ts, NearbyPage.tsx, PlaceMap.tsx, package.json, package-lock.json và file này; [USER] commit, push một lần.
39. Claude kiểm ci, deploy-web, Pages 0.12.1, báo trong chat và cập nhật ghi nhớ. Đợt Y4 đóng.
```

---

## Kết quả

**Kết quả kiểm (2026-12-26).**

- Mục 1, GATE 0 trên iPhone: user báo cả hai trang mẫu đều hiện.

Chặng A (web 0.11.0):

- Mục 14: prettier, typecheck, lint (0 lỗi, 1 cảnh báo có sẵn ở `PlaceFormPage.tsx`), vitest (534 test), build, check:size đều đạt.
- Mục 15: K1–K19 đạt trong trình duyệt, với vị trí giả và không ghi dữ liệu. Ba chỗ chỉ lộ ra khi chạy thật thành P33–P35, user duyệt thêm; làm xong thì các mục liên quan được kiểm lại, đều đạt.
- Mục 16–17: commit `cfad699` (48 file); ci và deploy-web xanh; GitHub Pages phục vụ 0.11.0. Trên trang thật, bản đồ vẽ được với thư viện đã đưa lên và OpenFreeMap không chặn tên miền.
- Mục 18, GATE A trên iPhone: user báo đạt. Lần mở đầu máy còn bản 0.10.1, vì bản mới tải ngầm và chỉ dùng từ lần mở sau.

Chặng B (web 0.12.0):

- Mục 27: các bước như mục 14 đều đạt, vitest 552 test.
- Mục 28: K20–K29 đạt trong trình duyệt, trừ phần đăng xuất của K29 (xem "Chưa đo được"); K1, K3, K6, K10, K17 chạy lại vẫn đạt. Kiểm ở khổ 428 × 926 và 375 × 667, cả bản đóng gói. Vị trí giả, không ghi dữ liệu.
- K28: bộ nhớ lưu trên máy không có vị trí hay tên người trong nhóm. Photon chỉ nhận địa chỉ đã gõ; dán toạ độ thì không có yêu cầu nào.
- Rà soát chéo code tìm ra ba lỗi, đã sửa trước khi commit: đổi nơi xem lúc đang chấm thì nhóm cũ sống lại; chấm của mọi người đè lên các nút; không kéo được bản đồ ở hai bên nút "Đặt ở đây".
- Mục 29–30: commit `bf7976e` (24 file); ci và deploy-web xanh; GitHub Pages phục vụ 0.12.0.
- Mục 31, GATE B trên iPhone: user báo đạt.

Sửa sau REVIEW (web 0.12.1):

- Mục 33–35: làm đúng mục 3.7, không lệch.
- Mục 36: các bước như mục 14 đều đạt, vitest 552 test.
- Mục 37: K30–K34 đạt; K1, K5, K11, K19 chạy lại vẫn đạt. Cả ba kiểu ở K30: tâm và mức phóng lúc trang đang trượt vào bằng lúc vào xong. Bản đóng gói đã kiểm K1, mở lại trang (P36) và vuốt trọn từ trang chi tiết về danh sách (P37). Vị trí giả, không ghi dữ liệu.
- Vuốt mép trái làm bằng sự kiện chạm phát từ script thay cho chuột kéo như mục 5.4 ghi: chuột kéo trong trình duyệt quá nhanh nên lần nào cũng thành vuốt trọn, không thử được vuốt nửa chừng.

**Chưa đo được.**

- K29, P26: đăng xuất thì hết nhóm. Mới xem bằng code (khu vực gắn với từng tài khoản), chưa bấm đăng xuất thật vì bấm xong user phải đăng nhập lại.
- Ảnh iPhone ở bản 0.10.1 có phần đầu trang chủ đè lên đầu trang "Gần tôi". Không dựng lại được lỗi này, chưa rõ nguyên nhân, không sửa gì.

**Lệch so với kế hoạch (để REVIEW).**

Chặng A:

- `useMapInstance` trả `{ opened: { map, library }, status }` thay `{ map, status }`.
- `fromPlane` nhận một điểm `{ x, y }` thay vì hai số.
- `NearbyPage` có thêm hàm `useOnPageOpen` để mở lại trang thì ra bản đồ (phần P9 ở mục 1.5).
- File ngoài bảng: `nearby.css`; `PlaceListBody.tsx` chỉ sửa chú thích.

Chặng B:

- Danh sách nháp nằm trong hàm `useGroupDraft` của `NearbyPage`, thay biến `draftPeople`. Đang chấm mà đổi nơi xem thì danh sách nháp cũng bỏ; mở lại trang thì bảng đóng.
- Hàm và thuộc tính ngoài bảng: `createMe`, `createCompanion`; `GroupSheet` nhận thêm `canPickOnMap` (bản đồ chưa mở được thì không có dòng "Chấm trên bản đồ"); `PlacePin` nhận thêm `isDisabled`.
- Đang chấm thì bản đồ không tự dời theo khu vực; xong hoặc huỷ thì dời lại nếu khu vực đã đổi.
- Chế độ chấm có thêm câu nhắc "Kéo bản đồ để đưa dấu ngắm tới đúng chỗ".
- Góc dưới bản đồ: nút ◎ cao thêm 16px; dòng ghi nguồn chữ nhỏ hơn và xuống hàng, để chừa chỗ cho nút "+ Thêm người".
- File ngoài bảng: `groupSheet.css`; `PlacePin.tsx`; `map.css`; `placeScope.css` (nút "Tìm xa thêm" có lề cố định, để phần dưới bản đồ không cao lên sau lần vẽ đầu).

**REVIEW (2026-12-26): `IMPLEMENTATION DEVIATES FROM PLAN`, thêm 11 chỗ lệch ngoài danh sách trên.** User chọn sửa 1, các chỗ còn lại để nguyên.

1. P16: đã kéo bản đồ rồi bấm ‹, mở lại "Gần tôi" thì bản đồ không về khu vực đang xem. Sửa ở P36.
2. P19: iPhone thu hồi bộ nhớ đồ hoạ lúc bản đồ đang tải thì sau 15 giây mới báo hỏng, không phải 3 giây.
3. P11: ô "Mọi giá" có mũi tên hai chiều, không phải "▾".
4. P23: đang chấm trên bản đồ thì ghim mờ đi, và nút ◎ ẩn hẳn thay vì chỉ bị tắt.
5. P20: nút "3 người" có thêm biểu tượng người.
6. P22: trong lúc chờ định vị, dòng "Vị trí của tôi" có vòng xoay và không bấm được.
7. P5: nhãn hai quần đảo xuống dòng trước "(Việt Nam)"; kiểu sáng dùng màu chữ `#44403c`, viền trắng.
8. Mục 3.4: chấm điểm giữa chỉ vẽ khi nhóm có từ 2 người.
9. Mục 3.2: lệnh tắt xoay của `touchZoomRotate` và bàn phím nằm trong `useMapInstance.ts`, không phải `mapOptions.ts`.
10. Mục 3.4: `GroupSheet` nhận thêm `isOpen`, `onPickOnMap`, `onClose`.
11. Mục 4: test M2 không kiểm lớp `poi`; test N5 dùng nhóm 2 người cho trường hợp "cả nước".

Tìm thêm khi viết phần sửa: mục 1.5 (P9) ghi quay lại từ trang chi tiết thì giữ phần đang xem, nhưng vuốt mép trái để về thì danh sách đổi thành bản đồ. Lúc làm chặng A chỉ kiểm bằng nút ‹. Sửa ở P37.
