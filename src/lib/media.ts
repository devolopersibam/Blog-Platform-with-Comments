/**
 * Open-source, free-for-commercial-use media providers:
 * - Cover / article photos: Lorem Picsum (https://picsum.photos)
 * - User avatars: DiceBear Avataaars SVG (https://www.dicebear.com, MIT)
 */

export const OPEN_SOURCE_COVER_IMAGES: readonly string[] = [
  'https://picsum.photos/seed/design-systems/1200/800',
  'https://picsum.photos/seed/modern-frontend/1200/800',
  'https://picsum.photos/seed/calm-engineering/1200/800',
  'https://picsum.photos/seed/typescript-architecture/1200/800',
];

export const getCoverImageUrl = (seed: string, width = 1200, height = 800): string => {
  return `https://picsum.photos/seed/${encodeURIComponent(seed)}/${width}/${height}`;
};

export const getAvatarUrl = (seed: string): string => {
  return `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(seed)}`;
};
