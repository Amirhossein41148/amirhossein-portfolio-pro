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
        accent:0xff5c8a, css:'#ff5c8a' }
    ],
    projects: [
      { key:'harmonia',    title:'HARMONIA',       sub:'Music Player · v3.0.0',
        note:'Music player with a dark-themed UI for Linux, Windows and Android',
        img:'assets/cards/harmonia.jpg',
        accent:0x00f5ff, css:'#00f5ff' },
      { key:'portfolio3d', title:'3D PORTFOLIO',   sub:'Interactive 3D Showcase',
        note:'This walkable 3D scene — a real-time 3D portfolio experience',
        img:'assets/cards/3d-portfolio.jpg',
        accent:0xbf00ff, css:'#bf00ff' }
    ]
  },

  /* Featured projects — panel list (the same work as the PROJECTS ring). */
  projects: [
    {
      name: 'HARMONIA',
      version: 'v3.0.0',
      desc: 'A single-file music player with a dark-themed interface. Playlists, keyboard-driven navigation and a reactive visualiser.',
      platforms: ['Linux', 'Windows', 'Android'],
      url: 'https://github.com/Amirhossein41148/Harmonia',
      accent: '#00f5ff'
    },
    {
      name: '3D PORTFOLIO',
      version: 'INTERACTIVE SHOWCASE',
      desc: 'A walkable real-time 3D portfolio: five walk-to sections, billboarded gallery rings, Canvas2D artwork, a Web Audio synth and full desktop + mobile controls. An interactive showcase of editing, motion-design and creative-tech work.',
      platforms: ['Web', 'Interactive 3D'],
      url: 'https://github.com/Amirhossein41148/amirhossein-portfolio-pro',
      accent: '#bf00ff'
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

  contact: [
    { label:'GITHUB', value:'Amirhossein41148',
      href:'https://github.com/Amirhossein41148' },
    { label:'EMAIL',  value:'AmirhosseinSafaeiOG@gmail.com',
      href:'mailto:AmirhosseinSafaeiOG@gmail.com' }
  ],

  /* Zones you can walk to. x/z are world coords, radius = auto-open distance.
     view: per-zone camera framing (dist/height/lookY/fov) for cinematic flights.
     gallery: 'skills' | 'projects' | null — which card ring stands here.
     Order in this array = warp keys 1–5 and the top nav order. */
  nodes: [
    { id:'about',      label:'ABOUT',      x:  0, z:-18, colour:0xc8a96a, radius:5, gallery:null      , view:{ dist:8, height:1.9, lookY:2.4, fov:70 } },
    { id:'skills',     label:'SKILLS',     x: 24, z: -4, colour:0xc8a96a, radius:6, gallery:'skills'  , view:{ dist:8, height:1.9, lookY:2.4, fov:70 } },
    { id:'projects',   label:'PROJECTS',   x:-24, z: -4, colour:0xc8a96a, radius:6, gallery:'projects', view:{ dist:8, height:1.9, lookY:2.4, fov:70 } },
    { id:'experience', label:'EXPERIENCE', x:-16, z: 20, colour:0xc8a96a, radius:5, gallery:null      , view:{ dist:8, height:1.9, lookY:2.4, fov:70 } },
    { id:'contact',    label:'CONTACT',    x: 16, z: 20, colour:0xc8a96a, radius:5, gallery:null      , view:{ dist:8, height:1.9, lookY:2.4, fov:70 } }
  ]
};

window.DATA = DATA;
window.SIZES = SIZES;
