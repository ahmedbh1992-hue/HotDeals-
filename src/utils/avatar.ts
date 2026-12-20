export interface AvatarPreset {
  id: string;
  labelAr: string;
  labelEn: string;
  gradientClass: string;
}

export const AVATAR_PRESETS: AvatarPreset[] = [
  {
    id: 'sunset',
    labelAr: 'غروب أكادير',
    labelEn: 'Sunset',
    gradientClass: 'bg-gradient-to-br from-rose-500 via-orange-500 to-amber-500',
  },
  {
    id: 'emerald',
    labelAr: 'الأمان',
    labelEn: 'Emerald',
    gradientClass: 'bg-gradient-to-br from-emerald-500 via-teal-500 to-cyan-600',
  },
  {
    id: 'ocean',
    labelAr: 'الأطلسي',
    labelEn: 'Atlantic',
    gradientClass: 'bg-gradient-to-br from-sky-500 via-blue-600 to-indigo-600',
  },
  {
    id: 'amber',
    labelAr: 'ذهبي',
    labelEn: 'Gold',
    gradientClass: 'bg-gradient-to-br from-amber-400 via-orange-500 to-rose-600',
  },
  {
    id: 'graphite',
    labelAr: 'فحمي',
    labelEn: 'Graphite',
    gradientClass: 'bg-gradient-to-br from-zinc-600 via-zinc-700 to-zinc-900',
  },
  {
    id: 'terracotta',
    labelAr: 'مراكش',
    labelEn: 'Terracotta',
    gradientClass: 'bg-gradient-to-br from-orange-600 via-red-600 to-rose-800',
  },
];

export function getPresetGradient(presetId?: string): string {
  const preset = AVATAR_PRESETS.find((p) => p.id === presetId);
  return preset ? preset.gradientClass : AVATAR_PRESETS[0].gradientClass;
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'HD';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function buildHandleFromName(name: string): string {
  const latin = name
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .trim()
    .replace(/\s+/g, '.');
  if (latin.length >= 2) {
    return `@${latin.slice(0, 18)}`;
  }
  return `@user.${Math.floor(1000 + Math.random() * 9000)}`;
}

export function compressAvatarToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('read_failed'));
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result) {
        reject(new Error('empty_result'));
        return;
      }

      const img = new Image();
      img.onerror = () => resolve(result);
      img.onload = () => {
        const size = 256;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(result);
          return;
        }
        // Center-crop square avatar
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        try {
          resolve(canvas.toDataURL('image/jpeg', 0.82));
        } catch {
          resolve(result);
        }
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  });
}

export function compressBannerImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('read_failed'));
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result) {
        reject(new Error('empty_result'));
        return;
      }

      const img = new Image();
      img.onerror = () => resolve(result);
      img.onload = () => {
        const maxSide = 512;
        const scale =
          Math.max(img.width, img.height) > maxSide
            ? maxSide / Math.max(img.width, img.height)
            : 1;
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(result);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        try {
          resolve(canvas.toDataURL('image/jpeg', 0.8));
        } catch {
          resolve(result);
        }
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  });
}
