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

const fila = p => `<li class="partido ${p.id === 'final' ? 'final' : ''}">
  <time>${p.hora}<small>${p.nombre || 'Grupo ' + p.g}</small></time>
  <span class="local">${p.e[0]}</span><div class="marcador">${texto(p)}</div><span>${p.e[1]}</span></li>`;

function pintarGrupos() {
  $('#lista-grupos').innerHTML = Object.entries(GRUPOS).map(([g, equipos]) =>
    `<article class="grupo"><h3>Grupo ${g}</h3><ul>${equipos.map(n =>
      `<li><i class="escudo">${n[0]}</i>${n}</li>`).join('')}</ul></article>`).join('');
}

function pintarTablas() {
  $('#tablas').innerHTML = Object.keys(GRUPOS).map(g => `<div class="tabla"><h3>Grupo ${g}</h3><table>
    <thead><tr><th>Pos</th><th>Equipo</th><th>PJ</th><th>G</th><th>E</th><th>P</th><th class="gf">GF</th><th class="gf">GC</th><th>DG</th><th>Pts</th></tr></thead>
    <tbody>${clasificacion(g).map((x, i) => `<tr class="${x.fijo && i < 2 ? 'pasa' : ''}">
    <td>${x.pj ? i + 1 : '-'}</td><td>${x.n}</td><td>${x.pj}</td><td>${x.v}</td><td>${x.e}</td><td>${x.d}</td>
    <td class="gf">${x.gf}</td><td class="gf">${x.gc}</td><td>${x.gf - x.gc}</td><td>${x.pts}</td></tr>`).join('')}</tbody></table></div>`).join('');
}

function pintarCalendario(filtro = 'todos') {
  $('#partidos').innerHTML = PARTIDOS.filter(p => filtro === 'todos' || p.g === filtro).map(fila).join('');
}

function pintarCuadro() {
  const llave = (p, clase = '') => `<article class="llave ${clase}"><h3>${p.nombre}, ${p.hora}</h3>${p.e.map((n, i) =>
    `<p>${n}<b>${res(p.id).marcador?.[i] ?? ''}</b></p>`).join('')}${res(p.id).penaltis ?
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

/* ===== INICIO E INTERACCIÓN ===== */
resolverEliminatorias();
pintarGrupos(); pintarCalendario(); pintarTablas(); pintarCuadro(); pintarResultados(); cuentaAtras();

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
