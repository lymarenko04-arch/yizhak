import { CONFIG, CITIES, findCities, canonCity } from './config.js';
import { api } from './store.js';
import { cityCenter } from './local.js';
import { startTour, BUYER_TOUR, SHOP_TOUR } from './tour.js';
import { esc, num, money, kg, toast, ic, pic, catLook, CATS, GROUPS, GROUP_DOCS, SHOP_TYPES, LOGO, FACE, when, mapsUrl, thumb, resizeImage, EXPIRY_DAYS, expiryRule, GMAPS_RE, VERIFY_KG, TERMS_HTML, BUYER_RULES_HTML, PRIVACY_HTML } from './ui.js';

const $ = s => document.querySelector(s);
const st = { user: null, shop: null, cat: 'all', view: 'list', ownerOk: false, introDone: false, role: 'buyer', nf: null, found: null, stars: {} };
const go = path => { const h = '#/' + path; if (location.hash === h) render(); else location.hash = h; };
// Місто: пишете кілька літер і обираєте зі списку. Можна вписати й місто, якого в списку немає.
const POPULAR = ['Павлоград', 'Дніпро', 'Київ', 'Харків', 'Львів', 'Одеса'];
const cityField = (id, label, val) => `<div class="field city-field"><label for="${id}">${label}</label>
  <input id="${id}" name="city" type="text" value="${esc(val || '')}" data-city autocomplete="off" autocapitalize="words" enterkeyhint="done" placeholder="Почніть писати, наприклад: Пав" required>
  <div class="city-sug" hidden></div></div>`;
function showCities(inp) {
  const box = inp.parentElement.querySelector('.city-sug'); if (!box) return;
  const v = inp.value.trim(), list = v ? findCities(v) : POPULAR;
  const exact = list.some(c => c.toLowerCase() === v.toLowerCase());
  box.innerHTML = (v ? '' : '<div class="meta city-hint">Часто обирають:</div>') + list.map(c => `<button type="button" class="city-opt" data-act="citypick" data-v="${esc(c)}">${esc(c)}</button>`).join('')
    + (v && !exact && !list.length ? `<div class="meta city-hint">Такого міста немає в списку. Залиште як написали — ми його збережемо.</div>` : '');
  box.hidden = !box.innerHTML || exact;
}
const back = (to, label = 'Назад') => `<a class="back" href="#/${to}">${ic.back.replace('<svg', '<svg width="18" height="18"')}${label}</a>`;
const testNote = () => api.mode === 'local' ? `<div class="notice"><b>Тестовий режим.</b> Дані зберігаються лише на цьому пристрої. Оплата відбувається в магазині: готівкою або карткою.</div>`
  : `<div class="notice"><b>Тестовий режим.</b> Поки Їжак працює в тестовому режимі, оплата в застосунку тимчасово недоступна. Платіть у магазині при отриманні, готівкою або карткою.</div>`;

// ---------- екрани ----------
const V = {};

V[''] = () => `<div class="welcome ${st.introDone ? '' : 'intro'}">
  <div class="w-hero"><div class="big-brand">${FACE}</div>
  <div class="acro" aria-label="ЇЖАК: Їжа Живить Абсолютно Кожного"><span><b>Ї</b>жа</span><span><b>Ж</b>ивить</span><span><b>А</b>бсолютно</span><span><b>К</b>ожного</span></div>
  <h1 style="text-align:center">Їжа, яка ще може дати енергію</h1></div>
  <div class="w-rest"><p class="sub" style="text-align:center">Їжак ходить усією Україною і збирає смачну, свіжу їжу, яку магазини не встигли продати. Він приносить її людям: комусь за ціною, яку легко потягнути, комусь безкоштовно. Бо поїсти досхочу має кожен.</p>
  <div class="label" style="margin:8px 0">Хто ви?</div>
  <button class="pick" data-act="pick" data-role="buyer"><span class="ic">${ic.me}</span><span><b>Я покупець</b><span class="meta">Купувати набори дешево або отримувати безкоштовну їжу</span></span></button>
  <button class="pick" data-act="pick" data-role="shop"><span class="ic biz">${ic.box}</span><span><b>Я підприємство</b><span class="meta">Магазин, пекарня, кафе, ферма. Продавати залишки замість списання</span></span></button></div></div>`;

const addrHint = `<span class="hint">Вулиця й номер будинку. Або вставте посилання на ваш заклад із Google Maps. Точку на мапі покажемо й дамо поправити.</span>`;
const shopFields = (s = {}, withContact = false) => `
  <div class="field"><label for="s-name">Назва закладу</label><input id="s-name" name="name" type="text" value="${esc(s.name || '')}" placeholder="Пекарня «Колосок»" autocomplete="organization" required></div>
  <div class="field"><label for="s-phone">Телефон</label><input id="s-phone" name="phone" type="tel" value="${esc(s.phone || '')}" placeholder="067 123 45 67" autocomplete="tel" inputmode="tel" required>
  ${withContact ? `<span class="hint">Цей номер побачать покупці.</span>` : ''}</div>
  ${cityField('s-city', 'Місто', s.city || st.user?.city || '')}
  <div class="field"><label for="s-addr">Адреса</label><input id="s-addr" name="address" type="text" value="${esc(s.address || '')}" placeholder="вул. Соборна, 12" required>${addrHint}</div>
  <div class="field"><label for="s-type">Тип</label><select id="s-type" name="type">${SHOP_TYPES.map(t => `<option ${t === s.type ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
  <div class="field"><label for="s-gmaps">Ваш заклад у Google Maps (посилання)</label><input id="s-gmaps" name="gmaps_url" type="url" inputmode="url" value="${esc(s.gmaps_url || '')}" placeholder="https://maps.app.goo.gl/…">
  <span class="hint">Відкрийте свій заклад у Google Maps → «Поділитися» → «Копіювати посилання». Потрібно для позначки «Перевірений».</span></div>
  ${withContact ? `<div class="field"><label for="s-contact">Як до вас звертатися (необов’язково)</label><input id="s-contact" name="contact" type="text" autocomplete="name" placeholder="Олена"></div>` : ''}
  <label class="check"><input type="checkbox" name="halal" ${s.halal ? 'checked' : ''}><span><b>Продаємо халяль</b><br><span class="meta">Лише з чинним сертифікатом. Покупці побачать позначку «халяль».</span></span></label>`;

const WARN_IC = '<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 2 20h20z"/><path d="M12 10v4"/><path d="M12 17.2v.01"/></svg>';
// Умови згорнуті в одну помітну плашку. Натиснули — розгорнулись. Погодитися можна, лише дочитавши до кінця.
const termsBox = () => `<details class="must" data-terms-box>
  <summary><span class="must-ic">${WARN_IC}<svg class="ok-ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 5 5 9-10"/></svg></span><span class="must-txt"><b>Умови для закладів</b><span class="must-tag">Обов’язково до прочитання</span><span class="must-ok">Прочитано й прийнято</span></span><span class="must-chev" aria-hidden="true"></span></summary>
  <div class="terms must-body">${TERMS_HTML}<p class="must-end" data-terms-end>Кінець умов.</p></div>
</details>
<p class="meta terms-need" style="margin:4px 0 6px">Відкрийте й дочитайте до кінця, щоб погодитися.</p>`;
const termsCheck = () => `${termsBox()}<label class="check"><input type="checkbox" name="terms" data-terms-ok disabled required><span><b>Я прочитав(ла) і погоджуюсь</b> з умовами</span></label>`;
// Коли кінець умов з’явився на екрані (плашку розгорнуто й дочитано) — відкриваємо галочку чи кнопку.
const termsSeen = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  const root = e.target.closest('form, .card') || document;
  root.querySelectorAll('[data-terms-ok]').forEach(el => { el.disabled = false; });
  const need = root.querySelector('.terms-need'); if (need) need.textContent = 'Дякуємо, що прочитали.';
  termsSeen.unobserve(e.target);
}));
V.privacy = () => `${back('', 'Назад')}<h2>Політика конфіденційності</h2><div class="card terms">${PRIVACY_HTML}</div>`;
const privacyNote = () => `<p class="meta consent">Продовжуючи, ви погоджуєтесь з <a href="#/privacy">Політикою конфіденційності</a>.</p>`;
V.terms = () => `${back('', 'Назад')}<h2>Правила Їжака</h2><div class="card"><h3 style="margin:0 0 8px">Для покупців</h3>${BUYER_RULES_HTML}</div><div class="card terms"><h3 style="margin:0 0 8px">Умови для закладів</h3>${TERMS_HTML}</div>`;

const pwField = (id, auto) => `<div class="field"><label for="${id}">Пароль</label><input id="${id}" name="password" type="password" autocomplete="${auto}" minlength="6" required>
  <label class="check" style="margin-top:8px"><input type="checkbox" data-pw="${id}"><span>Показати пароль</span></label></div>`;
const lmLink = (m, t) => `<button type="button" class="link-btn" data-act="lmode" data-m="${m}">${t}</button>`;
const emailOn = () => api.mode === 'server';

V.login = () => {
  const head = back('', 'На початок');
  if (st.lm === 'sent') return `${head}<h2>Перевірте пошту</h2>
  <div class="card"><p style="margin:0">Ми надіслали лист на <b>${esc(st.sentTo || '')}</b>.</p>
  <p class="meta" style="margin:8px 0 0">Відкрийте його й натисніть посилання. Акаунт відкриється автоматично. Якщо листа немає, перевірте папку «Спам».</p></div>
  ${lmLink('in', 'Я вже підтвердив пошту — увійти')}`;
  if (st.lm === 'in') return `${head}<h2>Вхід</h2>
  <p class="sub">Для тих, хто вже зареєстрований.</p>
  <form data-form="signin" novalidate>
  <div class="field"><label for="l-login">Телефон або пошта</label><input id="l-login" name="login" type="text" autocomplete="username" placeholder="067 123 45 67 або olena@gmail.com" required></div>
  ${pwField('e-pw', 'current-password')}
  <button class="btn wide">Увійти</button></form>
  ${emailOn() ? lmLink('forgot', 'Забули пароль?') : ''}${lmLink('', 'Немає акаунта? Зареєструватися')}`;
  if (st.lm === 'forgot') return `${head}<h2>Відновлення пароля</h2>
  ${st.recoveryFail ? '<div class="notice">Посилання застаріло або вже використане. Надішліть лист ще раз.</div>' : ''}
  <p class="sub">Вкажіть пошту, з якою реєструвалися. Ми надішлемо посилання, щоб задати новий пароль. Якщо входите за телефоном, напишіть нам: yizhak.ukraine@gmail.com.</p>
  <form data-form="forgot" novalidate>
  <div class="field"><label for="f-mail">Пошта</label><input id="f-mail" name="email" type="email" autocomplete="email" inputmode="email" placeholder="olena@gmail.com" required></div>
  <button class="btn wide">Надіслати посилання</button></form>
  ${lmLink('in', 'Згадали пароль? Увійти')}`;
  if (st.lm === 'rsent') return `${head}<h2>Перевірте пошту</h2>
  <div class="card"><p style="margin:0">Якщо акаунт із поштою <b>${esc(st.sentTo || '')}</b> існує, ми надіслали на неї лист.</p>
  <p class="meta" style="margin:8px 0 0">Відкрийте лист від Їжака й натисніть посилання. Воно діє 1 годину. Якщо листа немає, перевірте папку «Спам».</p></div>
  ${lmLink('forgot', 'Надіслати ще раз')}${lmLink('in', 'Увійти')}`;
  if (st.role === 'shop') return `${head}
  <h2>Реєстрація підприємства</h2>
  <p class="sub">Одна форма, і ваш заклад з’явиться на мапі Їжака.</p>
  ${testNote()}
  <form data-form="shopjoin" novalidate>${shopFields({}, true)}
  ${st.user ? '' : `<h3 style="margin:18px 0 8px">Вхід у кабінет закладу</h3>
  <div class="field"><label for="s-login">Телефон або пошта для входу</label><input id="s-login" name="login" type="text" autocomplete="username" placeholder="067 123 45 67 або shop@gmail.com" aria-describedby="s-login-h"><span class="hint" id="s-login-h">Можна залишити порожнім: тоді входите за телефоном закладу.</span></div>
  ${pwField('s-pw', 'new-password').replace('minlength="6"', 'minlength="8" maxlength="72"')}<p class="hint" style="margin:-6px 0 12px">Щонайменше 8 символів. Запишіть, щоб не забути.</p>`}
  ${termsCheck()}
  <button class="btn wide">Зареєструвати заклад</button>${privacyNote()}</form>
  ${lmLink('in', 'Вже маєте акаунт? Увійти')}`;
  return `${head}
  <h2>Реєстрація</h2>
  <p class="sub">Три поля, і можна бронювати набори.</p>
  ${testNote()}
  <form data-form="signup" novalidate>
  <div class="field"><label for="l-name">Ім’я</label><input id="l-name" name="name" type="text" autocomplete="name" required></div>
  <div class="field"><label for="l-login">Телефон або пошта</label><input id="l-login" name="login" type="text" autocomplete="username" aria-describedby="l-login-h" placeholder="067 123 45 67 або olena@gmail.com" required><span class="hint" id="l-login-h">За ним ви входитимете з будь-якого телефона.</span></div>
  ${pwField('l-pw', 'new-password').replace('minlength="6"', 'minlength="8" maxlength="72"')}<p class="hint" style="margin:-6px 0 12px">Щонайменше 8 символів. Запишіть, щоб не забути.</p>
  <button class="btn wide">Зареєструватися</button>${privacyNote()}</form>
  ${lmLink('in', 'Вже маєте акаунт? Увійти')}
  <details class="card fresh-card" style="margin-top:14px"><summary><b>Свіжість гарантуємо правилами</b> <span class="meta">· які терміни допускає Їжак</span></summary><div style="margin-top:10px">${BUYER_RULES_HTML}</div></details>`;
};

V.reset = () => `<h2>Новий пароль</h2><p class="sub">Придумайте новий пароль для входу. Щонайменше 8 символів.</p>
  <form data-form="resetpw" novalidate>${pwField('r-pw', 'new-password').replace('minlength="6"', 'minlength="8" maxlength="72"')}
  <button class="btn wide">Зберегти пароль</button></form>`;

// ----- скарги -----
const REASONS = { spoiled: 'Зіпсоване або прострочене', mismatch: 'Не те, що в описі', price: 'Інша ціна або доплата', closed: 'Не видали набір', rude: 'Грубо поводилися', other: 'Інше' };
V.complain = async id => {
  const o = await api.getOffer(id);
  if (!o) return `${back('feed')}<div class="card empty"><p><b>Набір не знайдено</b></p></div>`;
  return `${back('offer/' + o.id)}<h2>Що не так?</h2>
  <p class="sub">${esc(o.shop.name)} · ${esc(o.title)}. Скаргу бачить лише команда Їжака, не заклад.</p>
  <form data-form="complain" data-offer="${o.id}" data-shop="${o.shop.id}" novalidate>
  <fieldset class="reasons"><legend class="sr">Що сталося?</legend>
  ${Object.entries(REASONS).map(([k, v], i) => `<label class="check"><input type="radio" name="reason" value="${k}" ${i ? '' : 'checked'}><span>${v}</span></label>`).join('')}</fieldset>
  <div class="field"><label for="c-text">Кілька слів (можна пропустити)</label><textarea id="c-text" name="details" rows="3" maxlength="600" placeholder="Наприклад: молоко було прострочене на 2 дні."></textarea></div>
  <button class="btn wide">Надіслати скаргу</button></form>
  <p class="meta" style="margin-top:12px">Якщо хтось отруївся, спершу телефонуйте 103.</p>`;
};
// ----- де нас знайти -----
const SOC_IC = {
  instagram: ['#E1306C', '<rect x="6" y="6" width="12" height="12" rx="3.5" fill="none" stroke="#fff" stroke-width="1.8"/><circle cx="12" cy="12" r="2.9" fill="none" stroke="#fff" stroke-width="1.8"/><circle cx="15.6" cy="8.4" r="1" fill="#fff"/>'],
  youtube: ['#FF0000', '<rect x="5" y="7.5" width="14" height="9" rx="2.5" fill="#fff"/><path d="M10.8 9.8v4.4l3.8-2.2z" fill="#FF0000"/>'],
  tiktok: ['#111111', '<path d="M13.2 5.5h2.2c.2 1.7 1.3 2.8 3 3v2.2c-1.1 0-2.1-.3-3-.9v4.6a3.9 3.9 0 1 1-3.9-3.9h.4v2.3a1.7 1.7 0 1 0 1.3 1.6z" fill="#fff"/>'],
  telegram: ['#229ED9', '<path d="M5.5 11.6l11.6-4.5c.6-.2 1.1.1.9.9l-2 9.4c-.1.7-.6.8-1.2.5l-3-2.2-1.5 1.4c-.2.2-.3.3-.6.3l.2-3.1 5.6-5.1c.2-.2 0-.3-.3-.1l-7 4.4-3-.9c-.6-.2-.6-.6.3-1z" fill="#fff"/>'],
  facebook: ['#1877F2', '<path d="M13.3 19v-6h2l.3-2.4h-2.3V9.2c0-.7.2-1.1 1.2-1.1h1.2V6c-.2 0-1-.1-1.8-.1-1.8 0-3 1.1-3 3.1v1.6H9V13h2V19z" fill="#fff"/>'],
};
const socIc = k => `<svg viewBox="0 0 24 24" width="40" height="40" aria-hidden="true"><rect width="24" height="24" rx="7" fill="${SOC_IC[k][0]}"/>${SOC_IC[k][1]}</svg>`;
// Нік з посилання: instagram.com/yizhak.ukraine → @yizhak.ukraine
const socNick = u => { try { const p = new URL(u).pathname.split('/').filter(Boolean).pop() || ''; return p.startsWith('@') ? p : '@' + p; } catch { return u; } };
const SOCIAL = [['instagram', 'Instagram'], ['telegram', 'Telegram'], ['tiktok', 'TikTok'], ['youtube', 'YouTube'], ['facebook', 'Facebook']];
function contactsBox(open) {
  const c = CONFIG.CONTACTS || {};
  const links = SOCIAL.filter(([k]) => c[k]).map(([k, n]) => `<a class="soc-row" href="${esc(c[k])}" target="_blank" rel="noopener">${socIc(k)}<span><b>${n}</b><span class="soc-nick">${esc(socNick(c[k]))}</span></span><span class="soc-go" aria-hidden="true">›</span></a>`).join('');
  const phones = (c.phones || []).map(p => `<a href="tel:${esc(p)}">${esc(p)}</a>`).join('<br>');
  return `<details class="card more-box" ${open ? 'open' : ''}><summary><b>Де нас знайти?</b><span class="meta">соцмережі, пошта, телефон</span></summary>
  ${links ? `<div class="social">${links}</div>` : ''}
  <a class="soc-row" href="mailto:${esc(c.email)}"><svg viewBox="0 0 24 24" width="40" height="40" aria-hidden="true"><rect width="24" height="24" rx="7" fill="#2F6B3F"/><rect x="5.5" y="7.5" width="13" height="9" rx="1.5" fill="none" stroke="#fff" stroke-width="1.6"/><path d="m6 8.5 6 4.5 6-4.5" fill="none" stroke="#fff" stroke-width="1.6"/></svg><span><b>Пошта</b><span class="soc-nick">${esc(c.email)}</span></span><span class="soc-go" aria-hidden="true">›</span></a>
  ${phones ? `<p style="margin:10px 0 0">Телефон: ${phones}</p>` : ''}</details>`;
}
// ----- допоможіть Їжаку -----
const HELP = {
  idea: ['💡', 'Ідея', 'Що покращити в Їжаку?', 'Наприклад: додати нагадування за годину до видачі.'],
  partner: ['🏪', 'Порадити заклад', 'Який заклад варто запросити?', 'Назва і адреса. Наприклад: пекарня «Колосок», вул. Соборна, 12.'],
  volunteer: ['🙋', 'Стати волонтером', 'Чим можете допомогти?', 'Наприклад: розклеїти оголошення, поговорити з магазинами, дизайн, відео.'],
  money: ['💰', 'Підтримати грошима', 'Як хочете підтримати?', 'Наприклад: разово або щомісяця, як компанія чи особисто.'],
};
V.help = () => {
  const k = HELP[st.helpKind] ? st.helpKind : 'idea', h = HELP[k], c = CONFIG.CONTACTS || {};
  return `${back('profile', 'Профіль')}<h2>Допоможіть Їжаку рости</h2>
  <p class="sub">Їжак — молодий проєкт. Кожна ідея, порада чи гривня допомагає рятувати більше їжі.</p>
  <div class="help-kinds" role="group" aria-label="Чим допомогти">${Object.entries(HELP).map(([v, [e, n]]) => `<button class="${v === k ? 'on' : ''}" data-act="helpkind" data-v="${v}" aria-pressed="${v === k}"><span>${e}</span>${n}</button>`).join('')}</div>
  ${k === 'money' && c.donate ? `<a class="btn wide" href="${esc(c.donate)}" target="_blank" rel="noopener" style="margin:6px 0 14px">Підтримати через Monobank</a><p class="meta" style="margin:0 0 12px">Або залиште повідомлення, і ми зв’яжемося з вами.</p>` : ''}
  <form data-form="idea" data-kind="${k}" novalidate>
  <div class="field"><label for="h-text">${h[2]}</label><textarea id="h-text" name="text" rows="4" maxlength="1000" placeholder="${h[3]}" required></textarea></div>
  <div class="field"><label for="h-contact">Як з вами зв’язатися (можна пропустити)</label><input id="h-contact" name="contact" type="text" maxlength="120" placeholder="Телефон, Telegram або пошта"></div>
  <button class="btn wide">Надіслати</button></form>
  <div class="card" style="margin-top:16px"><b>⚠ Щось пішло не так?</b><p class="meta" style="margin:4px 0 0">Відкрийте набір і натисніть червону кнопку «Щось не так? Поскаржитися». Скарги роблять Їжак кращим.</p></div>
  <div class="card"><b>📣 Розкажіть друзям</b><p class="meta" style="margin:4px 0 10px">Що більше людей і закладів, то більше врятованої їжі.</p><button class="btn ghost wide" data-act="share">Поділитися Їжаком</button></div>
  ${contactsBox(true)}`;
};
V['help-thanks'] = () => `<div class="thanks">${FACE}<h2>Дякуємо!</h2>
  <p class="sub">Їжак росте завдяки таким людям, як ви 💚<br>Ми прочитаємо кожне повідомлення.</p>
  <a class="btn wide" href="#/">На головну</a></div>`;
V['complain-thanks'] = () => `<div class="thanks">${FACE}<h2>Дякуємо!</h2>
  <p class="sub">Завдяки вам Їжак стає здоровішим 💚<br>Команда розгляне скаргу протягом 1–2 днів.</p>
  <a class="btn wide" href="#/feed">До наборів</a></div>`;

V.onboard = () => `<h2>Вітаємо, ${esc(st.user.name)}!</h2><p class="sub">Ще два кроки, і покажемо набори поруч.</p>${profileForm(true)}<div class="card fresh-card" style="margin-top:14px"><b>Свіжість гарантуємо правилами</b><div style="margin-top:8px">${BUYER_RULES_HTML}</div></div>`;

function profileForm(first) {
  const u = st.user;
  return `<form data-form="profile" novalidate>
  ${first ? '' : `<div class="field"><label for="p-name">Ім’я</label><input id="p-name" name="name" type="text" value="${esc(u.name)}"></div>`}
  ${cityField('p-city', 'Ваше місто', u.city || '')}
  ${u.role === 'buyer' ? `${first ? '' : '<details class="card more-box inner"><summary><b>Змінити статус або пільгу</b><span class="meta">' + (u.category ? esc(GROUPS[u.category] || '') : 'пільги не вказано') + '</span></summary>'}<div class="label" style="margin:6px 0 8px">Пільгова категорія (необов’язково)</div>
  <p class="meta" style="margin:0 0 10px">Дає доступ до безкоштовних наборів. Документ ви лише показуєте продавцю при отриманні, ми його не зберігаємо.</p>
  <div class="radios"><label><input type="radio" name="category" value="" ${!u.category ? 'checked' : ''}>Не належу до пільгових категорій</label>
  ${Object.entries(GROUPS).map(([k, n]) => `<label><input type="radio" name="category" value="${k}" ${u.category === k ? 'checked' : ''}>${n}</label>`).join('')}</div>
  <label class="check"><input type="checkbox" name="consent" ${u.consent_at ? 'checked' : ''}><span>Погоджуюсь, що Їжак зберігає моє ім’я, телефон і пільгову категорію, щоб продавець міг видати мені набір. Копії документів не зберігаються.</span></label>${first ? '' : '</details>'}` : ''}
  <button class="btn wide">${first ? 'Готово' : 'Зберегти'}</button></form>`;
}

const FS = [['', 'Звичайний'], ['1', 'Великий'], ['2', 'Найбільший']];
const fsNow = () => localStorage.getItem('yizhak.fs') || '';
// Коротко: хто що може і як забрати набір. Кнопка запускає живий показ.
function howTo(role) {
  if (role !== 'shop' && role !== 'buyer') return '';
  // Сховали — лишаємо лише тонке посилання, щоб повернути.
  if (localStorage.getItem('yizhak.howtoHidden')) return `<button class="link-btn howto-show" data-act="howto" data-v="">Як це працює?</button>`;
  const steps = role === 'shop'
    ? ['<b>Новий набір</b>: увечері сфотографуйте залишки, оберіть ціну й час.', '<b>Покупець бронює</b> і отримує код із 4 цифр.', '<b>Видача</b>: введіть код, візьміть оплату на касі, натисніть «Видати».']
    : ['У вкладці <b>«Набори»</b> оберіть набір їжі поруч.', 'Натисніть <b>«Забронювати»</b>, і отримаєте код із 4 цифр.', 'Прийдіть у магазин у вказаний час, <b>покажіть код</b>, оплатіть на касі й заберіть.'];
  return `<div class="card howto"><div class="row" style="margin:0 0 8px"><h3 style="margin:0">Як це працює</h3><button class="btn small ghost" data-act="howto" data-v="1">Сховати</button></div>
  <ol>${steps.map(t => `<li>${t}</li>`).join('')}</ol>
  ${role === 'shop' ? '' : '<p class="meta" style="margin:0 0 12px"><b>Безкоштовні набори</b> для пенсіонерів, людей з інвалідністю, переселенців (ВПО), сиріт і багатодітних. Свою категорію можна вказати в «Особисті дані» → «Змінити статус або пільгу». Посвідчення візьміть у магазин.</p>'}
  <button class="btn wide" data-act="tour">Показати, куди натискати</button></div>`;
}
const tourOffer = () => localStorage.getItem('yizhak.tourSeen') ? '' : `<div class="card tour-offer"><b>Вперше тут?</b><p class="meta" style="margin:2px 0 10px">Покажемо на екрані, куди натискати. Це хвилина.</p>
  <div class="two"><button class="btn" data-act="tour">Показати</button><button class="btn ghost" data-act="tourno">Не треба</button></div></div>`;
V.profile = async () => {
  const u = st.user, s = u.role === 'shop' ? await api.myShop() : null;
  const ai = await api.authInfo(), mail = ai.email;
  const login = ai.email || (ai.phoneLogin ? u.phone : '');
  return `<div class="prof-head"><h2>${esc(u.name || 'Профіль')}</h2>
  <span class="nums-pills">${u.client_no ? `<span class="num-pill" title="Номер клієнта. Назвіть його, якщо звертаєтеся в підтримку.">№ ${u.client_no}</span>` : ''}${s?.shop_no ? `<span class="num-pill" title="Номер підприємства">заклад № ${s.shop_no}</span>` : ''}</span></div>
  <p class="sub" style="margin-top:2px">${u.role === 'shop' ? 'Підприємство' : u.role === 'owner' ? 'Власник' : 'Покупець'}${u.client_no ? ' · номер у кутку назвіть підтримці, якщо щось трапиться' : ''}</p>
  ${s ? `<div class="card"><div class="row"><b>${esc(s.name)}</b><a class="btn small ghost" href="#/shop-setup">Змінити</a></div><div class="meta">${esc(s.type)} · ${esc(s.city)}, ${esc(s.address)}</div></div>` : ''}
  ${emailOn() && !ai.hasPassword ? `<div class="card must"><h3 style="margin:0 0 6px">Задайте пароль</h3><p class="meta" style="margin:0 0 10px">Зараз акаунт є лише на цьому телефоні. З паролем ви зможете входити за номером ${esc(u.phone || '')} з будь-якого пристрою.</p>
    <form data-form="setpw" novalidate>${pwField('sp-pw', 'new-password').replace('minlength="6"', 'minlength="8" maxlength="72"')}<button class="btn alt wide">Зберегти пароль</button></form></div>` : ''}
  <div class="label" style="margin:4px 0 8px">Розмір тексту</div>
  <div class="seg fs-seg" id="fs-seg" role="group" aria-label="Розмір тексту">${FS.map(([v, l], k) => `<button class="${fsNow() === v ? 'on' : ''}" data-act="fontsize" data-v="${v}" aria-pressed="${fsNow() === v}"><span style="font-size:${15 + k * 4}px">Аа</span>${l}</button>`).join('')}</div>
  ${howTo(u.role)}
  <details class="card more-box"><summary><b>Особисті дані</b><span class="meta">ім’я, місто, ${u.role === 'buyer' ? 'пільга, ' : ''}телефон і пароль</span></summary>
  ${login ? `<div class="label">Вхід</div><b>${esc(login)}</b><p class="meta" style="margin:4px 0 0">З ${ai.email ? 'цією поштою' : 'цим номером'} і паролем можна увійти з будь-якого телефона.</p>
    <details style="margin-top:10px"><summary class="link-btn" style="display:list-item;text-align:left">Змінити пароль</summary>
    <form data-form="newpw" novalidate style="margin-top:8px">${pwField('n-pw', 'new-password').replace('minlength="6"', 'minlength="8" maxlength="72"')}<button class="btn alt wide">Зберегти новий пароль</button></form></details><hr class="sep">` : u.phone ? `<p class="meta" style="margin:0 0 10px">Телефон: <b>${esc(u.phone)}</b></p>` : ''}
  ${profileForm(false)}</details>
  <a class="card help-card" href="#/help">${FACE}<span><b>Допоможіть Їжаку рости</b><span class="meta">Ідея, порада, волонтерство чи гроші</span></span></a>
  ${contactsBox()}
  <p class="meta" style="text-align:center;margin:16px 0 0"><a href="#/terms">Правила Їжака</a> · <a href="#/privacy">Політика конфіденційності</a></p>
  <div class="stack" style="margin-top:16px"><button class="btn ghost wide" data-act="logout" data-mail="${ai.hasPassword ? 1 : ''}">Вийти</button>
  ${api.mode === 'local' ? `<button class="btn alt wide" data-act="seed">Додати демо-магазини і набори (${esc(u.city || 'Київ')})</button>
  <button class="btn danger wide" data-act="reset">Очистити всі тестові дані</button>` : ''}</div>`;
};

// ----- покупець -----
V.feed = async () => {
  const all = await api.listOffers({ city: st.user.city });
  const list = all.filter(o => st.cat === 'all' || (st.cat === 'free' ? o.free : st.cat === 'halal' ? o.halal : st.cat === 'surprise' ? o.surprise : o.category === st.cat));
  const chips = [['all', 'Усе'], ['free', 'Безкоштовно'], ['surprise', 'Сюрприз-бокс'], ...Object.entries(CATS), ['halal', 'Халяль']];
  st.mapOffers = list;
  return `${tourOffer()}<h2>Поруч із вами</h2><p class="sub">${esc(st.user.city)} · ціна остаточна, оплата в магазині</p>
  <div class="seg"><button class="${st.view === 'list' ? 'on' : ''}" data-act="view" data-v="list">Список</button><button class="${st.view === 'map' ? 'on' : ''}" data-act="view" data-v="map">Мапа</button></div>
  <div class="chips">${chips.map(([k, n]) => `<button class="chip ${st.cat === k ? 'on' : ''}" data-act="cat" data-c="${k}">${n}</button>`).join('')}</div>
  ${st.view === 'map' ? '<div id="map" role="region" aria-label="Мапа магазинів"></div>' : ''}
  ${list.length ? `<div class="list">${list.map(offerCard).join('')}</div>` : `<div class="card empty">${ic.box}<p><b>Поки що тут порожньо</b></p>
    <p class="meta">У місті ${esc(st.user.city)} ще немає активних наборів${st.cat !== 'all' ? ' у цій категорії' : ''}. Магазини викладають їх ближче до вечора.</p>
    ${api.mode === 'local' ? `<button class="btn alt" style="margin-top:12px" data-act="seed">Додати демо-набори для тесту</button>` : ''}</div>`}`;
};

const priceHtml = o => o.free ? `<b>Безкоштовно</b>` : `<b>${money(o.price)}</b><s>${money(o.old_price)}</s>`;
function offerCard(o) {
  return `<a class="card offer" href="#/offer/${o.id}" style="margin:0">${thumb(o)}
  <div class="body"><div class="t">${esc(o.title)}</div><div class="s">${esc(o.shop.name)}</div>
  <div class="wh">${ic.clock}<span>${when(o.pickup_from, o.pickup_to)}</span></div>
  <div class="price">${o.surprise && !o.free ? `<b>${money(o.price)}</b><s>цінність ${money(o.old_price)}</s>` : priceHtml(o)}${o.surprise ? '<span class="pill surprise">сюрприз</span>' : ''}${o.free ? '<span class="pill brown">для пільговиків</span>' : ''}${o.halal ? '<span class="pill brown">халяль</span>' : ''}</div>
  <div class="left">${o.qty_left === 1 ? 'Залишився 1 набір' : `Залишилось наборів: ${o.qty_left}`}</div></div></a>`;
}

V.offer = async id => {
  const o = await api.getOffer(id);
  if (!o) return `${back('feed')}<div class="card empty"><p><b>Набір не знайдено</b></p><p class="meta">Можливо, його вже розібрали.</p></div>`;
  const ok = o.status === 'active' && o.qty_left > 0;
  return `${back('feed', 'До наборів')}${thumb(o, 'photo')}
  <div class="row"><h2 style="margin:0">${esc(o.title)}</h2></div>
  <div class="price" style="margin:6px 0 10px">${priceHtml(o)}${!o.free ? `<span class="pill">−${Math.round((1 - o.price / o.old_price) * 100)}%</span>` : ''}${o.halal ? '<span class="pill brown">халяль</span>' : ''}</div>
  ${o.surprise ? `<div class="card surprise-card"><b>${pic('gift', 20)} Сюрприз-бокс</b><p style="margin:6px 0 0">Що саме всередині, ви дізнаєтесь при отриманні. Переважно: <b>${CATS[o.category] || 'різне'}</b>.${o.free ? '' : ` Цінність продуктів — від <b>${money(o.old_price)}</b>, ви платите <b>${money(o.price)}</b>.`}</p>${o.description ? `<p class="meta" style="margin:6px 0 0">Підказка від магазину: ${esc(o.description)}</p>` : ''}</div>`
    : o.description ? `<p style="margin:0 0 12px">${esc(o.description)}</p>` : ''}
  ${o.expires_on ? `<p class="meta" style="margin:0 0 12px">Придатне щонайменше до <b>${new Date(o.expires_on + 'T12:00').toLocaleDateString('uk-UA', { day: 'numeric', month: 'long' })}</b></p>` : ''}
  <div class="card"><div class="label">Де і коли забрати</div><p style="margin:6px 0 2px"><b>${esc(o.shop.name)}</b>${o.shop.verified ? ' <span class="pill">перевірений</span>' : ''}</p>
  <div class="meta" style="margin:0">${esc(o.shop.city)}, ${esc(o.shop.address)}</div>
  <p style="margin:8px 0 0">${when(o.pickup_from, o.pickup_to)} · залишилось ${o.qty_left} з ${o.qty_total}</p>
  <a class="btn ghost wide" style="margin-top:12px" href="${mapsUrl(o.shop)}" target="_blank" rel="noopener">${ic.route}Маршрут у Google Maps</a></div>
  <div class="notice">${o.free ? `<b>Безкоштовний набір</b> для пільгових категорій. При отриманні покажіть код і документ: ${Object.values(GROUP_DOCS).join(', ')}.`
    : `<b>Оплата в магазині</b> при отриманні, готівкою або карткою. Ціна остаточна, без доплат.`}</div>
  <button class="btn wide" data-act="reserve" data-id="${o.id}" ${ok ? '' : 'disabled'}>${ok ? 'Забронювати' : 'Набори закінчились'}</button>
  <a class="btn ghost wide complain-btn" href="#/complain/${o.id}">${ic.warn}Щось не так? Поскаржитися</a>`;
};

V.my = async () => {
  const rs = await api.myReservations();
  const act = rs.filter(r => r.status === 'reserved'), done = rs.filter(r => r.status !== 'reserved');
  return `<h2>Мої броні</h2><p class="sub">Покажіть код продавцю, і він видасть набір.</p>
  ${act.length ? act.map(r => `<div class="card"><div class="row"><b>${esc(r.title)}</b>${r.free ? '<span class="pill brown">безкоштовно</span>' : `<span class="pill">${money(r.price)} в магазині</span>`}</div>
    <p class="code-cap">Покажіть цей код продавцю</p>
    <div class="code" aria-label="Код видачі ${r.code.split('').join(' ')}">${r.code}</div>
    <p class="meta" style="text-align:center;margin:0 0 10px">${r.shop ? `${esc(r.shop.name)}, ${esc(r.shop.address)}` : ''}<br>Забрати ${r.offer ? when(r.offer.pickup_from, r.offer.pickup_to) : ''}</p>
    ${r.free && st.user.category ? `<p class="meta" style="text-align:center;margin:0 0 10px">Візьміть із собою: ${GROUP_DOCS[st.user.category]}</p>` : ''}
    <div class="stack">${r.shop ? `<a class="btn ghost wide" href="${mapsUrl(r.shop)}" target="_blank" rel="noopener">${ic.route}Як дійти</a>` : ''}<button class="btn danger small wide" data-act="cancel" data-id="${r.id}">Скасувати бронь</button></div></div>`).join('')
    : `<div class="card empty">${ic.ticket}<p><b>Активних броней немає</b></p><p class="meta">Оберіть набір у вкладці «Набори».</p></div>`}
  ${done.length ? `<div class="label" style="margin:16px 0 8px">Історія</div><div class="list">${done.map(histCard).join('')}</div>` : ''}`;
};

function histCard(r) {
  const s = { picked: ['Отримано', ''], cancelled: ['Скасовано', 'gray'], expired: ['Не забрали вчасно', 'red'] }[r.status] || [r.status, 'gray'];
  const pick = st.stars[r.id] || 0;
  return `<div class="card" style="margin:0"><div class="row"><b>${esc(r.title)}</b><span class="pill ${s[1]}">${s[0]}</span></div>
  <div class="meta">${r.shop ? esc(r.shop.name) : ''} · ${r.free ? 'безкоштовно' : money(r.price)}</div>
  ${r.status === 'picked' && !r.rating ? `<div class="stars" role="group" aria-label="Оцінка">${[1, 2, 3, 4, 5].map(n => `<button class="${n <= pick ? 'on' : ''}" data-act="star" data-id="${r.id}" data-n="${n}" aria-label="${n} з 5">★</button>`).join('')}</div>
    <form data-form="review" data-id="${r.id}"><div class="field"><label for="rv-${r.id}">Відгук (необов’язково)</label><textarea id="rv-${r.id}" name="text" rows="2" placeholder="Чи все було свіже?"></textarea></div>
    <button class="btn alt small">Надіслати відгук</button></form>` : ''}
  ${r.rating ? `<p class="meta">Ваша оцінка: ${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}${r.review ? ` · «${esc(r.review)}»` : ''}</p>` : ''}
  ${r.offer_id && r.status !== 'cancelled' ? `<a class="complain-link" href="#/complain/${r.offer_id}">${ic.warn}Щось не так? Поскаржитися</a>` : ''}</div>`;
}

// ----- магазин -----
V['shop-setup'] = async () => {
  const s = await api.myShop() || {};
  return `${s.id ? back('shop') : ''}<h2>${s.id ? 'Дані закладу' : 'Реєстрація закладу'}</h2><p class="sub">Покупці побачать назву й адресу на мапі.</p>
  <form data-form="shop" novalidate>${shopFields({ ...s, phone: s.phone || st.user.phone })}
  <button class="btn wide">${s.id ? 'Зберегти' : 'Зареєструвати заклад'}</button></form>
  ${s.id ? `<a class="btn ghost wide" style="margin-top:10px" href="#/shop-place">Поправити точку на мапі</a>` : ''}`;
};

V['shop-place'] = async (first) => {
  if (st.placeFirst) { first = '1'; st.placeFirst = false; }
  const s = await api.myShop();
  return `${first ? '' : back('shop')}<h2>${first ? 'Заклад зареєстровано!' : 'Точка на мапі'}</h2>
  <p class="sub">${esc(s.address)}, ${esc(s.city)}</p>
  ${s.geo_exact ? '' : `<div class="notice"><b>Будинок на мапі не знайшли точно.</b> Точка стоїть приблизно. Натисніть на мапі, де саме ваш заклад.</div>`}
  <p class="meta" style="margin:0 0 8px">Перевірте, чи стоїть їжачок на вашому закладі. Якщо ні, натисніть на мапі в потрібному місці або перетягніть його.</p>
  <div id="map" data-place style="height:320px"></div>
  <a id="gm-check" class="btn ghost wide" target="_blank" rel="noopener" href="${gmPoint(s.lat, s.lng)}">Перевірити в Google Maps ↗</a>
  <button class="btn wide" style="margin-top:10px" data-act="placeok">Точка правильна</button>`;
};
const gmPoint = (lat, lng) => `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
V.shop = async () => {
  const s = await api.myShop(), offers = await api.shopOffers(), rs = await api.shopReservations(), set = await api.getSettings();
  const picked = rs.filter(r => r.status === 'picked'), paid = picked.filter(r => !r.free);
  const rev = paid.reduce((a, r) => a + r.price, 0), fee = set.commissionOn ? Math.round(rev * set.rate / 100) : 0;
  const live = offers.filter(o => o.status === 'active'), waiting = rs.filter(r => r.status === 'reserved');
  const pkg = picked.reduce((a, r) => a + Number(r.weight_kg), 0);
  const termsCard = s.terms_at ? '' : `<div class="card notice-card"><b>Прийміть умови для закладів</b><p class="meta" style="margin:6px 0 8px">Без цього не можна викладати нові набори.</p>${termsBox()}
    <button class="btn wide" style="margin-top:8px" data-act="acceptterms" data-terms-ok disabled>Я прочитав(ла) і погоджуюсь</button></div>`;
  const verCard = s.verified ? '' : `<div class="card"><div class="label">До позначки «Перевірений»</div>
    <div class="bar" style="margin:8px 0 6px"><span style="width:${Math.min(100, pkg / VERIFY_KG * 100)}%"></span></div>
    <p class="meta" style="margin:0">${kg(pkg)} з ${VERIFY_KG} кг видано · Google Maps: ${s.gmaps_url ? '<b>додано ✓</b>' : '<a href="#/shop-setup">додайте посилання</a>'}</p></div>`;
  return `${tourOffer()}<h2>${esc(s.name)}${s.verified ? ' <span class="pill">перевірений</span>' : ''}</h2><p class="sub">${s.shop_no ? `№ ${s.shop_no} · ` : ''}${esc(s.city)}, ${esc(s.address)}</p>
  ${termsCard}${verCard}
  <div class="card hero"><div class="label">Отримано замість списання</div><div class="big">${money(rev - fee)}</div>
  <p class="meta" style="margin:4px 0 0">${set.commissionOn ? `Комісія сервісу ${set.rate}%: ${money(fee)}` : 'Комісія сервісу 0%: пілотний період'}</p></div>
  <div class="split"><div class="card"><div class="label">Врятовано</div><div class="big">${kg(picked.reduce((a, r) => a + r.weight_kg, 0))}</div></div>
  <div class="card"><div class="label">Видано</div><div class="big">${picked.length}</div><div class="meta">з них безкоштовно ${picked.length - paid.length}</div></div></div>
  <div class="row" style="margin:6px 0 8px"><div class="label">Чекають на видачу · ${waiting.length}</div><a class="btn small" href="#/shop-check">Видати за кодом</a></div>
  ${waiting.length ? `<div class="list">${waiting.map(r => `<div class="card" style="margin:0"><div class="row"><b>${esc(r.buyer_name)}${r.buyer_no ? ` <span class="meta">№ ${r.buyer_no}</span>` : ''}</b>${r.free ? '<span class="pill brown">безкоштовно</span>' : `<span class="pill">${money(r.price)}</span>`}</div><div class="meta">${esc(r.title)}</div></div>`).join('')}</div>` : '<p class="meta" style="margin:0 0 14px">Поки ніхто не чекає.</p>'}
  <div class="row" style="margin:6px 0 8px"><div class="label">Активні набори · ${live.length}</div><a class="btn small alt" href="#/shop-new">${ic.add}Новий</a></div>
  ${live.length ? `<div class="list">${live.map(o => { const sold = o.qty_total - o.qty_left; return `<div class="card" style="margin:0"><div class="row"><b>${esc(o.title)}</b><span class="pill ${o.free ? 'brown' : ''}">${o.free ? 'безкоштовно' : money(o.price)}</span></div>
    <div class="bar"><span style="width:${sold / o.qty_total * 100}%"></span></div>
    <div class="row"><span class="meta" style="margin:0">Заброньовано ${sold} з ${o.qty_total} · ${when(o.pickup_from, o.pickup_to)}</span><button class="btn small danger" data-act="close" data-id="${o.id}">Зняти</button></div></div>`; }).join('')}</div>`
    : `<div class="card empty">${ic.box}<p><b>Немає активних наборів</b></p><p class="meta">Викладіть те, що не встигнете продати сьогодні.</p></div>`}`;
};

// ----- час видачі: день, початок (кожні 30 хв), тривалість -----
const SLOTS = Array.from({ length: 32 }, (_, i) => 7 * 60 + i * 30); // 07:00 … 22:30
const DURS = [60, 90, 120, 180];
const hhmm = m => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const toMin = t => { const [h, m] = String(t).split(':'); return +h * 60 + (+m || 0); };
const nowMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
const slotOk = (day, m) => day === 'tomorrow' || m + 30 > nowMin(); // поточне півгодинне вікно ще можна
const durOk = (from, d) => from + d <= 24 * 60 - 1;
const durLabel = d => d % 60 ? `${Math.floor(d / 60)},5 год` : `${d / 60} год`;
const dayDate = day => { const d = new Date(); if (day === 'tomorrow') d.setDate(d.getDate() + 1); return d; };
const fmtDay = day => dayDate(day).toLocaleDateString('uk-UA', { weekday: 'short', day: 'numeric', month: 'long' });
function fixWhen(n) {
  if (!slotOk(n.day, toMin(n.from))) { const f = SLOTS.find(m => slotOk(n.day, m)); if (f == null) { n.day = 'tomorrow'; n.from = '18:00'; } else n.from = hhmm(f); }
  if (!durOk(toMin(n.from), n.dur)) n.dur = DURS.filter(d => durOk(toMin(n.from), d)).pop() || 30;
  n.to = hhmm(Math.min(toMin(n.from) + n.dur, 24 * 60 - 1));
}
function newOfferState() {
  const start = Math.min(Math.max(Math.ceil((nowMin() + 1) / 30) * 30, 7 * 60), 22 * 60 + 30);
  return { kind: 'set', photo: null, title: '', description: '', category: 'bake', old_price: '', mode: '50', price: '', qty: 3, weight_kg: 1.5, day: 'today', from: hhmm(start), dur: 120, halal: false };
}
function whenPicker(n) {
  fixWhen(n); const from = toMin(n.from);
  return `<div class="label" style="margin:4px 0 8px">Коли забрати</div>
  <div class="when">
  <div class="seg" role="group" aria-label="День видачі">${['today', 'tomorrow'].map(d => `<button type="button" class="${n.day === d ? 'on' : ''}" data-act="wday" data-d="${d}" aria-pressed="${n.day === d}">${d === 'today' ? 'Сьогодні' : 'Завтра'}<span class="sd">${dayDate(d).getDate()} ${dayDate(d).toLocaleDateString('uk-UA', { month: 'short' })}</span></button>`).join('')}</div>
  <div class="wlab">Початок видачі</div>
  <div class="slots" role="group" aria-label="Початок видачі">${SLOTS.filter(m => slotOk(n.day, m)).map(m => `<button type="button" class="slot${m === from ? ' on' : ''}" data-act="wfrom" data-m="${m}" aria-pressed="${m === from}">${hhmm(m)}</button>`).join('')}</div>
  <div class="wlab">Скільки часу чекаєте</div>
  <div class="durs" role="group" aria-label="Тривалість">${DURS.map(d => `<button type="button" class="${d === n.dur ? 'on' : ''}" data-act="wdur" data-d="${d}" ${durOk(from, d) ? '' : 'disabled'} aria-pressed="${d === n.dur}"><b>${durLabel(d)}</b><span>до ${hhmm(Math.min(from + d, 1439))}</span></button>`).join('')}</div>
  <div class="wsum">${ic.clock}<span>${n.day === 'today' ? 'Сьогодні' : 'Завтра'}, ${fmtDay(n.day)}<br><b>${n.from} – ${n.to}</b></span></div>
  </div>`;
}
V['shop-new'] = async () => {
  const s = await api.myShop(); const n = st.nf ||= newOfferState(); const sur = n.kind === 'surprise';
  const old = Number(n.old_price) || 0, auto = m => Math.round(old * (1 - m / 100));
  const price = n.mode === 'free' ? 0 : n.mode === 'own' ? Number(n.price) || 0 : auto(+n.mode);
  return `${back('shop')}<h2>Новий набір</h2>
  <div class="seg kind-seg" role="group" aria-label="Вид набору">
    <button type="button" class="${sur ? '' : 'on'}" data-act="kind" data-k="set" aria-pressed="${!sur}">Звичайний набір<span class="sd">покупець бачить, що всередині</span></button>
    <button type="button" class="${sur ? 'on' : ''}" data-act="kind" data-k="surprise" aria-pressed="${sur}">${pic('gift', 18)} Сюрприз-бокс<span class="sd">без сортування й фото, удвічі дешевше</span></button>
  </div>
  <p class="sub" style="margin-top:10px">${sur ? 'Складіть у пакет те, що не встигли продати. Покупець дізнається вміст лише при отриманні, тому ціна має бути щонайменше <b>вдвічі нижча</b> за цінність.' : 'Сфотографуйте продукти й коротко опишіть. Точність не обов’язкова.'}</p>
  <form data-form="offer" novalidate>
  ${sur ? '' : `<div class="field"><label for="o-photo">Фото</label>
  ${n.photo ? `<img class="photo" src="${n.photo}" alt="Фото набору">` : ''}
  <div class="photo-btns"><label class="btn ghost" for="o-photo" style="cursor:pointer">${ic.camera}Зробити фото</label>
  <label class="btn ghost" for="o-photo-g" style="cursor:pointer">${ic.gallery}З галереї</label></div>
  <input id="o-photo" type="file" accept="image/*" capture="environment" class="sr">
  <input id="o-photo-g" type="file" accept="image/*" class="sr"></div>`}
  <div class="field"><label for="o-title">Назва</label><input id="o-title" name="title" type="text" maxlength="80" value="${esc(n.title)}" placeholder="${sur ? 'Сюрприз-бокс' : 'Набір «Хлібний вечір»'}"></div>
  <div class="field"><label for="o-desc">${sur ? 'Підказка для покупця (необов’язково)' : 'Що всередині'}</label><textarea id="o-desc" name="description" rows="${sur ? 2 : 3}" maxlength="600" placeholder="${sur ? 'Наприклад: овочі, м’ясо, бакалія. Можуть бути алергени: молоко.' : 'Хліб, батон, 5 булочок. Спечено сьогодні.'}">${esc(n.description)}</textarea>${sur ? '<span class="hint">Без точного списку. Згадайте алергени, якщо вони можуть бути.</span>' : ''}</div>
  <div class="field"><label for="o-cat">${sur ? 'Що переважно в боксі' : 'Категорія'}</label><select id="o-cat" name="category">${Object.entries(CATS).map(([k, v]) => `<option value="${k}" ${k === n.category ? 'selected' : ''}>${v}</option>`).join('')}</select>${sur ? '<span class="hint">Якщо в боксі є молочне чи м’ясо, оберіть цю категорію: від неї залежить мінімальний термін придатності.</span>' : ''}</div>
  <div class="field"><label for="o-old">${sur ? 'Цінність продуктів у боксі, ₴' : 'Звичайна вартість продуктів, ₴'}</label><input id="o-old" name="old_price" type="number" inputmode="numeric" min="1" value="${esc(n.old_price)}" placeholder="1000"><span class="hint">${sur ? 'Скільки коштувало б усе за звичайними цінами. Покупець побачить: «цінність від …».' : 'Приблизна сума, якби покупець купував усе за звичайною ціною.'}</span></div>
  <div class="label" style="margin:0 0 8px">Ціна для покупця</div>
  <div class="modes">${(sur ? ['50', '60', '70'] : ['30', '50', '70']).map(m => `<button type="button" class="${n.mode === m ? 'on' : ''}" data-act="mode" data-m="${m}">−${m}%${old ? `<br><span class="meta">${money(auto(+m))}</span>` : ''}</button>`).join('')}
  <button type="button" class="${n.mode === 'own' ? 'on' : ''}" data-act="mode" data-m="own">Своя ціна</button>
  <button type="button" class="${n.mode === 'free' ? 'on' : ''}" data-act="mode" data-m="free" style="grid-column:span 2">Безкоштовно пільговикам</button></div>
  ${n.mode === 'own' ? `<div class="field"><label for="o-price">Ваша ціна, ₴</label><input id="o-price" name="price" type="number" inputmode="numeric" min="1" value="${esc(n.price)}"></div>` : ''}
  <p class="meta" style="margin:-4px 0 12px">Покупець заплатить у магазині: <b>${n.mode === 'free' ? 'безкоштовно' : money(price)}</b>. Комісія сервісу зараз 0%.</p>
  <div class="two"><div class="field"><label for="o-qty">Скільки наборів</label><input id="o-qty" name="qty" type="number" inputmode="numeric" min="1" max="200" value="${esc(n.qty)}"></div>
  <div class="field"><label for="o-kg">Вага одного, кг</label><input id="o-kg" name="weight_kg" type="number" inputmode="decimal" min="0.1" step="0.1" value="${esc(n.weight_kg)}"></div></div>
  ${whenPicker(n)}
  ${expiryField(n)}
  ${s.halal ? `<label class="check"><input type="checkbox" name="halal" ${n.halal ? 'checked' : ''}><span><b>Халяль</b>: товар має сертифікат</span></label>` : ''}
  <button class="btn wide">Опублікувати</button></form>`;
};

const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
// Найраніший дозволений термін: день видачі + запас за категорією.
function minExpiry(n) { const d = new Date(); if (n.day === 'tomorrow') d.setDate(d.getDate() + 1); d.setDate(d.getDate() + (EXPIRY_DAYS[n.category] || 0)); return ymd(d); }
const expiryField = n => `<div class="field"><label for="o-exp">Найближчий термін придатності в наборі</label>
  <input id="o-exp" name="expires_on" type="date" min="${minExpiry(n)}" value="${esc(n.expires_on || '')}" required>
  <span class="hint">${expiryRule(n.category)} <a href="#/terms">Правила</a></span></div>`;

V['shop-check'] = () => {
  const r = st.found;
  return `${back('shop')}<h2>Видача за кодом</h2><p class="sub">Попросіть у покупця 4-значний код з його телефону.</p>
  <form data-form="code" novalidate><div class="field"><label for="c-code">Код видачі</label>
  <input id="c-code" name="code" type="text" inputmode="numeric" maxlength="4" autocomplete="off" style="font-size:28px;letter-spacing:.3em;text-align:center"></div>
  <button class="btn wide">Перевірити</button></form>
  ${r ? `<div class="card" style="margin-top:14px"><div class="row"><b>${esc(r.title)}</b>${r.free ? '<span class="pill brown">безкоштовно</span>' : `<span class="pill">до оплати ${money(r.price)}</span>`}</div>
    <p style="margin:8px 0 0">Покупець: <b>${esc(r.buyer_name)}</b>${r.buyer_no ? ` · клієнт № ${r.buyer_no}` : ''}</p>
    ${r.free ? `<div class="notice" style="margin-top:10px"><b>Перевірте документ:</b> ${GROUPS[r.buyer_category] || 'пільгова категорія'}, ${GROUP_DOCS[r.buyer_category] || 'посвідчення'}. Лише подивіться, не копіюйте.</div>`
      : `<p class="meta">Спершу прийміть оплату ${money(r.price)} готівкою або карткою, потім видайте набір.</p>`}
    <button class="btn wide" style="margin-top:10px" data-act="issue" data-id="${r.id}">${r.free ? 'Документ перевірено, видати' : 'Оплачено, видати набір'}</button></div>` : ''}`;
};

// ----- власник -----
V['owner-lock'] = async () => api.mode === 'server' ? ownerLock() : `${back('', 'Вийти')}<div class="card" style="margin-top:8px;text-align:center"><div style="color:var(--green);display:flex;justify-content:center">${ic.lock.replace('<svg', '<svg width="40" height="40"')}</div>
  <h2>Вхід власника</h2><p class="meta">Цей розділ бачить лише власник сервісу.</p>
  <form data-form="pin" novalidate style="text-align:left;margin-top:12px"><div class="field"><label for="f-pin">PIN-код</label><input id="f-pin" name="pin" type="password" inputmode="numeric" autocomplete="off" maxlength="8"></div>
  <button class="btn wide">Увійти</button></form></div>`;

async function ownerLock() {
  const s = st.user ? await api.ownerState() : { role: false };
  const lockIc = `<div style="color:var(--green);display:flex;justify-content:center">${ic.lock.replace('<svg', '<svg width="40" height="40"')}</div>`;
  if (s.role && s.needCode) return `${back('', 'На головну')}<div class="card" style="margin-top:8px;text-align:center">${lockIc}
  <h2>Код підтвердження</h2><p class="meta">Відкрийте застосунок-автентифікатор (Google Authenticator або Bitwarden) і введіть 6 цифр для «Їжак».</p>
  <form data-form="ownercode" novalidate style="text-align:left;margin-top:12px"><div class="field"><label for="o-code">Код</label>
  <input id="o-code" name="code" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="6" style="font-size:28px;letter-spacing:.3em;text-align:center"></div>
  <button class="btn wide">Підтвердити</button></form></div>`;
  return `${back('', 'На головну')}<div class="card" style="margin-top:8px;text-align:center">${lockIc}
  <h2>Вхід власника</h2><p class="meta">Пошта і пароль акаунта власника.${st.user && st.user.role !== 'owner' ? ' Ви вийдете з поточного акаунта на цьому пристрої.' : ''}</p>
  <form data-form="ownerin" novalidate style="text-align:left;margin-top:12px">
  <div class="field"><label for="ow-mail">Пошта</label><input id="ow-mail" name="email" type="email" autocomplete="username" inputmode="email"></div>
  <div class="field"><label for="ow-pw">Пароль</label><input id="ow-pw" name="password" type="password" autocomplete="current-password" maxlength="72"></div>
  <button class="btn wide">Увійти</button></form>
  <button type="button" class="link-btn" data-act="forgotpw">Забули пароль?</button></div>`;
}
// Двофакторний захист у кабінеті власника.
async function mfaCard() {
  const s = await api.ownerState();
  if (s.enrolled) return `<div class="card"><div class="row"><b>Двофакторний захист</b><span class="pill">увімкнено</span></div><p class="meta" style="margin:6px 0 0">Без коду з телефона в облік не зайти, навіть знаючи пароль.</p></div>`;
  if (st.mfa) return `<div class="card"><b>Увімкнення захисту</b>
  <ol class="meta" style="margin:8px 0;padding-left:18px"><li>Встановіть Google Authenticator або відкрийте Bitwarden → Автентифікатор.</li><li>Відскануйте QR-код.</li><li>Введіть 6 цифр, які покаже застосунок.</li></ol>
  <div style="background:#fff;padding:10px;border-radius:12px;width:200px;margin:0 auto"><img src="${esc(st.mfa.qr)}" alt="QR-код для автентифікатора" width="180" height="180"></div>
  <p class="meta" style="word-break:break-all;margin:8px 0">Або введіть ключ вручну: <b>${esc(st.mfa.secret)}</b></p>
  <form data-form="mfafinish" novalidate><div class="field"><label for="m-code">Код із застосунку</label><input id="m-code" name="code" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="6" style="font-size:24px;letter-spacing:.3em;text-align:center"></div>
  <button class="btn wide">Підтвердити й увімкнути</button></form></div>`;
  return `<div class="card"><b>Двофакторний захист</b><p class="meta" style="margin:6px 0 10px">Рекомендуємо: крім пароля, вхід вимагатиме 6 цифр із застосунку на вашому телефоні.</p>
  <button class="btn alt wide" data-act="mfastart">Увімкнути</button></div>`;
}

const GOALS = { kg: ['кг врятованої їжі', s => s.kg], orders: ['виданих наборів', s => s.orders], shops: ['магазинів-партнерів', s => s.shops], buyers: ['покупців', s => s.buyers] };
async function goalBlock(s) {
  const set = await api.getSettings(), [label, fn] = GOALS[set.goalType] || GOALS.kg;
  const cur = fn(s), pct = Math.min(100, cur / set.goalValue * 100), reached = cur >= set.goalValue;
  return { set, reached, html: `<div class="card"><div class="row"><div class="label">Мета до запуску комісії</div><span class="pill ${reached ? '' : 'brown'}">${reached ? 'досягнуто' : 'у процесі'}</span></div>
  <div class="big" style="margin-top:6px">${set.goalType === 'kg' ? (Math.round(cur * 10) / 10).toLocaleString('uk-UA') : num(cur)} <span class="muted" style="font-size:16px">з ${num(set.goalValue)} ${label}</span></div>
  <div class="bar"><span style="width:${pct}%"></span></div>
  <p class="meta">${set.commissionOn ? `Комісія ${set.rate}% увімкнена.` : reached ? 'Мету досягнуто. Комісію можна вмикати у вкладці «Мета».' : 'Поки мету не досягнуто, сервіс працює без комісії.'}</p></div>` };
}

V.owner = async () => {
  const s = await api.stats(), g = await goalBlock(s);
  const cities = Object.entries(s.byCity).sort((a, b) => b[1].kg - a[1].kg);
  return `<h2>Облік власника</h2><p class="sub">${s.shops} магазинів · ${s.buyers} покупців · ${s.offersLive} активних наборів</p>
  <div class="card hero"><div class="label">Врятовано їжі</div><div class="big">${kg(s.kg)}</div><p class="meta" style="margin:4px 0 0">Їжа, яка інакше пішла б на смітник.</p></div>
  <div class="split"><div class="card"><div class="label">Заощаджено людям</div><div class="big">${money(s.saved)}</div></div>
  <div class="card"><div class="label">Видано наборів</div><div class="big">${num(s.orders)}</div><div class="meta">безкоштовно ${num(s.freeOrders)}</div></div></div>
  <div class="split"><div class="card"><div class="label">Оборот магазинів</div><div class="big">${money(s.turnover)}</div></div>
  <div class="card"><div class="label">Пільговиків</div><div class="big">${num(s.vulnerable)}</div><div class="meta">зареєстровано</div></div></div>
  ${await complaintsCard()}
  ${await ideasCard()}
  <a class="btn alt wide" href="#/owner-report" style="margin-bottom:12px">${ic.chart}Екран для відео і звіту</a>
  ${api.mode === 'server' ? await mfaCard() : ''}
  ${g.html}
  ${cities.length ? `<div class="card"><div class="label" style="margin-bottom:4px">По містах</div><table class="tbl"><tr><th>Місто</th><th>Магазини</th><th>Видано</th><th>Кг</th></tr>
  ${cities.map(([c, v]) => `<tr><td>${esc(c)}</td><td>${v.shops}</td><td>${v.orders}</td><td>${num(v.kg)}</td></tr>`).join('')}</table></div>` : ''}
  ${api.mode === 'local' ? '<button class="btn ghost wide" data-act="ownerout">Вийти з кабінету власника</button>' : ''}`;
};

async function ideasCard() {
  const xs = await api.ownerIdeas().catch(() => []), n = xs.filter(c => c.status === 'new').length;
  return `<a class="card complaints-card" href="#/owner-ideas"><div class="row"><b>Ідеї та допомога</b><span class="pill ${n ? '' : 'gray'}">${n ? `нових: ${n}` : 'нових немає'}</span></div>
  <p class="meta" style="margin:4px 0 0">Усього ${xs.length}. Ідеї, заклади, волонтери, підтримка.</p></a>`;
}
V['owner-ideas'] = async () => {
  const xs = await api.ownerIdeas(), fresh = xs.filter(c => c.status === 'new'), old = xs.filter(c => c.status !== 'new');
  const card = c => `<div class="card" style="margin:0"><div class="row"><b>${HELP[c.kind] ? HELP[c.kind][0] + ' ' + HELP[c.kind][1] : 'Інше'}</b><span class="pill ${c.status === 'new' ? '' : 'gray'}">${c.status === 'new' ? 'нове' : 'прочитано'}</span></div>
    <p style="margin:6px 0">${esc(c.text)}</p>
    <div class="meta">${fmtDt(c.created_at)} · ${esc(c.who?.name || 'користувач')}${c.who?.client_no ? ` № ${c.who.client_no}` : ''}${c.contact ? ` · ${esc(c.contact)}` : ''}${c.who?.phone ? ` · <a href="tel:${esc(c.who.phone)}">${esc(c.who.phone)}</a>` : ''}</div>
    <button class="btn ${c.status === 'new' ? 'alt' : 'ghost'} small" style="margin-top:8px" data-act="idone" data-id="${c.id}" data-v="${c.status === 'new' ? 1 : 0}">${c.status === 'new' ? 'Прочитано' : 'Повернути в нові'}</button></div>`;
  return `${back('owner', 'До обліку')}<h2>Ідеї та допомога</h2><p class="sub">Що пишуть люди в «Допоможіть Їжаку рости».</p>
  <div class="list">${fresh.map(card).join('') || '<p class="meta">Нових повідомлень немає.</p>'}</div>
  ${old.length ? `<div class="label" style="margin:16px 0 8px">Прочитані</div><div class="list">${old.map(card).join('')}</div>` : ''}`;
};
async function complaintsCard() {
  const cs = await api.ownerComplaints().catch(() => []), n = cs.filter(c => c.status === 'new').length;
  return `<a class="card complaints-card ${n ? 'has-new' : ''}" href="#/owner-complaints"><div class="row"><b>Скарги</b><span class="pill ${n ? 'red' : 'gray'}">${n ? `нових: ${n}` : 'нових немає'}</span></div>
  <p class="meta" style="margin:4px 0 0">Усього ${cs.length}. Натисніть, щоб переглянути.</p></a>`;
}
V['owner-complaints'] = async () => {
  const cs = await api.ownerComplaints(), fresh = cs.filter(c => c.status === 'new'), old = cs.filter(c => c.status !== 'new');
  const card = c => `<div class="card" style="margin:0"><div class="row"><b>${REASONS[c.reason] || esc(c.reason)}</b><span class="pill ${c.status === 'new' ? 'red' : 'gray'}">${c.status === 'new' ? 'нова' : 'розглянуто'}</span></div>
    <div class="meta">${fmtDt(c.created_at)} · <a href="#/owner-shop/${c.shop_id}">${esc(c.shop?.name || 'заклад')}${c.shop?.shop_no ? ` № ${c.shop.shop_no}` : ''}</a>${c.offer?.title ? ` · ${esc(c.offer.title)}` : ''}</div>
    ${c.details ? `<p style="margin:6px 0">«${esc(c.details)}»</p>` : ''}
    <div class="meta">Від: ${esc(c.who?.name || 'покупець')}${c.who?.client_no ? ` № ${c.who.client_no}` : ''}${c.who?.phone ? ` · <a href="tel:${esc(c.who.phone)}">${esc(c.who.phone)}</a>` : ''}</div>
    <button class="btn ${c.status === 'new' ? 'alt' : 'ghost'} small" style="margin-top:8px" data-act="cdone" data-id="${c.id}" data-v="${c.status === 'new' ? 1 : 0}">${c.status === 'new' ? 'Розглянуто' : 'Повернути в нові'}</button></div>`;
  return `${back('owner', 'До обліку')}<h2>Скарги</h2><p class="sub">Нові спершу. Якщо скарг на заклад багато, його можна приховати на сторінці закладу.</p>
  <div class="list">${fresh.map(card).join('') || '<p class="meta">Нових скарг немає.</p>'}</div>
  ${old.length ? `<div class="label" style="margin:16px 0 8px">Розглянуті</div><div class="list">${old.map(card).join('')}</div>` : ''}`;
};

// ----- власник: магазини -----
const PERIODS = [['7', '7 днів'], ['30', '30 днів'], ['all', 'Увесь час']];
const fmtDt = d => d ? new Date(d).toLocaleString('uk-UA', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—';
const pct = x => `${Math.round(x * 100)}%`;
// Рахує все по кожному магазину за обраний період.
function analyze(d) {
  const from = st.oPeriod === 'all' ? 0 : Date.now() - Number(st.oPeriod || 30) * 864e5;
  const inP = x => new Date(x.created_at).getTime() >= from, now = Date.now();
  const rows = d.shops.map(s => {
    const offers = d.offers.filter(o => o.shop_id === s.id && inP(o)), res = d.res.filter(r => r.shop_id === s.id && inP(r));
    const picked = res.filter(r => r.status === 'picked'), free = picked.filter(r => r.free), paid = picked.filter(r => !r.free);
    const paidOffers = offers.filter(o => !o.free), posted = offers.reduce((a, o) => a + o.qty_total, 0);
    const rated = picked.filter(r => r.rating), last = [...offers, ...res].map(x => new Date(x.created_at).getTime()).sort((a, b) => b - a)[0];
    return {
      s, offers, res, picked, posted,
      issued: picked.length, freeN: free.length,
      kg: picked.reduce((a, r) => a + Number(r.weight_kg), 0), kgFree: free.reduce((a, r) => a + Number(r.weight_kg), 0),
      turnover: paid.reduce((a, r) => a + r.price, 0), saved: picked.reduce((a, r) => a + (r.old_price - r.price), 0),
      avgDisc: paidOffers.length ? paidOffers.reduce((a, o) => a + (1 - o.price / o.old_price), 0) / paidOffers.length : null,
      avgPrice: paidOffers.length ? paidOffers.reduce((a, o) => a + o.price, 0) / paidOffers.length : null,
      avgOld: paidOffers.length ? paidOffers.reduce((a, o) => a + o.old_price, 0) / paidOffers.length : null,
      noShow: res.filter(r => r.status === 'expired').length, cancelled: res.filter(r => r.status === 'cancelled').length,
      sellThrough: posted ? picked.length / posted : null,
      rating: rated.length ? rated.reduce((a, r) => a + r.rating, 0) / rated.length : null,
      live: d.offers.filter(o => o.shop_id === s.id && o.status === 'active' && o.qty_left > 0 && new Date(o.pickup_to).getTime() > now).length,
      kgAll: d.res.filter(x => x.shop_id === s.id && x.status === 'picked').reduce((a, x) => a + Number(x.weight_kg), 0),
      last,
    };
  }).sort((a, b) => b.kg - a.kg || b.issued - a.issued);
  const tot = k => rows.reduce((a, r) => a + (r[k] || 0), 0);
  return { rows, total: { shops: rows.length, active: rows.filter(r => r.offers.length).length, issued: tot('issued'), freeN: tot('freeN'), kg: tot('kg'), turnover: tot('turnover'), saved: tot('saved'), posted: tot('posted'), noShow: tot('noShow') } };
}
const periodSeg = () => `<div class="seg" role="group" aria-label="Період" style="margin-bottom:14px">${PERIODS.map(([v, l]) => `<button class="${(st.oPeriod || '30') === v ? 'on' : ''}" data-act="operiod" data-v="${v}" aria-pressed="${(st.oPeriod || '30') === v}">${l}</button>`).join('')}</div>`;
const statLine = (label, val) => `<div class="kv"><span class="meta">${label}</span><b>${val}</b></div>`;

V['owner-shops'] = async () => {
  const { rows, total: t } = analyze(await api.ownerData());
  return `<h2>Магазини</h2><p class="sub">${t.shops} зареєстровано · ${t.active} викладали набори за період</p>
  ${periodSeg()}
  <div class="split"><div class="card"><div class="label">Видано наборів</div><div class="big">${num(t.issued)}</div><div class="meta">безкоштовно ${num(t.freeN)} · з ${num(t.posted)} викладених</div></div>
  <div class="card"><div class="label">Врятовано</div><div class="big">${kg(t.kg)}</div><div class="meta">оборот ${money(t.turnover)}</div></div></div>
  <div class="split"><div class="card"><div class="label">Заощаджено людям</div><div class="big">${money(t.saved)}</div></div>
  <div class="card"><div class="label">Не прийшли</div><div class="big">${num(t.noShow)}</div><div class="meta">броні, які згоріли</div></div></div>
  <div class="label" style="margin:10px 0 8px">Рейтинг магазинів за врятованою їжею</div>
  <div class="list">${rows.map((r, i) => `<a class="card shop-row" href="#/owner-shop/${r.s.id}" style="margin:0;display:block;color:inherit;text-decoration:none">
    <div class="row"><b>${i + 1}. ${esc(r.s.name)}${r.s.shop_no ? ` <span class="meta">№ ${r.s.shop_no}</span>` : ''}</b>${r.s.hidden ? '<span class="pill" style="background:var(--red-soft);color:var(--red)">приховано</span>' : r.s.verified ? '<span class="pill">перевірений</span>' : '<span class="pill brown">не перевірений</span>'}</div>
    <div class="meta">${esc(r.s.type)} · ${esc(r.s.city)} · ${r.live ? `зараз ${r.live} набор(и)` : 'зараз наборів немає'}</div>
    <div class="mini-stats"><span><b>${kg(r.kg)}</b> врятовано</span><span><b>${num(r.issued)}</b> видано${r.freeN ? `, ${r.freeN} безкошт.` : ''}</span><span><b>${r.avgDisc == null ? '—' : '−' + pct(r.avgDisc)}</b> знижка</span><span><b>${r.sellThrough == null ? '—' : pct(r.sellThrough)}</b> розібрано</span></div>
  </a>`).join('') || '<p class="meta">Магазинів ще немає.</p>'}</div>`;
};

V['owner-shop'] = async id => {
  const { rows } = analyze(await api.ownerData()), r = rows.find(x => x.s.id === id);
  if (!r) return `${back('owner-shops', 'До магазинів')}<p class="meta">Магазин не знайдено.</p>`;
  const s = r.s, offerById = Object.fromEntries(r.offers.map(o => [o.id, o]));
  const sold = o => r.res.filter(x => x.offer_id === o.id && x.status === 'picked').length;
  return `${back('owner-shops', 'До магазинів')}<h2>${esc(s.name)}${s.shop_no ? ` <span class="meta">№ ${s.shop_no}</span>` : ''}</h2>
  <p class="sub">${esc(s.type)} · ${esc(s.city)}, ${esc(s.address)} · <a href="tel:${esc(s.phone)}">${esc(s.phone)}</a> · з ${new Date(s.created_at).toLocaleDateString('uk-UA')}</p>
  <div class="card">
    ${statLine('Умови для закладів', s.terms_at ? 'прийняті ' + new Date(s.terms_at).toLocaleDateString('uk-UA') : '<span style="color:var(--red)">не прийняті</span>')}
    ${statLine('Google Maps', s.gmaps_url && GMAPS_RE.test(s.gmaps_url) ? `<a href="${esc(s.gmaps_url)}" target="_blank" rel="noopener">відкрити ↗</a>` : 'немає')}
    ${statLine('Позначка', s.verified ? 'перевірений' : `ні (${kg(r.kgAll)} з ${VERIFY_KG} кг)`)}
    ${statLine('Видно покупцям', s.hidden ? '<span style="color:var(--red)">приховано</span>' : 'так')}
    <div class="two" style="margin-top:10px"><button class="btn ${s.hidden ? 'alt' : 'danger'} small" data-act="oshop" data-id="${s.id}" data-k="hidden" data-v="${s.hidden ? 0 : 1}">${s.hidden ? 'Показати заклад' : 'Приховати заклад'}</button>
    <button class="btn ghost small" data-act="oshop" data-id="${s.id}" data-k="verified" data-v="${s.verified ? 0 : 1}">${s.verified ? 'Зняти «перевірений»' : 'Дати «перевірений»'}</button></div>
  </div>
  ${periodSeg()}
  <div class="split"><div class="card"><div class="label">Врятовано</div><div class="big">${kg(r.kg)}</div><div class="meta">з них безкоштовно ${kg(r.kgFree)}</div></div>
  <div class="card"><div class="label">Видано</div><div class="big">${num(r.issued)}</div><div class="meta">безкоштовно ${num(r.freeN)}</div></div></div>
  <div class="card">
    ${statLine('Викладено наборів', `${num(r.posted)} шт. у ${r.offers.length} пропозиціях`)}
    ${statLine('Розібрано з викладених', r.sellThrough == null ? '—' : pct(r.sellThrough))}
    ${statLine('Середня ціна набору', r.avgPrice == null ? '—' : `${money(r.avgPrice)} замість ${money(r.avgOld)}`)}
    ${statLine('Середня знижка', r.avgDisc == null ? '—' : '−' + pct(r.avgDisc))}
    ${statLine('Оборот магазину через Їжак', money(r.turnover))}
    ${statLine('Заощаджено покупцям', money(r.saved))}
    ${statLine('Не прийшли за бронню', `${num(r.noShow)}${r.res.length ? ` (${pct(r.noShow / r.res.length)})` : ''}`)}
    ${statLine('Скасовано покупцями', num(r.cancelled))}
    ${statLine('Оцінка покупців', r.rating == null ? 'ще немає' : `${r.rating.toFixed(1)} з 5`)}
    ${statLine('Остання активність', r.last ? fmtDt(r.last) : '—')}
  </div>
  <div class="label" style="margin:14px 0 8px">Пропозиції наборів · ${r.offers.length}</div>
  <div class="list">${r.offers.slice(0, 60).map(o => `<div class="card" style="margin:0"><div class="row"><b>${esc(o.title)}</b>${o.free ? '<span class="pill brown">безкоштовно</span>' : `<span class="pill">${money(o.price)} <s class="meta">${money(o.old_price)}</s> −${pct(1 - o.price / o.old_price)}</span>`}</div>
    <div class="meta">${CATS[o.category] || esc(o.category)} · ${fmtDt(o.created_at)} · видано ${sold(o)} з ${o.qty_total} · ${kg(Number(o.weight_kg))} кожен${o.status === 'active' && new Date(o.pickup_to) > new Date() ? ' · <b>активний</b>' : ''}</div></div>`).join('') || '<p class="meta">За цей період наборів не було.</p>'}</div>
  <div class="label" style="margin:14px 0 8px">Кому видано · ${r.picked.length}</div>
  <div class="list">${r.picked.slice(0, 100).map(x => `<div class="card" style="margin:0"><div class="row"><b>${esc(x.buyer_name || 'покупець')}${x.buyer_no ? ` <span class="meta">№ ${x.buyer_no}</span>` : ''}</b>${x.free ? '<span class="pill brown">безкоштовно</span>' : `<span class="pill">${money(x.price)}</span>`}</div>
    <div class="meta">${esc(x.title)} · ${kg(Number(x.weight_kg))} · ${fmtDt(x.picked_at || x.created_at)}${x.free && x.buyer_category ? ` · ${GROUPS[x.buyer_category] || ''}` : ''}${x.rating ? ` · оцінка ${x.rating}/5` : ''}</div></div>`).join('') || '<p class="meta">За цей період видач не було.</p>'}</div>
  ${r.picked.length > 100 ? '<p class="meta">Показано останні 100 видач.</p>' : ''}`;
};

V['owner-goal'] = async () => {
  const s = await api.stats(), g = await goalBlock(s), set = g.set;
  return `<h2>Мета і комісія</h2>${g.html}
  <form data-form="goal" novalidate><div class="field"><label for="g-type">Що рахуємо</label><select id="g-type" name="goalType">
  ${Object.entries(GOALS).map(([k, [l]]) => `<option value="${k}" ${k === set.goalType ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
  <div class="two"><div class="field"><label for="g-val">Мета</label><input id="g-val" name="goalValue" type="number" min="1" value="${set.goalValue}"></div>
  <div class="field"><label for="g-rate">Комісія після мети, %</label><input id="g-rate" name="rate" type="number" min="0" max="30" value="${set.rate}"></div></div>
  <label class="check"><input type="checkbox" name="commissionOn" ${set.commissionOn ? 'checked' : ''} ${g.reached || set.commissionOn ? '' : 'disabled'}>
  <span><b>Увімкнути комісію</b><br><span class="meta">${g.reached ? 'Комісія вже в ціні, магазин побачить її у своєму кабінеті.' : 'Стане доступно, коли мету буде досягнуто.'}</span></span></label>
  <button class="btn wide">Зберегти</button></form>`;
};

// ----- власник: великий екран для відео і звіту -----
// «Живі дані» — справжні цифри з бази (рахуються від нуля). «Демо-сценарій» — вигадані цифри для репетиції, позначені написом «демо».
const REP_KEYS = [['kg', 'кг врятованої їжі'], ['saved', 'гривень заощаджено людям'], ['orders', 'наборів видано'], ['shops', 'закладів-партнерів'], ['free', 'наборів безкоштовно пільговикам'], ['co2', 'кг CO₂ не потрапило в повітря']];
const REP_DEMO = { days: 90, kg: 3650, saved: 214000, orders: 1830, shops: 14, free: 320 };
const CO2_PER_KG = 2.5; // приблизно стільки CO₂-еквівалента дає 1 кг їжі на смітнику
V['owner-report'] = async () => {
  const s = await api.stats(), demo = !!st.repDemo;
  const city = Object.entries(s.byCity || {}).sort((a, b) => b[1].kg - a[1].kg)[0]?.[0] || 'Павлоград';
  st.repTarget = demo ? REP_DEMO : { kg: s.kg, saved: s.saved, orders: s.orders, shops: s.shops, free: s.freeOrders };
  st.repTarget.co2 = st.repTarget.kg * CO2_PER_KG;
  return `<div class="report" data-report>
    <div class="rep-head"><span class="rep-logo">${LOGO}</span><div><b>Їжак</b><span>Рятуємо їжу · ${esc(city)}</span></div>${demo ? '<span class="rep-demo">демо</span>' : ''}</div>
    <div class="rep-day" data-rep-day>${demo ? 'День 0 пілоту' : 'Старт пілоту'}</div>
    <div class="rep-hero"><b data-rep="kg">0</b><span>${REP_KEYS[0][1]}</span></div>
    <div class="rep-grid">${REP_KEYS.slice(1).map(([k, l]) => `<div><b data-rep="${k}">0</b><span>${l}</span></div>`).join('')}</div>
    <div class="rep-bar"><span data-rep-bar></span></div>
    <div class="rep-ctl">
      <button class="btn" data-act="repgo">${ic.chart}Почати</button>
      <div class="seg" role="group" aria-label="Дані"><button class="${demo ? '' : 'on'}" data-act="repmode" data-v="0" aria-pressed="${!demo}">Живі дані</button><button class="${demo ? 'on' : ''}" data-act="repmode" data-v="1" aria-pressed="${demo}">Демо-сценарій</button></div>
      <a class="link-btn" href="#/owner">Вийти з екрана</a>
    </div>
  </div>`;
};
let repRaf = 0;
function repRun() {
  cancelAnimationFrame(repRaf);
  const box = $('[data-report]'); if (!box) return;
  const demo = !!st.repDemo, T = st.repTarget, dur = demo ? 45000 : 4000, t0 = performance.now();
  box.classList.add('running');
  const step = now => {
    if (!document.body.contains(box)) return;
    const x = Math.min(1, (now - t0) / dur);
    // живі: швидко і плавно до справжнього числа; демо: повільний старт, далі ріст прискорюється, як у справжньому пілоті
    const f = demo ? x ** 1.7 : 1 - (1 - x) ** 3;
    for (const [k] of REP_KEYS) { const el = box.querySelector(`[data-rep="${k}"]`); if (el) el.textContent = num((T[k] || 0) * (k === 'shops' && demo ? Math.min(1, x * 1.6) : f)); }
    const d = box.querySelector('[data-rep-day]');
    if (d) d.textContent = demo ? `День ${Math.round(x * REP_DEMO.days)} пілоту` : x < 1 ? 'Рахуємо…' : `Станом на ${new Date().toLocaleDateString('uk-UA', { day: 'numeric', month: 'long', year: 'numeric' })}`;
    box.querySelector('[data-rep-bar]').style.width = x * 100 + '%';
    if (x < 1) repRaf = requestAnimationFrame(step); else box.classList.remove('running');
  };
  repRaf = requestAnimationFrame(step);
}

V.notfound = () => `<div class="card empty"><p><b>Сторінку не знайдено</b></p><a class="btn" href="#/">На головну</a></div>`;

// ---------- мапа (Leaflet + OpenStreetMap, без ключів) ----------
let leafletP = null;
function loadLeaflet() {
  if (window.L) return Promise.resolve();
  return leafletP ||= new Promise((res, rej) => {
    const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'vendor/leaflet/leaflet.css'; document.head.appendChild(css);
    const js = document.createElement('script'); js.src = 'vendor/leaflet/leaflet.js'; js.onload = res; js.onerror = () => rej(new Error('map')); document.head.appendChild(js);
  });
}
let placePt = null;
async function drawPlace() {
  const el = $('#map[data-place]'); if (!el) return;
  try { await loadLeaflet(); } catch { el.innerHTML = '<p class="meta" style="padding:16px">Мапа не завантажилась. Перевірте інтернет.</p>'; return; }
  const s = await api.myShop(); placePt = [s.lat, s.lng];
  const m = L.map(el).setView(placePt, s.geo_exact ? 17 : 13);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(m);
  const icon = L.divIcon({ className: '', html: `<span class="mpin" style="background:var(--green)">${pic('bake', 18)}</span>`, iconSize: [34, 34], iconAnchor: [17, 17] });
  const mk = L.marker(placePt, { icon, draggable: true }).addTo(m);
  const set = ll => { placePt = [+ll.lat.toFixed(6), +ll.lng.toFixed(6)]; mk.setLatLng(ll); const a = $('#gm-check'); if (a) a.href = gmPoint(...placePt); };
  mk.on('dragend', () => set(mk.getLatLng()));
  m.on('click', e => set(e.latlng));
}
async function drawMap() {
  const el = $('#map'); if (!el) return;
  try { await loadLeaflet(); } catch { el.innerHTML = '<p class="meta" style="padding:16px">Мапа не завантажилась. Перевірте інтернет.</p>'; return; }
  const c = await cityCenter(st.user.city || 'Київ');
  const m = L.map(el, { zoomControl: true }).setView(c, 13);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(m);
  const byShop = new Map();
  for (const o of st.mapOffers || []) if (o.shop?.lat) (byShop.get(o.shop.id) || byShop.set(o.shop.id, { s: o.shop, os: [] }).get(o.shop.id)).os.push(o);
  const pts = [];
  for (const { s, os } of byShop.values()) {
    const [k, col] = catLook(os[0].category);
    const icon = L.divIcon({ className: '', html: `<span class="mpin" style="background:${col}">${pic(k, 18)}</span>`, iconSize: [34, 34], iconAnchor: [17, 17] });
    L.marker([s.lat, s.lng], { icon, title: s.name }).addTo(m).bindPopup(`<b>${esc(s.name)}</b><br>${esc(s.address)}<br>${os.map(o => `<a href="#/offer/${o.id}">${esc(o.title)}</a> · ${o.free ? 'безкоштовно' : money(o.price)}`).join('<br>')}<br><a href="${mapsUrl(s)}" target="_blank" rel="noopener">Маршрут у Google Maps ↗</a>`);
    pts.push([s.lat, s.lng]);
  }
  if (pts.length > 1) m.fitBounds(pts, { padding: [30, 30], maxZoom: 15 });
}

// ---------- рамка: шапка, навігація, маршрутизація ----------
const NAV = {
  buyer: [['feed', 'Набори', ic.home], ['my', 'Мої', ic.ticket], ['profile', 'Профіль', ic.me]],
  shop: [['shop', 'Зведення', ic.chart], ['shop-new', 'Новий набір', ic.add], ['shop-check', 'Видача', ic.box], ['profile', 'Профіль', ic.me]],
  owner: [['owner', 'Облік', ic.chart], ['owner-shops', 'Магазини', ic.box], ['owner-goal', 'Мета', ic.flag], ['profile', 'Профіль', ic.me]],
};
const ROLE_ROUTES = { buyer: ['feed', 'offer', 'my', 'onboard', 'profile', 'terms', 'privacy', 'complain', 'complain-thanks', 'help', 'help-thanks'], shop: ['shop', 'shop-new', 'shop-check', 'shop-setup', 'shop-place', 'profile', 'terms', 'privacy', 'help', 'help-thanks'], owner: ['profile', 'terms', 'privacy', 'help', 'help-thanks'], registrar: ['profile', 'terms', 'privacy', 'help', 'help-thanks'] };

async function resolve(route) {
  if (route.includes('=')) route = ''; // посилання з листа (#access_token=…, #error=…) ведуть на головну
  const u = st.user = await api.me();
  if (st.recovery == null) st.recovery = /[?&]recovery=1/.test(location.search);
  if (st.recovery) {
    history.replaceState(null, '', location.pathname + '#/' + (u ? 'reset' : 'login'));
    if (u) return 'reset';
    st.recovery = false; st.recoveryFail = true; st.lm = 'forgot'; return 'login';
  }
  if (route === 'login' && ['forgot', 'rsent'].includes(st.lm)) return 'login';
  if (api.mode === 'server') st.ownerOk = u?.role === 'owner' && (!route.startsWith('owner') || (await api.ownerState()).ok);
  if (route.startsWith('owner')) return st.ownerOk ? (route === 'owner-lock' ? 'owner' : route) : 'owner-lock';
  if (!u) return ['login', 'terms', 'privacy'].includes(route) ? route : '';
  if (u.role === 'buyer' && !u.city) return 'onboard';
  if (u.role === 'shop' && !(await api.myShop())) {
    const p = await api.pendingShop();
    if (p) { try { await api.saveShop(p); await api.clearPendingShop(); st.placeFirst = true; return 'shop-place'; } catch { /* покажемо форму */ } }
    return 'shop-setup';
  }
  const home = u.role === 'shop' ? 'shop' : u.role === 'owner' ? 'owner' : 'feed';
  if (route === '' || route === 'login' || (route === 'onboard' && u.city)) return home;
  return ROLE_ROUTES[u.role].includes(route) ? route : V[route] ? home : 'notfound';
}

let lastRoute = null, lastHash = '';
async function render() {
  const [raw = '', arg] = location.hash.replace(/^#\/?/, '').split('/');
  const route = await resolve(raw);
  if (route !== raw) { history.replaceState(null, '', '#/' + route); }
  let html;
  try { html = await V[route](arg); } catch (e) { html = `<div class="card empty"><p><b>Щось пішло не так</b></p><p class="meta">${esc(e.message)}</p></div>`; }
  const same = route === lastRoute && location.hash === lastHash, y = scrollY, sx = $('.slots')?.scrollLeft;
  const scr = $('#screen'); scr.innerHTML = html; lastRoute = route; lastHash = location.hash;
  if (same) { scrollTo(0, y); if (sx != null && $('.slots')) $('.slots').scrollLeft = sx; } else { scrollTo(0, 0); $('.slot.on')?.scrollIntoView({ block: 'nearest', inline: 'center' }); }
  const u = st.user, owner = route.startsWith('owner') && route !== 'owner-lock';
  $('#top').innerHTML = `<button class="brand" id="logo" aria-label="Їжак">${LOGO}Їжак</button>
    <span style="display:flex;gap:6px;align-items:center">${api.mode === 'local' ? '<span class="testbadge">тест</span>' : ''}${u && u.role === 'buyer' && u.city && !owner ? `<a class="city" href="#/profile">${esc(u.city)}</a>` : ''}</span>`;
  const items = owner ? NAV.owner : u && !['', 'login', 'onboard', 'owner-lock'].includes(route) && !(route === 'shop-setup' && !(await api.myShop())) ? NAV[u.role] || null : null;
  const nav = $('#nav'); nav.hidden = !items;
  nav.innerHTML = items ? items.map(([k, l, i]) => `<a href="#/${k}" class="${route === k || (route === 'offer' && k === 'feed') || (route === 'owner-shop' && k === 'owner-shops') || (['owner-complaints', 'owner-ideas'].includes(route) && k === 'owner') ? 'on' : ''}" ${route === k ? 'aria-current="page"' : ''}>${i}${l}</a>`).join('') : '';
  if (route === '' && !st.introDone) {
    const w = $('.welcome.intro'), h = w?.querySelector('.w-hero');
    if (h) { const q = h.getBoundingClientRect(); w.style.setProperty('--drop', Math.max(0, (innerHeight - q.height) / 2 - q.top) + 'px'); }
    st.introDone = true;
  }
  if (route === 'feed' && st.view === 'map') drawMap();
  if (route === 'shop-place') drawPlace();
  document.body.classList.toggle('present', route === 'owner-report');
  document.dispatchEvent(new CustomEvent('yz:rendered', { detail: route }));
}

// ---------- дії ----------
const run = fn => async (...a) => { try { await fn(...a); } catch (e) { toast(e.message); } };
const A = {
  pick: el => { st.role = el.dataset.role; go('login'); },
  view: el => { st.view = el.dataset.v; render(); },
  cat: el => { st.cat = el.dataset.c; render(); },
  seed: async () => { await api.seedDemo(st.user.city || 'Київ'); toast('Додано демо-магазини й набори.'); if (st.user.role === 'buyer') go('feed'); else render(); },
  reserve: async el => { const r = await api.reserve(el.dataset.id); toast(`Заброньовано. Ваш код: ${r.code}`); go('my'); },
  cancel: async el => { if (!confirm('Скасувати бронь?')) return; await api.cancel(el.dataset.id); toast('Бронь скасовано.'); render(); },
  star: el => { st.stars[el.dataset.id] = +el.dataset.n; render(); },
  close: async el => { if (!confirm('Зняти набір з продажу?')) return; await api.closeOffer(el.dataset.id); toast('Набір знято.'); render(); },
  mode: el => { saveNf(); st.nf.mode = el.dataset.m; render(); },
  kind: el => { saveNf(); st.nf.kind = el.dataset.k; if (st.nf.kind === 'surprise') { st.nf.photo = null; if (+st.nf.mode && +st.nf.mode < 50) st.nf.mode = '50'; } render(); },
  fontsize: el => { if (el.dataset.v) localStorage.setItem('yizhak.fs', el.dataset.v); else localStorage.removeItem('yizhak.fs'); applyFs(); render(); },
  tour: async () => { const role = st.user?.role; let ctx = {};
    if (role === 'buyer') { const o = await api.listOffers({ city: st.user.city }); ctx.firstOffer = o.find(x => x.status === 'active' && x.qty_left > 0)?.id; }
    startTour(role === 'shop' ? SHOP_TOUR : BUYER_TOUR, { go, ctx, onEnd: render }); },
  citypick: el => { const f = el.closest('.city-field'), i = f?.querySelector('[data-city]'); if (!i) return; i.value = el.dataset.v; f.querySelector('.city-sug').hidden = true; },
  mfastart: async () => { st.mfa = await api.mfaStart(); render(); },
  acceptterms: async () => { await api.acceptTerms(); toast('Дякуємо! Тепер можна викладати набори.'); render(); },
  oshop: async el => { await api.ownerSetShop(el.dataset.id, { [el.dataset.k]: el.dataset.v === '1' }); toast('Збережено.'); render(); },
  operiod: el => { st.oPeriod = el.dataset.v; render(); },
  repgo: () => repRun(),
  idone: async el => { await api.ownerIdeaDone(el.dataset.id, el.dataset.v === '1'); render(); },
  howto: el => { if (el.dataset.v) localStorage.setItem('yizhak.howtoHidden', '1'); else localStorage.removeItem('yizhak.howtoHidden'); render(); },
  helpkind: el => { st.helpKind = el.dataset.v; render(); },
  share: async () => {
    const d = { title: 'Їжак', text: 'Їжак рятує їжу: набори продуктів зі знижкою в магазинах поруч.', url: 'https://yizhak.org.ua' };
    try { if (navigator.share) return await navigator.share(d); await navigator.clipboard.writeText(d.url); toast('Посилання скопійовано: yizhak.org.ua'); } catch { /* скасовано */ }
  },
  cdone: async el => { await api.ownerComplaintDone(el.dataset.id, el.dataset.v === '1'); render(); },
  forgotpw: () => { st.lm = 'forgot'; go('login'); },
  repmode: el => { st.repDemo = el.dataset.v === '1'; render(); },
  lmode: el => { st.lm = el.dataset.m; render(); },
  tourno: () => { localStorage.setItem('yizhak.tourSeen', '1'); render(); },
  wday: el => { saveNf(); st.nf.day = el.dataset.d; render(); },
  wfrom: el => { saveNf(); st.nf.from = hhmm(+el.dataset.m); render(); },
  wdur: el => { saveNf(); st.nf.dur = +el.dataset.d; render(); },
  placeok: async () => { if (placePt) await api.setShopPoint(...placePt); toast('Готово. Тепер додайте перший набір.'); go('shop'); },
  issue: async el => { await api.issue(el.dataset.id); st.found = null; toast('Набір видано. Дякуємо!'); render(); },
  logout: async el => {
    if (api.mode === 'server' && !el.dataset.mail && !confirm('У акаунта ще немає пароля. Після виходу повернутися в нього не вийде. Спершу задайте пароль у профілі. Все одно вийти?')) return;
    await api.signOut(); st.ownerOk = false; st.lm = ''; go('');
  },
  reset: async () => { if (!confirm('Видалити всі тестові дані на цьому пристрої?')) return; await api.resetAll(); st.nf = null; go(''); },
  ownerout: () => { st.ownerOk = false; go(''); toast('Ви вийшли з кабінету власника.'); },
};
function saveNf() {
  const f = document.querySelector('form[data-form="offer"]'); if (!f || !st.nf) return;
  const d = Object.fromEntries(new FormData(f));
  Object.assign(st.nf, d, { halal: !!d.halal });
}
let pinTries = 0, pinLock = 0;
const F = {
  signup: async d => {
    const r = await api.register({ ...d, role: st.role });
    if (r?.needConfirm) { st.lm = 'sent'; st.sentTo = r.email; return render(); }
    st.lm = ''; go('');
  },
  signin: async d => { await api.login(d); st.lm = ''; go(''); },
  setpw: async d => { await api.setPhonePassword(d.password); toast('Пароль збережено. Тепер можна входити з будь-якого телефона.'); render(); },
  addemail: async d => {
    const r = await api.addEmail(d);
    toast(r.needConfirm ? `Ми надіслали лист на ${r.email}. Натисніть посилання в ньому, щоб підтвердити пошту.` : 'Пошту і пароль збережено.');
    render();
  },
  profile: async d => {
    d.city = canonCity(d.city); if (!d.city) throw new Error('Вкажіть ваше місто.');
    const cat = d.category || null;
    if (cat && !d.consent) throw new Error('Щоб отримувати безкоштовні набори, потрібна ваша згода.');
    await api.updateProfile({ ...(d.name ? { name: d.name } : {}), city: d.city, category: cat, consent_at: cat ? (st.user.consent_at || new Date().toISOString()) : null });
    toast('Збережено.'); go(st.user.role === 'shop' ? 'shop' : 'feed');
  },
  shop: async d => {
    d.city = canonCity(d.city); if (!d.city) throw new Error('Вкажіть місто закладу.');
    const before = await api.myShop(), s = await api.saveShop({ ...d, halal: !!d.halal });
    if (!before || before.lat !== s.lat || before.lng !== s.lng) return go('shop-place');
    toast('Дані закладу збережено.'); go('shop');
  },
  shopjoin: async d => {
    d.city = canonCity(d.city); if (!d.city) throw new Error('Вкажіть місто закладу.');
    for (const k of ['name', 'phone', 'address']) if (!String(d[k] || '').trim()) throw new Error('Заповніть назву, телефон і адресу.');
    if (!d.terms) throw new Error('Щоб зареєструвати заклад, погодьтеся з умовами для закладів.');
    if (!String(d.gmaps_url || '').trim() && GMAPS_RE.test(String(d.address || '').trim())) d.gmaps_url = d.address.trim();
    let u = st.user || await api.me();
    if (!u) {
      const shop = { name: d.name, type: d.type, city: d.city, address: d.address, phone: d.phone, gmaps_url: d.gmaps_url || '', halal: !!d.halal };
      u = await api.register({ name: (d.contact || '').trim() || d.name, login: String(d.login || '').trim() || d.phone, password: d.password, role: 'shop', phone: d.phone, shop });
      // З поштою: заклад збережеться сам, щойно людина підтвердить пошту й увійде.
      if (u?.needConfirm) { st.lm = 'sent'; st.sentTo = u.email; return render(); }
    }
    if (u.role !== 'shop') throw new Error('На цьому пристрої вже є інший акаунт Їжака. Зареєструйте заклад з телефона закладу.');
    await api.saveShop({ ...d, halal: !!d.halal });
    go('shop-place/1');
  },
  offer: async () => {
    saveNf(); const n = st.nf, old = Number(n.old_price); fixWhen(n);
    const base = new Date(); if (n.day === 'tomorrow') base.setDate(base.getDate() + 1);
    const at = hm => { const d = new Date(base); const [h, m] = String(hm).split(':'); d.setHours(+h, +m || 0, 0, 0); return d.toISOString(); };
    const price = n.mode === 'free' ? 0 : n.mode === 'own' ? Number(n.price) : Math.round(old * (1 - n.mode / 100));
    const sur = n.kind === 'surprise'; if (sur && !String(n.title || '').trim()) n.title = 'Сюрприз-бокс';
    if (!n.expires_on) throw new Error('Вкажіть найближчий термін придатності в наборі.');
    if (n.expires_on < minExpiry(n)) throw new Error(`Термін закороткий. ${expiryRule(n.category)}`);
    await api.createOffer({ title: n.title, description: n.description, category: n.category, photo: n.photo, old_price: old, price, free: n.mode === 'free',
      qty: Number(n.qty), weight_kg: Number(n.weight_kg), pickup_from: at(n.from), pickup_to: at(n.to), halal: n.halal, expires_on: n.expires_on, surprise: sur, photo: sur ? null : n.photo });
    st.nf = null; toast('Опубліковано. Покупці поруч уже бачать набір.'); go('shop');
  },
  code: async d => { st.found = await api.findByCode(d.code); if (!st.found) toast('Активної броні з таким кодом немає. Перевірте цифри.'); render(); },
  review: async (d, f) => { await api.review(f.dataset.id, st.stars[f.dataset.id] || 0, d.text); toast('Дякуємо за відгук!'); render(); },
  forgot: async d => { st.sentTo = await api.resetPassword(d.email); st.recoveryFail = false; st.lm = 'rsent'; render(); },
  resetpw: async d => { await api.changePassword(d.password); st.recovery = false; toast('Пароль змінено. Ви увійшли.'); go(''); },
  idea: async (d, f) => { await api.sendIdea({ kind: f.dataset.kind, text: d.text, contact: d.contact }); go('help-thanks'); },
  complain: async (d, f) => { await api.complain({ offer_id: f.dataset.offer, shop_id: f.dataset.shop, reason: d.reason, details: d.details }); go('complain-thanks'); },
  newpw: async d => { await api.changePassword(d.password); toast('Пароль змінено.'); render(); },
  ownerin: async d => {
    const s = await api.ownerSignIn(d); st.user = await api.me();
    if (!s.role) { await api.signOut(); st.user = null; throw new Error('Невірна пошта або пароль.'); }
    go(s.ok ? 'owner' : 'owner-lock');
  },
  ownercode: async d => { const s = await api.ownerCode(d.code); if (s.ok) go('owner'); },
  mfafinish: async d => { await api.mfaFinish(st.mfa.factorId, d.code); st.mfa = null; toast('Двофакторний захист увімкнено.'); render(); },
  pin: async d => {
    if (Date.now() < pinLock) throw new Error(`Забагато спроб. Зачекайте ${Math.ceil((pinLock - Date.now()) / 1000)} с.`);
    if (d.pin === CONFIG.OWNER_PIN_LOCAL) { st.ownerOk = true; pinTries = 0; return go('owner'); }
    if (++pinTries >= 3) { pinTries = 0; pinLock = Date.now() + 30000; throw new Error('Невірний PIN. Вхід заблоковано на 30 секунд.'); }
    throw new Error(`Невірний PIN. Залишилось спроб: ${3 - pinTries}.`);
  },
  goal: async d => {
    const s = await api.stats(), cur = (GOALS[d.goalType] || GOALS.kg)[1](s), on = !!d.commissionOn && cur >= Number(d.goalValue);
    await api.saveSettings({ goalType: d.goalType, goalValue: Math.max(1, Number(d.goalValue) || 1), rate: Math.min(30, Math.max(0, Number(d.rate) || 0)), commissionOn: on });
    toast('Збережено.'); render();
  },
};

document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]'); if (el && A[el.dataset.act]) { e.preventDefault(); run(A[el.dataset.act])(el); }
});
document.addEventListener('submit', e => {
  const f = e.target.closest('form[data-form]'); if (!f || !F[f.dataset.form]) return;
  e.preventDefault(); const btn = f.querySelector('button:not([type=button])'); if (btn) btn.disabled = true;
  run(F[f.dataset.form])(Object.fromEntries(new FormData(f)), f).finally(() => { if (btn?.isConnected) btn.disabled = false; });
});
document.addEventListener('input', e => { if (e.target.matches?.('[data-city]')) showCities(e.target); });
document.addEventListener('yz:rendered', () => document.querySelectorAll('[data-terms-end]').forEach(el => termsSeen.observe(el)));
document.addEventListener('focusin', e => { if (e.target.matches?.('[data-city]')) showCities(e.target); });
document.addEventListener('click', e => { if (!e.target.closest('.city-field')) document.querySelectorAll('.city-sug').forEach(b => { b.hidden = true; }); });
document.addEventListener('change', run(async e => {
  if (e.target.matches('input[data-terms-ok]')) {
    const box = (e.target.closest('form, .card') || document).querySelector('[data-terms-box]');
    if (box) { box.classList.toggle('done', e.target.checked); if (e.target.checked) box.open = false; }
    const need = (e.target.closest('form, .card') || document).querySelector('.terms-need'); if (need) need.hidden = e.target.checked;
  }
  if (e.target.dataset.pw) { const i = document.getElementById(e.target.dataset.pw); if (i) i.type = e.target.checked ? 'text' : 'password'; }
  else if ((e.target.id === 'o-photo' || e.target.id === 'o-photo-g') && e.target.files[0]) { saveNf(); st.nf.photo = await resizeImage(e.target.files[0]); render(); }
  else if (e.target.closest('form[data-form="offer"]') && ['o-old', 'o-price', 'o-cat'].includes(e.target.id)) { saveNf(); render(); }
}));
// Прихований вхід власника: 5 швидких натискань на логотип.
let taps = 0, tapT = 0;
document.addEventListener('click', e => {
  if (!e.target.closest('#logo')) return;
  const t = Date.now(); taps = t - tapT < 700 ? taps + 1 : 1; tapT = t;
  if (taps >= 5) { taps = 0; go(st.ownerOk ? 'owner' : 'owner-lock'); }
});
function applyFs() {
  if (localStorage.getItem('yizhak.big')) { localStorage.setItem('yizhak.fs', '1'); localStorage.removeItem('yizhak.big'); }
  const v = fsNow(), c = document.documentElement.classList;
  c.toggle('fs1', v === '1' || v === '2'); c.toggle('fs2', v === '2');
}
applyFs();
addEventListener('hashchange', render);
render();

if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
