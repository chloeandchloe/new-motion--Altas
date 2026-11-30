import { StyleCard } from '../types/atlas';

interface StyleVisualPlateProps {
  style: StyleCard;
  compact?: boolean;
  className?: string;
}

export function StyleVisualPlate({
  style,
  compact = false,
  className = '',
}: StyleVisualPlateProps) {
  const [bg, surface, primary, secondary] = style.palette;
  const heightClass = compact ? 'h-40' : 'h-48';

  const renderMaterialOverlay = () => {
    switch (style.materialType) {
      case 'swiss-grid':
        return (
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full opacity-35"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <pattern
                id={`swiss-grid-${style.id}`}
                width="24"
                height="24"
                patternUnits="userSpaceOnUse"
              >
                <path
                  d="M 24 0 L 0 0 0 24"
                  fill="none"
                  stroke={secondary}
                  strokeOpacity="0.28"
                  strokeWidth="1"
                />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill={`url(#swiss-grid-${style.id})`} />
          </svg>
        );
      case 'crt-scanline':
        return (
          <>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(0deg, rgba(0,0,0,0.42) 0px, rgba(0,0,0,0.42) 1.5px, transparent 1.5px, transparent 4px)',
              }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                boxShadow: `inset 0 0 36px rgba(0,0,0,0.72), inset 0 0 0 1.5px ${primary}66`,
              }}
            />
          </>
        );
      case 'frosted-glass':
        return (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background: `radial-gradient(circle at 22% 14%, ${primary}33 0%, transparent 55%), radial-gradient(circle at 82% 85%, ${secondary}1E 0%, transparent 50%)`,
            }}
          />
        );
      case 'halftone-pop':
        return (
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full opacity-40"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <pattern
                id={`halftone-${style.id}`}
                width="14"
                height="14"
                patternUnits="userSpaceOnUse"
              >
                <circle cx="4" cy="4" r="2.1" fill={primary} fillOpacity="0.45" />
                <circle cx="11" cy="11" r="1.4" fill={secondary} fillOpacity="0.4" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill={`url(#halftone-${style.id})`} />
          </svg>
        );
      default:
        return (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-20"
            style={{
              backgroundImage: `linear-gradient(135deg, ${primary}28 0%, transparent 60%)`,
            }}
          />
        );
    }
  };

  const renderLayoutComposition = () => {
    if (style.referenceImage) {
      return (
        <div className="relative h-full w-full overflow-hidden">
          <img
            src={style.referenceImage}
            alt={`${style.handle} 参考图样板`}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
          <div className="absolute bottom-3 left-3.5 right-3.5 flex items-end justify-between gap-2">
            <div>
              <div className="font-mono text-[10px] tracking-wider text-white/75">
                CUSTOM REFERENCE
              </div>
              <div className="text-sm font-semibold text-white">{style.handle}</div>
            </div>
            <div className="flex gap-1">
              {style.palette.map((c, idx) => (
                <span
                  key={`${c}-${idx}`}
                  className="h-3 w-3 border border-white/30"
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>
        </div>
      );
    }

    switch (style.layoutType) {
      case 'swiss':
        return (
          <div className="relative flex h-full flex-col justify-between p-4">
            {/* 4 Swiss corner registration brackets */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-2.5 top-2.5 h-2.5 w-2.5 border-l-[1.5px] border-t-[1.5px]"
              style={{ borderColor: primary }}
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute right-2.5 top-2.5 h-2.5 w-2.5 border-r-[1.5px] border-t-[1.5px]"
              style={{ borderColor: primary }}
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-2.5 left-2.5 h-2.5 w-2.5 border-b-[1.5px] border-l-[1.5px]"
              style={{ borderColor: primary }}
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-2.5 right-2.5 h-2.5 w-2.5 border-b-[1.5px] border-r-[1.5px]"
              style={{ borderColor: primary }}
            />
            <div className="flex items-center justify-between font-mono text-[10px] tracking-widest">
              <span style={{ color: primary }}>FIG. 01 / GRID</span>
              <span style={{ color: secondary }} className="opacity-70">
                1PX HAIRLINE
              </span>
            </div>
            <div className="grid grid-cols-12 items-end gap-2 border-t pt-3" style={{ borderColor: `${secondary}33` }}>
              <div className="col-span-8">
                <div
                  className="text-xl font-bold leading-none tracking-tight"
                  style={{ color: secondary }}
                >
                  SWISS EDITION
                </div>
                <div className="mt-1.5 font-mono text-[10px]" style={{ color: `${secondary}99` }}>
                  {style.handle}
                </div>
              </div>
              <div className="col-span-4 flex flex-col items-end gap-1">
                <div className="h-2.5 w-12" style={{ backgroundColor: primary }} />
                <div className="h-1 w-8 opacity-45" style={{ backgroundColor: secondary }} />
              </div>
            </div>
          </div>
        );

      case 'crt':
        return (
          <div className="relative flex h-full flex-col justify-between p-4 font-mono">
            <div className="flex items-center justify-between text-[10px]" style={{ color: primary }}>
              <span>CH-03 · REC</span>
              <span style={{ color: secondary }}>60Hz PAL</span>
            </div>
            <div
              className="border px-3 py-2.5"
              style={{
                backgroundColor: `${surface}CC`,
                borderColor: `${primary}88`,
                boxShadow: `0 0 14px ${primary}28`,
              }}
            >
              <div
                className="text-base font-bold tracking-wider"
                style={{
                  color: primary,
                  textShadow: `-1px 0 ${secondary}99, 1px 0 rgba(255,255,255,0.25)`,
                }}
              >
                SIGNAL LOCKED
              </div>
              <div className="mt-1 flex items-center justify-between text-[10px]" style={{ color: secondary }}>
                <span>{style.handle}</span>
                <span>00:04:18</span>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="h-1 flex-1" style={{ backgroundColor: primary }} />
              <div className="h-1 w-10" style={{ backgroundColor: secondary }} />
              <div className="h-1 w-5 opacity-40" style={{ backgroundColor: primary }} />
            </div>
          </div>
        );

      case 'apple-bento':
        return (
          <div className="relative grid h-full grid-cols-12 gap-2.5 p-3.5">
            <div
              className="col-span-7 flex flex-col justify-between rounded-xl border p-3 backdrop-blur-md"
              style={{
                backgroundColor: `${surface}BB`,
                borderColor: 'rgba(255,255,255,0.14)',
                boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.22)',
              }}
            >
              <span className="font-mono text-[10px] tracking-wider" style={{ color: primary }}>
                PRO MOTION
              </span>
              <div>
                <div
                  className="text-lg font-semibold leading-tight tracking-tight"
                  style={{ color: secondary }}
                >
                  Titanium
                </div>
                <div className="mt-0.5 text-[10px] opacity-65" style={{ color: secondary }}>
                  {style.handle}
                </div>
              </div>
            </div>
            <div className="col-span-5 flex flex-col gap-2.5">
              <div
                className="flex flex-1 items-center justify-center rounded-xl border backdrop-blur-md"
                style={{
                  backgroundColor: `${surface}99`,
                  borderColor: 'rgba(255,255,255,0.12)',
                  boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.18)',
                }}
              >
                <span className="font-mono text-sm font-semibold tabular-nums" style={{ color: primary }}>
                  120Hz
                </span>
              </div>
              <div
                className="flex h-11 items-center justify-between rounded-xl border px-2.5"
                style={{
                  backgroundColor: `${primary}1A`,
                  borderColor: `${primary}44`,
                }}
              >
                <span className="text-[10px] font-medium" style={{ color: secondary }}>
                  Bento UI
                </span>
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: primary }} />
              </div>
            </div>
          </div>
        );

      case 'pop-collage':
        return (
          <div className="relative flex h-full items-center justify-center overflow-hidden p-4">
            {/* Tilted paper cutout card */}
            <div
              className="relative w-[84%] -rotate-2 border-2 px-3.5 py-2.5"
              style={{
                backgroundColor: surface,
                borderColor: bg,
                boxShadow: `5px 5px 0px ${primary}`,
              }}
            >
              <div
                className="text-[10px] font-bold uppercase tracking-widest"
                style={{ color: bg }}
              >
                ISSUE NO.04 · POP ZINE
              </div>
              <div
                className="mt-0.5 text-lg font-extrabold leading-tight tracking-tight"
                style={{ color: bg }}
              >
                COLLAGE CUT!
              </div>
            </div>
            {/* Tilted accent sticker */}
            <div
              className="absolute right-3 top-3 rotate-6 border px-2 py-0.5 font-mono text-[10px] font-bold"
              style={{
                backgroundColor: secondary,
                color: '#0B0D10',
                borderColor: '#0B0D10',
                boxShadow: `2px 2px 0px ${bg}`,
              }}
            >
              RISO 300DPI
            </div>
            <div
              className="absolute bottom-2.5 left-3.5 font-mono text-[10px] font-semibold"
              style={{ color: primary }}
            >
              {style.handle}
            </div>
          </div>
        );

      default:
        return (
          <div className="relative flex h-full flex-col justify-between p-4">
            <div className="flex items-center justify-between font-mono text-[10px]">
              <span style={{ color: primary }}>CUSTOM PLATE</span>
              <span style={{ color: secondary }}>{style.palette[2]}</span>
            </div>
            <div>
              <div className="text-lg font-bold tracking-tight" style={{ color: secondary }}>
                {style.handle}
              </div>
              <div className="mt-1 text-xs opacity-75" style={{ color: secondary }}>
                {style.nameEn}
              </div>
            </div>
          </div>
        );
    }
  };

  return (
    <div
      className={`relative w-full overflow-hidden border-b border-[#242A36] ${heightClass} ${className}`}
      style={{ backgroundColor: bg }}
      data-testid={`style-plate-${style.id}`}
    >
      {renderMaterialOverlay()}
      {renderLayoutComposition()}
    </div>
  );
}
