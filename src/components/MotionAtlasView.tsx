import { useMemo, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Database,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  AlertCircle,
} from 'lucide-react';
import { MOTION_CATEGORIES } from '../data/presets';
import {
  MotionCategory,
  MotionItem,
  OfficialMotionItem,
  PickedMotion,
} from '../types/atlas';
import {
  motionItemToPicked,
  officialMotionToPicked,
  parseOfficialCatalogTsv,
} from '../utils/atlasLogic';
import { copyTextToClipboard } from '../utils/storage';
import { MotionCanvas } from './MotionCanvas';

const OFFICIAL_CATALOG_URL =
  'https://showheyohtaki.github.io/motion-prompt/api/v1/en/catalog.tsv';
const PAGE_SIZE = 24;

interface MotionAtlasViewProps {
  motions: MotionItem[];
  pickedMotions: PickedMotion[];
  officialCatalog: OfficialMotionItem[];
  officialSyncedAt: string | null;
  onTogglePick: (motion: PickedMotion) => void;
  onSaveOfficialCatalog: (items: OfficialMotionItem[], syncedAt: string) => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'warn') => void;
}

export function MotionAtlasView({
  motions,
  pickedMotions,
  officialCatalog,
  officialSyncedAt,
  onTogglePick,
  onSaveOfficialCatalog,
  onNotify,
}: MotionAtlasViewProps) {
  const [subView, setSubView] = useState<'wireframe' | 'official'>('wireframe');
  const [category, setCategory] = useState<MotionCategory>('全部');
  const [searchQuery, setSearchQuery] = useState('');
  const [syncing, setSyncing] = useState(false);
  const [syncError, setSyncError] = useState('');
  const [officialPage, setOfficialPage] = useState(1);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const pickedIdSet = useMemo(
    () => new Set(pickedMotions.map((m) => m.id)),
    [pickedMotions]
  );

  const filteredWireframe = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return motions.filter((item) => {
      if (category !== '全部' && item.category !== category) return false;
      if (!q) return true;
      return (
        item.code.toLowerCase().includes(q) ||
        item.nameZh.toLowerCase().includes(q) ||
        item.nameEn.toLowerCase().includes(q) ||
        item.useCase.toLowerCase().includes(q) ||
        item.easing.toLowerCase().includes(q)
      );
    });
  }, [motions, category, searchQuery]);

  const filteredOfficial = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return officialCatalog;
    return officialCatalog.filter(
      (item) =>
        item.id.toLowerCase().includes(q) ||
        item.title.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.pack.toLowerCase().includes(q) ||
        item.tags.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q)
    );
  }, [officialCatalog, searchQuery]);

  const totalOfficialPages = Math.max(
    1,
    Math.ceil(filteredOfficial.length / PAGE_SIZE)
  );
  const safeOfficialPage = Math.min(officialPage, totalOfficialPages);
  const pagedOfficial = useMemo(() => {
    const start = (safeOfficialPage - 1) * PAGE_SIZE;
    return filteredOfficial.slice(start, start + PAGE_SIZE);
  }, [filteredOfficial, safeOfficialPage]);

  const handleSyncOfficial = async () => {
    if (syncing) return;
    setSyncing(true);
    setSyncError('');

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 12000);

    try {
      const res = await fetch(OFFICIAL_CATALOG_URL, {
        method: 'GET',
        signal: controller.signal,
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const text = await res.text();
      const parsed = parseOfficialCatalogTsv(text);
      if (parsed.length === 0) {
        throw new Error('返回内容为空或 TSV 格式不匹配');
      }
      const nowIso = new Date().toISOString();
      onSaveOfficialCatalog(parsed, nowIso);
      setOfficialPage(1);
      setSubView('official');
      onNotify(`已同步 motion-prompt 官方库，共 ${parsed.length} 条动效词条`, 'success');
    } catch (err) {
      const reason =
        err instanceof Error && err.name === 'AbortError'
          ? '请求超时（12秒）'
          : err instanceof Error
          ? err.message
          : '网络不可达';
      setSyncError(`同步失败：${reason}。本地白模图鉴不受影响，可稍后重试。`);
      onNotify('官方库同步失败，已保留本地缓存数据', 'warn');
    } finally {
      window.clearTimeout(timeoutId);
      setSyncing(false);
    }
  };

  const handleCopyTerm = async (id: string, text: string, label: string) => {
    const ok = await copyTextToClipboard(text);
    if (ok) {
      setCopiedId(id);
      onNotify(`已复制词条：${label}`, 'success');
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === id ? null : prev));
      }, 1500);
    } else {
      onNotify('复制失败，请手动选中复制', 'warn');
    }
  };

  return (
    <section aria-labelledby="atlas-heading" className="space-y-6">
      {/* Editorial Section Header & Controls */}
      <div className="flex flex-col gap-4 border-b border-[#242A36] pb-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="font-mono text-xs text-[#8A94A6]">
            01 · WIREFRAME MOTION ATLAS
          </p>
          <h1
            id="atlas-heading"
            className="mt-1 text-2xl font-semibold tracking-tight text-[#E6EAF2]"
          >
            白模动效图鉴
          </h1>
          <p className="mt-1 text-sm text-[#8A94A6]">
            纯 Canvas 2D 实时循环白模参考库，支持按镜头与排版分类筛选并 Pick 至底部挑选篮。
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Sub-view Switcher */}
          <div
            role="tablist"
            aria-label="词库视图切换"
            className="inline-flex border border-[#242A36] bg-[#141820] p-0.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={subView === 'wireframe'}
              onClick={() => setSubView('wireframe')}
              className={`whitespace-nowrap px-3 py-1.5 text-xs font-medium transition-colors focus-ring ${
                subView === 'wireframe'
                  ? 'bg-[#242A36] text-[#E6EAF2]'
                  : 'text-[#8A94A6] hover:text-[#E6EAF2]'
              }`}
            >
              白模图鉴 ({motions.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={subView === 'official'}
              onClick={() => setSubView('official')}
              className={`whitespace-nowrap px-3 py-1.5 text-xs font-medium transition-colors focus-ring ${
                subView === 'official'
                  ? 'bg-[#242A36] text-[#38BDF8]'
                  : 'text-[#8A94A6] hover:text-[#E6EAF2]'
              }`}
            >
              官方词典 ({officialCatalog.length})
            </button>
          </div>

          <button
            type="button"
            onClick={handleSyncOfficial}
            disabled={syncing}
            className="inline-flex items-center gap-2 whitespace-nowrap border border-[#38BDF8]/50 bg-[#38BDF8]/10 px-3.5 py-2 text-xs font-medium text-[#7DD3FC] transition-colors hover:bg-[#38BDF8]/20 disabled:opacity-60 focus-ring"
          >
            {syncing ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{syncing ? '正在同步官方库…' : '同步 motion-prompt 官方库'}</span>
          </button>
        </div>
      </div>

      {/* Sync error banner */}
      {syncError && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-200"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
            <span>{syncError}</span>
          </div>
          <button
            type="button"
            onClick={() => setSyncError('')}
            className="whitespace-nowrap text-rose-300 underline-offset-4 hover:underline"
          >
            关闭提示
          </button>
        </div>
      )}

      {/* Filter Tabs + Search Row */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        {subView === 'wireframe' ? (
          <div
            role="group"
            aria-label="动效分类筛选"
            className="flex flex-wrap items-center gap-1 border border-[#242A36] bg-[#141820] p-1"
          >
            {MOTION_CATEGORIES.map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  aria-pressed={active}
                  className={`whitespace-nowrap px-3 py-1.5 text-xs font-medium transition-colors focus-ring ${
                    active
                      ? 'bg-[#F59E0B] text-[#0B0D10]'
                      : 'text-[#9BA6B8] hover:bg-[#1D2330] hover:text-[#E6EAF2]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        ) : (
          <div className="flex items-center gap-2 text-xs text-[#9BA6B8]">
            <Database className="h-3.5 w-3.5 text-[#38BDF8]" aria-hidden="true" />
            <span>
              motion-prompt 官方词典 · 共{' '}
              <strong className="font-mono tabular-nums text-[#E6EAF2]">
                {filteredOfficial.length}
              </strong>{' '}
              条匹配
              {officialSyncedAt && (
                <>
                  {' '}
                  · 上次同步 {new Date(officialSyncedAt).toLocaleString('zh-CN')}
                </>
              )}
            </span>
          </div>
        )}

        {/* Search box */}
        <div className="relative w-full md:w-72">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6B768B]"
            aria-hidden="true"
          />
          <label htmlFor="atlas-search" className="sr-only">
            搜索动效编号、中英文术语或场景
          </label>
          <input
            id="atlas-search"
            type="search"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setOfficialPage(1);
            }}
            placeholder={
              subView === 'wireframe'
                ? '搜索编号、中英文术语、场景…'
                : '搜索官方词典 title / tags / category…'
            }
            className="w-full border border-[#242A36] bg-[#141820] py-2 pl-9 pr-3 text-xs text-[#E6EAF2] placeholder:text-[#6B768B] focus:border-[#F59E0B] focus:outline-none"
          />
        </div>
      </div>

      {/* Main Content Grid */}
      {subView === 'wireframe' ? (
        filteredWireframe.length === 0 ? (
          <div className="border border-[#242A36] bg-[#141820] px-6 py-14 text-center">
            <p className="text-sm text-[#9BA6B8]">未找到匹配「{searchQuery}」的白模动效。</p>
            <button
              type="button"
              onClick={() => {
                setCategory('全部');
                setSearchQuery('');
              }}
              className="mt-3 border border-[#2C3444] px-4 py-1.5 text-xs text-[#E6EAF2] hover:border-[#F59E0B]"
            >
              重置筛选条件
            </button>
          </div>
        ) : (
          <div
            data-testid="wireframe-motion-grid"
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
          >
            {filteredWireframe.map((item) => {
              const isPicked = pickedIdSet.has(item.id);
              const isCopied = copiedId === item.id;
              const copyPayload = `${item.code} ${item.nameZh} (${item.nameEn}) | ${item.category} | 缓动: ${item.easing} | 场景: ${item.useCase}`;

              return (
                <article
                  key={item.id}
                  data-testid={`motion-card-${item.code}`}
                  className={`flex flex-col border bg-[#141820] transition-colors ${
                    isPicked ? 'border-[#F59E0B]' : 'border-[#242A36] hover:border-[#364052]'
                  }`}
                >
                  {/* Top metadata kicker (zero-pill editorial text) */}
                  <div className="flex items-center justify-between border-b border-[#242A36] px-3.5 py-2 text-[11px]">
                    <div className="flex items-center gap-1.5 font-mono">
                      <span className="font-semibold text-[#F59E0B]">{item.code}</span>
                      <span className="text-[#4B5567]" aria-hidden="true">
                        ·
                      </span>
                      <span className="font-sans text-[#9BA6B8]">{item.category}</span>
                    </div>
                    <span className="font-mono tabular-nums text-[#6B768B]">
                      {item.duration}
                    </span>
                  </div>

                  {/* Live Canvas 2D wireframe stage */}
                  <div className="border-b border-[#242A36] bg-[#0E1117]">
                    <MotionCanvas
                      renderKey={item.renderKey}
                      customLabel={item.isCustom ? item.nameZh : undefined}
                      heightClass="h-36"
                      testId={`motion-canvas-${item.code}`}
                    />
                  </div>

                  {/* Body */}
                  <div className="flex flex-1 flex-col justify-between p-3.5">
                    <div>
                      <h2 className="text-sm font-semibold text-[#E6EAF2]">
                        {item.nameZh}
                      </h2>
                      <p className="mt-0.5 font-mono text-[11px] text-[#7E899E]">
                        {item.nameEn}
                      </p>
                      <p className="mt-2.5 text-xs leading-relaxed text-[#A5B0C2]">
                        {item.useCase}
                      </p>
                    </div>

                    <div className="mt-3.5 space-y-3 border-t border-[#242A36] pt-2.5">
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="shrink-0 text-[#6B768B]">缓动参数</span>
                        <span
                          className="truncate font-mono text-[#38BDF8]"
                          title={item.easing}
                        >
                          {item.easing}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => onTogglePick(motionItemToPicked(item))}
                          aria-pressed={isPicked}
                          aria-label={`${isPicked ? '取消挑选' : '挑选'} ${item.code} ${item.nameZh}`}
                          className={`inline-flex items-center justify-center gap-1 whitespace-nowrap px-2.5 py-1.5 text-xs font-medium transition-colors focus-ring ${
                            isPicked
                              ? 'bg-[#F59E0B] text-[#0B0D10]'
                              : 'border border-[#2C3444] bg-[#1A202C] text-[#E6EAF2] hover:border-[#F59E0B]'
                          }`}
                        >
                          {isPicked ? (
                            <>
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>已 Pick</span>
                            </>
                          ) : (
                            <>
                              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Pick</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleCopyTerm(item.id, copyPayload, item.nameZh)}
                          aria-label={`复制词条 ${item.nameZh}`}
                          className="inline-flex items-center justify-center gap-1 whitespace-nowrap border border-[#242A36] bg-[#10141B] px-2.5 py-1.5 text-xs font-medium text-[#9BA6B8] transition-colors hover:border-[#38BDF8] hover:text-[#E6EAF2] focus-ring"
                        >
                          {isCopied ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-[#38BDF8]" aria-hidden="true" />
                              <span className="text-[#38BDF8]">已复制</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>复制词条</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )
      ) : officialCatalog.length === 0 ? (
        <div className="border border-[#242A36] bg-[#141820] px-6 py-16 text-center">
          <Database className="mx-auto h-7 w-7 text-[#38BDF8]" aria-hidden="true" />
          <h2 className="mt-3 text-base font-semibold text-[#E6EAF2]">
            尚未同步 motion-prompt 官方词典
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-[#8A94A6]">
            为保证首屏零阻塞加载，官方 TSV 词典仅在您点击同步按钮时拉取，并自动缓存至本地 localStorage。
          </p>
          <button
            type="button"
            onClick={handleSyncOfficial}
            disabled={syncing}
            className="mt-5 inline-flex items-center gap-2 bg-[#38BDF8] px-4 py-2 text-xs font-semibold text-[#0B0D10] hover:bg-[#7DD3FC] disabled:opacity-60 focus-ring"
          >
            {syncing ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>立即拉取官方 TSV 词典</span>
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {pagedOfficial.length === 0 ? (
            <div className="border border-[#242A36] bg-[#141820] px-6 py-12 text-center text-xs text-[#8A94A6]">
              官方词典中未找到匹配「{searchQuery}」的条目。
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
              {pagedOfficial.map((item) => {
                const pickedObj = officialMotionToPicked(item);
                const isPicked = pickedIdSet.has(pickedObj.id);
                const isCopied = copiedId === pickedObj.id;
                const copyText = `${item.title} [${item.category}/${item.pack}] — ${item.summary} (${item.tags})`;

                return (
                  <article
                    key={item.id}
                    className={`flex flex-col justify-between border bg-[#141820] p-4 ${
                      isPicked ? 'border-[#F59E0B]' : 'border-[#242A36]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-[#7E899E]">
                        <span className="truncate text-[#38BDF8]">{item.id}</span>
                        <span className="shrink-0">
                          {item.pack} · {item.category}
                        </span>
                      </div>
                      <h3 className="mt-1.5 text-sm font-semibold text-[#E6EAF2]">
                        {item.title}
                      </h3>
                      <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-[#9BA6B8]">
                        {item.summary || 'Official motion-prompt specification entry.'}
                      </p>
                      {item.tags && (
                        <p className="mt-2 truncate font-mono text-[11px] text-[#6B768B]">
                          {item.tags}
                        </p>
                      )}
                    </div>

                    <div className="mt-4 flex items-center gap-2 border-t border-[#242A36] pt-3">
                      <button
                        type="button"
                        onClick={() => onTogglePick(pickedObj)}
                        aria-pressed={isPicked}
                        className={`inline-flex flex-1 items-center justify-center gap-1 py-1.5 text-xs font-medium transition-colors focus-ring ${
                          isPicked
                            ? 'bg-[#F59E0B] text-[#0B0D10]'
                            : 'border border-[#2C3444] bg-[#1A202C] text-[#E6EAF2] hover:border-[#F59E0B]'
                        }`}
                      >
                        {isPicked ? (
                          <>
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>已 Pick</span>
                          </>
                        ) : (
                          <>
                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Pick</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCopyTerm(pickedObj.id, copyText, item.title)}
                        className="inline-flex items-center gap-1 border border-[#242A36] px-3 py-1.5 text-xs text-[#9BA6B8] hover:border-[#38BDF8] hover:text-white focus-ring"
                      >
                        {isCopied ? (
                          <Check className="h-3.5 w-3.5 text-[#38BDF8]" aria-hidden="true" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        <span>{isCopied ? '已复制' : '复制'}</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* Pagination (24 per page) */}
          <div className="flex items-center justify-between border-t border-[#242A36] pt-4 text-xs text-[#9BA6B8]">
            <span className="font-mono tabular-nums">
              第 {safeOfficialPage} / {totalOfficialPages} 页（每页 {PAGE_SIZE} 条）
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={safeOfficialPage <= 1}
                onClick={() => setOfficialPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 border border-[#242A36] bg-[#141820] px-3 py-1.5 text-xs text-[#E6EAF2] hover:border-[#F59E0B] disabled:opacity-40 focus-ring"
              >
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>上一页</span>
              </button>
              <button
                type="button"
                disabled={safeOfficialPage >= totalOfficialPages}
                onClick={() =>
                  setOfficialPage((p) => Math.min(totalOfficialPages, p + 1))
                }
                className="inline-flex items-center gap-1 border border-[#242A36] bg-[#141820] px-3 py-1.5 text-xs text-[#E6EAF2] hover:border-[#F59E0B] disabled:opacity-40 focus-ring"
              >
                <span>下一页</span>
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
