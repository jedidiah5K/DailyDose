// Loader for Warmer's word list: embeds words with Supabase's built-in gte-small model and stores them in
// dose_warmer_words. Run once on 2026-12-05 (5,181 words, content/warmer-words.txt), then replaced live by a
// stub that answers 410. To add words: put a fresh random secret's sha256 in HASH, deploy, POST words
// (10 per call fits the free tier's compute limit) with the secret in x-loader-secret, then deploy the stub again.
import { createClient } from 'npm:@supabase/supabase-js@2';

const HASH = 'PUT-THE-SHA256-OF-A-FRESH-SECRET-HERE';
const model = new Supabase.ai.Session('gte-small');
const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

const sha = async (s: string) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))).map(b => b.toString(16).padStart(2, '0')).join('');

Deno.serve(async req => {
  if (req.method !== 'POST' || await sha(req.headers.get('x-loader-secret') ?? '') !== HASH) return new Response('no', { status: 403 });
  const words = (await req.text()).split(/\s+/).map(w => w.trim().toLowerCase()).filter(w => /^[a-z]{2,14}$/.test(w)).slice(0, 400);
  const rows = [];
  for (const word of words) {
    const emb = await model.run(word, { mean_pool: true, normalize: true });
    rows.push({ word, emb: JSON.stringify(emb) });
  }
  const { error } = await db.from('dose_warmer_words').upsert(rows);
  return Response.json({ n: rows.length, error: error?.message ?? null });
});
