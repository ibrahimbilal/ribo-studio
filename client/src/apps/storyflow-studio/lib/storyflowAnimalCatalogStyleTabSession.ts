let lastStyleGroupTab: string | undefined

export function getLastAnimalCatalogStyleTab(): string | undefined {
  return lastStyleGroupTab
}

export function setLastAnimalCatalogStyleTab(group: string): void {
  lastStyleGroupTab = group.trim() || undefined
}