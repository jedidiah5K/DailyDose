// Makes Both puzzles as SQL from content/both.json.
// Run: node tools/both-gen.mjs > both.local.sql   (days already played are left alone)
// Same answer format as Blend ("pizza 30, taco"), checked the same way: plain lowercase words,
// every alias points at a listed answer, at least 12 answers a prompt, 5 prompts a day.
import { readFileSync } from 'node:fs';

const src = JSON.parse(readFileSync(new URL('../content/both.json', import.meta.url), 'utf8'));
const dayAt = (from, i) => new Date(Date.parse(from) + i * 86400000).toISOString().slice(0, 10);
const WORD = /^[a-z]+( [a-z]+)*$/;
const bad = [];

const rows = src.days.map((prompts, i) => {
  if (prompts.length !== 5) bad.push(`day ${i + 1}: needs 5 prompts`);
  const out = prompts.map((p, k) => {
    const where = `day ${i + 1} prompt ${k + 1}`, answers = {}, alias = {};
    for (const part of p.a.split(',').map(s => s.trim()).filter(Boolean)) {
      const m = part.match(/^(.*?)(?:\s+(\d+))?$/), w = m[1].trim();
      if (!WORD.test(w)) bad.push(`${where}: "${w}" must be lowercase letters and spaces`);
      else if (!(w in answers)) answers[w] = m[2] ? +m[2] : 1;
    }
    for (const [from, to] of Object.entries(p.alias || {})) {
      if (!WORD.test(from)) bad.push(`${where}: alias "${from}" must be lowercase letters and spaces`);
      else if (!(to in answers)) bad.push(`${where}: alias "${from}" points at "${to}", which isn't listed`);
      else if (!(from in answers)) alias[from] = to;
    }
    if (Object.keys(answers).length < 12) bad.push(`${where}: too few answers`);
    return { q: p.q, answers, alias };
  });
  return `('both', '${dayAt(src.from, i)}', '${JSON.stringify({ prompts: out }).replace(/'/g, "''")}'::jsonb)`;
});

if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
console.log(`insert into public.dose_puzzles (game, day, content) values\n${rows.join(',\n')}
on conflict (game, day) do update set content = excluded.content
  where not exists (select 1 from public.dose_plays p where p.game = excluded.game and p.day = excluded.day);`);
