export const SCHEMA_VERSION = 2;

export type MusicId = 'jingle' | 'silent' | 'waltz' | 'none';

export type CardState = {
  /** Tree tone id from src/scene/palettes.ts (particles, garland, ornaments). */
  tree: string;
  /** Aurora tone id from src/scene/palettes.ts (sky, ice, snow, handwriting). */
  aurora: string;
  /** Who the tree is for. */
  to: string;
  /** Who sent it. */
  from: string;
  /** The wish itself. */
  text: string;
  /**
   * Whether the card is delivered as a sealed letter. Off: the link plays the
   * tree straight away and neither the envelope nor the wish text is shown.
   */
  letter: boolean;
  music: MusicId;
  /** Creation time, used by the poster and for cache busting. */
  ts: number;
};

export const MUSIC_META: Array<{ id: MusicId; label: string; note: string }> = [
  { id: 'jingle', label: '铃儿响叮当', note: '经典、欢快' },
  { id: 'waltz', label: '雪夜圆舞曲', note: '温柔、慢板' },
  { id: 'silent', label: '平安夜', note: '安静、圣咏' },
  { id: 'none', label: '不播放', note: '只有画面' },
];

export const TEXT_LIMIT = {
  name: 16,
  message: 200,
};
