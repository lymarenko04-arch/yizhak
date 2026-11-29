// Реєстрація за телефоном і паролем — без SMS і без листів.
// Акаунт у Supabase отримує службову адресу 380XXXXXXXXX@phone.yizhak.org.ua (на неї нічого не надсилається),
// а входить людина звичайним signInWithPassword з цією адресою. Секретний ключ бази тут доступний лише серверу.
// Дії:
//   signup  — новий акаунт (ім'я, телефон, пароль, роль);
//   upgrade — старий акаунт «лише за телефоном» на цьому пристрої отримує пароль.
// Кожен запит перевіряє невидимий захист від ботів (Cloudflare Turnstile).
import { createClient } from 'npm:@supabase/supabase-js@2';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const out = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
const err = (code: string, status = 400) => out({ error: code }, status);
const phoneMail = (p: string) => p.slice(1) + '@phone.yizhak.org.ua';

// Секретний ключ бази: новий формат (SUPABASE_SECRET_KEYS) або старий service_role.
function serverKey() {
  try { const k = Object.values(JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}'))[0]; if (k) return String(k); } catch { /* старий формат */ }
  return Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
}

async function human(token: string, ip: string | null) {
  const secret = Deno.env.get('TURNSTILE_SECRET');
  if (!secret) return false;
  const body = new URLSearchParams({ secret, response: token || '' });
  if (ip) body.set('remoteip', ip);
  const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body });
  return (await r.json()).success === true;
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return err('method', 405);
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return err('bad_json'); }
  const action = String(b.action || ''), phone = String(b.phone || ''), password = String(b.password || '');
  if (!/^\+380\d{9}$/.test(phone)) return err('phone');
  if (password.length < 8 || password.length > 72) return err('password');
  if (!(await human(String(b.captcha || ''), req.headers.get('x-forwarded-for')?.split(',')[0] ?? null))) return err('captcha');

  const admin = createClient(Deno.env.get('SUPABASE_URL')!, serverKey(), { auth: { persistSession: false } });
  const email = phoneMail(phone);

  if (action === 'signup') {
    const name = String(b.name || '').trim();
    if (!name || name.length > 80) return err('name');
    const role = b.role === 'shop' ? 'shop' : 'buyer';
    const { error } = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { name, phone, role } });
    if (error) return err(/already|exists|registered/i.test(error.message) ? 'exists' : 'fail');
    return out({ ok: true, email });
  }

  if (action === 'upgrade') {
    const jwt = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
    const { data: u } = await admin.auth.getUser(jwt);
    const user = u?.user;
    if (!user) return err('auth', 401);
    if (user.email) return err('has_email');
    const { data: prof } = await admin.from('profiles').select('phone').eq('id', user.id).maybeSingle();
    if (!prof || prof.phone !== phone) return err('phone_mismatch');
    const { error } = await admin.auth.admin.updateUserById(user.id, { email, password, email_confirm: true });
    if (error) return err(/already|exists|registered/i.test(error.message) ? 'exists' : 'fail');
    return out({ ok: true, email });
  }
  return err('action');
});
