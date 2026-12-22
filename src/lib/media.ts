/**
 * Media & image providers:
 * - Image search library: Unsplash (https://unsplash.com)
 * - Cover / article fallback presets: Lorem Picsum (https://picsum.photos)
 * - User avatars: DiceBear Avataaars SVG (https://www.dicebear.com, MIT)
 */

export interface UnsplashImage {
  id: string;
  title: string;
  url: string;
  thumbnail: string;
  creator: string;
}

export const searchUnsplashImages = async (
  query: string,
  pageSize = 12
): Promise<UnsplashImage[]> => {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const accessKey = import.meta.env.UNSPLASH_ACCESS_KEY || '';
  if (!accessKey || accessKey.includes('your-unsplash-access-key')) {
    throw new Error('Unsplash Access Key (UNSPLASH_ACCESS_KEY) is not configured in .env.local');
  }

  const endpoint = `https://api.unsplash.com/search/photos?query=${encodeURIComponent(
    trimmed
  )}&per_page=${pageSize}&client_id=${encodeURIComponent(accessKey)}`;

  const response = await fetch(endpoint);
  if (!response.ok) {
    throw new Error(`Unsplash search failed (${response.status})`);
  }

  const data = (await response.json()) as {
    results?: Array<{
      id?: string;
      alt_description?: string | null;
      description?: string | null;
      urls?: {
        regular?: string;
        small?: string;
      };
      user?: {
        name?: string;
      };
    }>;
  };

  return (data.results || [])
    .filter((item) => Boolean(item.id && (item.urls?.regular || item.urls?.small)))
    .map((item) => ({
      id: item.id!,
      title: item.alt_description || item.description || 'Unsplash Photo',
      url: item.urls?.regular || item.urls?.small || '',
      thumbnail: item.urls?.small || item.urls?.regular || '',
      creator: item.user?.name || 'Unsplash Creator',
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

export const MAX_IMAGE_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

/**
 * Validates and converts a Google Drive share link into a direct image preview URL.
 * Returns null for any non-Google Drive URL or missing file ID.
 */
export const parseGoogleDriveImageUrl = (
  rawUrl: string
): { directUrl: string; fileId: string } | null => {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;

  const host = parsed.hostname.toLowerCase();
  if (host !== 'drive.google.com' && host !== 'lh3.googleusercontent.com') {
    return null;
  }

  let fileId = '';
  if (host === 'lh3.googleusercontent.com') {
    const match = parsed.pathname.match(/^\/d\/([A-Za-z0-9_-]{10,})/);
    if (match) fileId = match[1];
  } else {
    const pathMatch = parsed.pathname.match(/\/file\/d\/([A-Za-z0-9_-]{10,})/);
    if (pathMatch) {
      fileId = pathMatch[1];
    } else {
      const idParam = parsed.searchParams.get('id');
      if (idParam && /^[A-Za-z0-9_-]{10,}$/.test(idParam)) {
        fileId = idParam;
      }
    }
  }

  if (!fileId) return null;
  return {
    fileId,
    directUrl: `https://lh3.googleusercontent.com/d/${fileId}`,
  };
};

const TRUSTED_DRIVE_HOST_PATTERNS: RegExp[] = [
  // Google
  /^drive\.google\.com$/,
  /(^|\.)googleusercontent\.com$/,
  /^photos\.google\.com$/,
  /^photos\.app\.goo\.gl$/,
  /^storage\.googleapis\.com$/,
  // Microsoft
  /^onedrive\.live\.com$/,
  /^1drv\.ms$/,
  /(^|\.)1drv\.com$/,
  /(^|\.)sharepoint\.com$/,
  // Apple
  /(^|\.)icloud\.com$/,
  /(^|\.)icloud-content\.com$/,
  // Dropbox & Box & pCloud
  /(^|\.)dropbox\.com$/,
  /^dl\.dropboxusercontent\.com$/,
  /(^|\.)box\.com$/,
  /^dl\.boxcloud\.com$/,
  /(^|\.)pcloud\.com$/,
  /(^|\.)filedn\.com$/,
  // Jio & Zoho
  /(^|\.)jiocloud\.com$/,
  /(^|\.)zoho\.com$/,
  /(^|\.)zoho\.in$/,
  /(^|\.)zohopublic\.com$/,
  /(^|\.)zohopublic\.in$/,
  // Cloud Object Storage & Developer CDNs
  /^firebasestorage\.googleapis\.com$/,
  /(^|\.)firebasestorage\.app$/,
  /(^|\.)r2\.dev$/,
  /(^|\.)r2\.cloudflarestorage\.com$/,
  /(^|\.)s3\.amazonaws\.com$/,
  /^s3\.[a-z0-9-]+\.amazonaws\.com$/,
  /(^|\.)digitaloceanspaces\.com$/,
  /^res\.cloudinary\.com$/,
  /^raw\.githubusercontent\.com$/,
  /^user-images\.githubusercontent\.com$/,
  /^private-user-images\.githubusercontent\.com$/,
  /^i\.imgur\.com$/,
  // Built-in platform media
  /^images\.unsplash\.com$/,
  /^picsum\.photos$/,
  /^api\.dicebear\.com$/,
];

export const isTrustedDriveHost = (hostname: string): boolean => {
  const host = hostname.toLowerCase();
  return TRUSTED_DRIVE_HOST_PATTERNS.some((pattern) => pattern.test(host));
};

export const getTrustedCloudProviderLabel = (hostname: string): string => {
  const host = hostname.toLowerCase();
  if (host === 'drive.google.com' || host.endsWith('.googleusercontent.com')) return 'Google Drive';
  if (host.includes('photos.google') || host === 'photos.app.goo.gl') return 'Google Photos';
  if (host === 'storage.googleapis.com') return 'Google Cloud Storage';
  if (host.includes('onedrive') || host.includes('1drv') || host.includes('sharepoint')) return 'Microsoft OneDrive';
  if (host.includes('icloud')) return 'Apple iCloud';
  if (host.includes('dropbox')) return 'Dropbox';
  if (host.includes('box.com') || host.includes('boxcloud')) return 'Box';
  if (host.includes('pcloud') || host.includes('filedn')) return 'pCloud';
  if (host.includes('jiocloud')) return 'JioCloud';
  if (host.includes('zoho')) return 'Zoho WorkDrive';
  if (host.includes('firebasestorage')) return 'Firebase Storage';
  if (host.includes('r2.dev') || host.includes('r2.cloudflarestorage')) return 'Cloudflare R2';
  if (host.includes('amazonaws.com')) return 'AWS S3';
  if (host.includes('digitaloceanspaces')) return 'DigitalOcean Spaces';
  if (host.includes('cloudinary')) return 'Cloudinary';
  if (host.includes('githubusercontent')) return 'GitHub';
  if (host === 'i.imgur.com') return 'Imgur';
  if (host === 'images.unsplash.com') return 'Unsplash';
  if (host === 'picsum.photos') return 'Lorem Picsum';
  return hostname;
};

export interface ParsedCloudImage {
  provider: string;
  directUrl: string;
  fallbackUrls: string[];
}

export const parseTrustedCloudImageUrl = (rawUrl: string): ParsedCloudImage | null => {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return null;
  }

  const host = parsed.hostname.toLowerCase();
  if (!isTrustedDriveHost(host)) {
    return null;
  }

  const provider = getTrustedCloudProviderLabel(host);

  if (host === 'drive.google.com') {
    const gdrive = parseGoogleDriveImageUrl(trimmed);
    if (!gdrive) return null;
    return {
      provider,
      directUrl: gdrive.directUrl,
      fallbackUrls: [
        `https://lh3.googleusercontent.com/d/${gdrive.fileId}`,
        `https://drive.google.com/thumbnail?id=${gdrive.fileId}&sz=w1600`,
        `https://drive.google.com/uc?export=view&id=${gdrive.fileId}`,
      ],
    };
  }

  if (host === 'dropbox.com' || host === 'www.dropbox.com') {
    const nextUrl = new URL(parsed.href);
    nextUrl.searchParams.delete('dl');
    nextUrl.searchParams.set('raw', '1');
    return {
      provider,
      directUrl: nextUrl.toString(),
      fallbackUrls: [nextUrl.toString()],
    };
  }

  return {
    provider,
    directUrl: parsed.href,
    fallbackUrls: [parsed.href],
  };
};

/**
 * Validates that an image URL belongs to a trusted drive/storage provider,
 * and converts share links (e.g. Google Drive, Dropbox) to direct preview URLs.
 */
export const normalizeTrustedImageUrl = (rawUrl: string): string | null => {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return trimmed;
  }

  const parsedCloud = parseTrustedCloudImageUrl(trimmed);
  return parsedCloud ? parsedCloud.directUrl : null;
};

export interface ParsedYouTubeVideo {
  videoId: string;
  watchUrl: string;
  embedUrl: string;
  thumbnailUrl: string;
  maxResThumbnailUrl: string;
}

/**
 * Parses a YouTube watch, share, shorts, or embed URL into validated video metadata & thumbnails.
 */
export const parseYouTubeVideoUrl = (rawUrl: string): ParsedYouTubeVideo | null => {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return null;
  }

  const host = parsed.hostname.toLowerCase();
  let videoId: string | null = null;

  if (host === 'youtu.be') {
    const seg = parsed.pathname.split('/').filter(Boolean)[0];
    if (seg) videoId = seg;
  } else if (
    host === 'youtube.com' ||
    host === 'www.youtube.com' ||
    host === 'm.youtube.com' ||
    host === 'youtube-nocookie.com' ||
    host === 'www.youtube-nocookie.com'
  ) {
    if (parsed.pathname === '/watch') {
      videoId = parsed.searchParams.get('v');
    } else {
      const match = parsed.pathname.match(/^\/(?:embed|shorts|live|v)\/([A-Za-z0-9_-]{11})/);
      if (match) videoId = match[1];
    }
  }

  if (!videoId || !/^[A-Za-z0-9_-]{11}$/.test(videoId)) {
    return null;
  }

  return {
    videoId,
    watchUrl: `https://www.youtube.com/watch?v=${videoId}`,
    embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0`,
    thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
    maxResThumbnailUrl: `https://i.ytimg.com/vi/${videoId}/maxresdefault.jpg`,
  };
};

export const isSafeImageUrl = (url: string): boolean => {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return true;
  }
  // Allow safe same-origin relative paths (e.g. /pwa-192x192.png), blocking protocol-relative //
  if (/^\/(?!\/)[^\s"'<>]+$/.test(trimmed)) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
};

/**
 * Resizes a local image file in the browser so it stays lightweight for Firestore storage.
 */
export const readImageFileAsDataUrl = (file: File, maxDimension = 800): Promise<string> => {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Please select a valid image file'));
      return;
    }
    if (file.size > MAX_IMAGE_UPLOAD_BYTES) {
      reject(new Error('Image file must be 5 MB or smaller'));
      return;
    }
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
