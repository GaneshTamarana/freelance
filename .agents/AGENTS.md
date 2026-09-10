# EduProva Workspace Rules

## Build & Type Checks

- **Never run** `npm run build`, `npx tsc`, `tsc --noEmit`, or any build/compile verification commands unless the user explicitly asks.
- Do not propose or run build checks as part of a verification step at the end of a task.
- Trust that the dev server (`npm run dev`) catches errors at runtime.

## Filter & Dropdown Controls Rule

- **Standard Labeled Filter Buttons**: When creating or refactoring dropdown filter controls (such as status filters, view options, or category selectors):
  - Do not render standalone square icon buttons for primary filter controls unless space is severely constrained (mobile < 360px).
  - Always pair the leading filter icon (`SlidersHorizontal` size 15) with the selected option text (`text-sm font-bold`) and a trailing chevron indicator (`ChevronDown` size 14 with `rotate-180` animation).
  - Container tokens: `h-10 px-3.5 flex items-center gap-2 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-md text-sm font-bold text-slate-900 dark:text-zinc-100 hover:bg-slate-50 dark:hover:bg-zinc-800/80 shadow-2xs cursor-pointer shrink-0`.

## Clean Minimal Page Header Rule

- **Unboxed Page Headers with Bottom Divider**: When creating or standardizing page headers across routes:
  - Do not wrap the header in an outer card box (`bg-white border p-6 rounded-md shadow`).
  - Do not render decorative left icon boxes or badges (e.g. `ShoppingBag` badges or colored icon squares) to the left of the title text.
  - Page Title (`<h1>`): `text-2xl sm:text-3xl font-bold text-slate-900 dark:text-zinc-50 tracking-tight`.
  - Subtitle (`<p>`): `text-body-sm text-slate-500 dark:text-zinc-400 font-medium mt-1`.
  - Header Row Container: `pb-5 border-b border-slate-200/80 dark:border-zinc-800 mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4`.
  - Retain all action buttons, search controls, and filter dropdowns intact inside the right-hand column (`flex items-center gap-2 w-full sm:w-auto`).

## Standardized Typography & Font Hierarchy Rule

- **Single-Source Global Font Inheritance**:
  - Primary font (`Plus Jakarta Sans`) and Mono font tokens are configured globally in [`layout.tsx`](file:///c:/Eduprova_folder/EDUPROVA/apps/freelance-web/src/app/layout.tsx) and [`globals.css`](file:///c:/Eduprova_folder/EDUPROVA/apps/freelance-web/src/app/globals.css#L205-L281).
  - **Do not write ad-hoc font-family styles** (e.g. `style={{ fontFamily: '...' }}`). All components must inherit standard `font-sans` / `font-plus-jakarta`.
- **Standard Typography Utility Classes**:
  - Use pre-defined utility classes from [`globals.css`](file:///c:/Eduprova_folder/EDUPROVA/apps/freelance-web/src/app/globals.css#L205-L281) instead of hardcoded arbitrary font sizes:
    - **Display/Hero Headings**: `text-display-h1` (48px / 700 bold)
    - **Main Section Headings**: `text-heading-h2` (40px / 700 bold)
    - **Page Titles (H1)**: `text-heading-h3` (33px / 700 bold) or `text-2xl sm:text-3xl font-bold tracking-tight`
    - **Card & Grid Section Headings**: `text-heading-h4` (28px / 600) or `text-heading-h5` (23px / 600)
    - **Small Widget Headings**: `text-heading-h6` (19px / 600)
    - **Body Text**: `text-body-lg` (18px), `text-body-reg` (16px), `text-body-sm` (14px)
    - **Captions & Metadata**: `text-caption` (13px), `text-overline` (12px uppercase)



