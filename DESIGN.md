# Design System — George Mishchenko / mishchenko.us

## Product Context
- **What this is:** Personal portfolio / resume site for a product leader
- **Who it's for:** Prospective employers, clients, and collaborators evaluating George Mishchenko's product management and leadership experience
- **Space/industry:** Professional portfolio (product management, tech leadership)
- **Project type:** Single-page marketing site (editorial/full-bleed layout)

## Aesthetic Direction
- **Direction:** Editorial Refined — warm, typographic, magazine-spread feel with full-bleed dark panels for contrast
- **Decoration level:** Intentional — grain texture overlay (SVG feTurbulence), subtle gradient glows on hero and contact sections, no heavy ornamentation
- **Mood:** Warm, serious, tactile. Feels like a printed portfolio on textured paper. The grain overlay and earthy palette signal craft and attention to detail without being decorative.
- **Reference sites:** Not researched — built from first principles

## Typography

| Role | Font | Weight | Rationale |
|------|------|--------|-----------|
| **Display/Hero** | Instrument Serif | Regular (400), Italic | Warm serif for the name and section headings — feels personal, editorial, not corporate |
| **Body** | DM Sans | Light (300), Medium (500) | Clean sans-serif for readable paragraphs. Light weight keeps body text airy and approachable |
| **UI/Labels** | DM Sans | Regular (400) | Same as body for consistency |
| **Meta/Tags** | JetBrains Mono | Light (300), Regular (400) | Monospace for technical details — timeline period, tag chips, form labels, section markers |
| **Data/Tables** | DM Sans | Light (300) | No data tables on this site, but DM Sans supports tabular-nums for stat figures if needed |

- **Loading:** Google Fonts via `<link>` — Instrument Serif, DM Sans (including opsz axis), JetBrains Mono
- **Scale:**
  - Hero name: `clamp(3rem, 6vw, 8rem)` — Instrument Serif
  - Section title: `clamp(2rem, 4vw, 3.5rem)` — Instrument Serif
  - Hero subtitle: `1.1rem` (max-width 440px/600px) — DM Sans Light
  - Body paragraphs: `1.05rem` (max-width 680px) — DM Sans Light
  - Timeline heading: `1.5rem` — Instrument Serif
  - Case card heading: `1.4rem` — Instrument Serif
  - Expert card heading: `0.95rem` — DM Sans Medium
  - Labels/tags: `0.6rem–0.8rem` — JetBrains Mono
  - Section label: `0.65rem` — JetBrains Mono

## Color

- **Approach:** Restrained — single accent color with warm neutrals. Color is rare and meaningful.

| Token | Hex | Usage |
|-------|-----|-------|
| `--ink` | `#1a1a18` | Primary text, page backgrounds in reverse |
| `--cream` | `#f5f0e8` | Page background, light surfaces |
| `--warm` | `#e8dfd2` | Accent section backgrounds (Impact) |
| `--accent` | `#c45a3c` | Burnt orange/red — primary accent for emphasis, taglines, hover states |
| `--accent-light` | `#e8907a` | Lighter accent for dark-mode company names, soft glows |
| `--sage` | `#7a8c6e` | Secondary accent for case-study results |
| `--muted` | `#8a8478` | Body text, secondary information |
| `--light-muted` | `#b5ad9f` | Subtle borders, metadata, footer text |

**Dark mode** (`[data-theme="dark"]`):
- Cream and ink swap: `--cream: #1a1a18`, `--ink: #f5f0e8`
- Warm becomes darker `#2a2a25`
- Muted and light-muted adjust to maintain contrast
- Hero-right, experience, contact backgrounds shift to `#111`
- Expertise cards get lighter border on dark background

## Spacing
- **Base unit:** 4px (common CSS increments)
- **Density:** Comfortable — generous whitespace throughout
- **Scale:**
  - Section padding: `8rem 3rem` (scales to `8rem 15%` at ≥1600px)
  - Grid gaps: `1.5rem–6rem`
  - Nav padding: `1.5rem 3rem`
  - Card padding: `2rem–2.5rem`
  - Tag chips: `0.4rem 0.8rem` with `100px` border-radius
  - Stacking: `0.3rem–2rem` between related elements, `3rem+` between sections

## Layout
- **Approach:** Hybrid — full-bleed editorial for immersive sections, grid-disciplined for content
- **Grid:**
  - Hero: `1fr 1fr` split (collapses to single column at ≤1024px)
  - About: `1fr 1.2fr` (text + expertise grid, collapses at ≤1024px)
  - Experience timeline: `140px 1fr` (period + content)
  - Impact: `repeat(4, 1fr)` (collapses to 2→1 at mobile)
  - Case studies: `repeat(2, 1fr)` (collapses to 1 at ≤768px)
  - Expertise: `repeat(2, 1fr)` (collapses to 1 at ≤640px)
- **Max content width:** No wrapper — full-bleed design. Content is indirectly constrained by section padding and paragraph max-widths.
- **Border radius:** `2px` on cards (very subtle), `9999px` (pill) on tag chips
- **Section backgrounds:**
  - Cream (default): About, Industries, Case Studies
  - Ink (dark): Hero right panel, Experience, Contact
  - Warm: Impact

## Motion
- **Approach:** Intentional — subtle entrance animations and meaningful state transitions only
- **Entrance:** `fadeUp` keyframe — opacity 0→1, translateY 20px→0. Staggered delays for hero content (0.3s–0.9s) and stats (1.1s–1.5s)
- **Scroll reveal:** `IntersectionObserver` triggers `fadeUp`-like transition (30px→0, 0.8s ease) on `.reveal` elements with 3-second fallback timer
- **Hover:** Cards lift `translateY(-2px to -3px)` with subtle shadow; accent bar slides in `::before` width 0→100%
- **Nav links:** Opacity fade on hover
- **Nav scrolling:** `scrollIntoView({ behavior: 'smooth' })`
- **Easing:** CSS `ease` and `ease-out` — functional, not playful
- **Duration:** `0.3s–0.8s` for most transitions

## Other Design Decisions

- **Grain overlay:** Fixed-position `::after` pseudo-element on body with SVG `feTurbulence` filter at 2% opacity. Gives the page a tactile, printed-paper feel without any image asset.
- **Nav mix-blend-mode:** `difference` — nav text is always visible regardless of whether it's over the cream background or ink dark panels. Reads as white on both.
- **Hero right panel:** Full-height dark panel with subtle radial gradient glows. Large "GM" monogram at 4% opacity as a background texture. Stat column overlaid at left edge.
- **Theme toggle:** Fixed-position dark/light toggle (bottom-right). Persists to `localStorage`. Respects `prefers-color-scheme`.
- **Contact form:** Posts AJAX to Web3Forms API. Inline status feedback (success/error) without page reload.
- **Content wrapper:** None. The page is intentionally full-bleed. At ≥1600px, section padding scales to `15%` on each side to constrain line lengths. Paragraphs have individual `max-width` caps (hero subtitle 440px, about text 680px, timeline content 560px).

## Decisions Log
| Date | Decision | Rationale |
|------|----------|-----------|
| 2026-06-10 | Initial design system documented | Extracted from existing `/index.html` — all design tokens are already in production |