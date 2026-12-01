/**
 * Optimized CFR is the still-image engine. Subscribe animation and sound
 * effects stay on that engine; they must not fall through to Fast VFR hybrid.
 */
export function usesOptimizedCfrExport(job: {
  renderingMode?: string | null
  compositionPath?: string | null
  mediaKind: string
  mode: string
}): boolean {
  return (
    job.renderingMode === 'optimized-cfr' &&
    Boolean(job.compositionPath) &&
    (job.mediaKind === 'image' || job.mode === 'static')
  )
}
