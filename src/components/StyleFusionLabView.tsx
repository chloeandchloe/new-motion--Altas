import { FormEvent, useMemo, useState } from 'react';
import { CheckCircle2, Dna, Sparkles } from 'lucide-react';
import {
  BinaryGeneChoice,
  PaletteGeneChoice,
  StyleCard,
} from '../types/atlas';
import { ensureStyleHandle, fuseStyles } from '../utils/atlasLogic';
import { MotionCanvas } from './MotionCanvas';
import { StyleVisualPlate } from './StyleVisualPlate';

interface StyleFusionLabViewProps {
  styles: StyleCard[];
  onSaveFusedStyle: (newStyle: StyleCard) => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'warn') => void;
}

const PREVIEW_MOTIONS = [
  { key: 'M01', label: '#M01 底部遮罩' },
  { key: 'D02', label: '#D02 柱状图生长' },
  { key: 'U02', label: '#U02 弹窗展开' },
  { key: 'C01', label: '#C01 缓慢推进' },
];

export function StyleFusionLabView({
  styles,
  onSaveFusedStyle,
  onNotify,
}: StyleFusionLabViewProps) {
  const [parentAId, setParentAId] = useState<string>(styles[0]?.id || '');
  const [parentBId, setParentBId] = useState<string>(
    styles[1]?.id || styles[0]?.id || ''
  );
  const [paletteChoice, setPaletteChoice] = useState<PaletteGeneChoice>('blend');
  const [layoutChoice, setLayoutChoice] = useState<BinaryGeneChoice>('A');
  const [materialChoice, setMaterialChoice] = useState<BinaryGeneChoice>('B');
  const [newHandle, setNewHandle] = useState('');
  const [personalElement, setPersonalElement] = useState('');
  const [previewMotionKey, setPreviewMotionKey] = useState('M01');
  const [validationError, setValidationError] = useState('');
  const [lastSavedHandle, setLastSavedHandle] = useState<string | null>(null);

  const styleA = useMemo(
    () => styles.find((s) => s.id === parentAId) || styles[0],
    [styles, parentAId]
  );
  const styleB = useMemo(
    () => styles.find((s) => s.id === parentBId) || styles[1] || styles[0],
    [styles, parentBId]
  );

  const fusedPreview = useMemo(() => {
    if (!styleA || !styleB) return null;
    return fuseStyles(styleA, styleB, {
      parentAId: styleA.id,
      parentBId: styleB.id,
      paletteChoice,
      layoutChoice,
      materialChoice,
      newHandle: newHandle.trim() || '@融合实验预览',
      personalElement,
    });
  }, [
    styleA,
    styleB,
    paletteChoice,
    layoutChoice,
    materialChoice,
    newHandle,
    personalElement,
  ]);

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    if (!styleA || !styleB) return;

    const cleanName = ensureStyleHandle(newHandle);
    if (!cleanName) {
      setValidationError('请为融合后的新风格输入名称（例如：@瑞士CRT实验）');
      return;
    }

    const created = fuseStyles(styleA, styleB, {
      parentAId: styleA.id,
      parentBId: styleB.id,
      paletteChoice,
      layoutChoice,
      materialChoice,
      newHandle: cleanName,
      personalElement,
    });

    onSaveFusedStyle(created);
    setLastSavedHandle(created.handle);
    setValidationError('');
    setNewHandle('');
    setPersonalElement('');
    onNotify(`新风格 ${created.handle} 已存入「个人风格画板」`, 'success');
  };

  if (!styleA || !styleB || !fusedPreview) {
    return null;
  }

  return (
    <section aria-labelledby="fusion-heading" className="space-y-6">
      {/* Header */}
      <div className="border-b border-[#242A36] pb-5">
        <p className="font-mono text-xs text-[#8A94A6]">
          03 · STYLE FUSION LABORATORY
        </p>
        <h1
          id="fusion-heading"
          className="mt-1 text-2xl font-semibold tracking-tight text-[#E6EAF2]"
        >
          风格融合实验室
        </h1>
        <p className="mt-1 text-sm text-[#8A94A6]">
          自由拆解并重组两套母本风格的「配色」「排版版式」「光影材质」，实时预览并沉淀为全新个人风格。
        </p>
      </div>

      {/* 2-column workspace */}
      <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
        {/* Left: Gene Controls Form */}
        <form
          onSubmit={handleSave}
          className="flex flex-col justify-between space-y-5 border border-[#242A36] bg-[#141820] p-5 lg:col-span-6"
        >
          <div className="space-y-5">
            {/* Parent A / B selection */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="fusion-parent-a"
                  className="mb-1.5 block font-mono text-xs text-[#F59E0B]"
                >
                  母本风格 A
                </label>
                <select
                  id="fusion-parent-a"
                  value={styleA.id}
                  onChange={(e) => setParentAId(e.target.value)}
                  className="w-full border border-[#242A36] bg-[#0B0D10] px-3 py-2.5 text-xs text-[#E6EAF2] focus:border-[#F59E0B] focus:outline-none"
                >
                  {styles.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.handle}
                    </option>
                  ))}
                </select>
                <div className="mt-2 flex gap-1">
                  {styleA.palette.map((c, idx) => (
                    <span
                      key={`a-${idx}`}
                      className="h-2.5 flex-1 border border-white/10"
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="fusion-parent-b"
                  className="mb-1.5 block font-mono text-xs text-[#38BDF8]"
                >
                  母本风格 B
                </label>
                <select
                  id="fusion-parent-b"
                  value={styleB.id}
                  onChange={(e) => setParentBId(e.target.value)}
                  className="w-full border border-[#242A36] bg-[#0B0D10] px-3 py-2.5 text-xs text-[#E6EAF2] focus:border-[#38BDF8] focus:outline-none"
                >
                  {styles.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.handle}
                    </option>
                  ))}
                </select>
                <div className="mt-2 flex gap-1">
                  {styleB.palette.map((c, idx) => (
                    <span
                      key={`b-${idx}`}
                      className="h-2.5 flex-1 border border-white/10"
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Gene Matrix */}
            <div className="space-y-4 border-t border-[#242A36] pt-4">
              {/* Palette Gene */}
              <div>
                <span className="mb-2 block text-xs font-medium text-[#CBD5E1]">
                  配色基因
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { value: 'A', label: '采用母本 A' },
                      { value: 'B', label: '采用母本 B' },
                      { value: 'blend', label: 'A + B 混色' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setPaletteChoice(opt.value)}
                      aria-pressed={paletteChoice === opt.value}
                      className={`whitespace-nowrap border px-3 py-2 text-xs font-medium transition-colors focus-ring ${
                        paletteChoice === opt.value
                          ? 'border-[#F59E0B] bg-[#F59E0B] text-[#0B0D10]'
                          : 'border-[#242A36] bg-[#0E1117] text-[#9BA6B8] hover:text-[#E6EAF2]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Layout Gene */}
              <div>
                <span className="mb-2 block text-xs font-medium text-[#CBD5E1]">
                  排版版式基因
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      { value: 'A', label: `A · ${styleA.handle}` },
                      { value: 'B', label: `B · ${styleB.handle}` },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setLayoutChoice(opt.value)}
                      aria-pressed={layoutChoice === opt.value}
                      className={`truncate border px-3 py-2 text-xs font-medium transition-colors focus-ring ${
                        layoutChoice === opt.value
                          ? 'border-[#38BDF8] bg-[#38BDF8]/15 text-[#BAE6FD]'
                          : 'border-[#242A36] bg-[#0E1117] text-[#9BA6B8] hover:text-[#E6EAF2]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Material Gene */}
              <div>
                <span className="mb-2 block text-xs font-medium text-[#CBD5E1]">
                  光影材质基因
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      { value: 'A', label: `A · ${styleA.handle}` },
                      { value: 'B', label: `B · ${styleB.handle}` },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setMaterialChoice(opt.value)}
                      aria-pressed={materialChoice === opt.value}
                      className={`truncate border px-3 py-2 text-xs font-medium transition-colors focus-ring ${
                        materialChoice === opt.value
                          ? 'border-[#38BDF8] bg-[#38BDF8]/15 text-[#BAE6FD]'
                          : 'border-[#242A36] bg-[#0E1117] text-[#9BA6B8] hover:text-[#E6EAF2]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* New Name & Personal Element */}
            <div className="space-y-3.5 border-t border-[#242A36] pt-4">
              <div>
                <label
                  htmlFor="fusion-new-name"
                  className="mb-1.5 block text-xs font-medium text-[#CBD5E1]"
                >
                  新风格名称 *
                </label>
                <input
                  id="fusion-new-name"
                  type="text"
                  value={newHandle}
                  onChange={(e) => {
                    setNewHandle(e.target.value);
                    if (validationError) setValidationError('');
                  }}
                  placeholder="例如：@瑞士霓虹简报（自动补全 @ 前缀）"
                  className="w-full border border-[#242A36] bg-[#0B0D10] px-3 py-2.5 text-xs text-[#E6EAF2] placeholder:text-[#566174] focus:border-[#F59E0B] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="fusion-personal-element"
                  className="mb-1.5 block text-xs font-medium text-[#CBD5E1]"
                >
                  个人元素补充（1 条专属印记）
                </label>
                <input
                  id="fusion-personal-element"
                  type="text"
                  value={personalElement}
                  onChange={(e) => setPersonalElement(e.target.value)}
                  placeholder="例如：左下角固定 24fps 时间码角标、转场前加 2 帧黑场闪烁"
                  className="w-full border border-[#242A36] bg-[#0B0D10] px-3 py-2.5 text-xs text-[#E6EAF2] placeholder:text-[#566174] focus:border-[#F59E0B] focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Feedback & Submit */}
          <div className="space-y-3 border-t border-[#242A36] pt-4">
            {validationError && (
              <p role="alert" className="text-xs text-rose-400">
                {validationError}
              </p>
            )}

            {lastSavedHandle && (
              <div
                data-testid="fusion-saved-banner"
                className="flex items-center gap-2 border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-200"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
                <span>
                  已成功生成并保存 <strong>{lastSavedHandle}</strong> 至「个人风格画板」，可继续调试新配方或随时前往画板/混搭台使用。
                </span>
              </div>
            )}

            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-2 bg-[#F59E0B] px-5 py-2.5 text-xs font-semibold text-[#0B0D10] transition-colors hover:bg-[#FBBF24] focus-ring"
            >
              <Dna className="h-4 w-4" aria-hidden="true" />
              <span>生成并保存为新风格</span>
            </button>
          </div>
        </form>

        {/* Right: Real-time Fused Visual Plate + Live Wireframe Motion Preview */}
        <div className="flex flex-col justify-between space-y-4 border border-[#242A36] bg-[#141820] p-5 lg:col-span-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-medium text-[#CBD5E1]">
                <Sparkles className="h-3.5 w-3.5 text-[#38BDF8]" aria-hidden="true" />
                <span>融合视觉样板实时预览</span>
              </div>
              <span className="font-mono text-[11px] text-[#7E899E]">
                {fusedPreview.handle}
              </span>
            </div>

            {/* Live Fused Plate */}
            <div className="border border-[#242A36]">
              <StyleVisualPlate style={fusedPreview} />
            </div>

            {/* Fused Palette Strip */}
            <div className="grid grid-cols-4 gap-2">
              {fusedPreview.palette.map((hex, i) => (
                <div
                  key={`fused-hex-${i}`}
                  className="flex items-center gap-2 border border-[#242A36] bg-[#0B0D10] px-2.5 py-1.5"
                >
                  <span
                    className="h-3.5 w-3.5 shrink-0 border border-white/15"
                    style={{ backgroundColor: hex }}
                  />
                  <span className="truncate font-mono text-[11px] text-[#CBD5E1]">
                    {hex}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Live Wireframe Motion Preview Styled with Fused Genes */}
          <div className="space-y-2.5 border-t border-[#242A36] pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#CBD5E1]">
                融合材质 × 白模动效联动预览
              </span>
              <div className="flex items-center gap-1">
                {PREVIEW_MOTIONS.map((m) => (
                  <button
                    key={m.key}
                    type="button"
                    onClick={() => setPreviewMotionKey(m.key)}
                    className={`whitespace-nowrap px-2 py-1 font-mono text-[11px] transition-colors focus-ring ${
                      previewMotionKey === m.key
                        ? 'bg-[#242A36] text-[#F59E0B]'
                        : 'text-[#7E899E] hover:text-[#E6EAF2]'
                    }`}
                  >
                    {m.key}
                  </button>
                ))}
              </div>
            </div>

            <div className="border border-[#242A36] bg-[#0B0D10]">
              <MotionCanvas
                renderKey={previewMotionKey}
                styleCard={fusedPreview}
                customLabel={fusedPreview.handle.replace('@', '')}
                heightClass="h-44"
                testId="fusion-live-canvas"
              />
            </div>

            <p className="text-xs leading-relaxed text-[#8A94A6]">
              材质合成说明：{fusedPreview.material}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
