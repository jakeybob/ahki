// Just enough CSV for a file that is edited by hand in Numbers or Excel.

export function parseCsv(text) {
  const rows = [['']];
  let quoted = false;
  const s = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  // Numbers and Excel may save with semicolons, depending on region.
  const sep = s.split('\n', 1)[0].includes(';') ? ';' : ',';
  for (let i = 0; i < s.length; i++) {
    const row = rows[rows.length - 1];
    if (quoted) {
      if (s[i] === '"' && s[i + 1] === '"') { row[row.length - 1] += '"'; i++; }
      else if (s[i] === '"') quoted = false;
      else row[row.length - 1] += s[i];
    } else if (s[i] === '"') quoted = true;
    else if (s[i] === sep) row.push('');
    else if (s[i] === '\n') rows.push(['']);
    else row[row.length - 1] += s[i];
  }
  const [head, ...body] = rows.filter((r) => r.some(Boolean));
  return (body ?? []).map((r) => Object.fromEntries(head.map((h, i) => [h, (r[i] ?? '').trim()])));
}

export function formatCsv(columns, rows) {
  const cell = (v = '') => (/[",;\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  // The BOM makes Excel and Numbers read the Arabic as UTF-8.
  return '\uFEFF' + [columns, ...rows.map((r) => columns.map((c) => r[c]))].map((r) => r.map(cell).join(',')).join('\n') + '\n';
}
