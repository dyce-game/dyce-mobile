import fs from 'node:fs';
import path from 'node:path';

/**
 * Opening a conversation must not load the game boards or the 3D engine up front. The thread draws game cards,
 * and the card's picture used to come from `games/registry/index.ts`, which imports every board and, through them,
 * three.js, React Three Fiber and expo-gl: 186 modules instead of 52. On a phone a failure anywhere in that
 * graph left the whole conversation blank white. The registry is now required when a card is drawn
 * (`registry/lazy.ts`), so this graph has to stay free of it.
 */
const SRC = path.resolve(__dirname, '../..');
const EXTENSIONS = ['', '.ts', '.tsx', '/index.ts', '/index.tsx'];

function resolveImport(from: string, spec: string): string | null {
  let base: string;
  if (spec.startsWith('@/')) base = path.join(SRC, spec.slice(2));
  else if (spec.startsWith('.')) base = path.resolve(path.dirname(from), spec);
  else return null;
  for (const ext of EXTENSIONS) {
    const file = base + ext;
    if (fs.existsSync(file) && fs.statSync(file).isFile()) return file;
  }
  return null;
}

/** Every file a module loads at startup: static `import` / `export ... from` (types excluded), not `require()`. */
function eagerGraph(entry: string): { files: Set<string>; packages: Set<string> } {
  const files = new Set<string>();
  const packages = new Set<string>();
  const walk = (file: string) => {
    if (files.has(file)) return;
    files.add(file);
    const source = fs.readFileSync(file, 'utf8');
    const pattern =
      /^\s*(?:import|export)\s+(type\s+)?[^'"]*?from\s+['"]([^'"]+)['"]|^\s*import\s+['"]([^'"]+)['"]/gm;
    for (const m of source.matchAll(pattern)) {
      if (m[1]) continue; // `import type`: erased at build time
      const spec = (m[2] ?? m[3])!;
      const resolved = resolveImport(file, spec);
      if (resolved) walk(resolved);
      else packages.add(spec);
    }
  };
  walk(entry);
  return { files, packages };
}

describe('opening a conversation', () => {
  const thread = eagerGraph(path.join(SRC, 'features/chat/screens/ThreadScreen.tsx'));
  const names = [...thread.files].map((f) => path.relative(SRC, f).replace(/\\/g, '/'));

  it('does not load the game registry or any game board', () => {
    expect(names.filter((n) => /^features\/games\/(registry\/index|boards\/)/.test(n))).toEqual([]);
  });

  it('does not load the Space tables or the 3D scenes', () => {
    expect(names.filter((n) => /^features\/spaces\/tables\//.test(n))).toEqual([]);
  });

  it('does not import the 3D engine', () => {
    const three = [...thread.packages].filter(
      (p) => p === 'three' || p === 'expo-gl' || p.startsWith('@react-three/'),
    );
    expect(three).toEqual([]);
  });

  it('still reaches the game card, whose picture is loaded on demand', () => {
    expect(names).toContain('features/games/components/GameCard.tsx');
    expect(names).toContain('features/games/registry/lazy.ts');
  });
});

/**
 * The same holds for the other screens a phone opens from a chat: the Games drawer (the + button) and a Space's
 * room. A failure in the game or 3D code blanked both of them, so they load it only when something needs it.
 */
describe.each([
  ['the Games drawer', 'features/games/screens/GamesSheetScreen.tsx'],
  ['a Space room', 'features/spaces/screens/SpaceScreen.tsx'],
])('opening %s', (_name, entry) => {
  const graph = eagerGraph(path.join(SRC, entry));
  const names = [...graph.files].map((f) => path.relative(SRC, f).replace(/\\/g, '/'));

  it('does not load the game registry, the boards or the table scenes', () => {
    expect(
      names.filter((n) =>
        /^features\/games\/(registry\/index|boards\/)|^features\/spaces\/(screens\/TableScreen|tables\/(CardTable|LudoTable|use-gl))/.test(
          n,
        ),
      ),
    ).toEqual([]);
  });

  it('does not import the 3D engine', () => {
    expect(
      [...graph.packages].filter(
        (p) => p === 'three' || p === 'expo-gl' || p.startsWith('@react-three/'),
      ),
    ).toEqual([]);
  });
});
