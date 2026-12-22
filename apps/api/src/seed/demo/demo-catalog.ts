import {
  NEEDS_PREP_BEHAVIOR,
  type CreateOptionGroup,
  type CreateProductType,
} from '@shopflow/contracts';

/**
 * Demo catalog for local development and screenshots: a café counter plus a few retail items and a
 * service, matching the AI-generated pictures in `apps/web/public/demo/products/`. Prices and names
 * are sample data, not business content.
 */

export const DEMO_SIZE_GROUP: CreateOptionGroup = {
  key: 'size',
  name: 'Size',
  values: [
    { key: 's', label: 'S' },
    { key: 'm', label: 'M' },
    { key: 'l', label: 'L' },
  ],
};

export const DEMO_PRODUCT_TYPES: CreateProductType[] = [
  {
    key: 'drink',
    name: 'Đồ uống',
    behaviors: { [NEEDS_PREP_BEHAVIOR]: true },
    attributes: [
      {
        key: 'temperature',
        label: 'Nhiệt độ',
        dataType: 'enum',
        options: [
          { value: 'hot', label: 'Nóng' },
          { value: 'iced', label: 'Đá' },
          { value: 'room', label: 'Thường' },
        ],
        required: true,
        filterable: true,
      },
      {
        key: 'caffeine',
        label: 'Có caffeine',
        dataType: 'boolean',
        required: false,
        filterable: true,
      },
    ],
  },
  {
    key: 'food',
    name: 'Đồ ăn',
    behaviors: { [NEEDS_PREP_BEHAVIOR]: true },
    attributes: [
      {
        key: 'vegetarian',
        label: 'Món chay',
        dataType: 'boolean',
        required: false,
        filterable: true,
      },
    ],
  },
  {
    key: 'merch',
    name: 'Hàng bán lẻ',
    behaviors: {},
    attributes: [
      {
        key: 'material',
        label: 'Chất liệu',
        dataType: 'string',
        required: false,
        filterable: true,
      },
    ],
  },
  {
    key: 'service',
    name: 'Dịch vụ',
    behaviors: {},
    attributes: [
      {
        key: 'duration_minutes',
        label: 'Thời lượng (phút)',
        dataType: 'number',
        required: true,
        filterable: false,
      },
    ],
  },
];

export const DEMO_CATEGORIES = ['Đồ uống', 'Đồ ăn', 'Hàng bán lẻ', 'Dịch vụ'] as const;

export type DemoVariant = { sku: string; basePrice: number; size?: 's' | 'm' | 'l' };

export type DemoProduct = {
  name: string;
  typeKey: string;
  category: (typeof DEMO_CATEGORIES)[number];
  image: string;
  attributes: Record<string, string | number | boolean>;
  variants: DemoVariant[];
};

const image = (file: string): string => `/demo/products/${file}.webp`;

export const DEMO_PRODUCTS: DemoProduct[] = [
  {
    name: 'Cà phê sữa đá',
    typeKey: 'drink',
    category: 'Đồ uống',
    image: image('iced-milk-coffee'),
    attributes: { temperature: 'iced', caffeine: true },
    variants: [
      { sku: 'DEMO-CFSD-M', basePrice: 29000, size: 'm' },
      { sku: 'DEMO-CFSD-L', basePrice: 35000, size: 'l' },
    ],
  },
  {
    name: 'Cà phê đen nóng',
    typeKey: 'drink',
    category: 'Đồ uống',
    image: image('black-coffee'),
    attributes: { temperature: 'hot', caffeine: true },
    variants: [{ sku: 'DEMO-CFD', basePrice: 25000 }],
  },
  {
    name: 'Trà đào',
    typeKey: 'drink',
    category: 'Đồ uống',
    image: image('peach-tea'),
    attributes: { temperature: 'iced', caffeine: true },
    variants: [
      { sku: 'DEMO-TD-M', basePrice: 39000, size: 'm' },
      { sku: 'DEMO-TD-L', basePrice: 45000, size: 'l' },
    ],
  },
  {
    name: 'Matcha latte',
    typeKey: 'drink',
    category: 'Đồ uống',
    image: image('matcha-latte'),
    attributes: { temperature: 'iced', caffeine: true },
    variants: [{ sku: 'DEMO-MATCHA', basePrice: 45000 }],
  },
  {
    name: 'Nước suối',
    typeKey: 'drink',
    category: 'Đồ uống',
    image: image('bottled-water'),
    attributes: { temperature: 'room', caffeine: false },
    variants: [{ sku: 'DEMO-WATER', basePrice: 10000 }],
  },
  {
    name: 'Bánh croissant',
    typeKey: 'food',
    category: 'Đồ ăn',
    image: image('croissant'),
    attributes: { vegetarian: true },
    variants: [{ sku: 'DEMO-CROISSANT', basePrice: 30000 }],
  },
  {
    name: 'Bánh mì gà',
    typeKey: 'food',
    category: 'Đồ ăn',
    image: image('banh-mi'),
    attributes: { vegetarian: false },
    variants: [{ sku: 'DEMO-BANHMI', basePrice: 25000 }],
  },
  {
    name: 'Ly trái cây',
    typeKey: 'food',
    category: 'Đồ ăn',
    image: image('fruit-cup'),
    attributes: { vegetarian: true },
    variants: [{ sku: 'DEMO-FRUIT', basePrice: 35000 }],
  },
  {
    name: 'Sổ tay',
    typeKey: 'merch',
    category: 'Hàng bán lẻ',
    image: image('notebook'),
    attributes: { material: 'Giấy' },
    variants: [{ sku: 'DEMO-NOTEBOOK', basePrice: 45000 }],
  },
  {
    name: 'Áo thun',
    typeKey: 'merch',
    category: 'Hàng bán lẻ',
    image: image('t-shirt'),
    attributes: { material: 'Cotton' },
    variants: [
      { sku: 'DEMO-TSHIRT-S', basePrice: 150000, size: 's' },
      { sku: 'DEMO-TSHIRT-M', basePrice: 150000, size: 'm' },
      { sku: 'DEMO-TSHIRT-L', basePrice: 150000, size: 'l' },
    ],
  },
  {
    name: 'Ốp điện thoại',
    typeKey: 'merch',
    category: 'Hàng bán lẻ',
    image: image('phone-case'),
    attributes: { material: 'Silicone' },
    variants: [{ sku: 'DEMO-CASE', basePrice: 120000 }],
  },
  {
    name: 'Cắt tóc',
    typeKey: 'service',
    category: 'Dịch vụ',
    image: image('haircut-service'),
    attributes: { duration_minutes: 30 },
    variants: [{ sku: 'DEMO-HAIRCUT', basePrice: 80000 }],
  },
];
