import React, { useMemo, useState } from 'react';
import { CheckCircle2, Clock, Truck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CustomerOrder, OrderItem } from '../types';
import { formatOrderAmountBadge, formatShortDate, getTodayISO } from '../utils/formatters';
import { Card, CardContent } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Checkbox } from '../components/ui/checkbox';
import { cn } from '../lib/utils';

interface MuatRow {
  key: string;
  displayName: string;
  emoji: string;
  cells: Record<string, { order: CustomerOrder; items: OrderItem[] }>;
}

export const MuatView: React.FC = () => {
  const { orders, muatToggleItemChecked } = useApp();

  const availableDates = useMemo(() => {
    const set = new Set<string>(orders.map((o) => o.date));
    set.add(getTodayISO());
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [orders]);

  const [selectedDate, setSelectedDate] = useState<string>(availableDates[0] || getTodayISO());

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

  const rows = useMemo((): MuatRow[] => {
    const map = new Map<string, MuatRow>();

    for (const col of matrixColumns) {
      const items = col.order.items.filter((i) => i.isAdditional === col.isAdditional);
      for (const item of items) {
        const key = [item.productName, item.ukuran, item.kemasan].filter(Boolean).join(' | ');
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
            emoji: item.emoji,
            cells: {},
          });
        }
        const row = map.get(key)!;
        if (!row.cells[col.colKey]) {
          row.cells[col.colKey] = { order: col.order, items: [] };
        }
        row.cells[col.colKey].items.push(item);
      }
    }

    return Array.from(map.values()).sort((a, b) =>
      a.displayName.localeCompare(b.displayName, 'id')
    );
  }, [matrixColumns]);

  const stats = useMemo(() => {
    let total = 0;
    let readyToLoad = 0;
    let loaded = 0;
    for (const ord of ordersOnDate) {
      for (const it of ord.items) {
        total++;
        if (it.checkedByAdmin) readyToLoad++;
        if (it.checkedByMuat) loaded++;
      }
    }
    return { total, readyToLoad, loaded };
  }, [ordersOnDate]);

  return (
    <div className="space-y-5 pb-12">
      {/* Header Card */}
      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-4 p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-800">
              <Truck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900">MUAT BARANG</h2>
              <p className="text-xs text-muted-foreground">
                Ceklis muat muncul otomatis setelah barang diceklis Admin (*ada).
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Badge variant="warning">Siap Muat: {stats.readyToLoad}</Badge>
            <Badge variant="success">
              Selesai: {stats.loaded}/{stats.total}
            </Badge>

            <select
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
          </div>
        </CardContent>
      </Card>

      {matrixColumns.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="p-12 text-center text-sm text-muted-foreground">
            Belum ada jadwal muat barang untuk tanggal {formatShortDate(selectedDate)}.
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
                    className="sticky left-0 z-20 min-w-[200px] border-r border-emerald-800 bg-emerald-950 px-4 py-3 text-left text-xs font-bold uppercase tracking-wider shadow-[4px_0_8px_-4px_rgba(0,0,0,0.25)]"
                  >
                    <div className="text-emerald-300">{formatShortDate(selectedDate)}</div>
                    <div className="mt-0.5">Nama Barang</div>
                  </th>
                  {matrixColumns.map((col) => (
                    <th
                      key={col.colKey}
                      colSpan={2}
                      className={cn(
                        'min-w-[240px] border-r border-emerald-800 px-3 py-2.5 text-center text-xs font-bold uppercase tracking-wider',
                        col.isAdditional && 'bg-amber-800 text-amber-100'
                      )}
                    >
                      {col.label}
                    </th>
                  ))}
                </tr>
                <tr className="border-b border-border bg-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                  {matrixColumns.map((col) => (
                    <React.Fragment key={`${col.colKey}-sub`}>
                      <th className="border-r border-border px-3 py-2 text-left">Jumlah Item</th>
                      <th className="border-r border-slate-300 px-3 py-2 text-center">Status Muat</th>
                    </React.Fragment>
                  ))}
                </tr>
              </thead>

              <tbody className="divide-y divide-border">
                {rows.map((row) => (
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
                          <td className="border-r border-border px-3 py-3 text-xs font-bold text-slate-800">
                            <div className="space-y-1">
                              {cell.items.map((item) => (
                                <div key={item.id}>
                                  {formatOrderAmountBadge(item, true, true)}
                                </div>
                              ))}
                            </div>
                          </td>

                          <td className="border-r border-slate-300 px-3 py-3 text-center">
                            <div className="space-y-1.5">
                              {cell.items.map((item) => {
                                if (!item.checkedByAdmin) {
                                  return (
                                    <Badge key={item.id} variant="outline" className="text-muted-foreground">
                                      <Clock className="h-3 w-3" />
                                      Menunggu Admin
                                    </Badge>
                                  );
                                }

                                return (
                                  <label
                                    key={item.id}
                                    className={cn(
                                      'inline-flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-bold transition',
                                      item.checkedByMuat
                                        ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                                        : 'border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100'
                                    )}
                                  >
                                    <Checkbox
                                      checked={item.checkedByMuat}
                                      onCheckedChange={() =>
                                        muatToggleItemChecked(col.order.id, item.id)
                                      }
                                    />
                                    {item.checkedByMuat ? (
                                      <span className="inline-flex items-center gap-1">
                                        <CheckCircle2 className="h-3.5 w-3.5 text-primary" />
                                        Selesai
                                      </span>
                                    ) : (
                                      <span>Ceklis Muat</span>
                                    )}
                                  </label>
                                );
                              })}
                            </div>
                          </td>
                        </React.Fragment>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
};
