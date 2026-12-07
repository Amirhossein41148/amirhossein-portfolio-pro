/* =========================================================================
   DATA — every piece of content on the site lives here. (Professional Edition)

   This edition is strictly professional: profile, technical skills, featured
   projects, experience / focus areas, and direct contact. No hobby content.

   ── PHOTOS ────────────────────────────────────────────────────────────────
   assets/profile.jpg (500 x 500) is the only photo slot. It is also baked
   into js/photos.js as a data URI, which is what the 3D card stands use
   (WebGL refuses file:// textures). If the file is missing, procedurally
   drawn Canvas2D artwork is used instead — the site never breaks.
   All gallery cards are procedural Canvas2D artwork (see js/posters.js),
   so there are no other image files to manage.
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
    tagline: 'WebGL / Three.js Developer · Motion Designer · Software Builder',
    github: 'Amirhossein41148',
    githubUrl: 'https://github.com/Amirhossein41148',
    email: 'AmirhosseinSafaeiOG@gmail.com',
    bio: [
      'Interactive web developer building real-time 3D experiences with Three.js and WebGL — including this fully walkable cyberpunk portfolio, hand-written in vanilla JavaScript with zero build step.',
      '4+ years of professional video editing in Adobe Premiere Pro and Photoshop, and 1+ year in After Effects: motion graphics, VFX compositing and complete project delivery for clients.',
      'Software builder: creator of Harmonia, a cyberpunk-styled music player shipping on Linux, Windows and Android.'
    ],
    stats: [
      { label: 'EDITING',  value: '4+ YRS' },
      { label: 'AFTER FX', value: '1+ YR' },
      { label: 'STACK',    value: 'JS · WEBGL' },
      { label: 'BASE',     value: 'MASHHAD, IR' }
    ]
  },

  /* Skill matrix shown in the ABOUT panel. */
  skills: [
    { name: 'Premiere Pro',       level: 92 },
    { name: 'Photoshop',          level: 88 },
    { name: 'After Effects',      level: 70 },
    { name: 'JavaScript',         level: 68 },
    { name: 'Three.js / WebGL',   level: 62 },
    { name: 'Motion Design',      level: 80 }
  ],

  /* Gallery ring cards. key → procedural art in posters.js (PRO_CARD_SPECS).
     img is optional: leave it out and the drawn artwork is always used. */
  cards: {
    skills: [
      { key:'premiere',    icon:'✂', title:'PREMIERE PRO',   sub:'Video Editing',
        note:'4+ years — cuts, colour, sound design and full delivery',
        accent:0x9999ff, css:'#9999ff' },
      { key:'photoshop',   icon:'▦', title:'PHOTOSHOP',      sub:'Image & Design',
        note:'Compositing, retouching, thumbnails and key art',
        accent:0x31a8ff, css:'#31a8ff' },
      { key:'afterfx',     icon:'▶', title:'AFTER EFFECTS',  sub:'Motion Graphics · VFX',
        note:'1+ year — titles, VFX compositing and animation',
        accent:0xd291ff, css:'#d291ff' },
      { key:'javascript',  icon:'{}', title:'JAVASCRIPT',     sub:'Vanilla JS · No Framework',
        note:'Hand-written, zero-dependency front-end engineering',
        accent:0xffbe0b, css:'#ffbe0b' },
      { key:'threejs',     icon:'◇', title:'THREE.JS / WEBGL', sub:'Real-time 3D Web',
        note:'Interactive 3D scenes, shaders and post-processing',
        accent:0x00f5ff, css:'#00f5ff' },
      { key:'motion',      icon:'✦', title:'MOTION DESIGN',  sub:'Animation & Visual Rhythm',
        note:'Kinetic type, transitions and reactive visuals',
        accent:0xff5c8a, css:'#ff5c8a' }
    ],
    projects: [
      { key:'harmonia',    icon:'♪', title:'HARMONIA',       sub:'Music Player · v3.0.0',
        note:'Cyberpunk-styled music player for Linux, Windows and Android',
        accent:0x00f5ff, css:'#00f5ff' },
      { key:'portfolio3d', icon:'⬢', title:'3D PORTFOLIO',   sub:'Three.js · WebGL · Vanilla JS',
        note:'This walkable cyberpunk plaza — zero build, zero dependencies',
        accent:0xbf00ff, css:'#bf00ff' },
      { key:'premedoagent', icon:'✈', title:'PREMEDO AGENT', sub:'Telegram Assistant Bot',
        note:'Personal AI assistant + bot factory built on the Telegram Bot API',
        accent:0x00ff9d, css:'#00ff9d' }
    ]
  },

  /* Featured projects — panel list (the same work as the PROJECTS ring). */
  projects: [
    {
      name: 'HARMONIA',
      version: 'v3.0.0',
      desc: 'A single-file music player with a cyberpunk-inspired interface. Playlists, keyboard-driven navigation and a reactive visualiser.',
      platforms: ['Linux', 'Windows', 'Android'],
      url: 'https://github.com/Amirhossein41148/Harmonia',
      accent: '#00f5ff'
    },
    {
      name: 'CYBERPUNK 3D PORTFOLIO',
      version: 'PRO EDITION',
      desc: 'A walkable real-time 3D portfolio plaza built with Three.js and vanilla JavaScript: glowing pillar zones, billboarded gallery rings, procedural Canvas2D artwork, a Web Audio synth and full desktop + mobile controls. Zero build step, zero runtime dependencies.',
      platforms: ['Web', 'WebGL', 'Three.js'],
      url: 'https://github.com/Amirhossein41148/amirhossein-portfolio-pro',
      accent: '#bf00ff'
    },
    {
      name: 'PREMEDO AGENT',
      version: 'TELEGRAM BOT',
      desc: 'A personal Telegram assistant bot with an AI chat core, a child-bot factory and group tooling — built on the official Telegram Bot API with a hardened, rate-limit-aware design.',
      platforms: ['Python', 'Telegram Bot API'],
      url: 'https://github.com/Amirhossein41148',
      accent: '#00ff9d'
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
      title: 'INTERACTIVE WEB & 3D DEVELOPMENT',
      meta: 'JAVASCRIPT · THREE.JS · WEBGL',
      points: [
        'Real-time 3D scenes with custom shaders and post-processing (bloom, film, RGB shift).',
        'Performance engineering for mobile GPUs: quality tiers, uniform budgets, NPOT-safe textures.',
        'Zero-dependency vanilla JavaScript — no framework, no bundler, no build step.'
      ]
    },
    {
      title: 'SOFTWARE & OPEN SOURCE',
      meta: 'GITHUB · CROSS-PLATFORM SHIPPING',
      points: [
        'Harmonia music player shipped for Linux, Windows and Android.',
        'Telegram assistant tooling (Premedo Agent) on the official Bot API.',
        'All public work is open source on GitHub under Amirhossein41148.'
      ]
    }
  ],

  focus: ['Real-time 3D on the web', 'Motion graphics & VFX', 'Video editing for creators & brands', 'Interactive front-end engineering'],

  contact: [
    { icon:'⌘', label:'GITHUB', value:'Amirhossein41148',
      href:'https://github.com/Amirhossein41148' },
    { icon:'✉', label:'EMAIL',  value:'AmirhosseinSafaeiOG@gmail.com',
      href:'mailto:AmirhosseinSafaeiOG@gmail.com' }
  ],

  /* Zones you can walk to. x/z are world coords, radius = auto-open distance.
     gallery: 'skills' | 'projects' | null — which card ring stands here.
     Order in this array = warp keys 1–5 and the top nav order. */
  nodes: [
    { id:'about',      label:'ABOUT',      x:  0, z:-18, colour:0x00f5ff, radius:5, gallery:null       },
    { id:'skills',     label:'SKILLS',     x: 24, z: -4, colour:0xff006e, radius:6, gallery:'skills'   },
    { id:'projects',   label:'PROJECTS',   x:-24, z: -4, colour:0xffbe0b, radius:6, gallery:'projects' },
    { id:'experience', label:'EXPERIENCE', x:-16, z: 20, colour:0xbf00ff, radius:5, gallery:null       },
    { id:'contact',    label:'CONTACT',    x: 16, z: 20, colour:0x00ff9d, radius:5, gallery:null       }
  ]
};

window.DATA = DATA;
window.SIZES = SIZES;
