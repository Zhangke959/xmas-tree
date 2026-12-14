/**
 * Two independent knobs, because "which colour is my tree" and "which sky is it
 * standing under" are different questions: a silver tree under a rose aurora is
 * a perfectly good card. Both only change light — layout and choreography stay
 * identical, so switching either one is instant and can never break the scene.
 *
 * `Look` = one tree tone + one aurora tone; that pair is what a card stores and
 * what a share link carries.
 */
export type AuroraRecipe = {
  /** Hue (degrees) applied to the six aurora curtains, in authored order. */
  hues: number[];
  saturation?: number;
  lightness?: number;
  /** Hue offset of the cold counter-tone inside each curtain. */
  highShift?: number;
};

export type TreeTone = {
  id: string;
  label: string;
  note: string;
  /** CSS gradient for the swatch chip. */
  swatch: string;
  /** Base dust, rim silver, core white, warm sparkle, festive accents. */
  dust: string;
  silver: string;
  white: string;
  champagne: string;
  festiveRed: string;
  festiveGold: string;
};

export type AuroraTone = {
  id: string;
  label: string;
  note: string;
  swatch: string;
  accent: string;
  /** `null` keeps the authored (green) curtains untouched. */
  recipe: AuroraRecipe | null;
  snow: string;
  crystal: string;
  /** Handwriting colour ramp, dark edge, halo. */
  greeting: [string, string, string];
  greetingEdge: string;
  greetingGlow: string;
  /** Colourised over the painted sky/ice. */
  tint: { sky: string; ice: string };
};

export type Look = { tree: TreeTone; aurora: AuroraTone };

export const TREE_TONES: TreeTone[] = [
  {
    id: 'silver',
    label: '银白',
    note: '霜一样的冷银，最接近原片。',
    swatch: 'linear-gradient(135deg, #fafcff, #d6edff 55%, #7dabdd)',
    dust: '#7dabdd',
    silver: '#d6edff',
    white: '#fafcff',
    champagne: '#ffdba8',
    festiveRed: '#ff3649',
    festiveGold: '#ffbf4f',
  },
  {
    id: 'rose',
    label: '玫瑰金',
    note: '烛光烤过的粉铜：粉多、铜少。',
    swatch: 'linear-gradient(135deg, #ffeef5, #ff9dc0 55%, #e2568c)',
    dust: '#ff5c96',
    silver: '#ffa8c8',
    white: '#ffe9f1',
    champagne: '#ffc6ae',
    festiveRed: '#ff2f5c',
    festiveGold: '#ffc07a',
  },
  {
    id: 'ice',
    label: '冰蓝',
    note: '更深一档的钴蓝，像深海透上来的光。',
    swatch: 'linear-gradient(135deg, #eaf6ff, #8ec8f6 55%, #2f6ea8)',
    dust: '#2f8bea',
    silver: '#9ec9f5',
    white: '#eef8ff',
    champagne: '#ffdfb8',
    festiveRed: '#ff5b6e',
    festiveGold: '#ffd27a',
  },
  {
    id: 'forest',
    label: '松绿',
    note: '树针叶本身的绿，配红球最像真树。',
    swatch: 'linear-gradient(135deg, #fbfff6, #e8f7e2 55%, #7fae87)',
    dust: '#6cb37f',
    silver: '#e0f7d8',
    white: '#f8fff2',
    champagne: '#ffe2ac',
    festiveRed: '#ff6a4d',
    festiveGold: '#ffd166',
  },
  {
    id: 'violet',
    label: '紫水晶',
    note: '更饱和的蓝紫水晶，夜里最迷幻。',
    swatch: 'linear-gradient(135deg, #f4ecff, #c6a4ff 55%, #8a4cff)',
    dust: '#8a4cff',
    silver: '#c6a4ff',
    white: '#f0e6ff',
    champagne: '#d9b4ff',
    festiveRed: '#ff5ccc',
    festiveGold: '#e0b8ff',
  },
  {
    id: 'platinum',
    label: '白金',
    note: '香槟金：暖白底子上的一层金。',
    swatch: 'linear-gradient(135deg, #fffbea, #ffd98d 55%, #d9a13f)',
    dust: '#e3b258',
    silver: '#ffd98d',
    white: '#fff3cf',
    champagne: '#ffc85c',
    festiveRed: '#e0902f',
    festiveGold: '#ffbf3f',
  },
];

export const AURORA_TONES: AuroraTone[] = [
  {
    id: 'aurora',
    label: '极光',
    note: '原始配色的极夜：青绿帘幕、深蓝冰湖。',
    swatch: 'linear-gradient(135deg, #2ad6a0, #3f7ee0 55%, #8f6bf0)',
    accent: '#5fe3c0',
    recipe: null,
    snow: '#d7ebf9',
    crystal: '#d5e7f5',
    greeting: ['#f4f9ff', '#edf3fa', '#cedeea'],
    greetingEdge: 'rgba(221,237,251,.72)',
    greetingGlow: 'rgba(152,202,245,.36)',
    tint: { sky: '#16273d', ice: '#0d1c2e' },
  },
  {
    id: 'rose',
    label: '玫瑰',
    note: '玫瑰金与洋红的帘幕，适合写给心里那个人。',
    swatch: 'linear-gradient(135deg, #ffb0c4, #f0548a 55%, #8d2f6b)',
    accent: '#ff9fba',
    recipe: { hues: [338, 316, 350, 330, 305, 345], saturation: 1.05, lightness: 1.02, highShift: 16 },
    snow: '#f9e2e8',
    crystal: '#f2d3dc',
    greeting: ['#fff3f5', '#f8dfe4', '#dfb8c3'],
    greetingEdge: 'rgba(255,214,224,.7)',
    greetingGlow: 'rgba(255,150,190,.34)',
    tint: { sky: '#2a1226', ice: '#1a0d1c' },
  },
  {
    id: 'ice',
    label: '冰蓝',
    note: '冷冽的挪威蓝，像冬夜海面上的极光。',
    swatch: 'linear-gradient(135deg, #bfe9ff, #58a8e8 55%, #235a8f)',
    accent: '#8fd3ff',
    recipe: { hues: [196, 212, 188, 205, 220, 178], saturation: .96, lightness: 1.03, highShift: 14 },
    snow: '#e3f5ff',
    crystal: '#cfe9f8',
    greeting: ['#f2fbff', '#e6f5ff', '#c3e2f3'],
    greetingEdge: 'rgba(214,240,255,.72)',
    greetingGlow: 'rgba(130,200,255,.34)',
    tint: { sky: '#0d2233', ice: '#08192a' },
  },
  {
    id: 'forest',
    label: '松林',
    note: '墨绿与琥珀，像童年记忆里的那棵真树下的夜。',
    swatch: 'linear-gradient(135deg, #cfe9b8, #4f9a63 55%, #1c4030)',
    accent: '#9bd88a',
    recipe: { hues: [150, 128, 168, 142, 112, 160], saturation: .98, lightness: .97, highShift: -26 },
    snow: '#eaf7e8',
    crystal: '#d9efdd',
    greeting: ['#f7fff3', '#eaf8e6', '#c9e2cd'],
    greetingEdge: 'rgba(216,240,214,.7)',
    greetingGlow: 'rgba(168,222,168,.32)',
    tint: { sky: '#0f2418', ice: '#0a1a13' },
  },
  {
    id: 'violet',
    label: '紫夜',
    note: '紫罗兰与蓝紫帘幕，安静的深冬午夜。',
    swatch: 'linear-gradient(135deg, #e2d4ff, #8f6bf0 55%, #3a2260)',
    accent: '#bda6ff',
    recipe: { hues: [276, 292, 258, 268, 300, 250], saturation: 1.05, lightness: 1.0, highShift: 18 },
    snow: '#efe7ff',
    crystal: '#e0d4fb',
    greeting: ['#f8f4ff', '#efe8ff', '#d3c5ee'],
    greetingEdge: 'rgba(226,214,255,.7)',
    greetingGlow: 'rgba(180,150,255,.34)',
    tint: { sky: '#1b1230', ice: '#100a20' },
  },
  {
    id: 'platinum',
    label: '白金',
    note: '几乎只留亮度变化的暖白极光，极简、克制。',
    swatch: 'linear-gradient(135deg, #fffdf8, #e6dcc6 55%, #8a7f6b)',
    accent: '#f0e2c4',
    recipe: { hues: [40, 46, 30, 44, 36, 52], saturation: .52, lightness: 1.16, highShift: -24 },
    snow: '#fbf6ea',
    crystal: '#f3ecdd',
    greeting: ['#fffdf7', '#f8f2e6', '#dccfb8'],
    greetingEdge: 'rgba(255,246,226,.7)',
    greetingGlow: 'rgba(255,226,170,.3)',
    tint: { sky: '#1c1a17', ice: '#12100e' },
  },
];

export const TREE_TONE_IDS = TREE_TONES.map((tone) => tone.id);
export const AURORA_TONE_IDS = AURORA_TONES.map((tone) => tone.id);

export function findTreeTone(id: string | undefined): TreeTone {
  return TREE_TONES.find((tone) => tone.id === id) ?? TREE_TONES[0];
}

export function findAuroraTone(id: string | undefined): AuroraTone {
  return AURORA_TONES.find((tone) => tone.id === id) ?? AURORA_TONES[0];
}

export function findLook(treeId: string | undefined, auroraId: string | undefined): Look {
  return { tree: findTreeTone(treeId), aurora: findAuroraTone(auroraId) };
}

/** Old single-palette links carry one id for both dimensions. */
export const LEGACY_PALETTE_IDS = ['aurora', 'rose', 'ice', 'forest', 'violet', 'platinum'] as const;

export function looksFromLegacyPalette(id: string | undefined): { tree: string; aurora: string } {
  const key = LEGACY_PALETTE_IDS.includes(id as (typeof LEGACY_PALETTE_IDS)[number]) ? (id as string) : 'aurora';
  return { tree: key === 'aurora' ? 'silver' : key, aurora: key };
}
