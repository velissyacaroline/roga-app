import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  CartDraftItem,
  CustomerAccount,
  CustomerOrder,
  OrderItem,
  Product,
  UserRole,
  WaNotification,
} from '../types';
import {
  INITIAL_ACCOUNTS,
  INITIAL_PRODUCTS,
  createInitialNotifications,
  createInitialOrders,
} from '../data/initialData';
import { getTodayISO } from '../utils/formatters';

interface PersistedState {
  products: Product[];
  accounts: CustomerAccount[];
  currentAccountId: string;
  orders: CustomerOrder[];
  cart: CartDraftItem[];
  notifications: WaNotification[];
  adminWhatsapp: string;
  waWebhookUrl: string;
}

const STORAGE_KEY = 'roga_app_state_v2';

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PersistedState;
      if (parsed && Array.isArray(parsed.products) && Array.isArray(parsed.orders)) {
        return parsed;
      }
    }
  } catch {
    // ignore corrupted storage
  }
  return {
    products: INITIAL_PRODUCTS,
    accounts: INITIAL_ACCOUNTS,
    currentAccountId: INITIAL_ACCOUNTS[0].id,
    orders: createInitialOrders(),
    cart: [],
    notifications: createInitialNotifications(),
    adminWhatsapp: '081122334455',
    waWebhookUrl: '',
  };
}

interface AppContextValue extends PersistedState {
  role: UserRole;
  setRole: (role: UserRole) => void;
  adminPage: 'BERANDA' | 'ORDERAN' | 'NOTA';
  setAdminPage: (page: 'BERANDA' | 'ORDERAN' | 'NOTA') => void;
  activeNotaOrderId: string;
  setActiveNotaOrderId: (id: string) => void;
  openOrderInNota: (orderId: string) => void;
  currentAccount: CustomerAccount;
  setCurrentAccountId: (id: string) => void;
  addMerekToAccount: (accountId: string, merekName: string) => void;
  registerAccount: (name: string, whatsapp: string, merek: string) => CustomerAccount;
  addProduct: (product: Omit<Product, 'id'>) => void;
  updateProduct: (product: Product) => void;
  addToCart: (item: Omit<CartDraftItem, 'tempId'>) => void;
  removeFromCart: (tempId: string) => void;
  clearCartForMerek: (merek: string) => void;
  confirmOrder: (params: {
    merek: string;
    whatsappVerify?: string;
    date?: string;
    isAdditional?: boolean;
  }) => { ok: boolean; error?: string; order?: CustomerOrder; waText?: string };
  adminToggleItemChecked: (orderId: string, itemId: string) => void;
  adminUpdateReadyAmount: (
    orderId: string,
    itemId: string,
    readyAmount: number,
    readyKg?: number
  ) => void;
  muatToggleItemChecked: (orderId: string, itemId: string) => void;
  adminUpdateNotaHeader: (
    orderId: string,
    patch: Partial<
      Pick<
        CustomerOrder,
        'komisiBeratKg' | 'komisiRate' | 'sorongMuat' | 'bbBeratKg' | 'bbHarga' | 'belumTf' | 'transfer'
      >
    >
  ) => void;
  adminUpdateNotaItem: (
    orderId: string,
    itemId: string,
    patch: Partial<Pick<OrderItem, 'notaBeratKg' | 'notaHarga'>>
  ) => void;
  adminCheckAllItems: (orderId: string) => void;
  adminSubmitNota: (orderId: string) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  updateWaSettings: (adminWhatsapp: string, waWebhookUrl: string) => void;
  resetDemoData: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function sortProductsAlphabetically(list: Product[]): Product[] {
  return [...list].sort((a, b) => {
    if (a.category !== b.category) return a.category === 'BUAH' ? -1 : 1;
    return a.name.localeCompare(b.name, 'id');
  });
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PersistedState>(loadInitialState);
  const [role, setRole] = useState<UserRole>('USER');
  const [adminPage, setAdminPage] = useState<'BERANDA' | 'ORDERAN' | 'NOTA'>('ORDERAN');
  const [activeNotaOrderId, setActiveNotaOrderId] = useState<string>('');

  const openOrderInNota = (orderId: string) => {
    setActiveNotaOrderId(orderId);
    setAdminPage('NOTA');
    setRole('ADMIN');
  };

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota error
    }
  }, [state]);

  const currentAccount =
    state.accounts.find((a) => a.id === state.currentAccountId) || state.accounts[0];

  const setCurrentAccountId = (id: string) => {
    setState((prev) => ({ ...prev, currentAccountId: id }));
  };

  const addMerekToAccount = (accountId: string, merekName: string) => {
    const trimmed = merekName.trim();
    if (!trimmed) return;
    setState((prev) => ({
      ...prev,
      accounts: prev.accounts.map((acc) => {
        if (acc.id !== accountId) return acc;
        if (acc.mereks.some((m) => m.toLowerCase() === trimmed.toLowerCase())) return acc;
        return { ...acc, mereks: [...acc.mereks, trimmed] };
      }),
    }));
  };

  const registerAccount = (name: string, whatsapp: string, merek: string): CustomerAccount => {
    const newAcc: CustomerAccount = {
      id: `acc-${Date.now()}`,
      name: name.trim(),
      whatsapp: whatsapp.trim(),
      mereks: [merek.trim() || 'Merek Utama'],
    };
    setState((prev) => ({
      ...prev,
      accounts: [...prev.accounts, newAcc],
      currentAccountId: newAcc.id,
    }));
    return newAcc;
  };

  const addProduct = (product: Omit<Product, 'id'>) => {
    const newProduct: Product = {
      ...product,
      id: `${product.category.toLowerCase()}-${Date.now()}`,
    };
    setState((prev) => ({
      ...prev,
      products: sortProductsAlphabetically([...prev.products, newProduct]),
    }));
  };

  const updateProduct = (product: Product) => {
    setState((prev) => ({
      ...prev,
      products: sortProductsAlphabetically(
        prev.products.map((p) => (p.id === product.id ? product : p))
      ),
    }));
  };

  const addToCart = (item: Omit<CartDraftItem, 'tempId'>) => {
    setState((prev) => {
      const existingIndex = prev.cart.findIndex(
        (c) =>
          c.merek === item.merek &&
          c.isAdditional === item.isAdditional &&
          c.productId === item.productId &&
          c.kemasan === item.kemasan &&
          c.ukuran === item.ukuran &&
          c.kgQtyLabel === item.kgQtyLabel &&
          c.pricePerKg === item.pricePerKg
      );
      if (existingIndex >= 0) {
        const nextCart = [...prev.cart];
        const existing = nextCart[existingIndex];
        nextCart[existingIndex] = {
          ...existing,
          amount: existing.amount + item.amount,
          kgAmount: existing.kgAmount + item.kgAmount,
        };
        return { ...prev, cart: nextCart };
      }
      return {
        ...prev,
        cart: [
          ...prev.cart,
          { ...item, tempId: `cart-${Date.now()}-${Math.random().toString(36).slice(2, 6)}` },
        ],
      };
    });
  };

  const removeFromCart = (tempId: string) => {
    setState((prev) => ({
      ...prev,
      cart: prev.cart.filter((c) => c.tempId !== tempId),
    }));
  };

  const clearCartForMerek = (merek: string) => {
    setState((prev) => ({
      ...prev,
      cart: prev.cart.filter((c) => c.merek !== merek),
    }));
  };

  const confirmOrder: AppContextValue['confirmOrder'] = ({
    merek,
    date = getTodayISO(),
    isAdditional = false,
  }) => {
    const account = currentAccount;

    const itemsInCart = state.cart.filter(
      (c) => c.merek === merek && c.isAdditional === isAdditional
    );
    if (itemsInCart.length === 0) {
      return {
        ok: false,
        error: 'Keranjang untuk merek ini masih kosong.',
      };
    }

    const nowISO = new Date().toISOString();
    const nowTime = new Date().toTimeString().slice(0, 5);

    const newOrderItems: OrderItem[] = itemsInCart.map((c, idx) => ({
      id: `oi-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
      productId: c.productId,
      productName: c.productName,
      category: c.category,
      emoji: c.emoji,
      kemasan: c.kemasan,
      ukuran: c.ukuran,
      inputMode: c.inputMode,
      orderedAmount: c.amount,
      readyAmount: c.amount,
      orderedKg: c.kgAmount,
      readyKg: c.kgAmount,
      kgQtyLabel: c.kgQtyLabel,
      kgQtyCount: c.kgQtyCount,
      checkedByAdmin: false,
      checkedByMuat: false,
      isAdditional: c.isAdditional,
      notaBeratKg: c.kgAmount > 0 ? c.kgAmount : 0,
      notaHarga: c.pricePerKg > 0 ? c.pricePerKg : 0,
    }));

    const existingOrder = state.orders.find(
      (o) => o.date === date && o.accountId === account.id && o.merek === merek
    );

    const itemSummaryText = newOrderItems
      .map((i) => {
        const spec = [i.ukuran, i.kemasan].filter(Boolean).join(' ');
        const qtyStr =
          i.inputMode === 'kg'
            ? `${i.orderedAmount}kg${i.kgQtyLabel ? ` (${i.kgQtyLabel})` : ''}`
            : `${i.orderedAmount} ${i.kemasan || 'unit'}${
                i.orderedKg > 0 ? ` (${i.orderedKg} kg)` : ''
              }`;
        return `- ${i.productName}${spec ? ` [${spec}]` : ''}: ${qtyStr}`;
      })
      .join('\n');

    const waText = `[WA BOT ROGA]\n${
      isAdditional ? 'PESANAN TAMBAHAN' : 'PESANAN BARU'
    }\nTanggal: ${date}\nPemesan / Merek: ${merek}\n\nDaftar Barang:\n${itemSummaryText}\n\nMohon diproses ya Admin!`;

    let resultOrder: CustomerOrder;

    setState((prev) => {
      let updatedOrders: CustomerOrder[];
      if (existingOrder) {
        resultOrder = {
          ...existingOrder,
          items: [...existingOrder.items, ...newOrderItems].sort((a, b) =>
            a.productName.localeCompare(b.productName, 'id')
          ),
          notaSubmitted: false,
        };
        updatedOrders = prev.orders.map((o) => (o.id === existingOrder.id ? resultOrder : o));
      } else {
        const prevUnpaid = prev.orders
          .filter((o) => o.accountId === account.id && o.merek === merek && o.notaSubmitted)
          .sort((a, b) => b.date.localeCompare(a.date))[0];
        let carryBelumTf = 0;
        if (prevUnpaid) {
          const itemsTotal = prevUnpaid.items
            .filter((i) => i.checkedByAdmin)
            .reduce((sum, i) => sum + i.notaBeratKg * i.notaHarga, 0);
          const totalBerat = prevUnpaid.items
            .filter((i) => i.checkedByAdmin)
            .reduce((sum, i) => sum + i.notaBeratKg, 0);
          const komisiBerat = prevUnpaid.komisiBeratKg ?? totalBerat;
          const komisiTotal = komisiBerat * (prevUnpaid.komisiRate || 300);
          const bbTotal = prevUnpaid.bbBeratKg * prevUnpaid.bbHarga;
          const subtotal = itemsTotal + komisiTotal + prevUnpaid.sorongMuat + bbTotal;
          carryBelumTf = Math.max(0, subtotal + prevUnpaid.belumTf - prevUnpaid.transfer);
        }

        resultOrder = {
          id: `ord-${Date.now()}`,
          orderNumber: `ORD-${String(prev.orders.length + 1).padStart(3, '0')}`,
          date,
          accountId: account.id,
          accountName: merek,
          whatsapp: account.whatsapp,
          merek,
          createdAt: nowISO,
          confirmedAt: nowISO,
          items: newOrderItems.sort((a, b) => a.productName.localeCompare(b.productName, 'id')),
          notaSubmitted: false,
          komisiRate: 300,
          sorongMuat: 0,
          bbBeratKg: 0,
          bbHarga: 0,
          belumTf: carryBelumTf,
          transfer: 0,
        };
        updatedOrders = [resultOrder, ...prev.orders];
      }

      const notif: WaNotification = {
        id: `wa-${Date.now()}`,
        timestamp: `${date} ${nowTime}`,
        fromName: merek,
        fromWhatsapp: account.whatsapp,
        merek,
        date,
        isAdditional,
        itemCount: newOrderItems.length,
        messagePreview: waText.replace(/\n/g, ' • '),
        read: false,
      };

      return {
        ...prev,
        orders: updatedOrders,
        cart: prev.cart.filter(
          (c) => !(c.merek === merek && c.isAdditional === isAdditional)
        ),
        notifications: [notif, ...prev.notifications],
      };
    });

    if (state.waWebhookUrl.trim()) {
      fetch(state.waWebhookUrl.trim(), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: state.adminWhatsapp,
          from: account.whatsapp,
          merek,
          message: waText,
        }),
      }).catch(() => {
        // silent fallback
      });
    }

    return { ok: true, order: resultOrder!, waText };
  };

  const adminToggleItemChecked = (orderId: string, itemId: string) => {
    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((ord) => {
        if (ord.id !== orderId) return ord;
        return {
          ...ord,
          items: ord.items.map((item) => {
            if (item.id !== itemId) return item;
            const nextChecked = !item.checkedByAdmin;
            const defaultKg = item.readyKg > 0 ? item.readyKg : item.inputMode === 'kg' ? item.readyAmount : 0;
            return {
              ...item,
              checkedByAdmin: nextChecked,
              checkedByMuat: nextChecked ? item.checkedByMuat : false,
              notaBeratKg: nextChecked && item.notaBeratKg === 0 ? defaultKg : item.notaBeratKg,
            };
          }),
        };
      }),
    }));
  };

  const adminUpdateReadyAmount = (
    orderId: string,
    itemId: string,
    readyAmount: number,
    readyKg?: number
  ) => {
    const clean = Math.max(0, readyAmount);
    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((ord) => {
        if (ord.id !== orderId) return ord;
        return {
          ...ord,
          items: ord.items.map((item) => {
            if (item.id !== itemId) return item;
            const nextKg =
              item.inputMode === 'kg'
                ? clean
                : readyKg !== undefined
                ? Math.max(0, readyKg)
                : item.readyKg;
            return {
              ...item,
              readyAmount: clean,
              readyKg: nextKg,
              notaBeratKg: nextKg > 0 ? nextKg : item.notaBeratKg,
            };
          }),
        };
      }),
    }));
  };

  const muatToggleItemChecked = (orderId: string, itemId: string) => {
    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((ord) => {
        if (ord.id !== orderId) return ord;
        return {
          ...ord,
          items: ord.items.map((item) => {
            if (item.id !== itemId || !item.checkedByAdmin) return item;
            return { ...item, checkedByMuat: !item.checkedByMuat };
          }),
        };
      }),
    }));
  };

  const adminUpdateNotaHeader: AppContextValue['adminUpdateNotaHeader'] = (orderId, patch) => {
    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((ord) => (ord.id === orderId ? { ...ord, ...patch } : ord)),
    }));
  };

  const adminUpdateNotaItem: AppContextValue['adminUpdateNotaItem'] = (orderId, itemId, patch) => {
    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((ord) => {
        if (ord.id !== orderId) return ord;
        return {
          ...ord,
          items: ord.items.map((item) => (item.id === itemId ? { ...item, ...patch } : item)),
        };
      }),
    }));
  };

  const adminSubmitNota = (orderId: string) => {
    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((ord) =>
        ord.id === orderId
          ? { ...ord, notaSubmitted: true, notaSubmittedAt: new Date().toISOString() }
          : ord
      ),
    }));
  };

  const adminCheckAllItems = (orderId: string) => {
    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((ord) => {
        if (ord.id !== orderId) return ord;
        return {
          ...ord,
          items: ord.items.map((item) => {
            const defaultKg =
              item.readyKg > 0
                ? item.readyKg
                : item.inputMode === 'kg'
                ? item.readyAmount
                : 0;
            return {
              ...item,
              checkedByAdmin: true,
              notaBeratKg: item.notaBeratKg > 0 ? item.notaBeratKg : defaultKg,
            };
          }),
        };
      }),
    }));
  };

  const markNotificationRead = (id: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
  };

  const markAllNotificationsRead = () => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  };

  const updateWaSettings = (adminWhatsapp: string, waWebhookUrl: string) => {
    setState((prev) => ({ ...prev, adminWhatsapp, waWebhookUrl }));
  };

  const resetDemoData = () => {
    const fresh: PersistedState = {
      products: INITIAL_PRODUCTS,
      accounts: INITIAL_ACCOUNTS,
      currentAccountId: INITIAL_ACCOUNTS[0].id,
      orders: createInitialOrders(),
      cart: [],
      notifications: createInitialNotifications(),
      adminWhatsapp: '081122334455',
      waWebhookUrl: '',
    };
    setState(fresh);
  };

  return (
    <AppContext.Provider
      value={{
        ...state,
        role,
        setRole,
        adminPage,
        setAdminPage,
        activeNotaOrderId,
        setActiveNotaOrderId,
        openOrderInNota,
        currentAccount,
        setCurrentAccountId,
        addMerekToAccount,
        registerAccount,
        addProduct,
        updateProduct,
        addToCart,
        removeFromCart,
        clearCartForMerek,
        confirmOrder,
        adminToggleItemChecked,
        adminUpdateReadyAmount,
        muatToggleItemChecked,
        adminUpdateNotaHeader,
        adminUpdateNotaItem,
        adminCheckAllItems,
        adminSubmitNota,
        markNotificationRead,
        markAllNotificationsRead,
        updateWaSettings,
        resetDemoData,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
