import warriorSvg from './warrior.svg?raw';
import goblinSvg from './goblin.svg?raw';
import goblinArcherSvg from './goblin-archer.svg?raw';

/**
 * Jetons des créatures : médaillons SVG dessinés par programme à partir de
 * quelques paramètres (tête, tenue, coiffe, arme). Ajouter un monstre = ajouter
 * une entrée ici.
 */

type Head = 'human' | 'goblin' | 'orc' | 'skull' | 'zombie' | 'ogre' | 'kobold' | 'bugbear' | 'wolf' | 'hobgoblin';
type Hat = 'wizard' | 'hood' | 'helmet' | 'horned' | 'mitre' | 'bandana' | 'crown' | 'none';
type WeaponIcon = 'sword' | 'bow' | 'staff' | 'mace' | 'axe' | 'club' | 'dagger' | 'sling' | 'crossbow' | 'morningstar' | 'scimitar' | 'none';

interface Portrait {
  bg: [string, string];
  ring: 'hero' | 'enemy' | 'boss';
  body: string;
  bodyKind: 'robe' | 'leather' | 'armor' | 'rags' | 'fur' | 'bones';
  trim?: string;
  head: Head;
  skin: [string, string];
  eyes: string;
  glow?: boolean;
  hat?: Hat;
  hatColor?: string;
  hair?: string;
  beard?: string;
  weapon?: WeaponIcon;
  shield?: string;
}

const RINGS = {
  hero: ['#f6dc8c', '#b88a35', '#6e4c16'],
  enemy: ['#c46a4a', '#7a2e1e', '#3a140c'],
  boss: ['#e0b0ff', '#8a3ab0', '#2e0e40'],
};

function weaponSvg(w: WeaponIcon): string {
  const steel = 'url(#steel)';
  switch (w) {
    case 'sword':
      return `<g transform="rotate(28 64 64)"><rect x="86" y="4" width="8" height="62" rx="2" fill="${steel}" stroke="#2b3138" stroke-width="1.5"/><rect x="80" y="64" width="20" height="6" rx="2" fill="#c9a24a"/><rect x="87" y="70" width="6" height="14" fill="#5a3a1e"/></g>`;
    case 'scimitar':
      return `<path d="M96 100 C110 80 112 56 102 34 C108 58 102 80 90 96 Z" fill="${steel}" stroke="#2a2622" stroke-width="1.5"/>`;
    case 'dagger':
      return `<g transform="rotate(35 64 64)"><path d="M90 30 L96 30 L95 62 L91 62 Z" fill="${steel}" stroke="#2b3138" stroke-width="1.2"/><rect x="86" y="62" width="14" height="4" fill="#c9a24a"/><rect x="90" y="66" width="6" height="10" fill="#3a2614"/></g>`;
    case 'bow':
      return `<path d="M100 18 C124 50 124 78 100 110" fill="none" stroke="#7a5228" stroke-width="5" stroke-linecap="round"/><path d="M100 18 L100 110" stroke="#e8e0c8" stroke-width="1.2"/>`;
    case 'crossbow':
      return `<g transform="rotate(-20 96 50)"><rect x="92" y="20" width="7" height="60" rx="2" fill="#6b4a22" stroke="#2a1a0e" stroke-width="1.5"/><path d="M76 30 Q96 18 116 30" fill="none" stroke="#9a9a9a" stroke-width="4"/></g>`;
    case 'staff':
      return `<rect x="96" y="14" width="6" height="110" rx="3" fill="#6b4a22" stroke="#2a1a0e" stroke-width="1.5"/><circle cx="99" cy="14" r="9" fill="#9fe8ff" stroke="#2a6a8a" stroke-width="2"/><circle cx="99" cy="14" r="14" fill="#9fe8ff" opacity="0.3"/>`;
    case 'mace':
      return `<rect x="96" y="40" width="6" height="80" rx="2" fill="#5a3a1e"/><ellipse cx="99" cy="36" rx="11" ry="13" fill="${steel}" stroke="#2b3138" stroke-width="2"/><path d="M88 36 L110 36 M99 23 L99 49" stroke="#4a4a50" stroke-width="2"/>`;
    case 'morningstar':
      return `<rect x="96" y="40" width="6" height="80" rx="2" fill="#5a3a1e"/><circle cx="99" cy="34" r="12" fill="${steel}" stroke="#2b3138" stroke-width="2"/><path d="M99 16 L99 22 M99 46 L99 52 M81 34 L87 34 M111 34 L117 34 M86 21 L90 25 M112 21 L108 25 M86 47 L90 43 M112 47 L108 43" stroke="#d8d8d8" stroke-width="3"/>`;
    case 'axe':
      return `<rect x="96" y="20" width="6" height="100" rx="2" fill="#5a3a1e"/><path d="M100 24 C124 18 128 46 100 52 Z" fill="${steel}" stroke="#2b3138" stroke-width="2"/><path d="M98 24 C76 18 72 46 98 52 Z" fill="${steel}" stroke="#2b3138" stroke-width="2"/>`;
    case 'club':
      return `<path d="M94 120 L98 50 C92 30 118 20 114 48 L104 120 Z" fill="#7a5a32" stroke="#2a1a0e" stroke-width="2"/><circle cx="104" cy="38" r="2" fill="#2a1a0e"/><circle cx="110" cy="46" r="2" fill="#2a1a0e"/>`;
    case 'sling':
      return `<path d="M88 30 Q106 60 96 80 M112 30 Q100 60 96 80" fill="none" stroke="#7a5a32" stroke-width="2.5"/><circle cx="100" cy="26" r="6" fill="#8a8070" stroke="#2a2620" stroke-width="1.5"/>`;
    default:
      return '';
  }
}

function bodySvg(p: Portrait): string {
  const c = p.body;
  const trim = p.trim ?? '#c9a24a';
  switch (p.bodyKind) {
    case 'robe':
      return `<path d="M18 128 C20 98 38 86 64 86 C90 86 108 98 110 128 Z" fill="${c}" stroke="#14101c" stroke-width="2"/><path d="M64 88 L64 128" stroke="${trim}" stroke-width="4"/><path d="M50 88 L64 104 L78 88" fill="none" stroke="${trim}" stroke-width="3"/>`;
    case 'leather':
      return `<path d="M20 128 C22 100 40 90 64 90 C88 90 106 100 108 128 Z" fill="${c}" stroke="#1a120a" stroke-width="2"/><path d="M38 104 L90 104" stroke="#2a1a0e" stroke-width="3"/><circle cx="52" cy="104" r="2.5" fill="${trim}"/><circle cx="76" cy="104" r="2.5" fill="${trim}"/>`;
    case 'armor':
      return `<path d="M14 128 C16 98 36 86 64 86 C92 86 112 98 114 128 Z" fill="${c}" stroke="#2b3138" stroke-width="2"/><ellipse cx="32" cy="98" rx="19" ry="12" fill="url(#steel)" stroke="#2b3138" stroke-width="2"/><ellipse cx="96" cy="98" rx="19" ry="12" fill="url(#steel)" stroke="#2b3138" stroke-width="2"/><path d="M52 92 L76 92 L72 128 L56 128 Z" fill="${trim}" stroke="#1a1a1a" stroke-width="1.5"/>`;
    case 'rags':
      return `<path d="M18 128 C20 100 40 90 64 90 C88 90 108 100 110 128 L98 120 L88 128 L76 118 L64 128 L52 118 L40 128 L30 120 Z" fill="${c}" stroke="#1a1410" stroke-width="2"/>`;
    case 'fur':
      return `<path d="M10 128 C12 96 34 84 64 84 C94 84 116 96 118 128 Z" fill="${c}" stroke="#1a1410" stroke-width="2"/><path d="M24 100 l6 -8 l4 8 l6 -8 l4 8 M80 100 l6 -8 l4 8 l6 -8 l4 8" fill="none" stroke="#2a2018" stroke-width="2"/>`;
    case 'bones':
      return `<path d="M40 128 L44 96 L84 96 L88 128" fill="none" stroke="${c}" stroke-width="5"/><path d="M46 104 L82 104 M46 112 L82 112 M46 120 L82 120" stroke="${c}" stroke-width="4" stroke-linecap="round"/><path d="M64 92 L64 128" stroke="${c}" stroke-width="5"/>`;
  }
}

function headSvg(p: Portrait): string {
  const eyes = (y: number, dx: number, r = 2.6) =>
    `${p.glow ? `<circle cx="${64 - dx}" cy="${y}" r="${r * 2.4}" fill="${p.eyes}" opacity="0.35"/><circle cx="${64 + dx}" cy="${y}" r="${r * 2.4}" fill="${p.eyes}" opacity="0.35"/>` : ''}<ellipse cx="${64 - dx}" cy="${y}" rx="${r}" ry="${r * 0.85}" fill="${p.eyes}"/><ellipse cx="${64 + dx}" cy="${y}" rx="${r}" ry="${r * 0.85}" fill="${p.eyes}"/>`;
  const skin = 'url(#skin)';
  switch (p.head) {
    case 'human':
      return `${p.hair ? `<path d="M44 62 C42 40 86 40 84 62 L86 84 C80 76 80 70 80 64 L48 64 C48 70 48 76 42 84 Z" fill="${p.hair}"/>` : ''}<ellipse cx="64" cy="64" rx="16" ry="20" fill="${skin}" stroke="#5a3a24" stroke-width="1.5"/>${eyes(63, 7)}<path d="M59 76 Q64 79 69 76" fill="none" stroke="#7a3f2a" stroke-width="2" stroke-linecap="round"/>${p.beard ? `<path d="M48 70 C50 92 78 92 80 70 C76 80 52 80 48 70 Z" fill="${p.beard}"/>` : ''}`;
    case 'goblin':
    case 'hobgoblin': {
      const big = p.head === 'hobgoblin';
      return `<path d="M${big ? 46 : 44} 60 L${big ? 22 : 18} 48 L${big ? 46 : 46} 70 Z" fill="${skin}" stroke="#2a3a14" stroke-width="1.5"/><path d="M${big ? 82 : 84} 60 L${big ? 106 : 110} 48 L${big ? 82 : 82} 70 Z" fill="${skin}" stroke="#2a3a14" stroke-width="1.5"/><ellipse cx="64" cy="64" rx="${big ? 19 : 18}" ry="${big ? 21 : 19}" fill="${skin}" stroke="#2a3a14" stroke-width="1.5"/>${eyes(61, 7, 3)}<path d="M64 64 L60 72 L66 72 Z" fill="#00000033"/><path d="M55 77 Q64 82 73 77" fill="none" stroke="#2a1a0e" stroke-width="2"/><path d="M58 77 L59 81 L61 77.6 M70 77 L69 81 L67 77.6" fill="#f4ecd0"/>`;
    }
    case 'orc':
      return `<ellipse cx="64" cy="64" rx="21" ry="21" fill="${skin}" stroke="#1a2a10" stroke-width="2"/><path d="M44 54 L84 54" stroke="#1a2a10" stroke-width="4"/>${eyes(60, 8, 3)}<path d="M54 76 Q64 82 74 76" fill="none" stroke="#1a1a10" stroke-width="2.5"/><path d="M55 79 L53 68 L58 77 Z M73 79 L75 68 L70 77 Z" fill="#f4ecd0" stroke="#3a3a30" stroke-width="1"/>`;
    case 'ogre':
      return `<ellipse cx="64" cy="66" rx="27" ry="24" fill="${skin}" stroke="#3a2a14" stroke-width="2"/><path d="M40 56 Q64 46 88 56" fill="none" stroke="#3a2a14" stroke-width="5"/>${eyes(60, 10, 3)}<ellipse cx="64" cy="70" rx="6" ry="5" fill="#00000030"/><path d="M48 80 Q64 90 80 80" fill="none" stroke="#2a1a0e" stroke-width="3"/><path d="M52 82 L50 72 L56 80 Z M76 82 L78 72 L72 80 Z" fill="#f4ecd0"/>`;
    case 'bugbear':
      return `<circle cx="44" cy="46" r="8" fill="${p.skin[1]}" stroke="#2a1a0e" stroke-width="1.5"/><circle cx="84" cy="46" r="8" fill="${p.skin[1]}" stroke="#2a1a0e" stroke-width="1.5"/><ellipse cx="64" cy="64" rx="22" ry="22" fill="${skin}" stroke="#2a1a0e" stroke-width="2"/><path d="M44 66 C46 92 82 92 84 66 C78 78 50 78 44 66 Z" fill="${p.skin[1]}"/>${eyes(60, 8, 3)}<ellipse cx="64" cy="70" rx="5" ry="3.5" fill="#2a1a0e"/><path d="M56 80 L72 80" stroke="#2a1a0e" stroke-width="2"/>`;
    case 'kobold':
      return `<path d="M50 48 L44 30 L56 46 Z M78 48 L84 30 L72 46 Z" fill="#e8dcc0" stroke="#3a2a1a" stroke-width="1.5"/><path d="M46 60 C46 44 82 44 82 60 L84 76 C76 92 52 92 44 76 Z" fill="${skin}" stroke="#3a1a10" stroke-width="1.5"/>${eyes(60, 9, 3)}<path d="M56 80 L72 80 M60 76 L60 84 M68 76 L68 84" stroke="#2a1008" stroke-width="1.5"/>`;
    case 'skull':
      return `<path d="M46 62 C46 40 82 40 82 62 C82 72 78 76 76 80 L52 80 C50 76 46 72 46 62 Z" fill="#e8e2cc" stroke="#3a362a" stroke-width="2"/>${eyes(62, 8, 4.4)}<path d="M64 66 L61 72 L67 72 Z" fill="#2a2620"/><path d="M54 80 L54 88 L74 88 L74 80 M58 80 L58 88 M64 80 L64 88 M70 80 L70 88" fill="#e8e2cc" stroke="#3a362a" stroke-width="1.5"/>`;
    case 'zombie':
      return `${p.hair ? `<path d="M46 56 C48 40 80 40 82 56 L78 50 L72 56 L66 48 L58 56 L52 48 Z" fill="${p.hair}"/>` : ''}<path d="M46 60 C46 44 82 44 82 60 C82 78 76 88 64 88 C52 88 46 78 46 60 Z" fill="${skin}" stroke="#2a3a22" stroke-width="2"/>${eyes(62, 7, 3)}<path d="M54 78 Q64 74 74 80" fill="none" stroke="#2a1a1a" stroke-width="3"/><path d="M70 52 L76 58 M72 50 L72 60" stroke="#6a2a2a" stroke-width="1.5"/>`;
    case 'wolf':
      return `<path d="M36 46 L44 20 L56 42 Z M92 46 L84 20 L72 42 Z" fill="${p.skin[1]}" stroke="#1a1a1e" stroke-width="2"/><path d="M34 50 C34 34 94 34 94 50 L86 74 L72 96 L56 96 L42 74 Z" fill="${skin}" stroke="#1a1a1e" stroke-width="2"/><path d="M52 70 L64 98 L76 70 Z" fill="#d8d4cc"/>${eyes(58, 13, 3)}<ellipse cx="64" cy="92" rx="6" ry="4" fill="#111"/><path d="M58 98 L60 104 L62 98 M66 98 L68 104 L70 98" fill="#f4ecd0"/>`;
  }
}

function hatSvg(p: Portrait): string {
  const c = p.hatColor ?? '#3a2a5a';
  switch (p.hat) {
    case 'wizard':
      return `<path d="M38 52 L90 52 C84 44 74 40 72 34 L60 6 L54 40 C48 44 42 46 38 52 Z" fill="${c}" stroke="#14101c" stroke-width="2"/><path d="M40 52 L88 52" stroke="#c9a24a" stroke-width="4"/><circle cx="62" cy="30" r="2" fill="#f2e08a"/><circle cx="70" cy="42" r="1.5" fill="#f2e08a"/>`;
    case 'hood':
      return `<path d="M40 74 C34 40 52 30 64 30 C76 30 94 40 88 74 C86 62 84 50 64 48 C44 50 42 62 40 74 Z" fill="${c}" stroke="#14100c" stroke-width="2"/>`;
    case 'helmet':
      return `<path d="M44 60 C44 32 84 32 84 60 L84 56 L44 56 Z" fill="url(#steel)" stroke="#2b3138" stroke-width="2"/><rect x="42" y="54" width="44" height="6" rx="2" fill="${p.hatColor ?? '#c9a24a'}"/><rect x="61.5" y="56" width="5" height="14" rx="1.5" fill="url(#steel)" stroke="#2b3138"/>`;
    case 'horned':
      return `<path d="M44 58 C44 34 84 34 84 58 Z" fill="url(#steel)" stroke="#2b3138" stroke-width="2"/><path d="M46 46 C34 40 28 26 32 18 C36 30 42 36 50 40 Z M82 46 C94 40 100 26 96 18 C92 30 86 36 78 40 Z" fill="#e8dcc0" stroke="#3a2a1a" stroke-width="1.5"/>`;
    case 'mitre':
      return `<path d="M48 54 L48 40 L64 22 L80 40 L80 54 Z" fill="${c}" stroke="#4a3412" stroke-width="2"/><path d="M64 26 L64 50 M56 38 L72 38" stroke="#c9a24a" stroke-width="3"/>`;
    case 'bandana':
      return `<path d="M46 56 C46 40 82 40 82 56 Z" fill="${c}" stroke="#1a0a0a" stroke-width="2"/><path d="M82 52 L94 60 L88 64 Z" fill="${c}"/>`;
    case 'crown':
      return `<path d="M44 54 L44 38 L52 46 L58 34 L64 46 L70 34 L76 46 L84 38 L84 54 Z" fill="#c9a24a" stroke="#4a3412" stroke-width="2"/>`;
    default:
      return '';
  }
}

export function portraitSvg(p: Portrait): string {
  const [r1, r2, r3] = RINGS[p.ring];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="128" height="128"><defs>
<radialGradient id="bg" cx="50%" cy="35%" r="65%"><stop offset="0" stop-color="${p.bg[0]}"/><stop offset="1" stop-color="${p.bg[1]}"/></radialGradient>
<linearGradient id="ring" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${r1}"/><stop offset="0.5" stop-color="${r2}"/><stop offset="1" stop-color="${r3}"/></linearGradient>
<linearGradient id="steel" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f2f5f8"/><stop offset="0.5" stop-color="#a9b4bf"/><stop offset="1" stop-color="#5b6572"/></linearGradient>
<linearGradient id="skin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p.skin[0]}"/><stop offset="1" stop-color="${p.skin[1]}"/></linearGradient>
<clipPath id="clip"><circle cx="64" cy="64" r="54"/></clipPath></defs>
<circle cx="64" cy="64" r="62" fill="#120806"/><circle cx="64" cy="64" r="60" fill="url(#ring)"/><circle cx="64" cy="64" r="54" fill="url(#bg)"/>
<g clip-path="url(#clip)">${weaponSvg(p.weapon ?? 'none')}${bodySvg(p)}${p.shield ? `<circle cx="30" cy="106" r="17" fill="${p.shield}" stroke="#1a1208" stroke-width="2.5"/><circle cx="30" cy="106" r="5" fill="#c9c0a8"/>` : ''}${headSvg(p)}${hatSvg(p)}</g>
<circle cx="64" cy="64" r="54" fill="none" stroke="#120806" stroke-width="2"/></svg>`;
}

const PORTRAITS: Record<string, Portrait> = {
  'hero-clerc': { bg: ['#b09040', '#2a1e08'], ring: 'hero', body: '#d8d0b8', bodyKind: 'armor', trim: '#e8c860', head: 'human', skin: ['#e8b890', '#b07a58'], eyes: '#2a3a2a', hair: '#5a2a1a', hat: 'none', weapon: 'mace', shield: '#e8c860' },
  'hero-roublard': { bg: ['#3a6a4a', '#0a1a10'], ring: 'hero', body: '#2a2a2a', bodyKind: 'leather', trim: '#8ad0a0', head: 'human', skin: ['#d8a888', '#9a6a4a'], eyes: '#3a6a3a', hat: 'hood', hatColor: '#1e3a28', weapon: 'dagger' },
  'hero-magicien': { bg: ['#5a3a9a', '#120a24'], ring: 'hero', body: '#3a2a6a', bodyKind: 'robe', trim: '#e8c860', head: 'human', skin: ['#f0d0b0', '#b89070'], eyes: '#3a4a8a', beard: '#d8d8d8', hat: 'wizard', hatColor: '#3a2a6a', weapon: 'staff' },
  'goblin-boss': { bg: ['#6a3a2a', '#1c0e0a'], ring: 'boss', body: '#5a4a2a', bodyKind: 'leather', head: 'goblin', skin: ['#b0d060', '#5a8a2a'], eyes: '#ffd040', glow: true, hat: 'crown', weapon: 'scimitar', shield: '#6a4a2a' },
  wolf: { bg: ['#3a4a5a', '#0e141a'], ring: 'enemy', body: '#5a5a62', bodyKind: 'fur', head: 'wolf', skin: ['#9a9aa2', '#5a5a62'], eyes: '#ffd040', glow: true },
  kobold: { bg: ['#6a3a2a', '#1c0e0a'], ring: 'enemy', body: '#6a4a2a', bodyKind: 'rags', head: 'kobold', skin: ['#d86a3a', '#8a3a1a'], eyes: '#ffe080', weapon: 'dagger' },
  'kobold-slinger': { bg: ['#6a4a2a', '#1c120a'], ring: 'enemy', body: '#5a4a32', bodyKind: 'rags', head: 'kobold', skin: ['#e0803a', '#904a1a'], eyes: '#ffe080', weapon: 'sling' },
  skeleton: { bg: ['#3a3a4a', '#0a0a12'], ring: 'enemy', body: '#d8d2bc', bodyKind: 'bones', head: 'skull', skin: ['#e8e2cc', '#b8b29c'], eyes: '#60c0ff', glow: true, weapon: 'sword', shield: '#5a4a3a' },
  'skeleton-archer': { bg: ['#3a3a4a', '#0a0a12'], ring: 'enemy', body: '#d8d2bc', bodyKind: 'bones', head: 'skull', skin: ['#e8e2cc', '#b8b29c'], eyes: '#60c0ff', glow: true, weapon: 'bow', hat: 'hood', hatColor: '#2a2a32' },
  zombie: { bg: ['#3a4a3a', '#0a120a'], ring: 'enemy', body: '#4a4a3a', bodyKind: 'rags', head: 'zombie', skin: ['#8aa080', '#4a6a40'], eyes: '#e0e080', hair: '#2a2a20' },
  bandit: { bg: ['#6a4a3a', '#1a0e0a'], ring: 'enemy', body: '#5a3a2a', bodyKind: 'leather', head: 'human', skin: ['#d8a888', '#9a6a4a'], eyes: '#2a1a1a', beard: '#3a2a1a', hat: 'bandana', hatColor: '#8a2a2a', weapon: 'scimitar' },
  'bandit-archer': { bg: ['#6a5a3a', '#1a120a'], ring: 'enemy', body: '#4a3a2a', bodyKind: 'leather', head: 'human', skin: ['#e0b090', '#a07050'], eyes: '#2a1a1a', hat: 'hood', hatColor: '#5a2a2a', weapon: 'crossbow' },
  'bandit-captain': { bg: ['#8a2a2a', '#1a0606'], ring: 'boss', body: '#3a2a2a', bodyKind: 'leather', trim: '#e8c860', head: 'human', skin: ['#d8a888', '#9a6a4a'], eyes: '#1a1a1a', beard: '#1a1a1a', hair: '#1a1a1a', hat: 'bandana', hatColor: '#c02a2a', weapon: 'scimitar' },
  orc: { bg: ['#4a5a3a', '#101a0a'], ring: 'enemy', body: '#4a3a2a', bodyKind: 'fur', head: 'orc', skin: ['#7a9a5a', '#3a5a2a'], eyes: '#ff4020', glow: true, weapon: 'axe' },
  hobgoblin: { bg: ['#7a3a1a', '#1e0a04'], ring: 'enemy', body: '#8a2a1a', bodyKind: 'armor', trim: '#2a2a2a', head: 'hobgoblin', skin: ['#e07a3a', '#a04a1a'], eyes: '#ffe060', hat: 'helmet', hatColor: '#8a2a1a', weapon: 'sword', shield: '#8a2a1a' },
  'hobgoblin-archer': { bg: ['#7a4a1a', '#1e1004'], ring: 'enemy', body: '#7a3a1a', bodyKind: 'leather', head: 'hobgoblin', skin: ['#e08a4a', '#a0501a'], eyes: '#ffe060', hat: 'helmet', hatColor: '#7a3a1a', weapon: 'bow' },
  bugbear: { bg: ['#5a3a1a', '#180e04'], ring: 'enemy', body: '#5a3a1a', bodyKind: 'fur', head: 'bugbear', skin: ['#b08040', '#7a5020'], eyes: '#ffe080', weapon: 'morningstar' },
  ogre: { bg: ['#6a5a3a', '#1a140a'], ring: 'boss', body: '#6a5a3a', bodyKind: 'fur', head: 'ogre', skin: ['#c0a070', '#806040'], eyes: '#ff6020', glow: true, hat: 'horned', weapon: 'club' },
};

const RAW: Record<string, string> = {
  'hero-guerrier': warriorSvg,
  goblin: goblinSvg,
  'goblin-archer': goblinArcherSvg,
};

/** Toutes les clés de jetons connues. */
export const TOKEN_KEYS = [...Object.keys(RAW), ...Object.keys(PORTRAITS)];

const cache = new Map<string, string>();

/** URI data:image/svg+xml;base64 du jeton (utilisable par Phaser et par le DOM). */
export function tokenUri(key: string): string {
  let uri = cache.get(key);
  if (!uri) {
    const svg = RAW[key] ?? (PORTRAITS[key] ? portraitSvg(PORTRAITS[key]) : portraitSvg(PORTRAITS.zombie));
    uri = `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(svg)))}`;
    cache.set(key, uri);
  }
  return uri;
}
