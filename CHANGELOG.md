# Nhật ký thay đổi

Quy tắc đánh số: MAJOR.MINOR.PATCH, đang ở 0.x. `feat` tăng MINOR; `fix`, `hotfix`, `perf` tăng PATCH; mỗi pull request tương ứng một phiên bản.

## [0.4.1] - 2026-12-15

### Đổi
- Icon app mới: cái ví kính mờ có tờ tiền ló ra, nền chuyển sắc pastel xanh, tím, hồng. Icon màn hình chính iPhone có file riêng 180px.
- Favicon thẻ trình duyệt dùng cùng hình cái ví, thay cho logo mẫu.

## [0.4.0] - 2026-12-13

### Thêm
- Màn Tổng quan có thẻ Vay nợ ngay dưới số dư: số đang cho vay và số đang nợ; bấm vào để mở tab Vay nợ.
- Thanh menu dưới dạng viên kính nổi, chỉ có icon trong các nút tròn.

### Đổi
- Giao diện kính mờ pastel, tự đổi giữa bản sáng và bản tối theo iPhone; thanh trạng thái đổi màu theo.
- Chuyển động: các khối trồi lên từ dưới lên khi mở app và đổi tab (tối đa 8 khối đầu); bảng nhập trượt lên; tắt khi iPhone bật Giảm chuyển động.
- Số tiền dùng chữ số rộng đều; số dư lớn tự thu nhỏ khi quá dài.

## [0.3.0] - 2026-12-12

### Thêm
- Màn "Lịch sử thu chi" (mở từ Tổng quan): xem chung khoản thu và khoản chi, lọc Tất cả, Thu, Chi, sửa và xóa từng khoản.
- Khóa dữ liệu cho từng khoản thu và chi: mặc định mở (sửa, xóa được); đã chốt thì không sửa hay xóa được và không mở lại được. Có ô "Chốt ngay" khi tạo.
- Số phiên bản hiện trong Cài đặt.

### Đổi
- File sao lưu có thêm trường khóa (tùy chọn); file sao lưu cũ vẫn nhập được.

## [0.2.0] - 2026-12-12

### Thêm
- Thống kê: bấm vào một mục đích để xem lịch sử chi của mục đích đó (số tiền, ngày giờ, ghi chú), theo kỳ đang chọn.
- Thống kê theo kỳ Ngày (ngoài Tuần, Tháng, Quý, Năm).
- Khoản chi có thêm ô "Giờ" (mặc định giờ hiện tại); khoản cũ chỉ hiện ngày.

### Đổi
- Thống kê: bỏ thanh tiến độ ở từng mục đích, chỉ hiện tên và tổng tiền.

## [0.1.0] - 2026-12-11

### Thêm
- Nhập khoản thu và khoản chi; khoản chi chia được theo nhiều mục đích.
- Số tiền đang có tính từ số dư ban đầu, thu, chi, vay và cho vay.
- Sổ vay và cho vay có số tiền vay, số tiền phải trả, lần trả và lịch sử.
- Tổng quan, Thống kê theo tuần, tháng, quý, năm (kèm "Chi phí vay").
- Quản lý mục đích và nguồn thu; xuất và nhập sao lưu.
- Chạy được khi không có mạng (PWA); triển khai lên GitHub Pages.
