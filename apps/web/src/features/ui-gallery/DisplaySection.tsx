import {
  Avatar,
  Button,
  ButtonGroup,
  Cover,
  Kbd,
  ProgressBar,
  RadioGroup,
  StatCard,
} from '@shopflow/ui';
import { type ReactNode } from 'react';

import { Block } from './Block';

const row = {
  display: 'flex',
  gap: 'var(--space-3)',
  alignItems: 'center',
  flexWrap: 'wrap',
} as const;
const stats = {
  display: 'grid',
  gap: 'var(--space-3)',
  gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
};

function Stats(): ReactNode {
  return (
    <div style={stats}>
      <StatCard
        label="Doanh thu"
        value="12.450.000 đ"
        delta="+8%"
        trend="up"
        deltaLabel="so với hôm qua"
      />
      <StatCard label="Số đơn" value={186} delta="−2%" trend="down" deltaLabel="so với hôm qua" />
      <StatCard label="Khách mới" value={14} />
    </div>
  );
}

function Controls(): ReactNode {
  return (
    <>
      <RadioGroup
        label="Phương thức thanh toán"
        defaultValue="cash"
        options={[
          { value: 'cash', label: 'Tiền mặt' },
          { value: 'transfer', label: 'Chuyển khoản' },
          { value: 'card', label: 'Thẻ', disabled: true },
        ]}
      />
      <ButtonGroup label="Căn lề">
        <Button>Trái</Button>
        <Button>Giữa</Button>
        <Button>Phải</Button>
      </ButtonGroup>
    </>
  );
}

export function DisplaySection(): ReactNode {
  return (
    <>
      <Block title="StatCard">
        <Stats />
      </Block>
      <Block title="RadioGroup · ButtonGroup">
        <Controls />
      </Block>
      <Block title="ProgressBar · Avatar · Kbd">
        <ProgressBar label="Đã nhập kho" value={66.6667} tone="success" />
        <div style={row}>
          <Avatar name="Nguyễn Văn An" />
          <Avatar name="Trần Thị Bình" />
          <span>
            Tìm nhanh <Kbd>Ctrl</Kbd> + <Kbd>K</Kbd>
          </span>
        </div>
      </Block>
      <Block title="Cover">
        <Cover title="ShopFlow" tagline="Bán hàng gọn, quản lý rõ" alt="Ảnh bìa ShopFlow" />
      </Block>
    </>
  );
}
