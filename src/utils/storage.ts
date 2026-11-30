const STORAGE_KEYS = {
  styles: 'msa_styles_v1',
  customMotions: 'msa_custom_motions_v1',
  pickedMotions: 'msa_picked_motions_v1',
  activeStyleId: 'msa_active_style_id_v1',
  recipes: 'msa_recipes_v1',
  officialCatalog: 'msa_official_catalog_v1',
  officialSyncedAt: 'msa_official_synced_at_v1',
} as const;

export function loadFromStorage<T>(key: keyof typeof STORAGE_KEYS, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS[key]);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function saveToStorage<T>(key: keyof typeof STORAGE_KEYS, value: T): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEYS[key], JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

/**
 * Compress an uploaded image file to a lightweight JPEG data URL suitable for localStorage.
 */
export function compressImageToDataUrl(
  file: File,
  maxWidth = 640,
  quality = 0.72
): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('仅支持上传图片格式文件（PNG / JPG / WebP）。'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('图片读取失败，请重试。'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('无法解析该图片文件。'));
      img.onload = () => {
        try {
          const scale = Math.min(1, maxWidth / Math.max(img.width, 1));
          const targetW = Math.max(1, Math.round(img.width * scale));
          const targetH = Math.max(1, Math.round(img.height * scale));
          const canvas = document.createElement('canvas');
          canvas.width = targetW;
          canvas.height = targetH;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            reject(new Error('浏览器画布不可用。'));
            return;
          }
          ctx.drawImage(img, 0, 0, targetW, targetH);
          const compressed = canvas.toDataURL('image/jpeg', quality);
          resolve(compressed);
        } catch {
          reject(new Error('图片压缩失败，请换一张较小的图片。'));
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}
