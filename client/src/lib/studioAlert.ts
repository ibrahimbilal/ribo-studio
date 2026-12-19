import { reactive, readonly } from 'vue'

export type StudioAlertRequest = {
  title: string
  description?: string
  message?: string
  confirmLabel: string
  cancelLabel: string
  destructive?: boolean
}

const state = reactive({
  open: false,
  request: null as StudioAlertRequest | null,
})

let resolvePending: ((value: boolean) => void) | null = null

export const studioAlertState = readonly(state)

/** Promise-based confirm dialog (rendered by `StudioAlertHost` in `App.vue`). */
export function studioConfirm(request: StudioAlertRequest): Promise<boolean> {
  return new Promise((resolve) => {
    if (state.open) {
      resolve(false)
      return
    }
    resolvePending = resolve
    state.request = request
    state.open = true
  })
}

export function finishStudioAlert(confirmed: boolean): void {
  state.open = false
  const done = resolvePending
  resolvePending = null
  state.request = null
  done?.(confirmed)
}