---
name: GripPulse Athletic Telemetry
colors:
  bg-base: '#090d16'
  bg-inset: '#0d1320'
  bg-surface: '#111827'
  bg-elevated: '#1a2438'
  bg-hover: '#24324b'
  text-primary: '#f8fafc'
  text-secondary: '#cbd5e1'
  text-muted: '#94a3b8'
  border-subtle: 'rgba(148, 163, 184, 0.14)'
  border-strong: 'rgba(148, 163, 184, 0.28)'
  brand: '#10b981'
  brand-hover: '#34d399'
  brand-ink: '#032219'
  brand-tint: 'rgba(16, 185, 129, 0.14)'
  brand-border: 'rgba(16, 185, 129, 0.42)'
  brand-text: '#6ee7b7'
  left: '#38bdf8'
  left-tint: 'rgba(56, 189, 248, 0.14)'
  left-border: 'rgba(56, 189, 248, 0.40)'
  left-text: '#7dd3fc'
  right: '#f59e0b'
  right-tint: 'rgba(245, 158, 11, 0.14)'
  right-border: 'rgba(245, 158, 11, 0.42)'
  right-text: '#fcd34d'
  balanced: '#10b981'
  balanced-tint: 'rgba(16, 185, 129, 0.14)'
  balanced-border: 'rgba(16, 185, 129, 0.42)'
  warning: '#f59e0b'
  warning-tint: 'rgba(245, 158, 11, 0.14)'
  warning-border: 'rgba(245, 158, 11, 0.44)'
  warning-text: '#fcd34d'
  brake: '#ef4444'
  brake-fill: '#dc2626'
  brake-hover: '#ef4444'
  brake-ink: '#ffffff'
  brake-tint: 'rgba(239, 68, 68, 0.14)'
  brake-border: 'rgba(239, 68, 68, 0.44)'
  brake-text: '#fca5a5'
typography:
  text-caption:
    fontFamily: Barlow
    fontSize: 12px
    minFloor: 11.5px
    fontWeight: '600'
    lineHeight: 16px
  text-label:
    fontFamily: Barlow
    fontSize: 13px
    fontWeight: '700'
    lineHeight: 18px
  text-body:
    fontFamily: Barlow
    fontSize: 14px
    fontWeight: '500'
    lineHeight: 21px
  text-metric-md:
    fontFamily: Barlow Condensed
    fontSize: clamp(24px, 6.2vw, 32px)
    fontWeight: '800'
    lineHeight: 1.05
    fontVariantNumeric: tabular-nums
  text-metric-hero:
    fontFamily: Barlow Condensed
    fontSize: 64px
    fontWeight: '800'
    lineHeight: 1
    fontVariantNumeric: tabular-nums
rounded:
  sm: 10px
  md: 12px
  lg: 16px
  xl: 20px
  hero: 22px
  full: 9999px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 20px
  xl: 24px
motion:
  ease-athletic: cubic-bezier(0.2, 0.8, 0.2, 1)
  duration-fast: 150ms
  duration-stage: 170ms–210ms
  gpu-properties: [transform, opacity]
---

# Design System: GripPulse Athletic Telemetry (Single Source of Truth)

## 1. Visual Theme & Atmosphere
GripPulse follows a restrained, clinical sport-instrument aesthetic inspired by Whoop and Apple Fitness+, calibrated specifically for **375×812** and **390×844** mobile phones viewed at arm's length in a gym. Rather than pure `#000000` crush or heavy neon halos, the interface steps through calibrated dark Obsidian Navy surfaces (`#090d16` → `#111827` → `#1a2438`) framed by crisp `1px` slate hairlines (`rgba(148, 163, 184, 0.14)`), restrained card shadows (`--shadow-card`), and high-contrast tabular metrics.

The calibrated design baseline is **Density 7/10 (Cockpit-Balanced)**, **Variance 4/10 (Precision-Structured)**, and **Motion 5/10 (Fluid Athletic CSS)**. Setup instructions stay collapsed into a single `46px–52px` readiness strip once locked or acknowledged, inline planning controls share `.hero-cockpit` through a top hairline divider rather than nested boxes, and semantic color tokens isolate live biomechanical balance and braking cues with zero visual noise.

## 2. Color Palette & Roles (Source: `src/styles/tokens.css`)

| Functional Group | Descriptive Name | CSS Token | Value | Role |
| :--- | :--- | :--- | :--- | :--- |
| **Surface** | Obsidian Base | `--bg-base` | `#090d16` | Primary dark viewport canvas (no `#000000`) |
| **Surface** | Recessed Instrument Well | `--bg-inset` | `#0d1320` | Rest timer bar, standby card, step tiles, chart stages |
| **Surface** | Slate Cockpit Surface | `--bg-surface` | `#111827` | `.hero-cockpit`, `.hw-setup-card`, Bento cards |
| **Surface** | Elevated Control Surface | `--bg-elevated` | `#1a2438` | Secondary buttons, wheel selection band, active nav |
| **Surface** | Interactive Hover | `--bg-hover` | `#24324b` | Hover / active surface step-up |
| **Border / Shadow** | Subtle Structural Hairline | `--border-subtle` | `rgba(148, 163, 184, 0.14)` | Card frames, top-hairline dividers (`1px`) |
| **Border / Shadow** | Strong Control Hairline | `--border-strong` | `rgba(148, 163, 184, 0.28)` | Interactive button/pill outlines |
| **Text** | Alabaster Ink | `--text-primary` | `#f8fafc` | Hero numbers, headings, primary labels |
| **Text** | Cool Mist | `--text-secondary` | `#cbd5e1` | Body prose, coaching takeaways, secondary values |
| **Text** | Muted Slate | `--text-muted` | `#94a3b8` | Kickers, axis labels, helper text |
| **Brand Primary** | Athletic Emerald | `--color-brand` | `#10b981` | **Sole brand primary** (`Connect BLE`, `Start Set`, hover `#34d399`, ink `#032219`, tint `rgba(16, 185, 129, 0.14)`) |
| **Bilateral (L)** | Telemetry Cyan | `--color-left` | `#38bdf8` | Left glove force channel, left bars, text `#7dd3fc`, tint `rgba(56, 189, 248, 0.14)` |
| **Bilateral (R)** | Telemetry Amber | `--color-right` | `#f59e0b` | Right glove force channel, right bars, text `#fcd34d`, tint `rgba(245, 158, 11, 0.14)` |
| **Semantic: Balanced** | Balanced Emerald | `--color-balanced` | `var(--color-brand)` (`#10b981`) | `|ASI| <= 15%` balanced zone & tint `var(--color-balanced-tint)` |
| **Semantic: Warning** | Eccentric Amber | `--color-warning` | `#f59e0b` | Eccentric drop warning, `<3.4V` low battery, Fail-Safe banner, text `#fcd34d`, tint `rgba(245, 158, 11, 0.14)` |
| **Semantic: Brake / Alert** | Coral Brake Red | `--color-brake` | `#ef4444` | `|ASI| > 15%`, haptic alert, Finish CTA fill (`#dc2626`, ink `#ffffff`), text `#fca5a5`, tint `rgba(239, 68, 68, 0.14)` |

### De-Neonization & Flat Elevation Rule
- Primary CTAs (`.btn-connect`, `.btn-start`, `.btn-finish`) strictly use flat high-contrast solid fills + `1px` semantic borders + `--shadow-cta-subtle` (`0 1px 2px rgba(2, 6, 23, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.14)`). Colored outer neon `box-shadow` halos are **banned**.
- `.stage-canvas::before` ambient telemetry wash stays restrained (`height: 340px`, opacity `0.05–0.07`), and `.hero-cockpit` uses flat `--bg-surface` + `--shadow-card` instead of radial spotlight gradients.
- **Anti-Nesting Max-2-Border Rule:** Inside `.hero-cockpit` (Layer 1), inline planner controls (`.plan-controls-strip`, `.plan-sets-row`, `.wheel-group-box`) use transparent backgrounds and `1px solid var(--border-subtle)` top dividers; only `.wheel-selection-band` / interactive controls introduce Layer 2.

## 3. Typography Rules (Sources: `index.html`, `tokens.css`, `index.css`)
- **Loaded Webfonts (`display=swap`):**
  - `Barlow Condensed` (`wght@700;800`, `--display`) — Display titles, hero rep counter, metric tiles, wheel numerals.
  - `Barlow` (`wght@500;600;700`, `--sans`) — UI controls, body labels, bilingual pairing.
  - `Noto Sans TC` (`wght@500;700`) — Traditional Chinese fallback (`data-lang="zh-Hant"` uses `line-height: 1.55` and `letter-spacing: 0` on pills/kickers).
  - **System Monospace (`--mono`):** `ui-monospace, 'SFMono-Regular', Menlo, Consolas, monospace` (`Fira Code` removed to reduce webfont payload).
- **Arm's-Length Gym Type Scale (Minimum Screen Floor: `11.5px–12px`):**
  - `--text-caption`: `12px` (strict floor `11.5px` across all screen-only `.index.css` labels — zero `<11.5px` text)
  - `--text-label`: `13px`
  - `--text-body`: `14px`
  - `--text-metric-md`: `clamp(24px, 6.2vw, 32px)`
  - `--text-metric-hero`: `64px`
- **Tabular Numerals:** Core training metrics (`.stat-val`, `.plan-stepper-val`, `.wheel-group-val`, `.wheel-opt-num`, `.rest-timer-clock`, `.tut-pill`, `.stack-column-val`, `.kinematics-prel-val`, `.tabular`, `.display-num`, `.mono`) enforce `font-variant-numeric: tabular-nums` to eliminate layout jitter during 20 Hz BLE updates.

## 4. Component Stylings
- **`HardwareSetupGuide` (`HardwareSetupGuide.tsx`):** Defaults to `expanded = false` whenever `tareLocked === true` or `localStorage.getItem('grippulse_setup_guide_seen_v1') === '1'`. Collapsed state renders a `46px–52px` single-line `.hw-setup-bar` (`硬體就緒 · 歸零已鎖定` + `[重設 2s]` + chevron, with coarse-pointer `::after` hit-slop >= `44px`); tapping opens `.hw-setup-body` with `.disclosure-enter`.
- **`LiveTrainingTab` Planner & Scroll-Wheel (`LiveTrainingTab.tsx`):** `.plan-controls-strip` integrates into `.hero-cockpit` via `border-top: 1px solid var(--border-subtle)`. `.wheel-deck` renders borderless `.wheel-group-box` columns housing compact **3-row `102px`** scroll drums (`34px` spacer, `34px` `.wheel-option` matching `WheelPicker` `ITEM_HEIGHT = 34`, and subtle `.wheel-selection-band`).
- **Sport-Instrument Standby Empty State (`LiveTrainingTab.tsx` + `HumanBalanceAvatar.tsx`):** When `connectionStatus` is `DISCONNECTED` or `CONNECTING`, the hero kicker shows `.standby-pill-badge` (`待機 · 等待藍牙` / `掃描藍牙中...`) and the Avatar card replaces plain text with `.standby-instrument-card` featuring a low-frequency `.standby-beacon.lg` (`transform: scale()` + `opacity`), Mode A/B readiness guidance, and direct BLE pair / 20 Hz Demo buttons.
- **Native `<dialog>` Overlays:** Top-layer `<dialog>` drawers and modals use `transition-behavior: allow-discrete`, `overlay`, and `@starting-style` entrance.

## 5. Layout Principles & Responsive Rules
- **375×812 & 390×844 Mobile First:** Single-column stack (`max-width: 460px` container, `100dvh`, `overflow-x: clip`) ensures the collapsed `HardwareSetupGuide`, Hero Rep Ring, 3-row Scroll-Wheel Planner, and Primary CTA sit comfortably above the fixed bottom navigation bar.
- **Responsive Breakpoints:** Tablet `>=768px` (`max-width: 720px`) expands `.hero-cockpit` padding (`20px`); Desktop `>=1024px` (`max-width: 1060px`) activates 2-column `.bento-simple` and 12-column `.bento-detailed` Bento grids.
- **Mode-Honest B Invariant:** Mode B hides stack height, cable velocity, `P_rel`, and eccentric brake widgets across all live views and A4 light-mode print reports.

## 6. Motion Philosophy & Reduced-Motion Accessibility
- **GPU-Only Budget:** Transitions and keyframes animate exclusively `transform` and `opacity` (`170ms–210ms`, `cubic-bezier(0.2, 0.8, 0.2, 1)`):
  - `.tab-stage-enter` (main 3-tab switch), `.view-stage-enter` (Simple ↔ Detailed switch), `.recap-enter` (post-set recap card), `.disclosure-enter` (setup guide & advanced parameter accordions), and `.standby-beacon-ring` (`scale(1 → 2.15)` + `opacity: 0.48 → 0`, `2.6s ease-out infinite`).
- **Reduced Motion (`@media (prefers-reduced-motion: reduce)`):** Opts motion in under `@media (prefers-reduced-motion: no-preference)`, disables all entrance animations, spatial `<dialog>` transforms, and infinite beacon/warning pulses under `reduce` (keeping `.standby-beacon-ring` static at `opacity: 0.25` and shortening color/opacity transitions to `120ms`).

## 7. Anti-Patterns (Banned)
- **No pure `#000000` backgrounds** in screen UI surfaces.
- **No colored neon outer `box-shadow` glows** on buttons, cards, or status beacons.
- **No `Fira Code`, `Inter`, or generic serif fonts** in the dashboard UI.
- **No 3+ nested bordered card layers** inside `.hero-cockpit`.
- **No `< 11.5px` micro-text** in screen CSS (`src/index.css`).
- **No layout-thrashing animations** (`width`, `height`, `top`, `left`).
- **No emojis** in telemetry chrome or status badges.

## 8. Design System Notes for Stitch Generation
- **Atmosphere Language:** "Restrained dark athletic telemetry instrument in Obsidian Base (`#090d16`) and Slate Surface (`#111827`), modeled after Whoop and Apple Fitness+, 1px subtle slate borders, zero neon glow, bold condensed tabular numbers legible at arm's length on a 375px phone."
- **Color References:** Athletic Emerald (`#10b981`) single primary CTA, Telemetry Cyan (`#38bdf8`) Left vs. Telemetry Amber (`#f59e0b`) Right, Coral Brake Red (`#ef4444`) asymmetry/stop state.
- **Component Prompt Pattern:** "Mobile gym HUD on `#090d16` with a collapsed 48px single-line hardware readiness strip (`硬體就緒 · 歸零已鎖定`), a `#111827` Hero Cockpit containing a 240-degree open rep gauge, top-hairline separated borderless 3-row scroll wheels (`102px`), flat `#10b981` pill CTA, and a compact standby telemetry card with a subtle cyan pulsing signal dot."
