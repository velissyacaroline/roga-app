import { CustomerOrder, OrderItem } from '../types';
import {
  formatItemDisplayName,
  formatLongDate,
  formatNumber,
  formatOrderAmountBadge,
  formatRupiah,
} from './formatters';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildNotaPrintableHtml(order: CustomerOrder): string {
  const checkedItems = order.items.filter((i) => i.checkedByAdmin);
  const itemsToRender = checkedItems.length > 0 ? checkedItems : order.items;
  const mainItems = itemsToRender.filter((i) => !i.isAdditional);
  const additionalItems = itemsToRender.filter((i) => i.isAdditional);

  const totalBeratBarang = itemsToRender.reduce((sum, i) => sum + (i.notaBeratKg || 0), 0);
  const komisiBerat = order.komisiBeratKg ?? totalBeratBarang;
  const komisiRate = order.komisiRate || 300;
  const komisiTotal = komisiBerat * komisiRate;

  const itemsTotal = itemsToRender.reduce(
    (sum, i) => sum + (i.notaBeratKg || 0) * (i.notaHarga || 0),
    0
  );
  const bbTotal = (order.bbBeratKg || 0) * (order.bbHarga || 0);
  const jumlahKeseluruhan = itemsTotal + komisiTotal + (order.sorongMuat || 0) + bbTotal;
  const totalPlusSebelum = jumlahKeseluruhan + (order.belumTf || 0);
  const totalSeluruhnya = totalPlusSebelum - (order.transfer || 0);

  const blankRows = Math.max(0, 7 - itemsToRender.length);

  const renderRow = (item: OrderItem, isAdd: boolean) => {
    const rowTotal = (item.notaBeratKg || 0) * (item.notaHarga || 0);
    const jumlahStr = formatOrderAmountBadge(item, true, item.inputMode === 'kg');
    const kgNote =
      item.inputMode === 'unit' && item.notaBeratKg > 0
        ? ` <span style="color:#065f46;font-weight:600;">(${formatNumber(item.notaBeratKg)} kg)</span>`
        : '';
    return `
      <tr>
        <td>
          <span style="color:#dc2626;font-weight:700;">${escapeHtml(jumlahStr)}</span>${kgNote}
        </td>
        <td>
          <strong>${escapeHtml(formatItemDisplayName(item))}</strong>
          ${isAdd ? '<span style="background:#fef3c7;color:#92400e;font-size:10px;padding:1px 5px;border-radius:4px;margin-left:6px;">Tambahan</span>' : ''}
        </td>
        <td style="text-align:right;">${item.notaHarga > 0 ? formatNumber(item.notaHarga) : ''}</td>
        <td style="text-align:right;font-weight:700;">${rowTotal > 0 ? formatNumber(rowTotal) : ''}</td>
      </tr>
    `;
  };

  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Nota ${escapeHtml(order.merek)} - ${escapeHtml(order.date)}</title>
  <style>
    * { box-sizing: border-box; }
    body { font-family: Arial, Helvetica, sans-serif; margin: 12px; color: #0f172a; background: #fdfefd; }
    .sheet { border: 2px solid #15803d; border-radius: 12px; padding: 16px; max-width: 780px; margin: 0 auto; overflow: hidden; }
    .top { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-end; gap: 14px; margin-bottom: 14px; }
    .brand { font-size: 11px; font-weight: 800; color: #166534; letter-spacing: 0.08em; text-transform: uppercase; }
    .nota-no { margin-top: 8px; font-size: 14px; font-weight: 800; color: #052e16; }
    .dotted { border-bottom: 1px dotted #15803d; display: inline-block; min-width: 120px; padding-bottom: 2px; font-weight: 700; }
    .meta { font-size: 12px; flex: 1; min-width: 200px; max-width: 300px; }
    .meta-row { display: flex; gap: 8px; margin-bottom: 4px; }
    .meta-label { width: 60px; font-weight: 700; color: #14532d; flex-shrink: 0; }
    .meta-val { flex: 1; border-bottom: 1px dotted #15803d; padding-bottom: 2px; font-weight: 600; word-break: break-word; }
    table { width: 100%; table-layout: fixed; border-collapse: collapse; font-size: 11px; border-top: 2px solid #166534; border-bottom: 2px solid #166534; }
    th, td { border-right: 1px solid rgba(21,128,61,0.7); border-bottom: 1px solid rgba(21,128,61,0.65); padding: 6px 6px; word-wrap: break-word; }
    th:last-child, td:last-child { border-right: none; }
    th { background: rgba(236,253,245,0.7); color: #052e16; text-transform: uppercase; font-size: 10px; border-bottom: 2px solid #166534; }
    .blank-row td { height: 22px; }
    .summary-top { border-top: 2px solid #166534; background: rgba(236,253,245,0.5); font-weight: 700; }
    .grand-total { background: #166534; color: #fff; font-weight: 800; font-size: 13px; }
    .signatures { display: flex; justify-content: space-around; gap: 16px; margin-top: 28px; text-align: center; font-size: 12px; font-weight: 700; color: #052e16; }
    .sig-line { margin-top: 40px; width: 130px; max-width: 100%; border-bottom: 1px dotted #15803d; padding-bottom: 3px; font-size: 11px; font-weight: 600; color: #475569; }
    @media print { body { margin: 0; } .sheet { border-radius: 0; } }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="top">
      <div>
        <div class="brand">ROGA FRESH — BUAH &amp; SAYUR</div>
        <div class="nota-no">NOTA NO. <span class="dotted">${escapeHtml(order.orderNumber)}</span></div>
      </div>
      <div class="meta">
        <div class="meta-row"><span class="meta-label">Tanggal</span><span class="meta-val">${escapeHtml(formatLongDate(order.date))}</span></div>
        <div class="meta-row"><span class="meta-label">Kepada</span><span class="meta-val">${escapeHtml(
          order.accountName && order.accountName !== order.merek
            ? `${order.accountName} (${order.merek})`
            : order.merek
        )}</span></div>
        <div class="meta-row"><span class="meta-label">WhatsApp</span><span class="meta-val">${escapeHtml(order.whatsapp)}</span></div>
      </div>
    </div>

    <table>
      <thead>
        <tr>
          <th style="width:26%;">BANYAKNYA</th>
          <th style="width:32%;">NAMA BARANG</th>
          <th style="width:20%;">HARGA</th>
          <th style="width:22%;">JUMLAH</th>
        </tr>
      </thead>
      <tbody>
        ${mainItems.map((i) => renderRow(i, false)).join('')}
        ${
          additionalItems.length > 0
            ? `<tr><td colspan="4" style="background:#fef3c7;font-weight:700;font-size:11px;text-transform:uppercase;">Pesanan Tambahan</td></tr>` +
              additionalItems.map((i) => renderRow(i, true)).join('')
            : ''
        }
        <tr>
          <td style="text-align:right;">${formatNumber(komisiBerat)} kg</td>
          <td><strong>Komisi</strong></td>
          <td style="text-align:right;">${formatNumber(komisiRate)}</td>
          <td style="text-align:right;font-weight:700;">${formatNumber(komisiTotal)}</td>
        </tr>
        <tr>
          <td></td>
          <td><strong>sorong + muat</strong></td>
          <td></td>
          <td style="text-align:right;font-weight:700;">${order.sorongMuat > 0 ? formatNumber(order.sorongMuat) : ''}</td>
        </tr>
        <tr>
          <td style="text-align:right;">${order.bbBeratKg > 0 ? `${formatNumber(order.bbBeratKg)} kg` : ''}</td>
          <td><strong>bb</strong></td>
          <td style="text-align:right;">${order.bbHarga > 0 ? formatNumber(order.bbHarga) : ''}</td>
          <td style="text-align:right;font-weight:700;">${bbTotal > 0 ? formatNumber(bbTotal) : ''}</td>
        </tr>
        ${Array.from({ length: blankRows })
          .map(() => `<tr class="blank-row"><td></td><td></td><td></td><td></td></tr>`)
          .join('')}
        <tr class="summary-top">
          <td colspan="2" style="font-weight:400;font-size:11px;color:#14532d;">*ada = udah dibelanjakan • *selesai = udah dimuatkan</td>
          <td style="text-align:right;">Jumlah Rp.</td>
          <td style="text-align:right;">${formatRupiah(jumlahKeseluruhan)}</td>
        </tr>
        <tr>
          <td colspan="2"></td>
          <td style="text-align:right;font-weight:700;">Belum tf</td>
          <td style="text-align:right;font-weight:700;">${formatRupiah(order.belumTf || 0)}</td>
        </tr>
        <tr>
          <td colspan="2"></td>
          <td style="text-align:right;font-weight:700;">Jumlah + Nota Lalu</td>
          <td style="text-align:right;font-weight:700;">${formatRupiah(totalPlusSebelum)}</td>
        </tr>
        <tr>
          <td colspan="2"></td>
          <td style="text-align:right;font-weight:700;color:#15803d;">Transfer</td>
          <td style="text-align:right;font-weight:700;color:#15803d;">- ${formatRupiah(order.transfer || 0)}</td>
        </tr>
        <tr class="grand-total">
          <td colspan="3" style="text-align:right;">TOTAL SELURUHNYA Rp.</td>
          <td style="text-align:right;">${formatRupiah(totalSeluruhnya)}</td>
        </tr>
      </tbody>
    </table>

    <div class="signatures">
      <div>
        <div>Tanda Terima</div>
        <div class="sig-line">${escapeHtml(order.accountName)}</div>
      </div>
      <div>
        <div>Hormat Kami,</div>
        <div class="sig-line">ROGA Fresh</div>
      </div>
    </div>
  </div>
</body>
</html>`;
}

export function downloadNotaFile(order: CustomerOrder): void {
  const html = buildNotaPrintableHtml(order);
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const safeMerek = order.merek.replace(/[^a-zA-Z0-9_-]+/g, '_');
  link.href = url;
  link.download = `Nota_${safeMerek}_${order.date}.html`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
