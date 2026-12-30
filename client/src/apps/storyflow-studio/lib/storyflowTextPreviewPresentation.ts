import type { ElementVisualState } from '@shared/storyflowAnimationTimeline'
import type { AnimationPresentation } from '@shared/storyflowPresentation'
import { storyflowTextElementWrapperPaint } from '@shared/storyflowTextExportPaint'
import type { StoryflowTextElement } from '@shared/storyflowProject'

/** Canvas text preview wrapper — matches {@link storyflowTextElementWrapperPaint} in export. */
export function storyflowTextAnimationPresentation(
  element: StoryflowTextElement,
  state: ElementVisualState,
  reducedMotion: boolean,
): AnimationPresentation {
  if (state.hidden) {
    return {
      classNames: [],
      style: { opacity: '0', visibility: 'hidden', pointerEvents: 'none' },
      hidden: true,
    }
  }
  if (reducedMotion) {
    return {
      classNames: [],
      style: { opacity: String(state.opacityMultiplier), visibility: 'visible' },
      hidden: false,
    }
  }
  const paint = storyflowTextElementWrapperPaint(element, state)
  if (paint.opacity <= 0.0001) {
    return {
      classNames: [],
      style: { opacity: '0', visibility: 'hidden' },
      hidden: true,
    }
  }
  const style: Record<string, string> = {
    opacity: String(paint.opacity),
    visibility: 'visible',
  }
  if (paint.scale !== 1 || paint.translateX !== 0 || paint.translateY !== 0) {
    const tx = paint.translateX * 100
    const ty = paint.translateY * 100
    style.transform = `translate(${tx}%, ${ty}%) scale(${paint.scale})`
  }
  return { classNames: [], style, hidden: false }
}