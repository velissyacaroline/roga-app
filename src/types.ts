export type CategoryType = 'BUAH' | 'SAYUR';

export type UserRole = 'USER' | 'ADMIN' | 'MUAT';

export interface Product {
  id: string;
  name: string;
  category: CategoryType;
  emoji: string;
  /** Empty array means no kemasan -> user inputs weight in kg directly with qty option */
  kemasanOptions: string[];
  /** Empty array means no ukuran/jenis needed */
  ukuranOptions: string[];
  /** 'Ukuran' or 'Jenis' (e.g. Ubi uses 'Jenis') */
  ukuranLabel?: 'Ukuran' | 'Jenis';
  /** Optional default template values configured by Admin in Etalase */
  defaultQty?: number;
  defaultBeratKg?: number;
  defaultHarga?: number;
  active: boolean;
}

export interface KgQtyOption {
  label: string; // e.g., "5 x 20 kg"
  qty: number; // e.g., 5
  perUnitKg?: number;
}

export interface OrderItem {
  id: string;
  productId: string;
  productName: string;
  category: CategoryType;
  emoji: string;
  kemasan: string | null; // null if kg-based
  ukuran: string | null;
  /** 'unit' = count of kemasan (+ kilo), 'kg' = direct kg weight */
  inputMode: 'unit' | 'kg';
  /** Original ordered quantity (number of kemasan if unit, or kg if kg) */
  orderedAmount: number;
  /** Ready/purchased amount editable by Admin in Orderan page */
  readyAmount: number;
  /** Ordered weight in kg (for unit-based items where user also enters/selects kilo, and for kg-based items) */
  orderedKg: number;
  /** Ready weight in kg editable by Admin */
  readyKg: number;
  /** For kg-based items: chosen breakdown e.g. "10 x 10 kg" & qty = 10 */
  kgQtyLabel: string | null;
  kgQtyCount: number | null;
  /** Admin checked ("sudah dibelanjakan" -> status 'ada') */
  checkedByAdmin: boolean;
  /** Orang Muat checked ("sudah dimuatkan" -> status 'selesai') */
  checkedByMuat: boolean;
  /** Separate column flag for Pesanan Tambahan */
  isAdditional: boolean;
  /** Nota billing fields (filled by Admin in Membuat Nota) */
  notaBeratKg: number;
  notaHarga: number;
}

export interface CustomerOrder {
  id: string;
  orderNumber: string;
  date: string; // YYYY-MM-DD
  accountId: string;
  accountName: string;
  whatsapp: string;
  merek: string;
  createdAt: string;
  confirmedAt: string;
  items: OrderItem[];
  /** True once Admin fills and submits the Nota for this Merek + Date */
  notaSubmitted: boolean;
  notaSubmittedAt?: string;
  /** Nota financial fields */
  komisiBeratKg?: number; // defaults to sum of item notaBeratKg
  komisiRate: number; // default 300
  sorongMuat: number;
  bbBeratKg: number;
  bbHarga: number;
  belumTf: number; // previous unpaid nota balance
  transfer: number;
}

export interface CustomerAccount {
  id: string;
  name: string;
  whatsapp: string;
  mereks: string[];
}

export interface WaNotification {
  id: string;
  timestamp: string;
  fromName: string;
  fromWhatsapp: string;
  merek: string;
  date: string;
  isAdditional: boolean;
  itemCount: number;
  messagePreview: string;
  read: boolean;
}

export interface CartDraftItem {
  tempId: string;
  productId: string;
  productName: string;
  category: CategoryType;
  emoji: string;
  kemasan: string | null;
  ukuran: string | null;
  inputMode: 'unit' | 'kg';
  amount: number;
  kgAmount: number;
  pricePerKg: number;
  kgQtyLabel: string | null;
  kgQtyCount: number | null;
  merek: string;
  isAdditional: boolean;
}
