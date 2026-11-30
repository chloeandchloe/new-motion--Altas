import { useEffect, useMemo, useState } from 'react';
import {
  BookmarkPlus,
  Check,
  Copy,
  History,
  Pause,
  Play,
  RotateCcw,
  Trash2,
  Wand2,
} from 'lucide-react';
import { PRESET_MOTIONS } from '../data/presets';
import {
  AspectRatio,
  PickedMotion,
  RemixRecipe,
  StyleCard,
  TargetTool,
} from '../types/atlas';
import { generateRemixPrompt, motionItemToPicked } from '../utils/atlasLogic';
import { copyTextToClipboard } from '../utils/storage';
import { MotionCanvas } from './MotionCanvas';

interface RemixStudioViewProps {
  styles: StyleCard[];
  activeStyleId: string;
  pickedMotions: PickedMotion[];
  recipes: RemixRecipe[];
  onSelectActiveStyle: (styleId: string) => void;
  onSaveRecipe: (recipe: RemixRecipe) => void;
  onDeleteRecipe: (recipeId: string) => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'warn') => void;
}

const ASPECT_RATIOS: AspectRatio[] = ['9:16', '16:9', '1:1'];
const TARGET_TOOLS: Array<{ value: TargetTool; label: string }> = [
  { value: 'ai-video', label: 'AI 视频提示词' },
  { value: 'remotion', label: 'Remotion 代码需求' },
  { value: 'storyboard', label: '分镜简报' },
];

export function RemixStudioView({
  styles,
  activeStyleId,
  pickedMotions,
  recipes,
  onSelectActiveStyle,
  onSaveRecipe,
  onDeleteRecipe,
  onNotify,
}: RemixStudioViewProps) {
  const [topic, setTopic] = useState('2026 旗舰硬件新品发布会开场包装');
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>('16:9');
  const [targetTool, setTargetTool] = useState<TargetTool>('ai-video');
  const [playing, setPlaying] = useState(true);
  const [activeMotionIdx, setActiveMotionIdx] = useState(0);
  const [generatedPrompt, setGeneratedPrompt] = useState('');
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  const activeStyle = useMemo(
    () => styles.find((s) => s.id === activeStyleId) || styles[0],
    [styles, activeStyleId]
  );

  const effectiveMotions = useMemo(() => {
    if (pickedMotions.length > 0) return pickedMotions;
    return [motionItemToPicked(PRESET_MOTIONS[0])];
  }, [pickedMotions]);

  useEffect(() => {
    if (activeMotionIdx >= effectiveMotions.length) {
      setActiveMotionIdx(0);
    }
  }, [effectiveMotions.length, activeMotionIdx]);

  const currentPreviewMotion = effectiveMotions[activeMotionIdx] || effectiveMotions[0];

  const handleSynthesize = () => {
    if (!activeStyle) return;
    const output = generateRemixPrompt({
      topic,
      aspectRatio,
      targetTool,
      style: activeStyle,
      motions: effectiveMotions,
    });
    setGeneratedPrompt(output);
    onNotify('已合成结构化提示词，可直接复制使用', 'success');
  };

  const handleCopyPrompt = async () => {
    const content =
      generatedPrompt ||
      (activeStyle
        ? generateRemixPrompt({
            topic,
            aspectRatio,
            targetTool,
            style: activeStyle,
            motions: effectiveMotions,
          })
        : '');
    if (!content) return;
    const ok = await copyTextToClipboard(content);
    if (ok) {
      setCopiedPrompt(true);
      onNotify('提示词已复制到剪贴板', 'success');
      window.setTimeout(() => setCopiedPrompt(false), 1500);
    }
  };

  const handleSaveCurrentRecipe = () => {
    if (!activeStyle) return;
    const promptText =
      generatedPrompt.trim() ||
      generateRemixPrompt({
        topic,
        aspectRatio,
        targetTool,
        style: activeStyle,
        motions: effectiveMotions,
      });

    if (!generatedPrompt.trim()) {
      setGeneratedPrompt(promptText);
    }

    const recipe: RemixRecipe = {
      id: `recipe-${Date.now()}`,
      createdAt: new Date().toISOString(),
      topic: topic.trim() || '未命名视频包装主题',
      aspectRatio,
      targetTool,
      styleId: activeStyle.id,
      styleHandle: activeStyle.handle,
      motions: effectiveMotions,
      prompt: promptText,
    };

    onSaveRecipe(recipe);
    onNotify('已保存到「我的配方历史」', 'success');
  };

  const handleRestoreRecipe = (r: RemixRecipe) => {
    setTopic(r.topic);
    setAspectRatio(r.aspectRatio);
    setTargetTool(r.targetTool);
    setGeneratedPrompt(r.prompt);
    if (styles.some((s) => s.id === r.styleId)) {
      onSelectActiveStyle(r.styleId);
    }
    onNotify(`已载入配方：${r.topic}`, 'info');
  };

  const frameBoxClass =
    aspectRatio === '9:16'
      ? 'mx-auto w-[230px] h-[360px]'
      : aspectRatio === '1:1'
      ? 'mx-auto w-[320px] h-[320px]'
      : 'w-full h-[300px]';

  if (!activeStyle) return null;

  return (
    <section aria-labelledby="remix-heading" className="space-y-6">
      {/* Header + Free Style Selector Dropdown */}
      <div className="flex flex-col gap-4 border-b border-[#242A36] pb-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="font-mono text-xs text-[#8A94A6]">
            04 · MOTION × STYLE REMIX STUDIO
          </p>
          <h1
            id="remix-heading"
            className="mt-1 text-2xl font-semibold tracking-tight text-[#E6EAF2]"
          >
            白模 × 风格混搭台
          </h1>
          <p className="mt-1 text-sm text-[#8A94A6]">
            实时叠加挑选的白模动效与任意个人/融合风格，一键输出可直接投入制作的结构化提示词与工程需求。
          </p>
        </div>

        {/* Free Style Switcher */}
        <div className="flex items-center gap-3 border border-[#2C3444] bg-[#141820] px-3.5 py-2">
          <label
            htmlFor="remix-style-select"
            className="whitespace-nowrap text-xs font-medium text-[#9BA6B8]"
          >
            自由选择风格
          </label>
          <select
            id="remix-style-select"
            value={activeStyle.id}
            onChange={(e) => onSelectActiveStyle(e.target.value)}
            className="min-w-[180px] border border-[#242A36] bg-[#0B0D10] px-3 py-1.5 text-xs font-medium text-[#38BDF8] focus:border-[#38BDF8] focus:outline-none"
          >
            {styles.map((s) => (
              <option key={s.id} value={s.id}>
                {s.handle}
                {s.fusedFrom ? ' (融合)' : ''}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
        {/* Left: Live Composite Canvas Stage */}
        <div className="flex flex-col justify-between border border-[#242A36] bg-[#141820] p-5 lg:col-span-6">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs text-[#9BA6B8]">
                <span className="font-semibold text-[#E6EAF2]">实时合成预览</span>
                <span className="mx-1.5 text-[#4B5567]">·</span>
                <span className="font-mono text-[#38BDF8]">{activeStyle.handle}</span>
                <span className="mx-1.5 text-[#4B5567]">·</span>
                <span className="font-mono text-[#F59E0B]">{aspectRatio}</span>
              </div>

              <button
                type="button"
                onClick={() => setPlaying((p) => !p)}
                aria-label={playing ? '暂停合成预览' : '播放合成预览'}
                className="inline-flex items-center gap-1.5 border border-[#242A36] bg-[#0E1117] px-2.5 py-1 text-xs text-[#CBD5E1] hover:border-[#F59E0B] focus-ring"
              >
                {playing ? (
                  <>
                    <Pause className="h-3 w-3" aria-hidden="true" />
                    <span>暂停</span>
                  </>
                ) : (
                  <>
                    <Play className="h-3 w-3" aria-hidden="true" />
                    <span>播放</span>
                  </>
                )}
              </button>
            </div>

            {/* Aspect-ratio responsive Canvas stage */}
            <div className="flex min-h-[372px] items-center justify-center border border-[#242A36] bg-[#090B0E] p-4">
              <div
                className={`overflow-hidden border border-[#2C3444] transition-all ${frameBoxClass}`}
              >
                <MotionCanvas
                  renderKey={currentPreviewMotion.renderKey}
                  styleCard={activeStyle}
                  customLabel={topic.trim().slice(0, 10) || currentPreviewMotion.nameEn}
                  playing={playing}
                  heightClass="h-full"
                  testId="remix-composite-canvas"
                />
              </div>
            </div>
          </div>

          {/* Picked Motions Switcher + Active Style Palette Summary */}
          <div className="mt-4 space-y-3 border-t border-[#242A36] pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-[#8A94A6]">
                当前参与混搭的动效（{pickedMotions.length > 0 ? `已选 ${pickedMotions.length} 个` : '默认演示 #M01'}）
              </span>
              <div className="flex flex-wrap gap-1.5">
                {effectiveMotions.map((m, idx) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setActiveMotionIdx(idx)}
                    className={`whitespace-nowrap border px-2.5 py-1 font-mono text-[11px] transition-colors focus-ring ${
                      idx === activeMotionIdx
                        ? 'border-[#F59E0B] bg-[#F59E0B]/15 text-[#FDE68A]'
                        : 'border-[#242A36] bg-[#0E1117] text-[#9BA6B8] hover:text-white'
                    }`}
                  >
                    {m.code} {m.nameZh}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 text-xs text-[#8A94A6]">
              <span className="truncate">{activeStyle.material}</span>
              <div className="flex shrink-0 items-center gap-1">
                {activeStyle.palette.map((c, idx) => (
                  <span
                    key={`rmx-c-${idx}`}
                    title={c}
                    className="h-3.5 w-3.5 border border-white/15"
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right: Parameters + Prompt Synthesis */}
        <div className="flex flex-col justify-between space-y-5 border border-[#242A36] bg-[#141820] p-5 lg:col-span-6">
          <div className="space-y-4">
            {/* Topic Input */}
            <div>
              <label
                htmlFor="remix-topic-input"
                className="mb-1.5 block text-xs font-medium text-[#CBD5E1]"
              >
                视频主题 / 包装内容
              </label>
              <input
                id="remix-topic-input"
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="例如：2026 年度产品发布会数据亮点开场"
                className="w-full border border-[#242A36] bg-[#0B0D10] px-3.5 py-2.5 text-sm text-[#E6EAF2] placeholder:text-[#566174] focus:border-[#F59E0B] focus:outline-none"
              />
            </div>

            {/* Aspect Ratio + Target Tool (stacked for zero label clipping) */}
            <div className="space-y-3.5">
              <div>
                <span className="mb-1.5 block text-xs font-medium text-[#CBD5E1]">
                  画幅比例
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {ASPECT_RATIOS.map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setAspectRatio(r)}
                      aria-pressed={aspectRatio === r}
                      className={`whitespace-nowrap border py-2 font-mono text-xs font-medium transition-colors focus-ring ${
                        aspectRatio === r
                          ? 'border-[#F59E0B] bg-[#F59E0B] text-[#0B0D10]'
                          : 'border-[#242A36] bg-[#0E1117] text-[#9BA6B8] hover:text-white'
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="mb-1.5 block text-xs font-medium text-[#CBD5E1]">
                  目标输出工具
                </span>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {TARGET_TOOLS.map((tool) => (
                    <button
                      key={tool.value}
                      type="button"
                      onClick={() => setTargetTool(tool.value)}
                      aria-pressed={targetTool === tool.value}
                      className={`whitespace-nowrap border px-3 py-2 text-xs font-medium transition-colors focus-ring ${
                        targetTool === tool.value
                          ? 'border-[#38BDF8] bg-[#38BDF8]/15 text-[#BAE6FD]'
                          : 'border-[#242A36] bg-[#0E1117] text-[#9BA6B8] hover:text-white'
                      }`}
                    >
                      {tool.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Synthesize Primary Action */}
            <button
              type="button"
              onClick={handleSynthesize}
              className="inline-flex w-full items-center justify-center gap-2 bg-[#F59E0B] px-5 py-2.5 text-xs font-semibold text-[#0B0D10] transition-colors hover:bg-[#FBBF24] focus-ring"
            >
              <Wand2 className="h-4 w-4" aria-hidden="true" />
              <span>一键合成结构化提示词</span>
            </button>

            {/* Generated Prompt Area */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="remix-prompt-output"
                  className="text-xs font-medium text-[#9BA6B8]"
                >
                  合成结果（支持二次微调后复制）
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyPrompt}
                    className="inline-flex items-center gap-1 border border-[#242A36] bg-[#0E1117] px-2.5 py-1 text-xs text-[#CBD5E1] hover:border-[#38BDF8] hover:text-white focus-ring"
                  >
                    {copiedPrompt ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#38BDF8]" aria-hidden="true" />
                        <span className="text-[#38BDF8]">已复制</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>复制提示词</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleSaveCurrentRecipe}
                    className="inline-flex items-center gap-1 border border-[#38BDF8]/50 bg-[#38BDF8]/10 px-2.5 py-1 text-xs font-medium text-[#7DD3FC] hover:bg-[#38BDF8]/20 focus-ring"
                  >
                    <BookmarkPlus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>存至配方历史</span>
                  </button>
                </div>
              </div>

              <textarea
                id="remix-prompt-output"
                rows={11}
                value={generatedPrompt}
                onChange={(e) => setGeneratedPrompt(e.target.value)}
                placeholder="点击上方「一键合成结构化提示词」，立即生成可直接复制到 Runway / Kling / Remotion / 分镜文档的完整指令…"
                className="w-full resize-y border border-[#242A36] bg-[#0B0D10] p-3.5 font-mono text-xs leading-relaxed text-[#E6EAF2] placeholder:text-[#566174] focus:border-[#38BDF8] focus:outline-none"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Saved Recipe History */}
      <div className="border border-[#242A36] bg-[#141820] p-5">
        <div className="flex items-center justify-between border-b border-[#242A36] pb-3.5">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-[#F59E0B]" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-[#E6EAF2]">
              我的配方历史 ({recipes.length})
            </h2>
          </div>
          <span className="text-xs text-[#6B768B]">自动保存于本地 localStorage</span>
        </div>

        {recipes.length === 0 ? (
          <p className="py-8 text-center text-xs text-[#6B768B]">
            暂无保存的混搭配方。合成提示词后点击「存至配方历史」即可归档复用。
          </p>
        ) : (
          <div className="mt-4 divide-y divide-[#242A36]">
            {recipes.map((recipe) => (
              <div
                key={recipe.id}
                className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-semibold text-[#E6EAF2]">{recipe.topic}</span>
                    <span className="text-[#4B5567]">·</span>
                    <span className="font-mono text-[#38BDF8]">{recipe.styleHandle}</span>
                    <span className="text-[#4B5567]">·</span>
                    <span className="font-mono text-[#F59E0B]">{recipe.aspectRatio}</span>
                    <span className="text-[#4B5567]">·</span>
                    <span className="text-[#8A94A6]">
                      {TARGET_TOOLS.find((t) => t.value === recipe.targetTool)?.label}
                    </span>
                  </div>
                  <p className="truncate font-mono text-[11px] text-[#6B768B]">
                    {recipe.motions.map((m) => `${m.code} ${m.nameZh}`).join(' / ')} ·{' '}
                    {new Date(recipe.createdAt).toLocaleString('zh-CN')}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleRestoreRecipe(recipe)}
                    className="inline-flex items-center gap-1 border border-[#242A36] px-2.5 py-1.5 text-xs text-[#CBD5E1] hover:border-[#38BDF8] hover:text-white focus-ring"
                  >
                    <RotateCcw className="h-3 w-3" aria-hidden="true" />
                    <span>载入</span>
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const ok = await copyTextToClipboard(recipe.prompt);
                      if (ok) onNotify('已复制历史配方提示词', 'success');
                    }}
                    className="inline-flex items-center gap-1 border border-[#242A36] px-2.5 py-1.5 text-xs text-[#CBD5E1] hover:border-[#F59E0B] hover:text-white focus-ring"
                  >
                    <Copy className="h-3 w-3" aria-hidden="true" />
                    <span>复制</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteRecipe(recipe.id)}
                    aria-label={`删除配方 ${recipe.topic}`}
                    className="p-1.5 text-[#6B768B] hover:text-rose-400 focus-ring"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
