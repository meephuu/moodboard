# Mood Board: to do

## Step 8: remaining extras

- [ ] **Shape**: rectangle, circle, line, arrow. Fill is a solid color or a gradient (for things like the glowing ring in the reference).
- [ ] **Gradient block**: a rectangle with a linear or radial gradient editor (sunset-poster look).
- [ ] **Sticky note**: a small colored note for quick ideas.
- [ ] **Link card**: paste a URL to get a card with the page title and thumbnail. YouTube/Pinterest embeds are optional.
- [ ] **Drag from the bar**: drag a component out of the `+` bar and drop it where you want, not just click to add.
- [ ] **Eyedropper**: pick a color from anything on the board (photos too) for inks, swatches and palettes.
- [ ] **Click a swatch to copy its hex** to the clipboard.
- [ ] **PDF export** next to the PNG export (Settings → Export).
- [ ] **Better snapping**: snap while multi-selecting and while resizing (only single-element drag snaps now).
- [x] **Custom color picker** in the glass style to replace the browser's native picker. Its eyedropper uses the browser's EyeDropper API (Chrome/Edge only); a board-native eyedropper is still the item above.

## Design

- [ ] **Change the site logo and title** (favicon `app/icon.svg`, page title and metadata in `app/layout.tsx`).
- [ ] **Redesign the landing page** (`components/landing/`).

## Not yet verified

- [ ] Drawing with Apple Pencil on an iPad (pressure, palm rejection, finger panning after the Pencil is used).
- [ ] Touch pinch and pan on a real tablet.
- [ ] Pasting an image link from a real website (the `/api/image-proxy` fallback).

## Phase 2 (keep possible, don't build yet)

- Supabase auth (email + Google) and cloud sync through a `SupabaseBoardRepository`. Swap it in `lib/storage/index.ts`; the account UI slot is `lib/auth.ts`.
- Share a board with a read-only public link.
- Real-time collaboration.
