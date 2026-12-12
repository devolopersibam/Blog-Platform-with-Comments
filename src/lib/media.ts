/**
 * Open-source, free-for-commercial-use media providers:
 * - Image search library: Openverse (https://openverse.org, CC0/CC-BY commercial)
 * - Cover / article photos: Lorem Picsum (https://picsum.photos)
 * - User avatars: DiceBear Avataaars SVG (https://www.dicebear.com, MIT)
 */

export interface OpenverseImage {
  id: string;
  title: string;
  url: string;
  thumbnail: string;
  creator: string;
  license: string;
}

export const searchOpenverseImages = async (
  query: string,
  pageSize = 12
): Promise<OpenverseImage[]> => {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const endpoint = `https://api.openverse.org/v1/images/?q=${encodeURIComponent(
    trimmed
  )}&license_type=commercial&page_size=${pageSize}`;

  const response = await fetch(endpoint);
  if (!response.ok) {
    throw new Error(`Openverse search failed (${response.status})`);
  }

  const data = (await response.json()) as {
    results?: Array<{
      id?: string;
      title?: string;
      url?: string;
      thumbnail?: string;
      creator?: string;
      license?: string;
    }>;
  };

  return (data.results || [])
    .filter((item) => Boolean(item.id && (item.url || item.thumbnail)))
    .map((item) => ({
      id: item.id!,
      title: item.title || 'Openverse Image',
      url: item.url || item.thumbnail!,
      thumbnail: item.thumbnail || item.url!,
      creator: item.creator || 'Openverse Creator',
      license: (item.license || 'cc').toUpperCase(),
    }));
};

export const OPEN_SOURCE_COVER_IMAGES: readonly string[] = [
  'https://picsum.photos/seed/design-systems/1200/800',
  'https://picsum.photos/seed/modern-frontend/1200/800',
  'https://picsum.photos/seed/calm-engineering/1200/800',
  'https://picsum.photos/seed/typescript-architecture/1200/800',
];

export const OPEN_SOURCE_COVER_PRESETS: readonly { label: string; url: string }[] = [
  { label: 'Design Systems', url: 'https://picsum.photos/seed/design-systems/1200/800' },
  { label: 'Modern Tech', url: 'https://picsum.photos/seed/modern-frontend/1200/800' },
  { label: 'Calm Workspace', url: 'https://picsum.photos/seed/calm-engineering/1200/800' },
  { label: 'Architecture', url: 'https://picsum.photos/seed/typescript-architecture/1200/800' },
  { label: 'Edge Cloud', url: 'https://picsum.photos/seed/edge-cloud/1200/800' },
  { label: 'Writing Desk', url: 'https://picsum.photos/seed/writing-habit/1200/800' },
  { label: 'Minimalist Studio', url: 'https://picsum.photos/seed/minimal-studio/1200/800' },
  { label: 'Mountain Focus', url: 'https://picsum.photos/seed/mountain-focus/1200/800' },
  { label: 'Code Craft', url: 'https://picsum.photos/seed/code-craft/1200/800' },
];

export const OPEN_SOURCE_AVATAR_SEEDS: readonly string[] = [
  'Alex Rivera',
  'Sophia Chen',
  'Liam Brooks',
  'Maya Lin',
  'Noah Patel',
  'Aria Kim',
  'Ethan Cole',
  'Zoe Parker',
  'Lucas Meyer',
  'Chloe Sato',
  'Oliver Ward',
  'Nora Vance',
];

export const getCoverImageUrl = (seed: string, width = 1200, height = 800): string => {
  return `https://picsum.photos/seed/${encodeURIComponent(seed)}/${width}/${height}`;
};

export const getAvatarUrl = (seed: string): string => {
  return `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(seed)}`;
};

/**
 * Resizes a local image file in the browser so it stays lightweight for Firestore storage.
 */
export const readImageFileAsDataUrl = (file: File, maxDimension = 800): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
};
