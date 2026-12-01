<?php
$network = gs_network();
$types = gs_storage_types();
// Read-only filters from the URL (links and a GET form), so no nonce is involved.
// phpcs:disable WordPress.Security.NonceVerification.Recommended
$q = sanitize_text_field(wp_unslash($_GET['q'] ?? ''));
$want_type = sanitize_title(wp_unslash($_GET['type'] ?? ''));
$size = gs_find_size(sanitize_text_field(wp_unslash($_GET['size'] ?? '')));
// phpcs:enable
$results = array_values(array_filter(gs_find_locations($q), fn($l) => !$want_type || in_array($want_type, $l['types'], true)));
$filters = ['rv-boat', 'climate-controlled', 'drive-up', 'alarmed-units', 'commercial', '24-hour-access'];

gs_set_description("Greens Storage locations in {$network['where']}: {$network['cities']}. Every yard is gated, clean and managed on site.");
get_header();

gs_page_hero([
    'eyebrow' => 'Locations',
    'title' => "{$network['CountWord']} yards across {$network['where']}.",
    'highlight' => [1, 2, 3],
    'lede' => "{$network['cities']}. Every yard is gated, clean and managed on site.",
]);
?>

<section class="section locs-page" data-locations>
    <div class="wrap">
        <form class="loc-tools" method="get" action="<?= esc_url(home_url('/locations/')) ?>">
            <label class="loc-filter">
                <?= gs_icon('search', 18) ?>
                <input name="q" value="<?= esc_attr($q) ?>" placeholder="Filter by city or ZIP" aria-label="Filter by city or ZIP" data-filter-q>
                <button type="button" aria-label="Clear" data-filter-clear<?= $q ? '' : ' hidden' ?>><?= gs_icon('x', 16) ?></button>
            </label>
            <div class="pill-row">
                <?php foreach ($filters as $slug) :
                    $t = gs_storage_type($slug);
                    if (!$t) continue;
                    $on = $want_type === $slug;
                    $href = add_query_arg(array_filter(['q' => $q, 'type' => $on ? null : $slug]), home_url('/locations/'));
                    ?>
                    <?php // A link without JS; locations.js turns it into an on/off toggle, hence role="button". ?>
                    <a href="<?= esc_url($href) ?>" class="pill<?= $on ? ' on' : '' ?>" role="button" data-filter-type="<?= esc_attr($slug) ?>" aria-pressed="<?= $on ? 'true' : 'false' ?>"><?= gs_icon($t['icon'], 15) ?> <?= esc_html($t['name']) ?></a>
                <?php endforeach; ?>
            </div>
            <?php if ($size) : ?><input type="hidden" name="size" value="<?= esc_attr($size['id']) ?>"><?php endif; ?>
            <noscript><button type="submit" class="btn sm">Filter</button></noscript>
        </form>

        <?php if ($size) : ?>
            <div class="size-note"<?= gs_reveal(0, ['y' => -10]) ?>>
                <img src="<?= esc_url($size['img']) ?>" alt="">
                <p>Looking for a <strong><?= esc_html($size['kind'] === 'parking' ? "{$size['label']} parking space" : $size['label']) ?></strong>? Availability varies by location and changes daily, so call the facility to check and hold one.</p>
                <a href="<?= esc_url(remove_query_arg('size')) ?>" aria-label="Dismiss"><?= gs_icon('x', 18) ?></a>
            </div>
        <?php endif; ?>

        <div class="locs-layout">
            <ul class="loc-cards">
                <?php foreach (gs_locations() as $i => $l) :
                    $shown = in_array($l, $results, true);
                    ?>
                    <li data-slug="<?= esc_attr($l['slug']) ?>" data-types="<?= esc_attr(implode(' ', $l['types'])) ?>"<?= $shown ? '' : ' hidden' ?><?= gs_reveal($i * 0.05, ['y' => 40]) ?>>
                        <div class="loc-card">
                            <div class="loc-card-img">
                                <img class="loc-card-photo" src="<?= esc_url($l['photos'][0]['thumb']) ?>" alt="Greens Storage <?= esc_attr($l['city']) ?>" loading="lazy">
                            </div>
                            <div class="loc-card-body">
                                <div class="loc-card-head">
                                    <h2 class="loc-card-city"><?= esc_html($l['city']) ?></h2>
                                    <span class="loc-region"><?= esc_html($l['region']) ?></span>
                                    <a href="<?= esc_url(gs_tel($l['phone'])) ?>" class="loc-call"><?= gs_icon('phone', 14) ?> <?= esc_html($l['phone']) ?></a>
                                </div>
                                <p class="loc-meta">
                                    <span class="loc-meta-item"><?= gs_icon('map-pin', 14) ?> <?= esc_html("{$l['address']}, {$l['cityLine']}") ?></span>
                                    <span class="loc-meta-item"><?= gs_icon('clock', 14) ?> Gate <?= esc_html(str_replace('Daily ', '', $l['access'])) ?></span>
                                </p>
                                <div class="loc-card-foot">
                                    <div class="loc-tags">
                                        <?php foreach (array_slice($l['features'], 0, 4) as $f) : ?><span class="loc-tag"><?= esc_html($f) ?></span><?php endforeach; ?>
                                    </div>
                                    <a href="<?= esc_url($l['url']) ?>" class="loc-view">View location <?= gs_icon('arrow-right', 15) ?></a>
                                </div>
                            </div>
                        </div>
                    </li>
                <?php endforeach; ?>
                <li class="loc-empty"<?= $results ? ' hidden' : '' ?> data-empty>
                    No location matches that search. <a href="<?= esc_url(home_url('/locations/')) ?>" data-filter-reset>Show all <?= esc_html($network['countWord']) ?></a>
                </li>
            </ul>
            <aside class="locs-aside">
                <div class="map-card">
                    <?php get_template_part('template-parts/locations-map'); ?>
                </div>
            </aside>
        </div>
    </div>
</section>

<?php get_footer(); ?>
