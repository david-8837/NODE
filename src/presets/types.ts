export interface PresetCatalogAction {
  name: string;
  keys: string;
  description: string;
  iconId?: string;
  macName?: string;
  macKeys?: string;
  winKeys?: string;
  inputText?: boolean;
  multi?: {
    onTap: string;
    doubleTap: string;
    macOnTap?: string;
    macDoubleTap?: string;
    winOnTap?: string;
    winDoubleTap?: string;
  };
}

export interface PresetCatalogEntry {
  id: string;
  title: string;
  description: string;
  author: string;
  hasPreview: boolean;
  color: string;
  keys: readonly PresetCatalogAction[];
  dial: { cw: PresetCatalogAction; press: PresetCatalogAction; ccw: PresetCatalogAction };
}
