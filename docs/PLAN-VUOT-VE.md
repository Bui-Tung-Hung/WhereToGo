# KẾ HOẠCH: SỬA LỖI VUỐT VỀ LÀM TRANG KHÔNG HIỆN, VÀ FORM THÊM QUÁN CÒN CHỮ CŨ

Ngày: 2027-01-02. Chế độ: **PLAN**. Chưa thực hiện cho tới khi user gõ `ENTER EXECUTE MODE`.

**Nguồn:** hai lỗi, sửa chung một bản.

1. User báo trên iPhone: ở trang chủ bấm "Quán ăn" nhiều lần không mở; bấm "Quán uống" thì mở; quay về một lần lại thấy "Quán ăn". Ảnh chụp lúc vuốt chậm cho thấy hai trang chủ cùng lúc.
2. Claude thấy khi kiểm lỗi 1, user chọn sửa luôn: ở form thêm quán bấm "Huỷ", chọn "Bỏ thay đổi", mở lại form vẫn còn chữ cũ.

**Quy ước:**

- `[USER]` = bước chỉ user làm được. `[GATE]` = dừng, chờ kết quả. `P#` = mặc định, user duyệt cùng kế hoạch.
- User tự commit và push. Claude chỉ `git add` đúng file.
- Code theo skill `code-design-principles`: hàm nhỏ có test, dùng lại thứ Ionic đã có, không thêm thư viện.
- "Vuốt về" = kéo từ mép trái màn hình để quay lại trang trước. "Đổi trang ngay" = trang trước hiện luôn, app không tự trượt.

---

## 0. Phạm vi

### 0.1 Một chặng, web 0.17.2

Chỉ đổi giao diện. Không đụng database, không đổi dữ liệu đọc về nên không đổi `SAVED_DATA_VERSION`; lên bản mới vẫn giữ quán đã lưu trên máy.

### 0.2 Nguyên nhân

**Lỗi 1, vuốt về.**

Một cú vuốt đang được nhận hai lần: iPhone tự quay lại, và Ionic (bộ giao diện của app) cũng tự quay lại.

1. iPhone lùi trước, app đã về trang chủ. Ionic lùi sau thì không còn gì để lùi, nhưng đã kịp ghi "lần đổi trang tới không cần hiệu ứng" và không xoá ghi chú đó.
2. Trang mở kế tiếp dính ghi chú này: địa chỉ đã đổi sang "Quán ăn" nhưng trang vẫn trong suốt. Bấm lại "Quán ăn" thì app coi là đang ở đó rồi nên bỏ qua.
3. Ở trang chi tiết quán, hai lần lùi cùng chạy thì một cú vuốt nhảy hai trang, về thẳng trang chủ (đã dựng lại được, user chưa báo gặp).

Web không tắt được cú vuốt của iPhone, nhưng tắt được cú vuốt của Ionic.

**Lỗi 2, form còn chữ cũ.** Khi quay về, Ionic chỉ ẩn trang form và giữ nguyên mọi thứ trong đó, để lỡ người dùng đi tới lại. Bấm "+" ngay sau đó thì trang cũ được đưa ra dùng lại. Mở một trang khác trước rồi mới bấm "+" thì form trống, nên lỗi lúc có lúc không.

Cùng nguyên nhân này có một lỗi đã ghi ở `docs/PLAN-Y8.md` nhưng chưa sửa: vuốt khỏi form lúc đang lưu, bấm "+" lại, bấm Lưu lần nữa thì ra hai quán giống nhau.

### 0.3 Người dùng thấy gì khác

| Chỗ                                                | Trước                                        | Sau                                            |
| -------------------------------------------------- | -------------------------------------------- | ---------------------------------------------- |
| Vuốt về rồi bấm một nhóm                           | Có lúc không mở                              | Mở ngay lần đầu                                |
| Vuốt chậm                                          | Hai trang chủ cùng lúc                       | Một trang chủ, do iPhone trượt                 |
| Vuốt về từ trang chi tiết                          | Có thể nhảy thẳng về trang chủ               | Về đúng trang trước                            |
| Nút ‹ và lúc mở trang                              | Có trượt                                     | Như cũ                                         |
| Android và máy tính                                | Kéo từ mép trái trong trang cũng quay lại    | Chỉ còn cách quay lại có sẵn của máy, và nút ‹ |
| Vuốt về từ Tìm kiếm, Gần tôi, Vuốt rồi mở lại ngay | Lúc giữ, lúc mất chữ đã gõ                   | Luôn giữ, giống lúc bấm ‹                      |
| Form thêm quán: bấm "Huỷ" rồi mở lại               | Còn chữ cũ, ảnh cũ, dòng lỗi đỏ cũ           | Form trống                                     |
| Form thêm quán: vuốt về rồi mở lại ngay            | Lúc giữ, lúc mất chữ đã gõ                   | Luôn giữ, vì có thể là lỡ tay vuốt             |
| Vuốt khỏi form lúc đang lưu, lưu xong mới mở lại   | Còn nội dung vừa lưu, bấm Lưu thì thêm trùng | Form trống                                     |

### 0.4 Không có trong đợt này

| Việc                                                                             | Lý do                                                                                                                |
| -------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Hỏi "Bỏ thay đổi?" khi vuốt về ở form thêm, sửa, đề xuất                         | Máy lùi trang trước khi app kịp hỏi. Form sửa: user đã chấp nhận từ trước. Form thêm: chữ còn nguyên nếu mở lại ngay |
| Giữ form gõ dở sau khi đã mở trang khác hoặc tắt app                             | Như hiện nay: mở trang khác thì mất                                                                                  |
| Mở thẳng `#/places/new` bằng link, chưa có trang trước: bấm "Huỷ" không lùi được | Có từ trước. App mở từ Màn hình chính luôn bắt đầu ở trang chủ nên không gặp                                         |
| Bấm hai lần cách nhau dưới 30 phần nghìn giây thì phải quay về hai lần           | Rất hiếm. Sau khi sửa không còn làm trang bị ẩn                                                                      |

### 0.5 Đã kiểm khi lập kế hoạch (2027-01-02)

Kiểm bằng trình duyệt thử, dữ liệu giả, đăng nhập giả. Đoạn sửa chỉ được chèn lúc trình duyệt tải trang, không ghi vào file nào của dự án.

| Việc                                                                             | Kết quả                                                                                                                                                                                                         |
| -------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Làm lại đúng các bước của user trên bản hiện tại                                 | Ra đúng lỗi                                                                                                                                                                                                     |
| Cùng các bước, tắt cú vuốt của Ionic                                             | Hết lỗi, nhưng sau khi iPhone trượt xong app tự trượt thêm khoảng 0,5 giây                                                                                                                                      |
| Cùng các bước, thêm "đổi trang ngay"                                             | Hết lỗi, không trượt thêm, trang trước hiện sau khoảng 0,03 giây. Nút ‹ vẫn trượt                                                                                                                               |
| Máy không báo "tôi đã trượt rồi"                                                 | Lỗi vẫn hết, chỉ còn trượt thêm một lần                                                                                                                                                                         |
| iPhone có báo không                                                              | Có từ iOS 18, theo tài liệu và code của WebKit. **Chưa thấy ai kiểm trong app thêm vào Màn hình chính**, nên GATE phải xem chỗ này                                                                              |
| Chỗ cuộn ở Tìm kiếm, bảng đang mở, vuốt hai lần liền, vuốt tới, giảm chuyển động | Không khác bản hiện tại                                                                                                                                                                                         |
| Bỏ hook chặn chạm, kéo nút trái của thanh giá từ 0                               | Kéo bình thường khi đã tắt cú vuốt của Ionic. Nếu chưa tắt thì kéo bị đứt giữa chừng, nên hai việc phải đi cùng nhau                                                                                            |
| Soát chéo kế hoạch với code và thư viện Ionic (hai lượt)                         | Ra một chỗ hở: vuốt về một trang, đi tiếp rồi mở lại đúng trang đó thì mất hiệu ứng trượt. Đã dựng lại được, đã sửa ở mục 2.1 và thử đạt                                                                        |
| Form: làm lại lỗi "Bỏ thay đổi" và lỗi thêm trùng trên bản hiện tại              | Ra đúng cả hai; lỗi trùng gửi hai mã quán khác nhau                                                                                                                                                             |
| Form: xoá trắng lúc mở lại                                                       | Hết lỗi, nhưng chữ cũ loé lên một khung hình trước khi trang trượt vào. Không dùng cách này                                                                                                                     |
| Form: xoá trắng ngay khi trang đã bị che hẳn                                     | Hết cả hai lỗi, không loé. Ô chữ, ảnh, vị trí, nút giá và giờ, dòng lỗi, chỗ cuộn đều về ban đầu. "Tiếp tục sửa" và vuốt về vẫn giữ chữ                                                                         |
| Form: bấm "Dùng vị trí hiện tại", Huỷ ngay, vị trí về sau                        | Nếu không chặn thì vị trí cũ lọt vào form trống. Chặn theo mã quán thì hết, form mới vẫn lấy được vị trí, dán được link và lưu được                                                                             |
| Soát chéo phần form với code, Ionic và thư viện form (hai lượt)                  | Ra hai chỗ hở, đã dựng lại được cả hai: lưu xong sau khi vuốt đi thì form mới báo lỗi đỏ khi vừa gõ; nhóm tạo xong muộn tự chọn vào form mới. Đã sửa ở mục 2.3 và thử đạt; lưu và tạo nhóm bình thường vẫn chạy |

---

## 1. Bảng mặc định

| #   | Hạng mục                                                                    | Mặc định                                                                                                                                                                                  |
| --- | --------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| P1  | Cú vuốt của Ionic                                                           | Tắt cho cả app, trên mọi máy. Việc vuốt về để máy tự lo                                                                                                                                   |
| P2  | Hiệu ứng sau khi máy đã trượt                                               | Đổi trang ngay. App biết nhờ sự kiện `popstate` có `hasUAVisualTransition` là `true`                                                                                                      |
| P3  | Các lần đổi trang khác                                                      | Giữ hiệu ứng trượt của Ionic như hiện nay. Ai bật "Giảm chuyển động" thì vẫn không có hiệu ứng                                                                                            |
| P4  | Máy không báo                                                               | Coi như chưa trượt, chạy hiệu ứng như P3. Không đoán bằng vị trí ngón tay                                                                                                                 |
| P5  | Hook `useKeepTouchesInside`                                                 | Xoá cùng hai chỗ gọi. Nó chỉ có một việc là chặn cú vuốt của Ionic, nay đã tắt. Lề hai bên thanh kéo vẫn giữ vì nó tránh cú vuốt của iPhone                                               |
| P6  | Ghi chú trong code nói về cú vuốt của Ionic                                 | Sửa cho đúng, không đổi cách chạy                                                                                                                                                         |
| P7  | Khi nào form thêm quán trống lại                                            | Sau khi bấm "Huỷ" (kể cả khi không bị hỏi), hoặc sau khi lưu xong. Trống hết: ô chữ, ảnh, vị trí, nút đang chọn, dòng lỗi, chỗ cuộn, và là một quán khác (mã mới, đúng P26 `PLAN-Y11.md`) |
| P8  | Vuốt về, hoặc quay lại bằng nút của máy                                     | Giữ nguyên phần đang gõ nếu mở lại form ngay. Lưu bị lỗi cũng giữ, để bấm Lưu lại                                                                                                         |
| P9  | Lúc nào thì xoá trắng                                                       | Khi trang đã bị che hẳn, không phải lúc mở lại, để chữ cũ không loé lên                                                                                                                   |
| P10 | Kết quả về muộn của lần thêm cũ: vị trí, link Google Maps, nhóm mới vừa tạo | Bỏ qua, không ghi vào form mới. Nhóm đã tạo thì vẫn có trong danh sách nhóm, chỉ không tự được chọn                                                                                       |
| P11 | Form sửa và form đề xuất sửa                                                | Không đổi. Ionic đã đóng hẳn hai trang này khi quay về                                                                                                                                    |

Đã cân nhắc và không chọn: chặn chạm ở mép trái để iPhone không vuốt được (người khác báo lúc được lúc không, và làm hỏng việc bấm, cuộn ở mép); chỉ xoá ghi chú kẹt trong Ionic (phải sửa vào thư viện, vẫn thấy hai trang chủ và vẫn nhảy hai trang).

---

## 2. Thiết kế code

Đường dẫn tính từ `web/src/`, trừ khi ghi khác.

| File                                                           | Đổi                                                                                                                                                                                                             |
| -------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `app/pageAnimation.ts` (mới)                                   | Xuất một hàm `createPageAnimation(): AnimationBuilder`, mô tả ở mục 2.1                                                                                                                                         |
| `app/pageAnimation.test.ts` (mới)                              | Test M1–M6, mục 3                                                                                                                                                                                               |
| `main.tsx`                                                     | `setupIonicReact` thêm `swipeBackEnabled: false` và `navAnimation: createPageAnimation()`; giữ `mode`, `animated`. Ghi chú một câu: để cả hai cùng nhận cú vuốt thì trang mở sau bị ẩn (`docs/PLAN-VUOT-VE.md`) |
| `shared/hooks/useKeepTouchesInside.ts`                         | Xoá file (P5)                                                                                                                                                                                                   |
| `shared/components/RangeBar.tsx`                               | Bỏ import hook, `containerRef`, lời gọi hook, dòng ghi chú trên nó, `ref={containerRef}`; bỏ `useRef` khỏi import nếu không còn dùng                                                                            |
| `features/map/PlaceMap.tsx`                                    | Bỏ import hook, `frameRef`, lời gọi hook, `ref={frameRef}`; giữ `containerRef`                                                                                                                                  |
| `features/swipe/swipeMotion.ts`                                | Ghi chú của `SWIPE_GESTURE_PRIORITY` thành: "Mức ưu tiên của cú kéo thẻ so với các cử chỉ khác của Ionic." Giữ số 110                                                                                           |
| `shared/hooks/useOnPageOpen.ts`                                | Đoạn hai của docstring thành: "So cả đường dẫn vì Ionic có thể báo trang này sắp hiện trong khi `routeInfo` còn là của trang khác (P37 PLAN-Y4.md)." Giữ code                                                   |
| `shared/hooks/useIsPageActive.ts`                              | Đoạn hai của docstring thành: "Dùng `useIonViewDidLeave` để trang chỉ bị coi là đóng khi đã rời hẳn." Giữ code                                                                                                  |
| `web/package.json` dòng 3, `web/package-lock.json` dòng 3 và 9 | 0.17.2                                                                                                                                                                                                          |
| `docs/PLAN-Y7.md`                                              | Ghi kết quả REVIEW, mục 2.2                                                                                                                                                                                     |
| `features/places/useNewPlaceDraft.ts` (mới)                    | Hook của một lần thêm quán, mục 2.3                                                                                                                                                                             |
| `features/places/useNewPlaceDraft.test.tsx` (mới)              | Test N1–N6, mục 3                                                                                                                                                                                               |
| `features/places/usePlaceFormPhotos.ts`                        | Thêm hàm `clearPhotos` (dùng `useCallback`): ảnh đã có, ảnh bị gỡ, file mới đều về danh sách trống; thêm vào `PlaceFormPhotosState` kèm một dòng mô tả                                                          |
| `features/places/PlaceFormPage.tsx`                            | Dùng hook trên, mục 2.3                                                                                                                                                                                         |
| `docs/PLAN-Y8.md`                                              | Dòng "Rời form thêm quán lúc app đang lưu…" ở mục Kết quả: thêm "Đã sửa ở web 0.17.2 (`docs/PLAN-VUOT-VE.md`)."                                                                                                 |

### 2.1 `createPageAnimation`

- Giữ một biến trong hàm: địa chỉ của trang mà máy vừa tự trượt tới, ban đầu là `null`.
- Nghe `popstate` trên `window`, kiểu bắt sớm (`capture: true`). Mỗi lần: `hasUAVisualTransition` là `true` thì ghi `window.location.href`, không thì ghi `null`. Không gỡ listener vì nó sống cùng app; hàm chỉ được gọi một lần ở `main.tsx`.
- Trả về hàm `(baseEl, opts)`: mỗi lần được gọi thì đọc địa chỉ đã ghi rồi đặt lại `null` ngay, nên mỗi cú vuốt chỉ dùng được một lần. Địa chỉ vừa đọc trùng `window.location.href` thì trả `createAnimation()` (hiệu ứng rỗng, xong ngay); không thì trả `iosTransitionAnimation(baseEl, opts)`.
- Phải có cả hai việc, vì mở trang mới không phát `popstate`. So địa chỉ: có lần vuốt Ionic không gọi hàm này (bật "Giảm chuyển động", hoặc hai mục lịch sử giống nhau), khi đó lần mở trang khác kế tiếp vẫn phải trượt. Xoá sau khi dùng: vuốt về quán A, mở đề xuất rồi bấm tên quán A thì vẫn phải trượt.
- `createAnimation`, `iosTransitionAnimation`, kiểu `AnimationBuilder` lấy từ `@ionic/react`.
- Docstring nêu: việc hàm làm, vì sao cần, và máy không báo thì vẫn trượt.

### 2.2 Ghi bù ở `docs/PLAN-Y7.md`

Thay dòng "**Khác với kế hoạch.** Chưa thấy chỗ nào." bằng:

> **REVIEW (2027-01-02): `IMPLEMENTATION DEVIATES FROM PLAN`, 6 chỗ lệch nhỏ.** User chấp nhận hết.
>
> 1. `PlaceListBody.tsx`: danh sách Gần tôi, chưa có vị trí và không có quán cá nhân thì hiện câu về vị trí trước.
> 2. `placeCache.ts`: có thêm hàm phụ `getCachedPlace`.
> 3. `personalMarks.test.ts`: M2 thiếu hai trường hợp của `canRemove` (chưa đăng nhập; điểm cao mà số lượt thả tim bằng 0).
> 4. Phần "hai nơi gọi, một thông báo" của M4 nằm ở `useRemoveFromPersonal.test.tsx`.
> 5. Ghi chú chưa chính xác ở `PlaceListBody.tsx`, `swipeDeck.ts`, `SwipeEmptyState.tsx`.
> 6. K15 không đo trang nhóm ở hai khổ 375 × 667 và 320 × 568.

### 2.3 Form thêm quán

`useNewPlaceDraft(onRestart: () => void)` trả về `{ placeId, close, isCurrent }`:

- `placeId`: mã của quán đang thêm, tạo bằng `crypto.randomUUID()`. Thay cho `newPlaceId` trong `PlaceFormPage`.
- `close()`: báo lần thêm này đã xong. Trang còn đang mở thì chờ tới khi trang bị che hẳn rồi mới bắt đầu lần mới; trang đã bị che rồi (lưu xong sau khi người dùng vuốt đi) thì bắt đầu ngay.
- `isCurrent()`: hàm của lần vẽ nào thì nhớ mã của lần vẽ đó; trả `false` khi mã đó không còn là mã đang dùng.
- Bắt đầu lần mới = tạo mã mới rồi gọi `onRestart`. Trang bị che mà chưa gọi `close()` thì không làm gì.
- Biết trang bị che hay đang mở nhờ `useIonViewDidLeave` và `useIonViewWillEnter`.

`PlaceFormPage.tsx`:

- Gọi hook sau `useForm`. `onRestart` là hàm `clearForm` trong trang: `reset(buildCreateDefaults())`, `photos.clearPhotos()`, `setNoCoordsHint(false)`.
- `handleCancel`: trong hàm chạy khi đã đồng ý rời, nếu `mode === 'create'` thì gọi `draft.close()` trước `navigate(-1)`.
- `saveByMode`, nhánh tạo quán: bỏ `setNewPlaceId(crypto.randomUUID())`.
- `submitValues` và `onSubmit` trả về `Promise<boolean>`: `true` khi đã lưu hoặc gửi xong, `false` khi bị chặn, không có gì để đề xuất, hoặc lỗi.
- Hàm mới `handleSave()` cho nút Lưu: chạy `handleSubmit`, giữ kết quả của `onSubmit`, chờ `handleSubmit` xong hẳn rồi mới gọi `draft.close()` nếu đã lưu và `mode === 'create'`. Ghi chú lý do: bước cuối của `handleSubmit` ghi "đã bấm Lưu" vào form, xoá trắng trước bước đó thì form mới báo lỗi đỏ khi vừa gõ.
- `applyParsedLink`, `handleLocationChange`, và `onChange` của `CategoryPicker`: dòng đầu, `draft.isCurrent()` là `false` thì dừng (P10). Chọn ảnh không cần chặn vì không có bước chờ.
- `<IonContent key={draft.placeId}>`, kèm ghi chú: đổi mã là dựng lại phần thân trang, để nút giá, nút giờ, ngày đặc biệt và chỗ cuộn cũng về ban đầu. Việc này chỉ xảy ra khi trang đang bị che.
- Chỗ nào đang dùng `newPlaceId` thì dùng `draft.placeId`. Docstring thêm một dòng cho P7 và P8.

---

## 3. Test tự động

`app/pageAnimation.test.ts`, giả lập `createAnimation` và `iosTransitionAnimation` của `@ionic/react`, phần còn lại giữ thật. `popstate` giả có gắn `hasUAVisualTransition`.

| #   | Trường hợp                                         | Mong đợi                                              |
| --- | -------------------------------------------------- | ----------------------------------------------------- |
| M1  | Chưa có `popstate` nào                             | Gọi `iosTransitionAnimation` với đúng hai tham số     |
| M2  | `popstate` báo `true`                              | Trả hiệu ứng rỗng, không gọi `iosTransitionAnimation` |
| M3  | Sau M2, mở trang khác bằng `history.pushState`     | Trượt như thường                                      |
| M4  | Sau M2, một `popstate` báo `false` về cùng địa chỉ | Trượt như thường                                      |
| M5  | `popstate` không có thuộc tính này (máy cũ)        | Trượt như thường                                      |
| M6  | Sau M2, gọi hàm lần nữa ở cùng địa chỉ             | Trượt như thường                                      |

Việc tắt cú vuốt của Ionic nằm ở cấu hình nên kiểm bằng K1–K4.

`features/places/useNewPlaceDraft.test.tsx`, giả lập hai hook "trang hiện" và "trang bị che" của `@ionic/react` để test tự gọi.

| #   | Trường hợp                                           | Mong đợi                                                                |
| --- | ---------------------------------------------------- | ----------------------------------------------------------------------- |
| N1  | `close()` rồi trang bị che                           | Trước lúc bị che: chưa đổi gì. Sau đó: `onRestart` chạy một lần, mã mới |
| N2  | Trang bị che, không gọi `close()`                    | Không chạy `onRestart`, giữ mã                                          |
| N3  | Trang bị che rồi mới `close()`                       | `onRestart` chạy ngay, mã mới                                           |
| N4  | Bị che, mở lại, rồi `close()`                        | Chờ tới lần bị che kế tiếp                                              |
| N5  | `isCurrent` của lần vẽ cũ, sau khi bắt đầu lần mới   | Cũ trả `false`, mới trả `true`                                          |
| N6  | Sau N1, mở lại rồi bị che lần nữa mà không `close()` | Không chạy thêm, giữ mã                                                 |

---

## 4. Kiểm trong trình duyệt

Dùng bộ thử có sẵn (Playwright, khổ 428 × 926, cảm ứng, dữ liệu giả, không có yêu cầu nào ra ngoài máy). iPhone được giả lập: kéo từ mép, máy giành cú chạm, lùi lịch sử, báo "đã trượt". Chạy trên code thật của dự án; K1–K4 chạy thêm trên bản build.

| #   | Kiểm                                                                                                                                              | Mong đợi                                                                              |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| K1  | Mở "Quán ăn", vuốt về kiểu iPhone, bấm "Quán ăn" một lần                                                                                          | Trang chủ hiện, không trượt thêm; "Quán ăn" mở ngay, không trang nào bị ẩn            |
| K2  | "Quán uống" → một quán → vuốt về → vuốt về                                                                                                        | Về danh sách, rồi về trang chủ; mỗi cú vuốt một trang                                 |
| K3  | iPhone lùi đúng lúc đang kéo, lúc thả tay, và sau khi thả 80 phần nghìn giây                                                                      | Cả ba lần như K1                                                                      |
| K4  | Chỉ kéo từ mép trái, máy không lùi                                                                                                                | Vẫn ở trang cũ, bấm được                                                              |
| K5  | Nút ‹ sau khi vuốt về; mở trang sau khi vuốt về; vuốt về danh sách, mở một quán, rồi mở lại đúng danh sách đó                                     | Cả ba đều trượt                                                                       |
| K6  | Máy không báo "đã trượt"                                                                                                                          | Như K1, chỉ khác là có trượt thêm                                                     |
| K7  | Bật "Giảm chuyển động"                                                                                                                            | Như K1, không có hiệu ứng nào                                                         |
| K8  | Tìm kiếm cuộn 300 px → một quán → vuốt về; mở bảng ở trang chi tiết rồi vuốt về                                                                   | Giữ chỗ cuộn; bảng đóng theo trang                                                    |
| K9  | Vuốt hai lần liền; vuốt về rồi vuốt tới; bấm ngay sau khi vuốt                                                                                    | Không trang nào bị ẩn                                                                 |
| K10 | Form thêm quán: kéo nút trái của thanh giá và thanh giờ từ đầu thanh                                                                              | Nút chạy theo tay tới hết cú kéo, không rời trang                                     |
| K11 | Trang Vuốt: kéo thẻ trái, phải, và kéo chưa đủ rồi thả                                                                                            | Như hiện nay                                                                          |
| K12 | Gần tôi bằng dữ liệu thật trong trình duyệt của app, chặn mọi lệnh ghi: kéo bản đồ từ sát mép trái, bấm một ghim                                  | Bản đồ chạy theo, không rời trang; ghim mở được                                       |
| K13 | Form thêm: điền tên, vị trí, nhóm, giá, giờ, một ảnh; "Huỷ" → "Tiếp tục sửa"; "Huỷ" → "Bỏ thay đổi"; mở lại ngay                                  | "Tiếp tục sửa" giữ nguyên; mở lại thì trống hết như P7, ở đầu trang, không loé chữ cũ |
| K14 | Bấm Lưu khi form trống (ra ba dòng lỗi), "Huỷ", mở lại. Cuộn xuống mà không điền gì, "Huỷ", mở lại                                                | Không còn dòng lỗi; ở đầu trang                                                       |
| K15 | Điền form, vuốt về, mở lại ngay                                                                                                                   | Còn nguyên                                                                            |
| K16 | Lưu xong, về, mở lại. Vuốt đi lúc đang lưu, lưu xong mới mở lại; gõ rồi xoá tên; bấm Lưu                                                          | Cả hai đều trống; gõ rồi xoá tên thì chưa có dòng đỏ nào; chỉ một mã quán được gửi    |
| K17 | Vuốt đi lúc đang lưu, mở lại khi chưa lưu xong. Lưu bị lỗi sau khi vuốt đi, mở lại                                                                | Lưu xong thì sang trang quán; lưu lỗi thì form còn nguyên                             |
| K18 | "Dùng vị trí hiện tại" trả chậm, "Huỷ" ngay, mở lại; làm tương tự với "Nhóm mới" (vai admin). Rồi ở form mới: bấm vị trí, dán link, tạo nhóm, Lưu | Vị trí và nhóm của lần cũ không lọt vào; form mới nhận đủ và lưu được                 |
| K19 | Form sửa, form đề xuất: đổi tên, "Huỷ" → "Bỏ thay đổi", mở lại                                                                                    | Hiện dữ liệu đang có của quán, như hiện nay                                           |
| K20 | Kết thúc                                                                                                                                          | Tắt máy chủ thử; `git status` chỉ có file của đợt này                                 |

**`[GATE]`** `[USER]` trên iPhone, mở app từ Màn hình chính:

1. Cài đặt ghi 0.17.2. Còn số cũ thì tắt hẳn app rồi mở lại.
2. Mở "Quán ăn", vuốt về **thật chậm**: chỉ thấy một trang chủ. Thả tay xong trang chủ đứng yên, không trượt thêm lần nữa.
3. Bấm "Quán ăn": mở ngay lần đầu. Làm lại bước 2 và 3 khoảng năm lần, đổi nhóm, có lần vuốt nhanh.
4. Mở một nhóm, mở một quán, vuốt về một lần: ra danh sách của nhóm, không về thẳng trang chủ.
5. Vuốt nửa chừng rồi đẩy ngược lại: vẫn ở trang cũ, bấm vẫn được.
6. Bấm ‹: vẫn trượt như trước.
7. Form thêm quán: kéo nút trái của thanh giờ đang ở 0h. Gần tôi: kéo bản đồ. Trang Vuốt: kéo thẻ. Không chỗ nào tự quay về.
8. Form thêm quán: gõ tên bất kỳ, bấm "Huỷ", chọn "Bỏ thay đổi", bấm "+" lại ngay: form trống.
9. Gõ tên bất kỳ, vuốt về, bấm "+" lại ngay: chữ còn nguyên. Bấm "Huỷ" → "Bỏ thay đổi" để dọn. Không cần bấm Lưu.

Không đạt ở bước nào thì ghi lại bước đó, quay về PLAN. Nếu chỉ hỏng ở phần "không trượt thêm" của bước 2 thì lỗi chính vẫn đã hết, không cần gỡ bản này.

---

## 5. Rủi ro và cách xử lý

| Rủi ro                                                 | Xử lý                                                                                                   |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------- |
| iPhone không báo "đã trượt" trong app ở Màn hình chính | Chỉ thấy trượt thêm khoảng 0,5 giây (K6). GATE bước 2 xem đúng chỗ này                                  |
| Người dùng Android hoặc máy tính quen kéo từ mép       | Android có cú vuốt của máy; máy tính có nút quay lại. Nút ‹ luôn có                                     |
| Hiệu ứng trượt được nạp cùng app thay vì nạp sau       | File lớn hơn một chút; `check:size` chặn nếu vượt mức                                                   |
| Nâng Ionic sau này                                     | `swipeBackEnabled` và `navAnimation` là cấu hình công khai của Ionic, không đụng vào bên trong thư viện |
| Form bị xoá nhầm khi người dùng còn cần                | Chỉ xoá sau "Huỷ" hoặc sau khi lưu xong. Vuốt về, lưu lỗi, "Tiếp tục sửa" đều giữ (K13, K15, K17)       |
| `PlaceFormPage.tsx` đã dài (820 dòng)                  | Phần mới nằm trong hook riêng có test; trang chỉ thêm khoảng 25 dòng                                    |
| Cần quay lại bản cũ                                    | Hoàn tác một commit, không có gì trong database phải đổi theo                                           |

---

## 6. Checklist

```
IMPLEMENTATION CHECKLIST:

LỖI VUỐT VỀ
1. app/pageAnimation.ts và app/pageAnimation.test.ts, test M1–M6 (P2–P4, mục 2.1, 3).
2. main.tsx: swipeBackEnabled: false, navAnimation: createPageAnimation(), ghi chú (P1).
3. RangeBar.tsx và PlaceMap.tsx bỏ hook; xoá shared/hooks/useKeepTouchesInside.ts (P5).
4. Sửa ghi chú ở swipeMotion.ts, useOnPageOpen.ts, useIsPageActive.ts (P6).

LỖI FORM CÒN CHỮ CŨ
5. places/useNewPlaceDraft.ts và places/useNewPlaceDraft.test.tsx, test N1–N6 (P7–P10, mục 2.3, 3).
6. places/usePlaceFormPhotos.ts: thêm clearPhotos.
7. places/PlaceFormPage.tsx: dùng useNewPlaceDraft, hàm handleSave, chặn kết quả về muộn, key cho IonContent, docstring (mục 2.3).

CHUNG
8. Phiên bản 0.17.2 trong web/package.json và web/package-lock.json.
9. docs/PLAN-Y7.md: ghi kết quả REVIEW (mục 2.2); docs/PLAN-Y8.md: ghi lỗi thêm trùng đã sửa.
10. Chạy song song lint, typecheck (npx tsc --noEmit), test (chia hai phần), prettier --check trên file đã đổi; rồi build và check:size; kiểm file mới dùng LF. Sửa tới khi đạt.

TRIỂN KHAI
11. Kiểm trong trình duyệt K1–K20 (mục 4). Sai so với kế hoạch thì sửa code; cần đổi kế hoạch thì quay về PLAN.
12. Claude git add các file của đợt này và docs/PLAN-VUOT-VE.md (không add docs/DESIGN-IDEAS-2026-12.md); [USER] commit và push.
13. Claude kiểm ci, deploy-web, Pages 0.17.2; đỏ thì dừng.
14. [GATE] [USER] Thử trên iPhone theo mục 4. Sai thì quay về PLAN.
15. Claude ghi mục Kết quả, git add docs/PLAN-VUOT-VE.md; [USER] commit và push.
```

---

## Kết quả

Chưa thực hiện.
