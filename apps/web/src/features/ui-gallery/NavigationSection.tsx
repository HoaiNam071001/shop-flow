import { Breadcrumb, Button, Menu, Pagination, Sidebar, Toolbar, Tooltip } from '@shopflow/ui';
import { type ReactNode } from 'react';

import { Block } from './Block';

const sections = [
  {
    title: 'Quản trị',
    items: [
      { id: 'products', label: 'Sản phẩm', icon: 'box', count: 24 },
      { id: 'orders', label: 'Đơn hàng', icon: 'receipt' },
      { id: 'staff', label: 'Nhân viên', icon: 'users' },
    ],
  },
  {
    title: 'Danh mục',
    items: [
      { id: 'coffee', label: 'Cà phê', color: 'var(--cat-orange)' },
      { id: 'tea', label: 'Trà', color: 'var(--cat-green)' },
    ],
  },
] as const;

export function NavigationSection(): ReactNode {
  return (
    <>
      <Block title="Sidebar">
        <div style={{ width: 216 }}>
          <Sidebar label="Điều hướng" sections={sections} defaultValue="products" />
        </div>
      </Block>
      <Block title="Toolbar">
        <Toolbar
          title="Sản phẩm"
          trailing={
            <>
              <Button size="sm">Xuất file</Button>
              <Button size="sm" variant="primary">
                Thêm sản phẩm
              </Button>
            </>
          }
        />
      </Block>
      <MiscBlock />
    </>
  );
}

function MiscBlock(): ReactNode {
  return (
    <Block title="Breadcrumb · Pagination · Menu · Tooltip">
      <Breadcrumb
        label="Vị trí"
        items={[
          { label: 'Trang chủ', href: '#/' },
          { label: 'Sản phẩm', href: '#/' },
          { label: 'Cà phê sữa' },
        ]}
      />
      <Pagination
        label="Phân trang"
        previousLabel="Trang trước"
        nextLabel="Trang sau"
        pageCount={12}
        defaultPage={5}
      />
      <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
        <Menu
          label="Thao tác"
          items={[
            { label: 'Sửa', icon: 'edit', shortcut: 'E' },
            { label: 'In tem', icon: 'print' },
            { divider: true },
            { label: 'Xóa', icon: 'trash', danger: true },
          ]}
        />
        <Tooltip label="Chỉ hiện khi hover hoặc focus">
          <Button>Rê chuột vào đây</Button>
        </Tooltip>
      </div>
    </Block>
  );
}
