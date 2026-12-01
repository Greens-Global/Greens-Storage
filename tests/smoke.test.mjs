// End-to-end smoke tests against a running site: every page renders without PHP errors,
// the Greens Storage Core plugin is wired up, and the security hardening is in place.
//
//   npm run wp           # in one terminal (or any URL via BASE_URL)
//   npm test             # in another
//
// The contact rate-limit test sends several junk messages and leaves this machine
// rate-limited for 10 minutes, so it only runs in CI or with SMOKE_RATE_LIMIT=1.
import { test } from 'node:test';
import assert from 'node:assert/strict';

const BASE = (process.env.BASE_URL || 'http://localhost:8080').replace(/\/$/, '');
const PHP_ERROR = /(Fatal error|Parse error|Warning|Notice|Deprecated)<\/b>:|There has been a critical error/;

// Always reads the whole body: Node's fetch trips over PHP's dev server closing a
// connection while an unread body is still pending.
async function get(pathOrUrl, init = {}) {
    const res = await fetch(pathOrUrl.startsWith('http') ? pathOrUrl : BASE + pathOrUrl, { redirect: 'manual', ...init });
    return { status: res.status, headers: res.headers, body: await res.text() };
}

async function page(path, status = 200) {
    const res = await get(path);
    assert.equal(res.status, status, `${path} returned ${res.status}`);
    assert.doesNotMatch(res.body, PHP_ERROR, `${path} shows a PHP error`);
    return res.body;
}

const links = (html, pattern) => [...new Set([...html.matchAll(pattern)].map((m) => m[1]))];
// Post-type archives also link their RSS feed, e.g. /locations/feed/.
const slugsIn = (html, base) => links(html, new RegExp(`href="[^"]*/${base}/([a-z0-9-]+)/"`, 'g')).filter((s) => s !== 'feed');

test('main pages render', async (t) => {
    for (const path of ['/', '/locations/', '/storage-types/', '/size-guide/', '/faq/', '/about/', '/contact/', '/checkout/']) {
        await t.test(path, async () => {
            const html = await page(path);
            assert.match(html, /<title>[^<]+<\/title>/);
            assert.match(html, /<main/);
        });
    }
});

// The home page was shortened from about 11 screens to about 6. Everything a visitor
// needs must still be on it, without the scroll-locked storage types row.
test('home page keeps every block in its shorter layout', async () => {
    const html = await page('/');
    const count = (pattern) => (html.match(pattern) ?? []).length;

    assert.match(html, /<form class="search lg" role="search"/, 'location search');
    assert.equal(count(/<strong data-count=/g), 4, 'four stats under the hero');
    assert.ok(count(/class="type-card"/g) >= 5, 'storage types');
    assert.ok(count(/class="loc-row"/g) >= 5, 'locations beside the map');
    assert.match(html, /data-map/, 'locations map');
    assert.equal(count(/class="step"/g), 3, 'how it works');
    assert.ok(html.indexOf('data-steps') < html.indexOf('data-locs'), 'how it works sits above the locations');
    assert.ok(count(/class="why-item"/g) >= 3, 'why Greens');
    // Questions are on the FAQ page only; the header still links to it.
    assert.equal(count(/class="acc-item/g), 0, 'no FAQs on the home page');
    assert.match(html, /href="[^"]*\/faq\/"/, 'link to the FAQ page');

    // The hero is one still mosaic of every facility, not a rotating slideshow.
    assert.equal(count(/class="hero-tile"/g), 5, 'a mosaic tile for each of the five facilities');
    assert.doesNotMatch(html, /hero-slide|role="tablist"/, 'no slideshow or its tabs');

    // The interactive size picker is on the size guide page only; the home page links to it.
    assert.doesNotMatch(html, /data-size-picker=|size-picker\.(js|css)/, 'no size picker or its files on the home page');
    assert.match(html, /class="btn ghost">Not sure what size\?/, 'button to the size guide');
    assert.match(await page('/size-guide/'), /data-size-picker=/, 'size picker on the size guide');

    assert.doesNotMatch(html, /data-types-pin/, 'storage types no longer lock the scroll');
    assert.doesNotMatch(html, /class="marquee"/, 'decorative text strip is gone');
});

test('unknown pages are a 404 with the theme', async () => {
    const html = await page('/no-such-page-here/', 404);
    assert.match(html, /<header/);
});

test('every location page renders', async (t) => {
    const slugs = slugsIn(await page('/locations/'), 'locations');
    assert.ok(slugs.length >= 5, `expected at least 5 locations, found ${slugs.length}`);
    for (const slug of slugs) {
        await t.test(slug, async () => {
            const html = await page(`/locations/${slug}/`);
            assert.match(html, /Check availability/);
            // Hours and "At this facility" sit in the page's first section, not one of their own.
            const hero = html.slice(html.indexOf('class="fac-hero'), html.indexOf('id="units"'));
            assert.match(hero, /class="[^"]*\bhours-card\b/, "hours beside the photos");
            assert.match(hero, /At this facility/, 'what is on site, in the first section');
            assert.doesNotMatch(html, /class="section fac-info"/, 'no separate hours/facility section');
        });
    }
});

// Cubby (live units, prices and checkout) is on once an API key is saved in the Customizer.
// CI runs once without a key and once with a placeholder; locally it follows your site.
test('Cubby', async (t) => {
    const cubbyScript = /<script[^>]+src="https:\/\/cdn\.cubbystorage\.com\/components\/latest"[^>]*>/;
    const location = await page('/locations/escondido/');
    const checkout = await page('/checkout/');
    const script = location.match(cubbyScript)?.[0];

    await t.test("Cubby's /facility/<id> addresses go to the location page", async () => {
        const res = await get('/facility/greens-storage-escondido');
        assert.equal(res.status, 301);
        assert.match(res.headers.get('location'), /\/locations\/escondido\/$/);
        assert.equal((await get('/facility/greens-storage-nowhere')).status, 404);
        // Campaign tags on old links survive the redirect.
        const tagged = await get('/facility/greens-storage-escondido?utm_source=maps&utm_campaign=a%20b');
        assert.match(tagged.headers.get('location'), /\/locations\/escondido\/\?utm_source=maps&utm_campaign=a(%20|\+)b$/);
    });
    await t.test('the checkout page is kept out of search results', () => {
        assert.match(checkout, /<meta name='robots' content='[^']*noindex/);
    });

    if (!script) {
        await t.test('without a key: static size cards and no Cubby script', () => {
            assert.match(location, /class="unit-grid"/);
            assert.doesNotMatch(location + checkout, /<cubby-|cubbystorage\.com\/components/);
            assert.match(checkout, /Online rental isn't switched on yet/);
        });
        return;
    }
    await t.test('with a key: the script carries it and loads without blocking the page', () => {
        assert.match(script, /data-api-key="[A-Za-z0-9_-]{16,64}"/);
        assert.match(script, /\basync\b/);
        assert.match(checkout, cubbyScript);
    });
    await t.test('with a key: live units on the location page, checkout on its own page', () => {
        assert.match(location, /<cubby-facility facility="greens-storage-escondido" layout="list">/);
        assert.doesNotMatch(location, /class="unit-grid"/);
        assert.match(checkout, /<cubby-checkout>/);
    });
    await t.test('with a key: pages without a component do not load the script', async () => {
        assert.doesNotMatch(await page('/'), /cubbystorage/);
        assert.doesNotMatch(await page('/locations/'), /cubbystorage/);
    });
});

test('every storage type page renders', async (t) => {
    const slugs = slugsIn(await page('/storage-types/'), 'storage-types');
    assert.ok(slugs.length >= 5, `expected at least 5 storage types, found ${slugs.length}`);
    for (const slug of slugs) {
        await t.test(slug, () => page(`/storage-types/${slug}/`));
    }
});

test('size guide accepts any size from the URL', async () => {
    // 10x40 isn't a standard size: it is added to the picker data and selected.
    const html = await page('/size-guide/?size=10x40');
    assert.match(html, /&quot;id&quot;:&quot;10x40&quot;/);
    assert.match(html, /&quot;initial&quot;:&quot;10x40&quot;/);
});

test('stylesheets and scripts on the home page all load', async () => {
    const html = await page('/');
    // WordPress prints stylesheet links with single quotes and scripts with double.
    const assets = links(html, /(?:href|src)=["'](https?:\/\/[^"']+\.(?:css|js)(?:\?[^"']*)?)["']/g)
        .map((url) => url.replaceAll('&#038;', '&'))
        .filter((url) => url.startsWith(BASE));
    assert.ok(assets.length > 5, 'expected theme assets on the home page');
    for (const url of assets) {
        const res = await get(url);
        assert.equal(res.status, 200, `${url} returned ${res.status}`);
    }
});

test('plugin assets are served from the plugin folder', async () => {
    const res = await get('/wp-content/plugins/greens-storage-core/assets/js/admin-fields.js');
    assert.equal(res.status, 200);
});

test('security headers are sent', async () => {
    const res = await get('/');
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(res.headers.get('x-frame-options'), 'SAMEORIGIN');
    assert.equal(res.headers.get('referrer-policy'), 'strict-origin-when-cross-origin');
    assert.match(res.headers.get('permissions-policy') ?? '', /geolocation=\(self\)/);
    assert.equal(res.headers.get('x-pingback'), null);
    assert.doesNotMatch(res.body, /name="generator"/);
});

test('XML-RPC is refused', async () => {
    const res = await get('/xmlrpc.php', { method: 'POST', body: '<?xml version="1.0"?><methodCall><methodName>system.listMethods</methodName></methodCall>' });
    assert.equal(res.status, 403);
});

test('usernames are not exposed', async (t) => {
    await t.test('REST users endpoint needs a login', async () => {
        assert.equal((await get('/wp-json/wp/v2/users')).status, 401);
        assert.equal((await get('/?rest_route=/wp/v2/users/1')).status, 401);
        // REST routes match case-insensitively.
        assert.equal((await get('/wp-json/wp/v2/USERS')).status, 401);
        assert.equal((await get('/?rest_route=/wp/v2/Users/1')).status, 401);
    });
    await t.test('?author=1 goes home instead of to /author/<name>/', async () => {
        const res = await get('/?author=1');
        assert.equal(res.status, 301);
        assert.doesNotMatch(res.headers.get('location') ?? '', /\/author\//);
    });
    await t.test('no users sitemap', async () => {
        assert.doesNotMatch(await page('/wp-sitemap.xml'), /wp-sitemap-users/);
    });
});

test('login errors do not say whether the username exists', async () => {
    const res = await get('/wp-login.php', {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded', cookie: 'wordpress_test_cookie=WP%20Cookie%20check' },
        body: new URLSearchParams({ log: `nobody-${Date.now()}`, pwd: 'wrong', testcookie: '1' }),
    });
    assert.match(res.body, /The username or password is incorrect/);
    assert.doesNotMatch(res.body, /is not registered/);
});

async function contactNonce() {
    const html = await page('/contact/');
    const nonce = html.match(/name="gs_contact_nonce" value="([^"]+)"/)?.[1];
    assert.ok(nonce, 'contact form has a nonce');
    return nonce;
}

const postContact = (fields) => get('/wp-admin/admin-post.php', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ action: 'gs_contact', ...fields }),
});

test('contact form', async (t) => {
    await t.test('"Check availability" links prefill the form', async () => {
        const html = await page('/contact/?facility=Escondido&unit=10x10');
        assert.match(html, /<option value="Escondido" selected/);
        assert.match(html, /check availability for a 10×10 unit at Greens Storage Escondido/);
    });
    await t.test('an unknown facility is ignored', async () => {
        assert.doesNotMatch(await page('/contact/?facility=Nowhere'), /value="Nowhere"/);
    });
    await t.test('a post without a valid nonce is rejected', async () => {
        const res = await postContact({ gs_contact_nonce: 'forged', name: 'A', email: 'a@example.com', message: 'hi' });
        assert.equal(res.status, 302);
        assert.match(res.headers.get('location'), /sent=0/);
    });
    await t.test('a field posted as an array is rejected, not a server error', async () => {
        const body = new URLSearchParams({ action: 'gs_contact', gs_contact_nonce: await contactNonce(), name: 'A', message: 'hi' });
        body.append('email[]', 'x');
        const res = await get('/wp-admin/admin-post.php', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body });
        assert.equal(res.status, 302);
        assert.match(res.headers.get('location'), /sent=0/);
    });
});

test('contact form is rate limited', { skip: !process.env.CI && !process.env.SMOKE_RATE_LIMIT && 'set SMOKE_RATE_LIMIT=1 (leaves this IP limited for 10 min)' }, async () => {
    const nonce = await contactNonce();
    const results = [];
    for (let i = 0; i < 6; i++) {
        // An invalid email, so nothing is ever mailed.
        const res = await postContact({ gs_contact_nonce: nonce, name: 'Smoke test', email: 'not-an-email', message: 'rate limit check' });
        results.push(new URL(res.headers.get('location')).searchParams.get('sent'));
    }
    // Earlier contact tests count toward the same allowance, so the limit can kick in
    // before the sixth post; what matters is that it does, and nothing is ever sent.
    assert.equal(results.at(-1), '2', `results: ${results}`);
    assert.ok(results.every((r) => r === '0' || r === '2'), `results: ${results}`);
    assert.match(await page('/contact/?sent=2'), /sent several messages in a short time/);
});
