<?php
$t = gs_storage_type(get_post()->post_name);
if (!$t) {
    get_template_part('404');
    return;
}
$where = gs_locations_with_type($t['slug']);
$others = array_values(array_filter(gs_storage_types(), fn($x) => $x['slug'] !== $t['slug']));

gs_set_description($t['body']);
get_header();

gs_page_hero([
    'eyebrow' => 'Storage types',
    'title' => $t['name'],
    'highlight' => [count(explode(' ', $t['name'])) - 1],
    'lede' => $t['body'],
    'image' => $t['photo']['src'] ?? null,
    'actions' => '<a href="' . esc_url(home_url('/locations/')) . '" class="btn">Find a location ' . gs_icon('arrow-right', 18) . '</a>',
]);
?>

<!-- Selling points across the page, then every location that offers it: both rows use the
     full width, so a type with one location and one with five look equally finished. -->
<section class="section">
    <div class="wrap">
        <div class="stack sec-top">
            <span class="eyebrow">Why it works</span>
            <?= gs_split($t['short'], 'h2', 'h-md') ?>
        </div>
        <div>
            <div class="point-grid">
                <?php foreach ($t['points'] as $n => $p) : ?>
                    <div class="point-card"<?= gs_reveal($n * 0.08) ?>>
                        <span><?= esc_html(str_pad((string) ($n + 1), 2, '0', STR_PAD_LEFT)) ?></span>
                        <strong><?= esc_html($p) ?></strong>
                    </div>
                <?php endforeach; ?>
            </div>
            <span class="eyebrow where-label">Available at</span>
            <ul class="where-list">
                <?php foreach ($where as $n => $l) : ?>
                    <li<?= gs_reveal($n * 0.06) ?>>
                        <a href="<?= esc_url($l['url']) ?>" class="where-row">
                            <img src="<?= esc_url($l['photos'][0]['thumb']) ?>" alt="" loading="lazy">
                            <div><strong><?= esc_html($l['city']) ?></strong><span class="where-line"><?= esc_html($l['address']) ?></span><span class="where-line"><?= esc_html($l['phone']) ?></span></div>
                            <?= gs_icon('arrow-up-right', 20) ?>
                        </a>
                    </li>
                <?php endforeach; ?>
                <?php if (!$where) : ?><li class="muted">Call any location to ask about this option.</li><?php endif; ?>
            </ul>
        </div>
    </div>
</section>

<section class="section alt">
    <div class="wrap">
        <span class="eyebrow">Explore more</span>
        <div class="more-grid">
            <?php foreach ($others as $o) : ?>
                <a href="<?= esc_url($o['url']) ?>" class="more-card">
                    <?= gs_icon($o['icon'], 22) ?>
                    <strong><?= esc_html($o['name']) ?></strong>
                    <span><?= esc_html($o['short']) ?></span>
                </a>
            <?php endforeach; ?>
        </div>
    </div>
</section>

<?php get_footer(); ?>
