-- WhereToGo — xoá tài khoản theo yêu cầu, bước 2/2: xoá (docs/SELFHOST.md mục 12.3)
-- KHÔNG HOÀN TÁC ĐƯỢC: dữ liệu chỉ còn trong các bản sao lưu của 14 ngày gần nhất.
-- Chỉ chạy sau khi đã xem kết quả của 1_xem_truoc.sql và người đó đã xác nhận qua email.
--
-- Sửa MỘT chỗ: thay THAY_BANG_ID_DAY_DU (giữ dấu nháy đơn) bằng cột id của bước 1.
--
-- Xoá hẳn: đánh giá, ghi chú, lượt vuốt, lần đi, đề xuất, quán chưa duyệt, email, tên, phiên đăng nhập.
-- Giữ lại, không gắn tên: quán đã duyệt cùng ảnh, và các dòng nhật ký.
--
-- Mong đợi: danh sách file ảnh không còn dùng (có thể trống). Xoá các file đó ở
-- Studio → Storage → place-photos. Lỗi user_not_found: sai id, hoặc đã xoá rồi.
-- Lỗi not_allowed: đó là chủ, quản trị viên hoặc quản lý.
select e.file_path
from public.erase_user_account('THAY_BANG_ID_DAY_DU') as e;
