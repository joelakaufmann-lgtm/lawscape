// The Data Center's operations console shows the code that runs LawScape.
// Pure helpers: split the served bundle back into its modules, colour a line
// of source, and point at the same file on GitHub. The view (js/ui/opsconsole.js)
// does the streaming.

export const GITHUB_REPO = 'https://github.com/joelakaufmann-lgtm/lawscape';
export const BUNDLE_PATH = 'js/lawscape.bundle.js';

export function githubUrl(path = '') {
  return path ? `${GITHUB_REPO}/blob/main/${path}` : GITHUB_REPO;
}

// The bundle (scripts/build.mjs) wraps every module as
//   "js/foo.js": (exports, require) => {
//     ...source, indented four spaces...
//   },
// so the original files can be read back out of it.
const MODULE_HEAD = /^  "(js\/[^"]+)": \(exports, require\) => \{$/;
export function splitBundle(text) {
  const out = [];
  let current = null;
  for (const raw of String(text).split('\n')) {
    const head = MODULE_HEAD.exec(raw);
    if (head) { current = { path: head[1], lines: [] }; out.push(current); continue; }
    if (!current) continue;
    if (raw === '  },' || raw === '  }') { current = null; continue; }
    current.lines.push(raw.startsWith('    ') ? raw.slice(4) : raw);
  }
  for (const module of out) {
    while (module.lines.length && /^\s*(Object\.assign\(exports, \{.*\}\);)?\s*$/.test(module.lines[module.lines.length - 1])) module.lines.pop();
    module.source = module.lines.join('\n');
  }
  return out;
}

// A short description for the modules worth lingering on; others get their path.
export const MODULE_NOTES = {
  'js/main.js': 'the game loop: walking, doors, every interaction',
  'js/economy.js': 'gold, Ethics and the rules that move them',
  'js/actions.js': 'the one list of actions a character can take',
  'js/state.js': 'the character save and how old saves are repaired',
  'js/deposition.js': 'the deposition: questions, objections, the tally',
  'js/deposition-scene.js': 'how a transcript becomes speech bubbles',
  'js/paperstack.js': 'Paper Stack, replayed to verify every score',
  'js/arcade.js': 'Briefcase Dash',
  'js/engine/renderer.js': 'the isometric painter',
  'js/engine/pathfind.js': 'A* over the tiles',
  'js/world/zones.js': 'every room and street, tile by tile',
  'js/world/props.js': 'the furniture, drawn with nothing but canvas calls',
  'js/world/buildings.js': 'the facades along The Judicial Dome',
  'js/entities/actor.js': 'the figures: suits, hair, walking',
  'js/entities/vehicles.js': 'the driverless traffic',
  'js/audio/music.js': 'the synthesized score and the hum of this room',
  'js/online/protocol.js': 'what the firm room will and will not accept',
  'js/online/room.js': 'the client half of the shared room',
  'js/data/datacenter.js': 'the words on the plaques around you',
};

// Modules shown first and longest; the rest follow in bundle order.
export const FEATURED = ['js/main.js', 'js/world/zones.js', 'js/economy.js', 'js/deposition.js', 'js/engine/renderer.js', 'js/paperstack.js', 'js/world/props.js', 'js/online/protocol.js', 'js/audio/music.js'];
export function orderModules(modules) {
  const byPath = new Map(modules.map((module) => [module.path, module]));
  const first = FEATURED.map((path) => byPath.get(path)).filter(Boolean);
  const rest = modules.filter((module) => !FEATURED.includes(module.path));
  return [...first, ...rest];
}

// Tokens for one line: comments, strings, template literals, numbers,
// keywords, calls, punctuation. Good enough to colour JavaScript at a glance.
const KEYWORDS = new Set(['const', 'let', 'var', 'function', 'return', 'if', 'else', 'for', 'of', 'in', 'while', 'do', 'switch', 'case', 'break', 'continue', 'default', 'new', 'class', 'extends', 'super', 'this', 'import', 'export', 'from', 'as', 'async', 'await', 'try', 'catch', 'finally', 'throw', 'typeof', 'instanceof', 'void', 'delete', 'yield', 'static', 'get', 'set', 'null', 'undefined', 'true', 'false']);
export function tokenizeLine(line) {
  const out = [];
  const push = (t, s) => { if (!s) return; const last = out[out.length - 1]; if (last && last.t === t && t === 'txt') last.s += s; else out.push({ t, s }); };
  let i = 0; const n = line.length;
  while (i < n) {
    const ch = line[i], next = line[i + 1];
    if (ch === '/' && next === '/') { push('com', line.slice(i)); break; }
    if (ch === '/' && next === '*') { const end = line.indexOf('*/', i + 2); const stop = end < 0 ? n : end + 2; push('com', line.slice(i, stop)); i = stop; continue; }
    if (ch === '"' || ch === "'" || ch === '`') {
      let j = i + 1;
      while (j < n && line[j] !== ch) { if (line[j] === '\\') j++; j++; }
      push('str', line.slice(i, Math.min(n, j + 1))); i = j + 1; continue;
    }
    if (/[0-9]/.test(ch) && !/[A-Za-z_$]/.test(line[i - 1] || '')) {
      let j = i; while (j < n && /[0-9A-Fa-fxX._]/.test(line[j])) j++;
      push('num', line.slice(i, j)); i = j; continue;
    }
    if (/[A-Za-z_$]/.test(ch)) {
      let j = i; while (j < n && /[A-Za-z0-9_$]/.test(line[j])) j++;
      const word = line.slice(i, j);
      let k = j; while (k < n && line[k] === ' ') k++;
      push(KEYWORDS.has(word) ? 'kw' : line[k] === '(' ? 'fn' : 'txt', word); i = j; continue;
    }
    push('txt', ch); i++;
  }
  return out;
}

// Rough health numbers for a module, so the side column has something true to show.
export function moduleStats(module) {
  const lines = module.lines || String(module.source || '').split('\n');
  const text = lines.join('\n');
  return {
    lines: lines.length,
    bytes: new TextEncoder().encode(text).length,
    functions: (text.match(/\bfunction\b|=>/g) || []).length,
    comments: lines.filter((line) => /^\s*\/\//.test(line)).length,
    exports: (text.match(/^export\s/gm) || []).length,
  };
}
