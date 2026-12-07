const london = 'https://www.londonmuseum.org.uk/collections/london-stories/gas-lamps-illuminated-london/';
const wroclaw = 'https://www.wroclaw.pl/dla-mieszkanca/wroclawski-latarnik-jedyny-taki-w-polsce-w-cylindrze-i-pelerynie-od-kilkunastu-lat-rozswietla-ostrow-tumski';

export const lamplighterPages = [
  {
    heading: 'The Occupation', photo: true,
    paragraph: 'Before electric streetlights, lamplighters were a familiar sight in cities. Today, a few still work in historic districts, lighting and extinguishing gas lamps by hand, maintaining their mechanisms, and repairing damaged lanterns. Their work keeps a centuries-old urban tradition alive.',
    sources: [
      { label: 'London Museum', href: london },
      { label: 'City of Wroclaw', href: wroclaw },
    ],
  },
  {
    heading: 'The Person Behind It', photo: true,
    paragraph: 'By January 2025, Robert Molendo had spent over sixteen years caring for nearly a hundred gas lamps in Wroclaw, Poland. He enjoys the quiet streets before the city wakes and meeting different people along his familiar route. Off duty, Robert enjoys tinkering, watching judo, and eating sweets.',
    sources: [{ label: 'City of Wroclaw \u2014 January 2025 Interview', href: wroclaw }],
  },
  {
    heading: 'The Reality',
    groups: [
      { heading: 'The Rewards', tone: 'rewards', paragraph: 'Quiet streets, unexpected encounters, and the satisfaction of keeping a centuries-old craft alive.' },
      { heading: 'The Challenges', tone: 'challenges', paragraph: 'Unconventional working hours, long walks in all weather, delicate maintenance work, and few opportunities in a disappearing profession.' },
    ],
    detail: { title: '2:30 AM', paragraph: "In summer, Robert's working day can begin before the city wakes." },
    sources: [{ label: 'City of Wroclaw \u2014 January 2025 Interview', href: wroclaw }],
  },
];
