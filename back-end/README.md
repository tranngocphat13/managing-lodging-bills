# 🗄️ BACK-END - Quản Lý Database & Logic

Thư mục này dùng để quản lý toàn bộ cấu trúc dữ liệu cho hệ thống Quản lý nhà trọ.

---

## 📁 Hướng dẫn thiết lập cho người mới

Nếu bạn lấy code này về, hãy làm theo các bước sau để thiết lập Backend:

### 1. Tạo project trên Supabase
1. Đăng nhập vào [Supabase](https://supabase.com/).
2. Tạo một Project mới.
3. Lấy **Project URL** và **Anon Key** để dán vào file `.env.local` trong thư mục `front-end`.

### 2. Thiết lập bảng dữ liệu (Schema)
1. Mở file `database/schema.sql` trong thư mục này.
2. Copy toàn bộ nội dung SQL.
3. Vào dự án Supabase của bạn -> Chọn **SQL Editor** -> Tạo **New Query**.
4. Dán nội dung vào và nhấn **Run**.
5. Các bảng `rooms`, `tenants`, `invoices`... sẽ tự động được tạo ra với đúng cấu trúc.

### 3. Nhập dữ liệu mẫu (Optional)
1. Vào mục **Table Editor** trên Supabase.
2. Chọn bảng `rooms`.
3. Nhấn **Import Data** và chọn file `back-end/seeds/danh_sach_phong_mau.csv` để có danh sách phòng ngay lập tức.

---
Việc lưu trữ các file này giúp dự án của bạn có thể tái sử dụng (re-usable) và chuyên nghiệp hơn!
