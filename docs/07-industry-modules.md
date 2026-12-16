# Module theo ngành

Lõi dùng chung, khác biệt ngành nằm ở **cấu hình** và **module bật tắt**. Một tổ chức chọn "ngành mẫu" (preset) lúc khởi tạo, sau đó tùy chỉnh.

## 1. Cách hoạt động

- `product_types.behaviors` khai báo hành vi của loại mặt hàng: `has_recipe`, `track_lot`, `track_serial`, `has_options`, `is_service`, `needs_kitchen`.
- Module (bàn, KDS, mã vạch...) bật tắt bằng feature flag cấp tổ chức/chi nhánh ([06-config-theme.md](06-config-theme.md)).
- UI chỉ hiện chức năng của module đang bật, API trả 404/403 cho module tắt.
- Preset là bản sao cấu hình sẵn (loại mặt hàng, thuộc tính, cấu hình, role mặc định), tạo bằng seed, người dùng sửa được.

## 2. Preset gợi ý

| Preset                                    | Module bật                                    | Loại mặt hàng và thuộc tính điển hình                          |
| ----------------------------------------- | --------------------------------------------- | -------------------------------------------------------------- |
| **F&B (quán cà phê, trà sữa, quán ăn)**   | Bàn, QR, KDS, định mức, topping, ca           | Đồ uống: size, đường, đá, topping. Đồ ăn: cay, ghi chú dị ứng  |
| **Bán lẻ (tạp hóa, mỹ phẩm, thời trang)** | Mã vạch, đổi trả, kiểm kê, lô/hạn dùng        | Thời trang: size, màu, chất liệu. Mỹ phẩm: hạn dùng, dung tích |
| **Dược/thực phẩm chức năng**              | Lô, hạn dùng, cảnh báo cận date, bán theo đơn | Hoạt chất, hạn dùng, điều kiện bảo quản                        |
| **Điện tử, điện máy**                     | Serial, bảo hành, đổi trả                     | Serial, thời hạn bảo hành, cấu hình                            |
| **Dịch vụ (salon, spa)**                  | Lịch hẹn, nhân viên thực hiện, gói dịch vụ    | Dịch vụ: thời lượng, nhân viên, vật tư tiêu hao                |
| **Tùy chỉnh**                             | Chọn từng module                              | Tự định nghĩa                                                  |

## 3. Khác biệt theo module

| Module           | Mô tả                                            | Phụ thuộc             |
| ---------------- | ------------------------------------------------ | --------------------- |
| Bàn và sơ đồ     | Floor plan, trạng thái bàn, chuyển/gộp bàn       | `tables`              |
| Gọi món QR       | Khách tự gọi theo bàn                            | Bàn, token phiên      |
| KDS              | Màn hình chế biến, định tuyến theo trạm/danh mục | Bàn hoặc đơn mang về  |
| Định mức         | Công thức nguyên liệu, trừ kho tự động, giá vốn  | Kho                   |
| Mã vạch          | Quét, in tem, mã vạch động (giá/cân nặng)        | Variants có `barcode` |
| Lô, hạn dùng     | Nhập theo lô, FEFO, cảnh báo cận date            | Kho                   |
| Serial, bảo hành | Theo dõi từng cái, tra bảo hành                  | Kho                   |
| Đổi trả          | Đổi/trả hàng, hoàn kho, hoàn tiền                | Thanh toán            |
| Lịch hẹn         | Đặt lịch theo nhân viên, khung giờ               | Nhân sự               |

## 4. Nguyên tắc để lõi không bị "ô nhiễm"

- Code lõi không chứa `if (industry === 'fnb')`. Hành vi lấy từ `behaviors` và flag.
- Logic riêng của ngành nằm trong module của nó, giao tiếp với lõi qua domain event và điểm mở rộng (hook, strategy).
- Thêm ngành mới chủ yếu là thêm preset và, nếu cần, một module mới. Lõi không sửa.
- Bài test: tạo preset "bán lẻ" mà không sửa module `ordering`, `payment`, `promotion`.
