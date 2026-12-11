# Nordic Resonance

Production design rules for the Konzertkirche site.

## Tokens

Tokens and global styles live in `src/styles/globals.css`; Tailwind is integrated through `postcss.config.mjs`.

- Canvas: `midnight`; supporting surfaces: `surface` / `slate-mist`.
- Accent: `secondary`, `champagne`, `brass`; use sparingly for primary actions and active states.
- Text: `role-on` for body, lower opacity for metadata/helper copy.
- Type: Merriweather for expressive headings, Hanken Grotesk for UI and copy.
- Shape/elevation: `rounded-lg`/`rounded-xl`, `shadow-panel`/`shadow-glow` only when needed.

## Typography

- Use Tailwind type scale only; no arbitrary `text-*`, `leading-*`, or `tracking-*` values.
- Prefer slash line-height: `text-sm/6`, `text-base/7`, `text-4xl/tight`.
- One page hero title is dominant.
- The home title and quotation use `Petrus Display`, glyph-identical Merriweather subsets for their fixed text. Other display headings use `Petrus Text`, a full-glyph Merriweather instance at weight 400. The original fonts are retained for regeneration and italic fallback. When text or font weights change, update and run `scripts/prepare-display-fonts.py` with FontTools (including WOFF2 support). Preserve the renamed derivative families required by Merriweather’s OFL.
- Legal body copy uses a reading column of at most 65ch; keep contact addresses and inline links wrappable. The legal text itself remains visible without JavaScript.
- Content H2s use Hanken Grotesk at `text-xs/4 font-semibold uppercase tracking-widest text-secondary`; do not add a separate label above them.

## Spacing

- Use Tailwind’s 8px rhythm: even spacing steps only (`2`, `4`, `6`, ...).
- `2`/`4`: tight UI. `6`/`8`: card internals. `10`/`12`/`16`: grids/blocks. `20+`: sections.
- Shared page containers use `mx-auto w-full max-w-screen-2xl px-6 md:px-8 lg:px-16`.

## Color hierarchy

- Primary CTA: filled accent on dark text.
- Secondary CTA: border/transparent or muted surface.
- Metadata, counts, helper text, and archive content are quieter than titles and actions.
- Prefer spacing/background contrast over outlining every box.

## Components

- Reuse `Layout`, `Header`, `Footer`, `PageHero`, `Concerts`, `ConcertCard`, `CtaCard`, and `Card`.
- Concert cards lead with the photograph (4:3, matching the detail page), date and a title limited visually to two lines, with the full title in the browser tooltip and accessible name. On home, the title links to details; omit the teaser. Programme and archive show at most two lines of teaser, with the full copy on the detail page. Multi-column grids equalise the outer card heights across rows, not the internal text lines; mobile cards grow naturally. Keep ticket links independent of the card’s detail link.
- Visit, contact and room-inquiry pages use `SectionNavigation` for their in-page jumps. Keep native links and a 44px target rather than adding another menu.
- Interactive primitives in `src/components/ui` wrap React Aria Components; pages import the local wrappers rather than `react-aria-components` directly.
- Do not create one-off components or global class aliases for normal Tailwind utilities.
- Local class constants are OK inside a component when they prevent duplicated button/card strings.

## Accessibility

- Preserve one clear `h1`, landmarks, alt text, visible focus, and keyboard access.
- Motion must be optional; avoid hover-only meaning.
- Forms use native labels, fieldsets/legends where useful, and clear required-state copy.

## Motion

- Home: a single stage-light/title entrance, followed by one-time concert-card reveals. The quotation and church photograph stay fully visible without scroll reveals.
- Shared `scroll-reveal` uses IntersectionObserver for images and card groups across the site; content stays visible without JavaScript or with reduced motion.
- Never replay already-visible content when server islands refresh. Keyboard focus reveals content immediately.
- Image-led subpages and concert details share the stage/title entrance; legal pages use a short opacity-only title arrival.
- Programme/archive use a brief opacity-only result change and animated tab indicator; keyboard changes are immediate.
- Forms, availability controls and reading content stay immediately usable; no scroll hijacking or decorative loops. Keep native anchor jumps instant: a smooth focus scroll can otherwise override the selected section when a keyboard user immediately presses Enter.

## Tailwind exceptions

Allowed arbitrary values only for image gradients, object-position crops, special aspect ratios, hero viewport masks/sizes, image widths arrays, `gap-px`, and native selector cleanup.
