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
4. Add `assets/icons/icon.ico` (see `assets/icons/README.md`)
5. Build:

```bash
npm run dist:store
```

6. Upload `release/*.appx` to Partner Center → submit for certification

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
