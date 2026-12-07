<script setup lang="ts">
import { Clapperboard, Mic, Music2, Shapes, Type } from '@lucide/vue'
import type { Component } from 'vue'
import { computed } from 'vue'
import { useI18n } from '../../../i18n'
import { useStoryflowStore } from '../stores/storyflow'
import StoryflowPreviewControls from './StoryflowPreviewControls.vue'

const store = useStoryflowStore()
const { t } = useI18n()

type TrackId = 'scenes' | 'text' | 'graphics' | 'sfx' | 'voiceover'

const tracks: { id: TrackId; icon: Component; labelKey: `storyflow.timeline.track.${TrackId}` }[] = [
  { id: 'scenes', icon: Clapperboard, labelKey: 'storyflow.timeline.track.scenes' },
  { id: 'text', icon: Type, labelKey: 'storyflow.timeline.track.text' },
  { id: 'graphics', icon: Shapes, labelKey: 'storyflow.timeline.track.graphics' },
  { id: 'sfx', icon: Music2, labelKey: 'storyflow.timeline.track.sfx' },
  { id: 'voiceover', icon: Mic, labelKey: 'storyflow.timeline.track.voiceover' },
]

const durationSec = computed(() => store.scene.durationSec)
const timeSec = computed(() => store.playback.timeSec)

const playheadPct = computed(() => {
  if (durationSec.value <= 0) return 0
  return Math.min(100, Math.max(0, (timeSec.value / durationSec.value) * 100))
})

const tickStep = computed(() => {
  const d = durationSec.value
  if (d <= 8) return 1
  if (d <= 24) return 2
  if (d <= 60) return 5
  if (d <= 180) return 10
  return 30
})

const rulerTicks = computed(() => {
  const step = tickStep.value
  const d = durationSec.value
  const ticks: number[] = []
  for (let t = 0; t <= d + 0.001; t += step) ticks.push(Number(t.toFixed(4)))
  if (ticks[ticks.length - 1] !== d) ticks.push(d)
  return ticks
})

const textElements = computed(() => store.scene.elements.filter((el) => el.kind === 'text'))
const graphicElements = computed(() => store.scene.elements.filter((el) => el.kind === 'image' || el.kind === 'shape'))

function barStyle(start: number, end: number): Record<string, string> {
  const d = durationSec.value || 1
  const left = (start / d) * 100
  const width = Math.max(0.5, ((end - start) / d) * 100)
  return { left: `${left}%`, width: `${width}%` }
}

function onRulerSeek(event: MouseEvent): void {
  const target = event.currentTarget as HTMLElement
  const rect = target.getBoundingClientRect()
  const ratio = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width))
  store.playback.seek(ratio * durationSec.value)
}

function elementLabel(id: string): string {
  const el = store.scene.elements.find((item) => item.id === id)
  if (!el) return ''
  if (el.kind === 'text') return el.content.trim().slice(0, 24) || t('storyflow.timeline.unnamedText')
  if (el.kind === 'image') return t('storyflow.timeline.imageClip')
  return t('storyflow.timeline.shapeClip')
}
</script>

<template>
  <div class="flex max-h-[min(42vh,320px)] min-h-[220px] shrink-0 flex-col border-t border-zinc-800 bg-zinc-950/90">
    <div class="shrink-0 border-b border-zinc-800/80 px-4 py-2">
      <StoryflowPreviewControls />
    </div>

    <div class="flex min-h-0 flex-1 overflow-hidden">
      <div class="flex w-11 shrink-0 flex-col border-r border-zinc-800/80 bg-zinc-900/50 pt-7">
        <div
          v-for="track in tracks"
          :key="track.id"
          class="flex h-11 shrink-0 items-center justify-center border-b border-zinc-800/40 text-zinc-500"
          :title="t(track.labelKey)"
        >
          <component :is="track.icon" class="size-4" aria-hidden="true" />
        </div>
      </div>

      <div class="relative min-w-0 flex-1 overflow-x-auto overflow-y-hidden">
        <button
          type="button"
          class="relative flex h-7 w-full min-w-[480px] cursor-pointer items-end border-b border-zinc-800/80 px-1"
          :aria-label="t('storyflow.timeline.rulerSeek')"
          @click="onRulerSeek"
        >
          <span
            v-for="tick in rulerTicks"
            :key="tick"
            class="absolute bottom-0 flex flex-col items-center text-[10px] text-zinc-500"
            :style="{ left: `${durationSec > 0 ? (tick / durationSec) * 100 : 0}%`, transform: 'translateX(-50%)' }"
          >
            <span class="mb-0.5 tabular-nums">{{ tick }}s</span>
            <span class="h-2 w-px bg-zinc-600" />
          </span>
          <span
            class="pointer-events-none absolute bottom-0 top-0 z-10 w-0.5 bg-amber-400"
            :style="{ left: `${playheadPct}%` }"
          />
        </button>

        <div class="relative min-w-[480px]">
          <div
            v-for="track in tracks"
            :key="track.id"
            class="relative h-11 border-b border-zinc-800/40 bg-zinc-900/20"
          >
            <span
              class="pointer-events-none absolute bottom-0 top-0 z-10 w-0.5 bg-amber-400/70"
              :style="{ left: `${playheadPct}%` }"
            />

            <template v-if="track.id === 'scenes'">
              <div class="flex h-full gap-0.5 p-1">
                <button
                  v-for="sc in store.doc.scenes"
                  :key="sc.id"
                  type="button"
                  class="min-w-0 overflow-hidden rounded border px-1 text-left text-[10px] transition-colors"
                  :class="
                    sc.id === store.doc.activeSceneId
                      ? 'cursor-pointer border-amber-400/80 bg-amber-400/15 text-amber-100'
                      : 'cursor-pointer border-zinc-700 bg-zinc-800/80 text-zinc-300 hover:border-zinc-500'
                  "
                  :style="{ flex: sc.durationSec }"
                  :title="sc.name"
                  @click="store.setActiveScene(sc.id)"
                >
                  <span class="block truncate font-medium">{{ sc.name }}</span>
                  <span class="text-zinc-500">{{ sc.durationSec }}s</span>
                </button>
              </div>
            </template>

            <template v-else-if="track.id === 'text'">
              <button
                v-for="el in textElements"
                :key="el.id"
                type="button"
                class="absolute top-1 bottom-1 cursor-pointer overflow-hidden rounded border border-teal-600/50 bg-teal-600/25 px-1 text-[10px] text-teal-50 hover:bg-teal-600/40"
                :class="el.id === store.selectedElementId ? 'ring-1 ring-teal-300' : ''"
                :style="barStyle(el.startTime, el.endTime)"
                :title="elementLabel(el.id)"
                @click="store.selectElement(el.id)"
              >
                <span class="block truncate">{{ elementLabel(el.id) }}</span>
              </button>
            </template>

            <template v-else-if="track.id === 'graphics'">
              <button
                v-for="el in graphicElements"
                :key="el.id"
                type="button"
                class="absolute top-1 bottom-1 cursor-pointer overflow-hidden rounded border border-sky-600/50 bg-sky-700/30 px-1 text-[10px] text-sky-50 hover:bg-sky-700/45"
                :class="el.id === store.selectedElementId ? 'ring-1 ring-sky-300' : ''"
                :style="barStyle(el.startTime, el.endTime)"
                :title="elementLabel(el.id)"
                @click="store.selectElement(el.id)"
              >
                <span class="block truncate">{{ elementLabel(el.id) }}</span>
              </button>
            </template>

            <template v-else>
              <div class="flex h-full items-center px-2 text-[10px] text-zinc-600">
                {{ t('storyflow.timeline.trackComingSoon') }}
              </div>
            </template>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>