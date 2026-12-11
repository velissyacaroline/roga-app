import { KgQtyOption, OrderItem } from '../types';

export function formatRupiah(value: number): string {
  if (!Number.isFinite(value)) return 'Rp 0';
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatNumber(value: number): string {
  if (!Number.isFinite(value)) return '0';
  return new Intl.NumberFormat('id-ID', {
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatShortDate(dateStr: string): string {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  const [y, m, d] = parts;
  return `${Number(d)}/${Number(m)}/${y.slice(-2)}`;
}

export function formatLongDate(dateStr: string): string {
  if (!dateStr) return '';
  const date = new Date(dateStr + 'T00:00:00');
  if (isNaN(date.getTime())) return dateStr;
  return date.toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function getTodayISO(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Generates qty breakdown options for direct-kg products:
 * - 1-30 kg -> automatically qty = 1 ("1 x {kg} kg")
 * - >30 kg -> provides clean single-choice packaging options (e.g. for 100kg: 10x10kg, 5x20kg, 4x25kg, 2x50kg)
 */
export function generateKgQtyOptions(kg: number): KgQtyOption[] {
  if (!Number.isFinite(kg) || kg <= 0) return [];
  const cleanKg = Math.round(kg * 100) / 100;

  if (cleanKg <= 30) {
    return [
      {
        label: `1 x ${cleanKg} kg`,
        qty: 1,
        perUnitKg: cleanKg,
      },
    ];
  }

  const options: KgQtyOption[] = [];
  const divisors = [10, 15, 20, 25, 30, 50];

  for (const pack of divisors) {
    if (cleanKg % pack === 0) {
      const count = cleanKg / pack;
      if (count >= 2) {
        options.push({
          label: `${count} x ${pack} kg`,
          qty: count,
          perUnitKg: pack,
        });
      }
    }
  }

  // Also check 5kg packs if not many options found
  if (options.length < 2 && cleanKg % 5 === 0 && cleanKg / 5 >= 2) {
    options.push({
      label: `${cleanKg / 5} x 5 kg`,
      qty: cleanKg / 5,
      perUnitKg: 5,
    });
  }

  // Fallback for arbitrary weights like 37kg, 43kg, etc.
  if (options.length === 0) {
    const pack20 = Math.floor(cleanKg / 20);
    const rem20 = Math.round((cleanKg - pack20 * 20) * 100) / 100;
    if (pack20 >= 1 && rem20 > 0) {
      options.push({
        label: `${pack20} x 20 kg + 1 x ${rem20} kg`,
        qty: pack20 + 1,
      });
    }
    const pack25 = Math.floor(cleanKg / 25);
    const rem25 = Math.round((cleanKg - pack25 * 25) * 100) / 100;
    if (pack25 >= 1 && rem25 > 0) {
      options.push({
        label: `${pack25} x 25 kg + 1 x ${rem25} kg`,
        qty: pack25 + 1,
      });
    }
    const pack10 = Math.floor(cleanKg / 10);
    const rem10 = Math.round((cleanKg - pack10 * 10) * 100) / 100;
    if (pack10 >= 1 && rem10 > 0) {
      options.push({
        label: `${pack10} x 10 kg + 1 x ${rem10} kg`,
        qty: pack10 + 1,
      });
    }
    if (cleanKg <= 50) {
      options.push({
        label: `1 x ${cleanKg} kg`,
        qty: 1,
        perUnitKg: cleanKg,
      });
    }
  }

  return options;
}

export function formatItemDisplayName(item: Pick<OrderItem, 'productName' | 'ukuran' | 'kemasan'>): string {
  const parts: string[] = [item.productName];
  if (item.ukuran) parts.push(`(${item.ukuran})`);
  if (item.kemasan) parts.push(`- ${item.kemasan}`);
  return parts.join(' ');
}

export function formatOrderAmountBadge(
  item: Pick<OrderItem, 'inputMode' | 'readyAmount' | 'orderedAmount' | 'readyKg' | 'orderedKg' | 'kemasan' | 'kgQtyLabel'>,
  useReady = true,
  includeBreakdown = false
): string {
  const amt = useReady ? item.readyAmount : item.orderedAmount;
  const kg = useReady ? item.readyKg : item.orderedKg;
  if (item.inputMode === 'kg') {
    if (includeBreakdown && item.kgQtyLabel) {
      return `${amt}kg (${item.kgQtyLabel})`;
    }
    return `${amt} kg`;
  }
  if (includeBreakdown && kg > 0) {
    return `${amt} ${item.kemasan || ''} (${kg} kg)`.trim();
  }
  return kg > 0 ? `${amt} (${kg} kg)` : `${amt}`;
}

export function normalizeWhatsapp(wa: string): string {
  return wa.replace(/[^0-9]/g, '');
}

/**
 * Parse currency / integer input like "5,000", "5.000", "5000", or "Rp 5.000" -> 5000
 */
export function parseCurrencyInput(raw: string): number {
  const digitsOnly = raw.replace(/[^0-9]/g, '');
  if (!digitsOnly) return 0;
  return parseInt(digitsOnly, 10) || 0;
}

/**
 * Parse weight/qty input supporting comma or dot decimal (e.g. "12.5" or "12,5")
 */
export function parseFlexibleNumber(raw: string): number {
  const cleaned = raw.replace(/,/g, '.').replace(/[^0-9.]/g, '');
  if (!cleaned) return 0;
  const val = parseFloat(cleaned);
  return Number.isFinite(val) ? val : 0;
}
