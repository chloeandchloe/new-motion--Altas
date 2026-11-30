export type ActiveTab = 'atlas' | 'styles' | 'fusion' | 'remix';

export type MotionCategory =
  | '全部'
  | '文字排版'
  | '镜头运镜'
  | '信息图表'
  | '转场衔接'
  | 'UI 动效';

export type WireframeMotionCategory = Exclude<MotionCategory, '全部'>;

export interface MotionItem {
  id: string;
  code: string; // e.g., #M01
  category: WireframeMotionCategory;
  nameZh: string;
  nameEn: string;
  useCase: string;
  easing: string;
  duration: string;
  renderKey: string;
  isCustom?: boolean;
}

export interface OfficialMotionItem {
  id: string;
  pack: string;
  category: string;
  title: string;
  tags: string;
  summary: string;
}

export interface PickedMotion {
  id: string;
  code: string;
  nameZh: string;
  nameEn: string;
  category: string;
  easing: string;
  useCase: string;
  renderKey: string;
  source: 'preset' | 'custom' | 'official';
}

export type StyleLayoutType = 'swiss' | 'crt' | 'apple-bento' | 'pop-collage' | 'custom';
export type StyleMaterialType = 'swiss-grid' | 'crt-scanline' | 'frosted-glass' | 'halftone-pop' | 'custom-matte';

export interface StyleCard {
  id: string;
  handle: string; // e.g., @极简瑞士编辑部
  nameEn: string;
  palette: [string, string, string, string]; // [bg, surface, primaryAccent, secondaryAccent]
  typography: string;
  material: string;
  keywords: string[];
  layoutType: StyleLayoutType;
  materialType: StyleMaterialType;
  personalNote?: string;
  referenceImage?: string; // compressed data URL
  isPreset?: boolean;
  fusedFrom?: [string, string];
  createdAt?: string;
}

export type PaletteGeneChoice = 'A' | 'B' | 'blend';
export type BinaryGeneChoice = 'A' | 'B';

export interface FusionConfig {
  parentAId: string;
  parentBId: string;
  paletteChoice: PaletteGeneChoice;
  layoutChoice: BinaryGeneChoice;
  materialChoice: BinaryGeneChoice;
  newHandle: string;
  personalElement: string;
}

export type AspectRatio = '9:16' | '16:9' | '1:1';
export type TargetTool = 'ai-video' | 'remotion' | 'storyboard';

export interface RemixRecipe {
  id: string;
  createdAt: string;
  topic: string;
  aspectRatio: AspectRatio;
  targetTool: TargetTool;
  styleId: string;
  styleHandle: string;
  motions: PickedMotion[];
  prompt: string;
}

export interface AtlasBackupPayload {
  version: number;
  exportedAt: string;
  styles: StyleCard[];
  customMotions: MotionItem[];
  recipes: RemixRecipe[];
  pickedMotions: PickedMotion[];
  activeStyleId: string;
}

export type ImportKind = 'style' | 'motion' | 'backup' | 'unknown';

export interface ImportDetectionResult {
  ok: boolean;
  kind: ImportKind;
  styles: StyleCard[];
  motions: MotionItem[];
  recipes: RemixRecipe[];
  summary: string;
  error?: string;
}
