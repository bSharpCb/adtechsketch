// BoardSharp text fonts.
//
// tldraw's font style has four fixed slots (draw / sans / serif / mono). We
// repurpose two of them and hide the others:
//   sans  → Moderat (default)
//   serif → DM Sans
//
// Moderat is a licensed font: its files live in public/fonts/moderat/, which is
// gitignored. If they're missing, the CSS font stack falls back to DM Sans.
// Moderat ships without an italic, so we let the browser synthesise one.

import { DefaultFontFaces, DefaultFontStyle, type TLEditorAssetUrls } from 'tldraw'

import dmSansRegular from '@fontsource/dm-sans/files/dm-sans-latin-400-normal.woff2?url'
import dmSansItalic from '@fontsource/dm-sans/files/dm-sans-latin-400-italic.woff2?url'
import dmSansBold from '@fontsource/dm-sans/files/dm-sans-latin-700-normal.woff2?url'
import dmSansBoldItalic from '@fontsource/dm-sans/files/dm-sans-latin-700-italic.woff2?url'

const moderatRegular = '/fonts/moderat/moderat-regular.woff'
const moderatBold = '/fonts/moderat/moderat-bold.woff'

export type BoardFont = 'sans' | 'serif'

export const BOARD_FONTS: { id: BoardFont; label: string }[] = [
  { id: 'sans', label: 'Moderat' },
  { id: 'serif', label: 'DM Sans' },
]

export const DEFAULT_BOARD_FONT: BoardFont = 'sans'

export const FONT_ASSET_URLS: TLEditorAssetUrls['fonts'] = {
  tldraw_sans: moderatRegular,
  tldraw_sans_bold: moderatBold,
  // Unused: the italic faces below are detached from the family (see note).
  tldraw_sans_italic: moderatRegular,
  tldraw_sans_italic_bold: moderatBold,
  tldraw_serif: dmSansRegular,
  tldraw_serif_bold: dmSansBold,
  tldraw_serif_italic: dmSansItalic,
  tldraw_serif_italic_bold: dmSansBoldItalic,
}

// Moderat has no italic files. If tldraw registered an "italic" face pointing
// at the upright file, italic text would render upright. Moving those faces to
// an unused family leaves tldraw_sans without an italic face, so the browser
// synthesises a slanted one instead. These are the same objects tldraw preloads
// (allDefaultFontFaces), so this must run before <Tldraw> mounts — it does,
// because it executes when this module is imported.
for (const face of Object.values(DefaultFontFaces.tldraw_sans.italic)) {
  ;(face as { family: string }).family = 'boardsharp_unused_italic'
}

DefaultFontStyle.setDefaultValue(DEFAULT_BOARD_FONT)
