<?php
// Everything templates need, read from WordPress and normalized. A location only
// needs the basics Cubby already has (city, address, phone, coordinates); everything
// else gets a sensible default, and every count or "California" in the copy is derived
// from the list, so adding a site (another California yard, or Texas) never means
// editing page text.

const GS_STATE_NAMES = [
    'AL' => 'Alabama', 'AK' => 'Alaska', 'AZ' => 'Arizona', 'AR' => 'Arkansas', 'CA' => 'California', 'CO' => 'Colorado',
    'CT' => 'Connecticut', 'DE' => 'Delaware', 'FL' => 'Florida', 'GA' => 'Georgia', 'HI' => 'Hawaii', 'ID' => 'Idaho',
    'IL' => 'Illinois', 'IN' => 'Indiana', 'IA' => 'Iowa', 'KS' => 'Kansas', 'KY' => 'Kentucky', 'LA' => 'Louisiana',
    'ME' => 'Maine', 'MD' => 'Maryland', 'MA' => 'Massachusetts', 'MI' => 'Michigan', 'MN' => 'Minnesota',
    'MS' => 'Mississippi', 'MO' => 'Missouri', 'MT' => 'Montana', 'NE' => 'Nebraska', 'NV' => 'Nevada',
    'NH' => 'New Hampshire', 'NJ' => 'New Jersey', 'NM' => 'New Mexico', 'NY' => 'New York', 'NC' => 'North Carolina',
    'ND' => 'North Dakota', 'OH' => 'Ohio', 'OK' => 'Oklahoma', 'OR' => 'Oregon', 'PA' => 'Pennsylvania',
    'RI' => 'Rhode Island', 'SC' => 'South Carolina', 'SD' => 'South Dakota', 'TN' => 'Tennessee', 'TX' => 'Texas',
    'UT' => 'Utah', 'VT' => 'Vermont', 'VA' => 'Virginia', 'WA' => 'Washington', 'WV' => 'West Virginia',
    'WI' => 'Wisconsin', 'WY' => 'Wyoming',
];

const GS_DEFAULT_OFFICE = [['Mon – Sat', '8:30 AM – 5:30 PM'], ['Sunday', 'Closed']];
const GS_DEFAULT_ACCESS = 'Daily 6:00 AM – 10:00 PM';

function gs_number_word(int $n): string
{
    $words = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
    return $words[$n] ?? (string) $n;
}

function gs_join_list(array $items): string
{
    $items = array_values($items);
    if (count($items) <= 1) {
        return implode('', $items);
    }
    return implode(', ', array_slice($items, 0, -1)) . ' and ' . end($items);
}

// One item per line in a textarea → array.
function gs_lines(?string $text): array
{
    return array_values(array_filter(array_map('trim', preg_split('/\R/', (string) $text))));
}

function gs_tel(string $phone): string
{
    return 'tel:' . preg_replace('/\D/', '', $phone);
}

// Image as the templates need it, from an attachment ID or a theme asset URL.
function gs_photo($src): ?array
{
    if (is_numeric($src)) {
        $id = (int) $src;
        $full = wp_get_attachment_image_url($id, 'full');
        if (!$full) {
            return null;
        }
        return [
            'id' => $id,
            'src' => $full,
            'large' => wp_get_attachment_image_url($id, 'large') ?: $full,
            'thumb' => wp_get_attachment_image_url($id, 'medium') ?: $full,
        ];
    }
    return $src ? ['id' => 0, 'src' => $src, 'large' => $src, 'thumb' => $src] : null;
}

function gs_placeholder_photo(): array
{
    return gs_photo(GS_URI . '/assets/img/placeholder-facility.svg');
}

function gs_brand(): array
{
    $phone = get_theme_mod('gs_phone', '(949) 546-0570');
    return [
        'name' => 'Greens Storage',
        'phone' => $phone,
        'phoneHref' => gs_tel($phone),
        'email' => get_theme_mod('gs_email', 'info@greensstorage.com'),
        'payUrl' => get_theme_mod('gs_pay_url', 'https://greensstorage.cubby.cc'),
        'founded' => (int) get_theme_mod('gs_founded', 2001),
        'parentSince' => (int) get_theme_mod('gs_parent_since', 1955),
    ];
}

function gs_fees(): array
{
    return gs_lines(get_theme_mod('gs_fees', implode("\n", [
        'Every lease is subject to a one-time $25 administration fee on move-in.',
        'Every customer must maintain active coverage for their unit, including vehicle storage.',
        'All self-storage customers must provide a management-approved lock prior to move-in.',
    ])));
}

function gs_normalize_location(WP_Post $p): array
{
    $m = fn($key) => get_post_meta($p->ID, 'gs_' . $key, true);
    $city = get_the_title($p);
    $city_line = (string) $m('city_line');
    // "Temecula, CA 92592" → state "CA", zip "92592"
    preg_match('/,\s*([A-Z]{2})\s+(\d{5})/', $city_line, $cm);
    $state = $cm[1] ?? 'CA';
    $state_name = GS_STATE_NAMES[$state] ?? $state;

    $photos = array_values(array_filter(array_map('gs_photo', (array) ($m('photos') ?: []))));
    $has_photos = (bool) $photos;
    if (!$has_photos) {
        $photos = [gs_placeholder_photo()];
    }
    $hero = gs_photo($m('hero')) ?: ($has_photos ? $photos[0] : null);

    $office = array_map(
        fn($line) => array_map('trim', array_pad(explode('|', $line, 2), 2, '')),
        gs_lines($m('office'))
    );
    $address = (string) $m('address');
    $rank = $m('hero_rank');

    return [
        'id' => $p->ID,
        'slug' => $p->post_name,
        'cubbyId' => gs_cubby_facility_id($p->post_name, (string) $m('cubby_facility')),
        'url' => get_permalink($p),
        'city' => $city,
        'state' => $state,
        'stateName' => $state_name,
        'region' => $m('region') ?: $state_name,
        'headline' => $m('headline') ?: "Self Storage in {$city}, {$state}",
        'address' => $address,
        'cityLine' => $city_line,
        'zip' => $cm[2] ?? '',
        'phone' => (string) $m('phone'),
        'office' => $office ?: GS_DEFAULT_OFFICE,
        'access' => $m('access') ?: GS_DEFAULT_ACCESS,
        'coords' => [(float) $m('lat'), (float) $m('lng')],
        'serves' => gs_lines($m('serves')) ?: [$city],
        'directions' => $m('directions') ?: "Find us at {$address}, {$city}.",
        'features' => gs_lines($m('features')),
        'services' => gs_lines($m('services')),
        'extras' => gs_lines($m('extras')),
        'types' => array_values((array) ($m('types') ?: [])),
        'heroRank' => $rank === '' ? 50 : (int) $rank,
        'photos' => $photos,
        'hero' => $hero,
    ];
}

function gs_locations(): array
{
    static $cache = null;
    if ($cache === null) {
        $posts = get_posts([
            'post_type' => 'location',
            'posts_per_page' => -1,
            'orderby' => ['menu_order' => 'ASC', 'title' => 'ASC'],
        ]);
        $cache = array_map('gs_normalize_location', $posts);
    }
    return $cache;
}

function gs_location(string $slug): ?array
{
    foreach (gs_locations() as $l) {
        if ($l['slug'] === $slug) {
            return $l;
        }
    }
    return null;
}

// Everything the copy needs to talk about the network of sites.
function gs_network(): array
{
    $locations = gs_locations();
    $states = array_values(array_unique(array_column($locations, 'stateName')));
    $regions = array_values(array_unique(array_column($locations, 'region')));
    $count = count($locations);
    $one_state = count($states) <= 1;
    $first = $states[0] ?? 'California';
    return [
        'count' => $count,
        'countWord' => gs_number_word($count),
        'CountWord' => ucfirst(gs_number_word($count)),
        'states' => $states,
        'oneState' => $one_state,
        // "California" or "California and Texas"
        'where' => gs_join_list($states),
        // "5 California locations" or "6 locations in 2 states"
        'eyebrow' => $one_state ? "{$count} {$first} locations" : "{$count} locations in " . count($states) . ' states',
        'statLabel' => $one_state ? "{$first} locations" : 'Locations in ' . count($states) . ' states',
        'regions' => gs_join_list($regions),
        'cities' => gs_join_list(array_column($locations, 'city')),
    ];
}

function gs_storage_types(): array
{
    static $cache = null;
    if ($cache === null) {
        $posts = get_posts([
            'post_type' => 'storage_type',
            'posts_per_page' => -1,
            'orderby' => ['menu_order' => 'ASC', 'title' => 'ASC'],
        ]);
        $cache = array_map(function (WP_Post $p) {
            $m = fn($key) => get_post_meta($p->ID, 'gs_' . $key, true);
            return [
                'id' => $p->ID,
                'slug' => $p->post_name,
                'url' => get_permalink($p),
                'name' => get_the_title($p),
                'icon' => $m('icon') ?: 'box',
                'short' => (string) $m('short'),
                'body' => (string) $m('body'),
                'points' => gs_lines($m('points')),
                'photo' => gs_photo(get_post_thumbnail_id($p) ?: null),
            ];
        }, $posts);
    }
    return $cache;
}

function gs_storage_type(string $slug): ?array
{
    foreach (gs_storage_types() as $t) {
        if ($t['slug'] === $slug) {
            return $t;
        }
    }
    return null;
}

function gs_locations_with_type(string $slug): array
{
    return array_values(array_filter(gs_locations(), fn($l) => in_array($slug, $l['types'], true)));
}

function gs_faqs(): array
{
    $posts = get_posts([
        'post_type' => 'faq',
        'posts_per_page' => -1,
        'orderby' => ['menu_order' => 'ASC', 'title' => 'ASC'],
    ]);
    return array_map(fn(WP_Post $p) => [get_the_title($p), (string) get_post_meta($p->ID, 'gs_answer', true)], $posts);
}

// Sizes shown in the picker. Only w/d (and parking) are required: gs_describe_unit
// fills in tier, comparison, what fits and stats. The copy below is from
// greensstorage.com and overrides the generated text. Live unit lists will come from
// Cubby later, so these stay in code rather than the admin.
function gs_sizes(): array
{
    $sizes = [
        [
            'w' => 5, 'd' => 5,
            'copy' => 'Compact yet powerful. Comparable to a walk-in closet and ideal for household clutter, seasonal items and small furniture.',
            'fits' => ['Small furniture or appliances', 'Office supplies & tax files', 'Garden tools & camping gear', 'Seasonal decor & offseason clothing'],
        ],
        [
            'w' => 5, 'd' => 10,
            'copy' => 'Our most versatile size. Comparable to a large shed, with room for a bedroom set and seasonal gear.',
            'fits' => ['Bed sets, dressers & side tables', 'Lawn mowers & snowboards', 'Art & musical instruments', 'Business files & inventory'],
        ],
        [
            'w' => 10, 'd' => 10,
            'copy' => 'Not too big, not too small. About half a standard garage, it easily takes the belongings of a one-bedroom home.',
            'fits' => ['Sofas, tables & mattress sets', 'Electronics & instruments', 'Bicycles, skis & garden tools', 'Office furniture'],
        ],
        [
            'w' => 10, 'd' => 15,
            'copy' => 'Roughly a spacious bedroom, sized for the contents of a two-bedroom home with appliances.',
            'fits' => ['Large household items', 'Washers, dryers & refrigerators', 'Outdoor gear', 'Business inventory & furnishings'],
        ],
        [
            'w' => 10, 'd' => 20,
            'copy' => 'Built for big transitions: between homes, staging a sale or a major renovation. Holds a three or four-bedroom house.',
            'fits' => ['Sectionals & dining sets', 'Pianos & televisions', 'Grills, bikes & small boats', 'Major appliances'],
        ],
        [
            'w' => 10, 'd' => 30,
            'copy' => 'Similar to a large garage. Room for a four or five-bedroom house and the hard-to-box things.',
            'fits' => ['Oversized furniture', 'Major appliances', 'Small boats & canoes', 'Pallets of business inventory'],
        ],
        // Vehicle space: rendered as an open, gated parking bay instead of a container.
        ['w' => 12, 'd' => 40, 'parking' => true],
    ];
    return array_map('gs_describe_unit', $sizes);
}

function gs_find_size(?string $id): ?array
{
    foreach (gs_sizes() as $s) {
        if ($s['id'] === $id) {
            return $s;
        }
    }
    return gs_parse_size($id);
}

function gs_highlights(): array
{
    return [
        ['icon' => 'ruler', 'title' => 'Many sizes', 'body' => 'From a 25 sq ft closet to 300+ sq ft garages, plus vehicle parking.'],
        ['icon' => 'key-round', 'title' => 'Automated gates', 'body' => 'Your own access code, 6 AM to 10 PM, 365 days a year.'],
        ['icon' => 'mouse-pointer-click', 'title' => 'Rent & pay online', 'body' => 'Touchless rentals, online bill pay and supplies.'],
        ['icon' => 'thermometer', 'title' => 'Drive-up & climate', 'body' => 'Ground-level doors or indoor units held at 55–80°.'],
        ['icon' => 'shield-check', 'title' => 'Serious security', 'body' => 'Cameras, motion sensors and alarmed units.'],
        ['icon' => 'calendar-days', 'title' => 'Month to month', 'body' => 'No long-term lease. 6 and 12-month terms available.'],
    ];
}

// Main navigation: the "Primary" menu if one is assigned, otherwise the standard pages.
function gs_nav(): array
{
    $locations = get_nav_menu_locations();
    if (!empty($locations['primary'])) {
        $items = wp_get_nav_menu_items($locations['primary']) ?: [];
        $top = array_filter($items, fn($i) => !(int) $i->menu_item_parent);
        if ($top) {
            return array_map(fn($i) => ['url' => $i->url, 'label' => $i->title], array_values($top));
        }
    }
    return [
        ['url' => home_url('/locations/'), 'label' => 'Locations'],
        ['url' => home_url('/storage-types/'), 'label' => 'Storage Types'],
        ['url' => home_url('/size-guide/'), 'label' => 'Size Guide'],
        ['url' => home_url('/faq/'), 'label' => 'FAQ'],
        ['url' => home_url('/about/'), 'label' => 'About'],
        ['url' => home_url('/contact/'), 'label' => 'Contact'],
    ];
}

// Matches city, ZIP, region or a served town, like the search box does in JS.
function gs_find_locations(string $query): array
{
    $q = strtolower(trim($query));
    if ($q === '') {
        return gs_locations();
    }
    return array_values(array_filter(gs_locations(), function ($l) use ($q) {
        if (str_starts_with($l['zip'], $q) || str_contains(strtolower($l['city']), $q) || str_contains(strtolower($l['region']), $q)) {
            return true;
        }
        foreach ($l['serves'] as $s) {
            if (str_contains(strtolower($s), $q)) {
                return true;
            }
        }
        return false;
    }));
}
