import {
  AspectRatio,
  FusionConfig,
  ImportDetectionResult,
  MotionItem,
  OfficialMotionItem,
  PickedMotion,
  RemixRecipe,
  StyleCard,
  StyleLayoutType,
  StyleMaterialType,
  TargetTool,
  WireframeMotionCategory,
} from '../types/atlas';

const VALID_CATEGORIES: WireframeMotionCategory[] = [
  '文字排版',
  '镜头运镜',
  '信息图表',
  '转场衔接',
  'UI 动效',
];

export function normalizeHex(hex: string, fallback = '#F59E0B'): string {
  const cleaned = (hex || '').trim();
  if (/^#[0-9a-fA-F]{6}$/.test(cleaned)) {
    return cleaned.toUpperCase();
  }
  if (/^#[0-9a-fA-F]{3}$/.test(cleaned)) {
    const r = cleaned[1];
    const g = cleaned[2];
    const b = cleaned[3];
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  return fallback;
}

export function hexToRgb(hex: string): [number, number, number] {
  const norm = normalizeHex(hex, '#141820');
  const num = parseInt(norm.slice(1), 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

export function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

export function blendHexColors(hexA: string, hexB: string, ratio = 0.5): string {
  const [r1, g1, b1] = hexToRgb(hexA);
  const [r2, g2, b2] = hexToRgb(hexB);
  const t = Math.max(0, Math.min(1, ratio));
  return rgbToHex(r1 + (r2 - r1) * t, g1 + (g2 - g1) * t, b1 + (b2 - b1) * t);
}

export function parseOfficialCatalogTsv(tsvText: string): OfficialMotionItem[] {
  if (!tsvText || !tsvText.trim()) return [];
  const lines = tsvText
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((l) => l.trimEnd())
    .filter((l) => l.trim().length > 0);

  if (lines.length === 0) return [];

  const firstCols = lines[0].split('\t').map((c) => c.trim().toLowerCase());
  const hasHeader =
    firstCols[0] === 'id' ||
    (firstCols.includes('title') && firstCols.includes('category'));

  const startIndex = hasHeader ? 1 : 0;
  const items: OfficialMotionItem[] = [];

  for (let i = startIndex; i < lines.length; i++) {
    const cols = lines[i].split('\t');
    if (cols.length < 4) continue;
    const id = (cols[0] || `official-${i}`).trim();
    const pack = (cols[1] || 'core').trim();
    const category = (cols[2] || 'General').trim();
    const title = (cols[3] || id).trim();
    const tags = (cols[4] || '').trim();
    const summary = (cols[5] || '').trim();

    if (!id && !title) continue;
    items.push({ id, pack, category, title, tags, summary });
  }

  return items;
}

export function motionItemToPicked(item: MotionItem): PickedMotion {
  return {
    id: item.id,
    code: item.code,
    nameZh: item.nameZh,
    nameEn: item.nameEn,
    category: item.category,
    easing: item.easing,
    useCase: item.useCase,
    renderKey: item.renderKey,
    source: item.isCustom ? 'custom' : 'preset',
  };
}

export function officialMotionToPicked(item: OfficialMotionItem): PickedMotion {
  // Map official category heuristics to a representative wireframe render key
  const catLower = `${item.category} ${item.title} ${item.tags}`.toLowerCase();
  let renderKey = 'M01';
  if (catLower.includes('camera') || catLower.includes('zoom') || catLower.includes('pan') || catLower.includes('dolly')) {
    renderKey = 'C01';
  } else if (catLower.includes('chart') || catLower.includes('data') || catLower.includes('counter') || catLower.includes('graph')) {
    renderKey = 'D02';
  } else if (catLower.includes('transition') || catLower.includes('wipe') || catLower.includes('split')) {
    renderKey = 'T01';
  } else if (catLower.includes('ui') || catLower.includes('card') || catLower.includes('modal') || catLower.includes('list')) {
    renderKey = 'U02';
  } else if (catLower.includes('text') || catLower.includes('type') || catLower.includes('kinetic')) {
    renderKey = 'M02';
  }

  return {
    id: `official-${item.id}`,
    code: `#${item.id.slice(0, 8).toUpperCase()}`,
    nameZh: item.title,
    nameEn: item.title,
    category: item.category || item.pack,
    easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
    useCase: item.summary || item.tags || 'motion-prompt 官方词典条目',
    renderKey,
    source: 'official',
  };
}

export interface TogglePickResult {
  next: PickedMotion[];
  status: 'added' | 'removed' | 'limit-reached';
}

export function togglePickMotion(
  current: PickedMotion[],
  candidate: PickedMotion,
  maxCount = 3
): TogglePickResult {
  const exists = current.some((item) => item.id === candidate.id);
  if (exists) {
    return {
      next: current.filter((item) => item.id !== candidate.id),
      status: 'removed',
    };
  }
  if (current.length >= maxCount) {
    return {
      next: current,
      status: 'limit-reached',
    };
  }
  return {
    next: [...current, candidate],
    status: 'added',
  };
}

export function ensureStyleHandle(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  return trimmed.startsWith('@') ? trimmed : `@${trimmed}`;
}

export function fuseStyles(
  styleA: StyleCard,
  styleB: StyleCard,
  config: FusionConfig
): StyleCard {
  const palette: [string, string, string, string] =
    config.paletteChoice === 'A'
      ? [...styleA.palette]
      : config.paletteChoice === 'B'
      ? [...styleB.palette]
      : [
          blendHexColors(styleA.palette[0], styleB.palette[0], 0.5),
          blendHexColors(styleA.palette[1], styleB.palette[1], 0.5),
          blendHexColors(styleA.palette[2], styleB.palette[2], 0.5),
          blendHexColors(styleA.palette[3], styleB.palette[3], 0.5),
        ];

  const layoutSource = config.layoutChoice === 'A' ? styleA : styleB;
  const materialSource = config.materialChoice === 'A' ? styleA : styleB;

  const cleanHandle = ensureStyleHandle(config.newHandle);
  const personalElement = config.personalElement.trim();

  const mergedKeywords = Array.from(
    new Set([
      ...layoutSource.keywords.slice(0, 2),
      ...materialSource.keywords.slice(0, 2),
      ...(config.paletteChoice === 'blend' ? ['hybrid color grading'] : []),
      ...(personalElement ? [personalElement] : []),
    ])
  ).slice(0, 6);

  return {
    id: `style-fused-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    handle: cleanHandle || `@融合风格-${Date.now().toString().slice(-4)}`,
    nameEn: `${layoutSource.nameEn.split(' ')[0]} × ${materialSource.nameEn.split(' ')[0]} Lab`,
    palette,
    typography: layoutSource.typography,
    material: personalElement
      ? `${materialSource.material}；个人元素：${personalElement}`
      : materialSource.material,
    keywords: mergedKeywords,
    layoutType: layoutSource.layoutType,
    materialType: materialSource.materialType,
    personalNote: personalElement || undefined,
    isPreset: false,
    fusedFrom: [styleA.handle, styleB.handle],
    createdAt: new Date().toISOString(),
  };
}

function coerceLayoutType(val: unknown): StyleLayoutType {
  if (
    val === 'swiss' ||
    val === 'crt' ||
    val === 'apple-bento' ||
    val === 'pop-collage' ||
    val === 'custom'
  ) {
    return val;
  }
  return 'swiss';
}

function coerceMaterialType(val: unknown): StyleMaterialType {
  if (
    val === 'swiss-grid' ||
    val === 'crt-scanline' ||
    val === 'frosted-glass' ||
    val === 'halftone-pop' ||
    val === 'custom-matte'
  ) {
    return val;
  }
  return 'swiss-grid';
}

function coerceCategory(val: unknown): WireframeMotionCategory {
  if (typeof val === 'string' && VALID_CATEGORIES.includes(val as WireframeMotionCategory)) {
    return val as WireframeMotionCategory;
  }
  return '文字排版';
}

function normalizeStyleInput(raw: Record<string, unknown>, idx: number): StyleCard {
  const rawPalette = Array.isArray(raw.palette) ? raw.palette : [];
  const palette: [string, string, string, string] = [
    normalizeHex(String(rawPalette[0] ?? '#0B0D10'), '#0B0D10'),
    normalizeHex(String(rawPalette[1] ?? '#141820'), '#141820'),
    normalizeHex(String(rawPalette[2] ?? '#F59E0B'), '#F59E0B'),
    normalizeHex(String(rawPalette[3] ?? '#38BDF8'), '#38BDF8'),
  ];

  const handle = ensureStyleHandle(
    String(raw.handle || raw.name || raw.title || `导入风格_${idx + 1}`)
  );

  const keywords = Array.isArray(raw.keywords)
    ? raw.keywords.map((k) => String(k).trim()).filter(Boolean)
    : typeof raw.keywords === 'string'
    ? raw.keywords
        .split(/[,，/]/)
        .map((k) => k.trim())
        .filter(Boolean)
    : ['imported style'];

  return {
    id:
      typeof raw.id === 'string' && raw.id.trim()
        ? raw.id.trim()
        : `style-import-${Date.now()}-${idx}`,
    handle,
    nameEn: String(raw.nameEn || raw.enName || 'Imported Visual Style'),
    palette,
    typography: String(raw.typography || '自定义导入排版气质'),
    material: String(raw.material || '自定义导入光影与材质说明'),
    keywords: keywords.length > 0 ? keywords : ['custom style'],
    layoutType: coerceLayoutType(raw.layoutType),
    materialType: coerceMaterialType(raw.materialType),
    personalNote: typeof raw.personalNote === 'string' ? raw.personalNote : undefined,
    referenceImage: typeof raw.referenceImage === 'string' ? raw.referenceImage : undefined,
    isPreset: false,
    createdAt: new Date().toISOString(),
  };
}

function normalizeMotionInput(raw: Record<string, unknown>, idx: number): MotionItem {
  const code = String(raw.code || `#X${String(idx + 1).padStart(2, '0')}`);
  const renderKey = String(raw.renderKey || code.replace('#', '').toUpperCase() || 'M01');
  return {
    id:
      typeof raw.id === 'string' && raw.id.trim()
        ? raw.id.trim()
        : `motion-import-${Date.now()}-${idx}`,
    code: code.startsWith('#') ? code : `#${code}`,
    category: coerceCategory(raw.category),
    nameZh: String(raw.nameZh || raw.name || `导入动效 ${idx + 1}`),
    nameEn: String(raw.nameEn || raw.enName || 'Custom Motion Preset'),
    useCase: String(raw.useCase || raw.scene || '视频包装自定义动效词条'),
    easing: String(raw.easing || 'cubic-bezier(0.22, 1, 0.36, 1)'),
    duration: String(raw.duration || '0.60s'),
    renderKey,
    isCustom: true,
  };
}

function isStyleObject(obj: unknown): obj is Record<string, unknown> {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return false;
  const rec = obj as Record<string, unknown>;
  return typeof rec.handle === 'string' || Array.isArray(rec.palette);
}

function isMotionObject(obj: unknown): obj is Record<string, unknown> {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return false;
  const rec = obj as Record<string, unknown>;
  return typeof rec.nameZh === 'string';
}

export function detectAndParseJsonImport(rawJson: string): ImportDetectionResult {
  const trimmed = rawJson.trim();
  if (!trimmed) {
    return {
      ok: false,
      kind: 'unknown',
      styles: [],
      motions: [],
      recipes: [],
      summary: '',
      error: '请先粘贴 JSON 内容后再识别导入。',
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    return {
      ok: false,
      kind: 'unknown',
      styles: [],
      motions: [],
      recipes: [],
      summary: '',
      error: 'JSON 格式解析失败，请检查括号、引号或逗号是否完整。',
    };
  }

  // 1. Check Full Backup JSON object
  if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
    const rec = parsed as Record<string, unknown>;
    const hasBackupKeys =
      Array.isArray(rec.styles) ||
      Array.isArray(rec.customMotions) ||
      Array.isArray(rec.motions) ||
      Array.isArray(rec.recipes);

    if (hasBackupKeys) {
      const styles = Array.isArray(rec.styles)
        ? rec.styles.filter(isStyleObject).map((s, i) => normalizeStyleInput(s, i))
        : [];
      const motionList = Array.isArray(rec.customMotions)
        ? rec.customMotions
        : Array.isArray(rec.motions)
        ? rec.motions
        : [];
      const motions = motionList
        .filter(isMotionObject)
        .map((m, i) => normalizeMotionInput(m, i));
      const recipes = Array.isArray(rec.recipes) ? (rec.recipes as RemixRecipe[]) : [];

      if (styles.length === 0 && motions.length === 0 && recipes.length === 0) {
        return {
          ok: false,
          kind: 'backup',
          styles: [],
          motions: [],
          recipes: [],
          summary: '',
          error: '备份 JSON 中未包含有效的风格、动效或配方记录。',
        };
      }

      const parts: string[] = [];
      if (styles.length) parts.push(`${styles.length} 套风格`);
      if (motions.length) parts.push(`${motions.length} 条动效`);
      if (recipes.length) parts.push(`${recipes.length} 条配方历史`);

      return {
        ok: true,
        kind: 'backup',
        styles,
        motions,
        recipes,
        summary: `已识别为整库备份 JSON：包含 ${parts.join('、')}`,
      };
    }

    // Single style object
    if (isStyleObject(rec)) {
      const style = normalizeStyleInput(rec, 0);
      return {
        ok: true,
        kind: 'style',
        styles: [style],
        motions: [],
        recipes: [],
        summary: `已识别为个人风格 JSON：${style.handle}`,
      };
    }

    // Single motion object
    if (isMotionObject(rec)) {
      const motion = normalizeMotionInput(rec, 0);
      return {
        ok: true,
        kind: 'motion',
        styles: [],
        motions: [motion],
        recipes: [],
        summary: `已识别为白模动效 JSON：${motion.code} ${motion.nameZh}`,
      };
    }
  }

  // 2. Check Array of styles or motions (or mixed)
  if (Array.isArray(parsed)) {
    const styles = parsed.filter(isStyleObject).map((s, i) => normalizeStyleInput(s, i));
    const motions = parsed
      .filter((item) => !isStyleObject(item) && isMotionObject(item))
      .map((m, i) => normalizeMotionInput(m, i));

    if (styles.length > 0 && motions.length === 0) {
      return {
        ok: true,
        kind: 'style',
        styles,
        motions: [],
        recipes: [],
        summary: `已识别为风格列表 JSON：共 ${styles.length} 套风格`,
      };
    }

    if (motions.length > 0 && styles.length === 0) {
      return {
        ok: true,
        kind: 'motion',
        styles: [],
        motions,
        recipes: [],
        summary: `已识别为动效列表 JSON：共 ${motions.length} 条动效`,
      };
    }

    if (styles.length > 0 && motions.length > 0) {
      return {
        ok: true,
        kind: 'backup',
        styles,
        motions,
        recipes: [],
        summary: `已自动分拣混合数组：${styles.length} 套风格 + ${motions.length} 条动效`,
      };
    }
  }

  return {
    ok: false,
    kind: 'unknown',
    styles: [],
    motions: [],
    recipes: [],
    summary: '',
    error: '未能识别数据结构：风格 JSON 需包含 handle/palette 字段，动效 JSON 需包含 nameZh 字段，或粘贴整库备份 JSON。',
  };
}

export interface RemixPromptParams {
  topic: string;
  aspectRatio: AspectRatio;
  targetTool: TargetTool;
  style: StyleCard;
  motions: PickedMotion[];
}

export function generateRemixPrompt(params: RemixPromptParams): string {
  const { topic, aspectRatio, targetTool, style, motions } = params;
  const cleanTopic = topic.trim() || '未命名视频包装主题';
  const [bg, surface, primary, secondary] = style.palette;

  const ratioSpec =
    aspectRatio === '9:16'
      ? '9:16 竖屏 (1080×1920, 60fps)'
      : aspectRatio === '16:9'
      ? '16:9 横屏 (1920×1080, 60fps)'
      : '1:1 方形 (1080×1080, 60fps)';

  const motionLines =
    motions.length > 0
      ? motions
          .map(
            (m, i) =>
              `${i + 1}. ${m.code} ${m.nameZh} (${m.nameEn}) | 缓动: ${m.easing} | 意图: ${m.useCase}`
          )
          .join('\n')
      : '1. #M01 底部遮罩渐现 (Bottom Mask Reveal) | 缓动: cubic-bezier(0.16, 1, 0.3, 1)';

  if (targetTool === 'ai-video') {
    const motionEnList =
      motions.length > 0
        ? motions.map((m) => `${m.nameEn} (${m.easing})`).join(', ')
        : 'Bottom Mask Reveal';

    return [
      `【AI 视频生成提示词 · ${style.handle}】`,
      `主题：${cleanTopic}`,
      `画幅与规格：${ratioSpec}`,
      ``,
      `[English Prompt]`,
      `Motion graphics package for "${cleanTopic}", framed in ${aspectRatio} aspect ratio. Visual direction inspired by ${style.nameEn} (${style.keywords.join(', ')}). Color grading strictly locked to deep background ${bg}, structural surface ${surface}, primary highlight ${primary}, and secondary accent ${secondary}. Typography & layout: ${style.typography}. Surface & lighting texture: ${style.material}. Choreography featuring ${motionEnList}, crisp editorial timing, zero generic neon blur, broadcast-grade 60fps motion clarity.`,
      ``,
      `[中文视觉与动效约束]`,
      `- 视觉母版：${style.handle}（主色 ${primary} / 辅色 ${secondary} / 底色 ${bg}）`,
      `- 排版气质：${style.typography}`,
      `- 光影材质：${style.material}`,
      ...(style.personalNote ? [`- 个人特色补充：${style.personalNote}`] : []),
      `- 动作编排：`,
      motionLines,
    ].join('\n');
  }

  if (targetTool === 'remotion') {
    const width = aspectRatio === '9:16' ? 1080 : aspectRatio === '16:9' ? 1920 : 1080;
    const height = aspectRatio === '9:16' ? 1920 : aspectRatio === '16:9' ? 1080 : 1080;
    return [
      `# Remotion 工程实现需求规格书`,
      ``,
      `## 1. Composition 参数`,
      `- 主题：${cleanTopic}`,
      `- 分辨率：${width}x${height} (${aspectRatio}) @ 60fps，建议总时长 300 frames (5s)`,
      `- 风格标识：${style.handle} (${style.nameEn})`,
      ``,
      `## 2. Design Tokens (常量定义)`,
      `\`\`\`ts`,
      `export const THEME = {`,
      `  bg: '${bg}',`,
      `  surface: '${surface}',`,
      `  accentPrimary: '${primary}',`,
      `  accentSecondary: '${secondary}',`,
      `  layout: '${style.layoutType}',`,
      `  material: '${style.materialType}',`,
      `};`,
      `\`\`\``,
      ``,
      `## 3. 排版与材质图层要求`,
      `- 排版规范：${style.typography}`,
      `- 材质叠加：${style.material}`,
      ...(style.personalNote ? [`- 个人元素注入：${style.personalNote}`] : []),
      `- 关键词标签：${style.keywords.join(' / ')}`,
      ``,
      `## 4. Sequence 动效队列（使用 interpolate / spring 实现）`,
      motionLines,
      ``,
      `## 5. 交付要求`,
      `- 将每个白模动效封装为独立可复用 React 组件，通过 <Series> 或 <Sequence> 衔接；`,
      `- 缓动严格使用 Easing.bezier 对应上述贝塞尔参数，禁止生硬线性过渡。`,
    ].join('\n');
  }

  // storyboard
  return [
    `【视频包装分镜简报 · Storyboard Brief】`,
    `项目主题：${cleanTopic}`,
    `成片规格：${ratioSpec}`,
    `视觉锚点：${style.handle}（${style.nameEn}）`,
    `色板规范：底色 ${bg} · 卡片 ${surface} · 强调 ${primary} · 辅助 ${secondary}`,
    ``,
    `一、视觉基调与美术要求`,
    `- 排版气质：${style.typography}`,
    `- 光影材质：${style.material}`,
    ...(style.personalNote ? [`- 创作者专属印记：${style.personalNote}`] : []),
    `- 美术关键词：${style.keywords.join(' · ')}`,
    ``,
    `二、镜头与动效节拍拆解`,
    ...(motions.length > 0
      ? motions.map(
          (m, idx) =>
            `Shot 0${idx + 1} [${idx * 2}s - ${(idx + 1) * 2}s]：采用「${m.code} ${m.nameZh} / ${m.nameEn}」\n  · 节奏曲线：${m.easing}\n  · 镜头任务：围绕「${cleanTopic}」呈现${m.useCase}`
        )
      : [
          `Shot 01 [0s - 2s]：采用「#M01 底部遮罩渐现」完成主题主标题定版入场。`,
        ]),
    ``,
    `三、后期质检清单`,
    `- 确认安全区（Safe Area）留白符合 ${aspectRatio} 播放端裁切规范；`,
    `- 检查主色 ${primary} 仅用于核心视线引导点，保持整体画面呼吸感。`,
  ].join('\n');
}
