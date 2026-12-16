import type * as React from 'react';

export type Tone = 'neutral' | 'info' | 'success' | 'warning' | 'danger';
export type Category = 'orange' | 'green' | 'pink' | 'gold' | 'teal' | 'indigo';
export type IconName = 'search' | 'plus' | 'minus' | 'x' | 'check' | 'chevron-down' | 'chevron-right' | 'chevron-left' | 'bell' | 'more' | 'trash' | 'edit' | 'print' | 'info' | 'alert' | 'success' | 'store' | 'cart' | 'chart' | 'box' | 'users' | 'settings' | 'clock' | 'receipt';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> { variant?: 'primary' | 'secondary' | 'tinted' | 'warning' | 'danger' | 'ghost'; size?: 'sm' | 'md' | 'lg' | 'xl'; icon?: IconName; iconRight?: IconName; loading?: boolean; block?: boolean }
export declare function Button(props: ButtonProps): React.ReactElement;
export interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> { icon: IconName; label: string; variant?: 'default' | 'ghost'; size?: 'sm' | 'md' | 'lg' }
export declare function IconButton(props: IconButtonProps): React.ReactElement;
export interface ButtonGroupProps { label: string; children?: React.ReactNode }
export declare function ButtonGroup(props: ButtonGroupProps): React.ReactElement;
export interface IconProps { name: IconName; size?: number; label?: string; className?: string }
export declare function Icon(props: IconProps): React.ReactElement;

export interface TextFieldProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size' | 'prefix'> { label?: string; hint?: string; error?: string; prefix?: string; suffix?: string; icon?: IconName; size?: 'md' | 'lg' }
export declare function TextField(props: TextFieldProps): React.ReactElement;
export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> { label?: string; hint?: string; error?: string }
export declare function Textarea(props: TextareaProps): React.ReactElement;
export interface SelectProps extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'size'> { label?: string; hint?: string; error?: string; options: { value: string; label: string }[]; size?: 'md' | 'lg' }
export declare function Select(props: SelectProps): React.ReactElement;
export interface SearchFieldProps extends React.InputHTMLAttributes<HTMLInputElement> { label?: string; shortcut?: string }
export declare function SearchField(props: SearchFieldProps): React.ReactElement;
export interface CheckboxProps extends React.InputHTMLAttributes<HTMLInputElement> { label?: React.ReactNode }
export declare function Checkbox(props: CheckboxProps): React.ReactElement;
export interface RadioGroupProps { label?: string; name?: string; options: { value: string; label: string; disabled?: boolean }[]; value?: string; defaultValue?: string; onChange?: (value: string) => void }
export declare function RadioGroup(props: RadioGroupProps): React.ReactElement;
export interface SwitchProps { label?: string; checked?: boolean; defaultChecked?: boolean; disabled?: boolean; onChange?: (checked: boolean) => void }
export declare function Switch(props: SwitchProps): React.ReactElement;
export interface StepperProps { value?: number; defaultValue?: number; min?: number; max?: number; onChange?: (value: number) => void; size?: 'md' | 'lg'; label?: string; disabled?: boolean; decDisabled?: boolean }
export declare function Stepper(props: StepperProps): React.ReactElement;
export interface KbdProps { children?: React.ReactNode }
export declare function Kbd(props: KbdProps): React.ReactElement;

export interface TabsProps { label?: string; items: { id: string; label: string; count?: number; content?: React.ReactNode }[]; value?: string; defaultValue?: string; onChange?: (id: string) => void }
export declare function Tabs(props: TabsProps): React.ReactElement;
export interface SegmentedControlProps { label: string; options: { value: string; label: string }[]; value?: string; defaultValue?: string; onChange?: (value: string) => void; size?: 'md' | 'lg'; block?: boolean }
export declare function SegmentedControl(props: SegmentedControlProps): React.ReactElement;
export interface SidebarItem { id: string; label: string; count?: number; color?: string; glyph?: string; icon?: IconName }
export interface SidebarProps { label?: string; sections: { title?: string; items: SidebarItem[] }[]; value?: string; defaultValue?: string; onChange?: (id: string) => void; footer?: React.ReactNode; style?: React.CSSProperties }
export declare function Sidebar(props: SidebarProps): React.ReactElement;
export interface BreadcrumbProps { items: { label: string; href?: string }[] }
export declare function Breadcrumb(props: BreadcrumbProps): React.ReactElement;
export interface PaginationProps { pageCount: number; page?: number; defaultPage?: number; onChange?: (page: number) => void }
export declare function Pagination(props: PaginationProps): React.ReactElement;
export interface ToolbarProps { title?: string; leading?: React.ReactNode; trailing?: React.ReactNode; children?: React.ReactNode; style?: React.CSSProperties }
export declare function Toolbar(props: ToolbarProps): React.ReactElement;

export interface ModalProps { open: boolean; onClose?: () => void; title: string; description?: string; footer?: React.ReactNode; size?: 'md' | 'lg'; alert?: boolean; children?: React.ReactNode }
export declare function Modal(props: ModalProps): React.ReactElement | null;
export interface SheetProps { open: boolean; onClose?: () => void; title: string; footer?: React.ReactNode; children?: React.ReactNode }
export declare function Sheet(props: SheetProps): React.ReactElement | null;
export interface MenuProps { label: string; items: ({ label: string; icon?: IconName; shortcut?: string; danger?: boolean; onSelect?: () => void } | { divider: true })[]; defaultOpen?: boolean; variant?: ButtonProps['variant']; size?: ButtonProps['size'] }
export declare function Menu(props: MenuProps): React.ReactElement;
export interface TooltipProps { label: string; open?: boolean; children: React.ReactElement }
export declare function Tooltip(props: TooltipProps): React.ReactElement;
export interface ToastProps { tone?: Tone; title: string; description?: string; action?: React.ReactNode; onClose?: () => void }
export declare function Toast(props: ToastProps): React.ReactElement;
export interface AlertProps { tone?: Tone; title?: string; action?: React.ReactNode; children?: React.ReactNode }
export declare function Alert(props: AlertProps): React.ReactElement;

export interface BadgeProps { tone?: Tone; dot?: boolean; size?: 'md' | 'lg'; children?: React.ReactNode }
export declare function Badge(props: BadgeProps): React.ReactElement;
export interface AvatarProps { name: string; size?: number }
export declare function Avatar(props: AvatarProps): React.ReactElement;
export interface CardProps { title?: string; subtitle?: string; actions?: React.ReactNode; flush?: boolean; style?: React.CSSProperties; children?: React.ReactNode }
export declare function Card(props: CardProps): React.ReactElement;
export interface StatCardProps { label: string; value: React.ReactNode; delta?: string; deltaLabel?: string }
export declare function StatCard(props: StatCardProps): React.ReactElement;
export interface TableColumn<T> { key: string; label: string; align?: 'left' | 'right'; width?: number | string; render?: (row: T) => React.ReactNode }
export interface TableProps<T = Record<string, unknown>> { columns: TableColumn<T>[]; rows: (T & { id?: string | number; selected?: boolean })[]; caption?: string }
export declare function Table<T>(props: TableProps<T>): React.ReactElement;
export interface EmptyStateProps { icon?: IconName; title: string; description?: string; action?: React.ReactNode }
export declare function EmptyState(props: EmptyStateProps): React.ReactElement;
export interface SkeletonProps { width?: number | string; height?: number; round?: boolean }
export declare function Skeleton(props: SkeletonProps): React.ReactElement;
export interface ProgressBarProps { value: number; label?: string; tone?: Tone }
export declare function ProgressBar(props: ProgressBarProps): React.ReactElement;
export interface SpinnerProps { size?: number; label?: string }
export declare function Spinner(props: SpinnerProps): React.ReactElement;
export interface DividerProps { style?: React.CSSProperties }
export declare function Divider(props: DividerProps): React.ReactElement;

export interface ProductTileProps { name: string; price: number; note?: string; category?: Category; initials?: string; out?: boolean; onClick?: () => void }
export declare function ProductTile(props: ProductTileProps): React.ReactElement;
export interface OrderLineProps { name: string; price: number; qty: number; options?: string; sent?: boolean; category?: Category; onQtyChange?: (qty: number) => void }
export declare function OrderLine(props: OrderLineProps): React.ReactElement;
export interface NumericKeypadProps { onKey?: (key: string) => void; quick?: number[] }
export declare function NumericKeypad(props: NumericKeypadProps): React.ReactElement;
export interface MoneyDisplayProps { value: number; label?: string }
export declare function MoneyDisplay(props: MoneyDisplayProps): React.ReactElement;

export declare function formatMoney(value: number): string;

declare global { interface Window { ShopFlowUI: { Button: typeof Button; IconButton: typeof IconButton; ButtonGroup: typeof ButtonGroup; Icon: typeof Icon; TextField: typeof TextField; Textarea: typeof Textarea; Select: typeof Select; SearchField: typeof SearchField; Checkbox: typeof Checkbox; RadioGroup: typeof RadioGroup; Switch: typeof Switch; Stepper: typeof Stepper; Kbd: typeof Kbd; Tabs: typeof Tabs; SegmentedControl: typeof SegmentedControl; Sidebar: typeof Sidebar; Breadcrumb: typeof Breadcrumb; Pagination: typeof Pagination; Toolbar: typeof Toolbar; Modal: typeof Modal; Sheet: typeof Sheet; Menu: typeof Menu; Tooltip: typeof Tooltip; Toast: typeof Toast; Alert: typeof Alert; Badge: typeof Badge; Avatar: typeof Avatar; Card: typeof Card; StatCard: typeof StatCard; Table: typeof Table; EmptyState: typeof EmptyState; Skeleton: typeof Skeleton; ProgressBar: typeof ProgressBar; Spinner: typeof Spinner; Divider: typeof Divider; ProductTile: typeof ProductTile; OrderLine: typeof OrderLine; NumericKeypad: typeof NumericKeypad; MoneyDisplay: typeof MoneyDisplay; formatMoney: typeof formatMoney } } }
