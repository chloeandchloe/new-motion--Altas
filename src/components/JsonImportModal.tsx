import { useMemo, useState } from 'react';
import { CheckCircle2, Download, FileJson, Upload, X, AlertCircle } from 'lucide-react';
import { detectAndParseJsonImport } from '../utils/atlasLogic';
import { ImportDetectionResult } from '../types/atlas';

interface JsonImportModalProps {
  open: boolean;
  onClose: () => void;
  onImport: (result: ImportDetectionResult) => void;
  onExportBackup: () => void;
}

const SAMPLE_STYLE_JSON = JSON.stringify(
  {
    handle: '@胶片粗颗粒黑白',
    nameEn: 'Monochrome 35mm Grain',
    palette: ['#0A0A0A', '#1B1B1B', '#F59E0B', '#F4F4F5'],
    typography: '高对比无衬线大标题 + 电影字幕等宽尾注',
    material: '35mm 银盐颗粒质感、微暗角与硬切转场',
    keywords: ['35mm film grain', 'monochrome noir', 'editorial subtitle'],
    layoutType: 'swiss',
    materialType: 'crt-scanline',
  },
  null,
  2
);

export function JsonImportModal({
  open,
  onClose,
  onImport,
  onExportBackup,
}: JsonImportModalProps) {
  const [rawText, setRawText] = useState('');
  const [submitError, setSubmitError] = useState('');

  const detection = useMemo(() => {
    if (!rawText.trim()) return null;
    return detectAndParseJsonImport(rawText);
  }, [rawText]);

  if (!open) return null;

  const handleConfirmImport = () => {
    const res = detectAndParseJsonImport(rawText);
    if (!res.ok) {
      setSubmitError(res.error || '无法解析 JSON');
      return;
    }
    setSubmitError('');
    onImport(res);
    setRawText('');
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="json-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-2xl border border-[#2C3444] bg-[#141820] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#242A36] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <FileJson className="h-5 w-5 text-[#F59E0B]" aria-hidden="true" />
            <h2 id="json-modal-title" className="text-base font-semibold text-[#E6EAF2]">
              一键导入 JSON / 导出整库备份
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭导入弹窗"
            className="p-1 text-[#8A94A6] transition-colors hover:text-white focus-ring"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-4 px-6 py-5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#9BA6B8]">
            <p>
              粘贴任意风格 JSON（含 <code className="font-mono text-[#38BDF8]">handle</code> /{' '}
              <code className="font-mono text-[#38BDF8]">palette</code>）、动效 JSON（含{' '}
              <code className="font-mono text-[#38BDF8]">nameZh</code>）或整库备份 JSON，系统将自动识别并分拣入库。
            </p>
            <button
              type="button"
              onClick={() => {
                setRawText(SAMPLE_STYLE_JSON);
                setSubmitError('');
              }}
              className="whitespace-nowrap font-mono text-[11px] text-[#38BDF8] underline-offset-4 hover:underline focus-ring"
            >
              填入风格示例 JSON
            </button>
          </div>

          <div>
            <label htmlFor="json-import-textarea" className="sr-only">
              粘贴 JSON 内容
            </label>
            <textarea
              id="json-import-textarea"
              rows={9}
              value={rawText}
              onChange={(e) => {
                setRawText(e.target.value);
                if (submitError) setSubmitError('');
              }}
              placeholder='在此粘贴 JSON，例如：{"handle": "@我的风格", "palette": ["#0B0D10", "#141820", "#F59E0B", "#38BDF8"], ...}'
              className="w-full resize-y border border-[#242A36] bg-[#0B0D10] p-3.5 font-mono text-xs leading-relaxed text-[#E6EAF2] placeholder:text-[#566174] focus:border-[#F59E0B] focus:outline-none"
            />
          </div>

          {/* Real-time detection status */}
          {detection && detection.ok && (
            <div className="flex items-start gap-2 border border-[#38BDF8]/40 bg-[#38BDF8]/10 px-3.5 py-2.5 text-xs text-[#BAE6FD]">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#38BDF8]" aria-hidden="true" />
              <span>{detection.summary}</span>
            </div>
          )}

          {(submitError || (detection && !detection.ok)) && (
            <div className="flex items-start gap-2 border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
              <span>{submitError || detection?.error}</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#242A36] bg-[#10141B] px-6 py-4">
          <button
            type="button"
            onClick={onExportBackup}
            className="inline-flex items-center gap-2 whitespace-nowrap border border-[#2C3444] bg-[#141820] px-4 py-2 text-xs font-medium text-[#CBD5E1] transition-colors hover:border-[#38BDF8] hover:text-white focus-ring"
          >
            <Download className="h-3.5 w-3.5 text-[#38BDF8]" aria-hidden="true" />
            <span>导出全部备份 .json</span>
          </button>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="whitespace-nowrap border border-[#242A36] px-4 py-2 text-xs font-medium text-[#9BA6B8] transition-colors hover:text-white focus-ring"
            >
              取消
            </button>
            <button
              type="button"
              onClick={handleConfirmImport}
              className="inline-flex items-center gap-1.5 whitespace-nowrap bg-[#F59E0B] px-4 py-2 text-xs font-semibold text-[#0B0D10] transition-colors hover:bg-[#FBBF24] focus-ring"
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              <span>识别并入库</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
