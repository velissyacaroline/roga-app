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
  // In Admin Nota: show checked items if any are checked, otherwise show all ordered items directly so calculation works right away
  const adminItems = checkedItems.length > 0 ? checkedItems : order.items;
  const displayItems = mode === 'admin' ? adminItems : order.items;

  const mainItems = displayItems.filter((i) => !i.isAdditional);
  const additionalItems = displayItems.filter((i) => i.isAdditional);

  const isAllLoaded =
    order.items.length > 0 && order.items.every((i) => i.checkedByAdmin && i.checkedByMuat);
  const isReady = order.notaSubmitted && isAllLoaded;

  const calcItems = mode === 'admin' ? adminItems : checkedItems.length > 0 ? checkedItems : order.items;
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

  // Pad with blank ruled lines so the nota feels like a natural paper receipt (min 8 item rows)
  const usedItemRows = mainItems.length + additionalItems.length;
  const blankRowCount = Math.max(0, 7 - usedItemRows);

  const renderStatusPill = (item: OrderItem) => {
    if (item.checkedByMuat) {
      return (
        <span className="ml-2 inline-block rounded border border-emerald-400 bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800">
          *selesai
        </span>
      );
    }
    if (item.checkedByAdmin) {
      return (
        <span className="ml-2 inline-block rounded border border-amber-400 bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
          *ada
        </span>
      );
    }
    return (
      <span className="ml-2 inline-block rounded border border-slate-300 bg-slate-50 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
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
        {/* BANYAKNYA (Jumlah + Berat Kg) */}
        <td className="border-r border-emerald-700/70 px-3 py-2 align-middle">
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <span
              className={`text-xs font-extrabold ${
                showRedAmount ? 'text-rose-600' : 'text-slate-400'
              }`}
            >
              {jumlahUnitStr}
            </span>

            {mode === 'admin' ? (
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={item.notaBeratKg || ''}
                  placeholder="0"
                  onChange={(e) =>
                    onUpdateItem?.(item.id, { notaBeratKg: parseFloat(e.target.value) || 0 })
                  }
                  className="w-16 rounded border border-emerald-400 bg-white px-1.5 py-0.5 text-right text-xs font-bold text-slate-900 focus:border-emerald-700 focus:outline-none"
                />
                <span className="text-[11px] font-semibold text-emerald-800">kg</span>
              </div>
            ) : (
              item.checkedByAdmin &&
              item.notaBeratKg > 0 &&
              item.inputMode === 'unit' && (
                <span className="text-xs font-semibold text-emerald-900">
                  ({formatNumber(item.notaBeratKg)} kg)
                </span>
              )
            )}
          </div>
        </td>

        {/* NAMA BARANG */}
        <td className="border-r border-emerald-700/70 px-3 py-2 align-middle">
          <div className="flex flex-wrap items-center justify-between gap-1">
            <span className="font-semibold text-slate-900">{formatItemDisplayName(item)}</span>
            <div className="flex items-center">
              {isAdditionalRow && (
                <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-amber-800">
                  Tambahan
                </span>
              )}
              {mode === 'user' && renderStatusPill(item)}
            </div>
          </div>
        </td>

        {/* HARGA */}
        <td className="border-r border-emerald-700/70 px-3 py-2 text-right align-middle">
          {mode === 'admin' ? (
            <input
              type="text"
              inputMode="numeric"
              value={item.notaHarga > 0 ? formatNumber(item.notaHarga) : ''}
              placeholder="5,000"
              onChange={(e) =>
                onUpdateItem?.(item.id, { notaHarga: parseCurrencyInput(e.target.value) })
              }
              className="w-24 rounded border border-emerald-400 bg-emerald-50/30 px-2 py-1 text-right text-xs font-bold text-emerald-900 focus:border-emerald-700 focus:bg-white focus:outline-none"
            />
          ) : (
            <span className="font-semibold text-slate-800">
              {order.notaSubmitted && item.notaHarga > 0 ? formatNumber(item.notaHarga) : ''}
            </span>
          )}
        </td>

        {/* JUMLAH (Total = Berat x Harga) */}
        <td className="px-3 py-2 text-right align-middle font-bold text-slate-900">
          {(mode === 'admin' || order.notaSubmitted) && rowTotal > 0
            ? formatNumber(rowTotal)
            : ''}
        </td>
      </tr>
    );
  };

  return (
    <div className="overflow-hidden rounded-xl border-2 border-emerald-700 bg-[#fdfefd] shadow-xs">
      {/* Top Bar Action / Status Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-700/20 bg-emerald-50/70 px-5 py-2.5">
        <div className="flex items-center gap-2">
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
          <div className="no-print flex flex-wrap items-center gap-2">
            {mode === 'admin' && checkedItems.length === 0 && onCheckAllItems && (
              <Button type="button" variant="outline" size="sm" onClick={onCheckAllItems}>
                <CheckSquare className="h-3.5 w-3.5 text-amber-600" />
                Tandai Semua Belanja (*ada)
              </Button>
            )}
            <Button type="button" variant="outline" size="sm" onClick={() => window.print()}>
              <Printer className="h-3.5 w-3.5" />
              Print / PDF
            </Button>
            <Button type="button" size="sm" onClick={() => downloadNotaFile(order)}>
              <Download className="h-3.5 w-3.5" />
              Download Nota
            </Button>
          </div>
        )}
      </div>

      {/* Natural Paper Nota Body */}
      <div className="p-5 sm:p-7">
        {/* Classic Nota Header: Kepada (right) & NOTA NO. (left) */}
        <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="text-xs font-extrabold tracking-widest text-emerald-800 uppercase">
              ROGA FRESH — BUAH &amp; SAYUR
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-base font-extrabold tracking-wide text-emerald-950 uppercase">
                NOTA NO.
              </span>
              <span className="min-w-[130px] border-b border-dotted border-emerald-700 pb-0.5 text-sm font-bold text-slate-900">
                {order.orderNumber}
              </span>
            </div>
          </div>

          <div className="min-w-[240px] space-y-1.5 text-sm">
            <div className="flex items-baseline gap-2">
              <span className="w-16 text-xs font-bold text-emerald-900">Tanggal</span>
              <span className="flex-1 border-b border-dotted border-emerald-700 pb-0.5 text-xs font-semibold text-slate-800">
                {formatLongDate(order.date)}
              </span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="w-16 text-xs font-bold text-emerald-900">Kepada</span>
              <span className="flex-1 border-b border-dotted border-emerald-700 pb-0.5 text-sm font-bold text-slate-900">
                {order.accountName && order.accountName !== order.merek
                  ? `${order.accountName} (${order.merek})`
                  : order.merek}
              </span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="w-16 text-xs font-bold text-emerald-900">WhatsApp</span>
              <span className="flex-1 border-b border-dotted border-emerald-700 pb-0.5 text-xs font-medium text-slate-700">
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
          <div className="overflow-x-auto custom-scrollbar">
            <table className="w-full min-w-[620px] border-collapse border-t-2 border-b-2 border-emerald-800 text-sm">
              <thead>
                <tr className="border-b-2 border-emerald-800 bg-emerald-50/60 text-xs font-extrabold tracking-wider text-emerald-950 uppercase">
                  <th className="w-44 border-r border-emerald-700/70 px-3 py-2.5 text-center">
                    BANYAKNYA
                  </th>
                  <th className="border-r border-emerald-700/70 px-3 py-2.5 text-center">
                    NAMA BARANG
                  </th>
                  <th className="w-32 border-r border-emerald-700/70 px-3 py-2.5 text-center">
                    HARGA
                  </th>
                  <th className="w-36 px-3 py-2.5 text-center">JUMLAH</th>
                </tr>
              </thead>

              <tbody>
                {/* Pesanan Utama */}
                {mainItems.map((item) => renderItemRow(item, false))}

                {/* Pesanan Tambahan (Kolom / Bagian Terpisah) */}
                {additionalItems.length > 0 && (
                  <>
                    <tr className="border-b border-emerald-700/70 bg-amber-50/80">
                      <td
                        colSpan={4}
                        className="px-3 py-1.5 text-[11px] font-extrabold tracking-wider text-amber-900 uppercase"
                      >
                        Pesanan Tambahan
                      </td>
                    </tr>
                    {additionalItems.map((item) => renderItemRow(item, true))}
                  </>
                )}

                {/* Komisi */}
                <tr className="border-b border-emerald-700/70">
                  <td className="border-r border-emerald-700/70 px-3 py-2 text-right text-xs font-semibold text-slate-700">
                    {mode === 'admin' ? (
                      <div className="flex items-center justify-end gap-1">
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
                          className="w-16 rounded border border-emerald-400 bg-white px-1.5 py-0.5 text-right text-xs font-bold focus:border-emerald-700 focus:outline-none"
                        />
                        <span className="text-[11px] text-emerald-800">kg</span>
                      </div>
                    ) : (
                      `${formatNumber(komisiBerat)} kg`
                    )}
                  </td>
                  <td className="border-r border-emerald-700/70 px-3 py-2 font-semibold text-slate-800">
                    Komisi
                  </td>
                  <td className="border-r border-emerald-700/70 px-3 py-2 text-right font-semibold text-slate-700">
                    {formatNumber(komisiRate)}
                  </td>
                  <td className="px-3 py-2 text-right font-bold text-slate-900">
                    {mode === 'admin' || order.notaSubmitted ? formatNumber(komisiTotal) : ''}
                  </td>
                </tr>

                {/* sorong + muat */}
                <tr className="border-b border-emerald-700/70">
                  <td className="border-r border-emerald-700/70 px-3 py-2"></td>
                  <td className="border-r border-emerald-700/70 px-3 py-2 font-semibold text-slate-800">
                    sorong + muat
                  </td>
                  <td className="border-r border-emerald-700/70 px-3 py-2"></td>
                  <td className="px-3 py-2 text-right font-bold text-slate-900">
                    {mode === 'admin' ? (
                      <input
                        type="text"
                        inputMode="numeric"
                        value={order.sorongMuat > 0 ? formatNumber(order.sorongMuat) : ''}
                        placeholder="0"
                        onChange={(e) =>
                          onUpdateHeader?.({ sorongMuat: parseCurrencyInput(e.target.value) })
                        }
                        className="w-28 rounded border border-emerald-400 bg-white px-2 py-0.5 text-right text-xs font-bold focus:border-emerald-700 focus:outline-none"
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
                  <td className="border-r border-emerald-700/70 px-3 py-2 text-right text-xs font-semibold text-slate-700">
                    {mode === 'admin' ? (
                      <div className="flex items-center justify-end gap-1">
                        <input
                          type="number"
                          min={0}
                          step="any"
                          value={order.bbBeratKg || ''}
                          placeholder="0"
                          onChange={(e) =>
                            onUpdateHeader?.({ bbBeratKg: parseFloat(e.target.value) || 0 })
                          }
                          className="w-16 rounded border border-emerald-400 bg-white px-1.5 py-0.5 text-right text-xs font-bold focus:border-emerald-700 focus:outline-none"
                        />
                        <span className="text-[11px] text-emerald-800">kg</span>
                      </div>
                    ) : order.notaSubmitted && order.bbBeratKg > 0 ? (
                      `${formatNumber(order.bbBeratKg)} kg`
                    ) : (
                      ''
                    )}
                  </td>
                  <td className="border-r border-emerald-700/70 px-3 py-2 font-semibold text-slate-800">
                    bb
                  </td>
                  <td className="border-r border-emerald-700/70 px-3 py-2 text-right font-semibold text-slate-700">
                    {mode === 'admin' ? (
                      <input
                        type="text"
                        inputMode="numeric"
                        value={order.bbHarga > 0 ? formatNumber(order.bbHarga) : ''}
                        placeholder="0"
                        onChange={(e) =>
                          onUpdateHeader?.({ bbHarga: parseCurrencyInput(e.target.value) })
                        }
                        className="w-24 rounded border border-emerald-400 bg-emerald-50/30 px-2 py-0.5 text-right text-xs font-bold text-emerald-900 focus:border-emerald-700 focus:bg-white focus:outline-none"
                      />
                    ) : order.notaSubmitted && order.bbHarga > 0 ? (
                      formatNumber(order.bbHarga)
                    ) : (
                      ''
                    )}
                  </td>
                  <td className="px-3 py-2 text-right font-bold text-slate-900">
                    {(mode === 'admin' || order.notaSubmitted) && bbTotal > 0
                      ? formatNumber(bbTotal)
                      : ''}
                  </td>
                </tr>

                {/* Natural Blank Paper Lines */}
                {Array.from({ length: blankRowCount }).map((_, idx) => (
                  <tr key={`blank-${idx}`} className="h-8 border-b border-emerald-700/50">
                    <td className="border-r border-emerald-700/70"></td>
                    <td className="border-r border-emerald-700/70"></td>
                    <td className="border-r border-emerald-700/70"></td>
                    <td></td>
                  </tr>
                ))}

                {/* Jumlah Rp. (Subtotal) */}
                <tr className="border-t-2 border-b border-emerald-800 bg-emerald-50/40">
                  <td colSpan={2} className="px-3 py-2 text-xs text-emerald-900">
                    <span className="font-semibold">*ada</span> = udah dibelanjakan •{' '}
                    <span className="font-semibold">*selesai</span> = udah dimuatkan
                  </td>
                  <td className="border-r border-emerald-700/70 px-3 py-2 text-right text-xs font-extrabold text-emerald-950">
                    Jumlah Rp.
                  </td>
                  <td className="px-3 py-2 text-right text-sm font-extrabold text-emerald-950">
                    {mode === 'admin' || order.notaSubmitted ? formatRupiah(jumlahKeseluruhan) : '-'}
                  </td>
                </tr>

                {/* Belum tf */}
                <tr className="border-b border-emerald-700/60">
                  <td colSpan={2} className="px-3 py-1.5"></td>
                  <td className="border-r border-emerald-700/70 px-3 py-1.5 text-right text-xs font-bold text-slate-700">
                    Belum tf
                  </td>
                  <td className="px-3 py-1.5 text-right text-xs font-bold text-slate-900">
                    {mode === 'admin' ? (
                      <input
                        type="text"
                        inputMode="numeric"
                        value={order.belumTf > 0 ? formatNumber(order.belumTf) : ''}
                        placeholder="0"
                        onChange={(e) =>
                          onUpdateHeader?.({ belumTf: parseCurrencyInput(e.target.value) })
                        }
                        className="w-28 rounded border border-emerald-400 bg-white px-2 py-0.5 text-right text-xs font-bold focus:border-emerald-700 focus:outline-none"
                      />
                    ) : order.notaSubmitted ? (
                      formatRupiah(order.belumTf || 0)
                    ) : (
                      '-'
                    )}
                  </td>
                </tr>

                {/* Jumlah keseluruhan + total nota sebelumnya */}
                <tr className="border-b border-emerald-700/60">
                  <td colSpan={2} className="px-3 py-1.5"></td>
                  <td className="border-r border-emerald-700/70 px-3 py-1.5 text-right text-xs font-bold text-slate-700">
                    Jumlah + Nota Lalu
                  </td>
                  <td className="px-3 py-1.5 text-right text-xs font-bold text-slate-900">
                    {mode === 'admin' || order.notaSubmitted ? formatRupiah(totalPlusSebelum) : '-'}
                  </td>
                </tr>

                {/* Transfer */}
                <tr className="border-b-2 border-emerald-800">
                  <td colSpan={2} className="px-3 py-1.5"></td>
                  <td className="border-r border-emerald-700/70 px-3 py-1.5 text-right text-xs font-bold text-emerald-800">
                    Transfer
                  </td>
                  <td className="px-3 py-1.5 text-right text-xs font-bold text-emerald-700">
                    {mode === 'admin' ? (
                      <input
                        type="text"
                        inputMode="numeric"
                        value={order.transfer > 0 ? formatNumber(order.transfer) : ''}
                        placeholder="0"
                        onChange={(e) =>
                          onUpdateHeader?.({ transfer: parseCurrencyInput(e.target.value) })
                        }
                        className="w-28 rounded border border-emerald-400 bg-emerald-50/40 px-2 py-0.5 text-right text-xs font-bold text-emerald-800 focus:border-emerald-700 focus:outline-none"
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
                  <td colSpan={3} className="px-3 py-2.5 text-right text-xs font-extrabold tracking-wider uppercase">
                    TOTAL SELURUHNYA Rp.
                  </td>
                  <td className="px-3 py-2.5 text-right text-base font-extrabold">
                    {mode === 'admin' || order.notaSubmitted ? formatRupiah(totalSeluruhnya) : '-'}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        )}

        {/* Classic Signature Footer matching reference image */}
        <div className="mt-8 grid grid-cols-2 gap-6 px-4 text-center text-xs font-bold text-emerald-950 sm:px-12">
          <div>
            <p>Tanda Terima</p>
            <div className="mx-auto mt-10 w-40 border-b border-dotted border-emerald-700 pb-1 text-[11px] font-semibold text-slate-600">
              {order.accountName}
            </div>
          </div>
          <div>
            <p>Hormat Kami,</p>
            <div className="mx-auto mt-10 w-40 border-b border-dotted border-emerald-700 pb-1 text-[11px] font-semibold text-emerald-800">
              ROGA Fresh
            </div>
          </div>
        </div>
      </div>

      {/* Admin Submit Bar */}
      {mode === 'admin' && displayItems.length > 0 && (
        <div className="no-print flex flex-wrap items-center justify-between gap-3 border-t border-emerald-700/20 bg-emerald-50/60 px-5 py-3">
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
