<?php
// Starter content: the five facilities, storage types, FAQs and pages from the
// current greensstorage.com (Oct 2026), with photos imported into the media library.
// Run from Tools → Greens Storage, or `wp greens seed`. Skips anything that exists.

defined('ABSPATH') || exit;

function gs_seed_data(): array
{
    $f = fn($file) => "facilities/{$file}";
    $h = fn($file) => "hero/{$file}";

    return [
        'types' => [
            [
                'slug' => 'climate-controlled', 'name' => 'Climate-Controlled', 'icon' => 'thermometer', 'photo' => $f('valley-center-02.webp'),
                'short' => 'Indoor units held between 55° and 80° all year.',
                'body' => 'Climate-controlled storage adds an extra level of protection for items that can be affected by heat, cold or moisture. Indoor units help regulate temperature and humidity year-round.',
                'points' => ['Protection for sensitive items', 'Indoor storage environment', 'Year-round solution', 'Clean and secure'],
            ],
            [
                'slug' => 'drive-up', 'name' => 'Drive-Up Units', 'icon' => 'truck', 'photo' => $f('valley-center-main.webp'),
                'short' => 'Park right at your door. Load, lock, leave.',
                'body' => 'Drive-up storage gives you direct vehicle access. These ground-level exterior units let you park directly in front of your unit, so loading and unloading is fast.',
                'points' => ['Ground-level access', 'Park at your door', 'Roll-up doors', 'Ideal for heavy items'],
            ],
            [
                'slug' => 'rv-boat', 'name' => 'RV & Boat Storage', 'icon' => 'caravan', 'photo' => $f('temecula-main.webp'),
                'short' => 'Covered, enclosed and open spaces for big toys.',
                'body' => 'RV and boat storage is a practical way to keep larger vehicles when they are not in use, and keep them out of HOA-restricted driveways. Covers RVs, boats, trailers and cars.',
                'points' => ['Space for larger vehicles', 'Covered & enclosed options', 'No more HOA parking issues', 'Secure, gated lots'],
            ],
            [
                'slug' => 'commercial', 'name' => 'Commercial Storage', 'icon' => 'building-2', 'photo' => $f('temecula-02.webp'),
                'short' => 'Flexible space without a warehouse lease.',
                'body' => 'Commercial storage gives businesses a reliable, flexible way to manage space without the cost of long-term warehouse leases. Store inventory, documents, tools and equipment.',
                'points' => ['Flexible space for business', 'Convenient access', 'Cost-effective alternative', 'Simple account management'],
            ],
            [
                'slug' => 'alarmed-units', 'name' => 'Alarmed Units', 'icon' => 'bell-ring', 'photo' => $f('escondido-05.webp'),
                'short' => 'Every door armed the moment you lock it.',
                'body' => 'Alarmed units add an extra layer of security. Each unit has its own alarm connected to the facility; it arms when the door closes and the unit is locked.',
                'points' => ['Individual door alarms', 'Arms automatically on lock', 'High-value items', 'Business inventory'],
            ],
            [
                'slug' => '24-hour-access', 'name' => '24-Hour Access', 'icon' => 'clock', 'photo' => $f('escondido-01.webp'),
                'short' => 'Round-the-clock access, upon approval.',
                'body' => 'For small business owners, contractors and anyone with an unpredictable schedule, 24/7 access is available once you complete a simple approval process.',
                'points' => ['Simple approval process', 'Built for contractors', 'Retrieve items any time', 'Personal access code'],
            ],
            [
                'slug' => 'business-center', 'name' => 'Business Center', 'icon' => 'briefcase', 'photo' => $f('escondido-04.webp'),
                'short' => 'On-site resources for everyday business.',
                'body' => 'A designated area inside the facility with tools and services that support everyday business needs, right next to your inventory.',
                'points' => ['Designated business area', 'Tools and services on site', 'Next to your inventory', 'At our Escondido facility'],
            ],
            [
                'slug' => 'video-surveillance', 'name' => 'Video Surveillance', 'icon' => 'cctv', 'photo' => $f('security.jpg'),
                'short' => 'Cameras on every entrance, exit and hallway.',
                'body' => 'Video surveillance runs across the entire property, covering entrances, exits, loading docks, hallways and offices to support overall security.',
                'points' => ['Property-wide coverage', 'Entrances & loading docks', 'Motion sensors', 'Monitored around the clock'],
            ],
        ],
        'locations' => [
            [
                'slug' => 'escondido', 'city' => 'Escondido', 'hero_rank' => 1,
                'region' => 'San Diego County',
                'headline' => 'Premium RV, Boat & Self Storage in Escondido',
                'address' => '25260 North Centre City Parkway',
                'city_line' => 'Escondido, CA 92026',
                'phone' => '(760) 993-5550',
                'office' => ['Mon – Sat | 8:30 AM – 5:30 PM', 'Sunday | Closed'],
                'access' => 'Daily 6:00 AM – 10:00 PM',
                'lat' => 33.178, 'lng' => -117.098,
                'serves' => ['Escondido', 'San Marcos', 'Vista', 'Valley Center'],
                'directions' => 'At Jesmond Dene Rd and Centre City Pkwy, with CA-78 to the east and I-15 to the west.',
                'features' => ['24 Hour Access', 'Online Payments', 'Drive-Up Access', 'Climate Control', 'Code Gate Entry', 'RV, Car & Boat Parking', 'Covered Parking', 'Power Access', 'Se Habla Español'],
                'services' => ['Air compressor station', 'Vacuum station', 'Propane filling station', 'Water fill station', 'EV charging'],
                'extras' => ['Video monitoring', 'Unit alarm options', 'On-site management', 'Business center', 'Commercial storage'],
                'types' => ['24-hour-access', 'alarmed-units', 'business-center', 'climate-controlled', 'commercial', 'drive-up', 'rv-boat', 'video-surveillance'],
                'hero' => $h('escondido.webp'),
                'photos' => [$h('escondido.webp'), $f('escondido-main.webp'), $f('escondido-04.webp'), $f('escondido-05.webp'), $f('escondido-03.webp')],
            ],
            [
                'slug' => 'valley-center', 'city' => 'Valley Center', 'hero_rank' => 2,
                'region' => 'San Diego County',
                'headline' => 'Storage Units & RV Storage in Valley Center',
                'address' => '28407 Lizard Rocks Road',
                'city_line' => 'Valley Center, CA 92082',
                'phone' => '(760) 749-2000',
                'office' => ['Mon – Sat | 8:30 AM – 5:30 PM', 'Sunday | Closed'],
                'access' => 'Daily 6:00 AM – 10:00 PM',
                'lat' => 33.232, 'lng' => -117.035,
                'serves' => ['Valley Center', 'Escondido', 'Bonsall', 'Pauma Valley', 'San Marcos'],
                'directions' => 'Every unit is alarmed, every entrance is gated, and cameras monitor the property around the clock.',
                'features' => ['Drive-Up Access', 'Online Payments', 'RV, Car & Boat Parking', 'Rental Truck', '24 Hr Video Surveillance', 'On-site Manager', 'Elevator', 'Boxes & Packing Supplies', 'Se Habla Español'],
                'services' => ['Enclosed RV units', 'Indoor vehicle storage', '12 ft and 14 ft tall doors', 'Air and water station', 'Mailbox services', 'Delivery acceptance'],
                'extras' => ['Alarmed units', 'Interior hallway units', 'Fire sprinklers and detection', 'ADA accessible units', 'Solar powered facility'],
                'types' => ['alarmed-units', 'commercial', 'drive-up', 'rv-boat', 'video-surveillance'],
                'hero' => $h('valley-center.webp'),
                'photos' => [$h('valley-center.webp'), $f('valley-center-main.webp'), $f('valley-center-02.webp')],
            ],
            [
                'slug' => 'temecula', 'city' => 'Temecula', 'hero_rank' => 4,
                'region' => 'Riverside County',
                'headline' => 'RV, Boat & Self Storage in Temecula',
                'address' => '47355 Rainbow Canyon Road',
                'city_line' => 'Temecula, CA 92592',
                'phone' => '(951) 693-2343',
                'office' => ['Mon – Sat | 8:30 AM – 5:30 PM', 'Sunday | Closed'],
                'access' => 'Daily 6:00 AM – 10:00 PM',
                'lat' => 33.468, 'lng' => -117.125,
                'serves' => ['Temecula', 'Murrieta'],
                'directions' => 'Our very first location, open since 2001 on Rainbow Canyon Road in Temecula.',
                'features' => ['Drive-Up Access', 'Online Payments', 'RV, Car & Boat Parking', 'Rental Truck', '24 Hr Video Surveillance', 'On-site Manager', 'Secure Facility', 'Gated Entry', 'Se Habla Español'],
                'services' => ['Touchless online move-ins', 'Truck rental', 'Moving supplies'],
                'extras' => ['Month-to-month leases', 'Clean, bright, professionally maintained', 'Household, business and vehicle storage'],
                'types' => ['commercial', 'drive-up', 'rv-boat', 'video-surveillance'],
                'hero' => $h('temecula.webp'),
                'photos' => [$f('temecula-main.webp'), $f('temecula-01.webp'), $f('temecula-02.webp')],
            ],
            [
                'slug' => 'murrieta', 'city' => 'Murrieta', 'hero_rank' => 3,
                'region' => 'Riverside County',
                'headline' => 'RV, Boat & Self Storage in Murrieta',
                'address' => '25698 Adams Avenue',
                'city_line' => 'Murrieta, CA 92562',
                'phone' => '(951) 698-8577',
                'office' => ['Mon – Fri | 8:30 AM – 5:30 PM', 'Saturday | 8:30 AM – 4:00 PM', 'Sunday | Closed'],
                'access' => 'Daily 6:00 AM – 10:00 PM',
                'lat' => 33.567, 'lng' => -117.205,
                'serves' => ['Murrieta', 'Wildomar', 'Temecula'],
                'directions' => 'Near Interstate 215 and Murrieta Hot Springs Road, close to Town Square Park.',
                'features' => ['Drive-Up Access', 'Online Payments', 'RV, Car & Boat Parking', 'Rental Truck', '24 Hr Video Surveillance', 'On-site Manager', 'Secure Facility', 'Gated Entry', 'Se Habla Español'],
                'services' => ['Touchless online move-ins', 'Truck rental', 'Moving supplies'],
                'extras' => ['Month-to-month leases', 'Clean, bright, professionally maintained', 'Household, business and vehicle storage'],
                'types' => ['commercial', 'drive-up', 'rv-boat', 'video-surveillance'],
                'hero' => $h('murrieta.webp'),
                'photos' => [$h('murrieta.webp'), $f('murrieta-01.webp'), $f('murrieta-02.webp')],
            ],
            [
                'slug' => 'fairfield', 'city' => 'Fairfield', 'hero_rank' => 5,
                'region' => 'Solano County',
                'headline' => 'RV, Boat & Self Storage in Fairfield',
                'address' => '5044 Peabody Road',
                'city_line' => 'Fairfield, CA 94533',
                'phone' => '(707) 378-6500',
                'office' => ['Mon – Sat | 8:30 AM – 5:30 PM', 'Sunday | Closed'],
                'access' => 'Daily 6:00 AM – 10:00 PM',
                'lat' => 38.3, 'lng' => -121.97,
                'serves' => ['Fairfield', 'Vacaville', 'Elmira', 'Travis AFB'],
                'directions' => 'About ten minutes from downtown Vacaville via Peabody Road, roughly 3 miles north of Travis Air Force Base. Formerly Sun-Ray RV & Boat Storage, now under new ownership.',
                'features' => ['Drive-Up Access', 'Online Payments', 'RV, Car & Boat Parking', 'Gated Entry', '24 Hr Video Surveillance', 'Ground Floor', 'Secure Facility', 'Month-to-Month Lease', 'Se Habla Español'],
                'services' => ['Outdoor RV, boat and car parking', 'Storage containers', 'Coded gate access'],
                'extras' => ['On-site management', 'Flexible month-to-month leases', 'Weather-protected container space'],
                'types' => ['drive-up', 'rv-boat', 'video-surveillance'],
                'hero' => $h('fairfield.webp'),
                'photos' => [$f('fairfield-main.webp'), $f('fairfield-02.webp')],
            ],
        ],
        'faqs' => [
            ['When can I move in?', 'If a space that meets your needs is available, you can move in any time during office hours, Monday through Saturday, 8:30 AM to 5:30 PM. Touchless online rentals are available at most locations.'],
            ['How much notice do I need to give before moving out?', 'We require a 10-day notice before you move out.'],
            ['What documents do I need to rent?', 'A government-issued ID such as a driver\'s license, state ID or passport.'],
            ['Do I need to sign a long-term lease?', 'No. Leases are month to month. We also offer 6-month and one-year terms.'],
            ['Does someone need to be in the office to let me through the gate?', 'No. When you sign, you get your own security access code that works from 6 AM to 10 PM, 365 days a year.'],
            ['What forms of payment do you accept?', 'Checks, money orders, Visa, American Express, Discover and Mastercard. Cash is accepted in person only.'],
            ['Do you sell boxes and storage supplies?', 'Yes. We sell moving supplies in our offices.'],
            ['How do I know what size I need?', 'Use our interactive size guide, or call any location and our team will help you pick.'],
            ['Can I stop by to see the facility?', 'Yes, any time during business hours, 8:30 AM to 5:30 PM Monday through Saturday. Call ahead to check size availability.'],
            ['Do I need to bring my own lock?', 'You need a lock that meets our specifications. If you don\'t have one, locks are available for purchase at the office.'],
            ['Is there anything I can\'t store?', 'Liquids, explosives, flammable liquids, toxic materials, perishables, firearms and ammunition. Contact us about any specific item.'],
            ['Are there other costs?', 'Each tenant must keep active coverage for their unit. Our protection plans are $14 or $25 per month depending on coverage. You also need a compatible lock.'],
            ['Are there one-time fees?', 'Yes, a one-time $25 administration fee on move-in.'],
        ],
        // Pages whose layout comes from page-<slug>.php; the about photo is the page's featured image.
        'pages' => [
            ['slug' => 'size-guide', 'title' => 'Size Guide'],
            ['slug' => 'faq', 'title' => 'FAQ'],
            ['slug' => 'about', 'title' => 'About Us', 'photo' => $h('escondido.webp')],
            ['slug' => 'contact', 'title' => 'Contact'],
            // Where Cubby sends renters; the slug must match the storefront's checkout path.
            ['slug' => 'checkout', 'title' => 'Checkout'],
        ],
    ];
}

// Imports a file from seed/img once; later calls return the same attachment.
function gs_seed_image(string $rel): int
{
    static $done = [];
    if (isset($done[$rel])) {
        return $done[$rel];
    }
    $existing = get_posts(['post_type' => 'attachment', 'post_status' => 'inherit', 'meta_key' => '_gs_seed_src', 'meta_value' => $rel, 'fields' => 'ids', 'numberposts' => 1]);
    if ($existing) {
        return $done[$rel] = (int) $existing[0];
    }

    require_once ABSPATH . 'wp-admin/includes/file.php';
    require_once ABSPATH . 'wp-admin/includes/media.php';
    require_once ABSPATH . 'wp-admin/includes/image.php';

    $src = GSC_DIR . '/seed/img/' . $rel;
    $tmp = wp_tempnam(basename($src));
    copy($src, $tmp);
    $id = media_handle_sideload(['name' => basename($src), 'tmp_name' => $tmp], 0);
    if (is_wp_error($id)) {
        @unlink($tmp);
        return $done[$rel] = 0;
    }
    update_post_meta($id, '_gs_seed_src', $rel);
    return $done[$rel] = (int) $id;
}

function gs_seed_post(string $type, string $slug, string $title, int $order): ?int
{
    if (get_page_by_path($slug, OBJECT, $type)) {
        return null;
    }
    return (int) wp_insert_post([
        'post_type' => $type,
        'post_status' => 'publish',
        'post_name' => $slug,
        'post_title' => $title,
        'menu_order' => $order,
    ]);
}

/** Returns a count of what was created, keyed by kind. */
function gs_seed(): array
{
    $data = gs_seed_data();
    $made = ['storage types' => 0, 'locations' => 0, 'FAQs' => 0, 'pages' => 0];

    foreach ($data['types'] as $i => $t) {
        $id = gs_seed_post('storage_type', $t['slug'], $t['name'], $i);
        if (!$id) continue;
        update_post_meta($id, 'gs_icon', $t['icon']);
        update_post_meta($id, 'gs_short', $t['short']);
        update_post_meta($id, 'gs_body', $t['body']);
        update_post_meta($id, 'gs_points', implode("\n", $t['points']));
        set_post_thumbnail($id, gs_seed_image($t['photo']));
        $made['storage types']++;
    }

    foreach ($data['locations'] as $i => $l) {
        $id = gs_seed_post('location', $l['slug'], $l['city'], $i);
        if (!$id) continue;
        foreach (['region', 'headline', 'address', 'city_line', 'phone', 'access', 'lat', 'lng', 'directions', 'hero_rank'] as $k) {
            update_post_meta($id, "gs_{$k}", $l[$k]);
        }
        foreach (['office', 'serves', 'features', 'services', 'extras'] as $k) {
            update_post_meta($id, "gs_{$k}", implode("\n", $l[$k]));
        }
        update_post_meta($id, 'gs_types', $l['types']);
        update_post_meta($id, 'gs_photos', array_values(array_filter(array_map('gs_seed_image', $l['photos']))));
        update_post_meta($id, 'gs_hero', gs_seed_image($l['hero']));
        $made['locations']++;
    }

    foreach ($data['faqs'] as $i => [$q, $a]) {
        $exists = get_posts(['post_type' => 'faq', 'title' => $q, 'post_status' => 'any', 'numberposts' => 1, 'fields' => 'ids']);
        if ($exists) continue;
        $id = wp_insert_post(['post_type' => 'faq', 'post_status' => 'publish', 'post_title' => $q, 'menu_order' => $i]);
        update_post_meta($id, 'gs_answer', $a);
        $made['FAQs']++;
    }

    foreach ($data['pages'] as $i => $p) {
        $id = gs_seed_post('page', $p['slug'], $p['title'], $i);
        if (!$id) continue;
        if (!empty($p['photo'])) {
            set_post_thumbnail($id, gs_seed_image($p['photo']));
        }
        $made['pages']++;
    }

    // Pretty links are needed for /locations/escondido/ and friends.
    if (!get_option('permalink_structure')) {
        update_option('permalink_structure', '/%postname%/');
    }
    flush_rewrite_rules();
    return $made;
}

function gs_seed_summary(array $made): string
{
    $parts = [];
    foreach ($made as $kind => $n) {
        if ($n) $parts[] = "{$n} {$kind}";
    }
    return $parts ? 'Imported ' . implode(', ', $parts) . '.' : 'Nothing to import: everything is already there.';
}

// Tools → Greens Storage: one button to import the starter content.
add_action('admin_menu', function () {
    add_management_page('Greens Storage', 'Greens Storage', 'manage_options', 'gs-setup', function () {
        $result = get_transient('gs_seed_result');
        delete_transient('gs_seed_result');
        ?>
        <div class="wrap">
            <h1>Greens Storage</h1>
            <?php if ($result) : ?><div class="notice notice-success"><p><?= esc_html($result) ?></p></div><?php endif; ?>
            <p>Import the starter content from the current greensstorage.com: five locations with photos, eight storage types, the FAQ, and the Size Guide, FAQ, About and Contact pages.</p>
            <p>Anything that already exists (matched by its slug or question) is left alone, so this is safe to run again.</p>
            <form method="post" action="<?= esc_url(admin_url('admin-post.php')) ?>">
                <input type="hidden" name="action" value="gs_seed">
                <?php wp_nonce_field('gs_seed'); ?>
                <?php submit_button('Import starter content'); ?>
            </form>
        </div>
        <?php
    });
});

add_action('admin_post_gs_seed', function () {
    if (!current_user_can('manage_options') || !check_admin_referer('gs_seed')) {
        wp_die('Not allowed.');
    }
    set_transient('gs_seed_result', gs_seed_summary(gs_seed()), 60);
    wp_safe_redirect(admin_url('tools.php?page=gs-setup'));
    exit;
});

// Nudge after activating the plugin on a site with no locations yet.
add_action('admin_notices', function () {
    if (!current_user_can('manage_options') || (get_current_screen()->id ?? '') === 'tools_page_gs-setup' || wp_count_posts('location')->publish) {
        return;
    }
    printf(
        '<div class="notice notice-info"><p>Greens Storage has no locations yet. <a href="%s">Import the starter content</a> to fill the site.</p></div>',
        esc_url(admin_url('tools.php?page=gs-setup'))
    );
});

if (defined('WP_CLI') && WP_CLI) {
    WP_CLI::add_command('greens seed', function () {
        WP_CLI::success(gs_seed_summary(gs_seed()));
    });
}
