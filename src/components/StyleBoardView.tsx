import { ChangeEvent, FormEvent, useState } from 'react';
import { Check, ImagePlus, Plus, Trash2, X } from 'lucide-react';
import {
  StyleCard,
  StyleLayoutType,
  StyleMaterialType,
} from '../types/atlas';
import { ensureStyleHandle } from '../utils/atlasLogic';
import { compressImageToDataUrl, copyTextToClipboard } from '../utils/storage';
import { StyleVisualPlate } from './StyleVisualPlate';

interface StyleBoardViewProps {
  styles: StyleCard[];
  activeStyleId: string;
  onSelectActiveStyle: (styleId: string) => void;
  onAddStyle: (style: StyleCard) => void;
  onDeleteStyle: (styleId: string) => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'warn') => void;
}

const DEFAULT_FORM = {
  handle: '',
  nameEn: '',
  palette: ['#0B0D10', '#141820', '#F59E0B', '#38BDF8'] as [
    string,
    string,
    string,
    string,
  ],
  typography: '无衬线现代排版，高对比主标题配合等宽角标',
  material: '哑光微颗粒底面、1px 精细分割线与克制高光',
  keywords: 'editorial dark, crisp grid, matte texture',
  layoutType: 'swiss' as StyleLayoutType,
  materialType: 'swiss-grid' as StyleMaterialType,
  referenceImage: undefined as string | undefined,
};

export function StyleBoardView({
  styles,
  activeStyleId,
  onSelectActiveStyle,
  onAddStyle,
  onDeleteStyle,
  onNotify,
}: StyleBoardViewProps) {
  const [copiedHexKey, setCopiedHexKey] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState(DEFAULT_FORM);
  const [formError, setFormError] = useState('');
  const [uploadingImg, setUploadingImg] = useState(false);

  const handleCopyHex = async (key: string, hex: string) => {
    const ok = await copyTextToClipboard(hex);
    if (ok) {
      setCopiedHexKey(key);
      onNotify(`已复制色值 ${hex}`, 'success');
      window.setTimeout(() => {
        setCopiedHexKey((prev) => (prev === key ? null : prev));
      }, 1400);
    }
  };

  const handleImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImg(true);
    setFormError('');
    try {
      const compressed = await compressImageToDataUrl(file, 640, 0.72);
      setForm((prev) => ({ ...prev, referenceImage: compressed }));
      onNotify('参考图已自动压缩并载入预览', 'success');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : '图片处理失败');
    } finally {
      setUploadingImg(false);
    }
  };

  const handleCreateSubmit = (e: FormEvent) => {
    e.preventDefault();
    const handle = ensureStyleHandle(form.handle);
    if (!handle) {
      setFormError('请输入风格名称（例如：@赛博工业简报）');
      return;
    }
    const keywords = form.keywords
      .split(/[,，/]/)
      .map((k) => k.trim())
      .filter(Boolean);

    const newStyle: StyleCard = {
      id: `style-custom-${Date.now()}`,
      handle,
      nameEn: form.nameEn.trim() || 'Custom Studio Style',
      palette: [...form.palette] as [string, string, string, string],
      typography: form.typography.trim() || '自定义排版气质',
      material: form.material.trim() || '自定义光影材质',
      keywords: keywords.length > 0 ? keywords : ['custom style'],
      layoutType: form.layoutType,
      materialType: form.materialType,
      referenceImage: form.referenceImage,
      isPreset: false,
      createdAt: new Date().toISOString(),
    };

    onAddStyle(newStyle);
    setForm(DEFAULT_FORM);
    setFormError('');
    setCreateOpen(false);
    onNotify(`已创建新风格 ${newStyle.handle}`, 'success');
  };

  const previewStyle: StyleCard = {
    id: 'preview-new-style',
    handle: ensureStyleHandle(form.handle) || '@新风格预览',
    nameEn: form.nameEn.trim() || 'Custom Style Preview',
    palette: form.palette,
    typography: form.typography,
    material: form.material,
    keywords: [],
    layoutType: form.layoutType,
    materialType: form.materialType,
    referenceImage: form.referenceImage,
  };

  return (
    <section aria-labelledby="styles-heading" className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-[#242A36] pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-xs text-[#8A94A6]">
            02 · PERSONAL STYLE BOARD
          </p>
          <h1
            id="styles-heading"
            className="mt-1 text-2xl font-semibold tracking-tight text-[#E6EAF2]"
          >
            个人风格画板
          </h1>
          <p className="mt-1 text-sm text-[#8A94A6]">
            沉淀个人常用的排版秩序、光影材质与色板锚点，支持手动新建（自动压缩参考图）或右上角一键导入 JSON。
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center gap-1.5 self-start whitespace-nowrap bg-[#F59E0B] px-4 py-2 text-xs font-semibold text-[#0B0D10] transition-colors hover:bg-[#FBBF24] sm:self-auto focus-ring"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>手动新建风格</span>
        </button>
      </div>

      {/* Style Cards Grid */}
      <div
        data-testid="style-board-grid"
        className="grid grid-cols-1 gap-5 md:grid-cols-2"
      >
        {styles.map((style) => {
          const isActive = style.id === activeStyleId;
          return (
            <article
              key={style.id}
              data-testid={`style-card-${style.id}`}
              className={`flex flex-col border bg-[#141820] transition-colors ${
                isActive ? 'border-[#38BDF8]' : 'border-[#242A36] hover:border-[#364052]'
              }`}
            >
              {/* Authentic CSS/SVG Visual Swatch Plate */}
              <StyleVisualPlate style={style} />

              {/* Details */}
              <div className="flex flex-1 flex-col justify-between p-5">
                <div className="space-y-4">
                  {/* Title & Origin */}
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="text-base font-semibold text-[#E6EAF2]">
                        {style.handle}
                      </h2>
                      <p className="mt-0.5 font-mono text-xs text-[#7E899E]">
                        {style.nameEn}
                        {style.fusedFrom && (
                          <span className="text-[#38BDF8]">
                            {' '}
                            · 融合自 {style.fusedFrom[0]} × {style.fusedFrom[1]}
                          </span>
                        )}
                      </p>
                    </div>

                    {!style.isPreset && (
                      <button
                        type="button"
                        onClick={() => onDeleteStyle(style.id)}
                        aria-label={`删除风格 ${style.handle}`}
                        className="p-1.5 text-[#6B768B] transition-colors hover:text-rose-400 focus-ring"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>

                  {/* 4 Clickable HEX Swatches */}
                  <div className="grid grid-cols-4 gap-2">
                    {style.palette.map((hex, idx) => {
                      const key = `${style.id}-${idx}`;
                      const copied = copiedHexKey === key;
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => handleCopyHex(key, hex)}
                          aria-label={`复制色值 ${hex}`}
                          className="group flex items-center gap-2 border border-[#242A36] bg-[#0E1117] px-2.5 py-2 text-left transition-colors hover:border-[#F59E0B] focus-ring"
                        >
                          <span
                            className="h-4 w-4 shrink-0 border border-white/15"
                            style={{ backgroundColor: hex }}
                            aria-hidden="true"
                          />
                          <span className="truncate font-mono text-[11px] text-[#CBD5E1] group-hover:text-white">
                            {copied ? '已复制' : hex}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Editorial Spec List */}
                  <dl className="space-y-2 border-t border-[#242A36] pt-3.5 text-xs">
                    <div className="grid grid-cols-12 gap-2">
                      <dt className="col-span-3 text-[#6B768B]">排版气质</dt>
                      <dd className="col-span-9 leading-relaxed text-[#CBD5E1]">
                        {style.typography}
                      </dd>
                    </div>
                    <div className="grid grid-cols-12 gap-2">
                      <dt className="col-span-3 text-[#6B768B]">光影材质</dt>
                      <dd className="col-span-9 leading-relaxed text-[#CBD5E1]">
                        {style.material}
                      </dd>
                    </div>
                    <div className="grid grid-cols-12 gap-2">
                      <dt className="col-span-3 text-[#6B768B]">英文关键词</dt>
                      <dd className="col-span-9 font-mono text-[11px] leading-relaxed text-[#8A94A6]">
                        {style.keywords.join(' · ')}
                      </dd>
                    </div>
                  </dl>
                </div>

                {/* Action Footer */}
                <div className="mt-5 flex items-center justify-between border-t border-[#242A36] pt-4">
                  <span className="font-mono text-[11px] text-[#6B768B]">
                    {isActive ? '当前已设为混搭母版' : '点击应用至混搭台'}
                  </span>
                  <button
                    type="button"
                    onClick={() => onSelectActiveStyle(style.id)}
                    aria-pressed={isActive}
                    className={`inline-flex items-center gap-1.5 whitespace-nowrap px-4 py-2 text-xs font-semibold transition-colors focus-ring ${
                      isActive
                        ? 'bg-[#38BDF8] text-[#0B0D10]'
                        : 'border border-[#2C3444] bg-[#1A202C] text-[#E6EAF2] hover:border-[#38BDF8]'
                    }`}
                  >
                    {isActive && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                    <span>{isActive ? '当前混搭风格' : '设为混搭风格'}</span>
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Create Custom Style Modal */}
      {createOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-style-title"
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/75 p-4 backdrop-blur-sm"
        >
          <div className="my-8 w-full max-w-2xl border border-[#2C3444] bg-[#141820] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#242A36] px-6 py-4">
              <h2 id="create-style-title" className="text-base font-semibold text-[#E6EAF2]">
                手动新建个人风格
              </h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                aria-label="关闭新建风格弹窗"
                className="p-1 text-[#8A94A6] hover:text-white focus-ring"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="space-y-4 px-6 py-5">
              {/* Live visual plate preview */}
              <div className="border border-[#242A36]">
                <StyleVisualPlate style={previewStyle} compact />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="new-style-handle"
                    className="mb-1.5 block text-xs font-medium text-[#CBD5E1]"
                  >
                    风格名称 *
                  </label>
                  <input
                    id="new-style-handle"
                    type="text"
                    value={form.handle}
                    onChange={(e) => setForm({ ...form, handle: e.target.value })}
                    placeholder="例如：@胶片暗房纪实"
                    className="w-full border border-[#242A36] bg-[#0B0D10] px-3 py-2 text-xs text-[#E6EAF2] focus:border-[#F59E0B] focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="new-style-en"
                    className="mb-1.5 block text-xs font-medium text-[#CBD5E1]"
                  >
                    英文标识
                  </label>
                  <input
                    id="new-style-en"
                    type="text"
                    value={form.nameEn}
                    onChange={(e) => setForm({ ...form, nameEn: e.target.value })}
                    placeholder="Darkroom Editorial"
                    className="w-full border border-[#242A36] bg-[#0B0D10] px-3 py-2 font-mono text-xs text-[#E6EAF2] focus:border-[#F59E0B] focus:outline-none"
                  />
                </div>
              </div>

              {/* 4 Palette Color Pickers */}
              <div>
                <span className="mb-1.5 block text-xs font-medium text-[#CBD5E1]">
                  四色主色板（底色 / 卡片 / 主强调 / 辅助强调）
                </span>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {(['底色', '表面', '主强调', '辅助色'] as const).map((label, idx) => (
                    <label
                      key={label}
                      className="flex items-center gap-2 border border-[#242A36] bg-[#0B0D10] px-2.5 py-1.5 text-xs"
                    >
                      <input
                        type="color"
                        value={form.palette[idx]}
                        onChange={(e) => {
                          const next = [...form.palette] as [
                            string,
                            string,
                            string,
                            string,
                          ];
                          next[idx] = e.target.value.toUpperCase();
                          setForm({ ...form, palette: next });
                        }}
                        className="h-5 w-5 cursor-pointer border-0 bg-transparent p-0"
                      />
                      <span className="font-mono text-[11px] text-[#CBD5E1]">
                        {form.palette[idx]}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Template & Material */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="new-style-layout"
                    className="mb-1.5 block text-xs font-medium text-[#CBD5E1]"
                  >
                    版式骨架模板
                  </label>
                  <select
                    id="new-style-layout"
                    value={form.layoutType}
                    onChange={(e) =>
                      setForm({ ...form, layoutType: e.target.value as StyleLayoutType })
                    }
                    className="w-full border border-[#242A36] bg-[#0B0D10] px-3 py-2 text-xs text-[#E6EAF2] focus:border-[#F59E0B] focus:outline-none"
                  >
                    <option value="swiss">瑞士编辑部网格</option>
                    <option value="crt">复古 CRT 监视器</option>
                    <option value="apple-bento">发布会 Bento 卡片</option>
                    <option value="pop-collage">杂志拼贴波普</option>
                    <option value="custom">极简自定义版式</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="new-style-material"
                    className="mb-1.5 block text-xs font-medium text-[#CBD5E1]"
                  >
                    光影材质叠加
                  </label>
                  <select
                    id="new-style-material"
                    value={form.materialType}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        materialType: e.target.value as StyleMaterialType,
                      })
                    }
                    className="w-full border border-[#242A36] bg-[#0B0D10] px-3 py-2 text-xs text-[#E6EAF2] focus:border-[#F59E0B] focus:outline-none"
                  >
                    <option value="swiss-grid">1px 发丝线网格</option>
                    <option value="crt-scanline">CRT 扫描线与暗角</option>
                    <option value="frosted-glass">毛玻璃镜面高光</option>
                    <option value="halftone-pop">印刷半调网点</option>
                    <option value="custom-matte">纯粹哑光基底</option>
                  </select>
                </div>
              </div>

              {/* Typography & Material description */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="new-style-typo"
                    className="mb-1.5 block text-xs font-medium text-[#CBD5E1]"
                  >
                    排版气质描述
                  </label>
                  <input
                    id="new-style-typo"
                    type="text"
                    value={form.typography}
                    onChange={(e) => setForm({ ...form, typography: e.target.value })}
                    className="w-full border border-[#242A36] bg-[#0B0D10] px-3 py-2 text-xs text-[#E6EAF2] focus:border-[#F59E0B] focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="new-style-mat-desc"
                    className="mb-1.5 block text-xs font-medium text-[#CBD5E1]"
                  >
                    光影材质说明
                  </label>
                  <input
                    id="new-style-mat-desc"
                    type="text"
                    value={form.material}
                    onChange={(e) => setForm({ ...form, material: e.target.value })}
                    className="w-full border border-[#242A36] bg-[#0B0D10] px-3 py-2 text-xs text-[#E6EAF2] focus:border-[#F59E0B] focus:outline-none"
                  />
                </div>
              </div>

              {/* Keywords + Reference Image Upload */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="new-style-keywords"
                    className="mb-1.5 block text-xs font-medium text-[#CBD5E1]"
                  >
                    英文关键词（逗号分隔）
                  </label>
                  <input
                    id="new-style-keywords"
                    type="text"
                    value={form.keywords}
                    onChange={(e) => setForm({ ...form, keywords: e.target.value })}
                    className="w-full border border-[#242A36] bg-[#0B0D10] px-3 py-2 font-mono text-xs text-[#E6EAF2] focus:border-[#F59E0B] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="new-style-image"
                    className="mb-1.5 block text-xs font-medium text-[#CBD5E1]"
                  >
                    上传参考图（可选，自动压缩存本地）
                  </label>
                  <div className="flex items-center gap-2">
                    <label
                      htmlFor="new-style-image"
                      className="inline-flex flex-1 cursor-pointer items-center justify-center gap-2 border border-dashed border-[#364052] bg-[#0B0D10] px-3 py-2 text-xs text-[#9BA6B8] hover:border-[#38BDF8] hover:text-white"
                    >
                      <ImagePlus className="h-3.5 w-3.5 text-[#38BDF8]" aria-hidden="true" />
                      <span>
                        {uploadingImg
                          ? '正在压缩图片…'
                          : form.referenceImage
                          ? '更换参考图'
                          : '选择参考图文件'}
                      </span>
                    </label>
                    <input
                      id="new-style-image"
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="sr-only"
                    />
                    {form.referenceImage && (
                      <button
                        type="button"
                        onClick={() => setForm({ ...form, referenceImage: undefined })}
                        className="border border-[#242A36] px-2.5 py-2 text-xs text-rose-300 hover:border-rose-400"
                      >
                        清除
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {formError && (
                <p role="alert" className="text-xs text-rose-400">
                  {formError}
                </p>
              )}

              <div className="flex items-center justify-end gap-2.5 border-t border-[#242A36] pt-4">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="border border-[#242A36] px-4 py-2 text-xs text-[#9BA6B8] hover:text-white focus-ring"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="bg-[#F59E0B] px-5 py-2 text-xs font-semibold text-[#0B0D10] hover:bg-[#FBBF24] focus-ring"
                >
                  保存到风格画板
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
