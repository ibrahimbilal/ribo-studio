<script setup lang="ts">
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/shadcn/accordion'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/shadcn/alert-dialog'
import { Badge } from '@/components/shadcn/badge'
import type { BadgeVariants } from '@/components/shadcn/badge'
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/shadcn/breadcrumb'
import { Button } from '@/components/shadcn/button'
import type { ButtonVariants } from '@/components/shadcn/button'
import { Checkbox } from '@/components/shadcn/checkbox'
import {
  ContextMenu,
  ContextMenuCheckboxItem,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuLabel,
  ContextMenuRadioGroup,
  ContextMenuRadioItem,
  ContextMenuSeparator,
  ContextMenuShortcut,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  ContextMenuTrigger,
} from '@/components/shadcn/context-menu'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogScrollContent,
  DialogTitle,
  DialogTrigger,
} from '@/components/shadcn/dialog'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '@/components/shadcn/dropdown-menu'
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/shadcn/empty'
import type { EmptyMediaVariants } from '@/components/shadcn/empty'
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSeparator,
  FieldSet,
} from '@/components/shadcn/field'
import type { FieldVariants } from '@/components/shadcn/field'
import { Input } from '@/components/shadcn/input'
import { Label } from '@/components/shadcn/label'
import {
  NumberField,
  NumberFieldContent,
  NumberFieldDecrement,
  NumberFieldIncrement,
  NumberFieldInput,
} from '@/components/shadcn/number-field'
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from '@/components/shadcn/popover'
import { Progress } from '@/components/shadcn/progress'
import { ScrollArea } from '@/components/shadcn/scroll-area'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from '@/components/shadcn/select'
import { Separator } from '@/components/shadcn/separator'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/shadcn/sheet'
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@/components/shadcn/sidebar'
import type { SidebarMenuButtonVariants } from '@/components/shadcn/sidebar'
import { Skeleton } from '@/components/shadcn/skeleton'
import { Slider } from '@/components/shadcn/slider'
import { Switch } from '@/components/shadcn/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/shadcn/tabs'
import type { TabsListVariants } from '@/components/shadcn/tabs'
import { Textarea } from '@/components/shadcn/textarea'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/shadcn/tooltip'
import { AlertCircle, LayoutGrid, Plus } from '@/lib/riboIcons'
import { computed, ref } from 'vue'
import { toast } from 'vue-sonner'

const buttonVariantsList: NonNullable<ButtonVariants['variant']>[] = [
  'default',
  'outline',
  'secondary',
  'ghost',
  'destructive',
  'link',
]

const buttonSizes: NonNullable<ButtonVariants['size']>[] = [
  'default',
  'xs',
  'sm',
  'lg',
  'icon',
  'icon-xs',
  'icon-sm',
  'icon-lg',
]

const badgeVariantsList: NonNullable<BadgeVariants['variant']>[] = [
  'default',
  'secondary',
  'destructive',
  'outline',
  'ghost',
  'link',
]

const tabsListVariants: NonNullable<TabsListVariants['variant']>[] = ['default', 'line']

const emptyMediaVariantsList: NonNullable<EmptyMediaVariants['variant']>[] = ['default', 'icon']

const fieldOrientations: NonNullable<FieldVariants['orientation']>[] = [
  'vertical',
  'horizontal',
  'responsive',
]

const sidebarButtonVariants: NonNullable<SidebarMenuButtonVariants['variant']>[] = [
  'default',
  'outline',
]

const sidebarButtonSizes: NonNullable<SidebarMenuButtonVariants['size']>[] = [
  'default',
  'sm',
  'lg',
]

const sheetSides = ['top', 'right', 'bottom', 'left'] as const

const sliderValue = ref([42])
const switchOn = ref(true)
const checkboxOn = ref(true)
const selectValue = ref('apple')
const numberValue = ref(10)
const dropdownCheck = ref(true)
const dropdownRadio = ref('comfortable')
const contextCheck = ref(false)
const contextRadio = ref('one')
const progressValue = ref(62)
const progressSlider = computed({
  get: () => [progressValue.value],
  set: (value: number[]) => {
    progressValue.value = value[0] ?? 0
  },
})
const textInput = ref('Hello')
const textArea = ref('Multiline sample')

const iconSizes = computed(() => buttonSizes.filter((s) => String(s).startsWith('icon')))
const textSizes = computed(() => buttonSizes.filter((s) => !String(s).startsWith('icon')))

function showToast(kind: 'default' | 'success' | 'error'): void {
  if (kind === 'success') toast.success('Sonner success toast')
  else if (kind === 'error') toast.error('Sonner error toast')
  else toast('Sonner default toast')
}
</script>

<template>
  <div class="h-full min-h-0 overflow-y-auto bg-background text-foreground">
    <header class="sticky top-0 z-10 border-b border-border bg-card/95 px-6 py-4 backdrop-blur">
      <div class="mx-auto flex max-w-5xl flex-wrap items-end justify-between gap-3">
        <div>
          <p class="text-[0.625rem] font-semibold uppercase tracking-widest text-muted-foreground">
            Development
          </p>
          <h1 class="text-lg font-bold">shadcn / UI gallery</h1>
          <p class="text-xs text-muted-foreground">
            All primitives under <code class="text-foreground">components/shadcn</code> with variant matrixes.
          </p>
        </div>
        <Badge variant="outline">import.meta.env.DEV</Badge>
      </div>
    </header>

    <div class="mx-auto max-w-5xl space-y-10 px-6 py-8">
      <!-- Button -->
      <section class="rounded-xl border border-border bg-card p-5">
        <h2 class="mb-1 text-sm font-semibold">Button</h2>
        <p class="mb-4 text-xs text-muted-foreground">Variants × text sizes, then icon sizes, then disabled.</p>
        <div class="flex flex-col gap-4">
          <div v-for="variant in buttonVariantsList" :key="variant" class="flex flex-wrap items-center gap-2">
            <span class="w-24 shrink-0 text-[0.625rem] font-medium uppercase tracking-wide text-muted-foreground">
              {{ variant }}
            </span>
            <Button v-for="size in textSizes" :key="`${variant}-${size}`" :variant="variant" :size="size">
              {{ size }}
            </Button>
          </div>
          <Separator />
          <div class="flex flex-wrap items-center gap-2">
            <Button v-for="size in iconSizes" :key="size" :size="size" variant="outline" aria-label="Add">
              <Plus />
            </Button>
            <Button variant="default" disabled>Disabled</Button>
            <Button variant="outline" aria-invalid="true">Invalid</Button>
          </div>
        </div>
      </section>

      <!-- Badge -->
      <section class="rounded-xl border border-border bg-card p-5">
        <h2 class="mb-1 text-sm font-semibold">Badge</h2>
        <div class="flex flex-wrap gap-2">
          <Badge v-for="variant in badgeVariantsList" :key="variant" :variant="variant">
            {{ variant }}
          </Badge>
        </div>
      </section>

      <!-- Input / Textarea / Label -->
      <section class="rounded-xl border border-border bg-card p-5">
        <h2 class="mb-1 text-sm font-semibold">Input, Textarea, Label</h2>
        <div class="grid max-w-md gap-4">
          <div class="grid gap-1.5">
            <Label for="gallery-input">Label</Label>
            <Input id="gallery-input" v-model="textInput" placeholder="Placeholder" />
          </div>
          <Input disabled placeholder="Disabled input" />
          <Input aria-invalid="true" default-value="Invalid state" />
          <Textarea v-model="textArea" rows="3" placeholder="Textarea" />
        </div>
      </section>

      <!-- Checkbox / Switch -->
      <section class="rounded-xl border border-border bg-card p-5">
        <h2 class="mb-1 text-sm font-semibold">Checkbox &amp; Switch</h2>
        <div class="flex flex-wrap items-center gap-6">
          <label class="flex items-center gap-2 text-xs">
            <Checkbox v-model:checked="checkboxOn" />
            Checked
          </label>
          <Checkbox disabled />
          <label class="flex items-center gap-2 text-xs">
            <Switch v-model:checked="switchOn" />
            Switch {{ switchOn ? 'on' : 'off' }}
          </label>
          <Switch disabled />
          <label class="flex items-center gap-2 text-xs">
            <Switch v-model:checked="switchOn" size="sm" />
            Switch sm
          </label>
        </div>
      </section>

      <!-- Slider & Progress -->
      <section class="rounded-xl border border-border bg-card p-5">
        <h2 class="mb-1 text-sm font-semibold">Slider &amp; Progress</h2>
        <div class="max-w-sm space-y-4">
          <Slider v-model="sliderValue" :max="100" :step="1" />
          <p class="text-xs text-muted-foreground">Value: {{ sliderValue[0] }}</p>
          <Progress :model-value="progressValue" />
          <Slider v-model="progressSlider" :max="100" :step="1" class="max-w-sm" />
        </div>
      </section>

      <!-- Select -->
      <section class="rounded-xl border border-border bg-card p-5">
        <h2 class="mb-1 text-sm font-semibold">Select</h2>
        <div class="flex flex-wrap gap-4">
          <Select v-model="selectValue">
            <SelectTrigger class="w-[12rem]">
              <SelectValue placeholder="Pick fruit" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectLabel>Fruits</SelectLabel>
                <SelectItem value="apple">Apple</SelectItem>
                <SelectItem value="banana">Banana</SelectItem>
                <SelectItem value="orange">Orange</SelectItem>
              </SelectGroup>
              <SelectSeparator />
              <SelectItem value="disabled" disabled>Disabled item</SelectItem>
            </SelectContent>
          </Select>
          <Select default-value="sm">
            <SelectTrigger class="w-[10rem]" size="sm">
              <SelectValue placeholder="Size sm" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="sm">Small trigger</SelectItem>
              <SelectItem value="default">Default trigger</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </section>

      <!-- Number field -->
      <section class="rounded-xl border border-border bg-card p-5">
        <h2 class="mb-1 text-sm font-semibold">Number field</h2>
        <NumberField v-model="numberValue" :min="0" :max="99" class="w-fit">
          <NumberFieldContent>
            <NumberFieldDecrement />
            <NumberFieldInput aria-label="Gallery number" class="min-w-[4.5rem] text-center" />
            <NumberFieldIncrement />
          </NumberFieldContent>
        </NumberField>
      </section>

      <!-- Tabs -->
      <section class="rounded-xl border border-border bg-card p-5">
        <h2 class="mb-1 text-sm font-semibold">Tabs</h2>
        <div class="space-y-6">
          <Tabs v-for="listVariant in tabsListVariants" :key="listVariant" default-value="a" class="w-full max-w-md">
            <TabsList :variant="listVariant" class="w-full justify-start">
              <TabsTrigger value="a">Tab A</TabsTrigger>
              <TabsTrigger value="b">Tab B</TabsTrigger>
              <TabsTrigger value="c" disabled>Disabled</TabsTrigger>
            </TabsList>
            <TabsContent value="a" class="text-xs text-muted-foreground">List variant: {{ listVariant }}</TabsContent>
            <TabsContent value="b" class="text-xs text-muted-foreground">Panel B</TabsContent>
          </Tabs>
        </div>
      </section>

      <!-- Accordion -->
      <section class="rounded-xl border border-border bg-card p-5">
        <h2 class="mb-1 text-sm font-semibold">Accordion</h2>
        <Accordion type="single" collapsible class="max-w-md rounded-lg border border-border px-2">
          <AccordionItem value="one">
            <AccordionTrigger>Section one</AccordionTrigger>
            <AccordionContent>Accordion content for section one.</AccordionContent>
          </AccordionItem>
          <AccordionItem value="two">
            <AccordionTrigger>Section two</AccordionTrigger>
            <AccordionContent>Accordion content for section two.</AccordionContent>
          </AccordionItem>
        </Accordion>
      </section>

      <!-- Tooltip & Popover -->
      <section class="rounded-xl border border-border bg-card p-5">
        <h2 class="mb-1 text-sm font-semibold">Tooltip &amp; Popover</h2>
        <div class="flex flex-wrap gap-3">
          <Tooltip>
            <TooltipTrigger as-child>
              <Button variant="outline">Tooltip</Button>
            </TooltipTrigger>
            <TooltipContent>Tooltip content</TooltipContent>
          </Tooltip>
          <Popover>
            <PopoverTrigger as-child>
              <Button variant="secondary">Popover</Button>
            </PopoverTrigger>
            <PopoverContent class="w-64">
              <PopoverHeader>
                <PopoverTitle>Popover title</PopoverTitle>
                <PopoverDescription>Supporting description text.</PopoverDescription>
              </PopoverHeader>
            </PopoverContent>
          </Popover>
        </div>
      </section>

      <!-- Dropdown -->
      <section class="rounded-xl border border-border bg-card p-5">
        <h2 class="mb-1 text-sm font-semibold">Dropdown menu</h2>
        <DropdownMenu>
          <DropdownMenuTrigger as-child>
            <Button variant="outline">Open menu</Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent class="w-52">
            <DropdownMenuLabel>Actions</DropdownMenuLabel>
            <DropdownMenuItem>
              Profile
              <DropdownMenuShortcut>⇧⌘P</DropdownMenuShortcut>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuCheckboxItem v-model:checked="dropdownCheck">
              Show status
            </DropdownMenuCheckboxItem>
            <DropdownMenuSeparator />
            <DropdownMenuSub>
              <DropdownMenuSubTrigger>Theme</DropdownMenuSubTrigger>
              <DropdownMenuSubContent>
                <DropdownMenuRadioGroup v-model="dropdownRadio">
                  <DropdownMenuRadioItem value="compact">Compact</DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="comfortable">Comfortable</DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="spacious">Spacious</DropdownMenuRadioItem>
                </DropdownMenuRadioGroup>
              </DropdownMenuSubContent>
            </DropdownMenuSub>
          </DropdownMenuContent>
        </DropdownMenu>
      </section>

      <!-- Context menu -->
      <section class="rounded-xl border border-border bg-card p-5">
        <h2 class="mb-1 text-sm font-semibold">Context menu</h2>
        <ContextMenu>
          <ContextMenuTrigger
            class="flex h-24 w-full max-w-md items-center justify-center rounded-lg border border-dashed border-border text-xs text-muted-foreground"
          >
            Right-click here
          </ContextMenuTrigger>
          <ContextMenuContent class="w-52">
            <ContextMenuItem>
              Back
              <ContextMenuShortcut>⌘[</ContextMenuShortcut>
            </ContextMenuItem>
            <ContextMenuSeparator />
            <ContextMenuCheckboxItem v-model:checked="contextCheck">
              Show inspector
            </ContextMenuCheckboxItem>
            <ContextMenuSeparator />
            <ContextMenuRadioGroup v-model="contextRadio">
              <ContextMenuLabel>Alignment</ContextMenuLabel>
              <ContextMenuRadioItem value="one">Left</ContextMenuRadioItem>
              <ContextMenuRadioItem value="two">Center</ContextMenuRadioItem>
            </ContextMenuRadioGroup>
            <ContextMenuSeparator />
            <ContextMenuSub>
              <ContextMenuSubTrigger>More tools</ContextMenuSubTrigger>
              <ContextMenuSubContent class="w-44">
                <ContextMenuItem>Save</ContextMenuItem>
                <ContextMenuItem>Export</ContextMenuItem>
              </ContextMenuSubContent>
            </ContextMenuSub>
          </ContextMenuContent>
        </ContextMenu>
      </section>

      <!-- Dialog & Alert dialog -->
      <section class="rounded-xl border border-border bg-card p-5">
        <h2 class="mb-1 text-sm font-semibold">Dialog &amp; Alert dialog</h2>
        <div class="flex flex-wrap gap-3">
          <Dialog>
            <DialogTrigger as-child>
              <Button variant="outline">Dialog</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Dialog title</DialogTitle>
                <DialogDescription>Standard dialog with footer actions.</DialogDescription>
              </DialogHeader>
              <DialogFooter class="gap-2 sm:justify-end">
                <Button variant="outline">Cancel</Button>
                <Button>Continue</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <Dialog>
            <DialogTrigger as-child>
              <Button variant="outline">Scroll dialog</Button>
            </DialogTrigger>
            <DialogScrollContent class="max-w-md">
              <DialogHeader>
                <DialogTitle>Scroll content</DialogTitle>
                <DialogDescription>Tall body inside scroll shell.</DialogDescription>
              </DialogHeader>
              <div class="max-h-48 space-y-2 overflow-y-auto pe-1 text-xs text-muted-foreground">
                <p v-for="n in 12" :key="n">Scroll block {{ n }}</p>
              </div>
              <DialogFooter>
                <Button>Done</Button>
              </DialogFooter>
            </DialogScrollContent>
          </Dialog>

          <AlertDialog>
            <AlertDialogTrigger as-child>
              <Button variant="destructive">Alert dialog</Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogMedia>
                  <AlertCircle class="text-destructive" />
                </AlertDialogMedia>
                <AlertDialogTitle>Delete project?</AlertDialogTitle>
                <AlertDialogDescription>This cannot be undone.</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction variant="destructive">Delete</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </section>

      <!-- Sheet -->
      <section class="rounded-xl border border-border bg-card p-5">
        <h2 class="mb-1 text-sm font-semibold">Sheet</h2>
        <div class="flex flex-wrap gap-2">
          <Sheet v-for="side in sheetSides" :key="side">
            <SheetTrigger as-child>
              <Button variant="outline" size="sm">{{ side }}</Button>
            </SheetTrigger>
            <SheetContent :side="side">
              <SheetHeader>
                <SheetTitle>Sheet — {{ side }}</SheetTitle>
                <SheetDescription>Edge-attached panel variant.</SheetDescription>
              </SheetHeader>
              <SheetFooter>
                <Button size="sm">Close</Button>
              </SheetFooter>
            </SheetContent>
          </Sheet>
        </div>
      </section>

      <!-- Breadcrumb -->
      <section class="rounded-xl border border-border bg-card p-5">
        <h2 class="mb-1 text-sm font-semibold">Breadcrumb</h2>
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink href="#">Home</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbLink href="#">Components</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>Gallery</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </section>

      <!-- Empty -->
      <section class="rounded-xl border border-border bg-card p-5">
        <h2 class="mb-1 text-sm font-semibold">Empty</h2>
        <div class="grid gap-6 md:grid-cols-2">
          <Empty v-for="mediaVariant in emptyMediaVariantsList" :key="mediaVariant" class="border border-border">
            <EmptyHeader>
              <EmptyMedia :variant="mediaVariant">
                <LayoutGrid v-if="mediaVariant === 'icon'" />
              </EmptyMedia>
              <EmptyTitle>Empty {{ mediaVariant }}</EmptyTitle>
              <EmptyDescription>No items yet.</EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <Button size="sm">Action</Button>
            </EmptyContent>
          </Empty>
        </div>
      </section>

      <!-- Field -->
      <section class="rounded-xl border border-border bg-card p-5">
        <h2 class="mb-1 text-sm font-semibold">Field</h2>
        <FieldSet class="max-w-lg">
          <FieldLegend>Field orientations</FieldLegend>
          <FieldGroup class="@container/field-group">
            <Field v-for="orientation in fieldOrientations" :key="orientation" :orientation="orientation">
              <FieldLabel>{{ orientation }}</FieldLabel>
              <Input default-value="Sample" class="max-w-[12rem]" />
              <FieldDescription>Helper for {{ orientation }} layout.</FieldDescription>
            </Field>
            <FieldSeparator>or</FieldSeparator>
            <Field orientation="horizontal">
              <Checkbox id="field-agree" />
              <FieldLabel for="field-agree">Agree to terms</FieldLabel>
            </Field>
          </FieldGroup>
        </FieldSet>
      </section>

      <!-- Sidebar menu button -->
      <section class="rounded-xl border border-border bg-card p-5">
        <h2 class="mb-1 text-sm font-semibold">Sidebar menu button</h2>
        <p class="mb-3 text-xs text-muted-foreground">Rendered inside app SidebarProvider (variants × sizes).</p>
        <div class="max-w-xs rounded-lg border border-border bg-sidebar p-2 text-sidebar-foreground">
          <SidebarMenu>
            <template v-for="variant in sidebarButtonVariants" :key="variant">
              <SidebarMenuItem v-for="size in sidebarButtonSizes" :key="`${variant}-${size}`">
                <SidebarMenuButton :variant="variant" :size="size">
                  <LayoutGrid />
                  <span>{{ variant }} / {{ size }}</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </template>
          </SidebarMenu>
        </div>
      </section>

      <!-- Skeleton & Scroll area -->
      <section class="rounded-xl border border-border bg-card p-5">
        <h2 class="mb-1 text-sm font-semibold">Skeleton &amp; Scroll area</h2>
        <div class="flex gap-6">
          <div class="space-y-2">
            <Skeleton class="h-4 w-48" />
            <Skeleton class="h-4 w-36" />
            <Skeleton class="h-20 w-48" />
          </div>
          <ScrollArea class="h-24 w-48 rounded-md border border-border p-2">
            <p v-for="n in 8" :key="n" class="text-xs text-muted-foreground">Scroll line {{ n }}</p>
          </ScrollArea>
        </div>
      </section>

      <!-- Sonner -->
      <section class="rounded-xl border border-border bg-card p-5">
        <h2 class="mb-1 text-sm font-semibold">Sonner (vue-sonner)</h2>
        <div class="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" @click="showToast('default')">Default</Button>
          <Button variant="outline" size="sm" @click="showToast('success')">Success</Button>
          <Button variant="outline" size="sm" @click="showToast('error')">Error</Button>
        </div>
      </section>

      <Separator />
      <p class="pb-10 text-center text-[0.625rem] text-muted-foreground">End of gallery</p>
    </div>
  </div>
</template>
