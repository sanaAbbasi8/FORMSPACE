import { calculateBudget, CATEGORIES } from './budget-calculator.js';
import { MATERIALS } from './layout.js';
import { rupees } from './dom.js';

export function exportReport({ name, template, design, image, created, profile }) {
  if (!window.jspdf) throw new Error('The PDF library did not load. Check your internet connection and reload.');
  const doc = new window.jspdf.jsPDF();
  let y = 20;

  const space = height => {
    if (y + height <= 280) return;
    doc.addPage();
    y = 20;
  };
  const text = (value, { size = 10, bold = false, right } = {}) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(size);
    const rows = doc.splitTextToSize(String(value), right ? 130 : 180);
    space(rows.length * size * .5);
    doc.text(rows, 15, y);
    if (right) doc.text(right, 195, y, { align: 'right' });
    y += rows.length * size * .5 + 1;
  };
  const heading = value => {
    y += 4;
    space(20);
    text(value, { size: 13, bold: true });
  };

  const { room, finishes, lighting } = design;
  const { lines, subtotals, total } = calculateBudget(design);

  text('FORMSPACE 3D', { size: 20, bold: true });
  text(name, { size: 14 });
  if (profile.name || profile.business) text(`Prepared by: ${[profile.name, profile.business, profile.email].filter(Boolean).join(', ')}`);
  text(`Created: ${new Date(created).toLocaleDateString('en-GB')}`);
  text(`Template: ${template || 'None (custom room)'}`);
  text(`Room: ${room.width} m wide × ${room.length} m long × ${room.height} m high`);

  if (image) {
    const width = 180, height = Math.min(120, width * image.ratio);
    y += 3;
    space(height);
    doc.addImage(image.data, 'JPEG', 15 + (width - height / image.ratio) / 2, y, height / image.ratio, height);
    y += height + 4;
  } else text('3D screenshot not available on this device.');

  heading('Furniture');
  const furniture = lines.filter(l => l.key.startsWith('item:'));
  if (!furniture.length) text('No furniture placed.');
  furniture.forEach(l => text(l.label, { right: `${l.quantity} ${l.unit}` }));

  heading('Materials and lighting');
  for (const [surface, { material }] of Object.entries(finishes))
    text(surface[0].toUpperCase() + surface.slice(1), { right: MATERIALS[material].label });
  text('Light tone', { right: lighting.tone });

  heading('Estimated budget');
  for (const category of CATEGORIES) {
    text(category, { bold: true, right: rupees(subtotals[category]) });
    lines.filter(l => l.category === category)
      .forEach(l => text(`${l.label} (${l.quantity} ${l.unit} × ${rupees(l.price)})`, { size: 9, right: rupees(l.total) }));
  }
  y += 2;
  text('Total estimated cost', { size: 13, bold: true, right: rupees(total) });
  y += 4;
  text('All prices are estimates, not verified supplier quotations. Doors, windows, labour and taxes are not included.', { size: 9 });

  doc.save(`${name.replace(/[^\p{L}\p{N} _-]/gu, '').trim() || 'formspace'}.pdf`);
}
