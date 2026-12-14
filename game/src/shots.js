'use strict';
/* Deterministic screenshot staging: ?shot=1..4 poses the real game in
   four honest mid-battle moments (the same states a player reaches),
   so screenshots/ can be re-rendered from the shipped code. */

function pose(level, setup) {
  game = newGame(level);
  setup(game);
  $('overlay').hidden = true;
  refresh();
  return true;
}
const find = (g, kind, n = 0) => g.units.filter(u => u.kind === kind)[n];
const put = (u, x, y, hp) => { u.x = x; u.y = y; if (hp) u.hp = hp; };

function stageShot() {
  const shot = new URLSearchParams(location.search).get('shot');
  if (!shot) return false;

  if (shot === '1') return pose(0, g => {           // cover: Pruner mid-decision
    g.turn = 3;
    put(find(g, 'pruner'), 4, 4, 21);
    put(find(g, 'sprinkler'), 3, 6, 20);
    put(find(g, 'beebot'), 6, 5, 14);
    put(find(g, 'moth', 0), 5, 3, 9);
    put(find(g, 'moth', 1), 7, 4, 14);
    put(find(g, 'aphid'), 6, 3, 24);
    put(find(g, 'beetle'), 8, 6, 18);
    select(find(g, 'pruner'));
    say(g, 'Bee-Bot stings Rust Moth for 6.');
    say(g, 'Aphid Tank lumbers toward the tulips…');
    addFloater(g, 5, 3, '-6', '#ffd166');
  });

  if (shot === '2') return pose(1, g => {           // pond crossing, Rain Dance aimed
    g.turn = 4;
    put(find(g, 'pruner'), 3, 4, 19);
    put(find(g, 'sprinkler'), 3, 2, 20);
    put(find(g, 'beebot'), 5, 3, 12);
    put(find(g, 'sundial'), 1, 6, 22);
    put(find(g, 'beetle', 0), 7, 2, 13);
    put(find(g, 'moth', 0), 6, 4, 8);
    put(find(g, 'aphid'), 7, 5, 30);
    put(find(g, 'moth', 1), 8, 6, 14);
    put(find(g, 'beetle', 1), 6, 7, 18);
    select(find(g, 'sprinkler'));
    find(g, 'sprinkler').moved = true;
    g.mode = 'ability';
    say(g, 'Sprinkler stands by the pond: +2 attack.');
    say(g, 'Choose a target for Rain Dance.');
  });

  if (shot === '3') return pose(2, g => {           // the Rust Queen, Noon Beam ready
    g.turn = 5;
    put(find(g, 'pruner'), 4, 4, 17);
    put(find(g, 'sprinkler'), 2, 6, 15);
    put(find(g, 'beebot'), 6, 5, 11);
    put(find(g, 'sundial'), 4, 6, 22);
    put(find(g, 'queen'), 4, 1, 31);
    put(find(g, 'aphid', 0), 3, 2, 22);
    put(find(g, 'aphid', 1), 6, 2, 30);
    put(find(g, 'moth', 0), 2, 3, 7);
    put(find(g, 'moth', 1), 7, 3, 14);
    put(find(g, 'beetle'), 5, 3, 12);
    select(find(g, 'sundial'));
    find(g, 'sundial').moved = true;
    g.mode = 'ability';
    ui.banner = null;
    say(g, 'The Rust Queen is in Sundial\'s column…');
    addFloater(g, 4, 1, '-9', '#ffd166');
  });

  if (shot === '4') return pose(2, g => {           // victory over the Queen
    g.turn = 7;
    put(find(g, 'pruner'), 4, 3, 9);
    put(find(g, 'sprinkler'), 3, 5, 15);
    put(find(g, 'beebot'), 5, 4, 11);
    put(find(g, 'sundial'), 4, 6, 18);
    for (const foe of alive(g, 'foe')) { foe.dead = true; foe.hp = 0; }
    g.phase = 'over'; g.winner = 'hero';
    say(g, 'The Great Gear turns on!');
    setTimeout(showEnd, 60);
  });

  return false;
}
