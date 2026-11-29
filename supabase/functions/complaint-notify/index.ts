// Лист команді Їжака про нову скаргу. Викликається застосунком одразу після скарги.
// Надсилає лише один раз на скаргу і лише для свіжих (до 10 хвилин). Ключ Resend зберігається в секреті RESEND_API_KEY.
import { createClient } from 'npm:@supabase/supabase-js@2';

const TO = 'yizhak.ukraine@gmail.com';
const REASONS: Record<string, string> = { spoiled: 'Зіпсоване або прострочене', mismatch: 'Не те, що в описі', price: 'Інша ціна або доплата', closed: 'Не видали набір', rude: 'Грубо поводилися', other: 'Інше' };
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const out = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
const esc = (s: unknown) => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));

function serverKey() {
  try { const k = Object.values(JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}'))[0]; if (k) return String(k); } catch { /* старий формат */ }
  return Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  let id = '';
  try { id = String((await req.json()).id || ''); } catch { return out({ error: 'bad_json' }, 400); }
  if (!/^[0-9a-f-]{36}$/i.test(id)) return out({ error: 'id' }, 400);
  const key = Deno.env.get('RESEND_API_KEY'); if (!key) return out({ error: 'no_key' }, 500);
  const db = createClient(Deno.env.get('SUPABASE_URL')!, serverKey(), { auth: { persistSession: false } });

  // Атомарно «забираємо» скаргу: лише якщо лист ще не надсилали і вона свіжа.
  const since = new Date(Date.now() - 10 * 60 * 1000).toISOString();
  const { data: c } = await db.from('complaints').update({ notified_at: new Date().toISOString() })
    .eq('id', id).is('notified_at', null).gte('created_at', since)
    .select('reason,details,created_at,shop:shops(name,shop_no,city,address,phone),offer:offers(title),who:profiles(name,client_no)').maybeSingle();
  if (!c) return out({ ok: true, skipped: true });

  const shop = (c as any).shop || {}, offer = (c as any).offer || {}, who = (c as any).who || {};
  const reason = REASONS[c.reason] || c.reason;
  const html = `<h2>Нова скарга в Їжаку</h2>
<p><b>Причина:</b> ${esc(reason)}</p>
${c.details ? `<p><b>Що написали:</b> ${esc(c.details)}</p>` : ''}
<p><b>Заклад:</b> ${esc(shop.name)}${shop.shop_no ? ` (№ ${esc(shop.shop_no)})` : ''}, ${esc(shop.city)}, ${esc(shop.address)}, тел. ${esc(shop.phone)}</p>
${offer.title ? `<p><b>Набір:</b> ${esc(offer.title)}</p>` : ''}
<p><b>Від:</b> ${esc(who.name || 'покупець')}${who.client_no ? ` (клієнт № ${esc(who.client_no)})` : ''}</p>
<p><a href="https://yizhak.org.ua/#/owner-complaints">Відкрити скарги в кабінеті власника</a></p>`;
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST', headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: 'Їжак <noreply@yizhak.org.ua>', to: [TO], subject: `Скарга: ${reason} · ${shop.name || 'заклад'}`, html }),
  });
  if (!r.ok) { await db.from('complaints').update({ notified_at: null }).eq('id', id); return out({ error: 'mail', status: r.status }, 502); }
  return out({ ok: true });
});
