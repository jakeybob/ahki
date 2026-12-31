// Reads phrases and recordings out of the wikitext of one South Levantine entry.

/** Top-level {{templates}}, as { name, args, params }. */
export function templates(text) {
  const out = [];
  const stack = [];
  for (let i = 0; i < text.length - 1; i++) {
    const two = text.slice(i, i + 2);
    if (two === '{{') { stack.push(i); i++; }
    else if (two === '}}' && stack.length) {
      const start = stack.pop();
      if (!stack.length) out.push({ ...parseTemplate(text.slice(start + 2, i)), end: i + 2 });
      i++;
    }
  }
  return out;
}

function parseTemplate(body) {
  // Split on | except inside [[links]] and nested {{templates}}.
  const parts = [''];
  let depth = 0;
  for (let i = 0; i < body.length; i++) {
    const two = body.slice(i, i + 2);
    if (two === '[[' || two === '{{') { depth++; parts[parts.length - 1] += two; i++; }
    else if (two === ']]' || two === '}}') { depth--; parts[parts.length - 1] += two; i++; }
    else if (body[i] === '|' && depth === 0) parts.push('');
    else parts[parts.length - 1] += body[i];
  }
  const params = {};
  const args = [];
  for (const p of parts.slice(1)) {
    const named = /^\s*([a-z]+\d*)=([\s\S]*)$/.exec(p);
    if (named) params[named[1]] = named[2].trim();
    else args.push(p.trim());
  }
  return { name: parts[0].trim(), args, params };
}

/** Wikitext to plain text, or null if it holds markup this doesn't understand. */
export function plain(text = '') {
  const s = text
    .replace(/\{\{(?:q|qualifier|gloss|gl)\|([^{}|]*)\}\}/g, '($1)')
    .replace(/\[\[(?:[^\]|]*\|)?([^\]|]*)\]\]/g, '$1')
    .replace(/'{2,}/g, '').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
  return /[{}[\]<>=]/.test(s) ? null : s;
}

/** Examples and phrasebook phrases, as { arabic, tr, english, literally }. */
export function phrasesIn(text) {
  const all = templates(text);
  const found = all
    .filter((t) => ['ux', 'uxi', 'coi', 'co'].includes(t.name) && t.args[0] === 'ajp')
    .map((t) => ({ arabic: t.args[1], tr: t.params.tr, english: t.params.t ?? t.args[2], literally: t.params.lit }));

  if (all.some((t) => t.name === 'phrasebook' && t.args[0] === 'ajp')) {
    for (const t of all.filter((x) => x.name === 'head' && x.args[0] === 'ajp' && x.args[1] === 'phrase')) {
      const english = /^\s*#\s+(.+)$/m.exec(text.slice(t.end))?.[1];
      found.push({ arabic: t.params.head, tr: t.params.tr, english, phrasebook: true });
    }
  }
  return found
    .filter((p) => p.arabic && p.tr && p.english)
    .map((p) => ({
      arabic: plain(p.arabic), tr: plain(p.tr), english: plain(p.english),
      literally: p.literally ? plain(p.literally) : null, phrasebook: !!p.phrasebook,
    }))
    .filter((p) => p.arabic && p.tr && p.english);
}

/** Recordings, as { file, says, city }. `says` is the recorded text, taken from the file name. */
export function recordingsIn(text) {
  return templates(text)
    .filter((t) => t.name === 'audio' && t.args[0] === 'ajp' && t.args[1])
    .map((t) => ({
      file: t.args[1].replace(/_/g, ' '),
      says: /-([^-]+)\.\w+$/.exec(t.args[1])?.[1].replace(/_/g, ' ') ?? '',
      city: t.params.a ?? '',
    }));
}
