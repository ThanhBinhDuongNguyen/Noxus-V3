# OMS: dữ liệu test local

Tại thư mục repo, chạy:

```cmd
START-LOCAL.cmd
```

Lệnh mở hai cửa sổ FE/BE. Đợi backend báo Now listening, rồi mở http://localhost:3213.
Nếu đã chạy phiên bản cũ, dừng các terminal cũ bằng Ctrl+C trước khi chạy launcher.
Có thể chạy `start-backend.cmd` và `start-frontend.cmd` ở hai tab CMD riêng.
API: http://localhost:5080. Yêu cầu .NET SDK 10, Node/npm; lần cài dependency đầu cần mạng.

## Tài khoản, scope và dữ liệu

Đăng nhập `admin` / `LocalOms!2026` (`ops`, `ops2`, `checker`, `viewer`, `shopb` dùng cùng mật khẩu; `ops` và `ops2` cùng vai trò nhưng khác ID và nhật ký thao tác).
**Chọn shop UI Demo - TikTok, UI Demo - Shopee hoặc UI Demo - Website.**
Các shop cũ SHOP-DEMO/SHOP-SHOPEE/SHOP-D2C được giữ và có thể vẫn trống.

Có 30 đơn, 45 dòng hàng, 12 SKU, 36 mapping, 11 batch và 9 ngoại lệ.
Ba shop demo chia sẻ kho `WH-UI-DEMO`; không nhân bản tồn theo kênh.
Có Ready, PaymentHold, Cancelled, Reserved, Released, Packed, InTransit, Delivered, Returned và AllocationHold.
Thiếu tồn nằm ở SKU `DEMO-BAG-013`. Batch Unknown tạo ngoại lệ, không âm thầm biến thành đơn hợp lệ.
Dữ liệu được tạo qua Imports.Preview/Commit và Domain.OrderAction; không gán trạng thái giao hàng bằng tay.

Cổng 5080 thuộc OMS; Finance chuyển sang 5082. `npm run dev:local` kiểm tra cổng trước khi build/start và bật demo Development.
Không chạy dev:local đồng thời với start-backend.cmd/dev:api. Chọn một cách chạy.
Snapshot tồn demo là thời điểm nạp lần đầu; sau 24 giờ, thao tác reserve yêu cầu xác minh lại bằng chứng như quy tắc hiện có. Seed không tự làm mới snapshot.
Không import lại bộ public/samples vào các shop UI Demo; dùng các shop cũ nếu muốn thử bộ CSV lịch sử.

## Cách seed hoạt động

- Chỉ bộ demo mới khi Development **và** `DemoData__Enabled=true`. Launcher đã đặt hai giá trị này.
- Marker `ui-demo-v1` ngăn tạo lại dữ liệu sau restart. Không reset DB và không đổi ngày lịch sử mỗi lần chạy.
- `DEMO-*` / `UI-DEMO-*` nhận diện dữ liệu giả lập. Các backend chưa tự đồng bộ liên phân hệ; SKU/mã tham chiếu giúp đối chiếu thủ công, không chứng minh đã có tích hợp live.
- Tắt flag chỉ ngăn nạp vào DB mới, không xóa dữ liệu đã nạp. Muốn test từ đầu, dùng ConnectionStrings/DataPath trỏ DB khác; không xóa DB đang dùng.
- Production không nạp bộ demo mới, kể cả flag bật. Các seed nhỏ có sẵn trước đó vẫn theo hành vi gốc của repo.
- Source và lệnh chạy đều nằm trong repo này; clone repo riêng không cần đường dẫn ngoài repo để seed.
