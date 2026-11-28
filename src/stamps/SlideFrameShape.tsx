import {
  BaseBoxShapeUtil,
  HTMLContainer,
  Rectangle2d,
  createShapeId,
  type Editor,
  type RecordProps,
  type TLBaseShape,
} from 'tldraw'
import { T } from '@tldraw/validate'

// A 16:9 guide outline. Drop it over content, then take a manual screenshot
// lined up with its edges. It's a hollow outline (clicks inside reach the
// shapes underneath), keeps its aspect ratio when resized, and never appears
// in image exports.

export const SLIDE_FRAME_TYPE = 'slide-frame' as const
export const SLIDE_ASPECT = 16 / 9

export type SlideFrameShape = TLBaseShape<typeof SLIDE_FRAME_TYPE, { w: number; h: number }>

export function isSlideFrame(shape: { type: string } | undefined): boolean {
  return shape?.type === SLIDE_FRAME_TYPE
}

const FRAME_COLOR = '#e8590c'

export class SlideFrameShapeUtil extends BaseBoxShapeUtil<SlideFrameShape> {
  static override type = SLIDE_FRAME_TYPE

  static override props: RecordProps<SlideFrameShape> = {
    w: T.nonZeroNumber,
    h: T.nonZeroNumber,
  }

  override getDefaultProps() {
    return { w: 960, h: 540 }
  }

  override getGeometry(shape: SlideFrameShape) {
    // Not filled: only the outline is hit-testable.
    return new Rectangle2d({ width: shape.props.w, height: shape.props.h, isFilled: false })
  }

  override isAspectRatioLocked() {
    return true
  }

  override hideRotateHandle() {
    return true
  }

  override canEdit() {
    return false
  }

  override canBind() {
    return false
  }

  // Guides are never part of an exported image.
  override toSvg() {
    return null
  }

  override component(shape: SlideFrameShape) {
    const { w, h } = shape.props
    const zoom = this.editor.getZoomLevel()
    // Keep the outline and label a constant on-screen size at any zoom.
    const stroke = 2 / zoom
    return (
      <HTMLContainer style={{ pointerEvents: 'none' }}>
        <div
          style={{
            position: 'absolute',
            inset: 0,
            width: w,
            height: h,
            border: `${stroke}px dashed ${FRAME_COLOR}`,
            boxSizing: 'border-box',
          }}
        />
        <div
          style={{
            position: 'absolute',
            left: 0,
            bottom: '100%',
            transform: `scale(${1 / zoom})`,
            transformOrigin: 'bottom left',
            marginBottom: 4 / zoom,
            whiteSpace: 'nowrap',
            font: '600 12px/1.2 system-ui, sans-serif',
            color: FRAME_COLOR,
          }}
        >
          Slide frame 16:9
        </div>
      </HTMLContainer>
    )
  }

  override indicator(shape: SlideFrameShape) {
    return <rect width={shape.props.w} height={shape.props.h} />
  }
}

/** Drop a slide frame covering most of the current view, centred. */
export function createSlideFrame(editor: Editor) {
  const view = editor.getViewportPageBounds()
  let w = view.w * 0.8
  let h = w / SLIDE_ASPECT
  if (h > view.h * 0.8) {
    h = view.h * 0.8
    w = h * SLIDE_ASPECT
  }
  const id = createShapeId()
  editor.createShapes([{
    id,
    type: SLIDE_FRAME_TYPE,
    x: view.midX - w / 2,
    y: view.midY - h / 2,
    props: { w, h },
  } as never])
  editor.setCurrentTool('select')
  editor.select(id)
}
