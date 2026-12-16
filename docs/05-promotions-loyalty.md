# Khuyến mãi và khách hàng thân thiết

## 1. Khuyến mãi (rule engine)

Engine nằm trong `packages/promotion-engine`: **hàm thuần**, nhận giỏ hàng + ngữ cảnh, trả về kết quả giảm giá. Không truy cập DB, dễ test.

### 1.1 Mô hình dữ liệu

| Bảng                    | Cột chính                                                                                                                                               | Ghi chú                                   |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| `campaigns`             | name, valid_from, valid_to, budget, status                                                                                                              | "Đợt" gom nhiều khuyến mãi, có ngân sách  |
| `promotions`            | campaign_id nullable, name, type, priority, stackable, exclusive_group, status, schedule jsonb, branch_scope, channels, conditions jsonb, actions jsonb | Luật khuyến mãi                           |
| `promotion_targets`     | promotion_id, target_type (`product`, `variant`, `category`, `tag`, `order`), target_id                                                                 | Áp lên cái gì                             |
| `coupons`               | promotion_id, code, usage_limit, per_customer_limit, valid_to                                                                                           | Mã voucher                                |
| `promotion_redemptions` | promotion_id, order_id, customer_id, amount, branch_id                                                                                                  | Nhật ký lượt dùng, đảo ngược khi hoàn đơn |
| `order_discounts`       | order_id, order_item_id, promotion_id, amount, detail jsonb                                                                                             | Kết quả đã chụp lại vào đơn               |

### 1.2 Điều kiện và hành động (JSONB, có JSON Schema)

```json
{
  "schedule": { "days": [1, 2, 3, 4, 5], "from": "14:00", "to": "17:00", "timezone": "branch" },
  "conditions": [
    { "type": "min_subtotal", "value": 100000 },
    { "type": "customer_tier", "in": ["gold", "diamond"] },
    { "type": "first_order" }
  ],
  "actions": [
    { "type": "percent_off", "value": 20, "target": "category:do-uong", "max_discount": 30000 }
  ]
}
```

**Loại điều kiện:** khung giờ/thứ/ngày, tổng tiền tối thiểu, số lượng tối thiểu, hạng thành viên, sinh nhật, đơn đầu tiên, chi nhánh, kênh (POS/QR/giao hàng), có mã voucher.

**Loại hành động:** giảm %, giảm tiền cố định, đồng giá, mua X tặng Y, combo giá cố định, tặng món, miễn phí vận chuyển, nhân điểm thưởng.

### 1.3 Quy tắc áp dụng

1. Lọc khuyến mãi hợp lệ (thời gian, chi nhánh, kênh, ngân sách, giới hạn lượt dùng).
2. Sắp xếp theo `priority`.
3. Áp lần lượt; `exclusive_group` chỉ cho phép một khuyến mãi trong nhóm; `stackable=false` loại trừ khuyến mãi khác trên cùng dòng.
4. Đặt trần giảm giá (không giảm quá giá trị dòng, không âm).
5. Làm tròn theo quy tắc cấu hình, kết quả luôn là số nguyên.
6. Kết quả được **chụp lại** vào `order_discounts`, không tính lại khi xem hóa đơn cũ.

### 1.4 Kiểm thử bắt buộc

- Từng loại điều kiện và hành động.
- Cộng dồn, loại trừ, thứ tự ưu tiên.
- Biên: khung giờ qua nửa đêm, làm tròn, đơn rỗng, voucher hết lượt, hoàn đơn đảo ngược.
- Property-based test: giảm giá không bao giờ vượt tổng, tổng không âm.

## 2. Khách hàng thân thiết (loyalty)

Dùng chung toàn chuỗi, chi nhánh chỉ là nơi phát sinh giao dịch.

### 2.1 Thành phần

| Thành phần  | Mô tả                                                                                       |
| ----------- | ------------------------------------------------------------------------------------------- |
| Định danh   | Số điện thoại, QR thành viên, tài khoản                                                     |
| Hạng (tier) | Lên hạng theo chi tiêu/số đơn trong kỳ (cuốn chiếu 12 tháng), có luật giữ/hạ hạng và ân hạn |
| Điểm        | Tích theo giá trị đơn, nhân hệ số theo hạng/ngày/nhóm món, có hạn dùng, đổi quà             |
| Ví          | Nạp tiền, ưu đãi nạp, thẻ quà tặng, trả bằng ví                                             |
| Quyền lợi   | Là **điều kiện/hành động** trong engine khuyến mãi (`customer_tier`, `birthday_month`)      |
| Giới thiệu  | Mã giới thiệu, thưởng hai bên khi người mới có đơn đầu                                      |

### 2.2 Bảng

| Bảng                             | Cột chính                                                   | Ghi chú                                                      |
| -------------------------------- | ----------------------------------------------------------- | ------------------------------------------------------------ |
| `customers`                      | phone, name, birthday, consent, attributes jsonb            | Dữ liệu cá nhân, có đồng ý                                   |
| `loyalty_programs`               | name, status                                                |                                                              |
| `loyalty_tiers`                  | program_id, name, min_spend, period, benefits jsonb         |                                                              |
| `customer_memberships`           | customer_id, tier_id, since, expires_at                     |                                                              |
| `earning_rules`                  | program_id, rule jsonb                                      | `{ "per": 10000, "points": 1, "multiplier_by_tier": {...} }` |
| `points_ledger`                  | customer_id, delta, reason, order_id, branch_id, expires_at | **Sổ cái bất biến**                                          |
| `rewards`                        | name, cost_points, action jsonb                             | Quà đổi                                                      |
| `wallets`, `wallet_transactions` | customer_id, delta, type, order_id                          | **Sổ cái**, tiền của khách                                   |
| `referrals`                      | referrer_id, referee_id, status                             |                                                              |

### 2.3 Quy tắc

- Điểm và ví chỉ thay đổi qua sổ cái, có lý do và đơn đi kèm.
- Hủy/hoàn đơn thu hồi điểm đã cộng, hoàn điểm/tiền ví đã dùng.
- Chống lạm dụng: giới hạn đổi theo ngày, phát hiện nhiều tài khoản cùng thiết bị, OTP khi dùng ví số dư lớn, voucher dùng một lần.
- Theo dõi tổng điểm chưa dùng như nghĩa vụ tiềm tàng, ngân sách theo đợt.
- Báo cáo chi phí chương trình theo chi nhánh (chi nhánh phát điểm, chi nhánh đổi quà).
- Dữ liệu cá nhân: thu thập có đồng ý, tối thiểu hóa, quyền xem/sửa/xóa/ẩn danh (Nghị định 13/2023). Ví và quà tặng có thể phát sinh nghĩa vụ thuế và hóa đơn, cần hỏi kế toán trước khi vận hành thật.

### 2.4 Lộ trình

1. **MVP:** hồ sơ khách theo số điện thoại.
2. **V2:** tích điểm, nhiều hạng, đổi quà, voucher sinh nhật, lên/hạ hạng tự động.
3. **V3:** ví nạp tiền, giới thiệu bạn bè, chiến dịch Zalo/SMS, phân khúc RFM.
