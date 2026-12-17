# Haqegna UI redesign

The redesign is delivered one module per pull request: public website, admin portal,
customer app, driver app. It changes presentation only: no feature, API, database,
permission or workflow changes.

## Tokens (shared by web and apps)

| Token | Value | Notes |
| --- | --- | --- |
| Primary | `#0B6E4F` | White text on it 6.25:1 |
| Primary deep | `#073D2D` | Hero bands, footer, admin sidebar |
| Primary light | `#E8F5EE` | Tinted panels; primary text on it 5.58:1 |
| Amber | `#F2A900` | Fills, pins, highlights only; never white text on it (2.01:1) |
| Amber text | `#8A6100` | Amber-toned text on white, 5.54:1 |
| Ink / muted | `#1A1A1A` / `#5F6368` | Body / secondary text (muted 6.05:1) |
| Field border | `#8C9196` | Input outlines, 3.18:1 (WCAG 1.4.11) |
| Divider | `#DADCE0` | Card edges only |

Type: Noto Sans + Noto Sans Ethiopic, self-hosted (`@fontsource`), line height 1.5.
Breakpoints: 600 and 840 px (Tailwind `sm` 640 / `lg` 1024 are used on the web where the
content needs them). Focus: 3 px primary outline, 2 px offset.

## Screenshots

`screenshots/<module>/` holds the review screenshots for each pull request, taken from a
production build against a local stand-in API (sample references such as `HQ-24-000732`
are screenshot data, not product data).
