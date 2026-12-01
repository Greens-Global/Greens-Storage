<?php
// Theme supports, menus, and per-page styles and scripts.

add_action('after_setup_theme', function () {
    add_theme_support('title-tag');
    add_theme_support('post-thumbnails');
    add_theme_support('html5', ['search-form', 'gallery', 'caption', 'style', 'script']);
    register_nav_menus(['primary' => 'Main navigation']);
});

// Everything on the locations and storage-types archives fits on one page.
add_action('pre_get_posts', function (WP_Query $q) {
    if (!is_admin() && $q->is_main_query() && ($q->is_post_type_archive('location') || $q->is_post_type_archive('storage_type'))) {
        $q->set('posts_per_page', -1);
    }
});

// "Greens Storage · Self, RV & Boat Storage" on the home page, "Page · Greens Storage" elsewhere.
add_filter('document_title_separator', fn() => '·');
add_filter('document_title_parts', function ($parts) {
    if (is_front_page()) {
        return ['title' => 'Greens Storage', 'tagline' => 'Self, RV & Boat Storage'];
    }
    if (is_post_type_archive('location')) {
        $parts['title'] = 'Storage Locations';
    }
    if (is_singular('location')) {
        $parts['title'] = 'Greens Storage ' . get_the_title();
    }
    return $parts;
});

add_action('wp_head', function () {
    $desc = $GLOBALS['gs_description'] ?? 'Simple, fast and affordable self, RV and boat storage for home and business. Rent online in minutes, month to month.';
    echo '<meta name="description" content="' . esc_attr($desc) . "\">\n";
    echo '<meta name="theme-color" content="#f3f4ee">' . "\n";
    echo '<link rel="icon" type="image/svg+xml" href="' . esc_url(GS_URI . '/assets/img/favicon.svg') . "\">\n";
}, 1);

// Fonts are on Google; let the browser open the connection early.
add_filter('wp_resource_hints', function ($urls, $type) {
    if ($type === 'preconnect') {
        $urls[] = 'https://fonts.googleapis.com';
        $urls[] = ['href' => 'https://fonts.gstatic.com', 'crossorigin'];
        if (gs_cubby_on_page()) {
            $urls[] = 'https://cdn.cubbystorage.com';
            $urls[] = ['href' => 'https://api.cubbystorage.com', 'crossorigin'];
        }
    }
    return $urls;
}, 10, 2);

// Which page-specific bundle this request needs.
function gs_view(): string
{
    if (is_front_page()) return 'home';
    if (is_post_type_archive('location')) return 'locations';
    if (is_singular('location')) return 'facility';
    if (is_post_type_archive('storage_type')) return 'types';
    if (is_singular('storage_type')) return 'type';
    if (is_page('size-guide')) return 'size-guide';
    if (is_page('about')) return 'about';
    if (is_page('contact')) return 'contact';
    if (is_page(GS_CUBBY_CHECKOUT_SLUG)) return 'checkout';
    return 'page';
}

add_action('wp_enqueue_scripts', function () {
    $css = fn($name, $deps = ['gs-base']) => wp_enqueue_style("gs-{$name}", GS_URI . "/assets/css/{$name}.css", $deps, GS_VERSION);
    $js = fn($name, $deps = ['gs-app']) => wp_enqueue_script("gs-{$name}", GS_URI . "/assets/js/{$name}.js", $deps, GS_VERSION, true);
    $vendor = GS_URI . '/assets/vendor';

    // Inter for all text. Archivo is fetched only for the 11 letters in the logo
    // (&text= makes Google serve a tiny subset), so the brand mark is unchanged.
    wp_enqueue_style('gs-fonts', 'https://fonts.googleapis.com/css2?family=Inter:wght@400..900&display=swap', [], null);
    wp_enqueue_style('gs-logo-font', 'https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@100,600&text=GREENSTORAG&display=swap', [], null);
    wp_enqueue_style('gs-base', GS_URI . '/assets/css/base.css', ['gs-fonts'], GS_VERSION);
    foreach (['motion', 'header', 'footer', 'search', 'accordion', 'pages'] as $name) {
        $css($name);
    }

    wp_enqueue_script('gsap', "{$vendor}/gsap.min.js", [], '3.15.0', true);
    wp_enqueue_script('gsap-scrolltrigger', "{$vendor}/ScrollTrigger.min.js", ['gsap'], '3.15.0', true);
    wp_enqueue_script('gs-app', GS_URI . '/assets/js/app.js', ['gsap', 'gsap-scrolltrigger'], GS_VERSION, true);

    // What the search box, maps and links need on every page.
    wp_add_inline_script('gs-app', 'window.GS = ' . wp_json_encode([
        'locationsUrl' => home_url('/locations/'),
        'locations' => array_map(fn($l) => [
            'slug' => $l['slug'],
            'url' => $l['url'],
            'city' => $l['city'],
            'region' => $l['region'],
            'zip' => $l['zip'],
            'serves' => $l['serves'],
            'address' => $l['address'],
            'cityLine' => $l['cityLine'],
            'coords' => $l['coords'],
            'types' => $l['types'],
        ], gs_locations()),
        'icons' => [
            'arrowRight' => gs_icon('arrow-right', 16, 'go'),
            'mapPin' => gs_icon('map-pin', 16),
            'menu' => gs_icon('menu', 22),
            'x' => gs_icon('x', 22),
        ],
    ]) . ';', 'before');

    $map = function () use ($css, $js, $vendor) {
        wp_enqueue_style('leaflet', "{$vendor}/leaflet/leaflet.css", [], '1.9.4');
        $css('locations-map', ['gs-base', 'leaflet']);
        wp_enqueue_script('leaflet', "{$vendor}/leaflet/leaflet.js", [], '1.9.4', true);
        $js('map', ['gs-app', 'leaflet']);
    };
    $picker = function () use ($css, $js) {
        $css('size-picker');
        $js('size-picker');
    };

    switch (gs_view()) {
        case 'home':
            $css('home');
            // The map sits far down the home page, so Leaflet (~150 KB) is fetched by
            // assets/js/home.js only as that section nears the screen.
            $css('locations-map');
            $js('map');
            wp_add_inline_script('gs-map', 'window.GS.leaflet = ' . wp_json_encode([
                'css' => "{$vendor}/leaflet/leaflet.css?ver=1.9.4",
                'js' => "{$vendor}/leaflet/leaflet.js?ver=1.9.4",
            ]) . ';', 'before');
            $js('home', ['gs-app', 'gs-map']);
            break;
        case 'locations':
            $css('locations');
            $map();
            $js('locations', ['gs-app', 'gs-map']);
            break;
        case 'facility':
            $css('facility');
            $js('facility');
            break;
        case 'types':
        case 'type':
            $css('types');
            $js('types');
            break;
        case 'size-guide':
            $css('size-guide');
            $picker();
            break;
        case 'about':
            $css('about');
            $js('about');
            break;
        case 'contact':
            $css('contact');
            break;
    }

    if (gs_cubby_on_page()) {
        $css('cubby');
        // Cubby's rolling build, so no version. In <head> as Cubby asks; async so it never holds up the page.
        wp_enqueue_script('cubby', GS_CUBBY_SCRIPT, [], null, ['strategy' => 'async', 'in_footer' => false]);
    }

    // WordPress-specific additions load last so they can adjust the shared styles.
    wp_enqueue_style('gs-wp', GS_URI . '/assets/css/wp.css', ['gs-base'], GS_VERSION);
});

// Cubby reads its API key from its own script tag (document.currentScript.dataset.apiKey).
add_filter('wp_script_attributes', function (array $attributes) {
    if (($attributes['id'] ?? '') === 'cubby-js') {
        $attributes['data-api-key'] = gs_cubby_key();
    }
    return $attributes;
});

// The checkout is a step in renting, not a page to find in search results.
add_filter('wp_robots', fn(array $robots) => is_page(GS_CUBBY_CHECKOUT_SLUG) ? wp_robots_no_robots($robots) : $robots);

// Cubby's own links to a facility, and the old site's addresses, are /facility/<cubby id>.
add_action('template_redirect', function () {
    if (!is_404()) {
        return;
    }
    $location = gs_cubby_location_for_path((string) $GLOBALS['wp']->request, gs_locations());
    if ($location) {
        // Keep ?utm_… and friends: ads and map listings link to these addresses.
        // phpcs:ignore WordPress.Security.NonceVerification.Recommended -- read-only, passed through sanitized
        $query = urlencode_deep(map_deep(wp_unslash($_GET), 'sanitize_text_field'));
        wp_safe_redirect(add_query_arg($query, $location['url']), 301);
        exit;
    }
});

// Fetch the next page as soon as a visitor hovers or touches a link (WordPress's
// speculative loading). Its default waits for the click, but our page-change door already
// spends that time closing, so the next page is usually ready the moment it shuts.
add_filter('wp_speculation_rules_configuration', function ($config) {
    if (!is_array($config)) {
        return $config; // null means speculative loading is switched off: leave it off.
    }
    return array_merge($config, ['mode' => 'prefetch', 'eagerness' => 'moderate']);
});

// Customer-facing site: no admin toolbar for logged-in staff, it overlaps the header. Edit from /wp-admin.
add_filter('show_admin_bar', '__return_false');

// Keep the front end lean: no emoji script or block library CSS (the theme doesn't use blocks on its pages).
remove_action('wp_head', 'print_emoji_detection_script', 7);
remove_action('wp_print_styles', 'print_emoji_styles');
add_action('wp_enqueue_scripts', function () {
    if (gs_view() !== 'page') {
        wp_dequeue_style('wp-block-library');
        wp_dequeue_style('global-styles');
        wp_dequeue_style('classic-theme-styles');
    }
}, 100);
