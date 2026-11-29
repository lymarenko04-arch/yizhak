// Спільні дрібниці інтерфейсу: екранування, формати, іконки, довідники.

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const num = n => Math.round(Number(n) || 0).toLocaleString('uk-UA');
export const money = n => `${num(n)} ₴`;
export const kg = n => `${(Math.round((Number(n) || 0) * 10) / 10).toLocaleString('uk-UA')} кг`;

export function toast(msg, ms = Math.max(4000, String(msg).length * 70)) {
  document.querySelector('.toast')?.remove();
  const d = document.createElement('div');
  d.className = 'toast'; d.setAttribute('role', 'status'); d.textContent = msg;
  document.body.appendChild(d);
  setTimeout(() => d.remove(), ms);
}

export const CATS = {
  // Порядок: що найшвидше псується й найчастіше віддається — першим.
  bake: 'Випічка і хліб', dairy: 'Молочне', meat: 'М’ясо й ковбаси', ready: 'Готова їжа',
  veg: 'Овочі й фрукти', mix: 'Мікс-набір', grocery: 'Бакалія',
};
export const GROUPS = {
  pens: 'Пенсіонер', dis: 'Особа з інвалідністю', idp: 'Внутрішньо переміщена особа (ВПО)', orph: 'Дитина-сирота (через опікуна)', big: 'Багатодітна сім’я',
};
export const GROUP_DOCS = {
  pens: 'пенсійне посвідчення', dis: 'посвідчення або довідка про інвалідність', idp: 'довідка ВПО (паперова або в «Дії»)',
  orph: 'документ опікуна', big: 'посвідчення багатодітної сім’ї',
};
// Скільки днів запасу терміну придатності потрібно після дня видачі (за категорією набору).
export const EXPIRY_DAYS = { dairy: 2, meat: 2, mix: 1 };
export const expiryRule = cat => EXPIRY_DAYS[cat] === 2 ? 'Молочне, м’ясо й ковбаси: щонайменше 2 дні запасу після дня видачі.'
  : EXPIRY_DAYS[cat] === 1 ? 'Мікс-набір: щонайменше 1 день запасу після дня видачі (якщо є молочне чи м’ясо — 2 дні).'
  : 'У день видачі все в наборі має бути ще придатним.';
export const GMAPS_RE = /^https:\/\/([a-z]+\.)?(google\.[a-z.]+\/maps|maps\.google\.[a-z.]+|maps\.app\.goo\.gl|goo\.gl\/maps|share\.google)/i;
export const VERIFY_KG = 100;
// Таблиця свіжості: однакова для продавців і покупців. Ці ж числа перевіряє база (expiry_rule).
export const FRESH_TABLE = `<table class="tbl fresh"><tr><th>Що в наборі</th><th>Мінімальний запас терміну</th></tr>
<tr><td>Молочне, м’ясо, ковбаси, риба</td><td><b>2 дні</b> після дня видачі</td></tr>
<tr><td>Мікс-набір</td><td><b>1 день</b> після дня видачі</td></tr>
<tr><td>Хліб і випічка, овочі й фрукти, бакалія</td><td>придатне <b>в день видачі</b></td></tr>
<tr><td>Готова їжа</td><td>приготована <b>в день видачі</b></td></tr></table>`;

// Повні правила для закладів. Заклад погоджується з ними при реєстрації.
export const TERMS_HTML = `
<p class="meta">Редакція від 29 листопада 2026 року. Погоджуючись, заклад приймає всі пункти нижче.</p>
<h3>1. Що таке Їжак</h3>
<ul>
<li>Їжак — інформаційний сервіс бронювання. Він показує набори продуктів, приймає бронь і перевіряє код при видачі.</li>
<li>Їжак <b>не продавець</b> і не сторона угоди купівлі-продажу. Угода укладається між закладом і покупцем у момент видачі.</li>
<li>Оплата відбувається в закладі (готівкою або карткою). Комісія сервісу в пілотний період — 0%. Про зміну комісії заклад дізнається заздалегідь.</li>
</ul>
<h3>2. Відповідальність закладу</h3>
<ul>
<li>Заклад сам відповідає за <b>податки, реєстрацію, РРО/ПРРО і чеки</b>.</li>
<li>Заклад сам відповідає за <b>якість і безпечність їжі</b>, терміни придатності та умови зберігання.</li>
<li>Заклад відповідає за <b>достовірність</b> цін, складу набору, ваги та сертифіката халяль.</li>
<li>Заклад видає набір лише за кодом із застосунку і натискає «Видати» одразу після видачі.</li>
</ul>
<h3>3. Терміни придатності</h3>
<p>У кожному наборі заклад вказує <b>найближчий термін придатності</b> серед продуктів. Застосунок не дозволить опублікувати набір, якщо термін коротший за мінімальний:</p>
${FRESH_TABLE}
<p class="meta">Приклад: видача сьогодні, молоко «вжити до» завтра — опублікувати не можна. Молоко до післязавтра — можна.</p>
<h3>4. Що заборонено в наборах</h3>
<ul>
<li>Продукти з простроченим терміном «вжити до» або «придатне до».</li>
<li>Пошкоджена, здута чи відкрита упаковка; сліди цвілі, гнилі, псування; сторонній запах.</li>
<li>Розморожене й повторно заморожене; продукти без маркування або з невідомим походженням.</li>
<li>Залишки з тарілок відвідувачів; готові страви, які стояли без холоду понад 2 години.</li>
<li>Дитяче харчування з терміном менше <b>7 днів</b> після дня видачі.</li>
<li>Алкоголь, тютюн, ліки, біодобавки.</li>
</ul>
<h3>5. Зберігання і видача</h3>
<ul>
<li>Молочне, м’ясо, риба, готові страви зберігаються в холодильнику <b>до +6 °C</b> аж до видачі.</li>
<li>Набір видається в чистому пакеті чи коробці. Покупець може переглянути вміст при отриманні.</li>
<li>Якщо набір не відповідає опису або правилам, покупець може відмовитися, і заклад не бере оплату.</li>
</ul>
<h3>6. Опис і ціна</h3>
<ul>
<li>Опис відповідає вмісту. Алергени (горіхи, глютен, молоко, яйця, риба) варто згадати в описі.</li>
<li>«Звичайна ціна» — справжня ціна цих продуктів у вашому закладі, без завищення.</li>
<li>Безкоштовні набори видаються лише пільговикам після перегляду документа (копії не робляться).</li>
</ul>
<h3>7. Позначка «Перевірений»</h3>
<p>Ставиться автоматично, коли заклад видав через Їжак щонайменше <b>${VERIFY_KG} кг</b> їжі і додав посилання на свій заклад у <b>Google Maps</b>. Їжак може зняти позначку у разі скарг.</p>
<h3>8. Анонімні перевірки</h3>
<ul>
<li>Їжак може <b>в будь-який момент і без попередження</b> перевірити будь-який заклад: наш представник бронює набір через застосунок як звичайний покупець.</li>
<li>Перевіряємо, чи набір <b>відповідає опису</b> і вазі, чи дотримано <b>термінів придатності</b>, чи ціла упаковка, як зберігаються продукти і чи правильна «звичайна ціна».</li>
<li>Набір на перевірці оплачується як звичайний. Заклад не має права відмовити у видачі.</li>
<li>За результатами Їжак може залишити або зняти позначку «Перевірений», попередити заклад або приховати його.</li>
</ul>
<h3>9. Порушення</h3>
<ul>
<li>Їжак має право <b>приховати заклад</b> без пояснень: у разі скарг, отруєння, обману, неприйнятного вмісту чи порушення цих правил.</li>
<li>Їжак може змінювати правила; про зміни заклад дізнається в застосунку.</li>
</ul>`;

// Коротко для покупців: що гарантує застосунок.
// Політика конфіденційності (Закон України «Про захист персональних даних»).
export const PRIVACY_HTML = `
<p class="meta">Редакція від 29 листопада 2026 року.</p>
<h3>1. Хто обробляє дані</h3>
<p>Команда сервісу «Їжак» (yizhak.org.ua). Зв’язок: <a href="mailto:yizhak.ukraine@gmail.com">yizhak.ukraine@gmail.com</a>.</p>
<h3>2. Які дані ми збираємо</h3>
<ul>
<li><b>Покупці:</b> ім’я, телефон, місто; пошта і пароль, якщо ви реєструєтеся з поштою (пароль зберігається лише в зашифрованому вигляді).</li>
<li><b>Пільгова категорія</b>, якщо ви її вказали. Документи ми <b>не фотографуємо і не зберігаємо</b>: заклад лише дивиться на документ при видачі.</li>
<li><b>Заклади:</b> назва, тип, адреса, точка на мапі, телефон, посилання на Google Maps.</li>
<li>Броні, видані набори, оцінки, відгуки і скарги.</li>
</ul>
<h3>3. Навіщо</h3>
<ul>
<li>Щоб ви могли бронювати набори, а заклад знав, кому видати набір.</li>
<li>Щоб безкоштовні набори отримували саме пільговики.</li>
<li>Щоб розглядати скарги і захищати покупців від недобросовісних закладів.</li>
<li>Для загальної статистики: скільки їжі врятовано. У звітах немає імен і телефонів.</li>
</ul>
<p>Підстава — ваша згода, яку ви даєте під час реєстрації. Ви можете відкликати її в будь-який момент.</p>
<h3>4. Хто бачить ваші дані</h3>
<ul>
<li><b>Заклад</b>, у якому ви забронювали набір: ваше ім’я, номер клієнта і пільгову категорію (для безкоштовних наборів). Телефон і пошту заклад не бачить.</li>
<li><b>Команда Їжака</b>: для підтримки, розгляду скарг і захисту від шахрайства.</li>
<li><b>Технічні сервіси</b>, на яких працює Їжак: Supabase (база даних), Resend (листи), GitHub Pages (сайт), Cloudflare Turnstile (невидимий захист від ботів під час входу; діє <a href="https://www.cloudflare.com/turnstile-privacy-policy/" target="_blank" rel="noopener">Turnstile Privacy Addendum</a>). Мапа завантажується з OpenStreetMap, шрифти — з Google Fonts: ці сервіси бачать лише вашу IP-адресу.</li>
<li>Ми <b>не продаємо</b> дані і не передаємо їх рекламним мережам. Рекламних трекерів на сайті немає.</li>
</ul>
<h3>5. Скільки зберігаємо</h3>
<p>Поки у вас є акаунт. Після видалення акаунта ми видаляємо профіль; знеособлену статистику (кілограми, кількість наборів) залишаємо.</p>
<h3>6. Ваші права</h3>
<p>Ви можете дізнатися, які дані ми маємо, виправити їх, видалити акаунт або відкликати згоду. Напишіть на <a href="mailto:yizhak.ukraine@gmail.com">yizhak.ukraine@gmail.com</a> з пошти чи телефону, прив’язаних до акаунта. Відповідаємо протягом 30 днів. Якщо вважаєте, що ваші права порушено, можете звернутися до Уповноваженого Верховної Ради України з прав людини.</p>
<h3>7. Що зберігається на вашому телефоні</h3>
<p>Лише дані для входу в акаунт і налаштування застосунку. Рекламних cookie немає.</p>`;

export const BUYER_RULES_HTML = `<p style="margin:0 0 8px">Заклади в Їжаку погодилися з правилами свіжості. Застосунок <b>не дозволить</b> викласти набір із коротшим терміном:</p>
${FRESH_TABLE}
<p class="meta" style="margin:8px 0 0">Ви можете переглянути набір при отриманні й відмовитися, якщо він не відповідає опису.</p>`;
export const SHOP_TYPES = ['Пекарня', 'Супермаркет', 'Мінімаркет', 'Кафе / ресторан', 'Їдальня', 'Ринок', 'Ферма', 'М’ясна лавка', 'Кондитерська'];

const CAT_LOOK = {
  bake: ['bread', '#C98A3D'], dairy: ['milk', '#3D7F86'], veg: ['veg', '#4F9A45'], ready: ['bowl', '#C4613A'],
  meat: ['meat', '#7A4A24'], grocery: ['cart', '#8A6E3B'], mix: ['bag', '#2F6B3F'],
};
const PIC = {
  bread: '<path d="M5 12a7 5 0 0 1 14 0v6H5z"/><path d="M9 12v6M15 12v6"/>',
  milk: '<path d="M9 3h6v3l2 3v12H7V9l2-3z"/><path d="M7 13h10"/>',
  cart: '<path d="M3 5h2l2 10h11l2-7H6"/><circle cx="9" cy="19" r="1.4"/><circle cx="17" cy="19" r="1.4"/>',
  veg: '<path d="M6 18l8-8 2 2-8 8-3 1z"/><path d="M14 10l3-5M14 10l5-2"/>',
  bowl: '<path d="M3 12h18a9 6 0 0 1-18 0z"/><path d="M9 4c0 2 1.5 2 1.5 4M14 4c0 2 1.5 2 1.5 4"/>',
  meat: '<path d="M15 4a5 5 0 0 1 5 5c0 4-4 6-7 6l-4 4"/><path d="M9 19l-2 2-2-2 1-1-1-1 2-2 2 2"/><path d="M15 4c-4 0-6 4-6 7"/>',
  bag: '<path d="M4 7h16l-1.5 11a2 2 0 0 1-2 1.7h-9a2 2 0 0 1-2-1.7z"/><path d="M9 7a3 3 0 0 1 6 0"/>',
  gift: '<rect x="3" y="8" width="18" height="5" rx="1"/><path d="M5 13v8h14v-8M12 8v13"/><path d="M12 8c-1.5-4-6-4-6-1.5S10 8 12 8zM12 8c1.5-4 6-4 6-1.5S14 8 12 8z"/>',
};
export const pic = (k, s = 24) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PIC[k] || PIC.bag}</svg>`;
export const catLook = c => CAT_LOOK[c] || CAT_LOOK.mix;

const svg = p => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
export const ic = {
  home: svg(PIC.bag), me: svg('<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'),
  add: svg('<path d="M12 5v14M5 12h14"/>'), clock: svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'), chart: svg('<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'),
  box: svg('<path d="M3 7l9-4 9 4-9 4z"/><path d="M3 7v10l9 4 9-4V7"/>'),
  ticket: svg('<path d="M4 7h16v3a2 2 0 0 0 0 4v3H4v-3a2 2 0 0 0 0-4z"/><path d="M10 7v10"/>'),
  flag: svg('<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>'), back: svg('<path d="M15 18l-6-6 6-6"/>'),
  heart: svg('<path d="M12 21s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 5.6-7 10-7 10z"/>'),
  route: svg('<circle cx="6" cy="19" r="2"/><circle cx="18" cy="5" r="2"/><path d="M8 19h8a3 3 0 0 0 0-6H8a3 3 0 0 1 0-6h8"/>'),
  gallery: svg('<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 17-5-5-9 8"/>'),
  warn: svg('<path d="M12 3 2 20h20z"/><path d="M12 10v4"/><path d="M12 17.2v.01"/>'),
  camera: svg('<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>'),
  lock: svg('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'),
};

export const LOGO = '<svg viewBox="60 28 120 120" width="30" height="30" aria-hidden="true"><rect x="60" y="28" width="120" height="120" rx="32" fill="#2F6B3F"/><path d="M78 112 Q70 100 80 95 Q72 82 87 79 Q84 64 100 67 Q102 52 116 59 Q124 48 133 60 Q145 55 146 70 Q157 72 154 84 Q168 88 175 102 Q178 110 168 112 Z" fill="#F3E3C8"/><ellipse cx="96" cy="114" rx="8" ry="4.5" fill="#F3E3C8"/><ellipse cx="148" cy="114" rx="8" ry="4.5" fill="#F3E3C8"/><path d="M90 96 q3 -7 9 -11 M103 88 q3 -7 9 -11 M117 82 q3 -7 9 -11 M98 106 q3 -7 9 -11 M112 100 q3 -7 9 -11 M126 94 q3 -7 9 -11 M131 78 q3 -6 8 -9" stroke="#B98A5E" stroke-width="2.6" fill="none" stroke-linecap="round"/><circle cx="155" cy="93" r="3.4" fill="#2F6B3F"/><circle cx="174" cy="104" r="4" fill="#4A3222"/><path d="M110 55 c2 -7 9 -9 13 -6 c-2 7 -9 9 -13 6z" fill="#8CCB76"/><path d="M68 128 c7 -10 20 -10 25 -2 c-7 9 -18 9 -25 2z" fill="#8CCB76"/><path d="M104 134 c6 -9 18 -9 23 -2 c-6 8 -17 8 -23 2z" fill="#C98A55"/><path d="M142 128 c7 -10 20 -10 25 -2 c-7 9 -18 9 -25 2z" fill="#E0A45A"/></svg>';

export const FACE = '<svg viewBox="40 30 160 160" width="120" height="120" aria-hidden="true"><path d="M70 150 Q50 120 62 92 L52 80 L70 76 L66 58 L84 62 L88 44 L104 54 L116 38 L126 54 L142 42 L146 62 L164 58 L160 78 L178 80 L168 94 Q182 122 168 150 Z" fill="#6B4A2E"/><path d="M84 150 Q70 122 82 98 L76 88 L90 86 L88 72 L102 76 L108 62 L120 72 L132 62 L138 76 L152 74 L150 88 L162 92 Q170 122 156 150 Z" fill="#8A6040"/><ellipse cx="120" cy="128" rx="42" ry="40" fill="#E9CBA7"/><circle cx="104" cy="116" r="5.5" fill="#2A1E15"/><circle cx="106" cy="114" r="1.8" fill="#fff"/><circle cx="136" cy="116" r="5.5" fill="#2A1E15"/><circle cx="138" cy="114" r="1.8" fill="#fff"/><ellipse cx="120" cy="128" rx="7" ry="5" fill="#2A1E15"/><ellipse cx="96" cy="132" rx="7" ry="4" fill="#E8907A" opacity=".7"/><ellipse cx="144" cy="132" rx="7" ry="4" fill="#E8907A" opacity=".7"/><path d="M112 138 q8 6 16 0" stroke="#2A1E15" stroke-width="2" fill="none" stroke-linecap="round"/><rect x="88" y="146" width="64" height="34" rx="8" fill="#9A6233"/><path d="M88 158 h64" stroke="#7A4A24" stroke-width="3"/><path d="M120 176 c-14 -8 -14 -18 -6 -18 c4 0 6 3 6 5 c0 -2 2 -5 6 -5 c8 0 8 10 -6 18z" fill="#6FAF5B"/><ellipse cx="86" cy="162" rx="8" ry="10" fill="#E9CBA7"/><ellipse cx="154" cy="162" rx="8" ry="10" fill="#E9CBA7"/></svg>';

// "сьогодні 19:00–21:00", "завтра 10:00–12:00", "12.12 10:00–12:00"
export function when(fromIso, toIso) {
  const f = new Date(fromIso), t = new Date(toIso), now = new Date();
  const day = d => { const a = new Date(d); a.setHours(0, 0, 0, 0); return a.getTime(); };
  const today = day(now), dd = day(f);
  const hm = d => d.toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' });
  const label = dd === today ? 'сьогодні' : dd === today + 864e5 ? 'завтра' : f.toLocaleDateString('uk-UA', { day: '2-digit', month: '2-digit' });
  return `${label} ${hm(f)}–${hm(t)}`;
}

export function mapsUrl(shop) {
  const dest = shop.lat && shop.lng ? `${shop.lat},${shop.lng}` : `${shop.name}, ${shop.address}, ${shop.city}`;
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(dest)}&travelmode=walking`;
}

export function thumb(o, cls = 'thumb') {
  if (o.surprise) return `<div class="${cls}${cls === 'photo' ? ' tile' : ''} surprise-tile">${pic('gift', cls === 'photo' ? 64 : 34)}${cls === 'photo' ? '<b>?</b>' : ''}</div>`;
  if (o.photo) return `<img class="${cls}" src="${esc(o.photo)}" alt="" loading="lazy">`;
  const [k, c] = catLook(o.category);
  return `<div class="${cls}${cls === 'photo' ? ' tile' : ''}" style="background:${c}">${pic(k, cls === 'photo' ? 64 : 34)}</div>`;
}

// Зменшує фото перед збереженням, щоб не з'їдати пам'ять і трафік.
export function resizeImage(file, max = 960, q = 0.74) {
  return new Promise((res, rej) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      res(c.toDataURL('image/jpeg', q));
    };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('Не вдалося відкрити фото.')); };
    img.src = url;
  });
}
