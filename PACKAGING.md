# WebCell — Packaging & Distribution

## Build commands

```bash
npm run build          # Compile app
npm run dist           # Build installers (all platforms)
npm run dist:win       # Windows NSIS + APPX (Microsoft Store)
npm run dist:mac       # macOS DMG (requires Mac for signing)
npm run pack           # Unpacked dir (for testing)
```

Output: `release/` folder

---

## Windows — Direct download (NSIS)

```bash
npm run dist:win
```

Produces: `release/WebCell Setup x.x.x.exe`

---

## Windows — Microsoft Store (APPX)

1. Register at [Partner Center](https://partner.microsoft.com) (free)
2. Reserve app name **WebCell**
3. Update `package.json` → `build.appx`:
   - `identityName` — from Partner Center (e.g. `YourPublisher.WebCell`)
   - `publisher` — your CN from signing certificate
   - `publisherDisplayName` — your company name
4. Add `assets/icons/icon.ico` and `icon.png` (see `assets/icons/README.md`)
5. Generate Store tile assets (required — without these, APPX uses Electron placeholder icons and certification fails with **10.1.1.11**):

```powershell
powershell -ExecutionPolicy Bypass -File scripts/generate-store-assets.ps1
```

This writes WebCell-branded tiles to `assets/appx/` (base logos + scaled/high-DPI variants). **Do not submit without these.**

6. Build:

```bash
npm run dist:store
```

The store build regenerates tiles, packages the APPX, and runs `scripts/verify-store-appx.ps1` to confirm custom icons were embedded (not SampleAppx/Electron defaults).

7. Upload `release/*.appx` to Partner Center → Packages → submit for certification

See [docs/STORE-LISTING.md](docs/STORE-LISTING.md) for Partner Center description text (policy **10.1.5**) and listing image checklist.

### If certification fails on tiles again

1. Rename the `.appx` to `.zip` and open it — confirm `assets/StoreLogo.png`, `Square150x150Logo.png`, etc. show **WebCell** art (not the Electron atom).
2. Re-run `npm run dist:store` on a machine that has `assets/icons/icon.png` or `assets/icons/icons/128x128.png`.
3. In Partner Center **Store listings**, upload the images from `assets/store/` for the listing tiles (separate from on-device APPX tiles).

---

## macOS — DMG + Notarization

Requires a Mac with Xcode Command Line Tools.

1. Enroll in [Apple Developer Program](https://developer.apple.com) ($99/year)
2. Create **Developer ID Application** certificate
3. Add `assets/icons/icon.icns`
4. Set env vars before build:

```bash
export CSC_LINK=/path/to/certificate.p12
export CSC_KEY_PASSWORD=your-password
export APPLE_ID=your@apple.id
export APPLE_APP_SPECIFIC_PASSWORD=xxxx-xxxx-xxxx-xxxx
export APPLE_TEAM_ID=XXXXXXXXXX
```

5. Build:

```bash
npm run dist:mac
```

6. Notarize (electron-builder can auto-notarize if env vars are set):

```bash
xcrun notarytool submit release/WebCell-x.x.x.dmg --apple-id $APPLE_ID --password $APPLE_APP_SPECIFIC_PASSWORD --team-id $APPLE_TEAM_ID --wait
xcrun stapler staple release/WebCell-x.x.x.dmg
```

---

## Environment-specific builds

| Variable | Purpose |
|----------|---------|
| `CSC_LINK` | Code signing certificate (.p12) |
| `CSC_KEY_PASSWORD` | Certificate password |
| `APPLE_ID` | Apple ID for notarization |
| `APPLE_APP_SPECIFIC_PASSWORD` | App-specific password |
| `APPLE_TEAM_ID` | Apple Developer Team ID |

---

## Pre-release checklist

- [ ] Icons in `assets/icons/`
- [ ] Version bumped in `package.json`
- [ ] `.env` not bundled (secrets stay external)
- [ ] Test install on clean Windows machine
- [ ] Test Microsoft Store sideload (if using APPX)
- [ ] Test macOS Gatekeeper on signed build
