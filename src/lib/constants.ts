import type { MerchRequest, PromptItem, UploadItem } from "@/types/journal";

export const PROMPTS: PromptItem[] = [
  {
    id: "p01",
    code: "#01",
    title: "A leaf shaped like a heart",
    vibe: "EASY",
    desc: "Look under trees, hedges, or sidewalk cracks for a natural heart shape.",
    isFeatured: true,
  },
  {
    id: "p02",
    code: "#02",
    title: "Shadow of a fence at 4 PM",
    vibe: "CHILL",
    desc: "Catch long afternoon shadows creating stripes or geometric patterns.",
  },
  {
    id: "p03",
    code: "#03",
    title: "Moss growing on concrete",
    vibe: "EASY",
    desc: "Find tiny green ecosystems reclaiming walls, steps, or damp curbs.",
  },
  {
    id: "p04",
    code: "#04",
    title: "A spiderweb catching morning dew",
    vibe: "RARE",
    desc: "Spot glistening silk threads stretched between branches or railings.",
  },
  {
    id: "p05",
    code: "#05",
    title: "Three different shades of green",
    vibe: "CHILL",
    desc: "Frame one shot that contrasts mint, olive, lime, or deep forest green.",
  },
  {
    id: "p06",
    code: "#06",
    title: "A cloud that looks like an animal",
    vibe: "CHILL",
    desc: "Tilt your head up. Bonus XP for dragons, dogs, or sleepy whales.",
  },
];

export function makeArtSVG(bg: string, shapeMarkup: string): string {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 400'>
    <rect width='400' height='400' fill='${bg}'/>
    <g stroke='#0000FF' stroke-width='6' stroke-linejoin='round' stroke-linecap='round'>
      ${shapeMarkup}
    </g>
  </svg>`;
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}

export const PRESET_PHOTOS = [
  {
    label: "Heart Leaf",
    url: makeArtSVG(
      "#EEF2FF",
      `
      <rect x='0' y='310' width='400' height='90' fill='#FFFFFF' stroke='none'/>
      <path d='M200 320 C120 260 65 200 85 125 C100 75 160 70 200 125 C240 70 300 75 315 125 C335 200 280 260 200 320 Z' fill='#FFFFFF'/>
      <line x1='200' y1='130' x2='200' y2='355' stroke='#0000FF'/>
      <line x1='200' y1='200' x2='140' y2='160' stroke='#0000FF'/>
      <line x1='200' y1='200' x2='260' y2='160' stroke='#0000FF'/>
      <line x1='200' y1='250' x2='155' y2='220' stroke='#0000FF'/>
      <line x1='200' y1='250' x2='245' y2='220' stroke='#0000FF'/>
    `
    ),
  },
  {
    label: "Fence Shadow",
    url: makeArtSVG(
      "#0000FF",
      `
      <polygon points='0,250 400,150 400,400 0,400' fill='#FFFFFF'/>
      <line x1='40' y1='240' x2='120' y2='400' stroke='#0000FF' stroke-width='16'/>
      <line x1='120' y1='220' x2='210' y2='400' stroke='#0000FF' stroke-width='16'/>
      <line x1='200' y1='200' x2='300' y2='400' stroke='#0000FF' stroke-width='16'/>
      <line x1='280' y1='180' x2='390' y2='400' stroke='#0000FF' stroke-width='16'/>
      <circle cx='80' cy='90' r='36' fill='#EEF2FF'/>
    `
    ),
  },
  {
    label: "Moss Block",
    url: makeArtSVG(
      "#EEF2FF",
      `
      <rect x='40' y='160' width='320' height='200' fill='#FFFFFF'/>
      <rect x='40' y='260' width='320' height='100' fill='#EEF2FF'/>
      <path d='M55 160 Q75 110 105 140 Q135 90 175 130 Q210 95 250 135 Q295 100 325 140 Q345 120 355 160 Z' fill='#0000FF'/>
      <circle cx='120' cy='190' r='16' fill='#EEF2FF'/>
      <circle cx='150' cy='180' r='10' fill='#EEF2FF'/>
      <circle cx='280' cy='210' r='22' fill='#EEF2FF'/>
      <circle cx='240' cy='185' r='12' fill='#EEF2FF'/>
    `
    ),
  },
  {
    label: "Cloud Dog",
    url: makeArtSVG(
      "#0000FF",
      `
      <path d='M75 230 C50 230 45 190 75 180 C85 135 140 120 175 145 C195 110 265 110 285 150 C330 145 355 185 330 220 C320 235 300 235 280 235 Z' fill='#FFFFFF' stroke='#FFFFFF'/>
      <circle cx='140' cy='175' r='8' fill='#0000FF' stroke='none'/>
      <circle cx='110' cy='190' r='10' fill='#0000FF' stroke='none'/>
      <rect x='30' y='300' width='340' height='24' fill='#EEF2FF' stroke='none'/>
    `
    ),
  },
];

export const INITIAL_UPLOADS: UploadItem[] = [
  {
    id: "u1",
    promptId: "p01",
    caption: "Found right beside the library steps after light rain.",
    location: "MG Road Corner",
    timeTag: "Morning",
    weatherTag: "Rainy",
    author: "@mira.walks",
    time: "2h ago",
    likes: 18,
    liked: false,
    dropVotes: 4,
    dropVoted: false,
    mine: false,
    image: PRESET_PHOTOS[0].url,
  },
  {
    id: "u2",
    promptId: "p02",
    caption: "4:15 PM stripes stretching all the way across the driveway.",
    location: "Kulashekara",
    timeTag: "Golden Hour",
    weatherTag: "Sunny",
    author: "@arjun_k",
    time: "5h ago",
    likes: 24,
    liked: false,
    dropVotes: 7,
    dropVoted: false,
    mine: true,
    image: PRESET_PHOTOS[1].url,
  },
  {
    id: "u3",
    promptId: "p03",
    caption: "Fluffy velvet moss taking over the old garden wall.",
    location: "Kadri Park",
    timeTag: "Morning",
    weatherTag: "Cloudy",
    author: "@neha.lens",
    time: "1d ago",
    likes: 31,
    liked: false,
    dropVotes: 9,
    dropVoted: false,
    mine: false,
    image: PRESET_PHOTOS[2].url,
  },
  {
    id: "u4",
    promptId: "p06",
    caption: "Definitely a sleepy golden retriever floating north.",
    location: "Rooftop terrace",
    timeTag: "Golden Hour",
    weatherTag: "Cloudy",
    author: "@sky_noticer",
    time: "1d ago",
    likes: 42,
    liked: false,
    dropVotes: 12,
    dropVoted: false,
    mine: true,
    image: PRESET_PHOTOS[3].url,
  },
  {
    id: "u5",
    promptId: "p04",
    caption: "Tiny geometric web sparkling between two hibiscus stems.",
    location: "Backyard gate",
    timeTag: "Morning",
    weatherTag: "Sunny",
    author: "@dev_outdoors",
    time: "2d ago",
    likes: 19,
    liked: false,
    dropVotes: 5,
    dropVoted: false,
    mine: false,
    image: makeArtSVG(
      "#FFFFFF",
      `
      <line x1='200' y1='40' x2='200' y2='360' stroke='#0000FF'/>
      <line x1='40' y1='200' x2='360' y2='200' stroke='#0000FF'/>
      <line x1='80' y1='80' x2='320' y2='320' stroke='#0000FF'/>
      <line x1='320' y1='80' x2='80' y2='320' stroke='#0000FF'/>
      <circle cx='200' cy='200' r='120' fill='none' stroke='#0000FF' stroke-width='4'/>
      <circle cx='200' cy='200' r='78' fill='none' stroke='#0000FF' stroke-width='4'/>
      <circle cx='200' cy='200' r='36' fill='none' stroke='#0000FF' stroke-width='4'/>
      <circle cx='120' cy='120' r='10' fill='#EEF2FF'/>
      <circle cx='280' cy='140' r='8' fill='#EEF2FF'/>
      <circle cx='240' cy='280' r='12' fill='#0000FF'/>
    `
    ),
  },
  {
    id: "u6",
    promptId: "p05",
    caption: "Bright sprout, deep fern, and dusty sage all in one pot.",
    location: "Balcony shelf",
    timeTag: "Golden Hour",
    weatherTag: "Sunny",
    author: "@you",
    time: "2d ago",
    likes: 15,
    liked: false,
    dropVotes: 3,
    dropVoted: false,
    mine: true,
    image: makeArtSVG(
      "#EEF2FF",
      `
      <rect x='110' y='240' width='180' height='120' fill='#FFFFFF'/>
      <rect x='95' y='220' width='210' height='26' fill='#0000FF'/>
      <ellipse cx='200' cy='130' rx='35' ry='85' fill='#0000FF'/>
      <ellipse cx='140' cy='165' rx='32' ry='70' transform='rotate(-28 140 165)' fill='#FFFFFF'/>
      <ellipse cx='260' cy='165' rx='32' ry='70' transform='rotate(28 260 165)' fill='#EEF2FF'/>
    `
    ),
  },
];

export const INITIAL_MERCH_REQUESTS: MerchRequest[] = [
  {
    id: "mr1",
    photoId: "u2",
    promptCode: "#02",
    colorName: "White",
    size: "L",
    placement: "FRONT",
    name: "Arjun",
    status: "QUEUED",
  },
];
