# Nhật ký thay đổi

Quy tắc đánh số: MAJOR.MINOR.PATCH, đang ở 0.x. `feat` tăng MINOR; `fix`, `hotfix`, `perf` và thay đổi giao diện tăng PATCH; mỗi pull request tương ứng một phiên bản.

## [0.7.2] - 2026-12-31

### Sửa
- Biểu tượng bánh răng của nút Cài đặt bị lệch tâm.

## [0.7.1] - 2026-12-31

### Đổi
- Bỏ ô Giờ khi ghi khoản chi; Lịch sử và Thống kê chỉ hiển thị ngày.

## [0.7.0] - 2026-12-31

### Thêm
- Khi ghi khoản thu có thể chọn cộng vào Tiền đang có (tài khoản) hoặc Tiền mặt; khoản thu tiền mặt được gắn nhãn trong Lịch sử.
- Các khoản thu đã ghi trước đây vẫn tính vào tài khoản.

## [0.6.3] - 2026-12-31

### Đổi
- Biểu tượng ứng dụng mới (ví tiền, đồng xu ₫ và biểu đồ) cho màn hình chính, PWA và tab trình duyệt.

## [0.6.2] - 2026-12-31

### Sửa
- Chế độ tối: chữ không còn trùng màu với nền thẻ, thanh bên, ô nhập và nút.
- Checkbox trở về kích thước 20px, nằm cạnh nhãn.
- Các nút có khoảng cách, cùng một kiểu; nút xóa dùng màu đỏ.
- Tăng cỡ chữ, nhỏ nhất 12px.
- Menu mobile còn 5 mục cân đối, nút Thêm ở giữa; Cài đặt chuyển lên góc phải phía trên.
- Hiển thị lại thanh tiến độ trả nợ và khung tổng ở màn hình Vay nợ.

## [0.6.1] - 2026-12-30

### Đổi
- Thiết kế lại bố cục ứng dụng theo hướng fintech tối giản, hỗ trợ desktop và mobile.
- Bổ sung điều hướng Lịch sử thành màn hình độc lập.
- Làm mới Dashboard với số dư, thu chi, khoản chi chưa chốt và thông tin vay nợ.
- Chuẩn hóa hệ thống màu sắc, thẻ thông tin, điều khiển, khoảng cách và trạng thái tương tác.

## [0.6.0] - 2026-12-29

### Thêm
- Lọc riêng các khoản chi chưa chốt trong Lịch sử thu chi.
- Hiển thị tổng tiền và số lượng khoản chi chưa chốt, không phụ thuộc bộ lọc đang chọn.

## [0.5.1] - 2026-12-24

### Đổi
- Các ô nhập tiền hiển thị dấu phẩy ngăn cách hàng nghìn khi gõ; giá trị lưu và gửi đi vẫn là số thuần.
- Hỗ trợ dán số có dấu chấm hoặc dấu phẩy, giữ vị trí con trỏ khi sửa giữa số và xử lý Backspace/Delete cạnh dấu phân cách.
- Tăng version ứng dụng lên 0.5.1.

## [0.5.0] - 2026-12-24

### Thêm
- Theo dõi riêng Tiền đang có trong tài khoản và Tiền mặt; Tổng cộng là tổng của hai số dư.
- Thiết lập Tiền mặt ban đầu trong Cài đặt; khi ghi khoản chi có thể chọn trừ từ tài khoản hoặc tiền mặt.
- Ghi nhận chuyển tiền hai chiều Rút/Gửi, gồm ngày, số tiền, ghi chú, phí rút và tùy chọn chốt ngay.
- Lọc lịch sử theo Rút/Gửi; khoản chi từ tiền mặt có nhãn riêng. Thống kê phí rút tiền riêng, không cộng vào chi theo mục đích.
- Kiểm tra số dư khi lưu khoản chi tiền mặt và lần chuyển; chặn sửa hoặc xóa nếu làm số dư tài khoản hay tiền mặt âm.

### Đổi
- Tổng quan hiển thị Tiền mặt, Tổng cộng, Tổng thu và Tổng chi trong các ô cân đối.
- Tăng version ứng dụng lên 0.5.0.
- Sao lưu bao gồm số dư tiền mặt ban đầu và lịch sử chuyển; vẫn hỗ trợ nhập sao lưu cũ, xem các khoản chi cũ là chi từ tài khoản.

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
