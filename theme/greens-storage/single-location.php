<?php
$l = gs_location(get_post()->post_name);
if (!$l) {
    get_template_part('404');
    return;
}
$brand = gs_brand();
$types = array_values(array_filter(gs_storage_types(), fn($t) => in_array($t['slug'], $l['types'], true)));
$others = array_values(array_filter(gs_locations(), fn($x) => $x['slug'] !== $l['slug']));
$full_address = "{$l['address']}, {$l['cityLine']}";
$tel = gs_tel($l['phone']);
$city_words = count(explode(' ', $l['city']));
// With a Cubby key the units, prices and "Rent" buttons come live from Cubby.
$live_units = gs_cubby_key() !== '';

// "Check availability" opens the contact form with this yard and size filled in, so
// it works on a computer too; the call link stays for people on a phone.
$unit_ctas = function (string $size = '') use ($l, $tel) {
    // Not ?location=: that is the location post type's query var and WordPress would
    // load the facility instead of the contact page.
    $form = gs_contact_url(array_filter(['facility' => $l['city'], 'unit' => $size]));
    ?>
    <div class="unit-ctas">
        <a href="<?= esc_url($form) ?>" class="unit-cta">Check availability <?= gs_icon('arrow-right', 16) ?></a>
        <a href="<?= esc_url($tel) ?>" class="unit-call" aria-label="Call Greens Storage <?= esc_attr($l['city']) ?>"><?= gs_icon('phone', 14) ?> Call</a>
    </div>
    <?php
};

gs_set_description("{$l['headline']}. {$full_address}. Call {$l['phone']} to check availability.");
get_header();
?>

<section class="fac-hero alt">
    <div class="grid-lines page-hero-grid" aria-hidden="true"></div>
    <div class="wrap fac-hero-grid">
        <!-- Two independent columns, so neither waits for the other: the intro and what is
             on site on the left, the photos and the hours on the right. -->
        <div class="fac-col">
            <div class="stack">
                <div<?= gs_reveal(0.5, ['x' => -16, 'y' => 0]) ?>>
                    <a href="<?= esc_url(home_url('/locations/')) ?>" class="crumb">Locations</a>
                    <span class="crumb-sep">/</span>
                    <span class="eyebrow"><?= esc_html($l['region']) ?></span>
                </div>
                <?= gs_split("Greens Storage {$l['city']}", 'h1', 'h-xl fac-title', gs_word_range(2, $city_words), 0.5) ?>
                <div<?= gs_reveal(0.8) ?>><p class="lede"><?= esc_html("{$l['headline']}. {$l['directions']}") ?></p></div>
                <div class="fac-addr"<?= gs_reveal(0.95) ?>><?= gs_icon('map-pin', 18) ?> <?= esc_html($full_address) ?></div>
                <div class="fac-ctas"<?= gs_reveal(1.05) ?>>
                    <?php // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- link built from escaped parts ?>
                    <?= gs_magnetic('<a href="' . esc_url($tel) . '" class="btn">' . gs_icon('phone', 18) . ' Rent: ' . esc_html($l['phone']) . '</a>') ?>
                    <a href="https://www.google.com/maps/dir/?api=1&destination=<?= rawurlencode($full_address) ?>" target="_blank" rel="noreferrer" class="btn ghost"><?= gs_icon('navigation', 18) ?> Directions</a>
                </div>
            </div>
            <div class="fac-card fac-onsite"<?= gs_reveal(0.2) ?>>
                <h2 class="h-sm">At this facility</h2>
                <?php if ($l['features']) : ?>
                    <ul class="feat-list">
                        <?php foreach ($l['features'] as $f) : ?>
                            <li><?= gs_icon('check', 14) ?><span><?= esc_html($f) ?></span></li>
                        <?php endforeach; ?>
                    </ul>
                <?php else : ?>
                    <!-- A new site with only the basics: point people to the office instead of an empty list. -->
                    <p class="muted">Call the office at <a href="<?= esc_url($tel) ?>"><?= esc_html($l['phone']) ?></a> for features, on-site services and current specials at this yard.</p>
                <?php endif; ?>
                <?php if ($l['services'] || $l['extras']) : ?>
                    <div class="fac-card-cols">
                        <?php foreach (['On-site services' => [$l['services'], 'sparkles'], 'Also here' => [$l['extras'], 'shield-check']] as $heading => [$items, $icon]) : if (!$items) continue; ?>
                            <div class="hours-block">
                                <h3 class="hours-label"><?= gs_icon($icon, 16) ?> <?= esc_html($heading) ?></h3>
                                <ul class="dot-list">
                                    <?php foreach ($items as $item) : ?><li><?= esc_html($item) ?></li><?php endforeach; ?>
                                </ul>
                            </div>
                        <?php endforeach; ?>
                    </div>
                <?php endif; ?>
            </div>
        </div>

        <div class="fac-col">
            <div class="fac-side">
                <div class="gallery" data-gallery>
                    <div class="gallery-main">
                        <?php foreach ($l['photos'] as $i => $p) : ?>
                            <img src="<?= esc_url($p['large']) ?>" alt="Greens Storage <?= esc_attr($l['city']) ?>, photo <?= (int) $i + 1 ?>"<?= $i === 0 ? ' class="on" fetchpriority="high"' : ' hidden loading="lazy"' ?>>
                        <?php endforeach; ?>
                        <div class="gallery-door slats slats-dark" aria-hidden="true"></div>
                    </div>
                    <?php if (count($l['photos']) > 1) : ?>
                        <div class="gallery-thumbs">
                            <?php foreach ($l['photos'] as $i => $p) : ?>
                                <button type="button" class="<?= $i === 0 ? 'on' : '' ?>" aria-label="Show photo <?= (int) $i + 1 ?>"><img src="<?= esc_url($p['thumb']) ?>" alt="" loading="lazy"></button>
                            <?php endforeach; ?>
                        </div>
                    <?php endif; ?>
                </div>
            </div>
            <div class="fac-card hours-card panel-lime"<?= gs_reveal(0.3) ?>>
                <div class="hours-head">
                    <h2 class="h-sm">Hours</h2>
                    <a href="<?= esc_url($brand['payUrl']) ?>" target="_blank" rel="noreferrer" class="pay-link">Pay your bill online <?= gs_icon('arrow-up-right', 16) ?></a>
                </div>
                <div class="hours-block">
                    <span class="hours-label"><?= gs_icon('clock', 16) ?> Office</span>
                    <dl>
                        <?php foreach ($l['office'] as [$d, $h]) : ?>
                            <div><dt><?= esc_html($d) ?></dt><dd><?= esc_html($h) ?></dd></div>
                        <?php endforeach; ?>
                    </dl>
                </div>
                <div class="hours-block">
                    <span class="hours-label"><?= gs_icon('key-round', 16) ?> Gate access</span>
                    <p class="access"><?= esc_html($l['access']) ?></p>
                    <p class="muted">With your personal access code, 365 days a year.</p>
                </div>
            </div>
        </div>
    </div>
</section>

<section class="section fac-units" id="units">
    <div class="wrap">
        <div class="fac-units-head">
            <div class="stack">
                <span class="eyebrow">Units</span>
                <?= gs_split("Sizes in {$l['city']}.", 'h2', 'h-lg', gs_word_range(2, $city_words)) ?>
            </div>
            <?php if ($live_units) : ?>
                <p class="muted">Live prices and availability. Pick a size and rent or reserve it online in a few minutes, or call the office and our team will help you choose.</p>
            <?php else : ?>
                <p class="muted">Availability changes daily. Ask about a size online or call the office to hold it. Our team will help you pick the right one.</p>
            <?php endif; ?>
        </div>
        <?php if ($live_units) : ?>
        <!-- Cubby draws the unit list and runs the rental. The fallback shows only if its script never arrives (assets/css/cubby.css). -->
        <div class="cubby-box">
            <cubby-facility facility="<?= esc_attr($l['cubbyId']) ?>" layout="list"></cubby-facility>
            <div class="cubby-fallback">
                <p>Live prices are taking longer than usual to load. Ask us about a size and we'll get right back to you.</p>
                <?php $unit_ctas(); ?>
            </div>
        </div>
        <?php else : ?>
        <div class="unit-grid">
            <?php $n = 0; foreach (gs_sizes() as $unit) : if ($unit['kind'] !== 'storage') continue; ?>
                <div class="unit-card"<?= gs_reveal(($n++ % 3) * 0.08) ?>>
                    <div class="unit-img"><img src="<?= esc_url($unit['img']) ?>" alt="<?= esc_attr($unit['id']) ?> storage unit illustration" loading="lazy"></div>
                    <div class="unit-body">
                        <div class="unit-top"><h3><?= esc_html($unit['label']) ?></h3><span><?= esc_html($unit['sqft']) ?> sq ft</span></div>
                        <p><?= esc_html($unit['compare']) ?>. Holds <?= esc_html(strtolower($unit['holds'])) ?>.</p>
                        <?php $unit_ctas($unit['id']); ?>
                    </div>
                </div>
            <?php endforeach; ?>
            <div class="unit-card vehicle"<?= gs_reveal(0.1) ?>>
                <div class="unit-img"><img src="<?= esc_url(gs_unit_img('vehicle.png')) ?>" alt="Vehicle parking illustration" loading="lazy"></div>
                <div class="unit-body">
                    <div class="unit-top"><h3>RV, car & boat</h3></div>
                    <p>Free up the driveway. Parking for cars, boats, trailers and RVs.</p>
                    <?php $unit_ctas('vehicle'); ?>
                </div>
            </div>
        </div>
        <?php endif; ?>
        <div class="unit-help">
            <a href="<?= esc_url(home_url('/size-guide/')) ?>" class="btn">Not sure? Open the size guide <?= gs_icon('arrow-right', 18) ?></a>
        </div>
    </div>
</section>

<section class="section fac-where alt">
    <div class="wrap two-col">
        <div class="stack">
            <span class="eyebrow">Getting here</span>
            <?= gs_split('Serving ' . implode(', ', $l['serves']) . '.', 'h2', 'h-md') ?>
            <p class="muted"><?= esc_html($full_address) ?></p>
            <?php if ($types) : ?>
                <h3 class="fac-sub">Storage types here</h3>
                <div class="pill-row">
                    <?php foreach ($types as $t) : ?>
                        <a href="<?= esc_url($t['url']) ?>" class="pill"><?= gs_icon($t['icon'], 15) ?> <?= esc_html($t['name']) ?></a>
                    <?php endforeach; ?>
                </div>
            <?php endif; ?>
        </div>
        <div class="map-embed"<?= gs_reveal() ?>>
            <iframe title="Map of Greens Storage <?= esc_attr($l['city']) ?>" src="https://maps.google.com/maps?q=<?= rawurlencode("Greens Storage {$full_address}") ?>&z=14&output=embed" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe>
        </div>
    </div>
</section>

<?php if ($others) : ?>
<section class="section fac-others">
    <div class="wrap">
        <span class="eyebrow">Other locations</span>
        <div class="others-row">
            <?php foreach ($others as $o) : ?>
                <a href="<?= esc_url($o['url']) ?>" class="other-card">
                    <img src="<?= esc_url($o['photos'][0]['thumb']) ?>" alt="" loading="lazy">
                    <div><strong><?= esc_html($o['city']) ?></strong><span><?= esc_html($o['region']) ?></span></div>
                    <?= gs_icon('arrow-up-right', 20) ?>
                </a>
            <?php endforeach; ?>
        </div>
    </div>
</section>
<?php endif; ?>

<?php get_footer(); ?>
