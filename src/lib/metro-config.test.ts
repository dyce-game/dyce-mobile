import path from 'node:path';

/**
 * `require('three')` resolves to three's CommonJS entry, build/three.cjs, which starts with `process.emitWarning(...)`.
 * React Native's engine has no `process.emitWarning`, so loading it threw "undefined is not a function", Metro made
 * that fatal, and every screen that loaded the 3D code (the thread, the Games list, a Space room) came up blank.
 * On native every `three` import must go to the ES module build instead.
 */
// eslint-disable-next-line @typescript-eslint/no-require-imports
const config = require('../../metro.config.js') as {
  resolver: {
    resolveRequest: (
      context: { resolveRequest: (c: unknown, name: string, platform: string | null) => unknown },
      name: string,
      platform: string | null,
    ) => { type?: string; filePath?: string; marker?: string };
  };
};

const fallback = { resolveRequest: () => ({ marker: 'default resolution' }) };
const resolve = (name: string, platform: string) =>
  config.resolver.resolveRequest(fallback, name, platform);

describe('Metro resolution of three', () => {
  it.each(['android', 'ios'])('sends `three` to the ES module build on %s', (platform) => {
    const found = resolve('three', platform);
    expect(found.type).toBe('sourceFile');
    expect(path.basename(found.filePath ?? '')).toBe('three.module.js');
    expect(found.filePath).not.toMatch(/three\.cjs$/);
  });

  it('leaves the web build alone', () => {
    expect(resolve('three', 'web')).toEqual({ marker: 'default resolution' });
  });

  it('leaves other packages, and three sub-paths, alone', () => {
    expect(resolve('react', 'android')).toEqual({ marker: 'default resolution' });
    expect(resolve('three/examples/jsm/loaders/GLTFLoader.js', 'android')).toEqual({
      marker: 'default resolution',
    });
  });

  it('the module build exists and does not call process.emitWarning', () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const fs = require('node:fs') as typeof import('node:fs');
    const file = resolve('three', 'android').filePath!;
    expect(fs.existsSync(file)).toBe(true);
    const head = fs.readFileSync(file, 'utf8').slice(0, 20000);
    expect(head).not.toMatch(/process\.emitWarning/);
  });
});
