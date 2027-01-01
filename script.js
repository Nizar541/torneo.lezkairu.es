'use strict';

/* ===== CONFIGURACIÓN: lo único que tienes que editar ===== */
const CONFIG = {
  // Fecha y hora de inicio. Vacío = por confirmar.
  // Formato: 'AAAA-MM-DDT16:00:00+02:00' (verano) o '+01:00' (invierno)
  fecha: '2027-01-03T16:00:00+01:00',
  // Solo si dos equipos empatan en todo: escribe el orden decidido por la organización
  desempate: { A: [], B: [] }
};

/* Cambia null por el resultado: marcador: [2, 1]
   En semifinales y final también puedes poner los equipos: equipos: ['Zizur', 'Amaya']
   Si hay empate en eliminatorias: penaltis: [4, 3] */
const RESULTADOS = {
  p1: { marcador: null }, // Lezkairu - Bidezarra A
  p2: { marcador: null }, // Zizur - Bidezarra B
  p3: { marcador: null }, // Bidezarra A - Burladés
  p4: { marcador: null }, // Bidezarra B - Amaya
  p5: { marcador: null }, // Lezkairu - Burladés
  p6: { marcador: null }, // Zizur - Amaya
  sf1: { equipos: null, marcador: null, penaltis: null },
  sf2: { equipos: null, marcador: null, penaltis: null },
  final: { equipos: null, marcador: null, penaltis: null }
};

/* ===== DATOS DEL TORNEO ===== */
const GRUPOS = {
  A: ['Lezkairu', 'Bidezarra A', 'Burladés'],
  B: ['Zizur', 'Bidezarra B', 'Amaya']
};
const PARTIDOS = [
  { id: 'p1', hora: '16:00', g: 'A', e: ['Lezkairu', 'Bidezarra A'] },
  { id: 'p2', hora: '16:30', g: 'B', e: ['Zizur', 'Bidezarra B'] },
  { id: 'p3', hora: '17:00', g: 'A', e: ['Bidezarra A', 'Burladés'] },
  { id: 'p4', hora: '17:30', g: 'B', e: ['Bidezarra B', 'Amaya'] },
  { id: 'p5', hora: '18:00', g: 'A', e: ['Lezkairu', 'Burladés'] },
  { id: 'p6', hora: '18:30', g: 'B', e: ['Zizur', 'Amaya'] },
  { id: 'sf1', hora: '19:00', g: 'KO', nombre: 'Semifinal 1' },
  { id: 'sf2', hora: '19:30', g: 'KO', nombre: 'Semifinal 2' },
  { id: 'final', hora: '20:15', g: 'KO', nombre: 'Final' }
];

const $ = s => document.querySelector(s);
const res = id => RESULTADOS[id] || {};

// Equipo favorito (se recuerda en cada móvil)
let miEquipo = '';
try { miEquipo = localStorage.getItem('miEquipo') || ''; } catch (e) {}

function clasificacion(g) {
  const t = GRUPOS[g].map(n => ({ n, pj: 0, v: 0, e: 0, d: 0, gf: 0, gc: 0, pts: 0 }));
  PARTIDOS.filter(p => p.g === g && res(p.id).marcador).forEach(p => {
    const m = res(p.id).marcador;
    p.e.forEach((nombre, i) => {
      const x = t.find(q => q.n === nombre), a = m[i], b = m[1 - i];
      x.pj++; x.gf += a; x.gc += b;
      if (a > b) { x.v++; x.pts += 3; } else if (a === b) { x.e++; x.pts++; } else x.d++;
    });
  });
  const orden = CONFIG.desempate[g];
  const cmp = (a, b) => b.pts - a.pts || (b.gf - b.gc) - (a.gf - a.gc) || b.gf - a.gf ||
    (orden.length ? orden.indexOf(a.n) - orden.indexOf(b.n) : 0);
  t.sort(cmp);
  const completo = t.every(x => x.pj === 2);
  // Un puesto queda decidido solo si el grupo ha terminado y no hay empate total
  t.forEach((x, i) => x.fijo = completo && t.every((y, j) => i === j || cmp(x, y) !== 0));
  return t;
}

function ganador(p) {
  const r = res(p.id);
  if (!r.marcador || p.provisional) return null;
  const [a, b] = r.marcador[0] !== r.marcador[1] ? r.marcador : (r.penaltis || [0, 0]);
  return a === b ? null : p.e[a > b ? 0 : 1];
}

// Los equipos escritos a mano tienen prioridad sobre los calculados
function aMano(p) {
  const equipos = res(p.id).equipos;
  if (equipos) { p.e = equipos; p.provisional = false; }
}

function resolverEliminatorias() {
  const A = clasificacion('A'), B = clasificacion('B');
  const puesto = (t, i, g) => t[i].fijo ? t[i].n : `${i + 1}.º Grupo ${g}`;
  const [sf1, sf2, final] = PARTIDOS.slice(6);
  sf1.e = [puesto(A, 0, 'A'), puesto(B, 1, 'B')];
  sf2.e = [puesto(B, 0, 'B'), puesto(A, 1, 'A')];
  sf1.provisional = !(A[0].fijo && B[1].fijo);
  sf2.provisional = !(B[0].fijo && A[1].fijo);
  [sf1, sf2].forEach(aMano);
  const g1 = ganador(sf1), g2 = ganador(sf2);
  final.e = [g1 || 'Ganador SF1', g2 || 'Ganador SF2'];
  final.provisional = !(g1 && g2);
  aMano(final);
}

function texto(p) {
  const r = res(p.id);
  if (!r.marcador) return 'vs';
  return r.marcador.join(' - ') + (r.penaltis ? `<small>Pen. ${r.penaltis.join(' - ')}</small>` : '');
}

// Devuelve el escudo de un equipo (nada si todavía no se sabe quién es)
function escudo(nombre) {
  const claves = { 'Lezkairu': 'lez', 'Bidezarra A': 'bid', 'Bidezarra B': 'bid', 'Burladés': 'bur', 'Zizur': 'ziz', 'Amaya': 'ama' };
  return claves[nombre] ? `<img class="logo" src="${logos()[claves[nombre]]}" alt="">` : '';
}

const fila = p => `<li class="partido ${p.id === 'final' ? 'final' : ''} ${p.e.includes(miEquipo) ? 'mio' : ''}">
  <time>${p.hora}<small>${p.nombre || 'Grupo ' + p.g}</small></time>
  <span class="local">${p.e[0]} ${escudo(p.e[0])}</span><div class="marcador">${texto(p)}</div><span>${escudo(p.e[1])} ${p.e[1]}</span></li>`;

function pintarGrupos() {
  $('#lista-grupos').innerHTML = Object.entries(GRUPOS).map(([g, equipos]) =>
    `<article class="grupo"><h3>Grupo ${g}</h3><ul>${equipos.map(n =>
      `<li>${escudo(n)}${n}${n === 'Lezkairu' ? ' <em style="color:var(--amarillo);font-size:1.1rem">(Anfitrión)</em>' : ''}</li>`).join('')}</ul></article>`).join('');
}

function pintarTablas() {
  $('#tablas').innerHTML = Object.keys(GRUPOS).map(g => `<div class="tabla"><h3>Grupo ${g}</h3><table>
    <thead><tr><th>Pos</th><th>Equipo</th><th>PJ</th><th>G</th><th>E</th><th>P</th><th class="gf">GF</th><th class="gf">GC</th><th>DG</th><th>Pts</th></tr></thead>
    <tbody>${clasificacion(g).map((x, i) => `<tr class="${x.fijo && i < 2 ? 'pasa' : ''} ${x.n === miEquipo ? 'mio' : ''}">
    <td>${x.pj ? i + 1 : '-'}</td><td>${escudo(x.n)} ${x.n}</td><td>${x.pj}</td><td>${x.v}</td><td>${x.e}</td><td>${x.d}</td>
    <td class="gf">${x.gf}</td><td class="gf">${x.gc}</td><td>${x.gf - x.gc}</td><td>${x.pts}</td></tr>`).join('')}</tbody></table></div>`).join('');
}

function pintarCalendario(filtro = 'todos') {
  $('#partidos').innerHTML = PARTIDOS.filter(p => filtro === 'todos' || p.g === filtro).map(fila).join('');
}

function pintarCuadro() {
  const llave = (p, clase = '') => `<article class="llave ${clase}"><h3>${p.nombre}, ${p.hora}</h3>${p.e.map((n, i) =>
    `<p><span>${escudo(n)} ${n}</span><b>${res(p.id).marcador?.[i] ?? ''}</b></p>`).join('')}${res(p.id).penaltis ?
    `<small>Penaltis: ${res(p.id).penaltis.join(' - ')}</small>` : ''}</article>`;
  const [sf1, sf2, final] = PARTIDOS.slice(6);
  const campeon = ganador(final);
  $('#cuadro').innerHTML = `<div class="semis">${llave(sf1)}${llave(sf2)}</div><div class="union"></div>
    <div>${llave(final, 'gran')}${campeon ? `<p class="campeon">Campeón: ${campeon}</p>` : ''}</div>`;
}

function pintarResultados(equipo = '') {
  const lista = PARTIDOS.filter(p => res(p.id).marcador && (!equipo || p.e.includes(equipo)));
  $('#lista-resultados').innerHTML = lista.map(fila).join('') ||
    `<li class="nota">Todavía no hay resultados publicados${equipo ? ' de ' + equipo : ''}. Aparecerán aquí cuando la organización los añada.</li>`;
}

function cuentaAtras() {
  const inicio = Date.parse(CONFIG.fecha), aviso = $('#cuenta-texto');
  if (Number.isNaN(inicio)) { aviso.textContent = 'Fecha por confirmar. Primer partido a las 16:00.'; return; }
  const tic = () => {
    let s = Math.max(0, Math.floor((inicio - Date.now()) / 1000));
    aviso.textContent = s ? 'Faltan para el primer partido' : 'El torneo ya ha comenzado';
    [['d', 86400], ['h', 3600], ['m', 60], ['s', 1]].forEach(([id, n]) => {
      $('#' + id).textContent = String(Math.floor(s / n)).padStart(2, '0');
      s %= n;
    });
  };
  tic(); setInterval(tic, 1000);
}

/* ===== ESTILO DE LOS ESCUDOS ===== */
document.head.insertAdjacentHTML('beforeend', `<style>
  .logo{width:34px;height:34px;object-fit:contain;background:#fff;border-radius:8px;padding:2px;vertical-align:middle}
  .grupo .logo{width:52px;height:52px}
  td .logo{width:24px;height:24px;border-radius:5px;margin-right:4px}
  .partido.mio{outline:3px solid var(--amarillo);outline-offset:-3px}
  tr.mio{background:#ffd51f2b}
  .campeon-portada{margin-bottom:24px;font:800 italic 2.2rem var(--titulo);color:var(--amarillo)}
  .campeon-portada .logo{display:block;width:130px;height:130px;margin:0 auto 10px;border-radius:24px;box-shadow:0 0 60px var(--amarillo)}
  .confeti{position:absolute;top:-20px;width:9px;height:16px;z-index:2;pointer-events:none;animation:caer linear infinite}
  @keyframes caer{to{transform:translateY(110vh) rotate(720deg)}}
  @media(prefers-reduced-motion:reduce){.confeti{display:none}}
  @media(max-width:560px){.partido .logo{display:block;width:40px;height:40px;margin:0 0 4px}.partido .local .logo{margin-left:auto}.partido .local{display:flex;flex-direction:column-reverse}}
</style>`);

/* ===== CELEBRACIÓN DEL CAMPEÓN ===== */
function celebrar() {
  const campeon = ganador(PARTIDOS[8]);
  if (!campeon) return;
  const portada = $('#inicio');
  portada.insertAdjacentHTML('afterbegin', `<div class="campeon-portada">${escudo(campeon)}¡${campeon}, campeón!</div>`);
  const colores = ['#ffd51f', '#1f6bff', '#fff'];
  for (let i = 0; i < 60; i++) {
    portada.insertAdjacentHTML('beforeend', `<i class="confeti" aria-hidden="true" style="left:${Math.random() * 100}%;background:${colores[i % 3]};animation-duration:${3 + Math.random() * 4}s;animation-delay:-${Math.random() * 7}s"></i>`);
  }
}

/* ===== MI EQUIPO ===== */
function selectorMiEquipo() {
  $('#partidos').insertAdjacentHTML('beforebegin', '<label for="mio">⭐ Mi equipo</label><select id="mio"><option value="">Ninguno</option></select>');
  const lista = $('#mio');
  Object.values(GRUPOS).flat().forEach(n => lista.add(new Option(n, n)));
  lista.value = miEquipo;
  lista.addEventListener('change', () => {
    miEquipo = lista.value;
    try { localStorage.setItem('miEquipo', miEquipo); } catch (e) {}
    pintarCalendario($('[data-f][aria-pressed="true"]').dataset.f);
    pintarTablas();
    pintarResultados($('#equipo').value);
  });
}

/* ===== INICIO E INTERACCIÓN ===== */
resolverEliminatorias();
pintarGrupos(); pintarCalendario(); pintarTablas(); pintarCuadro(); pintarResultados(); cuentaAtras();
selectorMiEquipo();
celebrar();

Object.values(GRUPOS).flat().forEach(n => $('#equipo').add(new Option(n, n)));
$('#equipo').addEventListener('change', e => pintarResultados(e.target.value));

document.querySelectorAll('[data-f]').forEach(b => b.addEventListener('click', () => {
  document.querySelectorAll('[data-f]').forEach(x => x.setAttribute('aria-pressed', x === b));
  pintarCalendario(b.dataset.f);
}));

const menu = $('#menu'), nav = $('#nav');
const abrir = v => { nav.classList.toggle('abierto', v); menu.setAttribute('aria-expanded', v); };
menu.addEventListener('click', () => abrir(!nav.classList.contains('abierto')));
nav.addEventListener('click', () => abrir(false));

const observador = new IntersectionObserver(entradas => entradas.forEach(en => {
  if (!en.isIntersecting) return;
  nav.querySelectorAll('a').forEach(a => a.classList.toggle('activo', a.hash === '#' + en.target.id));
}), { rootMargin: '-40% 0px -55% 0px' });
document.querySelectorAll('section').forEach(s => observador.observe(s));

/* ===== IMÁGENES DE LOS ESCUDOS (no hace falta tocar nada de aquí abajo) ===== */
function logos() {
  return {
    "bid": "data:image/jpeg;base64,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",
    "ziz": "data:image/jpeg;base64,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",
    "ama": "data:image/jpeg;base64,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",
    "bur": "data:image/jpeg;base64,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",
    "lez": "data:image/jpeg;base64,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"
};
}
