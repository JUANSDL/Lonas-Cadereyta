import { BUSINESS, PRODUCTS, WORKS, TENTS, COOLER, FREIGHT, money, wa } from './data.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const icon = (id, cls = '') => `<svg class="${cls}" aria-hidden="true"><use href="#i-${id}" /></svg>`;
// '@nombre' es una foto real (public/trabajos); sin '@' es una ilustración (public/img)
const isPhoto = (name) => name[0] === '@';
const img = (name, small) => (isPhoto(name) ? `./trabajos/${name.slice(1)}${small ? '-m' : ''}.webp` : `./img/${name}.webp`);
const fit = (name) => (isPhoto(name) ? 'photo' : 'shot');
const ext = 'target="_blank" rel="noopener"';

/* ---------- Enlaces de WhatsApp ---------- */
$$('[data-wa]').forEach((a) => Object.assign(a, { href: wa(a.dataset.wa), target: '_blank', rel: 'noopener' }));
$('#year').textContent = new Date().getFullYear();

/* ---------- Menú móvil ---------- */
const menu = $('#menu'), menuBtn = $('#menu-btn');
const toggleMenu = (open) => {
  menu.hidden = !open;
  menuBtn.setAttribute('aria-expanded', open);
  menuBtn.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
  $('use', menuBtn).setAttribute('href', open ? '#i-x' : '#i-menu');
};
menuBtn.addEventListener('click', () => toggleMenu(menu.hidden));
menu.addEventListener('click', (e) => e.target.closest('a') && toggleMenu(false));
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !menu.hidden) { toggleMenu(false); menuBtn.focus(); }
});

/* ---------- Catálogo ---------- */
$('#products').innerHTML = PRODUCTS.map((p, i) => {
  const wide = i === 0;
  return `
  <article class="flex flex-col overflow-hidden rounded-xl border-2 border-lona bg-white ${wide ? 'lg:col-span-2' : ''}">
    <div class="hem"></div>
    <div class="flex flex-1 flex-col ${wide ? 'lg:grid lg:grid-cols-[1.25fr_1fr]' : ''}">
      <button data-open="${p.id}" class="block overflow-hidden bg-nube ${isPhoto(p.images[0][0]) ? '' : 'p-3'} ${wide ? 'aspect-3/2 lg:aspect-auto lg:min-h-[30rem]' : 'aspect-3/2'}" aria-label="Ver detalles de ${p.name}">
        <img class="${fit(p.images[0][0])}" src="${img(p.images[0][0])}" alt="${p.images[0][1]}" width="1500" height="1000" loading="lazy" />
      </button>
      <div class="flex flex-1 flex-col p-6 sm:p-8 ${wide ? 'lg:justify-center lg:p-10' : ''}">
        <h3 ${wide ? 'class="lg:text-[3.25rem]"' : ''}>${p.name}</h3>
        <p class="mt-3 text-gris">${p.short}</p>
        <ul class="mt-5 space-y-2 font-semibold">
          ${p.points.map((t) => `<li class="flex items-start gap-2.5">${icon('check', 'mt-1 size-5 shrink-0 text-rojo')}${t}</li>`).join('')}
        </ul>
        <div class="flex flex-wrap gap-3 pt-7 ${wide ? '' : 'mt-auto'}">
          <a class="btn btn-rojo" ${ext} href="${wa(`${p.message}.`)}">${icon('wa')}Cotizar por WhatsApp</a>
          <button class="btn btn-linea" data-open="${p.id}">Ver detalles</button>
        </div>
      </div>
    </div>
  </article>`;
}).join('');

/* ---------- Detalle del producto ---------- */
const modal = $('#modal');
function openProduct(id) {
  const p = PRODUCTS.find((x) => x.id === id);
  modal.innerHTML = `
    <div class="hem sticky top-0 z-10"></div>
    <button data-close class="btn-carbon absolute right-3 top-11 z-20 grid size-12 place-items-center rounded-md" aria-label="Cerrar">${icon('x', 'size-6')}</button>
    <div class="grid lg:grid-cols-[1.25fr_1fr]">
      <div class="bg-nube p-4 sm:p-6">
        <div class="aspect-3/2"><img id="main-shot" class="shot rounded-md" src="${img(p.images[0][0])}" alt="${p.images[0][1]}" /></div>
        <div class="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-6" role="group" aria-label="Imágenes">
          ${p.images.map(([n, alt], i) => `<button data-shot="${i}" aria-pressed="${!i}" aria-label="${alt}" class="aspect-3/2 rounded-md border-2 border-humo overflow-hidden bg-white hover:border-carbon aria-pressed:border-lona aria-pressed:ring-2 aria-pressed:ring-lona"><img class="${fit(n)}" src="${img(n, true)}" alt="" /></button>`).join('')}
        </div>
      </div>
      <div class="p-6 sm:p-8">
        <h3 id="modal-title" class="pr-14">${p.name}</h3>
        <p class="mt-3 text-gris">${p.long}</p>
        <dl class="mt-5 divide-y divide-humo border-y border-humo">
          ${p.specs.map(([k, v]) => `<div class="grid grid-cols-[6.5rem_1fr] gap-3 py-2.5"><dt class="font-bold">${k}</dt><dd>${v}</dd></div>`).join('')}
        </dl>
        <form class="mt-6">
          <p class="font-bold">Medidas aproximadas en metros (opcional)</p>
          <div class="mt-2 grid grid-cols-2 gap-3">
            ${p.dims.map((d) => `<label><span class="block text-gris">${d}</span><input name="${d}" type="number" inputmode="decimal" min="0" step="0.1" class="min-h-12 w-full rounded-md border-2 border-[#8a94a0] px-3 font-semibold" /></label>`).join('')}
          </div>
          <div class="mt-5 flex flex-wrap gap-3">
            <a id="modal-send" class="btn btn-rojo flex-1" ${ext}>${icon('wa')}Cotizar por WhatsApp</a>
            ${p.in3d ? '<a class="btn btn-linea" href="#visor" data-close>Ver en 3D</a>' : ''}
          </div>
        </form>
      </div>
    </div>`;
  const form = $('form', modal), send = $('#modal-send');
  const update = () => {
    const filled = p.dims.map((d) => [d, form.elements[d].value]).filter(([, v]) => Number(v) > 0);
    send.href = wa(p.message + (filled.length ? `. Medidas aproximadas: ${filled.map(([d, v]) => `${d.toLowerCase()} ${v} m`).join(', ')}.` : '.'));
  };
  form.addEventListener('input', update);
  form.addEventListener('submit', (e) => { e.preventDefault(); send.click(); });
  update();
  $$('[data-shot]', modal).forEach((b) => b.addEventListener('click', () => {
    const [n, alt] = p.images[b.dataset.shot];
    Object.assign($('#main-shot'), { src: img(n), alt });
    $$('[data-shot]', modal).forEach((o) => o.setAttribute('aria-pressed', o === b));
  }));
  modal.showModal();
  modal.scrollTop = 0;
}
$('#products').addEventListener('click', (e) => {
  const b = e.target.closest('[data-open]');
  if (b) openProduct(b.dataset.open);
});
modal.addEventListener('click', (e) => (e.target === modal || e.target.closest('[data-close]')) && modal.close());

/* ---------- Trabajos realizados ---------- */
$('#works').innerHTML = WORKS.map(([n, label, size], i) => `
  <li class="${size.includes('wide') ? 'col-span-2' : ''} ${size.includes('tall') ? 'row-span-2' : ''}">
    <button data-work="${i}" class="work" aria-label="Ampliar foto: ${label}">
      <img class="photo" src="./trabajos/${n}${size.includes('wide') ? '' : '-m'}.webp" alt="" loading="lazy" />
      <span>${label}</span>
    </button>
  </li>`).join('');
const lightbox = $('#lightbox');
let current = 0;
const showWork = (i) => {
  current = (i + WORKS.length) % WORKS.length;
  const [n, label] = WORKS[current];
  Object.assign($('img', lightbox), { src: `./trabajos/${n}.webp`, alt: label });
  $('p', lightbox).textContent = label;
};
$('#works').addEventListener('click', (e) => {
  const b = e.target.closest('[data-work]');
  if (b) { showWork(Number(b.dataset.work)); lightbox.showModal(); }
});
lightbox.addEventListener('click', (e) => {
  const step = e.target.closest('[data-step-by]');
  if (step) showWork(current + Number(step.dataset.stepBy));
  else if (!e.target.closest('img, p')) lightbox.close();
});
lightbox.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowRight') showWork(current + 1);
  if (e.key === 'ArrowLeft') showWork(current - 1);
});

/* ---------- Rentas ---------- */
const tentMsg = (t) => `Hola, me interesa rentar un toldo de ${t.w}x${t.l} m en ${money(t.price)} MXN más flete. ¿Tienen disponibilidad y cuánto sería el flete a mi ubicación?`;
$('#tents').innerHTML = TENTS.map((t) => `
  <article class="flex flex-col overflow-hidden rounded-xl bg-white text-carbon">
    <img class="aspect-[1000/760] w-full bg-[#c3cdd6] object-contain" src="${img(`toldo-${t.id}`)}" width="1000" height="760" loading="lazy" alt="Toldo blanco de ${t.w} por ${t.l} metros con techo en punta, mesas y sillas" />
    <div class="flex flex-1 flex-col border-t-[6px] border-lona p-5">
      <h3>Toldo ${t.w} x ${t.l} m</h3>
      <p class="text-gris">Cubre ${t.w * t.l} m²</p>
      <p class="mt-2 font-display text-6xl font-extrabold leading-none text-rojo">${money(t.price)}<span class="ml-1.5 font-sans text-base font-bold text-carbon">MXN</span></p>
      <p class="mb-5 mt-1.5 font-semibold">${FREIGHT}</p>
      <a class="btn btn-rojo mt-auto" ${ext} href="${wa(tentMsg(t))}" aria-label="Rentar toldo de ${t.w} por ${t.l} metros por WhatsApp">${icon('wa')}Rentar ahora</a>
    </div>
  </article>`).join('');

$('#panel-clima').innerHTML = `
  <article class="grid overflow-hidden rounded-xl bg-white text-carbon md:grid-cols-2">
    <div class="grid h-80 grid-cols-2 bg-black md:h-[30rem]">
      <img class="h-full w-full object-contain p-3 sm:p-5" src="./trabajos/enfriador-frikko.webp" loading="lazy" alt="Enfriador Frikko gris con ruedas, visto de frente" />
      <img class="photo" src="./trabajos/enfriador-terraza.webp" loading="lazy" alt="Enfriador Frikko instalado en una terraza techada" />
    </div>
    <div class="flex flex-col justify-center border-lona p-6 max-md:border-t-[6px] sm:p-10 md:border-l-[6px]">
      <h3 class="lg:text-5xl">Aires acondicionados y enfriadores Frikko</h3>
      <p class="mt-3 max-w-[46ch] text-gris">Para refrescar eventos y espacios al aire libre. Se puede rentar solo o junto con tu toldo.</p>
      <p class="mt-5 font-display text-7xl font-extrabold leading-none text-rojo">${money(COOLER.price)}<span class="ml-1.5 font-sans text-base font-bold text-carbon">MXN</span></p>
      <p class="mb-6 mt-1.5 font-semibold">${FREIGHT}</p>
      <a class="btn btn-rojo self-start" ${ext} href="${wa(`Hola, me interesa rentar un enfriador para exteriores marca Frikko en ${money(COOLER.price)} MXN más flete. ¿Tienen disponibilidad y cuánto sería el flete a mi ubicación?`)}">${icon('wa')}Rentar ahora</a>
    </div>
  </article>`;

const tabs = $$('[role=tab]');
const selectTab = (tab, focus) => {
  tabs.forEach((t) => {
    const on = t === tab;
    t.setAttribute('aria-selected', on);
    t.tabIndex = on ? 0 : -1;
    $(`#${t.getAttribute('aria-controls')}`).hidden = !on;
  });
  if (focus) tab.focus();
};
tabs.forEach((t, i) => {
  t.addEventListener('click', () => selectTab(t));
  t.addEventListener('keydown', (e) => ['ArrowLeft', 'ArrowRight'].includes(e.key) && selectTab(tabs[(i + 1) % 2], true));
});

/* ---------- Armador de renta ---------- */
const builder = $('#builder');
$('#builder-tents').innerHTML = [...TENTS.map((t) => [t.id, `${t.w} x ${t.l} m`]), ['', 'Sin toldo']].map(([v, label], i) => `
  <label class="seg flex cursor-pointer items-center border-2 border-white/35 has-checked:border-lona-claro has-checked:bg-lona-claro has-checked:text-carbon has-focus-visible:outline-3 has-focus-visible:outline-offset-3 has-focus-visible:outline-lona-claro">
    <input class="sr-only" type="radio" name="tent" value="${v}" ${i === 1 ? 'checked' : ''} />${label}
  </label>`).join('');
{
  const d = new Date();
  builder.elements.date.min = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function updateBuilder() {
  const t = TENTS.find((x) => x.id === builder.elements.tent.value);
  const cooler = builder.elements.cooler.checked, date = builder.elements.date.value, place = builder.elements.place.value.trim();
  const items = [t && `un toldo de ${t.w}x${t.l} m (${money(t.price)})`, cooler && `un enfriador Frikko (${money(COOLER.price)})`].filter(Boolean);
  const total = (t?.price ?? 0) + (cooler ? COOLER.price : 0);
  $('#builder-total').textContent = money(total);
  const when = date ? ` para el ${new Date(`${date}T12:00`).toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' })}` : '';
  const send = $('#builder-send');
  if (items.length) {
    send.href = wa(`Hola, me interesa rentar ${items.join(' y ')}${when}${place ? `, en ${place}` : ''}. Total: ${money(total)} MXN más flete. ¿Tienen disponibilidad y cuánto sería el flete${place ? '' : ' a mi ubicación'}?`);
    send.removeAttribute('aria-disabled');
    send.classList.remove('pointer-events-none', 'opacity-45');
  } else {
    send.removeAttribute('href');
    send.setAttribute('aria-disabled', 'true');
    send.classList.add('pointer-events-none', 'opacity-45');
  }
}
builder.addEventListener('input', updateBuilder);
builder.addEventListener('submit', (e) => e.preventDefault());
updateBuilder();

/* ---------- Abierto / cerrado en hora de Monterrey ---------- */
{
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: BUSINESS.timeZone, weekday: 'short', hour: 'numeric', hourCycle: 'h23' }).formatToParts(new Date()).map((p) => [p.type, p.value]));
  const day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(parts.weekday), hour = Number(parts.hour);
  const open = !BUSINESS.closedDays.includes(day) && hour >= BUSINESS.open && hour < BUSINESS.close;
  const el = $('#open-now');
  el.textContent = open ? 'Abierto en este momento' : 'Cerrado en este momento';
  el.classList.add(open ? 'text-[#1c7a3f]' : 'text-rojo');
}

/* ---------- Visor 3D: se descarga solo al acercarse ---------- */
const box = $('#viewer');
new IntersectionObserver((entries, io) => {
  if (!entries.some((e) => e.isIntersecting)) return;
  io.disconnect();
  import('./viewer.js').then((m) => m.start()).catch((err) => {
    console.error(err);
    $('#viewer-status').textContent = 'Tu navegador no pudo abrir el modelo 3D. Esta es una imagen del producto.';
  });
}, { rootMargin: '700px' }).observe(box);
