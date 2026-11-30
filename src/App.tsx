import { useCallback, useEffect, useMemo, useState } from 'react';
import { FileJson } from 'lucide-react';
import { PRESET_MOTIONS, PRESET_STYLES } from './data/presets';
import {
  ActiveTab,
  AtlasBackupPayload,
  ImportDetectionResult,
  MotionItem,
  OfficialMotionItem,
  PickedMotion,
  RemixRecipe,
  StyleCard,
} from './types/atlas';
import { togglePickMotion } from './utils/atlasLogic';
import { loadFromStorage, saveToStorage } from './utils/storage';
import { JsonImportModal } from './components/JsonImportModal';
import { MotionAtlasView } from './components/MotionAtlasView';
import { PickBasketTray } from './components/PickBasketTray';
import { RemixStudioView } from './components/RemixStudioView';
import { StyleBoardView } from './components/StyleBoardView';
import { StyleFusionLabView } from './components/StyleFusionLabView';

interface ToastState {
  id: number;
  message: string;
  tone: 'info' | 'success' | 'warn';
}

const NAV_ITEMS: Array<{ id: ActiveTab; label: string }> = [
  { id: 'atlas', label: '白模动效图鉴' },
  { id: 'styles', label: '个人风格画板' },
  { id: 'fusion', label: '风格融合实验室' },
  { id: 'remix', label: '白模 × 风格混搭台' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('atlas');
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  // Persisted local-first state (zero external API init)
  const [styles, setStyles] = useState<StyleCard[]>(() => {
    const saved = loadFromStorage<StyleCard[]>('styles', []);
    if (!Array.isArray(saved) || saved.length === 0) return PRESET_STYLES;
    // Ensure presets exist without losing user additions
    const existingIds = new Set(saved.map((s) => s.id));
    const missingPresets = PRESET_STYLES.filter((p) => !existingIds.has(p.id));
    return [...missingPresets, ...saved];
  });

  const [customMotions, setCustomMotions] = useState<MotionItem[]>(() =>
    loadFromStorage<MotionItem[]>('customMotions', [])
  );

  const [pickedMotions, setPickedMotions] = useState<PickedMotion[]>(() =>
    loadFromStorage<PickedMotion[]>('pickedMotions', [])
  );

  const [activeStyleId, setActiveStyleId] = useState<string>(() =>
    loadFromStorage<string>('activeStyleId', PRESET_STYLES[0].id)
  );

  const [recipes, setRecipes] = useState<RemixRecipe[]>(() =>
    loadFromStorage<RemixRecipe[]>('recipes', [])
  );

  const [officialCatalog, setOfficialCatalog] = useState<OfficialMotionItem[]>(() =>
    loadFromStorage<OfficialMotionItem[]>('officialCatalog', [])
  );

  const [officialSyncedAt, setOfficialSyncedAt] = useState<string | null>(() =>
    loadFromStorage<string | null>('officialSyncedAt', null)
  );

  const notify = useCallback(
    (message: string, tone: 'info' | 'success' | 'warn' = 'info') => {
      const id = Date.now();
      setToast({ id, message, tone });
    },
    []
  );

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => {
      setToast((curr) => (curr?.id === toast.id ? null : curr));
    }, 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Persist to localStorage on state changes
  useEffect(() => {
    saveToStorage('styles', styles);
  }, [styles]);

  useEffect(() => {
    saveToStorage('customMotions', customMotions);
  }, [customMotions]);

  useEffect(() => {
    saveToStorage('pickedMotions', pickedMotions);
  }, [pickedMotions]);

  useEffect(() => {
    saveToStorage('activeStyleId', activeStyleId);
  }, [activeStyleId]);

  useEffect(() => {
    saveToStorage('recipes', recipes);
  }, [recipes]);

  const allMotions = useMemo(
    () => [...PRESET_MOTIONS, ...customMotions],
    [customMotions]
  );

  const activeStyle = useMemo(
    () => styles.find((s) => s.id === activeStyleId) || styles[0] || PRESET_STYLES[0],
    [styles, activeStyleId]
  );

  const handleTogglePick = useCallback(
    (candidate: PickedMotion) => {
      setPickedMotions((prev) => {
        const result = togglePickMotion(prev, candidate, 3);
        if (result.status === 'limit-reached') {
          notify('挑选篮最多同时容纳 3 个白模动效，请先移除一个再挑选', 'warn');
        } else if (result.status === 'added') {
          notify(`已加入挑选篮：${candidate.code} ${candidate.nameZh}`, 'success');
        } else {
          notify(`已移出挑选篮：${candidate.code} ${candidate.nameZh}`, 'info');
        }
        return result.next;
      });
    },
    [notify]
  );

  const handleRemovePicked = useCallback((id: string) => {
    setPickedMotions((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const handleSelectActiveStyle = useCallback(
    (styleId: string) => {
      setActiveStyleId(styleId);
      const found = styles.find((s) => s.id === styleId);
      if (found) {
        notify(`已将 ${found.handle} 设为当前混搭风格`, 'success');
      }
    },
    [styles, notify]
  );

  const handleAddStyle = useCallback((newStyle: StyleCard) => {
    setStyles((prev) => [newStyle, ...prev]);
  }, []);

  const handleDeleteStyle = useCallback(
    (styleId: string) => {
      setStyles((prev) => {
        const next = prev.filter((s) => s.id !== styleId);
        if (activeStyleId === styleId && next[0]) {
          setActiveStyleId(next[0].id);
        }
        return next;
      });
      notify('已删除自定义风格', 'info');
    },
    [activeStyleId, notify]
  );

  const handleSaveOfficialCatalog = useCallback(
    (items: OfficialMotionItem[], syncedAt: string) => {
      setOfficialCatalog(items);
      setOfficialSyncedAt(syncedAt);
      saveToStorage('officialCatalog', items);
      saveToStorage('officialSyncedAt', syncedAt);
    },
    []
  );

  const handleSaveRecipe = useCallback((recipe: RemixRecipe) => {
    setRecipes((prev) => [recipe, ...prev]);
  }, []);

  const handleDeleteRecipe = useCallback(
    (recipeId: string) => {
      setRecipes((prev) => prev.filter((r) => r.id !== recipeId));
      notify('已删除该配方记录', 'info');
    },
    [notify]
  );

  const handleJsonImport = useCallback(
    (result: ImportDetectionResult) => {
      if (!result.ok) return;

      if (result.styles.length > 0) {
        setStyles((prev) => {
          const existingIds = new Set(prev.map((s) => s.id));
          const incoming = result.styles.map((s) =>
            existingIds.has(s.id)
              ? { ...s, id: `${s.id}-${Date.now().toString().slice(-4)}` }
              : s
          );
          return [...incoming, ...prev];
        });
      }

      if (result.motions.length > 0) {
        setCustomMotions((prev) => [...result.motions, ...prev]);
      }

      if (result.recipes.length > 0) {
        setRecipes((prev) => {
          const existingIds = new Set(prev.map((r) => r.id));
          const fresh = result.recipes.filter((r) => !existingIds.has(r.id));
          return [...fresh, ...prev];
        });
      }

      notify(result.summary, 'success');

      // Navigate gently to the imported section if single-kind import
      if (result.kind === 'style') {
        setActiveTab('styles');
      } else if (result.kind === 'motion') {
        setActiveTab('atlas');
      }
    },
    [notify]
  );

  const handleExportBackup = useCallback(() => {
    const payload: AtlasBackupPayload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      styles,
      customMotions,
      recipes,
      pickedMotions,
      activeStyleId: activeStyle.id,
    };

    try {
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: 'application/json;charset=utf-8',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `motion-style-atlas-backup-${new Date()
        .toISOString()
        .slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      notify('已导出完整本地备份 .json 文件', 'success');
    } catch {
      notify('导出失败，请检查浏览器下载权限', 'warn');
    }
  }, [styles, customMotions, recipes, pickedMotions, activeStyle.id, notify]);

  return (
    <div className="min-h-screen bg-[#0B0D10] text-[#E6EAF2]">
      {/* Strict 3-Zone Top Navigation Bar */}
      <header className="sticky top-0 z-30 border-b border-[#242A36] bg-[#0B0D10]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1380px] items-center justify-between gap-4 px-4 py-3 sm:gap-8 sm:px-6">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('atlas')}
            className="shrink-0 whitespace-nowrap text-left text-base font-bold tracking-tight text-[#E6EAF2] transition-colors hover:text-[#F59E0B] focus-ring"
          >
            视觉图鉴 · Motion &amp; Style Atlas
          </button>

          {/* Zone 2: 4 Primary Section Links (Desktop) */}
          <nav
            aria-label="主板块导航"
            className="hidden items-center gap-6 lg:flex"
          >
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`relative shrink-0 whitespace-nowrap py-1.5 text-sm font-medium transition-colors focus-ring ${
                    active
                      ? 'text-[#F59E0B]'
                      : 'text-[#9BA6B8] hover:text-[#E6EAF2]'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#F59E0B]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action CTA */}
          <button
            type="button"
            onClick={() => setImportModalOpen(true)}
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap bg-[#F59E0B] px-3.5 py-2 text-xs font-semibold text-[#0B0D10] transition-colors hover:bg-[#FBBF24] focus-ring"
          >
            <FileJson className="h-3.5 w-3.5" aria-hidden="true" />
            <span>一键导入 JSON</span>
          </button>
        </div>

        {/* Mobile/Tablet compact horizontal nav strip */}
        <nav
          aria-label="移动端主板块导航"
          className="flex items-center gap-1 overflow-x-auto border-t border-[#242A36] px-4 py-1.5 lg:hidden"
        >
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={`mob-${item.id}`}
                type="button"
                onClick={() => setActiveTab(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`shrink-0 whitespace-nowrap px-3 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? 'bg-[#1A202C] text-[#F59E0B]'
                    : 'text-[#8A94A6] hover:text-[#E6EAF2]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main Content Container (padded bottom for floating Pick Basket Tray) */}
      <main className="mx-auto max-w-[1380px] px-4 pb-28 pt-7 sm:px-6">
        {activeTab === 'atlas' && (
          <MotionAtlasView
            motions={allMotions}
            pickedMotions={pickedMotions}
            officialCatalog={officialCatalog}
            officialSyncedAt={officialSyncedAt}
            onTogglePick={handleTogglePick}
            onSaveOfficialCatalog={handleSaveOfficialCatalog}
            onNotify={notify}
          />
        )}

        {activeTab === 'styles' && (
          <StyleBoardView
            styles={styles}
            activeStyleId={activeStyle.id}
            onSelectActiveStyle={handleSelectActiveStyle}
            onAddStyle={handleAddStyle}
            onDeleteStyle={handleDeleteStyle}
            onNotify={notify}
          />
        )}

        {activeTab === 'fusion' && (
          <StyleFusionLabView
            styles={styles}
            onSaveFusedStyle={handleAddStyle}
            onNotify={notify}
          />
        )}

        {activeTab === 'remix' && (
          <RemixStudioView
            styles={styles}
            activeStyleId={activeStyle.id}
            pickedMotions={pickedMotions}
            recipes={recipes}
            onSelectActiveStyle={handleSelectActiveStyle}
            onSaveRecipe={handleSaveRecipe}
            onDeleteRecipe={handleDeleteRecipe}
            onNotify={notify}
          />
        )}
      </main>

      {/* Persistent Lightweight Floating Pick Basket Tray */}
      <PickBasketTray
        pickedMotions={pickedMotions}
        activeStyle={activeStyle}
        onRemoveMotion={handleRemovePicked}
        onGoToRemix={() => setActiveTab('remix')}
      />

      {/* JSON Import / Export Modal */}
      <JsonImportModal
        open={importModalOpen}
        onClose={() => setImportModalOpen(false)}
        onImport={handleJsonImport}
        onExportBackup={handleExportBackup}
      />

      {/* Lightweight Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`pointer-events-none fixed left-1/2 top-16 z-50 -translate-x-1/2 whitespace-nowrap border px-4 py-2 text-xs font-medium shadow-xl ${
            toast.tone === 'success'
              ? 'border-[#38BDF8]/60 bg-[#111924] text-[#BAE6FD]'
              : toast.tone === 'warn'
              ? 'border-[#F59E0B]/60 bg-[#1F180E] text-[#FDE68A]'
              : 'border-[#2C3444] bg-[#141820] text-[#E6EAF2]'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}
