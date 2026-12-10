/* =========================================================================
   DATA — every piece of content on the site lives here. (Professional Edition)

   This edition is strictly professional: profile, technical skills, featured
   projects, experience / focus areas, and direct contact. No hobby content.

   ── PHOTOS ────────────────────────────────────────────────────────────────
   Photos: assets/profile.jpg (500 x 500) and assets/cards/*.jpg (600 x 800)
   are baked into js/photos.js as data URIs, which is what the 3D card
   stands, panels and lightbox use (the 3D engine refuses file:// textures).
   If a photo is missing, procedurally drawn Canvas2D artwork is used
   instead — the site never breaks.
   ========================================================================= */

const SIZES = {
  card:    { w: 600, h: 800 },   // 3:4 — gallery ring cards (skills + projects)
  profile: { w: 500, h: 500 }    // 1:1
};

const DRIVE_URL = 'https://drive.google.com/drive/folders/1jG21p7V88Bb3mU19w3qpWWd9RhHCb7Wn';

const DATA = {
  identity: {
    name: 'Amirhossein Safaei',
    handle: 'AMIRHOSSEIN',
    suffix: '.dev',
    initials: 'AS',
    img: 'assets/profile.jpg',          // 500 x 500
    tagline: 'Video Editor · Motion Designer · Digital Creator',
    github: 'Amirhossein41148',
    githubUrl: 'https://github.com/Amirhossein41148',
    linkedin: 'amirhossein-safaei-dev',
    linkedinUrl: 'https://www.linkedin.com/in/amirhossein-safaei-dev/',
    telegram: 'AmirPrem',
    email: 'AmirhosseinSafaeiOG@gmail.com',
    bio: [
      'Video editor and motion designer with 4+ years in Adobe Premiere Pro and Photoshop, and 1+ year in After Effects — motion graphics, VFX compositing and complete project delivery for clients.',
      'Digital creator: builder of Harmonia, a music player with a dark-themed UI, shipping on Linux, Windows and Android.',
      'This portfolio is an interactive 3D showcase of that work — walk through the scene and browse the cards.'
    ],
    stats: [
      { label: 'EDITING',  value: '4+ YRS' },
      { label: 'AFTER FX', value: '1+ YR' },
      { label: 'TOOLS',    value: 'PR · AE · PS' },
      { label: 'BASE',     value: 'MASHHAD, IR' }
    ]
  },

  /* Skill matrix shown in the ABOUT panel. */
  skills: [
    { name: 'Premiere Pro',       level: 92 },
    { name: 'Photoshop',          level: 88 },
    { name: 'After Effects',      level: 70 },
    { name: 'Motion Design',      level: 80 }
  ],

  /* Gallery ring cards. key → art in posters.js (PRO_CARD_SPECS, used as a
     fallback) and img → the card photo in assets/cards/, also baked into
     js/photos.js as a data URI (which is what actually displays everywhere). */
  cards: {
    skills: [
      { key:'premiere',    title:'PREMIERE PRO',   sub:'Video Editing',
        note:'4+ years — cuts, colour, sound design and full delivery',
        img:'assets/cards/premiere-pro.jpg',
        accent:0x9999ff, css:'#9999ff' },
      { key:'photoshop',   title:'PHOTOSHOP',      sub:'Image & Design',
        note:'Compositing, retouching, thumbnails and key art',
        img:'assets/cards/photoshop.jpg',
        accent:0x31a8ff, css:'#31a8ff' },
      { key:'afterfx',     title:'AFTER EFFECTS',  sub:'Motion Graphics · VFX',
        note:'1+ year — titles, VFX compositing and animation',
        img:'assets/cards/after-effects.jpg',
        accent:0xd291ff, css:'#d291ff' },
      { key:'motion',      title:'MOTION DESIGN',  sub:'Animation & Visual Rhythm',
        note:'Kinetic type, transitions and reactive visuals',
        img:'assets/cards/motion-design.jpg',
        accent:0xc98aa0, css:'#c98aa0' }
    ],
    projects: [
      { key:'showreel',    title:'SHOWREEL',       sub:'Video Editing Samples',
        note:'Selected editing and motion work — opens the Drive folder',
        big:true, url:DRIVE_URL, cta:'Open Google Drive folder',
        accent:0xc8a96a, css:'#c8a96a' },
      { key:'harmonia',    title:'HARMONIA',       sub:'Music Player · v3.0.0',
        note:'Music player with a dark-themed UI for Linux, Windows and Android',
        img:'assets/cards/harmonia.jpg',
        accent:0x7fb7bd, css:'#7fb7bd' },
      { key:'portfolio3d', title:'3D PORTFOLIO',   sub:'Interactive 3D Showcase',
        note:'This walkable 3D scene — a real-time 3D portfolio experience',
        img:'assets/cards/3d-portfolio.jpg',
        accent:0xa58fc4, css:'#a58fc4' }
    ]
  },

  /* Featured projects — panel list (the same work as the PROJECTS ring). */
  projects: [
    {
      name: 'VIDEO EDITING SAMPLES',
      version: 'SHOWREEL',
      desc: 'Selected video editing and motion design work, collected in one Google Drive folder.',
      platforms: ['Google Drive', 'Video'],
      url: DRIVE_URL,
      cta: 'Open Google Drive folder',
      accent: '#c8a96a'
    },
    {
      name: 'HARMONIA',
      version: 'v3.0.0',
      desc: 'A single-file music player with a dark-themed interface. Playlists, keyboard-driven navigation and a reactive visualiser.',
      platforms: ['Linux', 'Windows', 'Android'],
      url: 'https://github.com/Amirhossein41148/Harmonia',
      accent: '#7fb7bd'
    },
    {
      name: '3D PORTFOLIO',
      version: 'INTERACTIVE SHOWCASE',
      desc: 'A walkable real-time 3D portfolio: five walk-to sections, billboarded gallery rows, Canvas2D artwork, an ambient soundtrack and full desktop + mobile controls. An interactive showcase of editing, motion-design and creative-tech work.',
      platforms: ['Web', 'Interactive 3D'],
      url: 'https://github.com/Amirhossein41148/amirhossein-portfolio-pro',
      accent: '#a58fc4'
    }
  ],

  /* Experience / credentials / focus areas — EXPERIENCE panel. */
  experience: [
    {
      title: 'VIDEO EDITING & MOTION DESIGN',
      meta: '4+ YEARS · PREMIERE PRO / PHOTOSHOP / AFTER EFFECTS',
      points: [
        'End-to-end project delivery: edit, colour, sound, graphics and export.',
        'Motion graphics and VFX compositing in After Effects (1+ year).',
        'Design work in Photoshop: compositing, key art and thumbnails.'
      ]
    },
    {
      title: 'CREATIVE TECH PROJECTS',
      meta: 'HARMONIA · INTERACTIVE 3D PORTFOLIO',
      points: [
        'Harmonia: a music player with a dark-themed UI, shipped for Linux, Windows and Android.',
        'This portfolio: an interactive 3D showcase presenting editing and motion work in a walkable plaza.',
        'Ongoing creative-tech experiments published as open source on GitHub.'
      ]
    },
    {
      title: 'SOFTWARE & OPEN SOURCE',
      meta: 'GITHUB · CROSS-PLATFORM SHIPPING',
      points: [
        'Harmonia music player shipped for Linux, Windows and Android.',
        'All public work is open source on GitHub under Amirhossein41148.'
      ]
    }
  ],

  focus: ['Motion graphics & VFX', 'Video editing for creators & brands', 'Creative tech & interactive showcases', 'Visual storytelling'],


  /* Zones you can walk to — an axial layout, not a pentagon: ABOUT on the
     north axis, the two gallery wings east/west, EXPERIENCE and CONTACT on
     the southern diagonals. x/z are world coords, radius = auto-open
     distance. gallery rows: card i of n sits at (cx,cz) + (ax,az) *
     (i - (n-1)/2) * gap. view: per-zone camera framing (cam/look/fov)
     consumed by World.teleportTo. Order = warp keys 1-5 and nav order. */
  nodes: [
    { id:'about',      label:'ABOUT',      x:  0, z:-40, colour:0xc8a96a, radius:7, gallery:null,
      view:{ cam:[0,-30], look:[0,3.0,-40], fov:70 } },
    { id:'skills',     label:'SKILLS',     x:-36, z: -6, colour:0xc8a96a, radius:6, gallery:'skills',
      row:{ cx:-46, cz:-6, ax:0, az:1, gap:8 },
      view:{ cam:[-26,-6], look:[-46,2.6,-6], fov:72 } },
    { id:'projects',   label:'PROJECTS',   x: 36, z: -6, colour:0xc8a96a, radius:6, gallery:'projects',
      row:{ cx:46, cz:-6, ax:0, az:1, gap:9 },
      view:{ cam:[26,-6], look:[46,2.6,-6], fov:72 } },
    { id:'experience', label:'EXPERIENCE', x:-26, z: 28, colour:0xc8a96a, radius:6, gallery:null,
      view:{ cam:[-19.9,21.4], look:[-26,3.0,28], fov:70 } },
    { id:'contact',    label:'CONTACT',    x: 26, z: 28, colour:0xc8a96a, radius:6, gallery:null,
      view:{ cam:[19.9,21.4], look:[26,3.0,28], fov:70 } }
  ]
};

/* Contact links are built FROM identity, so every URL exists exactly
   once in this file (in identity, above). The UI renders these four as
   identical buttons with brand icons. */
DATA.contact = [
  { key:'email',    label:'Email',    value: DATA.identity.email,
    href: 'mailto:' + DATA.identity.email, icon: 'gmail' },
  { key:'github',   label:'GitHub',   value: DATA.identity.github,
    href: DATA.identity.githubUrl, icon: 'github' },
  { key:'linkedin', label:'LinkedIn', value: DATA.identity.linkedin,
    href: DATA.identity.linkedinUrl, icon: 'linkedin' },
  { key:'telegram', label:'Telegram', value: '@' + DATA.identity.telegram,
    href: 'https://t.me/' + DATA.identity.telegram, icon: 'telegram' }
];
DATA.driveUrl = DRIVE_URL;

/* Project gallery cards inherit the outbound URL of their panel article,
   so the lightbox action button works on them too — and the URL still
   exists exactly once (in DATA.projects). Skill cards deliberately get
   no url: they have nothing external to open. */
const _cardArticle = { harmonia: 'HARMONIA', portfolio3d: '3D PORTFOLIO' };
DATA.cards.projects.forEach(c => {
  if (c.url) return;
  const p = DATA.projects.find(x => x.name === _cardArticle[c.key]);
  if (p) { c.url = p.url; c.cta = p.cta || 'Open on GitHub'; }
});

window.DATA = DATA;
window.SIZES = SIZES;
