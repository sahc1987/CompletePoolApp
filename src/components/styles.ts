// Shared Tailwind class strings so every form/table/card looks the same
// across the app. Plain constants (no "use client") so both server and
// client components can import them.
//
// Shape language: 8px corners (`rounded-lg`) on fields, buttons and panels,
// flat fills, and a 1px edge doing the work a soft shadow used to. Pills are
// kept for status chips only, so "this is a state" and "this is a control"
// never look alike.

// `border-field` (3.39:1) instead of a near-invisible hairline: a field's
// edge has to be findable outdoors, not just implied.
export const inputClass =
  "w-full rounded-lg border border-field bg-white px-4 py-3.5 text-ink outline-none transition placeholder:text-faint hover:border-teal-700 focus:border-teal-700 focus:bg-teal-300/10 focus:ring-1 focus:ring-teal-700 disabled:cursor-not-allowed disabled:bg-surface disabled:text-faint";

// Selects reuse the input look plus a custom chevron (see .form-select).
export const selectClass = `${inputClass} form-select cursor-pointer`;

// Labels: bold and dark navy, sitting above the field.
export const labelClass = "mb-2 block text-[15px] font-bold text-navy-900";

// Solid teal = the primary call-to-action. White on teal-700 is 5.36:1.
export const btnPrimary =
  "inline-flex items-center justify-center gap-2 rounded-lg bg-teal-700 px-5 py-2.5 font-semibold text-white transition hover:bg-teal-800 active:bg-teal-900 disabled:cursor-not-allowed disabled:opacity-60";

// Solid royal blue = a primary in-app action (save, schedule, etc.).
export const btnBlue =
  "inline-flex items-center justify-center gap-2 rounded-lg bg-navy-700 px-5 py-2.5 font-semibold text-white transition hover:bg-navy-900 disabled:cursor-not-allowed disabled:opacity-60";

export const btnGhost =
  "inline-flex items-center justify-center gap-2 rounded-lg border border-field/60 bg-white px-5 py-2.5 font-semibold text-ink transition hover:border-field hover:bg-chrome-100 disabled:cursor-not-allowed disabled:opacity-60";

export const btnDanger =
  "inline-flex items-center justify-center gap-2 rounded-lg border border-danger/40 bg-white px-4 py-1.5 text-sm font-semibold text-danger transition hover:bg-danger/10 disabled:cursor-not-allowed disabled:opacity-60";

export const card = "rounded-lg border border-line bg-white p-6 shadow-card";
