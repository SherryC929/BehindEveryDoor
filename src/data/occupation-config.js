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
const aquaristPages = [
  {
    heading: 'The Occupation', photo: true,
    paragraph: 'Aquarists care for aquatic animals and maintain the environments they live in. Their daily work includes preparing specialized diets, monitoring animal health, testing water quality, and maintaining filtration systems. Some also dive into large tanks to clean exhibits and care for marine life. Combining biology, chemistry, and hands-on problem-solving, aquarists keep entire underwater ecosystems healthy and thriving.',
    sources: [{ label: 'Frost Science \u2014 A Day in the Life of an Aquarist', href: 'https://www.frostscience.org/frost-sciencehome-aquarist/' }],
  },
  {
    heading: 'The Person Behind It', photo: true,
    paragraph: 'Kaitlen Watson studied biology at the University of Wisconsin and began working as an aquarist in 2015. She is particularly fascinated by freshwater fish, cold-water animals, and unusual creatures that others might overlook. At the North Carolina Aquarium at Fort Fisher, she cares for aquatic animals and their habitats. Outside work, she enjoys wildlife photography, photographing insects and plants, and growing orchids.',
    sources: [{ label: 'N.C. Aquarium at Fort Fisher \u2014 February 2022', href: 'https://kure-beach.wilmingtonandbeaches.com/blog/post/a-day-in-the-life-of-an-aquarist-at-the-nc-aquarium-at-fort-fisher/' }],
  },
  {
    heading: 'The Reality',
    groups: [
      { heading: 'The Rewards', tone: 'rewards', paragraph: 'Building connections with aquatic animals, witnessing their growth, discovering the diversity of underwater life, and inspiring others to care about marine conservation.' },
      { heading: 'The Challenges', tone: 'challenges', paragraph: 'Physically demanding maintenance, working weekends and holidays, responding to unexpected equipment failures, and the emotional difficulty of losing animals.' },
    ],
    detail: { title: '12,000', paragraph: 'Steps in a working day. Aquarist Kaitlen Watson walks roughly 12,000 steps a day caring for animals and their habitats.' },
    sources: [{ label: 'N.C. Aquarium at Fort Fisher \u2014 2022', href: 'https://kure-beach.wilmingtonandbeaches.com/blog/post/a-day-in-the-life-of-an-aquarist-at-the-nc-aquarium-at-fort-fisher/' }],
  },
];
const pianoTunerPages = [
  {
    heading: 'The Occupation', photo: true,
    paragraph: 'Piano tuners adjust the tension of piano strings to bring an instrument into tune. By listening closely to vibrations and subtle differences in pitch, they make precise adjustments using specialized tools. Many also repair mechanical components and refine the instrument\'s tone and responsiveness. Their work combines acoustics, craftsmanship, and musical sensitivity, preparing pianos for everything from daily practice to world-class performances.',
    sources: [{ label: "WNYC \u2014 Carnegie Hall's Piano Tuner", href: 'https://wnyc.org/story/137371-blog-new-york-works-carneige-hall-gets-tune/' }],
  },
  {
    heading: 'The Person Behind It', photo: true,
    paragraph: 'Ted Mulcahey studied piano performance before exploring careers in teaching, insurance, and boat sales. Missing music, he decided to train as a piano technician and eventually worked at Steinway in New York. By 2016, he was caring for 120 pianos at the University of Colorado Boulder. Outside work, he enjoys rock and jazz music and builds his own stereo systems.',
    sources: [{ label: 'University of Colorado Boulder \u2014 Piano Man, March 2016', href: 'https://www.colorado.edu/music/2016/03/29/piano-man' }],
  },
  {
    heading: 'The Reality',
    groups: [
      { heading: 'The Rewards', tone: 'rewards', paragraph: 'Bringing instruments back to life, discovering the unique character of each piano, working independently, and quietly contributing to extraordinary musical performances.' },
      { heading: 'The Challenges', tone: 'challenges', paragraph: 'Years of technical training, repetitive and highly precise adjustments, demanding concert schedules, and the need for intense concentration in quiet environments.' },
    ],
    detail: { title: '12,000', paragraph: 'Approximately 12,000 individual parts in a piano. Behind its 88 familiar keys lies an incredibly complex mechanical instrument.' },
    sources: [{ label: 'University of Colorado Boulder \u2014 2016', href: 'https://www.colorado.edu/music/2016/03/29/piano-man' }],
  },
];
const beekeeperPages = [
  {
    heading: 'The Occupation', photo: true,
    paragraph: 'Beekeepers raise and care for honey bee colonies, monitoring their health, inspecting hives, and protecting them from pests and diseases. Their work changes with the seasons, following flowering plants and the natural rhythms of bees. Beyond producing honey and beeswax, managed honey bee colonies also contribute to the pollination of many agricultural crops. Beekeeping requires patience, careful observation, and a deep understanding of nature.',
    sources: [{ label: "FDA \u2014 Helping Agriculture's Helpful Honey Bees", href: 'https://www.fda.gov/animal-veterinary/animal-health-literacy/helping-agricultures-helpful-honey-bees' }],
  },
  {
    heading: 'The Person Behind It', photo: true,
    paragraph: 'Cameron Robertson grew up surrounded by honey bees in a family of professional beekeepers. His father and uncle, each with decades of experience, became his earliest mentors. As a second-generation beekeeper, he continues to learn through fellow beekeepers and scientific research. For Cameron, beekeeping is a full-time career rooted in family tradition and a lifetime of learning.',
    sources: [{ label: "American Farm Bureau Foundation for Agriculture \u2014 A Beekeeper's Story: An Interview With Cameron Robertson", href: 'https://www.agfoundation.org/news/a-beekeepers-story-an-interview-with-cameron-robertson' }],
  },
  {
    heading: 'The Reality',
    groups: [
      { heading: 'The Rewards', tone: 'rewards', paragraph: 'Working closely with nature, witnessing the remarkable cooperation within a bee colony, harvesting honey, and supporting the pollination of flowering plants and crops.' },
      { heading: 'The Challenges', tone: 'challenges', paragraph: 'Unpredictable weather, physically demanding work, bee stings, pests and diseases, and the emotional and financial difficulties of losing entire colonies.' },
    ],
    detail: { title: '1/12', paragraph: "Of a teaspoon. That's approximately how much honey a worker bee produces in her entire lifetime." },
    sources: [{ label: 'NASA HoneyBeeNet \u2014 Bee Facts', href: 'https://honeybeenet.gsfc.nasa.gov/Honeybees/Basics.htm' }],
  },
];
// New semantic IDs keep saved preview conversations separate, without migrating history.
const aquaristDialogue = {
  welcome: conversations.lamplighter.welcome, disclaimer: conversations.lamplighter.disclaimer,
  questions: [
    { id: 'aquarist-personalities', question: 'Do fish have personalities?', answer: "Absolutely! Some are curious and swim right up to me, while others hide whenever I come near. After spending enough time with them, you start noticing their little habits. I even have a few favorites, although I probably shouldn't admit that!" },
    { id: 'aquarist-training', question: 'Can you train a fish?', answer: "Yes! Some fish can learn to follow a target or swim to a particular spot for food. It helps us check their health without chasing them around the tank. You'd be surprised how much they can learn with a little patience." },
    { id: 'aquarist-love', question: 'What do you love most about your job?', answer: "Watching an animal become comfortable in its environment. Sometimes a shy little fish that used to hide all day finally comes out to explore. It's such a small moment, but it makes all the hard work feel worthwhile." },
    { id: 'aquarist-hardest', question: 'What is the hardest part of your job?', answer: "The animals can't tell me when something is wrong. I have to notice tiny changes in their behavior, appetite, or appearance. And sometimes, even when we do everything we can, we still lose an animal. That's never easy." },
    { id: 'aquarist-sharks', question: 'Do you ever get to swim with sharks?', answer: "Some aquarists do! With proper training and safety procedures, we can dive into large tanks to clean them and check on the animals. It might sound like an adventure, but underwater, I'm usually just busy scrubbing rocks!" },
    { id: 'aquarist-advice', question: 'Would you recommend this job to someone like me?', answer: "If you love animals, enjoy science, and don't mind getting your hands wet, you might really enjoy it. Just remember that caring for living things is a big responsibility. They need you even on weekends, holidays, and days when you'd rather stay in bed!" },
  ],
};
const pianoTunerDialogue = {
  welcome: conversations.lamplighter.welcome, disclaimer: conversations.lamplighter.disclaimer,
  questions: [
    { id: 'piano-tuner-perfect-pitch', question: 'Do you need perfect pitch to tune a piano?', answer: "Not necessarily. Perfect pitch can be helpful, but what really matters is learning to hear the relationships between notes. I listen to tiny fluctuations in sound that most people wouldn't notice. It's a skill that takes years of practice." },
    { id: 'piano-tuner-surroundings', question: 'Why do pianos go out of tune even when nobody plays them?', answer: 'Pianos are surprisingly sensitive to their surroundings. Changes in temperature and humidity can affect the wood and the tension of the strings. Even a piano sitting quietly in an empty room is constantly changing.' },
    { id: 'piano-tuner-love', question: 'What do you love most about your job?', answer: "That moment when everything finally comes together. A piano that sounded tired or uneven suddenly becomes expressive again. Sometimes I stay for a few extra minutes just to play it. That's my little reward." },
    { id: 'piano-tuner-hardest', question: 'What is the hardest part of your job?', answer: 'Knowing when to stop. I can spend a long time making tiny adjustments that almost nobody else would notice. You need high standards, but you also need to accept that absolute perfection is rarely possible.' },
    { id: 'piano-tuner-concerts', question: 'Do you get nervous before a big concert?', answer: "Sometimes, especially when the pianist is very particular about the instrument. I might make final adjustments just minutes before the performance. Once the concert begins, I can finally sit back and enjoy the music. If nobody notices my work, that's usually a good sign." },
    { id: 'piano-tuner-advice', question: 'Would you recommend this job to someone like me?', answer: "If you enjoy music, solving puzzles, and working carefully with your hands, certainly. You don't have to be a brilliant pianist. But you do need patience, curiosity, and the willingness to listen to the same note far more times than you'd expect!" },
  ],
};
const beekeeperDialogue = {
  welcome: conversations.lamplighter.welcome, disclaimer: conversations.lamplighter.disclaimer,
  questions: [
    { id: 'beekeeper-stings', question: 'Do you ever get stung by your bees?', answer: "Of course! It comes with the job. But honey bees usually sting when they feel threatened. Over the years, I've learned to move slowly and pay attention to their behavior. The calmer I am, the easier it is to work with them." },
    { id: 'beekeeper-communication', question: 'Can bees really talk to each other?', answer: "In their own way, yes! Honey bees perform something called a waggle dance to tell other bees where to find food. Imagine giving someone directions to a restaurant by dancing instead of speaking. Pretty clever, isn't it?" },
    { id: 'beekeeper-love', question: 'What do you love most about your job?', answer: "Opening a hive and seeing thousands of tiny creatures working together. Each bee has its own role, and somehow they manage to keep this little world running. No matter how many years I've been doing this, it still amazes me." },
    { id: 'beekeeper-hardest', question: 'What is the hardest part of your job?', answer: "Accepting that some things are beyond my control. Bad weather, diseases, and changes in the environment can destroy a colony despite all my efforts. Losing a hive I've cared for throughout the year is always heartbreaking." },
    { id: 'beekeeper-honey-flavors', question: 'Why does honey taste different sometimes?', answer: 'It depends on the flowers the bees visit. Clover, lavender, and orange blossoms can all produce honey with different flavors and colors. Every jar carries a little taste of the place and season it came from.' },
    { id: 'beekeeper-advice', question: 'Would you recommend this job to someone like me?', answer: "If you enjoy being outdoors, observing nature, and learning through experience, absolutely. But you'll need patience and a willingness to adapt. Bees don't follow human schedules. You'll have to learn to follow theirs." },
  ],
};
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
    pages: aquaristPages, dialogue: aquaristDialogue,
  },
  beekeeper: {
    folder: 'Beekeeper', title: 'The Beekeeper', enabled: true, ambientVolume: .6,
    door: { kind: 'arch', traceAlpha: true, center: 534, bottom: 1842, scale: 4.295 / (1842 - 53), outer: [196,872,53,420,1842], inner: [234,830,93,420,1817], color: 0xe6bfa7 },
    character: newCharacter(3.25, .075), cameras: cameraViews,
    pages: beekeeperPages, dialogue: beekeeperDialogue,
  },
  'piano-tuner': {
    folder: 'Piano Tuner', title: 'The Piano Tuner', enabled: true, ambientVolume: .6,
    door: { kind: 'rectangle', traceAlpha: true, center: 540, bottom: 1777, scale: 4.295 / (1777 - 141), outer: [133,949,141,141,1777], inner: [222,852,266,266,1753], color: 0xaebca4 },
    character: newCharacter(3.5, .075), cameras: cameraViews,
    pages: pianoTunerPages, dialogue: pianoTunerDialogue,
  },
};
export function resolveOccupation(search = '') {
  const id = new URLSearchParams(search).get('occupation');
  return Object.hasOwn(occupationConfig, id) && occupationConfig[id].enabled ? id : 'lamplighter';
}
