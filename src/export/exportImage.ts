import { Box, type Editor, type TLShapeId } from 'tldraw'
import { isSlideFrame } from '../stamps/SlideFrameShape'

function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

/** Custom board background colour stored in the document meta, if any. */
export function getBoardBackground(editor: Editor): string | null {
  const meta = editor.getDocumentSettings().meta as { backgroundColor?: unknown }
  return typeof meta.backgroundColor === 'string' ? meta.backgroundColor : null
}

/**
 * tldraw's exporter paints its theme background, not ours, so when the board
 * has a custom colour we export transparently and composite onto that colour.
 */
async function renderPng(
  editor: Editor,
  ids: Parameters<Editor['toImage']>[0],
  opts: Omit<NonNullable<Parameters<Editor['toImage']>[1]>, 'format' | 'background'> = {},
): Promise<Blob | null> {
  const bg = getBoardBackground(editor)
  const result = await editor.toImage(ids, { ...opts, format: 'png', background: !bg })
  const blob = (result as { blob?: Blob }).blob
  if (!blob || !bg) return blob ?? null

  const bitmap = await createImageBitmap(blob)
  const canvas = document.createElement('canvas')
  canvas.width = bitmap.width
  canvas.height = bitmap.height
  const ctx = canvas.getContext('2d')
  if (!ctx) return blob
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(bitmap, 0, 0)
  bitmap.close()
  return new Promise(resolve => canvas.toBlob(b => resolve(b ?? blob), 'image/png'))
}

/** Page shapes to export: everything except slide-frame guides. */
function exportableIds(editor: Editor): TLShapeId[] {
  return [...editor.getCurrentPageShapeIds()].filter(id => !isSlideFrame(editor.getShape(id)))
}

export async function exportPng(editor: Editor, name: string): Promise<void> {
  const ids = exportableIds(editor)
  if (!ids.length) return
  const blob = await renderPng(editor, ids)
  if (!blob) return
  download(blob, `${name}.png`)
}


const SLIDE_ASPECT = 16 / 9
const SLIDE_PADDING = 32

export type SlideScreenshotResult = 'copied' | 'downloaded' | 'empty'

/**
 * Capture the shapes currently on screen, framed at a 16:9 slide aspect ratio.
 * In 'clipboard' mode the PNG is copied (ready to paste into Google Slides);
 * falls back to a download if the clipboard is unavailable.
 */
export async function exportSlideScreenshot(
  editor: Editor,
  name: string,
  mode: 'clipboard' | 'download',
): Promise<SlideScreenshotResult> {
  const viewport = editor.getViewportPageBounds()
  const pageId = editor.getCurrentPageId()

  const ids = exportableIds(editor).filter(id => {
    const shape = editor.getShape(id)
    if (!shape || shape.parentId !== pageId) return false
    if (editor.isShapeHidden(shape)) return false
    const b = editor.getShapePageBounds(id)
    return !!b && b.collides(viewport)
  })
  if (!ids.length) return 'empty'

  // Union of visible shapes, clipped to what's on screen
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
  for (const id of ids) {
    const b = editor.getShapePageBounds(id)!
    minX = Math.min(minX, b.minX)
    minY = Math.min(minY, b.minY)
    maxX = Math.max(maxX, b.maxX)
    maxY = Math.max(maxY, b.maxY)
  }
  minX = Math.max(minX, viewport.minX) - SLIDE_PADDING
  minY = Math.max(minY, viewport.minY) - SLIDE_PADDING
  maxX = Math.min(maxX, viewport.maxX) + SLIDE_PADDING
  maxY = Math.min(maxY, viewport.maxY) + SLIDE_PADDING

  // Expand the short side so the frame is exactly 16:9, centred on the content
  let w = maxX - minX
  let h = maxY - minY
  const cx = minX + w / 2
  const cy = minY + h / 2
  if (w / h > SLIDE_ASPECT) h = w / SLIDE_ASPECT
  else w = h * SLIDE_ASPECT
  const bounds = new Box(cx - w / 2, cy - h / 2, w, h)

  const blob = await renderPng(editor, ids, { bounds, padding: 0, pixelRatio: 2 })
  if (!blob) return 'empty'

  if (mode === 'clipboard') {
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
      return 'copied'
    } catch (e) {
      console.warn('Clipboard write failed, downloading instead', e)
    }
  }
  download(blob, `${name}-slide.png`)
  return 'downloaded'
}
