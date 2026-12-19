export type GoogleFontCategory = 'Sans' | 'Serif' | 'Display' | 'Handwriting' | 'Mono';

export interface GoogleFontOption {
  name: string;
  category: GoogleFontCategory;
  value: string;
}

const RAW_GOOGLE_FONTS: Array<[string, GoogleFontCategory]> = [
  // Sans-Serif (40)
  ['Inter', 'Sans'],
  ['Roboto', 'Sans'],
  ['Open Sans', 'Sans'],
  ['Lato', 'Sans'],
  ['Montserrat', 'Sans'],
  ['Poppins', 'Sans'],
  ['Nunito', 'Sans'],
  ['Nunito Sans', 'Sans'],
  ['Raleway', 'Sans'],
  ['Ubuntu', 'Sans'],
  ['Rubik', 'Sans'],
  ['Work Sans', 'Sans'],
  ['DM Sans', 'Sans'],
  ['Plus Jakarta Sans', 'Sans'],
  ['Manrope', 'Sans'],
  ['Outfit', 'Sans'],
  ['Space Grotesk', 'Sans'],
  ['Figtree', 'Sans'],
  ['Quicksand', 'Sans'],
  ['Karla', 'Sans'],
  ['Mulish', 'Sans'],
  ['Barlow', 'Sans'],
  ['Hind', 'Sans'],
  ['Josefin Sans', 'Sans'],
  ['Cabin', 'Sans'],
  ['Oxygen', 'Sans'],
  ['Varela Round', 'Sans'],
  ['Lexend', 'Sans'],
  ['Source Sans 3', 'Sans'],
  ['PT Sans', 'Sans'],
  ['Noto Sans', 'Sans'],
  ['Fira Sans', 'Sans'],
  ['IBM Plex Sans', 'Sans'],
  ['Public Sans', 'Sans'],
  ['Sora', 'Sans'],
  ['Urbanist', 'Sans'],
  ['Archivo', 'Sans'],
  ['Assistant', 'Sans'],
  ['Heebo', 'Sans'],
  ['Titillium Web', 'Sans'],

  // Serif (28)
  ['Lora', 'Serif'],
  ['Merriweather', 'Serif'],
  ['Playfair Display', 'Serif'],
  ['PT Serif', 'Serif'],
  ['Libre Baskerville', 'Serif'],
  ['EB Garamond', 'Serif'],
  ['Crimson Pro', 'Serif'],
  ['Crimson Text', 'Serif'],
  ['Cormorant Garamond', 'Serif'],
  ['Bitter', 'Serif'],
  ['Arvo', 'Serif'],
  ['Domine', 'Serif'],
  ['Spectral', 'Serif'],
  ['Newsreader', 'Serif'],
  ['Source Serif 4', 'Serif'],
  ['IBM Plex Serif', 'Serif'],
  ['Noto Serif', 'Serif'],
  ['Cardo', 'Serif'],
  ['Vollkorn', 'Serif'],
  ['Fraunces', 'Serif'],
  ['Bodoni Moda', 'Serif'],
  ['Cinzel', 'Serif'],
  ['Zilla Slab', 'Serif'],
  ['Rokkitt', 'Serif'],
  ['Alegreya', 'Serif'],
  ['Gelasio', 'Serif'],
  ['Literata', 'Serif'],
  ['Instrument Serif', 'Serif'],

  // Display (18)
  ['Bebas Neue', 'Display'],
  ['Oswald', 'Display'],
  ['Anton', 'Display'],
  ['Righteous', 'Display'],
  ['Abril Fatface', 'Display'],
  ['Syne', 'Display'],
  ['Unbounded', 'Display'],
  ['Bricolage Grotesque', 'Display'],
  ['Comfortaa', 'Display'],
  ['Fredoka', 'Display'],
  ['Lobster', 'Display'],
  ['Pacifico', 'Display'],
  ['Alfa Slab One', 'Display'],
  ['Russo One', 'Display'],
  ['Staatliches', 'Display'],
  ['Teko', 'Display'],
  ['Bangers', 'Display'],
  ['Yeseva One', 'Display'],

  // Handwriting / Script (10)
  ['Dancing Script', 'Handwriting'],
  ['Caveat', 'Handwriting'],
  ['Shadows Into Light', 'Handwriting'],
  ['Indie Flower', 'Handwriting'],
  ['Amatic SC', 'Handwriting'],
  ['Patrick Hand', 'Handwriting'],
  ['Kalam', 'Handwriting'],
  ['Satisfy', 'Handwriting'],
  ['Great Vibes', 'Handwriting'],
  ['Sacramento', 'Handwriting'],

  // Monospace (10)
  ['JetBrains Mono', 'Mono'],
  ['Fira Code', 'Mono'],
  ['Source Code Pro', 'Mono'],
  ['IBM Plex Mono', 'Mono'],
  ['Roboto Mono', 'Mono'],
  ['Space Mono', 'Mono'],
  ['Inconsolata', 'Mono'],
  ['Ubuntu Mono', 'Mono'],
  ['Courier Prime', 'Mono'],
  ['DM Mono', 'Mono'],
];

const cssFallbackFor = (category: GoogleFontCategory): string => {
  if (category === 'Serif') return 'serif';
  if (category === 'Mono') return 'monospace';
  if (category === 'Handwriting') return 'cursive';
  return 'sans-serif';
};

export const GOOGLE_FONTS: GoogleFontOption[] = RAW_GOOGLE_FONTS.map(([name, category]) => ({
  name,
  category,
  value: `'${name}', ${cssFallbackFor(category)}`,
}));

const loadedFontNames = new Set<string>();

/**
 * Dynamically loads a Google Font stylesheet into document.head once per font.
 */
export const loadGoogleFont = (fontNameOrCss: string): void => {
  if (typeof document === 'undefined' || !fontNameOrCss) return;
  const cleanName = fontNameOrCss
    .split(',')[0]
    .replace(/['"]/g, '')
    .trim();

  if (!cleanName) return;
  const match = GOOGLE_FONTS.find((f) => f.name.toLowerCase() === cleanName.toLowerCase());
  if (!match || loadedFontNames.has(match.name)) return;

  loadedFontNames.add(match.name);
  const existing = document.querySelector(`link[data-google-font="${match.name}"]`);
  if (existing) return;

  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.setAttribute('data-google-font', match.name);
  link.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(match.name).replace(
    /%20/g,
    '+'
  )}:wght@400;500;600;700&display=swap`;
  document.head.appendChild(link);
};

/**
 * Scans serialized Lexical JSON for font-family styles and loads any referenced Google Fonts.
 */
export const loadGoogleFontsFromEditorState = (editorStateJson?: string): void => {
  if (!editorStateJson) return;
  const matches = editorStateJson.match(/font-family:\s*([^;"']+)/gi);
  if (!matches) return;
  for (const m of matches) {
    const raw = m.replace(/font-family:\s*/i, '').trim();
    loadGoogleFont(raw);
  }
};
