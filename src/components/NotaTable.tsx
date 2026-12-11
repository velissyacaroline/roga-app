import React from 'react';
import { CheckCircle2, CheckSquare, Clock, Download, Printer, Send } from 'lucide-react';
import { CustomerOrder, OrderItem } from '../types';
import {
  formatItemDisplayName,
  formatLongDate,
  formatNumber,
  formatOrderAmountBadge,
  formatRupiah,
  parseCurrencyInput,
} from '../utils/formatters';
import { downloadNotaFile } from '../utils/notaDownload';
import { Button } from './ui/button';
import { Badge } from './ui/badge';

interface NotaTableProps {
  order: CustomerOrder;
  mode: 'user' | 'admin';
  onUpdateHeader?: (
    patch: Partial<
      Pick<
        CustomerOrder,
        'komisiBeratKg' | 'komisiRate' | 'sorongMuat' | 'bbBeratKg' | 'bbHarga' | 'belumTf' | 'transfer'
      >
    >
  ) => void;
  onUpdateItem?: (
    itemId: string,
    patch: Partial<Pick<OrderItem, 'notaBeratKg' | 'notaHarga'>>
  ) => void;
  onCheckAllItems?: () => void;
  onSubmitNota?: () => void;
}

export const NotaTable: React.FC<NotaTableProps> = ({
  order,
  mode,
  onUpdateHeader,
  onUpdateItem,
  onCheckAllItems,
  onSubmitNota,
}) => {
  const checkedItems = order.items.filter((i) => i.checkedByAdmin);
  const adminItems = checkedItems.length > 0 ? checkedItems : order.items;
  const displayItems = mode === 'admin' ? adminItems : order.items;

  const mainItems = displayItems.filter((i) => !i.isAdditional);
  const additionalItems = displayItems.filter((i) => i.isAdditional);

  const isAllLoaded =
    order.items.length > 0 && order.items.every((i) => i.checkedByAdmin && i.checkedByMuat);
  const isReady = order.notaSubmitted && isAllLoaded;

  const calcItems =
    mode === 'admin' ? adminItems : checkedItems.length > 0 ? checkedItems : order.items;
  const totalBeratBarang = calcItems.reduce((sum, i) => sum + (i.notaBeratKg || 0), 0);
  const komisiBerat = order.komisiBeratKg ?? totalBeratBarang;
  const komisiRate = order.komisiRate || 300;
  const komisiTotal = komisiBerat * komisiRate;

  const itemsTotal = calcItems.reduce(
    (sum, i) => sum + (i.notaBeratKg || 0) * (i.notaHarga || 0),
    0
  );
  const bbTotal = (order.bbBeratKg || 0) * (order.bbHarga || 0);
  const jumlahKeseluruhan = itemsTotal + komisiTotal + (order.sorongMuat || 0) + bbTotal;
  const totalPlusSebelum = jumlahKeseluruhan + (order.belumTf || 0);
  const totalSeluruhnya = totalPlusSebelum - (order.transfer || 0);

  const usedItemRows = mainItems.length + additionalItems.length;
  const blankRowCount = Math.max(0, 7 - usedItemRows);

  const renderStatusPill = (item: OrderItem) => {
    if (item.checkedByMuat) {
      return (
        <span className="inline-block rounded border border-emerald-400 bg-emerald-50 px-1 py-0.5 text-[9px] font-bold text-emerald-800 sm:text-[10px]">
          *selesai
        </span>
      );
    }
    if (item.checkedByAdmin) {
      return (
        <span className="inline-block rounded border border-amber-400 bg-amber-50 px-1 py-0.5 text-[9px] font-bold text-amber-800 sm:text-[10px]">
          *ada
        </span>
      );
    }
    return (
      <span className="inline-block rounded border border-slate-300 bg-slate-50 px-1 py-0.5 text-[9px] font-medium text-slate-500 sm:text-[10px]">
        menunggu
      </span>
    );
  };

  const renderItemRow = (item: OrderItem, isAdditionalRow = false) => {
    const rowTotal = (item.notaBeratKg || 0) * (item.notaHarga || 0);
    const showRedAmount = mode === 'admin' || item.checkedByAdmin;
    const jumlahUnitStr = showRedAmount
      ? formatOrderAmountBadge(item, true, item.inputMode === 'kg')
      : '-';

    return (
      <tr
        key={item.id}
        className={`border-b border-emerald-700/70 transition-colors ${
          isAdditionalRow ? 'bg-amber-50/40' : 'hover:bg-emerald-50/30'
        }`}
      >
        {/* BANYAKNYA */}
        <td className="border-r border-emerald-700/70 px-1.5 py-2 align-middle sm:px-3">
          <div className="flex flex-col gap-1 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
            <span
              className={`break-words text-[10px] font-extrabold leading-tight sm:text-xs ${
                showRedAmount ? 'text-rose-600' : 'text-slate-400'
              }`}
            >
              {jumlahUnitStr}
            </span>

            {mode === 'admin' ? (
              <div className="flex items-center gap-0.5 sm:gap-1">
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={item.notaBeratKg || ''}
                  placeholder="0"
                  onChange={(e) =>
                    onUpdateItem?.(item.id, { notaBeratKg: parseFloat(e.target.value) || 0 })
                  }
                  className="w-full max-w-[54px] rounded border border-emerald-400 bg-white px-1 py-0.5 text-right text-[11px] font-bold text-slate-900 focus:border-emerald-700 focus:outline-none sm:max-w-[68px] sm:px-1.5 sm:text-xs"
                />
                <span className="shrink-0 text-[10px] font-semibold text-emerald-800 sm:text-[11px]">
                  kg
                </span>
              </div>
            ) : (
              item.checkedByAdmin &&
              item.notaBeratKg > 0 &&
              item.inputMode === 'unit' && (
                <span className="text-[10px] font-semibold text-emerald-900 sm:text-xs">
                  ({formatNumber(item.notaBeratKg)} kg)
                </span>
              )
            )}
          </div>
        </td>

        {/* NAMA BARANG */}
        <td className="border-r border-emerald-700/70 px-1.5 py-2 align-middle sm:px-3">
          <div className="flex flex-col gap-1 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
            <span className="break-words text-[11px] font-semibold leading-snug text-slate-900 sm:text-sm">
              {formatItemDisplayName(item)}
            </span>
            <div className="flex flex-wrap items-center gap-1">
              {isAdditionalRow && (
                <span className="rounded bg-amber-100 px-1 py-0.5 text-[9px] font-bold uppercase text-amber-800 sm:text-[10px]">
                  Tambahan
                </span>
              )}
              {mode === 'user' && renderStatusPill(item)}
            </div>
          </div>
        </td>

        {/* HARGA */}
        <td className="border-r border-emerald-700/70 px-1 py-2 text-right align-middle sm:px-3">
          {mode === 'admin' ? (
            <input
              type="text"
              inputMode="numeric"
              value={item.notaHarga > 0 ? formatNumber(item.notaHarga) : ''}
              placeholder="5,000"
              onChange={(e) =>
                onUpdateItem?.(item.id, { notaHarga: parseCurrencyInput(e.target.value) })
              }
              className="w-full rounded border border-emerald-400 bg-emerald-50/30 px-1 py-0.5 text-right text-[11px] font-bold text-emerald-900 focus:border-emerald-700 focus:bg-white focus:outline-none sm:max-w-[96px] sm:px-2 sm:py-1 sm:text-xs"
            />
          ) : (
            <span className="break-all text-[11px] font-semibold text-slate-800 sm:text-sm">
              {order.notaSubmitted && item.notaHarga > 0 ? formatNumber(item.notaHarga) : ''}
            </span>
          )}
        </td>

        {/* JUMLAH */}
        <td className="px-1.5 py-2 text-right align-middle text-[11px] font-bold text-slate-900 sm:px-3 sm:text-sm">
          <span className="break-all">
            {(mode === 'admin' || order.notaSubmitted) && rowTotal > 0
              ? formatNumber(rowTotal)
              : ''}
          </span>
        </td>
      </tr>
    );
  };

  return (
    <div className="w-full overflow-x-clip rounded-xl border-2 border-emerald-700 bg-[#fdfefd] shadow-xs">
      {/* Top Bar Action / Status Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-700/20 bg-emerald-50/70 px-3 py-2.5 sm:px-5">
        <div className="flex flex-wrap items-center gap-2">
          <Badge className="rounded-md px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider">
            {order.merek}
          </Badge>
          {mode === 'user' && (
            <Badge variant={isReady ? 'success' : 'warning'}>
              {isReady ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Pesanan Anda siap
                </>
              ) : (
                <>
                  <Clock className="h-3.5 w-3.5" />
                  Pesanan Anda sedang diproses
                </>
              )}
            </Badge>
          )}
        </div>

        {(order.notaSubmitted || (mode === 'admin' && displayItems.length > 0)) && (
          <div className="no-print flex flex-wrap items-center gap-1.5 sm:gap-2">
            {mode === 'admin' && checkedItems.length === 0 && onCheckAllItems && (
              <Button type="button" variant="outline" size="sm" onClick={onCheckAllItems}>
                <CheckSquare className="h-3.5 w-3.5 text-amber-600" />
                <span className="hidden sm:inline">Tandai Semua Belanja (*ada)</span>
                <span className="sm:hidden">Tandai *ada</span>
              </Button>
            )}
            <Button type="button" variant="outline" size="sm" onClick={() => window.print()}>
              <Printer className="h-3.5 w-3.5" />
              Print / PDF
            </Button>
            <Button type="button" size="sm" onClick={() => downloadNotaFile(order)}>
              <Download className="h-3.5 w-3.5" />
              Download
            </Button>
          </div>
        )}
      </div>

      {/* Natural Paper Nota Body */}
      <div className="p-3 sm:p-7">
        {/* Classic Nota Header */}
        <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-end sm:gap-4">
          <div className="min-w-0">
            <div className="text-[10px] font-extrabold tracking-widest text-emerald-800 uppercase sm:text-xs">
              ROGA FRESH — BUAH &amp; SAYUR
            </div>
            <div className="mt-2 flex items-baseline gap-2 sm:mt-3">
              <span className="shrink-0 text-sm font-extrabold tracking-wide text-emerald-950 uppercase sm:text-base">
                NOTA NO.
              </span>
              <span className="min-w-0 flex-1 border-b border-dotted border-emerald-700 pb-0.5 text-xs font-bold text-slate-900 sm:min-w-[130px] sm:text-sm">
                {order.orderNumber}
              </span>
            </div>
          </div>

          <div className="w-full space-y-1 text-xs sm:w-auto sm:min-w-[240px] sm:space-y-1.5 sm:text-sm">
            <div className="flex items-baseline gap-2">
              <span className="w-14 shrink-0 text-[11px] font-bold text-emerald-900 sm:w-16 sm:text-xs">
                Tanggal
              </span>
              <span className="min-w-0 flex-1 truncate border-b border-dotted border-emerald-700 pb-0.5 text-[11px] font-semibold text-slate-800 sm:text-xs">
                {formatLongDate(order.date)}
              </span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="w-14 shrink-0 text-[11px] font-bold text-emerald-900 sm:w-16 sm:text-xs">
                Kepada
              </span>
              <span className="min-w-0 flex-1 truncate border-b border-dotted border-emerald-700 pb-0.5 text-xs font-bold text-slate-900 sm:text-sm">
                {order.accountName && order.accountName !== order.merek
                  ? `${order.accountName} (${order.merek})`
                  : order.merek}
              </span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="w-14 shrink-0 text-[11px] font-bold text-emerald-900 sm:w-16 sm:text-xs">
                WhatsApp
              </span>
              <span className="min-w-0 flex-1 truncate border-b border-dotted border-emerald-700 pb-0.5 text-[11px] font-medium text-slate-700 sm:text-xs">
                {order.whatsapp}
              </span>
            </div>
          </div>
        </div>

        {/* Empty state when order has no items */}
        {mode === 'admin' && displayItems.length === 0 ? (
          <div className="space-y-3 rounded-xl border-2 border-dashed border-emerald-300 bg-emerald-50/40 p-8 text-center text-sm text-emerald-900">
            <p>Belum ada barang di orderan ini.</p>
          </div>
        ) : (
          <div className="w-full">
            <table className="w-full table-fixed border-collapse border-t-2 border-b-2 border-emerald-800 text-xs sm:text-sm">
              <colgroup>
                <col className="w-[26%] sm:w-[24%]" />
                <col className="w-[32%] sm:w-[38%]" />
                <col className="w-[20%] sm:w-[18%]" />
                <col className="w-[22%] sm:w-[20%]" />
              </colgroup>
              <thead>
                <tr className="border-b-2 border-emerald-800 bg-emerald-50/60 text-[10px] font-extrabold tracking-wide text-emerald-950 uppercase sm:text-xs">
                  <th className="border-r border-emerald-700/70 px-1 py-2 text-center sm:px-3 sm:py-2.5">
                    BANYAKNYA
                  </th>
                  <th className="border-r border-emerald-700/70 px-1 py-2 text-center sm:px-3 sm:py-2.5">
                    NAMA BARANG
                  </th>
                  <th className="border-r border-emerald-700/70 px-1 py-2 text-center sm:px-3 sm:py-2.5">
                    HARGA
                  </th>
                  <th className="px-1 py-2 text-center sm:px-3 sm:py-2.5">JUMLAH</th>
                </tr>
              </thead>

              <tbody>
                {mainItems.map((item) => renderItemRow(item, false))}

                {additionalItems.length > 0 && (
                  <>
                    <tr className="border-b border-emerald-700/70 bg-amber-50/80">
                      <td
                        colSpan={4}
                        className="px-2 py-1 text-[10px] font-extrabold tracking-wider text-amber-900 uppercase sm:px-3 sm:text-[11px]"
                      >
                        Pesanan Tambahan
                      </td>
                    </tr>
                    {additionalItems.map((item) => renderItemRow(item, true))}
                  </>
                )}

                {/* Komisi */}
                <tr className="border-b border-emerald-700/70">
                  <td className="border-r border-emerald-700/70 px-1.5 py-2 text-right text-[11px] font-semibold text-slate-700 sm:px-3 sm:text-xs">
                    {mode === 'admin' ? (
                      <div className="flex items-center justify-end gap-0.5 sm:gap-1">
                        <input
                          type="number"
                          min={0}
                          step="any"
                          value={order.komisiBeratKg ?? totalBeratBarang}
                          onChange={(e) =>
                            onUpdateHeader?.({
                              komisiBeratKg: parseFloat(e.target.value) || 0,
                            })
                          }
                          className="w-full max-w-[54px] rounded border border-emerald-400 bg-white px-1 py-0.5 text-right text-[11px] font-bold focus:border-emerald-700 focus:outline-none sm:max-w-[68px] sm:px-1.5 sm:text-xs"
                        />
                        <span className="shrink-0 text-[10px] text-emerald-800 sm:text-[11px]">
                          kg
                        </span>
                      </div>
                    ) : (
                      `${formatNumber(komisiBerat)} kg`
                    )}
                  </td>
                  <td className="border-r border-emerald-700/70 px-1.5 py-2 text-[11px] font-semibold text-slate-800 sm:px-3 sm:text-sm">
                    Komisi
                  </td>
                  <td className="border-r border-emerald-700/70 px-1.5 py-2 text-right text-[11px] font-semibold text-slate-700 sm:px-3 sm:text-sm">
                    {formatNumber(komisiRate)}
                  </td>
                  <td className="px-1.5 py-2 text-right text-[11px] font-bold text-slate-900 sm:px-3 sm:text-sm">
                    {mode === 'admin' || order.notaSubmitted ? formatNumber(komisiTotal) : ''}
                  </td>
                </tr>

                {/* sorong + muat */}
                <tr className="border-b border-emerald-700/70">
                  <td className="border-r border-emerald-700/70 px-1.5 py-2 sm:px-3"></td>
                  <td className="border-r border-emerald-700/70 px-1.5 py-2 text-[11px] font-semibold text-slate-800 sm:px-3 sm:text-sm">
                    sorong + muat
                  </td>
                  <td className="border-r border-emerald-700/70 px-1.5 py-2 sm:px-3"></td>
                  <td className="px-1 py-2 text-right text-[11px] font-bold text-slate-900 sm:px-3 sm:text-sm">
                    {mode === 'admin' ? (
                      <input
                        type="text"
                        inputMode="numeric"
                        value={order.sorongMuat > 0 ? formatNumber(order.sorongMuat) : ''}
                        placeholder="0"
                        onChange={(e) =>
                          onUpdateHeader?.({ sorongMuat: parseCurrencyInput(e.target.value) })
                        }
                        className="w-full rounded border border-emerald-400 bg-white px-1 py-0.5 text-right text-[11px] font-bold focus:border-emerald-700 focus:outline-none sm:max-w-[110px] sm:px-2 sm:text-xs"
                      />
                    ) : order.notaSubmitted && order.sorongMuat > 0 ? (
                      formatNumber(order.sorongMuat)
                    ) : (
                      ''
                    )}
                  </td>
                </tr>

                {/* bb */}
                <tr className="border-b border-emerald-700/70">
                  <td className="border-r border-emerald-700/70 px-1.5 py-2 text-right text-[11px] font-semibold text-slate-700 sm:px-3 sm:text-xs">
                    {mode === 'admin' ? (
                      <div className="flex items-center justify-end gap-0.5 sm:gap-1">
                        <input
                          type="number"
                          min={0}
                          step="any"
                          value={order.bbBeratKg || ''}
                          placeholder="0"
                          onChange={(e) =>
                            onUpdateHeader?.({ bbBeratKg: parseFloat(e.target.value) || 0 })
                          }
                          className="w-full max-w-[54px] rounded border border-emerald-400 bg-white px-1 py-0.5 text-right text-[11px] font-bold focus:border-emerald-700 focus:outline-none sm:max-w-[68px] sm:px-1.5 sm:text-xs"
                        />
                        <span className="shrink-0 text-[10px] text-emerald-800 sm:text-[11px]">
                          kg
                        </span>
                      </div>
                    ) : order.notaSubmitted && order.bbBeratKg > 0 ? (
                      `${formatNumber(order.bbBeratKg)} kg`
                    ) : (
                      ''
                    )}
                  </td>
                  <td className="border-r border-emerald-700/70 px-1.5 py-2 text-[11px] font-semibold text-slate-800 sm:px-3 sm:text-sm">
                    bb
                  </td>
                  <td className="border-r border-emerald-700/70 px-1 py-2 text-right text-[11px] font-semibold text-slate-700 sm:px-3 sm:text-sm">
                    {mode === 'admin' ? (
                      <input
                        type="text"
                        inputMode="numeric"
                        value={order.bbHarga > 0 ? formatNumber(order.bbHarga) : ''}
                        placeholder="0"
                        onChange={(e) =>
                          onUpdateHeader?.({ bbHarga: parseCurrencyInput(e.target.value) })
                        }
                        className="w-full rounded border border-emerald-400 bg-emerald-50/30 px-1 py-0.5 text-right text-[11px] font-bold text-emerald-900 focus:border-emerald-700 focus:bg-white focus:outline-none sm:max-w-[96px] sm:px-2 sm:text-xs"
                      />
                    ) : order.notaSubmitted && order.bbHarga > 0 ? (
                      formatNumber(order.bbHarga)
                    ) : (
                      ''
                    )}
                  </td>
                  <td className="px-1.5 py-2 text-right text-[11px] font-bold text-slate-900 sm:px-3 sm:text-sm">
                    {(mode === 'admin' || order.notaSubmitted) && bbTotal > 0
                      ? formatNumber(bbTotal)
                      : ''}
                  </td>
                </tr>

                {/* Natural Blank Paper Lines */}
                {Array.from({ length: blankRowCount }).map((_, idx) => (
                  <tr key={`blank-${idx}`} className="h-7 border-b border-emerald-700/50 sm:h-8">
                    <td className="border-r border-emerald-700/70"></td>
                    <td className="border-r border-emerald-700/70"></td>
                    <td className="border-r border-emerald-700/70"></td>
                    <td></td>
                  </tr>
                ))}

                {/* Jumlah Rp. (Subtotal) */}
                <tr className="border-t-2 border-b border-emerald-800 bg-emerald-50/40">
                  <td colSpan={2} className="px-1.5 py-2 text-[10px] leading-tight text-emerald-900 sm:px-3 sm:text-xs">
                    <span className="font-semibold">*ada</span> = belanja •{' '}
                    <span className="font-semibold">*selesai</span> = dimuat
                  </td>
                  <td className="border-r border-emerald-700/70 px-1.5 py-2 text-right text-[10px] font-extrabold text-emerald-950 sm:px-3 sm:text-xs">
                    Jumlah Rp.
                  </td>
                  <td className="px-1.5 py-2 text-right text-[11px] font-extrabold text-emerald-950 sm:px-3 sm:text-sm">
                    {mode === 'admin' || order.notaSubmitted ? formatRupiah(jumlahKeseluruhan) : '-'}
                  </td>
                </tr>

                {/* Belum tf */}
                <tr className="border-b border-emerald-700/60">
                  <td colSpan={2} className="px-1.5 py-1.5 sm:px-3"></td>
                  <td className="border-r border-emerald-700/70 px-1.5 py-1.5 text-right text-[10px] font-bold text-slate-700 sm:px-3 sm:text-xs">
                    Belum tf
                  </td>
                  <td className="px-1 py-1.5 text-right text-[11px] font-bold text-slate-900 sm:px-3 sm:text-xs">
                    {mode === 'admin' ? (
                      <input
                        type="text"
                        inputMode="numeric"
                        value={order.belumTf > 0 ? formatNumber(order.belumTf) : ''}
                        placeholder="0"
                        onChange={(e) =>
                          onUpdateHeader?.({ belumTf: parseCurrencyInput(e.target.value) })
                        }
                        className="w-full rounded border border-emerald-400 bg-white px-1 py-0.5 text-right text-[11px] font-bold focus:border-emerald-700 focus:outline-none sm:max-w-[110px] sm:px-2 sm:text-xs"
                      />
                    ) : order.notaSubmitted ? (
                      formatRupiah(order.belumTf || 0)
                    ) : (
                      '-'
                    )}
                  </td>
                </tr>

                {/* Jumlah + Nota Lalu */}
                <tr className="border-b border-emerald-700/60">
                  <td colSpan={2} className="px-1.5 py-1.5 sm:px-3"></td>
                  <td className="border-r border-emerald-700/70 px-1.5 py-1.5 text-right text-[10px] font-bold text-slate-700 sm:px-3 sm:text-xs">
                    Jumlah + Nota Lalu
                  </td>
                  <td className="px-1.5 py-1.5 text-right text-[11px] font-bold text-slate-900 sm:px-3 sm:text-xs">
                    {mode === 'admin' || order.notaSubmitted ? formatRupiah(totalPlusSebelum) : '-'}
                  </td>
                </tr>

                {/* Transfer */}
                <tr className="border-b-2 border-emerald-800">
                  <td colSpan={2} className="px-1.5 py-1.5 sm:px-3"></td>
                  <td className="border-r border-emerald-700/70 px-1.5 py-1.5 text-right text-[10px] font-bold text-emerald-800 sm:px-3 sm:text-xs">
                    Transfer
                  </td>
                  <td className="px-1 py-1.5 text-right text-[11px] font-bold text-emerald-700 sm:px-3 sm:text-xs">
                    {mode === 'admin' ? (
                      <input
                        type="text"
                        inputMode="numeric"
                        value={order.transfer > 0 ? formatNumber(order.transfer) : ''}
                        placeholder="0"
                        onChange={(e) =>
                          onUpdateHeader?.({ transfer: parseCurrencyInput(e.target.value) })
                        }
                        className="w-full rounded border border-emerald-400 bg-emerald-50/40 px-1 py-0.5 text-right text-[11px] font-bold text-emerald-800 focus:border-emerald-700 focus:outline-none sm:max-w-[110px] sm:px-2 sm:text-xs"
                      />
                    ) : order.notaSubmitted ? (
                      `- ${formatRupiah(order.transfer || 0)}`
                    ) : (
                      '-'
                    )}
                  </td>
                </tr>

                {/* TOTAL SELURUHNYA */}
                <tr className="bg-emerald-800 text-white">
                  <td
                    colSpan={3}
                    className="px-2 py-2 text-right text-[10px] font-extrabold tracking-wider uppercase sm:px-3 sm:py-2.5 sm:text-xs"
                  >
                    TOTAL SELURUHNYA Rp.
                  </td>
                  <td className="px-2 py-2 text-right text-xs font-extrabold sm:px-3 sm:py-2.5 sm:text-base">
                    {mode === 'admin' || order.notaSubmitted ? formatRupiah(totalSeluruhnya) : '-'}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        )}

        {/* Classic Signature Footer */}
        <div className="mt-6 grid grid-cols-2 gap-4 px-2 text-center text-[11px] font-bold text-emerald-950 sm:mt-8 sm:gap-6 sm:px-12 sm:text-xs">
          <div>
            <p>Tanda Terima</p>
            <div className="mx-auto mt-8 w-full max-w-[140px] truncate border-b border-dotted border-emerald-700 pb-1 text-[10px] font-semibold text-slate-600 sm:mt-10 sm:text-[11px]">
              {order.accountName}
            </div>
          </div>
          <div>
            <p>Hormat Kami,</p>
            <div className="mx-auto mt-8 w-full max-w-[140px] border-b border-dotted border-emerald-700 pb-1 text-[10px] font-semibold text-emerald-800 sm:mt-10 sm:text-[11px]">
              ROGA Fresh
            </div>
          </div>
        </div>
      </div>

      {/* Admin Submit Bar */}
      {mode === 'admin' && displayItems.length > 0 && (
        <div className="no-print flex flex-wrap items-center justify-between gap-3 border-t border-emerald-700/20 bg-emerald-50/60 px-3 py-3 sm:px-5">
          <p className="text-xs text-emerald-900">
            Isi <strong>Berat (Kg)</strong> dan <strong>Harga</strong> — kolom Jumlah otomatis
            mengalikan <strong>Berat × Harga</strong>.
          </p>
          <Button type="button" onClick={onSubmitNota}>
            <Send className="h-4 w-4" />
            {order.notaSubmitted ? 'Perbarui & Kirim Nota ke User' : 'Submit Nota ke Akun User'}
          </Button>
        </div>
      )}
    </div>
  );
};
