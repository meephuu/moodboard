# Mood Board — build prompt

> How to use: open a new Claude Code session in `D:\Work-Uni\hobby\mood-board`, then paste everything below the line.
> Items marked **[suggested]** are extras I added. Delete any you don't want before you paste.

---

Build a web app called **Mood Board**. Users collect images, type, colors and drawings on boards, and they can have as many boards as they want. My design references are in `./reference/`. Look at all three before you start:

- `reference/01-landing.png`: the landing page
- `reference/02-board-bar-open.png`: a board with the component bar open
- `reference/03-board-bar-closed.png`: the same board with the bar closed (only the `+` button shows)

## Tech stack

- **Next.js (App Router) + React + TypeScript + Tailwind CSS**
- **react-konva** for the canvas (built-in Transformer for move/resize/rotate, touch support, PNG export)
- **perfect-freehand** for smooth drawing strokes
- **Zustand** for editor state, with undo/redo history
- **Dexie (IndexedDB)** for saving boards and image blobs locally. Don't use localStorage for images because it's too small.
- **Motion** (`motion/react`) for UI animation
- Fonts from `next/font/google`

Saving is **local-first** for now. Put all persistence behind a `BoardRepository` interface (`listBoards`, `getBoard`, `saveBoard`, `deleteBoard`, `putAsset`, `getAsset`) with a `LocalBoardRepository` implementation, so I can add a Supabase version later without touching UI code.

Target **desktop and tablet**: mouse, touch, and pen (drawing must work on an iPad with Apple Pencil). On phones, boards only need to be viewable.

## Visual style

Minimal, editorial, lots of white space, close to my references.

- Background `#FFFFFF`, text near-black `#0A0A0A`, UI chrome light gray `#E0E0E0`, with hover slightly darker
- Display font: a tall condensed serif like the "Mood Board" title in my landing image (try **Instrument Serif**, or pick the closest Google Font)
- UI font: a clean grotesk like the "by meephuu" text (**Inter** or **Geist**)
- No heavy shadows, gradients or rounded cards in the UI chrome. The user's content is what should stand out.

## 1. Landing page (`/`)

Match `01-landing.png`: a centered **"Mood Board"** title in the display serif, with **"by meephuu"** small underneath and left-aligned to the title. Keep it minimal, but add a bit more than the image:

- **[suggested]** On load, the title fades/slides up. A few small "mood fragments" (a sunset gradient card, a color swatch strip, a word in a different typeface) then drift in very slowly and float in loose positions around the title, like a mood board putting itself together. They should be subtle, low-contrast, and never cover the title.
- **[suggested]** The fragments react slightly to the mouse (gentle parallax). Respect `prefers-reduced-motion`.
- **[suggested]** Under the title, a small text button: **"Open your boards →"**. If the user has no boards yet, it reads **"Start a board →"** and creates their first board.
- **[suggested]** Pressing `Enter` anywhere on the page does the same as the button.
- **[suggested]** A tiny footer at the bottom: year and a one-line tagline, e.g. "Collect what moves you."

## 2. Board page (`/board/[id]`)

An **infinite canvas** with pan and zoom, on a plain background (white by default, changeable).

- Pan: space + drag, middle-mouse drag, two-finger drag on trackpad or touch
- Zoom: ctrl/cmd + scroll, pinch. **[suggested]** Show a small zoom % indicator next to the menu circle, with a "zoom to fit" option.

### 2a. The `+` button and component bar

- Bottom center: a light-gray circle with a `+` (see `03-board-bar-closed.png`).
- Clicking it **morphs** the circle into a wide pill-shaped bar in the same spot (see `02-board-bar-open.png`). Animate the width with Motion; the `+` rotates into a `×` to close.
- The bar holds the components (icon + tooltip; labels optional). Click one to drop it in the center of the current view; **[suggested]** or drag it from the bar onto the canvas.
- Close the bar with `Esc`, `×`, or a click on empty canvas.

Components in the bar:

1. **Image**: upload from file, drag and drop from desktop, or paste from clipboard. **[suggested]** Also allow pasting an image URL.
2. **Text**: double-click to edit inline. Settings: font family (curated list, see below), size, weight, italic, color, alignment, letter spacing, line height, UPPERCASE toggle.
3. **Color swatch**: one block of color with an editable hex value. **[suggested]** An optional hex label under it.
4. **Color palette**: a group of colors. The user chooses **which colors** go in it and **how it looks**. When added from the bar, a small picker opens showing each style as a live preview using the user's colors. The style can be changed later from the floating toolbar.

   **Display styles:**
   - **Rectangles**: a row of separate blocks with small gaps (the 5-color strip in my reference)
   - **Rounded rectangles**: the same, with adjustable corner radius
   - **Circles**: a row of dots
   - **List**: vertical rows, each with a swatch and its hex (and name, if set)
   - **[suggested] Seamless bar**: one continuous stripe split into colors, no gaps
   - **[suggested] Paint chips**: tall cards with the color on top and a white label area below (paint-sample / Pantone-chip look)
   - **[suggested] Overlapping circles**: circles that overlap slightly, like stacked stickers
   - **[suggested] Grid**: 2–3 columns of squares, good for 6+ colors
   - **[suggested] Proportional bar**: a single bar where each color's width can be dragged to show how much of it is used (e.g. 60/30/10)

   **What's in it (user's choice):**
   - The colors: add, remove, reorder by dragging, and edit each one with a picker or hex input
   - Labels per color, each toggleable: hex, RGB, a custom name (e.g. "Dusk Pink")
   - **[suggested]** A palette title (e.g. "Sunset"), shown or hidden
   - Layout options: horizontal or vertical, swatch size, gap, label font and color

   **Where colors come from:**
   - Start empty, or start from a preset:
     - *Sunset*: `#C4306B` `#EB5532` `#F36A35` `#FDE5B3` `#FEF6E9` (taken from my reference)
     - *Ocean*, *Forest*, *Pastel*, *Mono*, *Neon*, *Earth*, *Y2K* (you choose tasteful hex values)
   - **[suggested]** **"Extract from image"**: select an image on the board and generate a palette from it (choose 3–8 colors).
   - **[suggested]** An eyedropper to pick a color from anything on the board.
   - **[suggested]** Click a swatch on the board to copy its hex.
5. **Draw**: enters drawing mode with pen, marker/highlighter, eraser, color, and stroke width. Each stroke (or each continuous drawing session) becomes a movable object.
6. **[suggested] Shape**: rectangle, circle, line, arrow. Fill can be a solid color or a **gradient**, for things like the glowing ring in my reference.
7. **[suggested] Gradient block**: a rectangle with a linear or radial gradient picker, for the sunset-poster look.
8. **[suggested] Sticky note**: a small colored note for quick ideas.
9. **[suggested] Link / embed**: paste a URL to get a link card with title and thumbnail. Pinterest/YouTube embeds are optional.
10. **Background**: changes the board background color. Offer preset colors and a custom picker. **[suggested]** Also offer a subtle paper/grain texture and an optional dot grid.

### 2b. Editing elements (all components)

- Click to select; shift-click or drag a marquee to multi-select
- **Move, resize, rotate** with handles. Hold shift to keep aspect ratio.
- A small **floating toolbar** above the selection with options for that element type (font settings for text, colors for palettes, and so on), plus:
  - bring forward / send backward / to front / to back
  - duplicate, lock, delete
  - opacity
  - images: corner radius, **[suggested]** crop, and a grayscale/blur filter
- **[suggested]** Snap and alignment guides when dragging near other elements' edges or centers
- **Undo/redo** (cmd/ctrl+Z, shift+cmd/ctrl+Z)
- Keyboard: delete/backspace, arrow keys to nudge (shift = 10px), cmd/ctrl+D duplicate, cmd/ctrl+C/V copy/paste, `Esc` deselect
- **Autosave** every change (debounced) through `BoardRepository`, with a tiny "Saved" indicator

### 2c. Curated text fonts

Keep it to about 8 that suit mood boards, including some like my reference:

- Condensed display serif (like the "Mood Board" title)
- Classic high-contrast serif like **Cormorant Garamond** (like "HORIZON")
- Ultra-wide bold extended sans (like "DAYLIGHT"; e.g. **Unbounded** or the closest match)
- A clean grotesk (Inter/Geist)
- A mono, a script/handwritten, and 1–2 others you think fit

## 3. Bottom-right menu circle

A circle button in the bottom-right corner, the same style as `+`. Clicking it opens a small pop-up menu above it with Motion. It closes on outside click or `Esc`.

**Boards**
- List of the user's boards with **thumbnails** (generated on save) and names
- Click a board to open it; the current board is marked
- **New board**, plus rename, duplicate and delete (with confirmation) from each row
- **[suggested]** Search boards by name when there are more than ~6

**Settings**
- **Account**: "Log in" / "Log out" with the user's name or avatar. For now, show "Log in (coming soon)" as disabled, but build the UI slot so Supabase auth can plug in later.
- **Export**: current board as PNG (whole board or visible area), **[suggested]** PDF
- **Backup**: export all boards as `.json` (including images as base64) and import that file back
- **Canvas**: dot grid on/off, snap on/off
- **Appearance**: **[suggested]** light/dark UI chrome (the board background stays the user's choice)
- **Keyboard shortcuts**: list of all shortcuts
- **About**: app name and "by meephuu"

## 4. Quality bar

- Clean component structure: `components/canvas/*`, `components/elements/*`, `components/ui/*`, `lib/storage/*`, `stores/*`
- Board data is a typed JSON document (`Board { id, name, background, elements[], updatedAt, thumbnail }`, with each element having `id, type, x, y, width, height, rotation, zIndex, locked, opacity, ...typeProps`) so it serializes cleanly for local storage now and Supabase later
- Smooth at 60fps with ~100 elements on a board
- Use the empty canvas as the empty state: a faint hint "Click + to add something" that disappears after the first element is added
- Accessible: keyboard focus on all buttons, `aria-label`s, reduced-motion support

## 5. How to work

1. Read the reference images, then show me a short plan and file structure before writing code.
2. Build in this order and **run it in the browser and check each step works** before moving on:
   1. Project setup + landing page
   2. Board page: canvas, pan/zoom, `+` button and bar animation, background color
   3. Image + text elements, with move/resize/rotate and the floating toolbar
   4. Color swatch + palettes (presets and extract-from-image)
   5. Draw mode
   6. Bottom-right menu: boards list (create, switch, rename, delete) + autosave in IndexedDB
   7. Settings: export PNG, JSON backup/import, toggles
   8. The **[suggested]** extras I kept
3. After each step, tell me what's done and what to test.

### Phase 2 (don't build yet; just keep it possible)

- Supabase auth (email + Google) and cloud sync through a `SupabaseBoardRepository`
- Share a board with a read-only public link
- Real-time collaboration
