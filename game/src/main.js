'use strict';
/* Input, side panel, phase flow and overlays. The engine decides what
   is legal; this file only asks it questions and shows the answers. */

let game = newGame(0);
const ui = { banner: null };
const $ = id => document.getElementById(id);
const sleep = ms => new Promise(r => setTimeout(r, ms));

function selected() { return game.selectedId ? byId(game, game.selectedId) : null; }

function refresh() {
  const g = game;
  $('phaseBadge').textContent =
    g.phase === 'player' ? `☀ Your turn · round ${g.turn}` :
    g.phase === 'foe' ? '🦋 The rust stirs…' :
    g.winner === 'hero' ? '🌼 Bed cleared!' : '🥀 The garden winds down';
  $('phaseBadge').className = 'badge' + (g.phase === 'foe' ? ' foe' : '');
  $('levelBadge').textContent = `Bed ${g.levelIndex + 1} of 3 · ${g.level.name.split('—')[1].trim()}`;
  $('endTurn').disabled = g.phase !== 'player' || g.busy;
  $('objective').innerHTML =
    `<h3>Objective</h3><div>${g.level.objective}</div>` +
    `<div class="title">${alive(g, 'foe').length} pest${alive(g, 'foe').length === 1 ? '' : 's'} left · ` +
    `${alive(g, 'hero').length} gardeners wound</div>`;

  const focus = selected() || unitAt(g, g.cursor.x, g.cursor.y);
  if (focus) {
    const k = KINDS[focus.kind];
    $('unitCard').innerHTML =
      `<h2>${k.glyph} ${k.name}</h2><p class="title">${k.title}</p>` +
      `<div class="hpbar ${focus.side === 'foe' ? 'foe' : ''}"><i style="width:${focus.hp / focus.maxHp * 100}%"></i></div>` +
      `<div class="statrow"><span>HP <b>${focus.hp}/${focus.maxHp}</b></span>` +
      `<span>ATK <b>${attackPower(g, focus)}</b></span><span>DEF <b>${defenceOf(g, focus)}</b></span>` +
      `<span>MOVE <b>${k.move + focus.bonusMove}</b></span>` +
      `<span>RANGE <b>${k.range[0]}–${k.range[1]}</b></span></div>` +
      `<div class="title" style="margin-top:6px">${tileAt(g, focus.x, focus.y).name}: ` +
      `${tileAt(g, focus.x, focus.y).blurb}</div>` +
      (k.ability ? `<div>✦ <b>${k.ability.name}</b>${focus.cooldown ? ` (ready in ${focus.cooldown})` : ''}` +
        `<span class="title"> — ${k.ability.blurb}</span></div>` : '');
  } else {
    const t = tileAt(g, g.cursor.x, g.cursor.y);
    $('unitCard').innerHTML = `<h2>${t.name}</h2><p class="title">${t.blurb}</p>` +
      `<div>Select a gardener to move and strike.</div>`;
  }

  const sel = selected();
  let actions = '<h3>Actions</h3>';
  if (sel && g.phase === 'player' && !sel.acted) {
    const k = KINDS[sel.kind];
    actions += `<button id="actStrike" ${''}>⚔ Strike<span class="sub">Red tiles — forecast shows before you commit</span></button>`;
    actions += `<button id="actAbility" ${sel.cooldown ? 'disabled' : ''}>✦ ${k.ability.name}` +
      `${sel.cooldown ? ` (⏳ ${sel.cooldown})` : ''}<span class="sub">${k.ability.blurb}</span></button>`;
    actions += `<button id="actWait">🌙 Wait<span class="sub">End ${k.name}'s turn here</span></button>`;
  } else if (g.phase === 'player') {
    actions += '<div>Pick a gardener who has not acted yet — or end the turn.</div>';
  } else actions += '<div>Hold on to your watering can…</div>';
  $('actions').innerHTML = actions;
  const strikeBtn = $('actStrike'), abilityBtn = $('actAbility'), waitBtn = $('actWait');
  if (strikeBtn) strikeBtn.onclick = () => { g.mode = 'strike'; refresh(); };
  if (abilityBtn) abilityBtn.onclick = () => startAbility();
  if (waitBtn) waitBtn.onclick = () => finishUnit(sel);

  const rows = [...alive(g, 'hero'), ...alive(g, 'foe')].map(u =>
    `<div class="row ${u.side === 'hero' && u.acted ? 'done' : ''}">` +
    `<span class="${u.side === 'foe' ? 'foeName' : ''}">${KINDS[u.kind].glyph} ${KINDS[u.kind].name}</span>` +
    `<span>${u.hp} HP</span></div>`).join('');
  $('turnOrder').innerHTML = '<h3>Turn order</h3>' + rows;
  $('log').innerHTML = '<h3>Garden diary</h3>' +
    (g.log.length ? g.log.map(l => `<div>${l}</div>`).join('') : '<div>Dawn. All quiet.</div>');
}

function select(unit) {
  game.selectedId = unit ? unit.id : null;
  game.mode = unit && !unit.moved ? 'move' : 'strike';
  if (unit) game.cursor = { x: unit.x, y: unit.y };
  refresh();
}

function finishUnit(unit) {
  if (!unit) return;
  unit.acted = true;
  const next = alive(game, 'hero').find(u => !u.acted);
  if (next) select(next);
  else { game.selectedId = null; game.mode = 'idle'; refresh(); }
  maybePromptEndTurn();
}

function maybePromptEndTurn() {
  if (game.phase === 'player' && alive(game, 'hero').every(u => u.acted))
    say(game, 'Every gardener has acted — end the turn when ready.');
  refresh();
}

function startAbility() {
  const sel = selected();
  if (!sel || sel.cooldown > 0) return;
  if (sel.kind === 'pruner') { // instant, no target tile
    if (useAbility(game, sel, { x: sel.x, y: sel.y })) afterAction(sel);
    refresh();
    return;
  }
  game.mode = 'ability';
  say(game, `Choose a target for ${KINDS[sel.kind].ability.name}.`);
  refresh();
}

function afterAction(unit) {
  if (game.phase === 'over') return showEnd();
  finishUnit(unit);
}

function clickTile(x, y) {
  const g = game;
  if (g.busy || g.phase !== 'player') return;
  g.cursor = { x, y };
  const clicked = unitAt(g, x, y);
  const sel = selected();

  if (sel && g.mode === 'ability') {
    const legal = abilityTargets(g, sel).some(t => t.x === x && t.y === y);
    if (legal && useAbility(g, sel, { x, y })) return afterAction(sel);
    say(g, 'That tile is not a legal target.'); refresh(); return;
  }
  if (sel && !sel.acted && clicked && clicked.side === 'foe'
      && (g.mode === 'strike' || sel.moved)) {
    const inRange = strikeTiles(g, sel).some(t => t.x === x && t.y === y);
    if (inRange) {
      strike(g, sel, clicked);
      sel.acted = true;
      return afterAction(sel);
    }
    say(g, `${KINDS[clicked.kind].name} is out of ${KINDS[sel.kind].name}'s range ` +
           `(${KINDS[sel.kind].range[0]}–${KINDS[sel.kind].range[1]}).`);
    refresh(); return;
  }
  if (clicked && clicked.side === 'hero' && !clicked.acted) return select(clicked);
  if (sel && !sel.moved && !sel.acted && reachable(g, sel).has(x + ',' + y)) {
    moveUnit(g, sel, x, y);
    if (sel.dead) return afterAction(sel);
    g.mode = 'strike';
    say(g, `${KINDS[sel.kind].name} moves. Strike, use an ability, or wait.`);
    refresh(); return;
  }
  if (clicked) { game.selectedId = null; game.mode = 'idle'; }
  refresh();
}

async function endTurn() {
  const g = game;
  if (g.phase !== 'player' || g.busy) return;
  g.busy = true; g.phase = 'foe'; g.selectedId = null; g.mode = 'idle';
  ui.banner = '🦋 The rust stirs…';
  refresh();
  await sleep(750);
  ui.banner = null;
  startPhase(g, 'foe');
  for (const foe of alive(g, 'foe')) {
    if (g.phase === 'over') break;
    const plan = planFoe(g, foe);
    if (plan && (plan.x !== foe.x || plan.y !== foe.y)) {
      moveUnit(g, foe, plan.x, plan.y);
      g.cursor = { x: foe.x, y: foe.y };
      refresh(); await sleep(420);
    }
    if (plan && plan.target && !plan.target.dead && !foe.dead) {
      strike(g, foe, plan.target);
      refresh(); await sleep(560);
    }
  }
  g.busy = false;
  if (g.phase === 'over') return showEnd();
  g.turn++; g.phase = 'player';
  startPhase(g, 'hero');
  ui.banner = `☀ Round ${g.turn} — your turn`;
  const first = alive(g, 'hero')[0];
  if (first) select(first); else refresh();
  await sleep(650);
  ui.banner = null;
}

function showEnd() {
  const g = game;
  const won = g.winner === 'hero';
  const last = g.levelIndex === LEVELS.length - 1;
  $('overlay').hidden = false;
  $('overlay').innerHTML = `<div class="sheet">
    <div class="big">${won ? (last ? '🌻' : '🌼') : '🥀'}</div>
    <h2>${won ? (last ? 'The Great Gear turns on!' : 'Bed cleared!') : 'The garden winds down…'}</h2>
    <p>${won
      ? (last
        ? `The Rust Queen is pruned, the Great Gear ticks into tomorrow, and `
          + `every tulip in the garden opens at once. You cleared all three beds `
          + `in ${g.turn} rounds of the final bed. The gardeners bow, oil their `
          + `joints, and put the kettle on.`
        : `${g.level.name} is safe in ${g.turn} rounds. Somewhere beyond the hedge, `
          + `something else is chewing…`)
      : `The last gardener's spring runs out. The rust settles over the tulips — `
        + `but dawn, and a fresh winding, always come.`}</p>
    ${won && !last ? '<button id="nextLevel">Next bed →</button>' : ''}
    <button id="again">${won && last ? 'Play again' : 'Try this bed again'}</button>
    ${!won || last ? '<button id="fromStart">Back to Bed One</button>' : ''}
  </div>`;
  const next = $('nextLevel');
  if (next) next.onclick = () => startLevel(g.levelIndex + 1);
  $('again').onclick = () => startLevel(won && last ? 0 : g.levelIndex);
  const from = $('fromStart');
  if (from) from.onclick = () => startLevel(0);
  refresh();
}

function startLevel(index) {
  game = newGame(index);
  $('overlay').hidden = true;
  say(game, game.level.intro);
  const first = alive(game, 'hero')[0];
  if (first) select(first); else refresh();
}

function showHelp() {
  $('overlay').hidden = false;
  $('overlay').innerHTML = `<div class="sheet">
    <div class="big">⚙🌷</div><h2>How to play</h2>
    <p>Each round, every gardener may <b>move</b> (blue tiles) and then
    <b>strike</b> (red tiles) or use an <b>ability</b>. Then the rust takes
    its turn — it hunts your weakest gardener, so mind your positioning.
    Clear all three beds; lose every gardener and the garden winds down.</p>
    <div class="legend">
      🌸 Flowerbed +2 DEF · 🌿 Hedge +3 DEF, blocks shots<br>
      💧 Pond: flyers only, Sprinkler +2 ATK beside it<br>
      ⚙ Gear tile +2 move next round · ☀ Sun patch +2 ATK<br>
      🌵 Thorns bite for 3 HP · Defenders counter at half strength
    </div>
    <p>Mouse, or keyboard: <b>Tab</b> next gardener, <b>arrows</b> move the
    cursor, <b>Enter</b> confirm, <b>1</b> ability, <b>Esc</b> cancel,
    <b>Space</b> end turn.</p>
    <button id="closeHelp">Back to the garden</button></div>`;
  $('closeHelp').onclick = () => { $('overlay').hidden = true; };
}

// --- wiring -------------------------------------------------------------
canvas.addEventListener('click', e => {
  const r = canvas.getBoundingClientRect();
  const x = Math.floor((e.clientX - r.left) / r.width * COLS);
  const y = Math.floor((e.clientY - r.top) / r.height * ROWS);
  if (inBoard(x, y)) clickTile(x, y);
});
canvas.addEventListener('mousemove', e => {
  const r = canvas.getBoundingClientRect();
  const x = Math.floor((e.clientX - r.left) / r.width * COLS);
  const y = Math.floor((e.clientY - r.top) / r.height * ROWS);
  if (inBoard(x, y) && (!game.hover || game.hover.x !== x || game.hover.y !== y)) {
    game.hover = { x, y };
    const sel = selected(), foe = unitAt(game, x, y);
    if (sel && foe && foe.side === 'foe' && game.phase === 'player')
      $('objective').innerHTML = `<h3>Forecast</h3><div>${KINDS[sel.kind].name} → ` +
        `${KINDS[foe.kind].name}: <b>${forecast(game, sel, foe)} damage</b>` +
        `${forecast(game, sel, foe) >= foe.hp ? ' — a pruning blow!' : ''}</div>`;
  }
});
$('endTurn').onclick = endTurn;
$('restart').onclick = () => startLevel(game.levelIndex);
$('helpBtn').onclick = showHelp;

document.addEventListener('keydown', e => {
  const g = game;
  if (e.key === 'Tab') {
    e.preventDefault();
    const ready = alive(g, 'hero').filter(u => !u.acted);
    if (ready.length) {
      const i = ready.findIndex(u => u.id === g.selectedId);
      select(ready[(i + 1) % ready.length]);
    }
  } else if (e.key.startsWith('Arrow')) {
    e.preventDefault();
    const d = { ArrowLeft: [-1,0], ArrowRight: [1,0], ArrowUp: [0,-1], ArrowDown: [0,1] }[e.key];
    g.cursor = { x: Math.min(COLS - 1, Math.max(0, g.cursor.x + d[0])),
                 y: Math.min(ROWS - 1, Math.max(0, g.cursor.y + d[1])) };
    refresh();
  } else if (e.key === 'Enter') clickTile(g.cursor.x, g.cursor.y);
  else if (e.key === ' ') { e.preventDefault(); endTurn(); }
  else if (e.key === '1') startAbility();
  else if (e.key === 'Escape') { g.mode = selected() && !selected().moved ? 'move' : 'idle'; refresh(); }
});

// Screenshot staging (?shot=1..4) lives in shots.js; normal play starts here.
if (!stageShot()) startLevel(0);
(function loop(now) { draw(game, ui, now); requestAnimationFrame(loop); })(performance.now());
