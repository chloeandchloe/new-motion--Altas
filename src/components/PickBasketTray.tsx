import { ArrowRight, Layers, Palette, X } from 'lucide-react';
import { PickedMotion, StyleCard } from '../types/atlas';

interface PickBasketTrayProps {
  pickedMotions: PickedMotion[];
  activeStyle: StyleCard;
  onRemoveMotion: (id: string) => void;
  onGoToRemix: () => void;
}

export function PickBasketTray({
  pickedMotions,
  activeStyle,
  onRemoveMotion,
  onGoToRemix,
}: PickBasketTrayProps) {
  return (
    <aside
      aria-label="挑选篮"
      className="fixed bottom-3 left-1/2 z-40 w-[calc(100%-24px)] max-w-5xl -translate-x-1/2 border border-[#2C3444] bg-[#11151D]/95 px-3.5 py-2.5 shadow-2xl backdrop-blur-md sm:px-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2.5 sm:flex-nowrap sm:gap-4">
        {/* Picked motions list */}
        <div className="flex min-w-0 flex-1 items-center gap-2.5 overflow-x-auto">
          <div className="flex shrink-0 items-center gap-1.5 text-xs font-medium text-[#9BA6B8]">
            <Layers className="h-3.5 w-3.5 text-[#F59E0B]" aria-hidden="true" />
            <span className="whitespace-nowrap">挑选篮</span>
            <span className="font-mono tabular-nums text-[#E6EAF2]">
              {pickedMotions.length}/3
            </span>
          </div>

          <span className="hidden h-4 w-px shrink-0 bg-[#242A36] sm:block" aria-hidden="true" />

          {pickedMotions.length === 0 ? (
            <span className="truncate text-xs text-[#6B768B]">
              暂未挑选白模动效，点击卡片「+ Pick」加入
            </span>
          ) : (
            <div className="flex items-center gap-2">
              {pickedMotions.map((item) => (
                <div
                  key={item.id}
                  className="flex shrink-0 items-center gap-1.5 border border-[#2C3444] bg-[#181D28] px-2 py-1 text-xs"
                >
                  <span className="font-mono text-[11px] text-[#F59E0B]">{item.code}</span>
                  <span className="max-w-[92px] truncate text-[#E6EAF2]">{item.nameZh}</span>
                  <button
                    type="button"
                    onClick={() => onRemoveMotion(item.id)}
                    aria-label={`移除已选动效 ${item.nameZh}`}
                    className="ml-0.5 text-[#7E899E] transition-colors hover:text-white focus-ring"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Active style + Remix CTA */}
        <div className="flex shrink-0 items-center gap-3">
          <div className="hidden items-center gap-2 border-l border-[#242A36] pl-3 md:flex">
            <Palette className="h-3.5 w-3.5 text-[#38BDF8]" aria-hidden="true" />
            <div className="flex items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 shrink-0 border border-white/20"
                style={{ backgroundColor: activeStyle.palette[2] }}
                aria-hidden="true"
              />
              <span className="max-w-[140px] truncate text-xs font-medium text-[#CBD5E1]">
                {activeStyle.handle}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onGoToRemix}
            className="inline-flex items-center gap-1.5 whitespace-nowrap bg-[#F59E0B] px-3.5 py-1.5 text-xs font-semibold text-[#0B0D10] transition-colors hover:bg-[#FBBF24] focus-ring"
          >
            <span>去混搭</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </aside>
  );
}
