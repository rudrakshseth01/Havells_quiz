// data.jsx — characters, questions, emojis, bot names

const CHARACTERS = [
  { id: 'ninja',     name: 'Shadow Ninja',     glyph: '忍', accent: '#7B61FF', sub: 'Stealth · Strike' },
  { id: 'robot',     name: 'Mech Unit-07',     glyph: '⌬', accent: '#00D9C0', sub: 'Logic · Speed'    },
  { id: 'wizard',    name: 'Arc Wizard',       glyph: '✦', accent: '#A86BFF', sub: 'Wisdom · Arcane'  },
  { id: 'pirate',    name: 'Captain Vega',     glyph: '☠', accent: '#FF7849', sub: 'Bold · Cunning'   },
  { id: 'astronaut', name: 'Astro Nomad',      glyph: '◐', accent: '#4D9DFF', sub: 'Explore · Float'  },
  { id: 'samurai',   name: 'Lone Samurai',     glyph: '刀', accent: '#FF4D6D', sub: 'Honor · Blade'   },
  { id: 'dragon',    name: 'Dragon Rider',     glyph: '⟁', accent: '#FFB23F', sub: 'Fire · Fury'      },
  { id: 'hacker',    name: 'Cyber Hacker',     glyph: '⌥', accent: '#00FF94', sub: 'Code · Glitch'    },
  { id: 'alien',     name: 'Alien Cmdr.',      glyph: '◉', accent: '#B6FF3C', sub: 'Signal · Hive'    },
  { id: 'assassin',  name: 'Stealth Assassin', glyph: '✗', accent: '#E94560', sub: 'Silent · Lethal'  },
  { id: 'mage',      name: 'Fire Mage',        glyph: '⚝', accent: '#FF5A1F', sub: 'Flame · Ember'    },
  { id: 'explorer',  name: 'Space Explorer',   glyph: '✺', accent: '#5BD0FF', sub: 'Chart · Drift'    },
];

const EMOJIS = ['🔥', '😂', '🚀', '😭', '💀', '⚡', '👑', '🎯'];

const QUESTIONS = [
  {
    id: 1,
    text: 'Which protocol is primarily used for secure shell access to remote servers?',
    options: ['FTP', 'SSH', 'SMTP', 'POP3'],
    correct: 1,
    duration: 20,
  },
  {
    id: 2,
    text: 'What does the acronym "API" stand for in software engineering?',
    options: [
      'Automated Process Interface',
      'Advanced Program Integration',
      'Application Programming Interface',
      'Application Performance Indicator',
    ],
    correct: 2,
    duration: 20,
  },
  {
    id: 3,
    text: 'Which of these is NOT a NoSQL database?',
    options: ['MongoDB', 'Redis', 'PostgreSQL', 'Cassandra'],
    correct: 2,
    duration: 18,
  },
  {
    id: 4,
    text: 'In networking, what does DNS resolve?',
    options: [
      'IP addresses to MAC addresses',
      'Domain names to IP addresses',
      'URLs to HTML',
      'Ports to services',
    ],
    correct: 1,
    duration: 20,
  },
  {
    id: 5,
    text: 'Which HTTP status code indicates "Not Found"?',
    options: ['200', '301', '404', '503'],
    correct: 2,
    duration: 15,
  },
];

// Bot personas the demo will animate joining + answering.
const BOT_NAMES = [
  'Priya R.', 'Rahul K.', 'Aanya S.', 'Vikram M.', 'Neha P.',
  'Arjun T.', 'Diya G.', 'Karan V.', 'Meera J.', 'Rohan B.',
  'Sneha L.', 'Aditya N.', 'Kavya D.', 'Ishaan C.', 'Tara F.',
];

Object.assign(window, { CHARACTERS, EMOJIS, QUESTIONS, BOT_NAMES });
