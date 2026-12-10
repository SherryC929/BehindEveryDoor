import { lamplighterPages } from '../occupation-pages.js';
import { conversations } from '../conversation-data.js';
import { cameraViews } from '../camera-views.js';

const foleyPages = [
  {
    heading: 'The Occupation', photo: true,
    paragraph: 'Foley artists recreate everyday sounds for films, television, and video games. In studios filled with unusual objects and different floor surfaces, they perform footsteps, clothing movements, and other sound effects in sync with the action on screen. Their work brings fictional worlds to life, making even the smallest movements feel real.',
    sources: [{ label: 'ScreenSkills — Foley Artist', href: 'https://www.screenskills.com/job-profiles/browse/post-production/sound-studios/foley-artist-post-production/' }],
  },
  {
    heading: 'The Person Behind It', photo: true,
    paragraph: 'Joanna Fang, an Emmy Award-winning Foley artist, studied film and music at New York University. Encouraged by a friend to try Foley, she discovered a way to combine her musical background with visual storytelling. In 2021, she joined PlayStation Studios, bringing her passion for performed sound from films into the interactive worlds of video games.',
    sources: [{ label: 'Sony Interactive Entertainment — May 2023 Interview', href: 'https://sonyinteractive.com/en/news/blog/a-conversation-with-playstation-studios-senior-foley-artist-joanna-fang/' }],
  },
  {
    heading: 'The Reality',
    groups: [
      { heading: 'The Rewards', tone: 'rewards', paragraph: 'Creative experimentation, the joy of rediscovering everyday objects, and the opportunity to shape stories and emotions through sound.' },
      { heading: 'The Challenges', tone: 'challenges', paragraph: 'Physically demanding performances, repetitive recording sessions, precise synchronization, and limited recognition for work that often goes unnoticed.' },
    ],
    detail: { title: '300–400', paragraph: "Unique sounds in a single day. A glimpse into Joanna Fang's daily workload, described in a 2017 interview." },
    sources: [{ label: 'Filmmaker Magazine — 2017 Interview', href: 'https://filmmakermagazine.com/100863-i-have-to-feel-sincere-and-real-when-i-do-it-joanna-fang-on-the-lifestyle-work-of-the-foley-artist/' }],
  },
];
const perfumerPages = [
  {
    heading: 'The Occupation', photo: true,
    paragraph: 'Perfumers create fragrances by blending natural and synthetic ingredients. Working with hundreds of aromatic materials, they experiment with different combinations, carefully adjusting formulas to achieve a desired scent. Their creations appear in perfumes, cosmetics, and everyday products. Combining chemistry with artistic imagination, they turn abstract ideas, emotions, and memories into something we can smell.',
    sources: [{ label: 'American Society of Perfumers', href: 'https://www.asperfumers.org/' }],
  },
  {
    heading: 'The Person Behind It', photo: true,
    paragraph: 'Christine Nagel began her career in organic chemistry in Switzerland. When she decided to become a perfumer, she faced rejection because of her gender and unconventional background. Through determination and years of training, she developed her own creative approach. In 2016, she became the in-house perfumer of Hermès, turning her scientific background into an artistic strength.',
    sources: [{ label: 'British Vogue — August 2021 Interview', href: 'https://www.vogue.co.uk/miss-vogue/article/christine-nagel-hermes-nose' }],
  },
  {
    heading: 'The Reality',
    groups: [
      { heading: 'The Rewards', tone: 'rewards', paragraph: 'Transforming emotions into fragrances, discovering unexpected combinations of ingredients, and finding creative inspiration in the smallest details of everyday life.' },
      { heading: 'The Challenges', tone: 'challenges', paragraph: 'Olfactory fatigue, countless experiments, the uncertainty of creative outcomes, and the responsibility of turning personal ideas into finished fragrances.' },
    ],
    detail: { title: '500', paragraph: 'Revisions, sometimes back to the beginning. Christine Nagel sometimes revises a fragrance 500 times, only to return to her original formula.' },
    sources: [{ label: 'The Perfume Society — 2018 Interview', href: 'https://perfumesociety.org/christine-nagel-in-house-perfumer-at-hermes/' }],
  },
];
// Formal IDs deliberately differ from test-1…test-6; saved test history is untouched.
const foleyDialogue = {
  welcome: conversations.lamplighter.welcome,
  disclaimer: conversations.lamplighter.disclaimer,
  questions: [
    { id: 'foley-artist-original-sounds', question: "Why don't movies just use the original sounds?", answer: "Sounds recorded on set aren't always clear enough. There might be traffic, wind, or people talking in the background. By recreating sounds in the studio, I can make sure you hear exactly what the story needs you to hear." },
    { id: 'foley-artist-unusual-objects', question: "What's the strangest thing you've made a sound with?", answer: 'A pillow filled with cornstarch can sound like footsteps in the snow, and dry pasta can help recreate the sound of breaking bones. My studio sometimes looks more like a kitchen than a recording studio!' },
    { id: 'foley-artist-love', question: 'What do you love most about your job?', answer: "I get to become someone different every day. One moment I'm a little girl running down a hallway, and the next I'm a warrior walking through a forest. I love telling stories without saying a single word." },
    { id: 'foley-artist-hardest', question: 'What is the hardest part of your job?', answer: "Sometimes I have to repeat the same movement dozens of times until the timing and feeling are just right. It can be physically exhausting, especially when I'm running, kneeling, or wearing uncomfortable shoes for hours." },
    { id: 'foley-artist-listening', question: 'Has your job changed the way you hear the world?', answer: "Absolutely! I'm always listening to little things around me. A squeaky chair, a stranger's footsteps, or a crumpled paper bag might inspire me. Even going to the grocery store can feel like a treasure hunt." },
    { id: 'foley-artist-advice', question: 'Would you recommend this job to someone like me?', answer: "If you enjoy performing, experimenting, and noticing little details, you might love it. But it takes years of practice, and finding work isn't always easy. You don't just need to love movies. You need to love listening, too." },
  ],
};
const perfumerDialogue = {
  welcome: conversations.lamplighter.welcome,
  disclaimer: conversations.lamplighter.disclaimer,
  questions: [
    { id: 'perfumer-sense-of-smell', question: 'Were you born with a special sense of smell?', answer: "A sensitive nose helps, but training is just as important. You need to learn how to recognize, describe, and remember hundreds of different scents. It's a little like learning a new language, except you learn it with your nose." },
    { id: 'perfumer-creation-time', question: 'How long does it take to create a perfume?', answer: "Sometimes three days, sometimes three years, and sometimes I never finish it at all! There's no fixed timeline for creativity. I might spend months adjusting a formula, only to realize that my very first version was the one I loved most." },
    { id: 'perfumer-love', question: 'What do you love most about your job?', answer: "I love how something invisible can bring back such vivid memories. A fragrance might remind someone of their childhood home or a person they haven't seen in years. It's wonderful to create something that can become part of someone else's story." },
    { id: 'perfumer-hardest', question: 'What is the hardest part of your job?', answer: 'My nose gets tired, just like any other part of my body. Sometimes, after smelling ingredients all day, I have to stop working and come back the next morning. A little rest can make me notice things I missed before.' },
    { id: 'perfumer-inspiration', question: 'Where do you find inspiration for a new perfume?', answer: 'Almost anywhere! A flower growing through a crack in the pavement, the smell of an old wooden house, or even a piece of music. I like collecting little impressions from everyday life and imagining what they might smell like.' },
    { id: 'perfumer-advice', question: 'Would you recommend this job to someone like me?', answer: "If you enjoy both art and science, you might find it fascinating. But loving perfume is only the beginning. You'll need patience, curiosity, and the willingness to start over when an experiment fails. Sometimes, a mistake leads to something beautiful." },
  ],
};
const newCharacter = (height, footY = .065) => ({ height, yaw: 0, centerAlpha: true, head: [0, height * .85, 0], path: [[-.025, footY, -.85], [-.025, footY, -.15], [-.025, footY, 1.3], [.95, footY, 1.3]] });
const previewContent = (id, title) => ({
  pages: ['The Occupation', 'The Person Behind It', 'The Reality'].map(heading => ({
    heading, photo: false,
    paragraph: `Temporary preview for ${title}. The ${heading.toLowerCase()} content and archive photographs are not available yet.`, sources: [],
  })),
  dialogue: {
    welcome: `Temporary conversation preview for ${title}. Choose a test question.`,
    disclaimer: 'Temporary test dialogue, not factual occupation information or a real interview.',
    questions: Array.from({ length: 6 }, (_, index) => ({
      id: `${id}-preview-${index + 1}`, question: `Test question ${index + 1}: preview this conversation?`,
      answer: `This is temporary test response ${index + 1} for ${title}. Formal occupation dialogue will be added later.`,
    })),
  },
});
export const occupationConfig = {
  lamplighter: {
    folder: 'Lamplighter', title: 'The Lamplighter', enabled: true, ambientVolume: .6,
    door: { kind: 'arch', center: 540, bottom: 1790, scale: .0025, outer: [217, 863, 72, 440, 1790], inner: [254, 830, 110, 440, 1780], color: 0x9fc7b6 },
    character: { height: 4, yaw: -20 * Math.PI / 180, centerAlpha: false, head: [.12, 3.12, 0], path: [[-1.25,.035,-.65],[-.60,.035,-.30],[.55,.035,.20],[.85,.035,.75]] },
    cameras: cameraViews, pages: lamplighterPages, dialogue: conversations.lamplighter,
  },
  'foley-artist': {
    folder: 'Foley Artist', title: 'The Foley Artist', enabled: true, ambientVolume: .6,
    // Pixel traces of the actual 1080 x 1920 PNG; same 4.295 world height.
    door: { kind: 'rectangle', center: 545, bottom: 1793, scale: 4.295 / (1793 - 96), outer: [190,900,96,96,1793], inner: [239,857,143,143,1780], color: 0xb7a6d9 },
    character: newCharacter(3.3), cameras: { ...cameraViews, conversation: { ...cameraViews.conversation, characterYaw: -.4 } },
    pages: foleyPages, dialogue: foleyDialogue,
  },
  perfumer: {
    folder: 'Perfumer', title: 'The Perfumer', enabled: true, ambientVolume: .6,
    door: { kind: 'arch', center: 525, bottom: 1827, scale: 4.295 / (1827 - 191), outer: [152,898,191,575,1827], inner: [210,841,245,575,1807], color: 0xc88f9e },
    character: newCharacter(3.45), cameras: { ...cameraViews, conversation: { ...cameraViews.conversation, characterYaw: -.4 } },
    pages: perfumerPages, dialogue: perfumerDialogue,
  },
  aquarist: {
    folder: 'Aquarist', title: 'The Aquarist', enabled: true, ambientVolume: .6,
    // The floral arch is painted decoration; the actual leaf is rectangular.
    door: { kind: 'rectangle', traceAlpha: true, center: 530, bottom: 1749, scale: 4.295 / (1749 - 99), outer: [176,882,99,99,1749], inner: [211,849,142,142,1737], color: 0x9fc5b4 },
    // +11% visible height; fixed yaw narrows the net/bucket footprint at the opening.
    character: { ...newCharacter(3.441), yaw: -.4, path: [[-.08,.065,-1.05],[-.08,.065,-.25],[-.08,.065,1.3],[.95,.065,1.3]] }, cameras: cameraViews,
    ...previewContent('aquarist', 'The Aquarist'),
  },
  beekeeper: {
    folder: 'Beekeeper', title: 'The Beekeeper', enabled: true, ambientVolume: .6,
    door: { kind: 'arch', traceAlpha: true, center: 534, bottom: 1842, scale: 4.295 / (1842 - 53), outer: [196,872,53,420,1842], inner: [234,830,93,420,1817], color: 0xe6bfa7 },
    character: newCharacter(3.25, .075), cameras: cameraViews,
    ...previewContent('beekeeper', 'The Beekeeper'),
  },
  'piano-tuner': {
    folder: 'Piano Tuner', title: 'The Piano Tuner', enabled: true, ambientVolume: .6,
    door: { kind: 'rectangle', traceAlpha: true, center: 540, bottom: 1777, scale: 4.295 / (1777 - 141), outer: [133,949,141,141,1777], inner: [222,852,266,266,1753], color: 0xaebca4 },
    character: newCharacter(3.5, .075), cameras: cameraViews,
    ...previewContent('piano-tuner', 'The Piano Tuner'),
  },
};
export function resolveOccupation(search = '') {
  const id = new URLSearchParams(search).get('occupation');
  return Object.hasOwn(occupationConfig, id) && occupationConfig[id].enabled ? id : 'lamplighter';
}
