// Config plugin: Android release builds are not run through R8 (code shrinking and renaming).
//
// With R8 on, the 3D games and the card tables crashed the moment their drawing surface was created:
//   java.lang.IllegalStateException: Didn't find a correct constructor for class <scrambled name>
//     at expo.modules.kotlin.views.SimpleViewManagerWrapper.createViewInstance
// Expo's native views (expo-gl's GLView) are built by looking up their constructor by reflection; R8 cannot see that
// use, removes or reshapes the constructor and renames the class, and the view cannot be created. The screen is blank
// and the log has only the Java error. Only the games that draw with expo-gl were affected (Anagrams and the other
// 2D boards do not use a native view), which is how it was found. See docs/DECISIONS.md ADR-024.
//
// Turned off for every build for now. A smaller store build is worth coming back to, with keep rules for the Expo
// module views (-keepclassmembers class * extends expo.modules.kotlin.views.ExpoView { <init>(...); }) tested on a
// device, before it is switched on again.
const { withGradleProperties } = require('expo/config-plugins');

const PROPERTIES = {
  'android.enableMinifyInReleaseBuilds': 'false',
  'android.enableShrinkResourcesInReleaseBuilds': 'false',
};

module.exports = function withAndroidRelease(config) {
  return withGradleProperties(config, (cfg) => {
    cfg.modResults = cfg.modResults.filter(
      (item) => !(item.type === 'property' && item.key in PROPERTIES),
    );
    for (const [key, value] of Object.entries(PROPERTIES)) {
      cfg.modResults.push({ type: 'property', key, value });
    }
    return cfg;
  });
};
