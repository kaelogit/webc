# App Icons

Place your icons here before building for distribution:

| File | Size | Platform |
|------|------|----------|
| `icon.ico` | 256×256 multi-size | Windows (NSIS + Microsoft Store) |
| `icon.icns` | 512×512 + sizes | macOS (DMG) |
| `icon.png` | 1024×1024 source | Store + APPX tile generation (or use `icons/128x128.png`) |

Generate from a 1024×1024 PNG using:
- [electron-icon-builder](https://www.npmjs.com/package/electron-icon-builder)
- Or export from Figma / Photoshop

Background color for Microsoft Store: `#0f0f13`

## Microsoft Store tiles

Run from repo root:

```powershell
powershell -ExecutionPolicy Bypass -File scripts/generate-store-assets.ps1
```

This writes:
- `assets/store/` — Partner Center **listing** images (upload in Partner Center UI)
- `assets/appx/` — **on-device Start menu tiles** embedded in the `.appx` package (required for policy 10.1.1.11)

`npm run dist:store` regenerates APPX tiles before every build and verifies the package.
