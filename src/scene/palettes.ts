/**
 * Colouring the gift is the first knob the card exposes. A palette only changes
 * light: the aurora's hue chemistry, the particles' three-tone shading, the
 * starlight silvering on the ice and the handwriting. Layout and choreography
 * stay identical, so switching colour is instant and can never break the scene.
 */
export type AuroraRecipe = {
  /** Hue (degrees) applied to the six aurora curtains, in authored order. */
  hues: number[];
  saturation?: number;
  lightness?: number;
  /** Hue offset of the cold counter-tone inside each curtain. */
  highShift?: number;
};

export type Palette = {
  id: string;
  label: string;
  note: string;
  /** CSS gradient used by swatches and accents. */
  swatch: string;
  accent: string;
  /** Tree particles: base dust, rim silver, core white, warm sparkle. */
  tree: {
    dust: string;
    silver: string;
    white: string;
    champagne: string;
    festiveRed: string;
    festiveGold: string;
  };
  aurora: AuroraRecipe | null;
  snow: string;
  crystal: string;
  greeting: [string, string, string];
  greetingEdge: string;
  greetingGlow: string;
  tint: { sky: string; ice: string };
};

export const PALETTES: Palette[] = [
  {
    id: 'aurora',
    label: '极光',
    note: '原始配色的极夜：青绿极光、银白粒子、冷冰湖面。',
    swatch: 'linear-gradient(135deg, #2ad6a0, #3f7ee0 55%, #8f6bf0)',
    accent: '#5fe3c0',
    tree: {
      dust: '#7dabdd',
      silver: '#d6edff',
      white: '#fafcff',
      champagne: '#ffdba8',
      festiveRed: '#ff3649',
      festiveGold: '#ffbf4f',
    },
    aurora: null,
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
    note: '玫瑰金与洋红极光，适合写给心里那个人。',
    swatch: 'linear-gradient(135deg, #ffb0c4, #f0548a 55%, #8d2f6b)',
    accent: '#ff9fba',
    tree: {
      dust: '#c07f92',
      silver: '#f6d2d6',
      white: '#fff4f1',
      champagne: '#ffd9b8',
      festiveRed: '#ff4d63',
      festiveGold: '#ffc98a',
    },
    aurora: { hues: [338, 316, 350, 330, 305, 345], saturation: 1.05, lightness: 1.02, highShift: 16 },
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
    tree: {
      dust: '#6f9fc4',
      silver: '#dcf3ff',
      white: '#f7fdff',
      champagne: '#ffe7c9',
      festiveRed: '#ff5b6e',
      festiveGold: '#ffd88a',
    },
    aurora: { hues: [196, 212, 188, 205, 220, 178], saturation: .96, lightness: 1.03, highShift: 14 },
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
    note: '墨绿与琥珀，最像童年记忆里的那棵真树。',
    swatch: 'linear-gradient(135deg, #cfe9b8, #4f9a63 55%, #1c4030)',
    accent: '#9bd88a',
    tree: {
      dust: '#7fae87',
      silver: '#e8f7e2',
      white: '#fbfff6',
      champagne: '#ffe2ac',
      festiveRed: '#ff6a4d',
      festiveGold: '#ffd166',
    },
    aurora: { hues: [150, 128, 168, 142, 112, 160], saturation: .98, lightness: .97, highShift: -26 },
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
    note: '紫罗兰与蓝紫极光，安静的深冬午夜。',
    swatch: 'linear-gradient(135deg, #e2d4ff, #8f6bf0 55%, #3a2260)',
    accent: '#bda6ff',
    tree: {
      dust: '#9a8ad0',
      silver: '#ece4ff',
      white: '#fbf8ff',
      champagne: '#ffdcae',
      festiveRed: '#ff5fa2',
      festiveGold: '#ffd27a',
    },
    aurora: { hues: [276, 292, 258, 268, 300, 250], saturation: 1.06, lightness: 1.0, highShift: 18 },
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
    note: '近乎无彩的金白，极简、克制、像老式贺卡。',
    swatch: 'linear-gradient(135deg, #fffdf8, #e6dcc6 55%, #8a7f6b)',
    accent: '#f0e2c4',
    tree: {
      dust: '#a8a29a',
      silver: '#f6f1e6',
      white: '#fffdf8',
      champagne: '#ffe6b8',
      festiveRed: '#ff8a6b',
      festiveGold: '#ffcf7a',
    },
    aurora: { hues: [40, 46, 30, 44, 36, 52], saturation: .52, lightness: 1.16, highShift: -24 },
    snow: '#fbf6ea',
    crystal: '#f3ecdd',
    greeting: ['#fffdf7', '#f8f2e6', '#dccfb8'],
    greetingEdge: 'rgba(255,246,226,.7)',
    greetingGlow: 'rgba(255,226,170,.3)',
    tint: { sky: '#1c1a17', ice: '#12100e' },
  },
];

export const PALETTE_IDS = PALETTES.map((palette) => palette.id);

export function findPalette(id: string | undefined): Palette {
  return PALETTES.find((palette) => palette.id === id) ?? PALETTES[0];
}
