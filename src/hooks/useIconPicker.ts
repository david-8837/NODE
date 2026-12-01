import { useEffect, useMemo, useState } from 'react';
import type { EmojiCatalogEntry } from '../emojiCatalog';
import {
  buildIconCatalog,
  ICON_SEARCH_PAGE_SIZE,
  searchIconCatalog,
  type IconLibrary,
} from '../iconCatalog';

/**
 * Manages icon and emoji picker popover state, lazy emoji loading, and search pagination.
 */
export function useIconPicker(
  getIconLibrary: () => IconLibrary | undefined,
  showToast: (message: string) => void
) {
  const [iconPickerOpen, setIconPickerOpen] = useState(false);
  const [iconPickerTab, setIconPickerTab] = useState<'Icon' | 'Emoji'>('Icon');
  const [iconPickerSearch, setIconPickerSearch] = useState('');
  const [iconPickerShowAll, setIconPickerShowAll] = useState(false);
  const [iconPickerPage, setIconPickerPage] = useState(0);
  const [selectableEmojiList, setSelectableEmojiList] = useState<EmojiCatalogEntry[]>([]);
  const iconCatalog = useMemo(() => buildIconCatalog(getIconLibrary()), [getIconLibrary]);
  const iconSearchResults = useMemo(
    () =>
      searchIconCatalog(
        iconCatalog,
        iconPickerSearch,
        ICON_SEARCH_PAGE_SIZE,
        iconPickerShowAll,
        iconPickerPage * ICON_SEARCH_PAGE_SIZE
      ),
    [iconCatalog, iconPickerSearch, iconPickerShowAll, iconPickerPage]
  );

  useEffect(() => {
    if (!iconPickerOpen) setIconPickerPage(0);
  }, [iconPickerOpen]);

  const ensureEmojiCatalog = async () => {
    if (selectableEmojiList.length > 0) return true;
    try {
      const catalog = await import('../emojiCatalog');
      setSelectableEmojiList(catalog.SELECTABLE_EMOJI_LIST);
      return true;
    } catch {
      showToast('Could not load the emoji choices');
      return false;
    }
  };

  const handleToggleIconPicker = async () => {
    if (iconPickerOpen) {
      setIconPickerOpen(false);
      return;
    }
    if (iconPickerTab === 'Emoji' && !(await ensureEmojiCatalog())) return;
    setIconPickerOpen(true);
  };

  const handleIconPickerTabChange = async (tab: 'Icon' | 'Emoji') => {
    if (tab === 'Emoji' && !(await ensureEmojiCatalog())) return;
    setIconPickerTab(tab);
  };

  return {
    iconPickerOpen,
    setIconPickerOpen,
    iconPickerTab,
    iconPickerSearch,
    setIconPickerSearch,
    iconPickerShowAll,
    setIconPickerShowAll,
    iconPickerPage,
    setIconPickerPage,
    selectableEmojiList,
    iconCatalog,
    iconSearchResults,
    handleToggleIconPicker,
    handleIconPickerTabChange,
  };
}
