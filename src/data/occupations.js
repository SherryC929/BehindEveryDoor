import { occupationConfig } from './occupation-config.js';
const images = import.meta.glob('../../assets/*/*.png', { eager: true, query: '?url', import: 'default' });
const audio = import.meta.glob('../../assets/*/Audio.mp3', { eager: true, query: '?url', import: 'default' });
export const occupations = Object.fromEntries(Object.entries(occupationConfig).map(([occupationId, config]) => {
  const image = name => images[`../../assets/${config.folder}/${name}.png`];
  const archiveImages = [image('archive1'), image('archive2')];
  return [occupationId, { ...config, occupationId, ambientAudio: audio[`../../assets/${config.folder}/Audio.mp3`], profileImage: image('profile'), characterImage: image('character'), doorImage: image('door'), archiveImages,
    pages: config.pages?.map((page, index) => ({ ...page, photo: Boolean(page.photo && archiveImages[index]), photoUrl: archiveImages[index], photoAlt: `${config.title}: occupation reference photograph` })),
  }];
}));
