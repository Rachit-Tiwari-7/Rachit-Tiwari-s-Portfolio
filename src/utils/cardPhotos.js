/**
 * 12 comic-bordered photo cards for the 3D curling spline -> 4x3 grid showcase.
 * Each card is composited into an ink-bordered comic panel. Victory photos
 * share the full-size and preview WebPs used by the trophy shelf.
 */
export const PORTFOLIO_CARDS = [
  {
    id: 'gsoc-innovators',
    title: 'Summer of Code — GSoC Innovators',
    tag: 'Hackathon / 01',
    imageUrl: '/cards/card-01.webp',
  },
  {
    id: 'genai-hackathon',
    title: 'GenAI Hackathon — Trophy & Certs',
    tag: 'Award / 02',
    imageUrl: '/cards/card-02.webp',
  },
  {
    id: 'csi-team-rocket',
    title: 'CSI Chapter — Team Rocket',
    tag: 'Achievement / 03',
    imageUrl: '/cards/card-03.webp',
  },
  {
    id: 'hilltop-ride',
    title: 'Hilltop Ride — Monsoon Overcast',
    tag: 'Portrait / 04',
    imageUrl: '/cards/card-04.webp',
  },
  {
    id: 'good-boy',
    title: 'Quiet Company — Good Boy',
    tag: 'Moments / 05',
    imageUrl: '/cards/card-11.webp',
  },
  {
    id: 'wedding-lights',
    title: 'Wedding Night — Lights & Crew',
    tag: 'Memories / 06',
    imageUrl: '/cards/card-06.webp',
  },
  {
    id: 'twilight-courtyard',
    title: 'Twilight Courtyard — Winter Shawl',
    tag: 'Evening / 07',
    imageUrl: '/cards/card-07.webp',
  },
  {
    id: 'rooftop-terrace',
    title: 'Rooftop Terrace — Squad Lift',
    tag: 'Friends / 08',
    imageUrl: '/cards/card-08.webp',
  },
  {
    id: 'git-together-victory',
    title: 'Git Together Hackathon — First Prize',
    tag: 'Award / 09',
    imageUrl: '/trophies/git-together-victory.webp',
    previewUrl: '/trophies/previews/git-together-victory.webp',
  },
  {
    id: 'nextgen-victory',
    title: 'NextGen Hackathon — First Place',
    tag: 'Award / 10',
    imageUrl: '/trophies/nextgen-victory.webp',
    previewUrl: '/trophies/previews/nextgen-victory.webp',
  },
  {
    id: 'cyber-carnival-victory',
    title: 'Cyber Carnival Hackathon — Second Place',
    tag: 'Award / 11',
    imageUrl: '/trophies/cyber-carnival-victory.webp',
    previewUrl: '/trophies/previews/cyber-carnival-victory.webp',
  },
  {
    id: 'prompt-wars-victory',
    title: 'Prompt Wars — First Runner-Up',
    tag: 'Award / 12',
    imageUrl: '/trophies/prompt-wars-victory.webp',
    previewUrl: '/trophies/previews/prompt-wars-victory.webp',
  },
];

const previews = import.meta.glob('../assets/preview/*.webp', {
  eager: true, query: '?url', import: 'default',
});

export function previewUrl(card) {
  return card.previewUrl ?? previews['../assets/preview/' + card.imageUrl.split('/').pop()];
}

