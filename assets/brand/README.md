# Dyce brand assets

The logo is a white die that is also a speech bubble, on orange (`#DB3A0D`). `source/dyce-logo.webp` is the supplied
artwork (2000 x 2000). Everything else here is made from it by `tools/brand/make-brand.py` (needs Python and Pillow):

```powershell
python tools/brand/make-brand.py
```

| File                    | Used for                                                                             |
| ----------------------- | ------------------------------------------------------------------------------------ |
| `icon.png`              | App icon, 1024 x 1024, full bleed on the orange, no transparency (App Store, Play)   |
| `adaptive-icon.png`     | Android adaptive icon foreground (the die on transparent; the orange is set in config)|
| `splash.png`            | Splash screen: the die on transparent, over the orange                               |
| `logo.png`              | In-app mark (Welcome screen), the die on transparent                                 |
| `favicon.png`           | Web favicon                                                                          |
| `notification-icon.png` | Android status-bar icon for push notifications: a white silhouette, pips cut out     |

The settings are in `app.config.ts` (`icon`, `android.adaptiveIcon`, the `expo-splash-screen` and `expo-notifications`
plugins, `web.favicon`). An icon or splash change is native, so it needs a new build, not an over-the-air update.
