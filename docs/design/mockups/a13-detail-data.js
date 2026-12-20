const BRANCHES = [
  { id: 'tt', name: 'CN Trung tâm', address: '12 Lê Lợi, phường Bến Nghé, Quận 1, TP.HCM' },
  { id: 'q7', name: 'CN Quận 7', address: '88 Nguyễn Thị Thập, phường Tân Phú, Quận 7, TP.HCM' },
  { id: 'td', name: 'CN Thủ Đức', address: '5 Võ Văn Ngân, phường Linh Chiểu, TP. Thủ Đức' },
];

const CATEGORIES = [
  { id: 'drinks', label: 'Đồ uống', children: [{ id: 'coffee', label: 'Cà phê' }, { id: 'tea', label: 'Trà' }] },
  { id: 'retail', label: 'Bán lẻ', children: [{ id: 'gifts', label: 'Đồ lưu niệm' }, { id: 'clothes', label: 'Thời trang' }, { id: 'dairy', label: 'Sữa' }, { id: 'electronics', label: 'Điện tử' }] },
  { id: 'services', label: 'Dịch vụ', children: [{ id: 'hair', label: 'Chăm sóc tóc' }] },
];
const TYPES = {
  drink: { label: 'Đồ uống', behaviors: ['has_options', 'needs_kitchen'], fields: [
    { id: 'sugar', label: 'Mức đường mặc định', kind: 'enum', choices: ['Không đường', 'Ít đường', 'Bình thường'] },
    { id: 'caffeine', label: 'Có caffeine', kind: 'boolean' },
    { id: 'temperature', label: 'Nhiệt độ phục vụ', kind: 'multiselect', choices: ['Nóng', 'Lạnh'] },
  ] },
  apparel: { label: 'Bán lẻ · Thời trang', behaviors: ['has_options'], fields: [
    { id: 'material', label: 'Chất liệu', kind: 'string', max: 80 },
    { id: 'warranty', label: 'Bảo hành (tháng)', kind: 'number', min: 0, max: 120 },
    { id: 'website', label: 'Trang web', kind: 'url' },
    { id: 'launch', label: 'Ngày ra mắt', kind: 'date' },
  ] },
  appointment: { label: 'Dịch vụ', behaviors: ['is_service'], fields: [
    { id: 'venue', label: 'Hình thức phục vụ', kind: 'enum', choices: ['Tại cửa hàng', 'Tại nhà'] },
    { id: 'guidance', label: 'Dặn khách trước khi đến', kind: 'string', max: 160 },
  ] },
  perishables: { label: 'Hàng có hạn dùng', behaviors: ['track_lot'], fields: [
    { id: 'storage', label: 'Điều kiện bảo quản', kind: 'string', max: 80 },
    { id: 'volume', label: 'Dung tích (ml)', kind: 'number', min: 1, max: 10000 },
  ] },
  device: { label: 'Thiết bị theo serial', behaviors: ['track_serial'], fields: [
    { id: 'model', label: 'Mẫu thiết bị', kind: 'string', max: 80 },
    { id: 'connection', label: 'Kết nối', kind: 'enum', choices: ['Bluetooth', 'Có dây'] },
  ] },
};
const OPTIONS = {
  size: { label: 'Size', values: { s: 'Nhỏ', m: 'Vừa', l: 'Lớn' } },
  sugar: { label: 'Đường', values: { normal: 'Đường bình thường', less: 'Ít đường', none: 'Không đường' } },
  ice: { label: 'Đá', values: { normal: 'Đá bình thường', less: 'Ít đá', none: 'Không đá' } },
  milk: { label: 'Loại sữa', values: { condensed: 'Sữa đặc', oat: 'Sữa yến mạch' } },
  shirtSize: { label: 'Size', values: { s: 'S', m: 'M', l: 'L' } },
  color: { label: 'Màu', values: { white: 'Trắng', black: 'Đen' } },
};
const MODIFIERS = {
  topping: { label: 'Trân châu và thạch', details: 'Ví dụ topping · Chọn tối đa 2' },
  extra: { label: 'Cà phê thêm', details: 'Thêm shot espresso · Chọn tối đa 1' },
  cream: { label: 'Kem phủ', details: 'Kem sữa, kem muối · Chọn tối đa 1' },
  sides: { label: 'Món ăn kèm', details: 'Bánh sừng bò · Chọn tối đa 1' },
  wrapping: { label: 'Gói quà', details: 'Túi giấy, hộp quà · Chọn tối đa 1' },
};
/* enum hệ thống */
const LOT_RULES = { fefo: 'FEFO · Hết hạn trước, xuất trước', fifo: 'FIFO · Nhập trước, xuất trước' };
const STOCK_DATE = '2026-12-20';
/* enum hệ thống */
const SERIAL_STATES = {
  stock: { label: 'Trong kho', tone: 'on' },
  sold: { label: 'Đã bán', tone: '' },
  warranty: { label: 'Bảo hành', tone: 'warn' },
};
const STATIONS = { hot: 'Bếp nóng', bar: 'Quầy bar', bakery: 'Bánh' };
/* enum hệ thống */
const PRIORITIES = { normal: 'Bình thường', high: 'Ưu tiên', urgent: 'Khẩn' };
const SERVICE_ROLES = { barber: 'Thợ cắt tóc', assistant: 'Phụ tá' };
const SERVICE_STAFF = [
  { id: 'minh', name: 'Trần Hoàng Minh', role: 'barber' },
  { id: 'anh', name: 'Phạm Lan Anh', role: 'barber' },
  { id: 'vy', name: 'Lê Tường Vy', role: 'assistant' },
];
const MODULE_DEFAULTS = {
  lot: { rule: 'fefo', notice: 7, block: true, rows: [] },
  serial: { warranty: 0, rows: [] },
  kitchen: { stations: [], minutes: 5, priority: 'normal', note: '', print: true },
  service: { minutes: 30, buffer: 0, staffRequired: false, roles: [], staff: [], booking: false, advance: 14, durations: {} },
};
const RESERVED = [{ sku: 'CF-DEN', barcode: '8938500100101' }, { sku: 'MT-LAT', barcode: '8938500100102' }];
const FIRST = { id: 'first', sku: '', barcode: '', price: '', values: {}, active: true };
const NEW = {
  name: '', category: '', vat: '0', description: '', image: '', status: 'draft', sold: false,
  attrs: {}, groups: [], modifiers: [], scope: { mode: 'all', ids: [] }, variants: [FIRST],
};
const ACTIVE = { ...NEW, status: 'active', sold: true, vat: '8' };
const SOLD_VARIANT = { ...FIRST, saved: true };
const SAMPLES = {
  fnb: {
    label: 'Đồ uống',
    product: {
      ...ACTIVE, name: 'Cà phê sữa đá', type: 'drink', category: 'coffee', description: 'Cà phê pha cùng sữa đặc, phục vụ với đá.',
      image: '/demo/products/iced-milk-coffee.webp',
      attrs: { sugar: 'Bình thường', caffeine: true, temperature: ['Lạnh'] },
      groups: ['size', 'sugar'], modifiers: ['topping', 'extra'],
      scope: { mode: 'except', ids: ['td'] },
      variants: [
        { ...SOLD_VARIANT, sku: 'CF-SUA', barcode: '8938500100201', price: 35000, values: { size: 's', sugar: 'normal' } },
        { ...SOLD_VARIANT, id: 'large', sku: 'CF-SUA-L', barcode: '8938500100202', price: 45000, values: { size: 'l', sugar: 'normal' }, active: false },
      ],
      modules: {
        kitchen: { ...MODULE_DEFAULTS.kitchen, stations: ['bar'], minutes: 4, note: 'Khuấy đều sữa trước khi thêm đá.' },
      },
    },
  },
  retail: {
    label: 'Bán lẻ · Thời trang',
    product: {
      ...ACTIVE, name: 'Áo thun cổ tròn', type: 'apparel', category: 'clothes', description: 'Áo cotton cổ tròn, dáng suông.',
      image: '/demo/products/t-shirt.webp', attrs: { material: 'Cotton 100%', warranty: 3 },
      groups: ['shirtSize', 'color'], modifiers: ['wrapping'], scope: { mode: 'only', ids: ['tt', 'td'] },
      variants: [
        ['AT-TRANG', 's', 'white', 180000, 12], ['AT-S-DEN', 's', 'black', 180000, 8],
        ['AT-M-TRANG', 'm', 'white', 180000, 16], ['AT-M-DEN', 'm', 'black', 180000, 9],
        ['AT-L-TRANG', 'l', 'white', 190000, 5], ['AT-L-DEN', 'l', 'black', 190000, 0],
      ].map(([sku, shirtSize, color, price, stock], index) => ({
        ...SOLD_VARIANT, id: sku, sku, barcode: `893850010030${index + 1}`, price, values: { shirtSize, color }, stock,
      })),
    },
  },
  service: {
    label: 'Dịch vụ',
    product: {
      ...ACTIVE, name: 'Cắt tóc nam', type: 'appointment', category: 'hair', description: 'Tư vấn kiểu tóc và cắt tại cửa hàng.',
      image: '/demo/products/haircut-service.webp', attrs: { venue: 'Tại cửa hàng', guidance: 'Đến trước giờ hẹn 5 phút.' },
      variants: [{ ...SOLD_VARIANT, name: 'Cắt', sku: 'DV-CAT', price: 80000 }],
      modules: { service: { ...MODULE_DEFAULTS.service, buffer: 10, staffRequired: true, roles: ['barber'], booking: true } },
    },
  },
  lot: {
    label: 'Bán lẻ · Hàng có hạn dùng',
    product: {
      ...ACTIVE, name: 'Sữa tươi hộp', type: 'perishables', category: 'dairy', description: 'Sữa tươi tiệt trùng hộp 180 ml.',
      attrs: { storage: 'Để nơi khô ráo, thoáng mát', volume: 180 },
      variants: [{ ...SOLD_VARIANT, sku: 'SUA-TUOI-180', barcode: '8938500100401', price: 9000 }],
      modules: { lot: { ...MODULE_DEFAULTS.lot, rows: [
        { code: 'ST-261201', made: '2026-12-01', expiry: '2027-03-01', qty: 36, branch: 'tt' },
        { code: 'ST-260926', made: '2026-09-26', expiry: '2026-12-24', qty: 12, branch: 'q7' },
        { code: 'ST-260915', made: '2026-09-15', expiry: '2026-12-15', qty: 4, branch: 'tt' },
      ] } },
    },
  },
  serial: {
    label: 'Bán lẻ · Thiết bị theo serial',
    product: {
      ...ACTIVE, name: 'Tai nghe Bluetooth', type: 'device', category: 'electronics', description: 'Tai nghe không dây kèm hộp sạc.',
      attrs: { model: 'TN-BT01', connection: 'Bluetooth' },
      variants: [{ ...SOLD_VARIANT, sku: 'TN-BT01', barcode: '8938500100501', price: 590000 }],
      modules: { serial: { warranty: 12, rows: [
        { code: 'TNBT-1001', status: 'stock', branch: 'tt', sold: '' },
        { code: 'TNBT-1002', status: 'sold', branch: 'q7', sold: '2026-12-12' },
        { code: 'TNBT-1003', status: 'warranty', branch: 'td', sold: '2026-12-04' },
      ] } },
    },
  },
};
