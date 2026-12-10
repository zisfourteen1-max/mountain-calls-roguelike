// Drawing only: the world's state and the current screen in, pixels out.
// The 1280x480 field is scaled to fit the window. ASCII glyphs in a
// monospace font, coloured by meaning; the side panel keeps the quest, the
// clue, the gear, the encounter and the minimap legible at a glance.

import {
  CELL_H, CELL_W, FONT_MONO, FONT_UI, GLYPH, LOG_BAR, MAP_COLS, MAP_ROWS,
  MAP_X, MAP_Y, PALETTE, PANEL_X, QUEST_GOAL, QUEST_TITLE, REGIONS, T,
  TILE_COLOR, TOP_BAR, VIEW,
} from './config.js';
import { combatOptions, foeInReach, intentLine } from './world.js';
import { GEAR, GEAR_ORDER } from './items.js';
import { regionAt } from './mapgen.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_QUEST = 'quest';
export const SCREEN_HELP = 'help';
export const SCREEN_OVER = 'over';

function wrap(text, width) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    if ((line + ' ' + word).trim().length > width) {
      lines.push(line.trim());
      line = word;
    } else {
      line = `${line} ${word}`;
    }
  }
  if (line.trim()) lines.push(line.trim());
  return lines;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(window.innerWidth * ratio);
    canvas.height = Math.round(window.innerHeight * ratio);
    view.scale = Math.min(canvas.width / VIEW.width, canvas.height / VIEW.height);
    view.x = (canvas.width - VIEW.width * view.scale) / 2;
    view.y = (canvas.height - VIEW.height * view.scale) / 2;
  }

  function text(value, x, y, size, color, align = 'left', bold = false, font = FONT_UI) {
    ctx.font = `${bold ? 'bold ' : ''}${size}px ${font}`;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(value, x, y);
  }

  function rect(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  }

  function cellXY(x, y) {
    return { px: MAP_X + x * CELL_W, py: MAP_Y + y * CELL_H };
  }

  function drawMap(state) {
    const foe = foeInReach(state);
    for (let y = 0; y < MAP_ROWS; y += 1) {
      for (let x = 0; x < MAP_COLS; x += 1) {
        const tile = state.tiles[y * MAP_COLS + x];
        const { px, py } = cellXY(x, y);
        // Alternate floor shading so regions read as separate ground.
        if (tile === T.FLOOR || tile === T.DARK) {
          ctx.fillStyle = tile === T.DARK ? '#14101e' : ((x + y) % 2 === 0 ? '#171a20' : '#15181e');
          ctx.fillRect(px, py, CELL_W, CELL_H);
        }
        const glyph = GLYPH[tile];
        if (glyph) {
          ctx.font = `bold 15px ${FONT_MONO}`;
          ctx.fillStyle = TILE_COLOR[tile];
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(glyph, px + CELL_W / 2, py + CELL_H / 2 + 1);
        }
      }
    }
    // Storm: pale streaks over the pass once the mountain turns.
    if (state.phase === 'return') {
      ctx.fillStyle = 'rgba(168, 216, 232, 0.16)';
      for (let i = 0; i < 26; i += 1) {
        const sx = ((i * 97 + state.player.turns * 13) % 940) + 10;
        const sy = MAP_Y + ((i * 53) % 380);
        ctx.fillRect(sx, sy, 2, 14);
      }
    }
    // Foes.
    for (const enemy of state.enemies) {
      if (!enemy.alive) continue;
      const { px, py } = cellXY(enemy.x, enemy.y);
      if (foe && foe.id === enemy.id) {
        ctx.fillStyle = 'rgba(229, 83, 75, 0.35)';
        ctx.fillRect(px, py, CELL_W, CELL_H);
      }
      ctx.font = `bold 15px ${FONT_MONO}`;
      ctx.fillStyle = enemy.type.color;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(enemy.type.glyph, px + CELL_W / 2, py + CELL_H / 2 + 1);
    }
    // The adventurer.
    const p = state.player;
    const { px, py } = cellXY(p.x, p.y);
    ctx.fillStyle = 'rgba(242, 201, 76, 0.3)';
    ctx.fillRect(px, py, CELL_W, CELL_H);
    ctx.font = `bold 16px ${FONT_MONO}`;
    ctx.fillStyle = '#ffe9a8';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('@', px + CELL_W / 2, py + CELL_H / 2 + 1);
  }

  function drawTopBar(state) {
    rect(0, 0, VIEW.width, TOP_BAR, '#10131a');
    rect(0, TOP_BAR - 1, VIEW.width, 1, PALETTE.panelEdge);
    text('WHEN THE MOUNTAIN CALLS', 12, 22, 13, PALETTE.gold, 'left', true);
    const region = regionAt(state.player.x, state.player.y);
    const regionLabel = region ? `Region ${region.id} — ${region.name}` : 'The Pass';
    const stormSuffix = state.phase === 'return' ? ' · STORM' : '';
    text(regionLabel + stormSuffix, 460, 22, 15, state.phase === 'return' ? PALETTE.ice : PALETTE.text, 'center', true);
    text(`Seed ${state.seed}`, 680, 22, 13, PALETTE.muted, 'left');
    text(`Turn ${state.player.turns}`, 730, 22, 13, PALETTE.muted, 'left');
    // HP bar, kept left of the side panel (which starts at x=960).
    const hpW = 100;
    const hpX = 848;
    text(`HP ${state.player.hp}/${state.player.maxHp}`, hpX - 8, 22, 13, PALETTE.text, 'right', true);
    rect(hpX, 10, hpW, 14, '#2a2f3a');
    const frac = Math.max(0, state.player.hp / state.player.maxHp);
    rect(hpX, 10, Math.round(hpW * frac), 14, frac > 0.35 ? PALETTE.hpGood : PALETTE.hpLow);
  }

  function drawLog(state) {
    rect(0, VIEW.height - LOG_BAR, VIEW.width, LOG_BAR, '#10131a');
    rect(0, VIEW.height - LOG_BAR, VIEW.width, 1, PALETTE.panelEdge);
    const lines = state.log.slice(-2);
    lines.forEach((line, i) => {
      text(line, 12, VIEW.height - LOG_BAR + 20 + i * 18, 13, i === lines.length - 1 ? PALETTE.text : PALETTE.muted);
    });
  }

  function sectionHead(y, label, color = PALETTE.gold) {
    text(label, PANEL_X + 12, y, 13, color, 'left', true);
    rect(PANEL_X + 12, y + 5, PANEL_X + 308 - (PANEL_X + 12), 1, PALETTE.panelEdge);
    return y + 20;
  }

  function drawMinimap(state, x, y, cellW, cellH) {
    for (const r of REGIONS) {
      const col = (r.id - 1) % 3;
      const row = Math.floor((r.id - 1) / 3);
      const cx = x + col * cellW;
      const cy = y + row * cellH;
      const here = regionAt(state.player.x, state.player.y) === r;
      const visited = state.visited.has(r.id);
      ctx.fillStyle = here ? '#3a2f10' : visited ? '#1c2733' : '#14181f';
      ctx.fillRect(cx, cy, cellW - 2, cellH - 2);
      ctx.strokeStyle = here ? PALETTE.gold : PALETTE.panelEdge;
      ctx.strokeRect(cx + 0.5, cy + 0.5, cellW - 3, cellH - 3);
      text(String(r.id), cx + 6, cy + cellH - 6, 12, visited ? PALETTE.text : PALETTE.dim, 'left', true);
      if (here) text('@', cx + cellW / 2, cy + cellH / 2 + 5, 17, PALETTE.gold, 'center', true);
      if (r.id === state.objectiveRegion && !state.questDone) {
        text('!', cx + cellW - 8, cy + cellH - 6, 13, PALETTE.red, 'right', true);
      }
      if (r.id === state.objectiveRegion && state.questDone) {
        text('✓', cx + cellW - 8, cy + cellH - 6, 13, PALETTE.green, 'right', true);
      }
      if (state.storm && state.storm.blockedPass && r.id === 4) text('X', cx + cellW - 20, cy + cellH - 6, 12, PALETTE.ice, 'right', true);
    }
  }

  // Fixed section positions: the panel is 480 tall and every section must fit.
  let optionBoxes = [];
  function drawPanel(state) {
    rect(PANEL_X, 0, VIEW.width - PANEL_X, VIEW.height, PALETTE.panel);
    rect(PANEL_X, 0, 1, VIEW.height, PALETTE.panelEdge);
    optionBoxes = [];
    // QUEST — head 8, title 26, goal 42-72, status 90.
    sectionHead(8, 'QUEST');
    text(QUEST_TITLE[state.questType], PANEL_X + 12, 26, 14, PALETTE.text, 'left', true);
    wrap(QUEST_GOAL[state.questType], 36).slice(0, 3).forEach((line, i) => text(line, PANEL_X + 12, 42 + i * 15, 12, PALETTE.muted));
    text(state.questDone ? 'DONE — walk home to Base Camp (Region 1).' : 'Not yet done.', PANEL_X + 12, 90, 12, state.questDone ? PALETTE.green : PALETTE.orange, 'left', true);
    // CLUE — head 100, lines 116-176.
    sectionHead(100, 'CLUE');
    if (state.clueFound) {
      wrap(state.clueText, 36).slice(0, 4).forEach((line, i) => text(line, PANEL_X + 12, 116 + i * 15, 12, PALETTE.gold));
    } else {
      text('No clue yet — find a carved', PANEL_X + 12, 116, 12, PALETTE.muted);
      text('stone (?) in the Pinewood.', PANEL_X + 12, 131, 12, PALETTE.muted);
    }
    if (state.decoyFound) {
      text('A torn map lies — it named the', PANEL_X + 12, 162, 12, PALETTE.red);
      text('wrong region. Trust the stone.', PANEL_X + 12, 177, 12, PALETTE.red);
    }
    // GEAR — head 186, items 202-247, consumables 264.
    sectionHead(186, 'GEAR');
    GEAR_ORDER.forEach((id, i) => {
      const g = GEAR[id];
      const have = state.gear[id];
      const yy = 202 + i * 15;
      text(have ? '[x]' : '[ ]', PANEL_X + 12, yy, 12, have ? PALETTE.green : PALETTE.dim, 'left', true);
      text(g.name, PANEL_X + 42, yy, 12, have ? PALETTE.text : PALETTE.muted, 'left', true);
      text(have ? 'carried' : '— ' + g.hint, PANEL_X + 130, yy, 11, PALETTE.dim);
    });
    text(`Tonics ${state.consumables.tonic}   Flares ${state.consumables.flare}`, PANEL_X + 12, 264, 12, PALETTE.text);
    // ENCOUNTER — head 276, content 292-330.
    sectionHead(276, 'ENCOUNTER');
    const foe = foeInReach(state);
    if (foe) {
      text(`${foe.type.name}  HP ${foe.hp}/${foe.maxHp}`, PANEL_X + 12, 292, 13, foe.type.color, 'left', true);
      const barW = 180;
      rect(PANEL_X + 12, 298, barW, 8, '#2a2f3a');
      rect(PANEL_X + 12, 298, Math.round(barW * (foe.hp / foe.maxHp)), 8, PALETTE.red);
      text(intentLine(foe), PANEL_X + 12, 320, 12, PALETTE.text);
      if (foe.staggered) text('STAGGERED — it loses its next turn!', PANEL_X + 12, 335, 12, PALETTE.green, 'left', true);
    } else {
      text('No foe in reach. The pass', PANEL_X + 12, 292, 12, PALETTE.muted);
      text('is quiet — for now.', PANEL_X + 12, 307, 12, PALETTE.muted);
    }
    // YOUR MOVE — head 342, options 358-442.
    sectionHead(342, 'YOUR MOVE  (1-5, F)');
    const options = combatOptions(state);
    options.forEach((opt, i) => {
      const yy = 358 + i * 14;
      const color = opt.enabled ? PALETTE.text : PALETTE.dim;
      text(`[${opt.key}] ${opt.label}`, PANEL_X + 12, yy, 12, color, 'left', true);
      const detail = opt.detail.length > 30 ? opt.detail.slice(0, 30) + '…' : opt.detail;
      text(detail, PANEL_X + 108, yy, 11, opt.enabled ? PALETTE.muted : PALETTE.dim);
      optionBoxes.push({ x0: PANEL_X + 8, y0: yy - 11, x1: VIEW.width - 8, y1: yy + 3, id: opt.id, enabled: opt.enabled });
    });
    // THE PASS — head 448, one line 466.
    sectionHead(448, 'THE PASS');
    const visited = [...state.visited].sort((a, b) => a - b).join(' ');
    text(`Seen: ${visited}  ·  ! is Region ${state.objectiveRegion}`, PANEL_X + 12, 466, 11, PALETTE.muted);
  }

  function drawCenterPanel(title, lines, prompt, accent = PALETTE.gold) {
    // 640 wide, centred on the whole field: it never covers the side panel.
    const w = 640;
    const h = 120 + lines.length * 26;
    const x = (VIEW.width - w) / 2;
    const y = (VIEW.height - h) / 2;
    rect(x, y, w, h, 'rgba(16, 19, 26, 0.96)');
    ctx.strokeStyle = accent;
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    text(title, VIEW.width / 2, y + 52, 34, accent, 'center', true);
    lines.forEach((line, i) => text(line, VIEW.width / 2, y + 96 + i * 26, 16, PALETTE.text, 'center'));
    if (prompt) text(prompt, VIEW.width / 2, y + h - 28, 15, PALETTE.gold, 'center', true);
  }

  function drawTitle(state) {
    rect(0, 0, VIEW.width, VIEW.height, '#0d0f14');
    const art = [
      '          /\\          ',
      '         /  \\    /\\   ',
      '        / /\\ \\  /  \\  ',
      '       / /  \\ \\/ /\\ \\ ',
      '      /_/    \\__/  \\_\\',
    ];
    art.forEach((line, i) => text(line, VIEW.width / 2, 84 + i * 26, 24, '#5a6272', 'center', true, FONT_MONO));
    text('WHEN THE MOUNTAIN CALLS', VIEW.width / 2, 250, 40, PALETTE.gold, 'center', true);
    text('— THE ASCII ROGUELIKE —', VIEW.width / 2, 282, 16, PALETTE.muted, 'center');
    text(`Seed ${state.seed}  ·  ${QUEST_TITLE[state.questType]}`, VIEW.width / 2, 316, 16, PALETTE.text, 'center', true);
    text(QUEST_GOAL[state.questType], VIEW.width / 2, 340, 14, PALETTE.muted, 'center');
    text('Nine regions. One @. One quest. The pass changes behind you.', VIEW.width / 2, 364, 14, PALETTE.muted, 'center');
    text('Move: arrows / WASD (one turn each)   ·   Fight: 1-5, F   ·   Q quest   ·   H help', VIEW.width / 2, 398, 14, PALETTE.text, 'center');
    text('Press SPACE or click to begin', VIEW.width / 2, 436, 16, PALETTE.gold, 'center', true);
    text('An original game — drawn in ASCII, no borrowed art or names. Credits: built for the make.fun bounty.', VIEW.width / 2, 468, 11, PALETTE.dim, 'center');
  }

  function drawQuestOverlay(state) {
    rect(0, 0, VIEW.width, VIEW.height, '#0d0f14');
    const x = 60;
    text('THE QUEST', x, 48, 26, PALETTE.gold, 'left', true);
    text(QUEST_TITLE[state.questType], x, 84, 20, PALETTE.text, 'left', true);
    wrap(QUEST_GOAL[state.questType], 90).forEach((line, i) => text(line, x, 110 + i * 20, 15, PALETTE.muted));
    let y = 150;
    text('CLUE', x, y, 16, PALETTE.gold, 'left', true);
    const clue = state.clueFound ? state.clueText : 'Not found yet — look for a carved stone (?) in the Pinewood, Region 2.';
    wrap(clue, 90).forEach((line, i) => text(line, x, y + 24 + i * 20, 15, state.clueFound ? PALETTE.gold : PALETTE.muted));
    y += 24 + wrap(clue, 90).length * 20 + 16;
    text('GEAR', x, y, 16, PALETTE.gold, 'left', true);
    GEAR_ORDER.forEach((id, i) => {
      const g = GEAR[id];
      const have = state.gear[id];
      text(`${have ? '[x]' : '[ ]'} ${g.name} — ${have ? 'carried' : g.where}`, x, y + 24 + i * 20, 14, have ? PALETTE.text : PALETTE.muted);
    });
    y += 24 + GEAR_ORDER.length * 20 + 16;
    if (state.phase === 'return') {
      text('THE PASS HAS CHANGED', x, y, 16, PALETTE.ice, 'left', true);
      text('A storm rolled in after the quest: an avalanche blocks a way home (rubble o),', x, y + 24, 14, PALETTE.text);
      text('a crack opened in a wall (+), fresh foes stir, and snow spreads. Walk home to Base Camp.', x, y + 44, 14, PALETTE.text);
      y += 68;
    } else {
      text('THE RETURN', x, y, 16, PALETTE.gold, 'left', true);
      text('Finish the quest and the pass will change behind you — storm, avalanche, new foes.', x, y + 24, 14, PALETTE.muted);
      y += 48;
    }
    text('Press Q or Esc to return to the pass.', x, VIEW.height - 24, 14, PALETTE.gold, 'left');
    // Big minimap on the right.
    drawMinimap(state, 900, 60, 110, 56);
    text('THE PASS (1-9)', 900, 52, 14, PALETTE.gold, 'left', true);
    text('! objective   X avalanche', 900, 60 + 3 * 56 + 12, 12, PALETTE.dim);
    text('@ you are here', 900, 60 + 3 * 56 + 30, 12, PALETTE.dim);
    text('Regions visited: ' + [...state.visited].sort((a, b) => a - b).join(', '), 900, 60 + 3 * 56 + 54, 12, PALETTE.muted);
  }

  function drawHelp() {
    drawCenterPanel('HOW TO PLAY', [
      'Arrows or WASD — move one tile, one turn. Walking into a foe strikes it.',
      '1 Strike (75% to hit)  ·  2 Guard (halve the next hit)  ·  3 Feint (stagger the foe)',
      '4 Drink Tonic (+8 HP)  ·  5 Step Back (the foe swings free)  ·  F Flare (foes flinch)',
      'Every foe shows its intent and hit odds before you act. High ground (^) adds +1 damage.',
      'Gear opens the way: Crampons cross ice, Rope crosses the chasm,',
      'Lantern lights the dark cave, Warm Cloak braves the Storm Pass.',
      'Finish the quest, then walk home — the pass will have changed behind you.',
      'Q quest & clue  ·  P pause  ·  R new run  ·  Click a tile to move, click a move to use it.',
    ], 'Press H or Esc to return');
  }

  function drawOver(state) {
    const over = state.over;
    if (!over) return;
    const won = over.kind === 'won';
    const lines = won
      ? [
          'You made it home to Base Camp. The mountain lets you go.',
          `${QUEST_TITLE[state.questType]} — complete.`,
          `Turns ${state.player.turns}  ·  Regions visited ${state.visited.size} of 9  ·  HP ${state.player.hp}/${state.player.maxHp}`,
          `Gear found: ${GEAR_ORDER.filter((id) => state.gear[id]).length} of 4  ·  Seed ${state.seed}`,
        ]
      : [
          over.cause,
          `${QUEST_TITLE[state.questType]} — ${state.questDone ? 'done, but the mountain kept you on the way home' : 'unfinished'}.`,
          `Turns ${state.player.turns}  ·  Regions visited ${state.visited.size} of 9  ·  Gear found: ${GEAR_ORDER.filter((id) => state.gear[id]).length} of 4`,
          `Seed ${state.seed} — press R to try the same seed again, N for a new one.`,
        ];
    drawCenterPanel(won ? 'THE MOUNTAIN LETS YOU GO' : 'YOU DIED', lines, 'Press R to run it back  ·  N for a new seed', won ? PALETTE.green : PALETTE.red);
  }

  /** Paint one frame: the field, the panel, then the screen's overlay. */
  function draw(state, screen) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    if (screen === SCREEN_TITLE) {
      drawTitle(state);
      return;
    }
    drawMap(state);
    drawTopBar(state);
    drawLog(state);
    drawPanel(state);
    if (screen === SCREEN_QUEST) drawQuestOverlay(state);
    else if (screen === SCREEN_HELP) drawHelp();
    else if (screen === SCREEN_PAUSED) drawCenterPanel('PAUSED', ['The mountain waits.'], 'Press P to carry on');
    else if (screen === SCREEN_OVER) drawOver(state);
  }

  resize();
  window.addEventListener('resize', resize);
  return {
    draw,
    /** Client pixels -> logical field coordinates. */
    toLogical(clientX, clientY) {
      const rect = canvas.getBoundingClientRect();
      return {
        x: (clientX - rect.left) / rect.width * VIEW.width,
        y: (clientY - rect.top) / rect.height * VIEW.height,
      };
    },
    /** The combat option under logical (x, y), or null. */
    optionHit(x, y) {
      for (const box of optionBoxes) {
        if (x >= box.x0 && x <= box.x1 && y >= box.y0 && y <= box.y1) return box;
      }
      return null;
    },
    /** The map tile under logical (x, y), or null when off the map. */
    mapTileAt(x, y) {
      if (x < MAP_X || x >= MAP_X + MAP_COLS * CELL_W || y < MAP_Y || y >= MAP_Y + MAP_ROWS * CELL_H) return null;
      return { x: Math.floor((x - MAP_X) / CELL_W), y: Math.floor((y - MAP_Y) / CELL_H) };
    },
  };
}
