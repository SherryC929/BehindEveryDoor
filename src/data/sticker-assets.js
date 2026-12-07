const urls = import.meta.glob('../../assets/stickers/*.png', { eager: true, query: '?url', import: 'default' });
export const stickerAssets = Array.from({ length: 12 }, (_, index) => ({
  id: `sticker-${String(index + 1).padStart(2, '0')}`,
  url: urls[`../../assets/stickers/${index + 1}.png`],
}));
