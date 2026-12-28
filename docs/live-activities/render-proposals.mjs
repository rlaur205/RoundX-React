import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const catalog = new URL('../../modules/roundx-live-activities/widget/Assets.xcassets/', import.meta.url);
const demo = JSON.parse(readFileSync(new URL('Demo.dataset/demo.json', catalog), 'utf8'));
const css = readFileSync(new URL('proposals.css', import.meta.url), 'utf8');
const chromium = process.env.ROUNDX_CHROMIUM ?? 'chromium';
const output = fileURLToPath(new URL('propuestas/', import.meta.url));
const destination = mkdtempSync(join(tmpdir(), 'roundx-live-'));
const metrics = [
  ['significant', 'Significativos'],
  ['total', 'Golpes totales'],
  ['takedowns', 'Derribos'],
  ['knockdowns', 'Knockdowns'],
];
const methodLabels = new Map([
  ['SD', 'SD'], ['S-DEC', 'SD'], ['SPLIT DECISION', 'SD'], ['DECISION SPLIT', 'SD'], ['DECISIÓN DIVIDIDA', 'SD'],
  ['UD', 'UD'], ['U-DEC', 'UD'], ['UNANIMOUS DECISION', 'UD'], ['DECISION UNANIMOUS', 'UD'], ['DECISIÓN UNÁNIME', 'UD'],
  ['MD', 'MD'], ['M-DEC', 'MD'], ['MAJORITY DECISION', 'MD'], ['DECISION MAJORITY', 'MD'], ['DECISIÓN MAYORITARIA', 'MD'],
  ['SUB', 'SUB'], ['SUBMISSION', 'SUB'], ['SUMISIÓN', 'SUB'],
  ['KO', 'KO'], ['KNOCKOUT', 'KO'], ['NOCAUT', 'KO'],
  ['TKO', 'TKO'], ['TECHNICAL KNOCKOUT', 'TKO'], ['NOCAUT TÉCNICO', 'TKO'],
]);
const images = Object.fromEntries(['moreno', 'johnson', 'topuria', 'makhachev'].map((id) => {
  const name = id[0].toUpperCase() + id.slice(1);
  const data = readFileSync(new URL(`${name}.imageset/portrait@3x.png`, catalog));
  return [id, `data:image/png;base64,${data.toString('base64')}`];
}));
const safe = (value) => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');

function clock(state) {
  if (state.stale || (!state.clock && ['live', 'intermission'].includes(state.phase))) return '—:—';
  if (state.phase === 'finished') return 'FINAL';
  if (!state.clock) return 'VS';
  const seconds = state.clock.remainingSeconds;
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

function marks(fight, state, small = false) {
  const total = fight.totalRounds ?? state.round ?? 0;
  const label = state.round ? `Asalto ${state.round} de ${total}` : `${total} asaltos previstos`;
  return `<div class="round-marks ${small ? 'small' : ''}" role="img" aria-label="${label}">${Array.from({ length: total }, (_, index) => {
    const round = index + 1;
    const current = round === state.round && state.phase !== 'finished';
    const tone = current ? (state.stale ? 'current stale' : 'current') : round <= state.round ? 'done' : '';
    return `<i class="${tone}"></i>`;
  }).join('')}</div>`;
}

function clockFace(fight, state) {
  const result = state.result;
  const winner = [fight.left, fight.right].find(({ name }) => name === result?.name);
  const detail = result ? [winner?.shortName ?? result.name, result.method,
    result.round && `Asalto ${result.round}`].filter(Boolean).join(' · ') : '';
  return `<div class="clock-face"><div class="clock ${state.phase === 'finished' ? 'final' : ''}">${clock(state)}</div>
    ${detail ? `<div class="result">${safe(detail)}</div>` : ''}</div>`;
}

function identity(fighter) {
  return `<div class="identity"><div class="name">${safe(fighter.name)}</div>
    <div class="record">${safe(fighter.record)}</div></div>`;
}

function corner(fighter) {
  return `<div class="fighter"><div class="photo"><img alt="" src="${images[fighter.portrait]}"></div>${identity(fighter)}</div>`;
}

function stats(state) {
  return `<div class="stats">${metrics.map(([key, label]) => {
    const left = state.left?.[key];
    const right = state.right?.[key];
    const max = Math.max(1, left ?? 0, right ?? 0);
    return `<div class="metric">
      <div class="metric-values"><b class="red ${left == null ? 'unknown' : ''}">${left ?? '—'}</b>
      <span>${label}</span><b class="blue ${right == null ? 'unknown' : ''}">${right ?? '—'}</b></div>
      <div class="stat-bars"><div><i style="width:${Math.max(left ?? 0, 0) * 100 / max}%"></i></div>
      <div><i style="width:${Math.max(right ?? 0, 0) * 100 / max}%"></i></div></div>
    </div>`;
  }).join('')}</div>`;
}

function stage(fight, state) {
  const mode = fight === demo.compact ? 'compact-portraits' : '';
  return `<div class="stage ${mode}">${corner(fight.left)}
    <div class="clock-stack">${clockFace(fight, state)}${marks(fight, state)}${stats(state)}</div>
    ${corner(fight.right)}</div>`;
}

function schedule(state) {
  const { lastBout, nextBout } = state;
  if (!lastBout && !nextBout) return '';
  function bout(label, { leftName, rightName, winner, method, round }, next = false) {
    const methodText = method?.trim();
    const detail = [methodLabels.get(methodText?.toUpperCase()) ?? methodText, round && `R${round}`]
      .filter(Boolean).join(' · ');
    const name = (value, side) => {
      const tone = winner ? (winner === side ? 'winner-name' : 'loser-name') : '';
      return `<span class="bout-name ${tone}">${safe(value)}</span>`;
    };
    return `<div class="bout ${next ? 'next' : ''}"><div class="bout-head">
      <span class="bout-label">${label}</span>${detail ? `<span class="bout-detail">· ${safe(detail)}</span>` : ''}</div>
      <div class="matchup">${name(leftName, 'left')}<span class="bout-separator">vs</span>${name(rightName, 'right')}</div></div>`;
  }
  return `<div class="schedule">
    ${lastBout ? bout('Último combate', lastBout) : ''}
    ${lastBout && nextBout ? '<i class="vertical-rule"></i>' : ''}
    ${nextBout ? bout('Próximo combate', nextBout, true) : ''}</div>`;
}

function header(fight, state) {
  const label = state.stale ? 'Sin actualizar' : { upcoming: 'Próximo', live: 'Live', intermission: 'Descanso', finished: 'Final' }[state.phase];
  return `<div class="fight-head">
    <div class="event">${safe(fight.event)}${fight.isDemo ? '<span> · &nbsp;Demo</span>' : ''}</div>
    <div class="status ${!state.stale && state.phase === 'live' ? 'live' : ''}"><i></i>${label}</div></div>`;
}

function lock(fight, state) {
  return `<div class="lock">${header(fight, state)}${stage(fight, state)}${schedule(state)}</div>`;
}

function island(fight, state, cardWidth, compactWidth) {
  return `<section><h2>Dynamic Island<span>Expandida · ${cardWidth} × 158 pt</span></h2>
    <div class="island expanded">${header(fight, state)}<i class="camera"></i>${stage(fight, state)}</div></section>
    <div class="small-islands">
      <section><h2>Compacta</h2><p class="island-dimensions">${compactWidth} × 36,67 pt por lado</p>
      <div class="island compact">
        <div class="island-side">${marks(fight, state)}</div><i class="camera"></i>
        <div class="island-side"><div class="clock">${clock(state)}</div></div></div></section>
      <section><h2>Mínima</h2><p class="island-dimensions">40 × 36,67 pt</p>
      <div class="island minimal">
        <div class="clock">${clock(state)}</div>${marks(fight, state, true)}</div></section>
    </div>`;
}

function html(theme, width, edgeCases = false) {
  const state = demo.snapshot;
  const color = theme === 'light' ? 'claro' : 'oscuro';
  const fight = demo.full;
  const cardWidth = width - 22;
  const phoneHeight = width === 393 ? 852 : 932;
  const compactWidth = width === 393 ? '52,33' : '62,33';
  const examples = edgeCases ? [
    { ...state, nextBout: undefined, lastBout: { ...state.lastBout, winner: 'right', method: 'S-DEC', round: 3 } },
    { ...state, lastBout: { ...state.lastBout, method: 'U-DEC', round: 5 } },
    { ...state, lastBout: { ...state.lastBout, method: 'M-DEC', round: 3 } },
    { ...state, lastBout: undefined },
    { ...state, nextBout: undefined, lastBout: undefined },
    { ...state, stale: true },
    { ...state, phase: 'intermission', clock: { remainingSeconds: 48 } },
    { ...state, phase: 'finished', round: 3, clock: undefined,
      result: { name: fight.left.name, method: 'TKO', round: 3 } },
    { ...state, phase: 'upcoming', round: undefined, clock: undefined, left: undefined, right: undefined },
  ].map((item) => lock(fight, item)).join('') : '';
  return `<!doctype html><html lang="es" class="${theme}"><head><meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1"><title>Duelo · RoundX</title>
    <style>${css}</style></head><body><main>
      <header><p>RoundX <span>/</span> Live Activities</p><h1>Duelo</h1>
      <div>Simulación · Modo ${color} · iPhone ${width} × ${phoneHeight} pt</div></header>
      <section><h2>Bloqueo · Retratos grandes<span>${cardWidth} × 160 pt</span></h2>${lock(fight, state)}</section>
      <section><h2>Bloqueo · Retratos compactos<span>${cardWidth} × 160 pt</span></h2>${lock(demo.compact, state)}</section>
      ${island(fight, state, cardWidth, compactWidth)}${examples}
    </main><script>
      const failures = [];
      const targets = [...document.querySelectorAll('.lock, .stage, .expanded, .minimal, .island-side, .bout-head, .matchup, .name, .metric-values span, .clock')];
      for (const el of targets) {
        if (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1) failures.push((el.className || el.textContent) + ' ' + el.clientWidth + '×' + el.clientHeight + '/' + el.scrollWidth + '×' + el.scrollHeight);
      }
      function checkSize(element, width, height) {
        const size = element.getBoundingClientRect();
        if (Math.abs(size.width - width) > 0.05 || Math.abs(size.height - height) > 0.05) failures.push(element.className + ': dimensions');
      }
      for (const el of document.querySelectorAll('.lock')) {
        checkSize(el, ${cardWidth}, el.querySelector('.schedule') ? 160 : 129);
      }
      checkSize(document.querySelector('.expanded'), ${cardWidth}, 158);
      for (const el of document.querySelectorAll('.island-side')) checkSize(el, ${width === 393 ? 52.33 : 62.33}, 36.67);
      checkSize(document.querySelector('.minimal'), 40, 36.67);
      const winner = getComputedStyle(document.querySelector('.winner-name'));
      const loser = getComputedStyle(document.querySelector('.loser-name'));
      const mainText = getComputedStyle(document.querySelector('.bout.next .bout-name')).color;
      const live = getComputedStyle(document.querySelector('.status.live')).color;
      if (winner.color !== live || loser.color !== mainText || winner.opacity !== '1' || loser.opacity !== '0.7') failures.push('Result colors');
      const abbreviations = [...document.querySelectorAll('.bout-detail')].map((item) => item.textContent);
      for (const sample of ${JSON.stringify(edgeCases ? ['SUB · R2', 'SD · R3', 'UD · R5', 'MD · R3'] : ['SUB · R2'])}) {
        if (!abbreviations.includes('· ' + sample)) failures.push(sample);
      }
      for (const stage of document.querySelectorAll('.stage')) {
        const content = (selector) => stage.querySelector(selector).getBoundingClientRect();
        const timer = content('.clock-face');
        const rounds = content('.round-marks');
        const stats = content('.stats');
        if (rounds.top - timer.bottom !== 3 || stats.top - rounds.bottom !== 3) failures.push('Clock spacing');
        const rows = [...stage.querySelectorAll('.metric')].map((item) => item.getBoundingClientRect().top);
        if (rows.slice(1).some((top, index) => top - rows[index] !== 17)) failures.push('Stat spacing');
      }
      if (document.querySelector('.record i')) failures.push('Record mark');
      const shots = [...document.images];
      if (shots.some((image) => !image.complete || image.naturalWidth === 0)) failures.push('Asset');
      if (document.querySelector('.clock').textContent !== '${clock(state)}') failures.push('Clock sample');
      document.body.dataset.layout = failures.length ? failures.join(', ') : 'ok';
    </script></body></html>`;
}

function browser(args, source) {
  return execFileSync(chromium, [
    '--no-sandbox', '--disable-gpu', '--hide-scrollbars', '--no-first-run',
    '--headless', ...args, pathToFileURL(source).href,
  ], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 32 * 1024 * 1024 });
}

mkdirSync(output, { recursive: true });
try {
  for (const theme of ['light', 'dark']) {
    const base = `duel-${theme}`;
    const test = join(destination, `${base}-test.html`);
    for (const width of [393, 430]) {
      writeFileSync(test, html(theme, width, true));
      const rendered = browser([`--window-size=${width},2400`, '--dump-dom'], test);
      const status = rendered.match(/data-layout="([^"]*)"/)?.[1];
      if (status !== 'ok') throw new Error(`${base} at ${width} pt: ${status ?? 'layout data missing'}`);
    }
    const source = join(destination, `${base}.html`);
    writeFileSync(source, html(theme, 393));
    browser(['--window-size=393,764', '--force-device-scale-factor=3',
      `--screenshot=${join(output, `${base}.png`)}`], source);
    console.log(`${base}.png · 371 × 160 pt · 3×`);
  }
} finally {
  rmSync(destination, { recursive: true, force: true });
}
