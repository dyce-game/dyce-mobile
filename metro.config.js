// Metro config for the Expo app.
//
// @dyce/shared and @dyce/games live in the sibling repo (../dyce-backend/packages) and are linked in by
// path (ADR-011), so Metro must watch that folder, and must resolve every package from THIS project's
// node_modules (their `zod` and `libphonenumber-js` imports would otherwise look in the backend's).
const path = require('node:path');
const { getDefaultConfig } = require('expo/metro-config');

const projectRoot = __dirname;
const backendPackages = path.resolve(projectRoot, '..', 'dyce-backend', 'packages');

const config = getDefaultConfig(projectRoot);

config.watchFolders = [...(config.watchFolders ?? []), backendPackages];
config.resolver.nodeModulesPaths = [path.resolve(projectRoot, 'node_modules')];
config.resolver.disableHierarchicalLookup = true;

// @colyseus/httpie (used by the Colyseus client) picks its Node build (`require('https')`) for native, because Metro's
// default export conditions on iOS and Android do not include "browser". Native has `fetch`, so use that build. The web
// build already resolves its browser (XHR) build and is left alone. First found by the first EAS native build.
const defaultResolveRequest = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === '@colyseus/httpie' && platform !== 'web') {
    return context.resolveRequest(context, '@colyseus/httpie/fetch', platform);
  }
  // `require('three')` (which React Three Fiber's native build does) resolves to three's CommonJS entry, build/three.cjs.
  // From three r184 that file begins with `process.emitWarning(...)` (it is deprecated), and React Native's JavaScript
  // engine has no `process.emitWarning`: "TypeError: undefined is not a function" while the module loads. Metro turns
  // an error thrown while loading a module into a fatal one, so every screen that loaded the 3D code came up blank
  // (the thread, the Games list, a Space room) and nothing could catch it. Use the ES module build instead, for every
  // `three` import on native: it is the file the app's own `import 'three'` already picks, so there is also one copy of
  // three, not two. Found from a device log (docs/DECISIONS.md ADR-023). The web build is left alone.
  if (moduleName === 'three' && platform !== 'web') {
    return {
      type: 'sourceFile',
      filePath: path.resolve(projectRoot, 'node_modules', 'three', 'build', 'three.module.js'),
    };
  }
  return (defaultResolveRequest ?? context.resolveRequest)(context, moduleName, platform);
};

module.exports = config;
