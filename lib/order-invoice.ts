import { CheckoutForm, Outlet, ResolvedOrder, formatDateID, formatRupiah } from './order';

type InvoiceCanvasContext = CanvasRenderingContext2D;

function wrapText(context: InvoiceCanvasContext, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';

  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (context.measureText(candidate).width <= maxWidth) {
      line = candidate;
      continue;
    }

    if (line) lines.push(line);
    line = '';
    for (const character of word) {
      const next = `${line}${character}`;
      if (context.measureText(next).width > maxWidth && line) {
        lines.push(line);
        line = character;
      } else {
        line = next;
      }
    }
  }

  if (line) lines.push(line);
  return lines.length > 0 ? lines : ['-'];
}

export async function createOrderInvoiceImage(
  order: ResolvedOrder,
  form: CheckoutForm,
  outlet: Outlet,
): Promise<File> {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Browser tidak dapat membuat gambar invoice.');

  const width = 900;
  const padding = 60;
  const contentWidth = width - padding * 2;
  const labelWidth = 230;
  const valueWidth = contentWidth - labelWidth - 24;
  const itemNameWidth = contentWidth - 220;
  const rows = [
    { label: 'Nama', value: form.customerName.trim() || '-' },
    { label: 'Catatan', value: form.orderNotes.trim() || '-' },
    { label: 'No telp', value: form.customerPhone.trim() || '-' },
    { label: 'Jenis Pembayaran', value: `${form.paymentMethod.toUpperCase()} (Wajib Kirim Bukti Transfer)` },
    {
      label: 'Waktu pengambilan',
      value: `${formatDateID(form.bookingDate)} @ ${form.bookingTime}`,
    },
    { label: 'Outlet', value: outlet.name || '-' },
    { label: 'metode', value: form.deliveryMethod || '-' },
    { label: 'Alamat Toko', value: outlet.address || '-' },
  ];

  context.font = '600 25px Arial, sans-serif';
  const itemLayouts = order.lines.map((line) => ({
    line,
    name: wrapText(
      context,
      `${line.name} x${line.quantity} @ ${formatRupiah(line.unitPrice)}`,
      itemNameWidth,
    ),
  }));
  context.font = '600 23px Arial, sans-serif';
  const rowLayouts = rows.map((row) => ({
    ...row,
    valueLines: wrapText(context, row.value, valueWidth),
  }));
  context.font = '400 22px Arial, sans-serif';
  const footerLines = [
    ...wrapText(context, 'Terima kasih sudah order di Svarga Dimsum🥟', contentWidth),
    ...wrapText(
      context,
      'Semoga Suka dengan Produk kami, Mohon bantuan Story di instagram/Whatapps, Karna support dari kalian adalah semangat kami🙌🏻',
      contentWidth,
    ),
  ];

  const itemHeight = 38;
  const rowHeight = 36;
  const headerHeight = 190;
  const top = 255;
  const footerHeight = footerLines.length * 34 + 44;
  const itemsHeight = itemLayouts.reduce(
    (height, item) => height + Math.max(item.name.length * itemHeight, itemHeight) + 10,
    0,
  );
  const rowsHeight = rowLayouts.reduce(
    (height, row) => height + row.valueLines.length * rowHeight + 20,
    0,
  );
  const height = top + itemsHeight + 92 + rowsHeight + footerHeight + 60;

  canvas.width = width;
  canvas.height = height;
  context.fillStyle = '#fff8f4';
  context.fillRect(0, 0, width, height);
  context.fillStyle = '#ffffff';
  context.fillRect(28, 28, width - 56, height - 56);

  context.fillStyle = '#fff0e8';
  context.fillRect(28, 28, width - 56, headerHeight);
  context.fillStyle = '#e85a25';
  context.fillRect(28, 28, 12, headerHeight);
  context.textBaseline = 'top';
  context.fillStyle = '#9b5335';
  context.font = '700 22px Arial, sans-serif';
  context.fillText('INVOICE PEMESANAN', padding, 62);
  context.fillStyle = '#2B1717';
  context.font = '700 38px Arial, sans-serif';
  context.fillText('SVARGA DIMSUM', padding, 100);
  context.fillStyle = '#8d6859';
  context.font = '400 22px Arial, sans-serif';
  context.fillText('Hallo admin SVARGA DIMSUM', padding, 154);

  let y = top;
  context.setLineDash([8, 8]);
  context.strokeStyle = '#e6c8b7';
  context.beginPath();
  context.moveTo(padding, y - 25);
  context.lineTo(width - padding, y - 25);
  context.stroke();
  context.setLineDash([]);

  context.fillStyle = '#9b5335';
  context.font = '700 20px Arial, sans-serif';
  context.fillText('PESANAN', padding, y);
  y += 38;

  for (const item of itemLayouts) {
    context.fillStyle = '#5b453d';
    context.font = '600 25px Arial, sans-serif';
    item.name.forEach((line, index) => context.fillText(line, padding, y + index * itemHeight));
    context.fillStyle = '#38231c';
    context.font = '700 24px Arial, sans-serif';
    context.textAlign = 'right';
    context.fillText(formatRupiah(item.line.lineTotal), width - padding, y);
    context.textAlign = 'left';
    y += Math.max(item.name.length * itemHeight, itemHeight) + 10;
  }

  context.strokeStyle = '#eadfd9';
  context.beginPath();
  context.moveTo(padding, y);
  context.lineTo(width - padding, y);
  context.stroke();
  y += 22;
  context.fillStyle = '#2B1717';
  context.font = '700 26px Arial, sans-serif';
  context.fillText(`Total (${order.totalQty} item)`, padding, y);
  context.fillStyle = '#e85a25';
  context.textAlign = 'right';
  context.fillText(formatRupiah(order.subtotal), width - padding, y);
  context.textAlign = 'left';
  y += 62;

  context.strokeStyle = '#f1e8e3';
  context.beginPath();
  context.moveTo(padding, y - 12);
  context.lineTo(width - padding, y - 12);
  context.stroke();

  for (const row of rowLayouts) {
    context.fillStyle = '#947669';
    context.font = '400 23px Arial, sans-serif';
    context.fillText(row.label, padding, y);
    context.fillStyle = '#38231c';
    context.font = '600 23px Arial, sans-serif';
    row.valueLines.forEach((line, index) => {
      context.fillText(line, padding + labelWidth + 24, y + index * rowHeight);
    });
    y += row.valueLines.length * rowHeight + 20;
  }

  context.fillStyle = '#fffaf6';
  context.fillRect(28, height - footerHeight - 28, width - 56, footerHeight);
  context.strokeStyle = '#e6c8b7';
  context.setLineDash([8, 8]);
  context.beginPath();
  context.moveTo(padding, height - footerHeight - 28);
  context.lineTo(width - padding, height - footerHeight - 28);
  context.stroke();
  context.setLineDash([]);
  context.fillStyle = '#765244';
  context.font = '400 22px Arial, sans-serif';
  footerLines.forEach((line, index) => {
    context.fillText(line, padding, height - footerHeight + 4 + index * 34);
  });

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((result) => {
      if (result) resolve(result);
      else reject(new Error('Gambar invoice gagal dibuat. Silakan coba lagi.'));
    }, 'image/png');
  });

  return new File([blob], 'invoice-svarga-dimsum.png', { type: 'image/png' });
}
