import { lamplighterPages } from '../occupation-pages.js';
import { conversations } from '../conversation-data.js';
import { cameraViews } from '../camera-views.js';

const temporaryPages = title => ['The Occupation', 'The Person Behind It', 'The Reality'].map((heading, index) => ({
  heading, photo: index < 2, paragraph: `Temporary test content for ${title}. This page is reserved for the final ${heading.toLowerCase()} text.`, sources: [],
}));
const temporaryDialogue = title => ({
  welcome: `Temporary conversation test: ${title}. Choose a test question.`,
  disclaimer: 'Temporary test dialogue. Final occupation content has not been written.',
  questions: Array.from({ length: 6 }, (_, index) => ({ id: `test-${index + 1}`, question: `Temporary test question ${index + 1}?`, answer: `This is temporary test answer ${index + 1} for ${title}. It verifies the conversation interface and is not occupational information.` })),
});
const newCharacter = height => ({ height, yaw: 0, centerAlpha: true, head: [0, height * .85, 0], path: [[-.025, .065, -.85], [-.025, .065, -.15], [-.025, .065, 1.3], [.95, .065, 1.3]] });
export const occupationConfig = {
  lamplighter: {
    folder: 'Lamplighter', title: 'The Lamplighter', enabled: true,
    door: { kind: 'arch', center: 540, bottom: 1790, scale: .0025, outer: [217, 863, 72, 440, 1790], inner: [254, 830, 110, 440, 1780], color: 0x9fc7b6 },
    character: { height: 4, yaw: -20 * Math.PI / 180, centerAlpha: false, head: [.12, 3.12, 0], path: [[-1.25,.035,-.65],[-.60,.035,-.30],[.55,.035,.20],[.85,.035,.75]] },
    cameras: cameraViews, pages: lamplighterPages, dialogue: conversations.lamplighter,
  },
  'foley-artist': {
    folder: 'Foley Artist', title: 'The Foley Artist', enabled: true,
    // Pixel traces of the actual 1080 x 1920 PNG; same 4.295 world height.
    door: { kind: 'rectangle', center: 545, bottom: 1793, scale: 4.295 / (1793 - 96), outer: [190,900,96,96,1793], inner: [239,857,143,143,1780], color: 0xb7a6d9 },
    character: newCharacter(3.3), cameras: { ...cameraViews, conversation: { ...cameraViews.conversation, characterYaw: -.4 } },
    pages: temporaryPages('The Foley Artist'), dialogue: temporaryDialogue('The Foley Artist'),
  },
  perfumer: {
    folder: 'Perfumer', title: 'The Perfumer', enabled: true,
    door: { kind: 'arch', center: 525, bottom: 1827, scale: 4.295 / (1827 - 191), outer: [152,898,191,575,1827], inner: [210,841,245,575,1807], color: 0xc88f9e },
    character: newCharacter(3.45), cameras: { ...cameraViews, conversation: { ...cameraViews.conversation, characterYaw: -.4 } },
    pages: temporaryPages('The Perfumer'), dialogue: temporaryDialogue('The Perfumer'),
  },
  aquarist: { folder: 'Aquarist', title: 'The Aquarist', enabled: false },
  beekeeper: { folder: 'Beekeeper', title: 'The Beekeeper', enabled: false },
  'piano-tuner': { folder: 'Piano Tuner', title: 'The Piano Tuner', enabled: false },
};
export function resolveOccupation(search = '') {
  const id = new URLSearchParams(search).get('occupation');
  return Object.hasOwn(occupationConfig, id) && occupationConfig[id].enabled ? id : 'lamplighter';
}
