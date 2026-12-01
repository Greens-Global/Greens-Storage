<?php
$types = gs_storage_types();
$all = count(gs_locations());

gs_set_description('Household, business or the boat that will not fit in the driveway. Every kind of storage Greens offers and where to find it.');
get_header();

gs_page_hero([
    'eyebrow' => 'Storage types',
    'title' => 'A door for everything you own.',
    'highlight' => [2, 3],
    'lede' => 'Household, business or the boat that will not fit in the driveway. Here is every kind of space we offer and where to find it.',
]);
?>

<!-- Two compact cards per row: photo, what it is, four selling points, where to find it. -->
<section class="section type-list-section">
    <div class="wrap type-list"<?= gs_reveal() ?>>
        <?php foreach ($types as $t) :
            $where = gs_locations_with_type($t['slug']);
            // Every yard has it: say so instead of listing all the cities.
            $cities = count($where) === $all ? "All {$all} locations" : implode(' · ', array_column($where, 'city'));
            ?>
            <article class="type-row">
                <div class="type-row-photo">
                    <?php if ($t['photo']) : ?><img class="type-row-img" src="<?= esc_url($t['photo']['large']) ?>" alt="" loading="lazy"><?php endif; ?>
                    <span class="type-row-ico"><?= gs_icon($t['icon'], 20) ?></span>
                </div>
                <div class="type-row-copy">
                    <h2 class="h-sm"><?= esc_html($t['name']) ?></h2>
                    <p class="muted"><?= esc_html($t['body']) ?></p>
                    <ul class="type-row-points">
                        <?php foreach ($t['points'] as $p) : ?><li><?= gs_icon('check', 14) ?> <?= esc_html($p) ?></li><?php endforeach; ?>
                    </ul>
                    <div class="type-row-foot">
                        <span class="fine type-row-where"><?= gs_icon('map-pin', 13) ?> <span class="type-row-cities"><?= esc_html($cities) ?></span></span>
                        <a href="<?= esc_url($t['url']) ?>" class="type-row-link">Learn more<span class="sr-only"> about <?= esc_html($t['name']) ?></span> <?= gs_icon('arrow-right', 16) ?></a>
                    </div>
                </div>
            </article>
        <?php endforeach; ?>
    </div>
</section>

<?php get_footer(); ?>
