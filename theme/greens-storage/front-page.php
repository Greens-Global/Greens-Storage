<?php
$brand = gs_brand();
$network = gs_network();
$locations = gs_locations();
$types = gs_storage_types();

// One still mosaic of every facility (no slideshow). Each site with a photo gets a
// tile; the "Home photo order" field picks which one takes the big tile.
const GS_HERO_TILES_MAX = 5;
$tiles = array_values(array_filter($locations, fn($l) => $l['hero']));
usort($tiles, fn($a, $b) => $a['heroRank'] <=> $b['heroRank']);
$tiles = array_slice($tiles, 0, GS_HERO_TILES_MAX);

get_header();
?>

<section class="hero">
    <div class="wrap hero-inner">
        <div class="hero-copy">
            <?= gs_split('Room for everything that matters.', 'h1', 'h-xl hero-title', [2], 0.55) ?>
            <div<?= gs_reveal(0.95) ?>>
                <p class="lede">Simple, fast and affordable self, RV and boat storage. Rent online in minutes, keep it month to month, and get in with your own gate code, 6 AM to 10 PM every day.</p>
            </div>
            <div class="hero-search"<?= gs_reveal(1.1) ?>>
                <?php get_template_part('template-parts/search-box'); ?>
            </div>
        </div>

        <?php if ($tiles) : ?>
            <ul class="hero-mosaic" data-tiles="<?= count($tiles) ?>" aria-label="Our storage facilities">
                <?php foreach ($tiles as $n => $l) : ?>
                    <li class="hero-tile"<?= gs_reveal(0.45 + $n * 0.08) ?>>
                        <a href="<?= esc_url($l['url']) ?>">
                            <img src="<?= esc_url($n === 0 ? $l['hero']['src'] : $l['hero']['large']) ?>" alt=""<?= $n === 0 ? ' fetchpriority="high"' : '' ?>>
                            <span class="hero-tile-label">
                                <strong class="hero-tile-city"><span class="sr-only">Greens Storage </span><?= esc_html($l['city']) ?></strong>
                                <small><?= esc_html($l['region']) ?></small>
                                <span class="hero-tile-addr"><?= esc_html($l['address']) ?></span>
                            </span>
                            <span class="hero-tile-go" aria-hidden="true"><?= gs_icon('arrow-up-right', 16) ?></span>
                        </a>
                    </li>
                <?php endforeach; ?>
            </ul>
        <?php endif; ?>
    </div>
</section>

<!-- Four numbers in a slim band; they count up as it scrolls into view (assets/js/app.js). -->
<div class="stats-band">
    <div class="wrap stats">
        <div><strong data-count="<?= (int) $network['count'] ?>">0</strong><span><?= esc_html($network['statLabel']) ?></span></div>
        <div><strong data-count="<?= (int) wp_date('Y') - $brand['founded'] ?>">0</strong><span>Years in storage</span></div>
        <div><strong data-count="300" data-suffix="+">0</strong><span>Sq ft in our largest units</span></div>
        <div><strong data-count="365">0</strong><span>Days a year of gate access</span></div>
    </div>
</div>

<?php
// How renting works, as the opening of the locations section: a centred heading and three
// numbered steps on a rail. Same white background as the locations right below it.
$steps = [
    ['icon' => 'search', 'title' => 'Find your unit'],
    ['icon' => 'mouse-pointer-click', 'title' => 'Rent in minutes'],
    ['icon' => 'key-round', 'title' => 'Get your code. Move in.'],
];
?>
<section class="steps" data-steps>
    <div class="wrap">
        <h2 class="steps-title">Three steps to <span class="accent">more space.</span></h2>
        <ol class="steps-row">
            <?php foreach ($steps as $i => $step) : ?>
                <li class="step"<?= gs_reveal($i * 0.1, ['y' => 10]) ?>>
                    <span class="step-ico"><?= gs_icon($step['icon'], 22) ?></span>
                    <h3 class="step-title"><span class="step-num"><?= (int) $i + 1 ?>.</span> <?= esc_html($step['title']) ?></h3>
                </li>
            <?php endforeach; ?>
        </ol>
    </div>
</section>

<section class="section locs" data-locs>
    <div class="wrap locs-grid">
        <div>
            <span class="eyebrow">Our locations</span>
            <?= gs_split("{$network['CountWord']} yards. One standard.", 'h2', 'h-lg', [3, 4]) ?>
            <ul class="loc-list">
                <?php foreach ($locations as $i => $l) : ?>
                    <li<?= gs_reveal(0.05 * $i) ?>>
                        <a href="<?= esc_url($l['url']) ?>" class="loc-row" data-slug="<?= esc_attr($l['slug']) ?>">
                            <span class="loc-city"><?= esc_html($l['city']) ?></span>
                            <span class="loc-meta">
                                <span class="loc-addr"><?= gs_icon('map-pin', 14) ?> <?= esc_html("{$l['address']}, {$l['cityLine']}") ?></span>
                                <span class="loc-phone"><?= gs_icon('phone', 14) ?> <?= esc_html($l['phone']) ?></span>
                            </span>
                            <?= gs_icon('arrow-right', 20, 'loc-arrow') ?>
                        </a>
                    </li>
                <?php endforeach; ?>
            </ul>
        </div>
        <div class="locs-map">
            <?php get_template_part('template-parts/locations-map'); ?>
        </div>
    </div>
</section>

<!-- Storage types, after the locations so the page reads: find a yard, then pick a kind of
     space. The heading on the left, every type as a compact photo card on the right. -->
<section class="section types">
    <div class="wrap types-split">
        <div class="types-head">
            <span class="eyebrow">Storage types</span>
            <?= gs_split("Whatever you're storing, there's a door for it.", 'h2', 'h-lg', [5, 6, 7]) ?>
            <div<?= gs_reveal(0.1) ?>><p class="lede">Indoor and drive-up units, vehicle parking and business space, with the access and security options to match.</p></div>
            <a href="<?= esc_url(home_url('/storage-types/')) ?>" class="btn dark-btn">All storage types <?= gs_icon('arrow-right', 18) ?></a>
        </div>
        <div class="types-track"<?= gs_reveal(0.1) ?>>
            <?php foreach ($types as $t) : ?>
                <a href="<?= esc_url($t['url']) ?>" class="type-card">
                    <div class="type-thumb">
                        <?php if ($t['photo']) : ?><img class="type-thumb-img" src="<?= esc_url($t['photo']['thumb']) ?>" alt="" loading="lazy"><?php endif; ?>
                        <span class="type-ico"><?= gs_icon($t['icon'], 14) ?></span>
                    </div>
                    <div class="type-text">
                        <h3 class="type-name"><?= esc_html($t['name']) ?></h3>
                        <p class="type-short"><?= esc_html($t['short']) ?></p>
                    </div>
                    <span class="type-go" aria-hidden="true"><?= gs_icon('arrow-up-right', 16) ?></span>
                </a>
            <?php endforeach; ?>
        </div>
    </div>
</section>

<!-- Why Greens: six short reasons in a compact list, then the two ways forward. -->
<section class="section tint why">
    <div class="wrap">
        <div class="why-head">
            <span class="eyebrow">Why Greens</span>
            <?= gs_split('Simple, fast, and genuinely secure.', 'h2', 'h-md', [3, 4]) ?>
        </div>
        <ul class="why-grid">
            <?php foreach (gs_highlights() as $i => $h) : ?>
                <li class="why-item"<?= gs_reveal(($i % 3) * 0.06) ?>>
                    <span class="why-ico"><?= gs_icon($h['icon'], 20) ?></span>
                    <div>
                        <h3><?= esc_html($h['title']) ?></h3>
                        <p><?= esc_html($h['body']) ?></p>
                    </div>
                </li>
            <?php endforeach; ?>
        </ul>

        <div class="steps-cta"<?= gs_reveal() ?>>
            <?php // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- link built from escaped parts ?>
            <?= gs_magnetic('<a href="' . esc_url(home_url('/locations/')) . '" class="btn">Start renting ' . gs_icon('arrow-right', 18) . '</a>') ?>
            <?php // The interactive size picker lives on the size guide page only; this is the way to it. ?>
            <a href="<?= esc_url(home_url('/size-guide/')) ?>" class="btn ghost">Not sure what size? Open the size guide <?= gs_icon('arrow-right', 18) ?></a>
        </div>
    </div>
</section>
<!-- Questions live on the FAQ page only (linked in the header); the home page ends on "why us". -->

<?php get_footer(); ?>
