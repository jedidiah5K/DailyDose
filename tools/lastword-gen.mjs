// Makes Last Word puzzles as SQL from content/lastword.json.
// Run: node tools/lastword-gen.mjs > lastword.local.sql   (days already played are left alone)
// Stops on a mistake: 3 lists a day, every list needs a question, an emoji and 3+ answers, no answer twice.
import { readFileSync } from 'node:fs';

const src = JSON.parse(readFileSync(new URL('../content/lastword.json', import.meta.url), 'utf8'));
const dayAt = (from, i) => new Date(Date.parse(from) + i * 86400000).toISOString().slice(0, 10);
const clean = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim().replace(/^(the|a|an) /, '');
const bad = [];

const rows = src.days.map((lists, i) => {
  if (lists.length !== 3) bad.push(`day ${i + 1}: needs 3 lists`);
  lists.forEach((l, k) => {
    const where = `day ${i + 1} list ${k + 1}`;
    if (!l.q || !l.e || !Array.isArray(l.a) || l.a.length < 3) bad.push(`${where}: needs q, e and 3+ answers`);
    const seen = new Map();
    l.a.forEach((names, n) => names.forEach(s => {
      const c = clean(s);
      if (!c) bad.push(`${where}: "${s}" is empty once cleaned`);
      else if (seen.has(c) && seen.get(c) !== n) bad.push(`${where}: "${s}" names two answers`);
      seen.set(c, n);
    }));
  });
  return `('lastword', '${dayAt(src.from, i)}', '${JSON.stringify({ lists }).replace(/'/g, "''")}'::jsonb)`;
});

if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
console.log(`insert into public.dose_puzzles (game, day, content) values\n${rows.join(',\n')}
on conflict (game, day) do update set content = excluded.content
  where not exists (select 1 from public.dose_plays p where p.game = excluded.game and p.day = excluded.day);`);
