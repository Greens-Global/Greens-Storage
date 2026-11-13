// Copies the browser libraries from node_modules into the theme, so updating one is:
//   npm install gsap@x.y.z --save-exact && npm run vendor
// The theme ships these copies (WordPress has no build step); versions are pinned in
// package.json and their ?ver= cache-buster comes from inc/setup.php.
import { copyFileSync, mkdirSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const vendor = join(root, 'theme/greens-storage/assets/vendor');

const files = [
    ['gsap/dist/gsap.min.js', 'gsap.min.js'],
    ['gsap/dist/ScrollTrigger.min.js', 'ScrollTrigger.min.js'],
    ['lenis/dist/lenis.min.js', 'lenis.min.js'],
    ['leaflet/dist/leaflet.js', 'leaflet/leaflet.js'],
    ['leaflet/dist/leaflet.css', 'leaflet/leaflet.css'],
    ...readdirSync(join(root, 'node_modules/leaflet/dist/images')).map((f) => [`leaflet/dist/images/${f}`, `leaflet/images/${f}`]),
];

for (const [from, to] of files) {
    const dest = join(vendor, to);
    mkdirSync(dirname(dest), { recursive: true });
    copyFileSync(join(root, 'node_modules', from), dest);
    console.log(`  ${from} → assets/vendor/${to}`);
}
console.log(`Copied ${files.length} files. Bump the version in inc/setup.php if a library changed.`);
