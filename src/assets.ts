// Static images from the repo's asset library (monorepo root /assets). Metro watches the workspace root.
/* eslint-disable @typescript-eslint/no-require-imports -- Metro resolves static images through require() */
export const images = {
  welcomeHero: require('../assets/avatar-stickers/webp512/amaka_08_wave.webp'),
  /** Log in: Amaka celebrating (amaka_12_dance). */
  loginMascot: require('../assets/avatar-stickers/webp512/amaka_12_dance.webp'),
  /** "Your first Ð200,000" (amaka_09_pot_win: the coin burst). */
  bonusMascot: require('../assets/avatar-stickers/webp512/amaka_09_pot_win.webp'),
  /** The date-of-birth step (amaka_10_cheeky). */
  birthdayMascot: require('../assets/avatar-stickers/webp512/amaka_10_cheeky.webp'),
  /** The Dyce logo: a die in a speech bubble, on a transparent background (assets/brand). */
  logo: require('../assets/brand/logo.png'),
  /** The Dyce app icon (the die on the orange tile): what a push notification shows as its picture. */
  appIcon: require('../assets/brand/icon.png'),
} as const;
