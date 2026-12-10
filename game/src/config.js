// Every tuning number, colour and glyph in one place. The canvas is a fixed
// 1280x480 logical area; the renderer scales it to the window, so no rule
// below depends on the screen size.

export const VIEW = { width: 1280, height: 480 };
export const TOP_BAR = 34;
export const LOG_BAR = 46;
export const PANEL_X = 960;
export const MAP_COLS = 80;
export const MAP_ROWS = 20;
export const CELL_W = 12;
export const CELL_H = 20;
export const MAP_X = 0;
export const MAP_Y = TOP_BAR;

// Tile codes. A tile is one byte in the world's tile grid.
export const T = {
  WALL: 0, FLOOR: 1, TREE: 2, RIVER: 3, ICE: 4, CHASM: 5, DARK: 6,
  RIDGE: 7, SNOW: 8, RUBBLE: 9, PASS: 10, CHEST: 11, STONE: 12,
  SHRINE: 13, RELIC: 14, BELL: 15, CAMP: 16, CRACK: 17, LAIR: 18,
};

// One glyph and one colour per tile, so the map reads by colour at a glance.
export const GLYPH = {
  [T.WALL]: '#', [T.FLOOR]: '.', [T.TREE]: 'T', [T.RIVER]: '~',
  [T.ICE]: '%', [T.CHASM]: '=', [T.DARK]: 'D', [T.RIDGE]: '^',
  [T.SNOW]: '*', [T.RUBBLE]: 'o', [T.PASS]: '+', [T.CHEST]: '$',
  [T.STONE]: '?', [T.SHRINE]: '!', [T.RELIC]: '♦', [T.BELL]: '!',
  [T.CAMP]: '▲', [T.CRACK]: '+', [T.LAIR]: 'M',
};
export const TILE_COLOR = {
  [T.WALL]: '#454b59', [T.FLOOR]: '#6b6252', [T.TREE]: '#4f9e57',
  [T.RIVER]: '#4aa3c7', [T.ICE]: '#a8d8e8', [T.CHASM]: '#3a3f4a',
  [T.DARK]: '#6b5a8a', [T.RIDGE]: '#b08954', [T.SNOW]: '#dfe9f2',
  [T.RUBBLE]: '#7a6a55', [T.PASS]: '#c9a227', [T.CHEST]: '#f2c94c',
  [T.STONE]: '#e8d27a', [T.SHRINE]: '#e8b64c', [T.RELIC]: '#ffd94a',
  [T.BELL]: '#e8b64c', [T.CAMP]: '#7ac74f', [T.CRACK]: '#c9a227',
  [T.LAIR]: '#c65a4a',
};

export const PALETTE = {
  backdrop: '#0d0f14', panel: '#161a22', panelEdge: '#2c3442',
  text: '#e8e4d8', muted: '#9aa3b2', dim: '#6b7280',
  gold: '#f2c94c', red: '#e5534b', green: '#7ac74f', blue: '#4aa3c7',
  purple: '#b48ae0', orange: '#e08a4c', ice: '#a8d8e8',
  hpGood: '#7ac74f', hpLow: '#e5534b',
};

export const FONT_MONO = '"DejaVu Sans Mono", "Liberation Mono", Menlo, Consolas, monospace';
export const FONT_UI = '"DejaVu Sans", system-ui, sans-serif';

// The nine regions, in reading order, with the theme that colours each one.
export const REGIONS = [
  { id: 1, name: 'Base Camp', theme: 'camp', x0: 1, y0: 1, x1: 25, y1: 5 },
  { id: 2, name: 'Pinewood', theme: 'pine', x0: 27, y0: 1, x1: 52, y1: 5 },
  { id: 3, name: 'Riverford', theme: 'river', x0: 54, y0: 1, x1: 78, y1: 5 },
  { id: 4, name: 'Icefield', theme: 'ice', x0: 1, y0: 7, x1: 25, y1: 12 },
  { id: 5, name: 'The Chasm', theme: 'chasm', x0: 27, y0: 7, x1: 52, y1: 12 },
  { id: 6, name: 'Dark Hollow', theme: 'cave', x0: 54, y0: 7, x1: 78, y1: 12 },
  { id: 7, name: 'Old Shrine', theme: 'shrine', x0: 1, y0: 14, x1: 25, y1: 18 },
  { id: 8, name: 'Beast Den', theme: 'lair', x0: 27, y0: 14, x1: 52, y1: 18 },
  { id: 9, name: 'Storm Pass', theme: 'storm', x0: 54, y0: 14, x1: 78, y1: 18 },
];

// Walls between regions sit on these columns and rows; each holds two passes.
export const DIVIDER_COLS = [26, 53];
export const DIVIDER_ROWS = [6, 13];

export const PLAYER = { hp: 28, strikeMin: 4, strikeMax: 6, strikeHit: 75, feintHit: 55, tonics: 3, flares: 1 };

export const QUEST_TYPES = ['relic', 'curse', 'beast'];
export const QUEST_TITLE = {
  relic: 'RECOVER THE RELIC',
  curse: 'BREAK THE CURSE',
  beast: 'DRIVE OUT THE BEAST',
};
export const QUEST_GOAL = {
  relic: 'Take the Sunstone Relic from the Old Shrine vault (Region 7), then walk home to Base Camp.',
  curse: 'Ring the Shrine Bell in the Old Shrine (Region 7) to break the curse, then walk home to Base Camp.',
  beast: 'Slay the Mountain Beast in its den (Region 8), then walk home to Base Camp.',
};
