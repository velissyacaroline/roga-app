import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  ClipboardList,
  MessageCircle,
  Plus,
  Search,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  Store,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CategoryType, Product } from '../types';
import {
  formatNumber,
  formatRupiah,
  generateKgQtyOptions,
  getTodayISO,
  parseCurrencyInput,
  parseFlexibleNumber,
} from '../utils/formatters';
import { NotaTable } from '../components/NotaTable';
import { Button } from '../components/ui/button';
import { Card, CardContent } from '../components/ui/card';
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
import { Separator } from '../components/ui/separator';
import { cn } from '../lib/utils';

interface ProductCardProps {
  product: Product;
  onAdd: (payload: {
    product: Product;
    kemasan: string | null;
    ukuran: string | null;
    inputMode: 'unit' | 'kg';
    amount: number;
    kgAmount: number;
    pricePerKg: number;
    kgQtyLabel: string | null;
    kgQtyCount: number | null;
  }) => void;
}

function parseKemasanKg(kemasan: string | null): number | null {
  if (!kemasan) return null;
  const match = kemasan.match(/(\d+)\s*kg/i);
  return match ? parseInt(match[1], 10) : null;
}

const ProductCard: React.FC<ProductCardProps> = ({ product, onAdd }) => {
  const [selectedKemasan, setSelectedKemasan] = useState<string | null>(
    product.kemasanOptions[0] ?? null
  );
  const [selectedUkuran, setSelectedUkuran] = useState<string | null>(
    product.ukuranOptions[0] ?? null
  );
  const [amountInput, setAmountInput] = useState<string>(
    product.defaultQty ? String(product.defaultQty) : ''
  );
  const [unitKgInput, setUnitKgInput] = useState<string>(
    product.defaultBeratKg ? String(product.defaultBeratKg) : ''
  );
  const [perItemKgInputs, setPerItemKgInputs] = useState<string[]>(() => {
    const initialQty = product.defaultQty ? Math.floor(product.defaultQty) : 0;
    if (initialQty >= 1 && initialQty <= 30) {
      return Array.from({ length: initialQty }, () =>
        product.defaultBeratKg ? String(product.defaultBeratKg) : ''
      );
    }
    return [];
  });
  const [priceInput, setPriceInput] = useState<string>(
    product.defaultHarga ? formatNumber(product.defaultHarga) : ''
  );
  const [selectedKgOptIdx, setSelectedKgOptIdx] = useState<number>(0);
  const [justAdded, setJustAdded] = useState(false);

  const isKgMode = product.kemasanOptions.length === 0;
  const numericAmount = parseFlexibleNumber(amountInput);
  const integerAmount = Math.floor(numericAmount);
  const usePerItemBoxes =
    integerAmount >= 1 && integerAmount <= 30 && Math.abs(numericAmount - integerAmount) < 0.001;

  const numericUnitKg = parseFlexibleNumber(unitKgInput);
  const numericPrice = parseCurrencyInput(priceInput);

  const perItemNumericKgs = useMemo(
    () =>
      usePerItemBoxes
        ? Array.from({ length: integerAmount }, (_, idx) =>
            parseFlexibleNumber(perItemKgInputs[idx] || '')
          )
        : [],
    [usePerItemBoxes, integerAmount, perItemKgInputs]
  );

  const effectiveKg = useMemo(() => {
    if (usePerItemBoxes) {
      const sum = perItemNumericKgs.reduce((acc, w) => acc + w, 0);
      return Math.round(sum * 100) / 100;
    }
    if (numericAmount > 0) {
      return Math.round(numericAmount * numericUnitKg * 100) / 100;
    }
    return numericUnitKg;
  }, [usePerItemBoxes, perItemNumericKgs, numericAmount, numericUnitKg]);

  const estimatedSubtotal = effectiveKg * numericPrice;

  const kgOptions = useMemo(
    () => (isKgMode && numericAmount <= 0 && effectiveKg > 0 ? generateKgQtyOptions(effectiveKg) : []),
    [isKgMode, numericAmount, effectiveKg]
  );

  const safeOptIdx = selectedKgOptIdx < kgOptions.length ? selectedKgOptIdx : 0;
  const chosenKgOpt = kgOptions[safeOptIdx] ?? null;

  const kemasanKgPresets = useMemo(() => {
    const fixedPerUnit = parseKemasanKg(selectedKemasan);
    const baseWeights = fixedPerUnit ? [fixedPerUnit, 5, 10, 20, 25, 30] : [5, 10, 20, 25, 30];
    return Array.from(new Set(baseWeights)).map((perUnit) => ({
      label: `${perUnit} kg`,
      perUnitKg: perUnit,
    }));
  }, [selectedKemasan]);

  const canAdd = usePerItemBoxes
    ? effectiveKg > 0
    : isKgMode
    ? effectiveKg > 0 || numericAmount > 0
    : numericAmount > 0 && effectiveKg > 0;

  const syncPerItemLength = (qtyVal: number, defaultFill?: string) => {
    const count = Math.floor(qtyVal);
    if (count >= 1 && count <= 30 && Math.abs(qtyVal - count) < 0.001) {
      setPerItemKgInputs((prev) =>
        Array.from({ length: count }, (_, idx) => {
          if (prev[idx] !== undefined && prev[idx] !== '') return prev[idx];
          if (defaultFill !== undefined) return defaultFill;
          return product.defaultBeratKg ? String(product.defaultBeratKg) : '';
        })
      );
    }
  };

  const handleAmountChange = (val: string) => {
    setAmountInput(val);
    const qty = parseFlexibleNumber(val);
    const fixedPerUnit = parseKemasanKg(selectedKemasan);
    const autoFill = fixedPerUnit ? String(fixedPerUnit) : undefined;
    if (qty > 0 && fixedPerUnit && !unitKgInput) {
      setUnitKgInput(String(fixedPerUnit));
    }
    syncPerItemLength(qty, autoFill);
  };

  const handleKemasanChange = (km: string) => {
    setSelectedKemasan(km);
    const fixedPerUnit = parseKemasanKg(km);
    if (fixedPerUnit) {
      const str = String(fixedPerUnit);
      setUnitKgInput(str);
      if (usePerItemBoxes) {
        setPerItemKgInputs(Array.from({ length: integerAmount }, () => str));
      }
    }
  };

  const handlePresetClick = (perUnitKg: number) => {
    const str = String(perUnitKg);
    setUnitKgInput(str);
    setSelectedKgOptIdx(0);
    if (usePerItemBoxes) {
      setPerItemKgInputs(Array.from({ length: integerAmount }, () => str));
    }
  };

  const handlePerItemKgChange = (index: number, val: string) => {
    setPerItemKgInputs((prev) => {
      const next = Array.from({ length: integerAmount }, (_, idx) => prev[idx] ?? '');
      next[index] = val;
      return next;
    });
  };

  const handleAddClick = () => {
    if (!canAdd) return;

    const useUnitMode = !isKgMode || numericAmount > 0;
    const finalUnitLabel = !isKgMode ? selectedKemasan : numericAmount > 0 ? 'Item' : null;
    const finalAmount = useUnitMode
      ? numericAmount > 0
        ? numericAmount
        : 1
      : effectiveKg;

    onAdd({
      product,
      kemasan: finalUnitLabel,
      ukuran: product.ukuranOptions.length > 0 ? selectedUkuran : null,
      inputMode: useUnitMode ? 'unit' : 'kg',
      amount: finalAmount,
      kgAmount: effectiveKg > 0 ? effectiveKg : finalAmount,
      pricePerKg: numericPrice,
      kgQtyLabel: isKgMode && !useUnitMode && chosenKgOpt ? chosenKgOpt.label : null,
      kgQtyCount: isKgMode && !useUnitMode && chosenKgOpt ? chosenKgOpt.qty : null,
    });

    const resetQty = product.defaultQty ? String(product.defaultQty) : '';
    const resetKg = product.defaultBeratKg ? String(product.defaultBeratKg) : '';
    setAmountInput(resetQty);
    setUnitKgInput(resetKg);
    setPerItemKgInputs(
      product.defaultQty && product.defaultQty >= 1 && product.defaultQty <= 30
        ? Array.from({ length: Math.floor(product.defaultQty) }, () => resetKg)
        : []
    );
    setPriceInput(product.defaultHarga ? formatNumber(product.defaultHarga) : '');
    setSelectedKgOptIdx(0);
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1000);
  };

  const unitName = selectedKemasan || 'Item';

  return (
    <Card className="flex flex-col justify-between transition-all hover:border-emerald-400/70 hover:shadow-md">
      <CardContent className="flex flex-1 flex-col justify-between p-4">
        {/* Header */}
        <div>
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-xl">
                {product.emoji}
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 leading-tight">{product.name}</h3>
                <p className="mt-0.5 text-[11px] font-medium text-muted-foreground">
                  {product.category === 'BUAH' ? 'Buah' : 'Sayur'} •{' '}
                  {isKgMode ? 'Item / Kg' : product.kemasanOptions.join(' / ')}
                </p>
              </div>
            </div>
          </div>

          {/* Variant Pills (Kemasan / Ukuran) */}
          {(product.kemasanOptions.length > 1 || product.ukuranOptions.length > 0) && (
            <div className="mt-3 space-y-2">
              {product.kemasanOptions.length > 1 && (
                <div className="flex flex-wrap items-center gap-1">
                  <span className="mr-1 text-[10px] font-bold uppercase text-muted-foreground">
                    Kemasan:
                  </span>
                  {product.kemasanOptions.map((km) => (
                    <button
                      key={km}
                      type="button"
                      onClick={() => handleKemasanChange(km)}
                      className={cn(
                        'cursor-pointer rounded-md border px-2 py-0.5 text-[11px] font-semibold transition',
                        selectedKemasan === km
                          ? 'border-primary bg-primary text-white'
                          : 'border-border bg-slate-50 text-slate-700 hover:bg-slate-100'
                      )}
                    >
                      {km}
                    </button>
                  ))}
                </div>
              )}

              {product.ukuranOptions.length > 0 && (
                <div className="flex flex-wrap items-center gap-1">
                  <span className="mr-1 text-[10px] font-bold uppercase text-muted-foreground">
                    {product.ukuranLabel || 'Ukuran'}:
                  </span>
                  {product.ukuranOptions.map((uk) => (
                    <button
                      key={uk}
                      type="button"
                      onClick={() => setSelectedUkuran(uk)}
                      className={cn(
                        'cursor-pointer rounded-md border px-2 py-0.5 text-[11px] font-semibold transition',
                        selectedUkuran === uk
                          ? 'border-slate-900 bg-slate-900 text-white'
                          : 'border-border bg-slate-50 text-slate-700 hover:bg-slate-100'
                      )}
                    >
                      {uk}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <Separator className="my-3" />

        {/* 3 Clean Input Sections */}
        <div className="space-y-3">
          {/* 1. Jumlah */}
          <div className="space-y-1">
            <Label>Jumlah ({unitName})</Label>
            <div className="relative">
              <Input
                type="text"
                inputMode="decimal"
                value={amountInput}
                onChange={(e) => handleAmountChange(e.target.value)}
                placeholder="Misal: 3"
                className="pr-16 font-bold"
              />
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-semibold text-muted-foreground">
                {unitName}
              </span>
            </div>
          </div>

          {/* 2. Berat (Kg) */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label>
                {usePerItemBoxes ? `Berat per ${unitName} (Kg)` : 'Berat (Kg)'}
              </Label>
              {effectiveKg > 0 && (
                <span className="text-[11px] font-bold text-primary">
                  Total: {formatNumber(effectiveKg)} kg
                </span>
              )}
            </div>

            {/* Compact Quick Presets */}
            <div className="flex flex-wrap gap-1">
              {kemasanKgPresets.map((preset) => {
                const isSelected =
                  (!usePerItemBoxes && numericUnitKg === preset.perUnitKg) ||
                  (usePerItemBoxes &&
                    perItemNumericKgs.length > 0 &&
                    perItemNumericKgs.every((w) => w === preset.perUnitKg));
                return (
                  <button
                    key={preset.perUnitKg}
                    type="button"
                    onClick={() => handlePresetClick(preset.perUnitKg)}
                    className={cn(
                      'cursor-pointer rounded-md border px-2 py-0.5 text-[11px] font-semibold transition',
                      isSelected
                        ? 'border-primary bg-secondary text-primary'
                        : 'border-border bg-white text-slate-600 hover:bg-slate-50'
                    )}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            {usePerItemBoxes ? (
              <div
                className={cn(
                  'grid gap-1.5 pt-0.5',
                  integerAmount === 1 ? 'grid-cols-1' : 'grid-cols-2'
                )}
              >
                {Array.from({ length: integerAmount }).map((_, idx) => (
                  <div key={idx} className="relative">
                    <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[10px] font-bold text-primary">
                      #{idx + 1}
                    </span>
                    <Input
                      type="text"
                      inputMode="decimal"
                      value={perItemKgInputs[idx] ?? ''}
                      onChange={(e) => handlePerItemKgChange(idx, e.target.value)}
                      placeholder="0"
                      className="h-8 pl-7 pr-7 text-xs font-bold"
                    />
                    <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] font-medium text-muted-foreground">
                      kg
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="relative">
                <Input
                  type="text"
                  inputMode="decimal"
                  value={unitKgInput}
                  onChange={(e) => {
                    setUnitKgInput(e.target.value);
                    setSelectedKgOptIdx(0);
                  }}
                  placeholder="Isi berat (kg)"
                  className="pr-14 font-bold"
                />
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-semibold text-muted-foreground">
                  {numericAmount > 0 ? `kg/${unitName}` : 'kg'}
                </span>
              </div>
            )}

            {/* Pack breakdown when direct-kg > 30 and item count left empty */}
            {isKgMode && numericAmount <= 0 && effectiveKg > 30 && kgOptions.length > 0 && (
              <div className="flex flex-wrap gap-1 pt-0.5">
                {kgOptions.map((opt, idx) => (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => setSelectedKgOptIdx(idx)}
                    className={cn(
                      'cursor-pointer rounded-md border px-2 py-0.5 text-[10px] font-bold transition',
                      safeOptIdx === idx
                        ? 'border-sky-600 bg-sky-600 text-white'
                        : 'border-sky-200 bg-sky-50 text-sky-800 hover:bg-sky-100'
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* 3. Harga / Kg + Tombol + */}
          <div className="space-y-1">
            <Label>Harga / Kg (Rp)</Label>
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-muted-foreground">
                  Rp
                </span>
                <Input
                  type="text"
                  inputMode="numeric"
                  value={priceInput}
                  onChange={(e) => setPriceInput(e.target.value)}
                  placeholder="5,000"
                  className="pl-9 font-bold text-emerald-900"
                />
              </div>

              <Button
                type="button"
                size="icon"
                disabled={!canAdd}
                onClick={handleAddClick}
                title="Tambah"
                aria-label={`Tambah ${product.name}`}
                variant={justAdded ? 'secondary' : 'default'}
              >
                {justAdded ? <Check className="h-4 w-4 text-primary" /> : <Plus className="h-4 w-4" />}
              </Button>
            </div>

            {effectiveKg > 0 && numericPrice > 0 && (
              <div className="flex items-center justify-between rounded-md bg-secondary px-2.5 py-1 text-[11px] font-bold text-secondary-foreground">
                <span>
                  {formatNumber(effectiveKg)} kg × {formatRupiah(numericPrice)}
                </span>
                <span>{formatRupiah(estimatedSubtotal)}</span>
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export const UserView: React.FC = () => {
  const {
    products,
    currentAccount,
    addMerekToAccount,
    cart,
    addToCart,
    removeFromCart,
    confirmOrder,
    orders,
    adminWhatsapp,
    setRole,
    openOrderInNota,
  } = useApp();

  const [activePage, setActivePage] = useState<'PAGE1' | 'PAGE2'>('PAGE1');
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | CategoryType>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMerek, setSelectedMerek] = useState<string>(currentAccount.mereks[0] || 'Merek A');
  const [isAdditionalMode, setIsAdditionalMode] = useState<boolean>(false);

  const [confirmedWaNotice, setConfirmedWaNotice] = useState<{
    waText: string;
    merek: string;
  } | null>(null);

  const [showNewMerekModal, setShowNewMerekModal] = useState(false);
  const [newMerekName, setNewMerekName] = useState('');

  const effectiveMerek = currentAccount.mereks.includes(selectedMerek)
    ? selectedMerek
    : currentAccount.mereks[0];

  const today = getTodayISO();

  const visibleProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products
      .filter((p) => p.active)
      .filter((p) => (categoryFilter === 'ALL' ? true : p.category === categoryFilter))
      .filter((p) => (q ? p.name.toLowerCase().includes(q) : true))
      .sort((a, b) => {
        if (a.category !== b.category) return a.category === 'BUAH' ? -1 : 1;
        return a.name.localeCompare(b.name, 'id');
      });
  }, [products, categoryFilter, searchQuery]);

  const buahProducts = visibleProducts.filter((p) => p.category === 'BUAH');
  const sayurProducts = visibleProducts.filter((p) => p.category === 'SAYUR');

  const cartForSelectedMerek = cart.filter(
    (c) => c.merek === effectiveMerek && c.isAdditional === isAdditionalMode
  );

  const accountOrders = useMemo(
    () =>
      orders
        .filter((o) => o.accountId === currentAccount.id)
        .sort((a, b) => b.date.localeCompare(a.date)),
    [orders, currentAccount.id]
  );

  const [page2MerekFilter, setPage2MerekFilter] = useState<string>('ALL');

  const filteredPage2Orders = useMemo(() => {
    if (page2MerekFilter === 'ALL') return accountOrders;
    return accountOrders.filter((o) => o.merek === page2MerekFilter);
  }, [accountOrders, page2MerekFilter]);

  const handleAddProductToCart: ProductCardProps['onAdd'] = ({
    product,
    kemasan,
    ukuran,
    inputMode,
    amount,
    kgAmount,
    pricePerKg,
    kgQtyLabel,
    kgQtyCount,
  }) => {
    addToCart({
      productId: product.id,
      productName: product.name,
      category: product.category,
      emoji: product.emoji,
      kemasan,
      ukuran,
      inputMode,
      amount,
      kgAmount,
      pricePerKg,
      kgQtyLabel,
      kgQtyCount,
      merek: effectiveMerek,
      isAdditional: isAdditionalMode,
    });
  };

  const handleDirectGoToNota = () => {
    if (cartForSelectedMerek.length === 0) return;
    const res = confirmOrder({
      merek: effectiveMerek,
      date: today,
      isAdditional: isAdditionalMode,
    });
    if (res.ok && res.order) {
      openOrderInNota(res.order.id);
    }
  };

  const waAdminLink = confirmedWaNotice
    ? `https://wa.me/${adminWhatsapp.replace(/^0/, '62').replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
        confirmedWaNotice.waText
      )}`
    : '#';

  return (
    <div className={cn('space-y-5', cartForSelectedMerek.length > 0 ? 'pb-28' : 'pb-8')}>
      {/* Single Clean Unified Control Bar */}
      <Card className="no-print">
        <CardContent className="flex flex-wrap items-center justify-between gap-3 p-3.5">
          <Tabs
            value={activePage}
            onValueChange={(v) => setActivePage(v as 'PAGE1' | 'PAGE2')}
          >
            <TabsList>
              <TabsTrigger value="PAGE1">
                <ShoppingBag className="h-3.5 w-3.5" />
                Page 1: Etalase Order
              </TabsTrigger>
              <TabsTrigger value="PAGE2">
                <ClipboardList className="h-3.5 w-3.5" />
                Page 2: Pesanan ({accountOrders.length})
              </TabsTrigger>
            </TabsList>
          </Tabs>

          <div className="flex flex-wrap items-center gap-2.5">
            {activePage === 'PAGE1' && (
              <div className="inline-flex items-center rounded-lg border border-border bg-slate-50 p-0.5">
                <button
                  type="button"
                  onClick={() => setIsAdditionalMode(false)}
                  className={cn(
                    'cursor-pointer rounded-md px-3 py-1 text-xs font-bold transition',
                    !isAdditionalMode
                      ? 'bg-white text-primary shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  )}
                >
                  Utama
                </button>
                <button
                  type="button"
                  onClick={() => setIsAdditionalMode(true)}
                  className={cn(
                    'inline-flex cursor-pointer items-center gap-1 rounded-md px-3 py-1 text-xs font-bold transition',
                    isAdditionalMode
                      ? 'bg-amber-500 text-white shadow-2xs'
                      : 'text-amber-700 hover:bg-amber-50'
                  )}
                >
                  <Sparkles className="h-3 w-3" />
                  Tambahan
                </button>
              </div>
            )}

            {/* Merek / Pemesan Selector */}
            <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-secondary/70 px-3 py-1.5">
              <Store className="h-4 w-4 text-primary" />
              <span className="text-xs font-semibold text-secondary-foreground">Merek:</span>
              <select
                value={effectiveMerek}
                onChange={(e) => setSelectedMerek(e.target.value)}
                className="bg-transparent text-xs font-extrabold text-emerald-950 focus:outline-none"
              >
                {currentAccount.mereks.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
              <Button
                type="button"
                size="sm"
                className="h-6 px-2 text-[11px]"
                onClick={() => setShowNewMerekModal(true)}
              >
                + Merek
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* WA Bot Notice if present */}
      {confirmedWaNotice && (
        <Card className="border-emerald-300 bg-secondary/50">
          <CardContent className="flex flex-wrap items-start justify-between gap-3 p-4">
            <div className="flex items-start gap-3">
              <div className="rounded-lg bg-primary p-2 text-white">
                <MessageCircle className="h-4 w-4" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-emerald-950">
                  Pesanan Masuk untuk {confirmedWaNotice.merek}
                </h4>
                <pre className="mt-1.5 max-w-2xl whitespace-pre-wrap rounded-lg border border-emerald-200 bg-white p-2.5 text-xs text-slate-700">
                  {confirmedWaNotice.waText}
                </pre>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button asChild size="sm">
                <a href={waAdminLink} target="_blank" rel="noreferrer">
                  <MessageCircle className="h-3.5 w-3.5" />
                  Kirim WA Admin
                </a>
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setConfirmedWaNotice(null);
                  setRole('ADMIN');
                }}
              >
                Buat Nota (Admin)
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() => setConfirmedWaNotice(null)}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* PAGE 1: ETALASE ORDER */}
      {activePage === 'PAGE1' && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1.5">
              {(['ALL', 'BUAH', 'SAYUR'] as const).map((cat) => (
                <Button
                  key={cat}
                  type="button"
                  size="sm"
                  variant={categoryFilter === cat ? 'default' : 'outline'}
                  onClick={() => setCategoryFilter(cat)}
                >
                  {cat === 'ALL' ? 'Semua (A–Z)' : cat === 'BUAH' ? '1. Buah' : '2. Sayur'}
                </Button>
              ))}
            </div>

            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari buah atau sayur..."
                className="bg-white pl-9"
              />
            </div>
          </div>

          {buahProducts.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-800">
                  1. Buah
                </h2>
                <Badge variant="outline">{buahProducts.length} barang</Badge>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {buahProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    onAdd={handleAddProductToCart}
                  />
                ))}
              </div>
            </section>
          )}

          {sayurProducts.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-800">
                  2. Sayur
                </h2>
                <Badge variant="outline">{sayurProducts.length} barang</Badge>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {sayurProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    onAdd={handleAddProductToCart}
                  />
                ))}
              </div>
            </section>
          )}

          {visibleProducts.length === 0 && (
            <Card className="border-dashed">
              <CardContent className="p-12 text-center text-sm text-muted-foreground">
                Tidak ada barang yang cocok dengan pencarian &ldquo;{searchQuery}&rdquo;.
              </CardContent>
            </Card>
          )}

          {/* Floating Bottom Bar (Visible ONLY when cart has items) */}
          {cartForSelectedMerek.length > 0 && (
            <div className="fixed bottom-4 left-1/2 z-30 w-[calc(100%-2rem)] max-w-4xl -translate-x-1/2">
              <Card className="border-emerald-300 bg-white/95 shadow-2xl backdrop-blur-md">
                <CardContent className="space-y-2.5 p-3.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {cartForSelectedMerek.map((item) => (
                      <Badge
                        key={item.tempId}
                        variant="secondary"
                        className="gap-1.5 py-1 pl-2.5 pr-1.5 text-xs"
                      >
                        <span>{item.emoji}</span>
                        <span>
                          {item.productName} ({item.kgAmount > 0 ? `${item.kgAmount} kg` : item.amount})
                        </span>
                        <button
                          type="button"
                          onClick={() => removeFromCart(item.tempId)}
                          title="Hapus"
                          className="cursor-pointer rounded-full p-0.5 text-rose-600 hover:bg-rose-100"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </Badge>
                    ))}
                  </div>

                  <Separator />

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-secondary text-primary">
                        <ShoppingCart className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">
                          {effectiveMerek} •{' '}
                          <span className={isAdditionalMode ? 'font-bold text-amber-600' : 'font-semibold'}>
                            {isAdditionalMode ? 'Pesanan Tambahan' : 'Pesanan Utama'}
                          </span>
                        </p>
                        <p className="text-sm font-bold text-slate-900">
                          {cartForSelectedMerek.length} jenis barang siap masuk Nota
                        </p>
                      </div>
                    </div>

                    <Button type="button" size="lg" onClick={handleDirectGoToNota}>
                      Lanjut ke Halaman Nota ({cartForSelectedMerek.length})
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </>
      )}

      {/* PAGE 2: PESANAN (NOTA READ-ONLY PER MEREK) */}
      {activePage === 'PAGE2' && (
        <div className="space-y-5">
          <div className="no-print flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold tracking-tight text-slate-900">PESANAN</h2>
              <p className="text-xs text-muted-foreground">
                Nota dipisahkan per merek dan berstatus hanya baca.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <Button
                type="button"
                size="sm"
                variant={page2MerekFilter === 'ALL' ? 'default' : 'outline'}
                onClick={() => setPage2MerekFilter('ALL')}
              >
                Semua Merek
              </Button>
              {currentAccount.mereks.map((m) => (
                <Button
                  key={m}
                  type="button"
                  size="sm"
                  variant={page2MerekFilter === m ? 'default' : 'outline'}
                  onClick={() => setPage2MerekFilter(m)}
                >
                  {m}
                </Button>
              ))}
            </div>
          </div>

          {filteredPage2Orders.length === 0 ? (
            <Card className="border-dashed">
              <CardContent className="p-12 text-center">
                <ClipboardList className="mx-auto h-10 w-10 text-slate-300" />
                <p className="mt-3 text-sm font-bold text-slate-700">Belum ada pesanan</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Pilih barang di Page 1 lalu klik Lanjut ke Halaman Nota.
                </p>
                <Button
                  type="button"
                  className="mt-4"
                  size="sm"
                  onClick={() => setActivePage('PAGE1')}
                >
                  Mulai Pilih Barang
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-6">
              {filteredPage2Orders.map((order) => (
                <NotaTable key={order.id} order={order} mode="user" />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Radix Dialog: Tambah Merek */}
      <Dialog open={showNewMerekModal} onOpenChange={setShowNewMerekModal}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Tambah Merek / Pemesan</DialogTitle>
            <DialogDescription>
              Setiap merek memiliki orderan dan nota tersendiri.
            </DialogDescription>
          </DialogHeader>
          <div className="mt-3 space-y-2">
            <Label htmlFor="new-merek">Nama Merek / Pemesan</Label>
            <Input
              id="new-merek"
              value={newMerekName}
              onChange={(e) => setNewMerekName(e.target.value)}
              placeholder="Contoh: Mas Jay / Toko Berkah"
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setShowNewMerekModal(false)}>
              Batal
            </Button>
            <Button
              type="button"
              onClick={() => {
                if (newMerekName.trim()) {
                  addMerekToAccount(currentAccount.id, newMerekName);
                  setSelectedMerek(newMerekName.trim());
                  setNewMerekName('');
                  setShowNewMerekModal(false);
                }
              }}
            >
              Simpan Merek
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
