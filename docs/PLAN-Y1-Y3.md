# KẾ HOẠCH Y1 + Y3: THANH KÉO GIÁ VÀ GIỜ, CHẶN LINK CÓ KÝ TỰ ẨN

Ngày: 2026-12-25. Chế độ: **PLAN**. Chưa thực hiện cho tới khi user gõ `ENTER EXECUTE MODE`.

**Nguồn:** ý Y1 và Y3 trong danh sách ý tưởng thiết kế. User chốt hướng ngày 2026-12-23, trả lời các câu còn lại ngày 2026-12-25.

**Quy ước:**
- `[USER]` = bước chỉ user làm được. `[GATE]` = dừng, chờ kết quả để đối chiếu. `P#` = mặc định, user duyệt cùng kế hoạch.
- User tự commit và push. Claude chỉ `git add` đúng file.
- Code theo skill `code-design-principles`: hàm thuần có test, dùng lại thứ đã có, không thêm thư viện.
- Chỉ sửa app (`web/`). Không đổi database, không đổi máy chủ đọc link, nên không có bước sao lưu hay Studio. App trên iPhone chính là trang web này nên cũng đổi theo.

---

## 0. Phạm vi

### 0.1 Người dùng thấy gì khác

| Chỗ | Trước | Sau |
|---|---|---|
| Khoảng giá | 2 ô gõ số | Hàng nút phân khúc, 2 ô gõ số, và một thanh kéo có 2 nút |
| Giờ mở cửa | 7 dòng, mỗi ngày sửa riêng, chạm giờ để mở bánh xe | Một giờ chung cho cả tuần, kéo trên thanh 0h tới 6h sáng hôm sau; nút "+ Ngày khác giờ / nghỉ" cho ngày đặc biệt. Vẫn chạm vào con số để mở bánh xe |
| Dán link có ký tự ẩn | Lúc lưu mới báo "Dữ liệu không hợp lệ." | Báo "Link Google Maps không hợp lệ" ngay ở ô link |

Áp dụng cho cả ba nơi dùng form: thêm quán, sửa quán, đề xuất sửa. Trang chi tiết, thẻ quán, trang vuốt không đổi cách hiện giá và giờ.

### 0.2 Không có trong đợt này

| Việc | Lý do |
|---|---|
| Ghi thêm "/người" hay chữ giải thích giá tính theo người | User: "không cần" |
| Chọn nhiều ngày một lần ở "+ Ngày khác giờ / nghỉ" | User: "mỗi lần 1 ngày" |
| Nghỉ lễ Tết, nghỉ đột xuất | User đã quyết không làm |
| Lọc quán theo giá, theo giờ | Đợt khác |
| Lưu phân khúc cùng quán | Phân khúc chỉ là nút tắt |
| Báo trùng khung giờ ngay khi đang kéo | Đã có câu báo lúc bấm Lưu, giữ nguyên |
| Y2, Y4, Y5 | Đợt khác |

---

## 1. Bảng mặc định

### 1.1 Giá

| # | Hạng mục | Mặc định |
|---|---|---|
| P1 | Thứ tự trên màn hình | Hàng nút → 2 ô "Từ", "Đến" → thanh kéo. Tiêu đề giữ chữ "Khoảng giá" |
| P2 | Hàng nút | "Chưa rõ giá", "Sinh viên" (20–50k), "Sinh viên RMIT" (50–100k), "Đắt" (100–200k), "Giàu" (200–500k), "Sang" (trên 500k). Dùng `ToggleChip` sẵn có, tự xuống dòng khi hết chỗ |
| P3 | Bấm một phân khúc | Giá nhảy về đúng khoảng của phân khúc đó, thay giá đang có. Thanh chỉ còn khoảng đó và giãn ra cho vừa |
| P4 | Bấm lại phân khúc đang chọn | Bỏ chọn, thanh đầy đủ 0–500k, **giữ nguyên giá** |
| P5 | "Chưa rõ giá" | Sáng lên khi cả hai ô đều trống. Bấm vào thì xoá cả hai ô, bỏ chọn phân khúc. Lúc này thanh đầy đủ có màu xám và vẫn kéo được |
| P6 | Kéo khi giá đang trống | Chỉ đầu nào được kéo mới có giá. Kéo mỗi nút phải tới 80k thì lưu "Đến 80.000 ₫", app không tự điền đầu còn lại |
| P7 | "Sang" | Ô "Từ" điền 500.000, ô "Đến" trống (hiện "Từ 500.000 ₫"). Ẩn thanh, thay bằng dòng "Trên 500.000 ₫: gõ giá vào ô Từ và Đến." |
| P8 | Mở form sửa | Tự chọn phân khúc đầu tiên chứa trọn khoảng giá đã lưu. Không có thì thanh đầy đủ |
| P9 | Gõ số | Gõ được mọi giá. Khi rời ô: giá còn nằm trong thanh đang hiện thì giữ thanh; không thì chọn lại theo P8 |
| P10 | Số lẻ và số ngoài thanh | Bước kéo 1.000 ₫. Đầu nào **không được kéo** thì giữ nguyên số đã gõ, dù lẻ (25.500) hay nằm ngoài thanh (800.000) |
| P11 | Gõ ngược (Từ lớn hơn Đến) | Thanh coi như đã đổi chỗ. Kéo thì giá được sắp lại; không kéo thì lúc Lưu vẫn báo lỗi như hiện nay |
| P12 | Ô trống | Chữ mờ trong ô đổi từ "0" thành "Chưa rõ", để không nhầm với giá 0 ₫ |

### 1.2 Giờ mở cửa

| # | Hạng mục | Mặc định |
|---|---|---|
| P13 | Thanh giờ | 0h tới 6h sáng hôm sau, bước 15 phút. Nhãn 0h, 6h, 12h, 18h, 24h, "hôm sau", 6h; vạch đứng tại 24h |
| P14 | Con số giờ | Hai nút phía trên thanh, ví dụ "18:00 – 02:00 hôm sau". Chạm vào thì mở bánh xe hiện có, bước 5 phút |
| P15 | Giờ lẻ hoặc đóng sau 6h sáng | Như P10: đầu nào không được kéo thì giữ nguyên. Khung 18:00–08:00 vẽ nút đóng ở mép phải, chỉ kéo giờ mở thì giờ đóng vẫn là 08:00 |
| P16 | Giới hạn khi kéo | Khung ngắn nhất 15 phút, dài nhất 24 giờ; giờ mở trễ nhất 23:45. Kéo quá thì nút dừng ở giới hạn. Kéo nút này vượt qua nút kia thì hai nút đổi vai |
| P17 | Giờ chung | Khối "Cả tuần" luôn có, đổi tên thành "Các ngày còn lại" khi có ngày đặc biệt. Sửa ở đây đổi mọi ngày không nằm trong danh sách ngày đặc biệt |
| P18 | Nhiều khung | Nút "+ Thêm khung", tối đa 3 khung, mỗi khung một thanh. Nút xoá khung chỉ hiện khi có từ 2 khung |
| P19 | "Mở 24h" | Một nút bật/tắt ở khối giờ chung và ở mỗi ngày "Khác giờ". Bật thì ẩn thanh và nút thêm khung; tắt thì về 08:00–22:00 |
| P20 | "+ Ngày khác giờ / nghỉ" | Mở bảng chọn gồm các ngày chưa có trong danh sách. Mỗi lần thêm **một** ngày, xếp theo T2 → CN. Tối đa 6 ngày, đủ thì nút mờ đi |
| P21 | Ngày vừa thêm | Bắt đầu là **"Nghỉ"**. Có hai lựa chọn "Nghỉ" và "Khác giờ"; chọn "Khác giờ" thì chép giờ chung sang để sửa |
| P22 | Bỏ một ngày đặc biệt | Nút thùng rác trên dòng đó; ngày quay về giờ chung |
| P23 | Mở form sửa | Giờ chung là kiểu giờ có nhiều ngày nhất, không tính ngày nghỉ; bằng nhau thì lấy kiểu xuất hiện trước tính từ T2. Các ngày khác kiểu đó thành ngày đặc biệt. Danh sách này chỉ đổi khi user thêm hoặc bỏ ngày, không tự nhảy khi đang sửa giờ |
| P24 | "Chưa rõ giờ" | Giữ nguyên công tắc và cách nhớ giờ cũ khi tắt |
| P25 | Bỏ đi | "Mở 24h cả tuần" (thay bằng P19), "Áp dụng cho cả tuần" (thay bằng P17), 7 dòng ngày |

### 1.3 Chung

| # | Hạng mục | Mặc định |
|---|---|---|
| P26 | Khi nào ghi giá trị | Lúc **thả tay**. Trong lúc kéo, con số hiện trong bong bóng trên nút kéo; hai ô số và hai nút giờ đổi sau khi thả |
| P27 | Khoảng cách với mép màn hình | Thanh cách lề trang thêm 16 điểm mỗi bên, để kéo nút ở đầu thanh không bị nhận nhầm thành vuốt quay lại của iPhone |
| P28 | Ký tự ẩn trong link (Y3) | Từ chối U+0000–U+001F và U+007F, cộng khoảng trắng và dấu `\` như hiện nay. Khớp database; U+0000 thì database vốn không chứa được |
| P29 | Phiên bản | `0.7.1` → `0.8.0` |
| P30 | Nhãn "hôm sau" (sửa trong EXECUTE, 2026-12-25) | Kiểm K6 cho thấy "24h", "hôm sau", "6h" dính sát nhau ở khổ 428 (cách 0,1 điểm) và đè lên nhau ở khổ 375: "hôm sau" rộng 45 điểm, chỗ trống giữa "24h" và "6h" chỉ có 38. Cách sửa: chữ "hôm sau" xuống hàng thứ hai, ngay dưới đoạn 24h–6h. Giữ nguyên chữ, vị trí ngang, cỡ chữ và 6 nhãn còn lại. Hàng nhãn của thanh giờ cao thêm 14 điểm; thanh giá không đổi |
| P31 | Kéo nút từ đầu thanh bị quay lại trang trước (sửa sau GATE iPhone, 2026-12-25) | Nguyên nhân đã tái hiện trong trình duyệt: Ionic coi mọi cú kéo bắt đầu trong 50 điểm sát mép trái là "quay lại", ưu tiên 101, cao hơn thanh kéo (100). Nút ở đầu thanh nằm tại điểm 32 nên luôn bị giành; P27 không đủ. Cách sửa: chạm bắt đầu trên `RangeBar` thì không truyền ra ngoài, nên Ionic không nhận được để quay lại. Áp dụng cho cả thanh giá và thanh giờ. Vuốt từ mép trái ở chỗ khác trên trang vẫn quay lại như cũ. Phiên bản `0.8.0` → `0.8.1` |
| P32 | Đầu không kéo phải giữ nguyên trong mọi trường hợp (sửa sau REVIEW, 2026-12-25) | REVIEW thấy 3 chỗ trái P10, P15: giờ mở 23:50, 23:55 bị kéo về 23:45; khung dưới 15 phút bị nới ra khi chỉ chạm nút; kéo nút này vượt qua nút kia thì số lẻ của nút kia bị làm tròn. Cách sửa: giới hạn của P16 (15 phút, 24 giờ, 23:45) chỉ áp cho nút **đang kéo**; hai nút đổi vai thì đầu không kéo mang theo đúng số đang có. Khi không thể vừa giữ đầu kia vừa đủ 15 phút trong ngày thì ưu tiên giữ đầu kia. Giờ đóng từ 24:00 trở đi không thể thành giờ mở, nên kéo giờ mở vượt qua nó thì dừng ở 23:45, giờ đóng giữ nguyên. Phiên bản `0.8.1` → `0.8.2` |

Độ rộng một bước trên iPhone 13 Pro Max (thanh rộng khoảng 364 điểm): Sinh viên 12 điểm, Sinh viên RMIT 7, Đắt 3,6, Giàu 1,2, thanh đầy đủ 0,7, thanh giờ 3. Ở "Giàu" và thanh đầy đủ, muốn trúng từng 1.000 ₫ thì gõ số.

---

## 2. Cách `IonRange` hoạt động (đã đọc mã Ionic 9.0.5)

| Điều đọc được | Hệ quả cho thiết kế |
|---|---|
| Sự kiện `ionInput` phát cả khi code đổi giá trị, không chỉ khi người dùng kéo | Không dùng `ionInput`. Nếu dùng, gõ 25.500 sẽ bị ghi đè thành 26.000 |
| `ionChange` chỉ phát khi thả tay, chạm vào thanh, hoặc bấm phím mũi tên | Chỉ nghe `ionChange` (P26) |
| Mỗi lần kéo một nút, thanh trả về **cả hai** đầu đã làm tròn và cắt theo giới hạn | Phải so với giá trị thanh đang vẽ để biết đầu nào thật sự đổi (P10, P15) |
| Nếu app sửa lại kết quả về đúng giá trị cũ thì thanh không tự vẽ lại | Thành phần bọc phải tự vẽ lại sau mỗi lần thả tay |
| Bong bóng số bật bằng `pin`, nội dung do `pinFormatter` | Không cần tự làm |

---

## 3. Thiết kế code

### 3.1 Dùng chung: thanh kéo hai đầu

| File | Nội dung |
|---|---|
| `web/src/shared/range/barEnds.ts` (mới) | Hàm thuần. Kiểu `BarBounds` (`min`, `max`, `step`) và `BarEnds` (`lower`, `upper`; mỗi đầu là số hoặc `null`). `toBarValue`: giá trị để vẽ, làm tròn theo `step` tính từ `min` rồi cắt trong giới hạn; `null` ở `lower` vẽ tại `min`, `null` ở `upper` vẽ tại `max`. `keepUntouchedEnds`: nhận giá trị đang có và giá trị thanh trả về; đầu nào bằng đúng giá trị thanh đang vẽ thì giữ giá trị đang có, ngược lại lấy giá trị mới |
| `web/src/shared/range/barEnds.test.ts` (mới) | Bảng B ở mục 4 |
| `web/src/shared/components/RangeBar.tsx` (mới) | Bọc `IonRange` hai nút: `dualKnobs`, `pin`, chỉ nghe `ionChange`, gọi `keepUntouchedEnds` rồi báo ra ngoài, sau đó tự vẽ lại. Thuộc tính: `bounds`, `ends`, `formatValue` (chữ trong bong bóng), `label` (cho trình đọc màn hình), `marks` (nhãn dưới thanh: vị trí, chữ, có vạch đứng hay không), `muted` (màu xám, P5), `onChange` |
| `web/src/shared/components/rangeBar.css` (mới) | Lề 16 điểm mỗi bên (P27), hàng nhãn, vạch đứng. Nhãn đầu canh trái, nhãn cuối canh phải, nhãn giữa canh giữa. Màu lấy từ biến có sẵn, đúng cả hai chế độ sáng, tối. Hàng nhãn ẩn với trình đọc màn hình |

### 3.2 Giá

| File | Nội dung |
|---|---|
| `web/src/shared/money/priceSegments.ts` (mới) | Danh sách 5 phân khúc (mã, tên, giá từ, giá đến; "Sang" không có giá đến) và giới hạn thanh đầy đủ 0–500.000. `findPriceSegment`: phân khúc đầu tiên chứa trọn khoảng giá, trong đó giá từ trống tính là 0, giá đến trống tính là không giới hạn. `segmentAfterTyping`: theo P9. `toPriceEnds`: sắp lại khi gõ ngược (P11) |
| `web/src/shared/money/priceSegments.test.ts` (mới) | Bảng S ở mục 4 |
| `web/src/shared/components/PriceRangeInput.tsx` (sửa) | **Giữ nguyên thuộc tính nhận vào**, nên `PlaceFormPage.tsx` không phải sửa. Nhớ duy nhất một thứ: phân khúc đang chọn, khởi tạo bằng `findPriceSegment`. Vẽ theo P1–P12. Hai ô số giữ cách gõ hiện tại, thêm xử lý lúc rời ô. Nhãn thanh là hai giá ở hai đầu |

### 3.3 Giờ mở cửa

| File | Nội dung |
|---|---|
| `web/src/features/opening-hours/openingHours.ts` (sửa) | Cho dùng chung: `toMinuteInterval`, `DEFAULT_RANGE`. Tách `isAllDay` ra khỏi `formatRanges`. Chuyển `suggestNextRange` từ trình sửa vào đây, giữ nguyên cách tính. Bỏ `copyDayToAll` vì không còn nơi dùng |
| `web/src/features/opening-hours/openingHours.test.ts` (sửa) | Thêm test `isAllDay`, `suggestNextRange`. Test cũ giữ nguyên |
| `web/src/features/opening-hours/hoursBar.ts` (mới) | Hàm thuần: giới hạn thanh (0–1800 phút, bước 15), nhãn và vạch 24h, `rangeToEnds`, `endsToRange` (áp dụng P16), chữ trong bong bóng, chữ giờ đóng có "hôm sau" |
| `web/src/features/opening-hours/hoursBar.test.ts` (mới) | Bảng H ở mục 4 |
| `web/src/features/opening-hours/weekSchedule.ts` (mới) | Hàm thuần: `findExceptionDays` (P23, so các ngày bằng `formatRanges`), `getCommonRanges`, `applyCommonRanges` |
| `web/src/features/opening-hours/weekSchedule.test.ts` (mới) | Bảng W ở mục 4 |
| `web/src/features/opening-hours/TimeRangeRow.tsx` (mới) | Một khung: hai nút giờ, nút xoá, thanh kéo |
| `web/src/features/opening-hours/DayRangesEditor.tsx` (mới) | Các khung của giờ chung hoặc của một ngày: danh sách khung, "+ Thêm khung", "Mở 24h", và `TimeWheelSheet`. Danh sách rỗng ở giờ chung hiện chữ "Nghỉ cả tuần" (chỉ gặp nếu dữ liệu cũ có) |
| `web/src/features/opening-hours/ExceptionDayRow.tsx` (mới) | Một ngày đặc biệt: tên ngày, "Nghỉ" / "Khác giờ" (`IonSegment`), nút thùng rác, và `DayRangesEditor` khi là "Khác giờ" |
| `web/src/features/opening-hours/OpeningHoursEditor.tsx` (viết lại) | **Giữ nguyên thuộc tính nhận vào.** Công tắc "Chưa rõ giờ", khối giờ chung, danh sách ngày đặc biệt, nút thêm ngày (bảng chọn bằng `useIonActionSheet`, như trang Người dùng). Dữ liệu tuần vẫn là nguồn duy nhất về giờ; chỉ nhớ thêm danh sách ngày đặc biệt |

Định dạng lưu vẫn là 7 ngày như cũ. `TimeWheelSheet.tsx`, `OpeningHoursView.tsx`, `placeSchema.ts`, `placeDiff.ts` không đổi.

### 3.4 Link có ký tự ẩn

| File | Sửa gì |
|---|---|
| `web/src/features/maps-link/parseGoogleMapsUrl.ts` | `FORBIDDEN_URL_CHARS_PATTERN` thêm các ký tự ở P28; cập nhật chú thích |
| `web/src/features/maps-link/parseGoogleMapsUrl.test.ts` | Thêm 3 link vào danh sách từ chối: có U+0001, U+001F, U+007F ở giữa |
| `web/src/features/places/placeSchema.test.ts` | Thêm: link có U+0001 báo "Link Google Maps không hợp lệ" |

### 3.5 Phiên bản

`web/package.json` dòng 3; `web/package-lock.json` dòng 3 và 9: `0.8.0`.

**Không đổi:** `PlaceFormPage.tsx`, `supabase/`, `server/`, `jobs/`, `selfhost/`, `.github/`, `web/public/privacy.html`.

---

## 4. Test hàm thuần

**B. `barEnds`** (thanh 0–500.000, bước 1.000, trừ khi ghi khác)

| # | Trường hợp | Mong đợi |
|---|---|---|
| B1 | Vẽ 25.500 | 26.000 |
| B2 | Vẽ 800.000; vẽ 20 | 500.000; 0 |
| B3 | Vẽ `null`, `null` | 0 và 500.000 |
| B4 | Đang 25.500–80.000, thanh trả 26.000–90.000 | 25.500–90.000 |
| B5 | Đang 300.000–800.000, thanh trả 250.000–500.000 | 250.000–800.000 |
| B6 | Đang `null`–`null`, thanh trả 0–80.000 | `null`–80.000 |
| B7 | Đang 20.000–50.000, kéo nút trái qua nút phải tới 60.000 | 50.000–60.000 |
| B8 | Thanh 20.000–50.000: vẽ 10.000 | 20.000 |
| B9 | (P32) Đang 25.000–80.500, thanh trả 81.000–90.000 (nút trái vượt qua nút phải) | 80.500–90.000 |
| B10 | (P32) Đang 25.500–80.000, thanh trả 10.000–26.000 (nút phải vượt qua nút trái) | 10.000–25.500 |
| B11 | (P32) Đang 25.000–80.500, thanh trả 81.000–81.000 (nút trái chạm nút phải) | 80.500–80.500, không bị ngược |
| B12 | (P32) Đang 300.000–800.000 và 300.000–`null`, thanh trả 500.000–500.000 | 500.000–800.000 và 500.000–`null` |
| B13 | (P32) Đang 25.400–80.000, thanh trả 25.000–25.000 (nút phải chạm nút trái) | 25.400–25.400, không bị ngược |

**S. `priceSegments`**

| # | Trường hợp | Mong đợi |
|---|---|---|
| S1 | 20–50k; 25–40k | Sinh viên |
| S2 | 50–100k; 60–80k | Sinh viên RMIT |
| S3 | 50–50k | Sinh viên (phân khúc đầu tiên chứa được) |
| S4 | 30–150k; 0–20k; trống cả hai; chỉ có Đến 30k; chỉ có Từ 30k; 300–800k | Không phân khúc nào |
| S5 | Từ 500k, trống Đến; 600–800k | Sang |
| S6 | Đang Sinh viên, gõ thành 25–45k | Vẫn Sinh viên |
| S7 | Đang Sinh viên, gõ thành 60–80k | Sinh viên RMIT |
| S8 | Đang thanh đầy đủ, gõ 30–40k | Vẫn thanh đầy đủ |
| S9 | Đang thanh đầy đủ, gõ 600–800k | Sang |
| S10 | Gõ ngược 100k–50k | Thanh nhận 50k–100k |

**H. `hoursBar`**

| # | Trường hợp | Mong đợi |
|---|---|---|
| H1 | 08:00–22:00; 18:00–02:00; 00:00–24:00; 18:00–08:00 → phút | 480–1320; 1080–1560; 0–1440; 1080–1920 |
| H2 | Kéo giờ đóng tới phút 1440; 1560 | "24:00"; "02:00" |
| H3 | 08:00–22:00, kéo giờ đóng về 08:00 | 08:00–08:15 |
| H4 | 08:00–22:00, kéo giờ mở tới 22:00 | 21:45–22:00 |
| H5 | 18:00–02:00, kéo giờ mở tới 1:00 sáng hôm sau | 23:45–02:00 |
| H6 | 02:00–22:00, kéo giờ đóng tới 6h sáng hôm sau | 02:00–02:00 (đủ 24 giờ) |
| H7 | 18:00–06:00, kéo giờ mở về 02:00 | 06:00–06:00 (đủ 24 giờ) |
| H8 | 18:00–08:00, chỉ kéo giờ mở tới 19:00 | 19:00–08:00 |
| H9 | 08:05–22:00, chỉ kéo giờ đóng tới 21:00 | 08:05–21:00 |
| H10 | 08:00–22:00, kéo giờ mở vượt qua giờ đóng tới 23:00 | 22:00–23:00 |
| H11 | Chữ giờ đóng của 18:00–02:00; 08:00–22:00; 00:00–24:00 | "02:00 hôm sau"; "22:00"; "24:00" |
| H12 | Mọi kết quả từ H2 tới H10 đưa qua `validateWeek` | Hợp lệ |
| H13 | (P32) 23:50–02:00, chỉ kéo giờ đóng tới 3:00 sáng hôm sau | 23:50–03:00 |
| H14 | (P32) 23:50–02:00 và 08:00–08:10, chạm nút rồi thả tại chỗ | Giữ nguyên |
| H15 | (P32) 08:05–22:00, kéo giờ đóng vượt qua giờ mở tới 06:00 | 06:00–08:05 |
| H16 | (P32) 18:00–02:00, kéo giờ mở tới 3:00 sáng hôm sau; 18:00–24:00, kéo giờ mở tới 1:00 sáng hôm sau | 23:45–02:00; 23:45–24:00 |
| H17 | (P32) 08:10–22:00, kéo giờ đóng vượt qua giờ mở tới 08:00 | 07:55–08:10 (đủ 15 phút) |
| H18 | (P32) 00:10–22:00, kéo giờ đóng về 0h | 00:00–00:10 |
| H19 | (P32) Mọi kết quả từ H13 tới H18 đưa qua `validateWeek` | Hợp lệ |

**W. `weekSchedule`**

| # | Trường hợp | Mong đợi |
|---|---|---|
| W1 | 7 ngày giống nhau | Không có ngày đặc biệt |
| W2 | T2 nghỉ, còn lại 08:00–22:00 | T2 |
| W3 | Chỉ mở T7, CN | T2–T6 là ngày đặc biệt; giờ chung là của T7 |
| W4 | T2–T5 một kiểu, T6–CN kiểu khác | T6, T7, CN |
| W5 | T2–T4 kiểu X, T5–T7 kiểu Y, CN nghỉ | Giờ chung là X; đặc biệt: T5, T6, T7, CN |
| W6 | Nghỉ cả 7 ngày | Không có ngày đặc biệt, giờ chung rỗng |
| W7 | Sửa giờ chung khi T2 là ngày đặc biệt | 6 ngày đổi, T2 giữ nguyên, tuần cũ không bị sửa tại chỗ |

Phần giao diện không có test tự động, vì các thành phần Ionic cần trình duyệt thật; kiểm ở mục 5, bước 3.

---

## 5. Thứ tự triển khai và GATE

1. **Laptop:** các bước 2 (code) không cần laptop. Từ bước 3 trở đi laptop phải bật và có mạng.
2. **Code** (checklist 1–9), kiểm cục bộ.
3. **Kiểm trong trình duyệt của Claude**, `http://localhost:5173`, khổ 428 × 926 và 375 × 812, cả sáng và tối. `[USER]` đăng nhập nếu trình duyệt đang chưa đăng nhập. **Không bấm Lưu hay Gửi.**

   | # | Kiểm | Mong đợi |
   |---|---|---|
   | K1 | Thêm quán: lúc mới mở | "Chưa rõ giá" sáng, hai ô trống, thanh xám; giờ chung 08:00–22:00 |
   | K2 | Bấm lần lượt 5 phân khúc, bấm lại phân khúc đang chọn | Đúng P3, P4, P7 |
   | K3 | Kéo thật bằng chuột cả hai nút giá ở "Sinh viên" | Bong bóng đúng số, không bị cắt chữ; thả tay thì ô số đổi |
   | K4 | Gõ 25.500 rồi kéo nút phải; gõ 800.000 ở ô Đến rồi kéo nút trái | Đầu không kéo giữ nguyên |
   | K5 | Kéo giờ qua nửa đêm; kéo hai nút trùng nhau | "hôm sau" hiện đúng; nút dừng ở 15 phút và vẽ đúng chỗ |
   | K6 | Vạch 24h và các nhãn so với vị trí nút kéo thật | Lệch không quá 2 điểm |
   | K7 | Chạm số giờ → bánh xe → Xong | Giờ đổi, thanh chạy theo |
   | K8 | Thêm khung tới 3; xoá khung; "Mở 24h" bật, tắt | Đúng P18, P19 |
   | K9 | Thêm ngày đặc biệt (Nghỉ, rồi Khác giờ), sửa giờ chung, bỏ ngày | Đúng P17, P20–P22 |
   | K10 | Bật rồi tắt "Chưa rõ giờ" | Giờ và ngày đặc biệt còn nguyên |
   | K11 | Mở form sửa của mọi quán hiện có | Giá và giờ hiện đúng như trang chi tiết. Bấm Huỷ ngay thì không hỏi "Bỏ thay đổi?" |
   | K12 | Dán link có U+0001 ở giữa rồi rời ô | Báo lỗi link ngay |
   | K13 | Bảng lỗi của trình duyệt | Không có lỗi mới |

4. **So với database, chỉ đọc qua SSH:** `is_google_maps_url` với đúng 3 link thêm ở mục 3.4 phải trả sai, và link thường phải trả đúng.
5. **Commit, push.** Claude `git add` đúng các file của đợt này; `[USER]` commit và push. Claude kiểm ci, deploy-web, Pages phục vụ 0.8.0.
6. **GATE — iPhone.** `[USER]`:
   1. Mở app tới khi Cài đặt ghi 0.8.0.
   2. Sửa một quán có thật: bấm phân khúc, kéo giá, kéo giờ, thêm một ngày "Nghỉ" nếu quán đó nghỉ thật, rồi Lưu. Trang chi tiết phải hiện đúng. Gợi ý dùng quán `b94a4e71`, đang ghi giá 20 ₫ – 70 ₫, có vẻ thiếu ba số 0.
   3. Kéo nút giờ mở từ sát đầu thanh (0h): app không bị quay lại trang trước.
   4. Vuốt lên xuống khi ngón tay đặt trên thanh: trang vẫn cuộn, giá và giờ không đổi.
7. **Ghi kết quả.** Claude ghi mục "Kết quả" của file này, ghi "đã hoàn thành" vào Y1 và Y3 trong file ý tưởng (không add file đó), cập nhật ghi nhớ; `[USER]` commit và push file này.

---

## 6. Rủi ro và cách xử lý

| Rủi ro | Cách xử lý |
|---|---|
| Lỡ chạm vào thanh thì nút gần nhất nhảy tới đó | Đây là cách `IonRange` hoạt động. Giá trị mới thấy ngay ở ô số; bấm Huỷ thì không lưu gì. GATE bước 4 kiểm trường hợp vuốt trang |
| Kéo từ mép trái bị iPhone hiểu là vuốt quay lại | P27 và GATE bước 3. Vẫn bị thì dừng, quay về PLAN |
| Hai nút kéo đè lên nhau khi khung quá ngắn | Chạm bên trái hoặc bên phải hai nút để chọn nút; hoặc dùng bánh xe |
| Mở form rồi lưu làm đổi giờ, giá của quán cũ | Không ghi gì cho tới khi user kéo, gõ hoặc bấm. K11 kiểm trên mọi quán hiện có |
| Chức năng hỏng sau khi lên bản mới | `git revert` commit rồi push. Dữ liệu không đổi định dạng nên bản 0.7.1 đọc được hết |

---

## 7. Checklist

```
IMPLEMENTATION CHECKLIST:
1. Tạo shared/range/barEnds.ts và barEnds.test.ts (mục 3.1, bảng B).
2. Tạo shared/components/RangeBar.tsx và rangeBar.css (mục 3.1).
3. Tạo shared/money/priceSegments.ts và priceSegments.test.ts (mục 3.2, bảng S).
4. Sửa shared/components/PriceRangeInput.tsx (P1–P12).
5. Sửa features/opening-hours/openingHours.ts và openingHours.test.ts (mục 3.3).
6. Tạo hoursBar.ts, hoursBar.test.ts, weekSchedule.ts, weekSchedule.test.ts (mục 3.3, bảng H và W).
7. Tạo TimeRangeRow.tsx, DayRangesEditor.tsx, ExceptionDayRow.tsx; viết lại OpeningHoursEditor.tsx (P13–P25).
8. Sửa parseGoogleMapsUrl.ts, parseGoogleMapsUrl.test.ts, placeSchema.test.ts (mục 3.4).
9. Đổi phiên bản web 0.8.0 (package.json dòng 3, package-lock.json dòng 3 và 9).
10. Chạy song song lint, typecheck, test, prettier --check trên file đã đổi; rồi build và check:size; kiểm file mới dùng LF. Sửa tới khi đạt.
11. Kiểm laptop trả lời qua địa chỉ công khai và SSH. Không trả lời thì dừng, báo user.
12. Kiểm trong trình duyệt K1–K13 (mục 5, bước 3), không lưu dữ liệu; [USER] đăng nhập nếu cần. Sai so với kế hoạch thì sửa code; cần đổi kế hoạch thì quay về PLAN.
12a. (P30) RangeBar.tsx: thêm thuộc tính tuỳ chọn isBelow (vẽ ở hàng thứ hai) vào RangeBarMark; nhãn có isBelow nhận class wtg-range-bar__mark--below; hàng nhãn nhận thêm class wtg-range-bar__marks--two-rows khi có ít nhất một nhãn isBelow.
12b. (P30) rangeBar.css: wtg-range-bar__mark--below đặt top 14px; wtg-range-bar__marks--two-rows đặt height 32px.
12c. (P30) hoursBar.ts: nhãn "hôm sau" thêm isBelow; sửa câu mô tả HOURS_BAR_MARKS cho đúng.
12d. (P30) Chạy lại mục 10; kiểm lại K6 ở 428 × 926 và 375 × 812, sáng và tối: không nhãn nào cách nhãn cùng hàng dưới 4 điểm, "hôm sau" không đè lên nút hay chữ bên dưới.
13. So 3 link có ký tự ẩn với database, chỉ đọc (mục 5, bước 4).
14. Claude git add các file của đợt này và docs/PLAN-Y1-Y3.md (không add docs/DESIGN-IDEAS-2026-12.md); [USER] commit (không git add .) và push.
15. Claude kiểm ci, deploy-web và phiên bản 0.8.0 trên Pages; đỏ thì dừng.
16. [GATE] [USER] Kiểm trên iPhone (mục 5, bước 6).
16a. (P31) RangeBar.tsx: gắn ref vào div wtg-range-bar; một useEffect chạy một lần, thêm listener gốc của trình duyệt cho touchstart (passive) và mousedown, chỉ gọi stopPropagation; gỡ khi đóng. Không dùng onTouchStart của React vì React nghe ở gốc trang, chạy sau Ionic. Ghi lý do trong chú thích.
16b. (P31) Đổi phiên bản web 0.8.1 (package.json dòng 3, package-lock.json dòng 3 và 9).
16c. (P31) Chạy lại mục 10.
16d. (P31) Kiểm trong trình duyệt, đi đúng đường trang chi tiết → Sửa, không lưu: K14 kéo nút giờ và nút giá từ đầu thanh ra, nút phải chạy theo, form không đóng, cử chỉ giành được là range; K15 kéo từ mép trái ở chỗ không có thanh thì vẫn quay lại; K16 chạm một điểm trên thanh thì nút vẫn nhảy tới.
16e. Claude git add RangeBar.tsx, package.json, package-lock.json và file này; [USER] commit, push. Claude kiểm ci, deploy-web, Pages 0.8.1.
16f. [GATE] [USER] Trên iPhone: kéo nút giờ mở từ 0h ra 10 lần, không lần nào bị quay lại; vuốt trang khi ngón tay đặt trên thanh vẫn cuộn. Vẫn bị quay lại thì nguyên nhân còn lại là cử chỉ của chính iPhone: dừng, quay về PLAN.
17. Claude ghi mục Kết quả của file này, ghi "đã hoàn thành" vào Y1 và Y3 trong docs/DESIGN-IDEAS-2026-12.md, cập nhật ghi nhớ, git add file này; [USER] commit, push.
18. (P32) shared/range/barEnds.ts, hàm keepUntouchedEnds, giữ nguyên tham số và kiểu trả về. Xét từng đầu theo thứ tự: (a) đầu nào bằng đúng chỗ đang vẽ thì giữ giá trị đang có, như hiện nay; (b) hai nút đổi vai, tức đầu dưới mới bằng chỗ đang vẽ của đầu trên cũ còn đầu trên mới thì khác (hoặc ngược lại), thì đầu đó lấy giá trị đang có của đầu kia; (c) còn lại lấy giá trị mới, nhưng không vượt qua giá trị đang có của đầu kia (đầu kia trống thì bỏ qua). Cập nhật chú thích. barEnds.test.ts: thêm B9–B13, test cũ giữ nguyên.
19. (P32) features/opening-hours/hoursBar.ts, hàm endsToRange, giữ nguyên tham số và kiểu trả về. Tìm đầu không kéo bằng cách so với khung cũ: (a) đầu dưới mới bằng giờ mở cũ: giờ mở giữ nguyên, giờ đóng nằm trong 15 phút tới 24 giờ sau giờ mở; hai đầu đều như cũ thì trả lại khung cũ; (b) đầu trên mới bằng giờ đóng cũ hoặc giờ mở cũ (đổi vai): giờ đóng lấy đúng số đó, giờ mở nằm trong 24 giờ tới 15 phút trước giờ đóng, không quá 23:45, không dưới 00:00; (c) đầu dưới mới bằng giờ đóng cũ (đổi vai): giờ đóng cũ trước 24:00 thì thành giờ mở, giờ đóng mới giới hạn như (a); từ 24:00 trở đi thì giữ giờ đóng cũ, giờ mở dừng ở giới hạn như (b). Cập nhật chú thích. hoursBar.test.ts: thêm H13–H19, test cũ giữ nguyên.
20. (P32) Đổi phiên bản web 0.8.2 (package.json dòng 3, package-lock.json dòng 3 và 9).
21. (P32) Chạy lại mục 10.
22. (P32) Kiểm trong trình duyệt ở form sửa, không lưu: K17 đặt giờ mở 23:50 bằng bánh xe rồi kéo giờ đóng, giờ mở vẫn 23:50; K18 đặt khung 08:00–08:10 rồi chạm đúng giữa nút và thả, giờ không đổi; K19 đặt giờ mở 08:05 rồi kéo giờ đóng vượt qua, giờ đóng thành 08:05; K20 gõ Đến 80.500 rồi kéo nút trái vượt qua, ô Từ thành 80.500; K21 kéo nút từ 0h ra, app không bị quay lại trang trước.
23. (P32) Claude ghi thêm kết quả 18–22 và kết quả REVIEW vào mục Kết quả; git add barEnds.ts, barEnds.test.ts, hoursBar.ts, hoursBar.test.ts, package.json, package-lock.json và file này; [USER] commit, push một lần. Claude kiểm ci, deploy-web, Pages 0.8.2, báo trong chat và cập nhật ghi nhớ.
```

---

## Kết quả

**Kết quả kiểm (2026-12-25).**

- Mục 10, 12d, 16c: prettier, typecheck, lint (0 lỗi, 1 cảnh báo có sẵn ở `PlaceFormPage.tsx`), vitest (42 file, 363 test), build, check:size đều đạt.
- Mục 11: laptop trả lời qua địa chỉ công khai và SSH.
- Mục 12: K1–K13 đạt trong trình duyệt. Form của cả 8 quán đang hiện khớp trang chi tiết, bấm Huỷ không hỏi gì. Không lưu dữ liệu.
- Mục 13: database từ chối cả 3 link có ký tự ẩn và nhận link thường, giống web.
- Mục 14–15: commit `bc68d50` (23 file); ci và deploy-web xanh; GitHub Pages phục vụ 0.8.0.
- Mục 16, GATE iPhone lần 1: đạt, trừ bước 3 (kéo nút từ 0h rất dễ bị quay lại trang trước). Đã quay về PLAN, thêm P31.
- Mục 16d: K14–K16 đạt trong trình duyệt.
  - Kéo từ 0h không còn bị quay lại, cử chỉ giành được là `range`; thanh giá cũng vậy.
  - Vuốt từ mép trái ở chỗ không có thanh vẫn quay lại; chạm một điểm trên thanh thì nút vẫn nhảy tới.
- Mục 16e: commit `a4cbc33` (4 file); ci và deploy-web xanh; GitHub Pages phục vụ 0.8.1.
- Mục 16f, GATE iPhone lần 2: user báo kéo từ 0h hết bị quay lại.

**Lệch so với kế hoạch (để REVIEW).**

- Hai lần quay về PLAN, user duyệt cả hai: P30 (nhãn "24h", "hôm sau", "6h" đè lên nhau) và P31 (kéo từ 0h bị quay lại). P27 (chừa lề 16 điểm) không đủ để tránh vùng quay lại 50 điểm của Ionic.
- K1–K13 không thử kéo từ 0h theo đúng đường trang chi tiết → Sửa, nên lỗi của P31 chỉ lộ ra trên iPhone.
- 16f: user không nêu số lần kéo và không nhắc lại việc cuộn trang trên thanh ở bản 0.8.1. Việc cuộn đã đạt ở lần 1 (bản 0.8.0).

**Ghi chú (không phải lệch).**

- Nhật ký tăng từ 42 lên 44 dòng trong lúc user thử trên iPhone; quán `b94a4e71` đang lưu giờ 07:15–22:00 (trước là 09:00–22:00).
- Lỗi có từ trước, chưa sửa: vuốt quay lại khi đang sửa quán thì mất hết thay đổi mà không hỏi; chỉ nút Huỷ mới hỏi.

**REVIEW (2026-12-25): `IMPLEMENTATION DEVIATES FROM PLAN`, 8 chỗ lệch nhỏ.**

- Lệch 1–3 trái P10, P15: giờ mở 23:50, 23:55 bị đổi thành 23:45; khung dưới 15 phút bị nới ra khi chỉ chạm nút; kéo nút này vượt qua nút kia thì số lẻ bị làm tròn. User chọn sửa, thành P32. Không quán nào đang lưu rơi vào các trường hợp này.
- Lệch 4–8 để nguyên, không ảnh hưởng người dùng:
  - 16f: user chưa nói đủ số lần kéo và việc cuộn trang ở bản 0.8.1.
  - Thêm hàm `getPriceBounds`, `getMarkClassName`; thêm 2 test ngoài bảng.
  - Chọn "Khác giờ" khi giờ chung đang trống thì điền 08:00–22:00.

**Kết quả P32 (mục 18–22, 2026-12-25, web 0.8.2).**

- Mục 21: prettier, typecheck, lint (0 lỗi, 1 cảnh báo có sẵn), vitest (42 file, 385 test, thêm 22 test), build, check:size đều đạt.
- Mục 22: K17–K21 đạt trong trình duyệt ở khổ 428 × 926, không có lỗi JavaScript, không lưu dữ liệu. Giờ trên bánh xe được đặt bằng lệnh rồi bấm "Xong", không xoay bằng tay.
