import { HugeiconsIcon } from '@hugeicons/vue'
import type { IconArray } from '@hugeicons/vue'
import { defineComponent, h } from 'vue'

/** `@hugeicons/core-free-icons` exports deeply readonly `IconSvgObject`; runtime accepts either shape. */
export type HugeiconIconInput =
  | IconArray
  | readonly (readonly [string, Readonly<Record<string, string | number>>])[]

/** Wraps a Hugeicons stroke icon for Lucide-style use (`<X :size="16" class="…" />`). */
export function createHugeicon(icon: HugeiconIconInput, displayName?: string) {
  return defineComponent({
    name: displayName ?? 'Hugeicon',
    inheritAttrs: false,
    props: {
      size: { type: [Number, String], default: undefined },
      strokeWidth: { type: [Number, String], default: undefined },
    },
    setup(props, { attrs }) {
      return () => {
        const { size: attrSize, strokeWidth: attrStroke, ...rest } = attrs
        const sizeRaw = props.size ?? attrSize
        const dim =
          sizeRaw !== undefined && sizeRaw !== '' ? Number(sizeRaw) : undefined
        const strokeWidth = Number(
          props.strokeWidth ?? attrStroke ?? 1.75,
        )

        return h(HugeiconsIcon, {
          ...rest,
          icon: icon as IconArray,
          color: 'currentColor',
          strokeWidth,
          ...(dim != null && !Number.isNaN(dim) ? { width: dim, height: dim } : {}),
        })
      }
    },
  })
}