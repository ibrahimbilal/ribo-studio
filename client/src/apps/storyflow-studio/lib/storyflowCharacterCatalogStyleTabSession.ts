let lastStyleGroupTab: string | undefined

export function getLastCharacterCatalogStyleTab(): string | undefined {
  return lastStyleGroupTab
}

export function setLastCharacterCatalogStyleTab(group: string): void {
  lastStyleGroupTab = group.trim() || undefined
}