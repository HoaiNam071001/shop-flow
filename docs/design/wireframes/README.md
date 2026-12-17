# Phác thảo ShopFlow trên máy tính bảng ngang

**Các ảnh do AI tạo chỉ dùng để thảo luận bố cục, không phải đặc tả.**
Nhãn, số liệu và nội dung trong ảnh chỉ mang tính minh họa. Khi triển khai, hãy đối chiếu chức năng với [danh sách màn hình](../../12-screens.md) và giao diện với [design tokens gốc](../../../packages/ui/src/tokens/tokens.json).

| Mã  | Tệp                                          | Điểm cần xem xét                                                                                                                                               |
| --- | -------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| P02 | [p02-table-map.png](p02-table-map.png)       | Khi đổi khu, có dễ phân biệt bốn trạng thái bàn và đọc thời gian ngồi mà không cần dựa vào màu không?                                                          |
| P03 | [p03-sales.png](p03-sales.png)               | Khi chọn món, có nhìn rõ số lượng, ghi chú và tổng tiền ở giỏ bên phải không? Hai nút gửi bếp và thanh toán có dễ bấm nhầm không?                              |
| P08 | [p08-payment.png](p08-payment.png)           | Có dễ chọn phương thức, nhập nhanh tiền khách đưa và đối chiếu tiền thối với tổng đơn không?                                                                   |
| K02 | [k02-kds-queue.png](k02-kds-queue.png)       | Có dễ nhận ra đơn chờ lâu ở cả ba cột không? Ảnh minh họa cảnh báo dị ứng ở cột Xong. Khi đơn còn ở cột Mới, cảnh báo cần đặt ở đâu để bếp thấy trước khi làm? |
| C07 | [c07-approval-pin.png](c07-approval-pin.png) | Quản lý có thấy rõ món cần hủy trước khi nhập PIN và phân biệt được nút Hủy với Duyệt không?                                                                   |

## P02 · Sơ đồ bàn

![Khu vực, trạng thái và thời gian ngồi của từng bàn](p02-table-map.png)

## P03 · Bán hàng

![Lưới món bên trái và giỏ hàng bên phải](p03-sales.png)

## P08 · Thanh toán

![Tổng đơn, phương thức thanh toán, bàn phím và tiền thối](p08-payment.png)

## K02 · Hàng đợi chế biến

![Thẻ đơn theo ba cột Mới, Đang làm và Xong](k02-kds-queue.png)

## C07 · Duyệt tại chỗ

![Hộp nhập PIN quản lý để duyệt hủy món trên màn hình bán hàng](c07-approval-pin.png)
