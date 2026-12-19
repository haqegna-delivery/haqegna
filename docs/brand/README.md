# Haqegna logo assets

Generated from the Haqegna Brand Book v1.0 (December 2026), "The Keeper": the fidel ሀ drawn as a cradle holding the goods.

Do not edit these files by hand. Regenerate everything (these SVGs, the web and Flutter path data, favicons, app icons and splash images) with:

```sh
pip install fonttools uharfbuzz cairosvg
python3 scripts/brand/generate.py
# then format the generated web files
(cd apps/public_web && npx prettier --write src/components/logo-geometry.ts)
(cd apps/admin_web && npx prettier --write src/components/portal/logo-geometry.ts)
```

| File | Use |
|---|---|
| `haqegna-logo.svg` | Primary horizontal logo on white, Cotton or Mist |
| `haqegna-logo-reverse.svg` | On Ink, Basalt or dark photos (transparent background) |
| `haqegna-logo-on-ink.svg` | Reverse logo with its Ink background |
| `haqegna-logo-black.svg`, `haqegna-logo-white-on-black.svg` | One-colour versions |
| `haqegna-symbol.svg`, `haqegna-symbol-reverse.svg` | Symbol alone (min. 16 px) |
| `icon-customer.svg`, `icon-driver.svg` | App icons: customer = Ink, driver = Adey |
| `logo-geometry.json` | The geometry the web and Flutter code draw from |

Construction (book p. 9): outer radius 50, inner radius 32, rim 10 units above the centre; goods 44 × 44 with 3-unit corners, rising 20 above the rim. Wordmark: Sora Bold (SIL OFL, `scripts/brand/fonts/`), tracked +5, as outlines.
