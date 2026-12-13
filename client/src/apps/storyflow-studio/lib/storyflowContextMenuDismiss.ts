import { type InjectionKey, inject, onBeforeUnmount } from 'vue'

export type StoryflowContextMenuDismissRegistry = {
  dismissAll: () => void
  register: (handler: () => void) => () => void
}

export const storyflowContextMenuDismissKey: InjectionKey<StoryflowContextMenuDismissRegistry> = Symbol(
  'storyflowContextMenuDismiss',
)

let suppressDismissUntil = 0

export function markStoryflowContextMenuOpening(): void {
  suppressDismissUntil = performance.now() + 250
}

export function createStoryflowContextMenuDismissRegistry(): StoryflowContextMenuDismissRegistry {
  const handlers = new Set<() => void>()

  function dismissAll(): void {
    for (const handler of [...handlers]) handler()
  }

  function register(handler: () => void): () => void {
    handlers.add(handler)
    return () => {
      handlers.delete(handler)
    }
  }

  return { dismissAll, register }
}

export function useStoryflowContextMenuCoordinator() {
  const registry = inject(storyflowContextMenuDismissKey, null)

  function dismissAll(): void {
    registry?.dismissAll()
  }

  function onGlobalDismiss(handler: () => void): void {
    if (!registry) return
    const unregister = registry.register(handler)
    onBeforeUnmount(unregister)
  }

  return { dismissAll, onGlobalDismiss, markOpening: markStoryflowContextMenuOpening }
}

export function installStoryflowContextMenuDismissListener(registry: StoryflowContextMenuDismissRegistry): () => void {
  function isInsideAnyMenu(event: Event): boolean {
    return event.composedPath().some(
      (node) => node instanceof HTMLElement && node.dataset.appStudioContextMenu !== undefined,
    )
  }

  function onPointerDown(event: Event) {
    if (performance.now() < suppressDismissUntil) return
    if (isInsideAnyMenu(event)) return
    registry.dismissAll()
  }

  window.addEventListener('pointerdown', onPointerDown, true)
  return () => {
    window.removeEventListener('pointerdown', onPointerDown, true)
  }
}