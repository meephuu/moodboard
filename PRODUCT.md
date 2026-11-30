# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primarily the maker (meephuu) and a few friends. They use it to collect visual references for a project, a feeling or a phase of life: photos, words in particular typefaces, colours and quick drawings, arranged freely on a board. Sessions happen on a desktop or laptop, and on an iPad with an Apple Pencil for drawing. On phones, boards only need to be viewable.

## Product Purpose

moodboard is a personal, local-first canvas for collecting what moves you. Users keep as many boards as they like, each an infinite canvas holding images, text, colour swatches, palettes and freehand drawing. Success is opening the app and being on a board, adding material, within seconds, and the boards looking good enough to keep and export.

## Positioning

A private, quiet mood-boarding tool where the board itself is the design: no feed, no account wall, no social layer. Colour is treated as first-class material (palettes in nine display styles, extraction from images), and type is curated (a short list of display faces chosen for mood boards).

## Operating Context

- Boards live in the browser (IndexedDB via Dexie) behind a `BoardRepository` interface; nothing leaves the device today.
- The landing page (`/`) is the front door: it opens the most recent board, or creates the first board when there are none. Pressing Enter does the same.
- The board page uses a light grey `+` circle at bottom centre that morphs into a component bar, a bottom-right menu circle (boards, settings), frosted-glass panels and a floating toolbar.

## Capabilities and Constraints

- Elements: image (upload, drop, paste, image URL), text (curated fonts), colour swatch, colour palette (nine styles, presets, extract from image), freehand drawing (pen, marker, eraser), board background.
- Move, resize, rotate, snap guides, undo/redo, autosave, PNG export, JSON backup and import, light/dark UI chrome.
- Stack: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, react-konva, perfect-freehand, Zustand, Dexie, Motion.
- Not built yet: accounts and cloud sync (Supabase planned), sharing, collaboration. The landing page must not claim them.

## Brand Commitments

- Name: "moodboard" (one word, all lowercase). Byline: "by meephuu". Tagline in use: "Collect what moves you."
- The landing page ground stays white or cream (user's words: "keep just white/cream bg"). Everything else about the look is open, as long as it sits well with the board page.
- The landing page is a single refined screen, not a scrolling marketing page.

## Evidence on Hand

- Design references in `reference/` (landing, board with the bar open and closed), including a sunset palette `#C4306B #EB5532 #F36A35 #FDE5B3 #FEF6E9`.
- No testimonials, user counts or press exist; none may be invented.

## Product Principles

1. The user's content is the loudest thing; the app's own chrome stays quiet.
2. Get to a board fast: the front door is one action away from working.
3. Local and private by default; never imply sharing or accounts that do not exist.
4. Colour and type are treated as material, with care, not decoration.

## Accessibility & Inclusion

Keyboard focus on every control, `aria-label`s on icon buttons, and `prefers-reduced-motion` respected for all landing and board animation.
