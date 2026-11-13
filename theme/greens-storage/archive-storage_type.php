<?php
$types = gs_storage_types();
$total = count($types);

gs_set_description('Household, business or the boat that will not fit in the driveway. Every kind of storage Greens offers and where to find it.');
get_header();

gs_page_hero([
    'eyebrow' => 'Storage types',
    'title' => 'A door for everything you own.',
    'highlight' => [2, 3],
    'lede' => 'Household, business or the boat that will not fit in the driveway. Here is every kind of space we offer and where to find it.',
]);
?>

<!-- Each card pins and shrinks slightly as the next one slides over it (assets/js/types.js). -->
<section class="section stack-section">
    <div class="wrap" data-stack>
        <?php foreach ($types as $i => $t) :
            $where = gs_locations_with_type($t['slug']);
            ?>
            <div class="stack-slot" style="top:calc(110px + <?= (int) $i * 14 ?>px)" data-stack-slot data-shrink="<?= esc_attr(($total - $i) * 0.025) ?>">
                <article class="stack-card">
                    <div class="stack-dim"></div>
                    <div class="stack-copy">
                        <div class="stack-top">
                            <span class="stack-num"><?= esc_html(str_pad((string) ($i + 1), 2, '0', STR_PAD_LEFT)) ?></span>
                            <span class="stack-ico"><?= gs_icon($t['icon'], 28) ?></span>
                        </div>
                        <h2 class="h-md"><?= esc_html($t['name']) ?></h2>
                        <p class="muted"><?= esc_html($t['body']) ?></p>
                        <ul class="stack-points">
                            <?php foreach ($t['points'] as $p) : ?><li><?= gs_icon('check', 15) ?> <?= esc_html($p) ?></li><?php endforeach; ?>
                        </ul>
                        <div class="stack-foot">
                            <span class="fine"><?= gs_icon('map-pin', 13) ?> <?= esc_html(implode(' · ', array_column($where, 'city'))) ?></span>
                            <a href="<?= esc_url($t['url']) ?>" class="btn sm">Learn more<span class="sr-only"> about <?= esc_html($t['name']) ?></span> <?= gs_icon('arrow-right', 16) ?></a>
                        </div>
                    </div>
                    <div class="stack-photo">
                        <?php if ($t['photo']) : ?><img src="<?= esc_url($t['photo']['large']) ?>" alt="" loading="lazy"><?php endif; ?>
                    </div>
                </article>
            </div>
        <?php endforeach; ?>
    </div>
</section>

<?php get_footer(); ?>
