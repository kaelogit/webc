# Microsoft Store listing — WebCell (9N5BF2CJT37D)

Use this copy in **Partner Center → WebCell → Store listings** when resubmitting after certification fixes.

## Policy notes

| Policy | Fix |
|--------|-----|
| **10.1.1.11 On Device Tiles** | Rebuild with `npm run dist:store`, upload new `.appx`. Upload listing images from `assets/store/`. |
| **10.1.5 Software Distribution** | Do **not** say users can download or install software outside the Store. Use the description below. Store builds use Store-safe in-app wording automatically. |

---

## Suggested short description

Organize your favorite websites in dedicated windows with isolated sessions, spaces, and optional PIN lock — all inside WebCell.

## Suggested description

WebCell helps you organize the websites you already use — social, email, chat, and work tools — in separate windows with isolated cookies and storage.

**Features**
- Add popular sites from the built-in catalog (Instagram, Gmail, Slack, and more)
- Each site opens in its own isolated browser profile
- Spaces to group shortcuts
- Optional PIN lock per shortcut
- Built-in browser with tabs, themes, and find-in-page
- Cloud sync for your WebCell layout (Premium)

WebCell does not distribute third-party installers. Sites open inside WebCell using your existing web accounts.

**Do not include in the Store description**
- “Download WebCell from our website”
- “Install desktop software” / “Get the .exe”
- Links to direct downloads outside the Microsoft Store
- “Install apps outside the Store”

---

## Listing images (Partner Center → Store listings)

Upload from `assets/store/` after running `npm run dist:store`:

| File | Use |
|------|-----|
| `app-tile-300x300.png` | Store logo / tile |
| `app-tile-150x150.png` | Small tile |
| `app-tile-71x71.png` | Icon |
| `box-art-1080x1080.png` | Box art |

---

## Package upload

1. `npm run dist:store`
2. Confirm: `powershell -File scripts/verify-store-appx.ps1`
3. Upload `release/WebCell x.x.x.appx` under **Packages**
4. Submit for certification

Include **Product ID: 9N5BF2CJT37D** in any support message to Microsoft.
