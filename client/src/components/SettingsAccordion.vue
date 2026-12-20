<script setup lang="ts">
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/shadcn/accordion'
import { ref, useId, watch } from 'vue'

const props = withDefaults(defineProps<{ title: string; open?: boolean }>(), {
  open: false,
})

const sectionId = useId()
const accordionValue = ref<string | undefined>(props.open ? sectionId : undefined)

watch(
  () => props.open,
  (value) => {
    accordionValue.value = value ? sectionId : undefined
  },
)
</script>

<template>
  <Accordion
    v-model="accordionValue"
    type="single"
    collapsible
    class="settings-accordion"
  >
    <AccordionItem :value="sectionId">
      <AccordionTrigger class="section-label px-4 py-3 hover:bg-white/[0.03] hover:no-underline">
        {{ props.title }}
      </AccordionTrigger>
      <AccordionContent class="px-2 pb-4">
        <div class="flex flex-col gap-3">
          <slot />
        </div>
      </AccordionContent>
    </AccordionItem>
  </Accordion>
</template>