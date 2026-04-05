# Dashboard Quản Lý Trọ (Nexus Redesign)

Dự án đã được tái cấu trúc thành hai phần riêng biệt để dễ dàng quản lý:

---

## 📁 Cấu trúc dự án

- **`front-end/`**: Chứa toàn bộ ứng dụng Next.js (Dashboard), UI components, và logic phía khách hàng.
- **`back-end/`**: Chứa các tài nguyên liên quan đến cơ sở dữ liệu Supabase, SQL scripts, và dữ liệu mẫu (seeds).

---

## 🚀 Cách chạy dự án

### 1. Front-end (Next.js)
Để khởi chạy giao diện người dùng:
```bash
cd front-end
npm install # Nếu chưa cài đặt
npm run dev
```
Ứng dụng sẽ chạy tại: [http://localhost:3000](http://localhost:3000)

### 2. Back-end (Supabase)
Hiện tại dự án đang sử dụng **Supabase Cloud**. Các cấu hình nằm trong thư mục `back-end`:
- **`back-end/seeds/`**: Chứa các file Excel/CSV mẫu để nhập dữ liệu vào database.
- **`back-end/database/schema.sql`**: (Tùy chọn) Nơi lưu trữ cấu trúc bảng để backup hoặc chia sẻ.

---

## 🛠️ Quy trình làm việc (Workflow)
1. **Lập giao diện**: Thực hiện trong `front-end/src`. 
2. **Quản lý dữ liệu**: Mơi dashboard của Supabase thông qua URL trong file `.env.local` ở `front-end`. 
3. **Phát triển Database**: Các thay đổi về bảng hoặc SQL scripts nên được lưu vào `back-end/database` để theo dõi. 

---
Chúc bạn phát triển dự án thành công!
