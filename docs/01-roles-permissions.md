# Role, quyền và use case

## 1. Các role

| Role                                  | Phạm vi                 | Mô tả                                                                                                         |
| ------------------------------------- | ----------------------- | ------------------------------------------------------------------------------------------------------------- |
| **Khách** (khách vãng lai)            | Một bàn/phiên           | Không đăng nhập. Định danh bằng QR bàn hoặc link, token ngắn hạn                                              |
| **Thành viên**                        | Toàn chuỗi              | Khách có tài khoản/số điện thoại, có hạng, điểm, ví                                                           |
| **Thu ngân / bán hàng**               | Chi nhánh được gán      | Mở bàn, tạo đơn, thanh toán, đóng ca                                                                          |
| **Phục vụ**                           | Chi nhánh được gán      | Gọi món tại bàn, gửi bếp, bưng món. Không thu tiền                                                            |
| **Chế biến** (bếp, pha chế, đóng gói) | Chi nhánh/trạm được gán | Xem và xử lý đơn cần chế biến. Chỉ ngành có bật module này                                                    |
| **Thủ kho**                           | Chi nhánh               | Nhập, xuất, kiểm kê, chuyển kho                                                                               |
| **Quản lý chi nhánh**                 | Một hoặc vài chi nhánh  | Kế thừa Thu ngân và Thủ kho, duyệt hoàn tiền/hủy, báo cáo ca, xếp ca                                          |
| **Chủ / Admin**                       | Toàn chuỗi              | Kế thừa Quản lý. Catalog, công thức, khuyến mãi, loyalty, nhân viên, phân quyền, cấu hình, báo cáo toàn chuỗi |
| **Hệ thống ngoài**                    |                         | Ngân hàng/VietQR (webhook), app giao hàng, hệ thống hóa đơn điện tử                                           |

Kế thừa: `Chủ ⊃ Quản lý ⊃ Thu ngân ⊃ Phục vụ`, `Quản lý ⊃ Thủ kho`. Một người có thể giữ nhiều role cùng lúc, quyền là hợp của các role.

> Role chỉ là **tập permission được đặt tên**. Hệ thống kiểm tra permission, không kiểm tra tên role (xem mục 4).

## 2. Chức năng theo role

Bản tóm tắt. Bản chi tiết từng thao tác, quy tắc và màn hình: [11-role-features-detail.md](11-role-features-detail.md).

### Khách

- Quét QR, xem menu (ảnh, giá, biến thể, tùy chọn).
- Gọi món, thêm món, ghi chú (ít đá, dị ứng...).
- Xem trạng thái món/đơn.
- Gọi nhân viên, yêu cầu thanh toán.
- Giới hạn: chỉ thao tác trên đơn của phiên mình, không sửa món đã gửi chế biến.

### Thành viên (khách đã đăng ký)

- Mọi quyền của Khách.
- Xem hạng, điểm, ví, lịch sử đơn, voucher.
- Dùng điểm/ví/voucher khi thanh toán.
- Nhập mã giới thiệu, quản lý dữ liệu cá nhân (xem, sửa, xóa).

### Thu ngân / bán hàng

- Mở bàn, tạo đơn, gọi món hộ khách, đơn mang về, đơn giao.
- Xác nhận đơn khách tự gọi.
- Gộp, tách bill, chuyển bàn, áp voucher, nhập khách thành viên.
- Thanh toán tiền mặt, chuyển khoản/VietQR, nhiều phương thức trên một đơn, in hóa đơn.
- Mở/chốt ca, đếm tiền đầu ca và cuối ca.
- Giới hạn: không xóa món đã gửi chế biến, không giảm giá vượt mức, không xem lãi.

### Chế biến

- Xem đơn mới realtime (có âm báo), lọc theo trạm (bếp/bar/đóng gói).
- Đổi trạng thái: đang làm, xong.
- Báo hết nguyên liệu, tạm ẩn món.
- Giới hạn: không thấy giá hay doanh thu.

### Thủ kho

- Nhập kho (phiếu nhập, nhà cung cấp), xuất kho, kiểm kê, ghi hao hụt.
- Chuyển kho giữa chi nhánh.
- Xem tồn, cảnh báo sắp hết, lô và hạn dùng.
- Giới hạn: không sửa công thức/giá vốn.

### Quản lý chi nhánh

- Mọi quyền của Thu ngân và Thủ kho.
- Duyệt hủy món, hoàn tiền, giảm giá vượt mức.
- Báo cáo ca và chi nhánh, chấm công, xếp ca.
- Bật/tắt món và giá riêng theo chi nhánh (trong giới hạn Admin cho phép).
- Giới hạn: không sửa công thức giá vốn, không phân quyền.

### Chủ / Admin

- Mọi quyền của Quản lý, trên toàn chuỗi.
- Quản lý catalog: loại mặt hàng, thuộc tính, danh mục, sản phẩm, biến thể, tùy chọn, nguyên liệu, định mức.
- Quản lý khuyến mãi, đợt, voucher, loyalty (hạng, tích điểm, quà).
- Tạo nhân viên, gán role và phạm vi, khóa tài khoản.
- Cấu hình hệ thống, theme, feature flag, bàn, trạm in, tài khoản ngân hàng.
- Báo cáo doanh thu, lãi gộp, hao hụt, so sánh chi nhánh, audit log.
- Trên **app mobile** (làm sau cùng, giai đoạn V4): xem dashboard, duyệt yêu cầu, nhận cảnh báo ([10-owner-app.md](10-owner-app.md)).

## 3. Sơ đồ use case

```mermaid
flowchart LR
    subgraph Actors
        K([Khách])
        TV([Thành viên])
        TN([Thu ngân])
        CB([Chế biến])
        TK([Thủ kho])
        QL([Quản lý])
        AD([Chủ / Admin])
        NH([Ngân hàng / VietQR])
    end

    subgraph ShopFlow
        direction TB
        subgraph Order[Gọi món và bán hàng]
            U1[Quét QR, xem menu]
            U2[Gọi món, thêm món]
            U3[Theo dõi trạng thái]
            U4[Mở bàn, gọi món hộ]
            U5[Gộp, tách bill, áp voucher]
            U6[Thanh toán, in hóa đơn]
            U7[Mở, chốt ca]
        end
        subgraph Kitchen[Chế biến]
            U8[Xem đơn realtime]
            U9[Cập nhật trạng thái]
            U10[Báo hết nguyên liệu]
        end
        subgraph Stock[Kho]
            U11[Nhập, xuất, kiểm kê]
            U12[Chuyển kho chi nhánh]
        end
        subgraph Manage[Quản lý]
            U13[Duyệt hoàn tiền, hủy món]
            U14[Báo cáo ca, chi nhánh]
            U15[Chấm công, xếp ca]
        end
        subgraph Admin[Quản trị]
            U16[Catalog, định mức]
            U17[Khuyến mãi, loyalty]
            U18[Nhân viên, phân quyền]
            U19[Cấu hình, theme]
            U20[Báo cáo toàn chuỗi]
            U23[App mobile: dashboard]
            U24[App mobile: duyệt yêu cầu]
            U25[App mobile: nhận cảnh báo]
        end
        subgraph Member[Thành viên]
            U21[Xem hạng, điểm, ví]
            U22[Dùng điểm, ví, voucher]
        end
    end

    K --> U1 & U2 & U3
    TV --> U21 & U22
    TN --> U4 & U5 & U6 & U7
    CB --> U8 & U9 & U10
    TK --> U11 & U12
    QL --> U13 & U14 & U15 & U23 & U24 & U25
    AD --> U16 & U17 & U18 & U19 & U20 & U23 & U24 & U25
    U6 -.-> NH
    TV -. kế thừa .-> K
    QL -. kế thừa .-> TN
    QL -. kế thừa .-> TK
    AD -. kế thừa .-> QL
```

## 4. Phân quyền theo permission

Quyết định: dùng **RBAC theo permission có phạm vi**, không kiểm tra cứng tên role (xem [ADR-0006](adr/0006-multi-branch-scoping.md)).

- Permission đặt tên `<resource>.<action>`: `order.create`, `order.void`, `payment.refund`, `inventory.adjust`, `catalog.manage`, `promotion.manage`, `config.manage`, `report.profit.view`.
- Role là tập permission, Admin tạo role mới mà không cần sửa code (ví dụ "Phụ bếp", "Kế toán", "Quản lý vùng").
- Gán role cho người dùng theo phạm vi: `user_roles(user_id, role_id, branch_id nullable)`. `branch_id` rỗng nghĩa là toàn chuỗi.
- Người dùng có thể có nhiều role ở các chi nhánh khác nhau.
- Mọi thao tác nhạy cảm ghi `audit_logs` kèm người thực hiện và người duyệt.
- Khách QR dùng token ngắn hạn gắn phiên bàn, không dùng tài khoản.

### Ma trận quyền mặc định

Ký hiệu: ✅ có, 🔒 có điều kiện/giới hạn, ❌ không.

| Permission                                        | Khách         | Thu ngân       | Chế biến            | Thủ kho | Quản lý                | Admin                         |
| ------------------------------------------------- | ------------- | -------------- | ------------------- | ------- | ---------------------- | ----------------------------- |
| `menu.view`                                       | ✅            | ✅             | ✅                  | ✅      | ✅                     | ✅                            |
| `order.create`                                    | 🔒 phiên mình | ✅             | ❌                  | ❌      | ✅                     | ✅                            |
| `table.view`                                      | ❌            | ✅             | ❌                  | ❌      | ✅                     | ✅                            |
| `order.edit` (món chưa gửi, số khách, ghi chú)    | ❌            | ✅             | ❌                  | ❌      | ✅                     | ✅                            |
| `order.send` (gửi bếp, đánh dấu đã phục vụ)       | ❌            | ✅             | ❌                  | ❌      | ✅                     | ✅                            |
| `order.void` (món đã gửi)                         | ❌            | ❌             | ❌                  | ❌      | ✅                     | ✅                            |
| `order.discount`                                  | ❌            | 🔒 trong mức   | ❌                  | ❌      | ✅                     | ✅                            |
| `payment.take`                                    | ❌            | ✅             | ❌                  | ❌      | ✅                     | ✅                            |
| `payment.refund`                                  | ❌            | ❌             | ❌                  | ❌      | ✅                     | ✅                            |
| `shift.open_close`                                | ❌            | ✅             | ❌                  | ❌      | ✅                     | ✅                            |
| `kitchen.view` / `kitchen.update`                 | ❌            | ❌             | ✅                  | ❌      | ✅                     | ✅                            |
| `inventory.view`                                  | ❌            | ❌             | 🔒 nguyên liệu trạm | ✅      | ✅                     | ✅                            |
| `inventory.adjust`                                | ❌            | ❌             | ❌                  | ✅      | ✅                     | ✅                            |
| `inventory.transfer`                              | ❌            | ❌             | ❌                  | ✅      | ✅                     | ✅                            |
| `catalog.manage`                                  | ❌            | ❌             | ❌                  | ❌      | 🔒 ẩn/giá chi nhánh    | ✅                            |
| `catalog.branch_create` (món riêng chi nhánh, V2) | ❌            | ❌             | ❌                  | ❌      | 🔒 tạo nháp, chờ duyệt | ✅ duyệt, nâng lên toàn chuỗi |
| `recipe.manage`                                   | ❌            | ❌             | ❌                  | ❌      | ❌                     | ✅                            |
| `promotion.manage`                                | ❌            | ❌             | ❌                  | ❌      | 🔒 trong chi nhánh     | ✅                            |
| `loyalty.manage`                                  | ❌            | ❌             | ❌                  | ❌      | ❌                     | ✅                            |
| `customer.view`                                   | ❌            | 🔒 tra cứu     | ❌                  | ❌      | ✅                     | ✅                            |
| `branch.manage` (bàn, cấu hình VAT chi nhánh)     | ❌            | ❌             | ❌                  | ❌      | 🔒 chi nhánh mình      | ✅                            |
| `user.manage` / `role.manage`                     | ❌            | ❌             | ❌                  | ❌      | ❌                     | ✅                            |
| `config.manage`                                   | ❌            | ❌             | ❌                  | ❌      | 🔒 cấu hình chi nhánh  | ✅                            |
| `report.branch.view`                              | ❌            | 🔒 ca của mình | ❌                  | 🔒 kho  | ✅                     | ✅                            |
| `report.profit.view`                              | ❌            | ❌             | ❌                  | ❌      | 🔒                     | ✅                            |
| `report.org.view`                                 | ❌            | ❌             | ❌                  | ❌      | ❌                     | ✅                            |
| `audit.view`                                      | ❌            | ❌             | ❌                  | ❌      | 🔒 chi nhánh           | ✅                            |

## 5. Nguyên tắc triển khai

- Kiểm tra **authentication + authorization + quyền sở hữu tài nguyên** ở mọi endpoint (chống IDOR), theo [core/security.md](https://github.com/HoaiNam071001/engineering-standards/blob/main/core/security.md).
- Phạm vi chi nhánh được áp dụng ở tầng service (và Row Level Security ở V2), không dựa vào FE ẩn nút.
- Permission được nạp vào token (rút gọn) hoặc cache Redis, hủy hiệu lực khi đổi role.
- Test bắt buộc cho: truy cập chéo chi nhánh bị chặn, role thấp không gọi được API role cao, khách QR không đọc được đơn bàn khác.
