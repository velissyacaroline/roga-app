import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Bell,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Download,
  Edit3,
  LayoutDashboard,
  MessageCircle,
  PackagePlus,
  Printer,
  Receipt,
  Search,
  Settings,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CategoryType, CustomerOrder, OrderItem, Product } from '../types';
import {
  formatNumber,
  formatOrderAmountBadge,
  formatRupiah,
  formatShortDate,
  getTodayISO,
  parseCurrencyInput,
  parseFlexibleNumber,
} from '../utils/formatters';
import { downloadNotaFile } from '../utils/notaDownload';
import { NotaTable } from '../components/NotaTable';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Tabs, TabsList, TabsTrigger } from '../components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../components/ui/dialog';
import { Checkbox } from '../components/ui/checkbox';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../components/ui/table';
import { cn } from '../lib/utils';

interface AggregatedRow {
  key: string;
  displayName: string;
  productName: string;
  emoji: string;
  cells: Record<string, { order: CustomerOrder; items: OrderItem[] }>;
  totalSummary: string;
  rowStatus: 'Belum' | 'Diproses' | 'Selesai';
}

export const AdminView: React.FC = () => {
  const {
    products,
    addProduct,
    updateProduct,
    orders,
    adminToggleItemChecked,
    adminUpdateReadyAmount,
    adminUpdateNotaHeader,
    adminUpdateNotaItem,
    adminCheckAllItems,
    adminSubmitNota,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    adminWhatsapp,
    waWebhookUrl,
    updateWaSettings,
    adminPage: activePage,
    setAdminPage: setActivePage,
    activeNotaOrderId: selectedNotaOrderId,
    setActiveNotaOrderId: setSelectedNotaOrderId,
  } = useApp();

  // --- PAGE 1: BERANDA ---
  const [etalaseSearch, setEtalaseSearch] = useState('');
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [showProductModal, setShowProductModal] = useState(false);

  const [pName, setPName] = useState('');
  const [pCategory, setPCategory] = useState<CategoryType>('SAYUR');
  const [pEmoji, setPEmoji] = useState('🥬');
  const [pKemasan, setPKemasan] = useState('');
  const [pUkuran, setPUkuran] = useState('');
  const [pUkuranLabel, setPUkuranLabel] = useState<'Ukuran' | 'Jenis'>('Ukuran');
  const [pDefaultQty, setPDefaultQty] = useState('');
  const [pDefaultBeratKg, setPDefaultBeratKg] = useState('');
  const [pDefaultHarga, setPDefaultHarga] = useState('');
  const [pActive, setPActive] = useState(true);

  const [showWaSettings, setShowWaSettings] = useState(false);
  const [waAdminInput, setWaAdminInput] = useState(adminWhatsapp);
  const [waWebhookInput, setWaWebhookInput] = useState(waWebhookUrl);

  // --- PAGE 2: ORDERAN ---
  const availableDates = useMemo(() => {
    const set = new Set<string>(orders.map((o) => o.date));
    set.add(getTodayISO());
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [orders]);

  const [selectedDate, setSelectedDate] = useState<string>(availableDates[0] || getTodayISO());
  const [editingAmountKey, setEditingAmountKey] = useState<string | null>(null);
  const [editingAmountValue, setEditingAmountValue] = useState<string>('');
  const [editingKgValue, setEditingKgValue] = useState<string>('');

  // --- PAGE 3: NOTA ---
  const [notaSubmitSuccess, setNotaSubmitSuccess] = useState(false);

  const goToNotaForOrder = (orderId: string) => {
    setSelectedNotaOrderId(orderId);
    setNotaSubmitSuccess(false);
    setActivePage('NOTA');
  };

  const unreadNotifCount = notifications.filter((n) => !n.read).length;

  const openAddProductModal = () => {
    setEditingProduct(null);
    setPName('');
    setPCategory('SAYUR');
    setPEmoji('🥬');
    setPKemasan('');
    setPUkuran('');
    setPUkuranLabel('Ukuran');
    setPDefaultQty('');
    setPDefaultBeratKg('');
    setPDefaultHarga('');
    setPActive(true);
    setShowProductModal(true);
  };

  const openEditProductModal = (prod: Product) => {
    setEditingProduct(prod);
    setPName(prod.name);
    setPCategory(prod.category);
    setPEmoji(prod.emoji);
    setPKemasan(prod.kemasanOptions.join(', '));
    setPUkuran(prod.ukuranOptions.join(', '));
    setPUkuranLabel(prod.ukuranLabel || 'Ukuran');
    setPDefaultQty(prod.defaultQty ? String(prod.defaultQty) : '');
    setPDefaultBeratKg(prod.defaultBeratKg ? String(prod.defaultBeratKg) : '');
    setPDefaultHarga(prod.defaultHarga ? formatNumber(prod.defaultHarga) : '');
    setPActive(prod.active);
    setShowProductModal(true);
  };

  const handleSaveProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pName.trim()) return;
    const kemasanArr = pKemasan
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const ukuranArr = pUkuran
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const parsedQty = parseFlexibleNumber(pDefaultQty);
    const parsedKg = parseFlexibleNumber(pDefaultBeratKg);
    const parsedHarga = parseCurrencyInput(pDefaultHarga);

    const payload = {
      name: pName.trim(),
      category: pCategory,
      emoji: pEmoji.trim() || '📦',
      kemasanOptions: kemasanArr,
      ukuranOptions: ukuranArr,
      ukuranLabel: pUkuranLabel,
      defaultQty: parsedQty > 0 ? parsedQty : undefined,
      defaultBeratKg: parsedKg > 0 ? parsedKg : undefined,
      defaultHarga: parsedHarga > 0 ? parsedHarga : undefined,
      active: pActive,
    };

    if (editingProduct) {
      updateProduct({ ...editingProduct, ...payload });
    } else {
      addProduct(payload);
    }
    setShowProductModal(false);
  };

  const filteredEtalase = useMemo(() => {
    const q = etalaseSearch.trim().toLowerCase();
    return products
      .filter((p) => (q ? p.name.toLowerCase().includes(q) : true))
      .sort((a, b) => {
        if (a.category !== b.category) return a.category === 'BUAH' ? -1 : 1;
        return a.name.localeCompare(b.name, 'id');
      });
  }, [products, etalaseSearch]);

  const ordersOnDate = useMemo(
    () =>
      orders
        .filter((o) => o.date === selectedDate)
        .sort((a, b) => a.merek.localeCompare(b.merek, 'id')),
    [orders, selectedDate]
  );

  const matrixColumns = useMemo(() => {
    const cols: Array<{
      colKey: string;
      order: CustomerOrder;
      isAdditional: boolean;
      label: string;
    }> = [];
    for (const ord of ordersOnDate) {
      const hasMain = ord.items.some((i) => !i.isAdditional);
      const hasAdd = ord.items.some((i) => i.isAdditional);
      if (hasMain || !hasAdd) {
        cols.push({
          colKey: `${ord.id}__main`,
          order: ord,
          isAdditional: false,
          label: ord.merek,
        });
      }
      if (hasAdd) {
        cols.push({
          colKey: `${ord.id}__add`,
          order: ord,
          isAdditional: true,
          label: `${ord.merek} (Tambahan)`,
        });
      }
    }
    return cols;
  }, [ordersOnDate]);

  const aggregatedRows = useMemo((): AggregatedRow[] => {
    const map = new Map<string, AggregatedRow>();

    for (const col of matrixColumns) {
      const items = col.order.items.filter((i) => i.isAdditional === col.isAdditional);
      for (const item of items) {
        const specParts = [item.productName, item.ukuran, item.kemasan].filter(Boolean);
        const key = specParts.join(' | ');
        if (!map.has(key)) {
          const displayName = [
            item.productName,
            item.ukuran ? `(${item.ukuran})` : '',
            item.kemasan ? `- ${item.kemasan}` : '',
          ]
            .filter(Boolean)
            .join(' ');
          map.set(key, {
            key,
            displayName,
            productName: item.productName,
            emoji: item.emoji,
            cells: {},
            totalSummary: '',
            rowStatus: 'Belum',
          });
        }
        const row = map.get(key)!;
        if (!row.cells[col.colKey]) {
          row.cells[col.colKey] = { order: col.order, items: [] };
        }
        row.cells[col.colKey].items.push(item);
      }
    }

    const rows = Array.from(map.values()).sort((a, b) =>
      a.displayName.localeCompare(b.displayName, 'id')
    );

    for (const row of rows) {
      let totalKg = 0;
      let totalUnit = 0;
      let unitLabel = '';
      let allItemsCount = 0;
      let adminCheckedCount = 0;
      let muatCheckedCount = 0;

      for (const cell of Object.values(row.cells)) {
        for (const it of cell.items) {
          allItemsCount++;
          if (it.checkedByAdmin) adminCheckedCount++;
          if (it.checkedByMuat) muatCheckedCount++;
          if (it.inputMode === 'kg') {
            totalKg += it.readyAmount;
          } else {
            totalUnit += it.readyAmount;
            unitLabel = it.kemasan || 'unit';
          }
        }
      }

      const parts: string[] = [];
      if (totalUnit > 0) parts.push(`${formatNumber(totalUnit)} ${unitLabel}`);
      if (totalKg > 0) parts.push(`${formatNumber(totalKg)} kg`);
      row.totalSummary = parts.join(' + ') || '0';

      if (allItemsCount > 0 && muatCheckedCount === allItemsCount) {
        row.rowStatus = 'Selesai';
      } else if (adminCheckedCount > 0 || muatCheckedCount > 0) {
        row.rowStatus = 'Diproses';
      } else {
        row.rowStatus = 'Belum';
      }
    }

    return rows;
  }, [matrixColumns]);

  const activeNotaOrder =
    orders.find((o) => o.id === selectedNotaOrderId) || orders[0] || null;

  return (
    <div className="space-y-5 pb-12">
      {/* Admin Top Navigation Card */}
      <Card className="no-print">
        <CardContent className="flex flex-wrap items-center justify-between gap-3 p-3.5">
          <Tabs
            value={activePage}
            onValueChange={(v) => setActivePage(v as 'BERANDA' | 'ORDERAN' | 'NOTA')}
          >
            <TabsList className="flex-wrap">
              <TabsTrigger value="BERANDA">
                <LayoutDashboard className="h-3.5 w-3.5" />
                Beranda &amp; Etalase
                {unreadNotifCount > 0 && (
                  <span className="rounded-full bg-rose-500 px-1.5 py-0.2 text-[10px] font-bold text-white">
                    {unreadNotifCount}
                  </span>
                )}
              </TabsTrigger>
              <TabsTrigger value="ORDERAN">
                <ClipboardCheck className="h-3.5 w-3.5" />
                Orderan
              </TabsTrigger>
              <TabsTrigger value="NOTA">
                <Receipt className="h-3.5 w-3.5" />
                Nota
              </TabsTrigger>
            </TabsList>
          </Tabs>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setWaAdminInput(adminWhatsapp);
              setWaWebhookInput(waWebhookUrl);
              setShowWaSettings(true);
            }}
          >
            <Settings className="h-3.5 w-3.5" />
            Pengaturan WA Bot
          </Button>
        </CardContent>
      </Card>

      {/* PAGE 1: BERANDA */}
      {activePage === 'BERANDA' && (
        <div className="space-y-5">
          {/* KPI Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="pb-2">
                <CardDescription className="uppercase tracking-wide font-semibold">
                  Etalase Aktif
                </CardDescription>
                <CardTitle className="text-2xl font-extrabold">
                  {products.filter((p) => p.active).length}{' '}
                  <span className="text-xs font-medium text-muted-foreground">
                    / {products.length} item
                  </span>
                </CardTitle>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription className="uppercase tracking-wide font-semibold">
                  Total Order Masuk
                </CardDescription>
                <CardTitle className="text-2xl font-extrabold text-primary">
                  {orders.length} Merek
                </CardTitle>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription className="uppercase tracking-wide font-semibold">
                  Nota Belum Submit
                </CardDescription>
                <CardTitle className="text-2xl font-extrabold text-amber-600">
                  {orders.filter((o) => !o.notaSubmitted).length}
                </CardTitle>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription className="uppercase tracking-wide font-semibold">
                  Notifikasi WA
                </CardDescription>
                <CardTitle className="text-2xl font-extrabold text-sky-700">
                  {unreadNotifCount}{' '}
                  <span className="text-xs font-medium text-muted-foreground">baru</span>
                </CardTitle>
              </CardHeader>
            </Card>
          </div>

          {/* WA Bot Inbox */}
          <Card>
            <CardHeader className="flex-row flex-wrap items-center justify-between gap-2 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="rounded-lg bg-secondary p-2 text-primary">
                  <Bell className="h-4 w-4" />
                </div>
                <div>
                  <CardTitle className="text-sm">Inbox Notifikasi WA Bot</CardTitle>
                  <CardDescription>
                    Masuk otomatis saat user selesai membuat pesanan.
                  </CardDescription>
                </div>
              </div>
              {unreadNotifCount > 0 && (
                <Button type="button" variant="secondary" size="sm" onClick={markAllNotificationsRead}>
                  Tandai Dibaca
                </Button>
              )}
            </CardHeader>
            <CardContent className="space-y-2">
              {notifications.length === 0 ? (
                <div className="rounded-lg border border-dashed border-border bg-slate-50/70 p-6 text-center text-xs text-muted-foreground">
                  Belum ada notifikasi pesanan masuk.
                </div>
              ) : (
                notifications.slice(0, 5).map((notif) => (
                  <div
                    key={notif.id}
                    onClick={() => markNotificationRead(notif.id)}
                    className={cn(
                      'cursor-pointer rounded-lg border p-3 transition',
                      notif.read
                        ? 'border-border bg-slate-50/50'
                        : 'border-emerald-300 bg-secondary/40'
                    )}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <MessageCircle className="h-3.5 w-3.5 text-primary" />
                        <span className="text-xs font-bold text-slate-900">{notif.fromName}</span>
                        <Badge variant="outline">{notif.merek}</Badge>
                        {notif.isAdditional && <Badge variant="warning">Tambahan</Badge>}
                        {!notif.read && <Badge variant="destructive">Baru</Badge>}
                      </div>
                      <span className="text-[11px] text-muted-foreground">{notif.timestamp}</span>
                    </div>
                    <p className="mt-1.5 text-xs text-slate-700">{notif.messagePreview}</p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          {/* Kelola Etalase */}
          <Card>
            <CardHeader className="flex-row flex-wrap items-center justify-between gap-3 pb-4">
              <div>
                <CardTitle>Kelola Etalase Buah &amp; Sayur</CardTitle>
                <CardDescription>
                  Tambah atau edit barang beserta jumlah, berat (kg), dan harga default. Otomatis
                  terurut abjad.
                </CardDescription>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    type="text"
                    value={etalaseSearch}
                    onChange={(e) => setEtalaseSearch(e.target.value)}
                    placeholder="Cari etalase..."
                    className="h-8 w-48 pl-8 text-xs"
                  />
                </div>
                <Button type="button" size="sm" onClick={openAddProductModal}>
                  <PackagePlus className="h-3.5 w-3.5" />
                  Tambah Barang
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <Table className="min-w-[780px]">
                <TableHeader>
                  <TableRow>
                    <TableHead>Barang (A–Z)</TableHead>
                    <TableHead>Kategori</TableHead>
                    <TableHead>Kemasan / Satuan</TableHead>
                    <TableHead>Ukuran / Jenis</TableHead>
                    <TableHead>Jumlah &amp; Berat</TableHead>
                    <TableHead className="text-right">Harga / Kg</TableHead>
                    <TableHead className="text-center">Status</TableHead>
                    <TableHead className="text-right">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredEtalase.map((prod) => (
                    <TableRow key={prod.id}>
                      <TableCell className="font-bold text-slate-900">
                        <span className="mr-2">{prod.emoji}</span>
                        {prod.name}
                      </TableCell>
                      <TableCell>
                        <Badge variant={prod.category === 'BUAH' ? 'warning' : 'success'}>
                          {prod.category}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs">
                        {prod.kemasanOptions.length > 0 ? (
                          prod.kemasanOptions.join(', ')
                        ) : (
                          <span className="font-medium text-sky-700">Item / Kg</span>
                        )}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {prod.ukuranOptions.length > 0
                          ? `${prod.ukuranLabel || 'Ukuran'}: ${prod.ukuranOptions.join(', ')}`
                          : '-'}
                      </TableCell>
                      <TableCell className="text-xs font-semibold">
                        {prod.defaultQty || prod.defaultBeratKg ? (
                          <span>
                            {prod.defaultQty
                              ? `${formatNumber(prod.defaultQty)} ${prod.kemasanOptions[0] || 'item'}`
                              : ''}
                            {prod.defaultQty && prod.defaultBeratKg ? ' • ' : ''}
                            {prod.defaultBeratKg ? `${formatNumber(prod.defaultBeratKg)} kg` : ''}
                          </span>
                        ) : (
                          <span className="font-normal text-muted-foreground">Bebas isi user</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right text-xs font-bold text-primary">
                        {prod.defaultHarga ? formatRupiah(prod.defaultHarga) : '-'}
                      </TableCell>
                      <TableCell className="text-center">
                        <button
                          type="button"
                          onClick={() => updateProduct({ ...prod, active: !prod.active })}
                          className="cursor-pointer"
                        >
                          <Badge variant={prod.active ? 'success' : 'outline'}>
                            {prod.active ? 'Aktif' : 'Nonaktif'}
                          </Badge>
                        </button>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-7 px-2.5 text-xs"
                          onClick={() => openEditProductModal(prod)}
                        >
                          <Edit3 className="h-3 w-3" />
                          Edit
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>
      )}

      {/* PAGE 2: ORDERAN */}
      {activePage === 'ORDERAN' && (
        <div className="space-y-4">
          <Card>
            <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div>
                <h2 className="text-base font-extrabold text-slate-900">
                  Rekap Orderan &amp; Ceklis Belanja
                </h2>
                <p className="text-xs text-muted-foreground">
                  Ceklis barang yang sudah dibelanjakan (*ada) agar menu ceklis muncul di Muat
                  Barang.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Label htmlFor="order-date" className="text-xs">
                  Tanggal:
                </Label>
                <select
                  id="order-date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="h-9 rounded-lg border border-input bg-white px-3 text-xs font-bold text-slate-900 focus:border-primary focus:outline-none"
                >
                  {availableDates.map((d) => (
                    <option key={d} value={d}>
                      {formatShortDate(d)} ({d})
                    </option>
                  ))}
                </select>

                {ordersOnDate.length > 0 && (
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => goToNotaForOrder(ordersOnDate[0].id)}
                  >
                    Lanjut ke Nota
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>

          {ordersOnDate.length > 0 && (
            <Card className="border-emerald-200 bg-secondary/40">
              <CardContent className="flex flex-wrap items-center justify-between gap-3 p-3.5">
                <span className="text-xs font-semibold text-secondary-foreground">
                  Buka Nota langsung per Merek:
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {ordersOnDate.map((ord) => (
                    <Button
                      key={ord.id}
                      type="button"
                      variant="outline"
                      size="sm"
                      className="bg-white"
                      onClick={() => goToNotaForOrder(ord.id)}
                    >
                      Nota {ord.merek} ({ord.items.filter((i) => i.checkedByAdmin).length}/
                      {ord.items.length})
                      <ArrowRight className="h-3 w-3" />
                    </Button>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {matrixColumns.length === 0 ? (
            <Card className="border-dashed">
              <CardContent className="p-12 text-center text-sm text-muted-foreground">
                Belum ada orderan pada tanggal {formatShortDate(selectedDate)}.
              </CardContent>
            </Card>
          ) : (
            <Card className="overflow-hidden">
              <div className="overflow-x-auto custom-scrollbar">
                <table className="w-full border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-emerald-800 bg-emerald-950 text-white">
                      <th
                        rowSpan={2}
                        className="sticky left-0 z-20 min-w-[210px] border-r border-emerald-800 bg-emerald-950 px-4 py-3 text-left text-xs font-bold uppercase tracking-wider shadow-[4px_0_8px_-4px_rgba(0,0,0,0.25)]"
                      >
                        <div className="text-emerald-300">{formatShortDate(selectedDate)}</div>
                        <div className="mt-0.5">Nama Barang (A–Z)</div>
                      </th>
                      {matrixColumns.map((col) => (
                        <th
                          key={col.colKey}
                          colSpan={2}
                          className={cn(
                            'min-w-[230px] border-r border-emerald-800 px-3 py-2.5 text-center text-xs font-bold uppercase tracking-wider',
                            col.isAdditional && 'bg-amber-800 text-amber-100'
                          )}
                        >
                          {col.label}
                        </th>
                      ))}
                      <th
                        rowSpan={2}
                        className="min-w-[140px] border-l border-emerald-800 bg-emerald-900 px-4 py-3 text-center text-xs font-bold uppercase tracking-wider"
                      >
                        Total Kebutuhan
                      </th>
                      <th
                        rowSpan={2}
                        className="min-w-[100px] border-l border-emerald-800 bg-emerald-900 px-3 py-3 text-center text-xs font-bold uppercase tracking-wider"
                      >
                        Status
                      </th>
                    </tr>
                    <tr className="border-b border-border bg-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                      {matrixColumns.map((col) => (
                        <React.Fragment key={`${col.colKey}-sub`}>
                          <th className="border-r border-border px-3 py-2 text-left">
                            Jumlah (Ceklis + Edit)
                          </th>
                          <th className="border-r border-slate-300 px-3 py-2 text-center">
                            Status Muat
                          </th>
                        </React.Fragment>
                      ))}
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-border">
                    {aggregatedRows.map((row) => (
                      <tr key={row.key} className="group hover:bg-emerald-50/30">
                        <td className="sticky left-0 z-10 border-r border-border bg-white px-4 py-3 font-bold text-slate-900 shadow-[4px_0_8px_-4px_rgba(0,0,0,0.06)] group-hover:bg-emerald-50/50">
                          <div className="flex items-center gap-2">
                            <span>{row.emoji}</span>
                            <span>{row.displayName}</span>
                          </div>
                        </td>

                        {matrixColumns.map((col) => {
                          const cell = row.cells[col.colKey];
                          if (!cell || cell.items.length === 0) {
                            return (
                              <React.Fragment key={`${row.key}-${col.colKey}`}>
                                <td className="border-r border-slate-100 bg-slate-50/40 px-3 py-3 text-center text-slate-300">
                                  -
                                </td>
                                <td className="border-r border-border bg-slate-50/40 px-3 py-3 text-center text-slate-300">
                                  -
                                </td>
                              </React.Fragment>
                            );
                          }

                          return (
                            <React.Fragment key={`${row.key}-${col.colKey}`}>
                              <td className="border-r border-border px-3 py-2.5">
                                <div className="space-y-1.5">
                                  {cell.items.map((item) => {
                                    const editKey = `${col.order.id}__${item.id}`;
                                    const isEditingThis = editingAmountKey === editKey;
                                    const isChanged = item.readyAmount !== item.orderedAmount;

                                    return (
                                      <div
                                        key={item.id}
                                        className="flex items-center justify-between gap-2"
                                      >
                                        <div className="flex items-center gap-2">
                                          <Checkbox
                                            checked={item.checkedByAdmin}
                                            onCheckedChange={() =>
                                              adminToggleItemChecked(col.order.id, item.id)
                                            }
                                          />
                                          {isEditingThis ? (
                                            <div className="flex flex-wrap items-center gap-1">
                                              <Input
                                                type="number"
                                                min={0}
                                                value={editingAmountValue}
                                                onChange={(e) =>
                                                  setEditingAmountValue(e.target.value)
                                                }
                                                className="h-7 w-14 px-1.5 text-xs font-bold"
                                                autoFocus
                                              />
                                              {item.inputMode === 'unit' && (
                                                <Input
                                                  type="number"
                                                  min={0}
                                                  value={editingKgValue}
                                                  onChange={(e) =>
                                                    setEditingKgValue(e.target.value)
                                                  }
                                                  placeholder="kg"
                                                  className="h-7 w-14 px-1.5 text-xs font-bold"
                                                />
                                              )}
                                              <Button
                                                type="button"
                                                size="icon-sm"
                                                className="h-7 w-7"
                                                onClick={() => {
                                                  adminUpdateReadyAmount(
                                                    col.order.id,
                                                    item.id,
                                                    parseFloat(editingAmountValue) || 0,
                                                    item.inputMode === 'unit'
                                                      ? parseFloat(editingKgValue) || 0
                                                      : undefined
                                                  );
                                                  setEditingAmountKey(null);
                                                }}
                                              >
                                                <Check className="h-3.5 w-3.5" />
                                              </Button>
                                              <Button
                                                type="button"
                                                variant="outline"
                                                size="icon-sm"
                                                className="h-7 w-7"
                                                onClick={() => setEditingAmountKey(null)}
                                              >
                                                <X className="h-3.5 w-3.5" />
                                              </Button>
                                            </div>
                                          ) : (
                                            <span
                                              className={cn(
                                                'text-xs font-bold',
                                                item.checkedByAdmin
                                                  ? 'text-primary'
                                                  : 'text-slate-800'
                                              )}
                                            >
                                              {formatOrderAmountBadge(item, true, false)}
                                              {isChanged && (
                                                <span className="ml-1 text-[10px] font-medium text-amber-700 line-through">
                                                  ({formatOrderAmountBadge(item, false, false)})
                                                </span>
                                              )}
                                            </span>
                                          )}
                                        </div>

                                        {!isEditingThis && (
                                          <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon-sm"
                                            className="h-7 w-7 text-muted-foreground"
                                            onClick={() => {
                                              setEditingAmountKey(editKey);
                                              setEditingAmountValue(String(item.readyAmount));
                                              setEditingKgValue(String(item.readyKg || 0));
                                            }}
                                          >
                                            <Edit3 className="h-3.5 w-3.5" />
                                          </Button>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              </td>

                              <td className="border-r border-slate-300 px-3 py-2.5 text-center">
                                <div className="space-y-1">
                                  {cell.items.map((item) => (
                                    <div key={item.id}>
                                      {item.checkedByMuat ? (
                                        <Badge variant="success">selesai</Badge>
                                      ) : item.checkedByAdmin ? (
                                        <Badge variant="warning">ada (siap muat)</Badge>
                                      ) : (
                                        <span className="text-xs text-muted-foreground">
                                          belum belanja
                                        </span>
                                      )}
                                    </div>
                                  ))}
                                </div>
                              </td>
                            </React.Fragment>
                          );
                        })}

                        <td className="border-l border-border bg-secondary/40 px-4 py-3 text-center text-xs font-extrabold text-emerald-950">
                          {row.totalSummary}
                        </td>

                        <td className="border-l border-border px-3 py-3 text-center">
                          <Badge
                            variant={
                              row.rowStatus === 'Selesai'
                                ? 'success'
                                : row.rowStatus === 'Diproses'
                                ? 'warning'
                                : 'outline'
                            }
                          >
                            {row.rowStatus}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}
        </div>
      )}

      {/* PAGE 3: NOTA */}
      {activePage === 'NOTA' && (
        <div className="space-y-4">
          <Card className="no-print">
            <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div>
                <h2 className="text-base font-extrabold text-slate-900">Input &amp; Submit Nota</h2>
                <p className="text-xs text-muted-foreground">
                  Pilih Merek/Orderan, periksa berat &amp; harga, lalu submit atau cetak/download.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <Label htmlFor="nota-select">Orderan:</Label>
                <select
                  id="nota-select"
                  value={activeNotaOrder?.id || ''}
                  onChange={(e) => {
                    setSelectedNotaOrderId(e.target.value);
                    setNotaSubmitSuccess(false);
                  }}
                  className="h-9 rounded-lg border border-input bg-white px-3 text-xs font-bold text-slate-900 focus:border-primary focus:outline-none"
                >
                  {orders.map((ord) => (
                    <option key={ord.id} value={ord.id}>
                      {formatShortDate(ord.date)} — {ord.merek}{' '}
                      {ord.notaSubmitted ? '✓ Terkirim' : '• Draft'}
                    </option>
                  ))}
                </select>
              </div>
            </CardContent>
          </Card>

          {notaSubmitSuccess && activeNotaOrder && (
            <Card className="no-print border-emerald-300 bg-secondary/60">
              <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div className="flex items-center gap-2 text-sm font-bold text-emerald-950">
                  <CheckCircle2 className="h-5 w-5 text-primary" />
                  Nota terkirim ke akun User! Siap cetak atau download.
                </div>
                <div className="flex items-center gap-2">
                  <Button type="button" variant="outline" size="sm" onClick={() => window.print()}>
                    <Printer className="h-3.5 w-3.5" />
                    Print / PDF
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => downloadNotaFile(activeNotaOrder)}
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download Nota
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => setNotaSubmitSuccess(false)}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {activeNotaOrder ? (
            <NotaTable
              order={activeNotaOrder}
              mode="admin"
              onUpdateHeader={(patch) => adminUpdateNotaHeader(activeNotaOrder.id, patch)}
              onUpdateItem={(itemId, patch) =>
                adminUpdateNotaItem(activeNotaOrder.id, itemId, patch)
              }
              onCheckAllItems={() => adminCheckAllItems(activeNotaOrder.id)}
              onSubmitNota={() => {
                adminSubmitNota(activeNotaOrder.id);
                setNotaSubmitSuccess(true);
              }}
            />
          ) : (
            <Card className="border-dashed">
              <CardContent className="p-12 text-center text-sm text-muted-foreground">
                Belum ada orderan untuk dibuatkan Nota.
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* Radix Dialog: Add / Edit Product */}
      <Dialog open={showProductModal} onOpenChange={setShowProductModal}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editingProduct ? 'Edit Barang Etalase' : 'Tambah Barang Etalase'}
            </DialogTitle>
            <DialogDescription>
              Atur detail barang, kemasan, dan nilai default jumlah, berat, serta harga.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveProduct} className="mt-3 space-y-3.5">
            <div className="grid grid-cols-4 gap-3">
              <div className="col-span-3 space-y-1">
                <Label>Nama Barang</Label>
                <Input
                  required
                  value={pName}
                  onChange={(e) => setPName(e.target.value)}
                  placeholder="Misal: Mangga / Kol"
                />
              </div>
              <div className="space-y-1">
                <Label>Emoji</Label>
                <Input
                  value={pEmoji}
                  onChange={(e) => setPEmoji(e.target.value)}
                  className="text-center text-lg"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Kategori</Label>
                <select
                  value={pCategory}
                  onChange={(e) => setPCategory(e.target.value as CategoryType)}
                  className="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm font-semibold"
                >
                  <option value="BUAH">1. BUAH</option>
                  <option value="SAYUR">2. SAYUR</option>
                </select>
              </div>
              <div className="space-y-1">
                <Label>Label Varian</Label>
                <select
                  value={pUkuranLabel}
                  onChange={(e) => setPUkuranLabel(e.target.value as 'Ukuran' | 'Jenis')}
                  className="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm font-semibold"
                >
                  <option value="Ukuran">Ukuran</option>
                  <option value="Jenis">Jenis</option>
                </select>
              </div>
            </div>

            <div className="space-y-1">
              <Label>Opsi Kemasan (pisah koma, kosongkan untuk Item/Kg)</Label>
              <Input
                value={pKemasan}
                onChange={(e) => setPKemasan(e.target.value)}
                placeholder="Contoh: Keranjang, 20kg/bal"
              />
            </div>

            <div className="space-y-1">
              <Label>Opsi {pUkuranLabel} (pisah koma, opsional)</Label>
              <Input
                value={pUkuran}
                onChange={(e) => setPUkuran(e.target.value)}
                placeholder="Contoh: Super, Sedang, Kecil"
              />
            </div>

            <div className="rounded-xl border border-emerald-200 bg-secondary/40 p-3">
              <p className="text-xs font-bold text-secondary-foreground">
                Default Jumlah, Berat &amp; Harga (Opsional)
              </p>
              <div className="mt-2 grid grid-cols-3 gap-2.5">
                <div className="space-y-1">
                  <Label className="text-[11px]">Jumlah / Item</Label>
                  <Input
                    inputMode="decimal"
                    value={pDefaultQty}
                    onChange={(e) => setPDefaultQty(e.target.value)}
                    placeholder="1"
                    className="bg-white"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-[11px]">Berat / Kg</Label>
                  <Input
                    inputMode="decimal"
                    value={pDefaultBeratKg}
                    onChange={(e) => setPDefaultBeratKg(e.target.value)}
                    placeholder="20"
                    className="bg-white"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-[11px]">Harga / Kg</Label>
                  <Input
                    inputMode="numeric"
                    value={pDefaultHarga}
                    onChange={(e) => setPDefaultHarga(e.target.value)}
                    placeholder="5,000"
                    className="bg-white"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <Checkbox
                id="p-active"
                checked={pActive}
                onCheckedChange={(checked) => setPActive(Boolean(checked))}
              />
              <Label htmlFor="p-active" className="cursor-pointer">
                Tampilkan di Etalase User
              </Label>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setShowProductModal(false)}>
                Batal
              </Button>
              <Button type="submit">Simpan Barang</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Radix Dialog: WA Bot Settings */}
      <Dialog open={showWaSettings} onOpenChange={setShowWaSettings}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Pengaturan WA Bot Admin</DialogTitle>
            <DialogDescription>
              Nomor WhatsApp Admin tujuan notifikasi pesanan &amp; Webhook opsional.
            </DialogDescription>
          </DialogHeader>
          <div className="mt-3 space-y-3">
            <div className="space-y-1">
              <Label>No. WhatsApp Admin</Label>
              <Input value={waAdminInput} onChange={(e) => setWaAdminInput(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Webhook URL WA Bot (Opsional)</Label>
              <Input
                type="url"
                value={waWebhookInput}
                onChange={(e) => setWaWebhookInput(e.target.value)}
                placeholder="https://api.whatsapp-gateway.example/send"
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setShowWaSettings(false)}>
              Batal
            </Button>
            <Button
              type="button"
              onClick={() => {
                updateWaSettings(waAdminInput, waWebhookInput);
                setShowWaSettings(false);
              }}
            >
              Simpan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
