import {
  Alert,
  Button,
  EmptyState,
  Modal,
  Sheet,
  Skeleton,
  Spinner,
  Table,
  Toast,
  ToastRegion,
} from '@shopflow/ui';
import { type ReactNode, useState } from 'react';

import { Block } from './Block';

const rows = [
  { id: 1, name: 'Cà phê sữa', price: 29000, stock: 120 },
  { id: 2, name: 'Trà đào', price: 35000, stock: 64 },
  { id: 3, name: 'Bạc xỉu', price: 32000, stock: 0 },
];
const columns = [
  { key: 'name', label: 'Tên', sortable: true },
  { key: 'price', label: 'Giá', align: 'right', sortable: true },
  { key: 'stock', label: 'Tồn', align: 'right', sortable: true },
] as const;
const empty = { title: 'Chưa có sản phẩm', description: 'Thêm sản phẩm đầu tiên.' };

function SheetDemo(): ReactNode {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        onClick={() => {
          setOpen(true);
        }}
      >
        Mở Sheet
      </Button>
      <Sheet
        open={open}
        title="Bộ lọc"
        closeLabel="Đóng"
        onClose={() => {
          setOpen(false);
        }}
        footer={<Button variant="primary">Áp dụng</Button>}
      >
        Nội dung bộ lọc
      </Sheet>
    </>
  );
}

function ModalDemo(): ReactNode {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        onClick={() => {
          setOpen(true);
        }}
      >
        Mở Modal
      </Button>
      <Modal
        open={open}
        title="Hủy món đã gửi bếp?"
        closeLabel="Đóng"
        onClose={() => {
          setOpen(false);
        }}
      >
        Nội dung
      </Modal>
    </>
  );
}

function ToastDemo(): ReactNode {
  const [toasts, setToasts] = useState<number[]>([]);
  return (
    <>
      <Button
        onClick={() => {
          setToasts((list) => [...list, Date.now()]);
        }}
      >
        Hiện Toast
      </Button>
      <ToastRegion label="Thông báo">
        {toasts.map((id) => (
          <Toast
            key={id}
            tone="success"
            title="Đã lưu"
            description="Thay đổi đã được ghi."
            closeLabel="Đóng"
          />
        ))}
      </ToastRegion>
    </>
  );
}

function Overlays(): ReactNode {
  return (
    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
      <SheetDemo />
      <ModalDemo />
      <ToastDemo />
    </div>
  );
}

export function FeedbackSection(): ReactNode {
  return (
    <>
      <Block title="Alert">
        <Alert tone="info" title="Thông tin">
          Ca làm việc bắt đầu lúc 8:00.
        </Alert>
        <Alert tone="success" title="Thành công">
          Đã đồng bộ.
        </Alert>
        <Alert tone="warning" title="Cảnh báo">
          Sắp hết hàng.
        </Alert>
        <Alert tone="danger" title="Lỗi">
          Không kết nối được máy chủ.
        </Alert>
      </Block>
      <Block title="Table (bấm tiêu đề để sắp xếp)">
        <Table columns={columns} rows={rows} caption="Sản phẩm" emptyState={empty} />
        <Table columns={columns} rows={[]} label="Bảng trống" emptyState={empty} />
        <Table columns={columns} rows={[]} label="Bảng đang tải" loading emptyState={empty} />
      </Block>
      <Block title="Sheet · Modal · Toast">
        <Overlays />
      </Block>
      <Block title="Skeleton · Spinner · EmptyState">
        <Skeleton />
        <Spinner label="Đang tải" />
        <EmptyState title="Chưa có đơn" description="Đơn mới sẽ hiện ở đây." />
      </Block>
    </>
  );
}
