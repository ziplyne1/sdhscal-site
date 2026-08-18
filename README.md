# Ziplight Starter

This is a template repo for websites built by Ziplight Software. Below is an explanation of how to write code in these sites. (Mostly written by Claude)

## Client Configuration & Theming

This template is cloned once per client. Instead of hunting through components to re-skin a site, every client-specific value — text, colors, fonts — lives in one place: `src/config/site.config.ts`.

### Philosophy: three kinds of "varies per client"

Things that change per client aren't all the same kind of thing, even though they can look similar at a glance:

| Kind        | Lives in                        | Who edits it                    | Examples                                               |
| ----------- | ------------------------------- | ------------------------------- | ------------------------------------------------------ |
| **Config**  | `site.config.ts`                | You, once, at setup             | accent color, fonts, business name/phone, SEO defaults |
| **Content** | Keystatic (CMS)                 | The client, anytime             | page copy, testimonials, service descriptions, images  |
| **CSS**     | `global.css` / scoped `<style>` | You (rarely changes per client) | layout, spacing, component structure                   |

The test for config vs. CMS: **would the client ever want to edit this without calling you?** If yes, it belongs in Keystatic (a singleton for one-off site-wide copy, a collection for repeatable items like services or team bios). If no — it's a design/business decision, not editable copy — it goes in config.

CSS should never be a source of truth for a value. It's a consumer: it reads `var(--accent)`, it never hardcodes a hex code or font name.

### File structure

```
src/
  config/
    site.config.ts      ← the one file you edit per client
  layouts/
    Layout.astro         ← document shell: <html>, <head>, font imports, CSS var bridge
    PageLayout.astro     ← wraps Layout: Header/Footer, container, page-level slot
  styles/
    global.css            ← unscoped, site-wide styles; consumes CSS vars, never hardcodes
  content/                ← Keystatic collections/singletons
  components/
  pages/
```

Layouts nest rather than act as alternatives — each wraps the one before it and adds a layer of chrome. Don't build a third layer (e.g. `ServiceLayout.astro`) speculatively; add it only when a real collection needs structure `PageLayout` doesn't provide.

### `site.config.ts` — one nested object, not several

```ts
export const siteConfig = {
    business: {
        name: "Ziplight Software",
        tagline: "Fast and hassle-free websites",
        phone: "619-555-5555",
        email: "hello@ziplight.com",
        social: {
            instagram: "https://instagram.com/ziplight"
        }
    },
    theme: {
        accent: "#c4442e",
        accentDark: "#8f2f1e",
        fonts: {
            heading: { family: "Fraunces", weights: ["600", "700"] },
            body: { family: "Inter", weights: ["400", "500"] }
        }
    }
} as const;

export type SiteConfig = typeof siteConfig;
```

**Why one object instead of separate `contentConfig` / `styleConfig` exports:** the top-level keys (`business`, `theme`, `seo`) already separate concerns. Splitting into multiple objects means multiple import lines everywhere for no real benefit at this scale. Only split it out if one part (e.g. `theme`) grows large enough to need its own types or its own build step in isolation — not before.

`as const` locks the literal types, so e.g. `siteConfig.theme.accent` is typed as that exact string rather than `string`, giving real autocomplete and catching typos.

### Using config in templates

Plain import, used directly:

```astro
---
import { siteConfig } from "../config/site.config";
---
<h1>{siteConfig.business.name}</h1>
<p>{siteConfig.business.tagline}</p>
```

### Fonts: Fontsource, not a Google Fonts `<link>`

Font packages are installed via [Fontsource](https://fontsource.org/) (`@fontsource/inter`, `@fontsource/fraunces`) and imported directly in `Layout.astro`, rather than linked from a CDN.

Why: no external network request at runtime (no FOUC, better Core Web Vitals — relevant since "fast site" is part of the pitch to clients), and it's self-hosted on Vercel automatically with zero extra config.

Swapping a client's fonts means: `npm install` the new font package, update the import lines in `Layout.astro`, update the family name(s) in `site.config.ts`. The import lines can't be generated dynamically from config since they're static `import` statements — this is a deliberate 2-line manual step, not an oversight.

If a client insists on a font only available via a kit URL (e.g. Adobe Fonts), fall back to looping over URLs from config to generate `<link>` tags in the layout's `<head>` — same config-driven pattern, different delivery mechanism.

### Bridging config into CSS: `define:vars`

CSS is a static asset — nothing executes inside a `.css` file, so it has no way to import or evaluate a TypeScript object directly. Some step has to translate the JS values into literal CSS once. That step is Astro's `define:vars`, and it lives in `Layout.astro` only:

```astro
---
import { siteConfig } from "../config/site.config";
const { theme } = siteConfig;
---
<style define:vars={{
  accent: theme.accent,
  fontHeading: theme.fonts.heading.family,
  fontBody: theme.fonts.body.family,
}}>
  :root {
    --accent: var(--accent);
    --heading-font: var(--fontHeading), serif;
    --body-font: var(--fontBody), sans-serif;
  }
</style>
```

This is the **only** place a `<style>` block should be used for anything beyond a component's own scoped layout — everything else site-wide belongs in `global.css` (see below).

**Why this doesn't need to be extracted into its own reusable component:** `define:vars` scopes to a component _instance_, and `Layout.astro` wraps every page exactly once — there's only ever one `<html>`, so there's no second call site to share code with. Extracting it would just add a file and an import for a component with one consumer. This would change if per-page theme overrides were ever needed (e.g. one service page wanting a different accent) — at that point, extracting a `<ThemeVars theme={...} />` component with a `theme` prop would eliminate real duplication. Don't build that until it's an actual requirement.

**Why does a variable declared in this scoped block work in `global.css`, a separate file?** Astro's component scoping rewrites _selectors_ (e.g. `.foo` → `.foo[data-astro-cid-xxxxx]`) — it does not sandbox custom properties. `:root` inside the scoped block still matches the real `<html>` element in the rendered page. Once `--accent` is set on that actual DOM node, everything downstream is ordinary CSS inheritance: `var(--accent)` resolves by walking up the real rendered DOM tree, not by checking which file or which scope declared it. Since `:root`/`<html>` is the topmost ancestor of every element on the page, the variable is visible to every stylesheet, scoped or not.

### `global.css` vs. scoped `<style>` blocks

- **Scoped `<style>` in a component** — for that component's own markup only (spacing, layout specific to it). Astro hashes its selectors so they can't leak to or be affected by anything else.
- **`global.css`** — unscoped by design, so it's the only place base element styles (`body`, `a`, `h1`, resets, utility classes) reliably apply to the whole document. Imported once at the top of `Layout.astro`.
- **`define:vars`** — the one narrow exception. It has to live in a `<style>` tag because it needs JS values, but its only job is declaring CSS custom properties — not styling anything itself. Everything that _uses_ those variables belongs in `global.css`.

Rule of thumb: if a rule is meant to apply site-wide, it goes in `global.css` — regardless of how many layouts wrap the page, because "global" means available everywhere, not "defined in the outermost file."

### Per-client setup checklist

1. Clone the repo.
2. Edit `src/config/site.config.ts` — business info, accent colors, font family names, SEO defaults.
3. `npm install` any new Fontsource packages and update the import lines in `Layout.astro` to match the fonts in config.
4. Populate Keystatic content (page copy, services, testimonials, images).
5. Deploy to Vercel.
