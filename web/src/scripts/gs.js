// The one shared object for browser scripts. The page layout (src/layouts/Base.astro)
// prints window.GS with the list of locations and a few icons before any script runs;
// app.js adds helpers (GS.go, GS.scrollTo, GS.inView) to the same object.
export const GS = (window.GS = window.GS || {})
