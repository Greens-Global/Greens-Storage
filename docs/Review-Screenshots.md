# Review Screenshots

How a change to the website is shown to Pranshu (or any reviewer) to check,
before it is built and again before it merges. Modeled on the Greens Nexus
style (Neil, 12/11/2026: "I like these screenshot styles").

## The style

- **A pair for every page that changed:** BEFORE (the live
  dev.greens-storage.pages.dev, which is the `dev` branch) and AFTER (the branch), the same
  page, the same window size, numbered in the file names
  (`1-home-before.png`, `2-home-after.png`, `3-home-phone-before.png`,
  `4-home-phone-after.png`).
- **Desktop and phone:** 1440 px wide and 390 px wide, both at
  `deviceScaleFactor: 2`. A public site is read on phones as much as on
  desktops, so both are shown unless the change cannot be seen on one.
- **The real site, never a mockup:** the real build in a real browser
  (`npm run build` then `npm run preview` for AFTER). Live Cubby prices are
  fine to show; unit counts never are, and a checkout is never completed
  (stop at the Pay button: the key is live).
- **Proposals too:** before anything is built, the plan goes out with this
  same pair, so a decision is made on pictures, not words.
- **Numbered marks:** each change gets a rounded outline with a faint tint
  and a numbered circle at its top-left corner. RED (`#dc2626`) on BEFORE
  marks what goes or changes; GREEN (`#16a34a`) on AFTER marks what took
  its place. The same number means the same change on both pictures where
  it can.
- **A key on every picture:** a white box with a colored border titled
  "BEFORE - what changes (red)" / "AFTER - what replaced it (green)" and one
  plain sentence per number, above the page.
- **Wait for the page to settle:** the roll-up door plays on every page
  load, so wait about 3 seconds before the shot.
- **Check them before sending:** look at every picture first; a mark that
  missed its target or a key that is cut off is fixed and shot again.
- Send them together, with one line saying red is before and green is after.

## How

Scripts live outside the repository (never committed). Use Playwright with
the installed Chrome (`chromium.launch({ channel: 'chrome' })`) if its own
Chromium is not downloaded. Then:

```js
const MARK = `
window.__mark = (els, n, color) => {
  els = els.filter(Boolean); if (!els.length) return false;
  const r = els.map((e) => e.getBoundingClientRect()).reduce((a, b) => ({ left: Math.min(a.left, b.left), top: Math.min(a.top, b.top), right: Math.max(a.right, b.right), bottom: Math.max(a.bottom, b.bottom) }));
  const pad = 4, box = document.createElement('div');
  Object.assign(box.style, { position: 'absolute', left: (r.left + scrollX - pad) + 'px', top: (r.top + scrollY - pad) + 'px', width: (r.right - r.left + 2 * pad) + 'px', height: (r.bottom - r.top + 2 * pad) + 'px',
    border: '3px solid ' + color, borderRadius: '8px', background: color + '14', zIndex: 99999, pointerEvents: 'none', boxSizing: 'border-box' });
  const tag = document.createElement('div'); tag.textContent = n;
  Object.assign(tag.style, { position: 'absolute', left: '-14px', top: '-14px', width: '26px', height: '26px', borderRadius: '13px', background: color, color: '#fff', font: '700 14px sans-serif', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 1px 4px rgba(0,0,0,.3)' });
  box.appendChild(tag); document.body.appendChild(box); return true;
};
window.__legend = (title, items, color) => {
  const d = document.createElement('div');
  Object.assign(d.style, { margin: '12px 24px 4px', padding: '12px 16px', border: '2px solid ' + color, borderRadius: '10px', background: '#fff', font: '13px/1.6 sans-serif', color: '#111' });
  d.innerHTML = '<div style="font-weight:700;font-size:15px;margin-bottom:4px;color:' + color + '">' + title + '</div>' + items.map((t, i) => '<div><span style="display:inline-flex;width:20px;height:20px;border-radius:10px;background:' + color + ';color:#fff;font-weight:700;font-size:12px;align-items:center;justify-content:center;margin-right:8px">' + (i + 1) + '</span>' + t + '</div>').join('');
  document.body.insertBefore(d, document.body.firstChild);
};`;
// after page.goto(...) and the ~3 second wait: await page.addScriptTag({ content: MARK });
// await page.evaluate(() => { __legend('AFTER - what replaced it (green)', ['...'], '#16a34a'); __mark([el], 1, '#16a34a'); });
// await page.screenshot({ path, fullPage: true });
```

These marks are for review pictures only. They never go into the site.
