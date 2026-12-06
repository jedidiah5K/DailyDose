// Embeds words for Warmer exactly like the server's gte-small (mean pooling, normalised): node tools/warmer-embed.mjs words.txt out.jsonl
// Needs @huggingface/transformers (not a dependency of the app: install it in a scratch folder). Output lines: [word, [384 numbers]].
import { pipeline } from '@huggingface/transformers';
import fs from 'fs';
const words = fs.readFileSync(process.argv[2], 'utf8').split(/\s+/).filter(Boolean);
const fx = await pipeline('feature-extraction', 'Supabase/gte-small', { dtype: 'fp32' });
const out = fs.createWriteStream(process.argv[3]);
for (let i = 0; i < words.length; i += 64) {
  const batch = words.slice(i, i + 64);
  const t = await fx(batch, { pooling: 'mean', normalize: true });
  const v = t.tolist();
  batch.forEach((w, k) => out.write(JSON.stringify([w, v[k].map(x => +x.toFixed(6))]) + '\n'));
  if (i % 6400 === 0) console.log(i);
}
out.end();
