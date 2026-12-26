// Plain text tables for the terminal.

export const percent = (share) => `${Math.round(share * 100)}%`;
export const oneDecimal = (value) => value.toFixed(1);

/** Rows of cells with a head. Numbers and percentages stand to the right. */
export function drawTable(head, rows) {
  const cells = [head, ...rows].map((row) => row.map((cell) => String(cell ?? '–')));
  const widths = head.map((_, i) => Math.max(...cells.map((row) => row[i].length)));
  const isNumeric = head.map((_, i) => rows.every((row) => /^[–\d.,%+\-/ ]*$/.test(String(row[i] ?? ''))));
  const draw = (row) => row.map((cell, i) => (isNumeric[i] ? cell.padStart(widths[i]) : cell.padEnd(widths[i]))).join('  ').trimEnd();
  return [draw(cells[0]), widths.map((width) => '-'.repeat(width)).join('  '), ...cells.slice(1).map(draw)].join('\n');
}
