<?php
$brand = gs_brand();
$network = gs_network();
$locations = gs_locations();
$types = gs_storage_types();

// Every site with a photo joins the slideshow automatically; the slideshow order
// field puts the sharpest photos first.
$slides = array_values(array_filter($locations, fn($l) => $l['hero']));
usort($slides, fn($a, $b) => $a['heroRank'] <=> $b['heroRank']);
$slide_ms = 6500;

get_header();
?>

<section class="hero" data-hero data-slide-ms="<?= (int) $slide_ms ?>">
    <div class="hero-bg">
        <div class="hero-slides" aria-hidden="true">
            <?php foreach ($slides as $n => $l) : ?>
                <div class="hero-slide<?= $n === 0 ? ' on' : '' ?>" data-city="<?= esc_attr($l['city']) ?>" data-url="<?= esc_url($l['url']) ?>">
                    <img src="<?= esc_url($l['hero']['src']) ?>" alt=""<?= $n === 0 ? ' fetchpriority="high"' : '' ?>>
                    <span class="hero-slide-edge"><span class="hero-slide-bar slats slats-dark"></span></span>
                </div>
            <?php endforeach; ?>
        </div>
    </div>
    <div class="hero-shade" aria-hidden="true"></div>

    <div class="wrap hero-inner">
        <div class="hero-copy">
            <span class="eyebrow"<?= gs_reveal(0.6, ['x' => -20, 'y' => 0]) ?>><?= esc_html($network['eyebrow']) ?> · Since <?= esc_html($brand['founded']) ?></span>
            <?= gs_split('Room for everything that matters.', 'h1', 'h-xl hero-title', [2], 0.55) ?>
            <div<?= gs_reveal(0.95) ?>>
                <p class="lede">Simple, fast and affordable self, RV and boat storage. Rent online in minutes, keep it month to month, and get in with your own gate code, 6 AM to 10 PM every day.</p>
            </div>
            <div class="hero-search"<?= gs_reveal(1.1) ?>>
                <?php get_template_part('template-parts/search-box'); ?>
            </div>
            <div class="hero-quick"<?= gs_reveal(1.25) ?>>
                <?php foreach (array_slice($types, 0, 4) as $t) : ?>
                    <a href="<?= esc_url($t['url']) ?>" class="quick"><?= gs_icon($t['icon'], 16) ?> <?= esc_html($t['name']) ?></a>
                <?php endforeach; ?>
            </div>
        </div>
    </div>

    <div class="wrap hero-bar"<?= gs_reveal(1.5, ['y' => 20]) ?>>
        <div class="hero-facts">
            <span><?= gs_icon('key-round', 16) ?> Your own gate code · 6 AM – 10 PM</span>
            <span><?= gs_icon('calendar-days', 16) ?> Month to month, no long lease</span>
        </div>
        <?php if ($slides) : ?>
            <div class="hero-switch">
                <a href="<?= esc_url($slides[0]['url']) ?>" class="hero-now">
                    <span class="hero-now-label">Now showing</span>
                    <strong>Greens Storage <?= esc_html($slides[0]['city']) ?></strong>
                    <?= gs_icon('arrow-up-right', 18) ?>
                </a>
                <div class="hero-tabs" role="tablist" aria-label="Facility photos" style="--slide-ms:<?= (int) $slide_ms ?>ms">
                    <?php foreach ($slides as $n => $l) : ?>
                        <button role="tab" aria-selected="<?= $n === 0 ? 'true' : 'false' ?>" class="hero-tab<?= $n === 0 ? ' on' : '' ?>">
                            <span class="hero-tab-track"><span class="hero-tab-fill"></span></span>
                            <span class="hero-tab-city"><?= esc_html($l['city']) ?></span>
                            <span class="hero-tab-region"><?= esc_html($l['region']) ?></span>
                        </button>
                    <?php endforeach; ?>
                </div>
            </div>
        <?php endif; ?>
    </div>
</section>

<?php $marquee = ['Self storage', 'RV & boat', 'Climate controlled', 'Drive-up', 'Commercial', 'Alarmed units', 'Vehicle parking']; ?>
<div class="marquee" aria-hidden="true">
    <div class="marquee-track">
        <?php foreach (array_merge($marquee, $marquee) as $t) : ?>
            <span><?= esc_html($t) ?><i>✦</i></span>
        <?php endforeach; ?>
    </div>
</div>

<section class="section find-size sp-showroom" id="sizes">
    <div class="wrap">
        <div class="sec-head">
            <span class="eyebrow">Interactive size guide</span>
            <?= gs_split('Open the box. Find your fit.', 'h2', 'h-lg', [3, 4]) ?>
        </div>
        <?php get_template_part('template-parts/size-picker', null, ['compact' => true]); ?>
    </div>
</section>

<section class="types" data-types-pin>
    <div class="types-inner">
        <div class="wrap types-head">
            <div>
                <span class="eyebrow">Storage types</span>
                <?= gs_split("Whatever you're storing, there's a door for it.", 'h2', 'h-lg', [5, 6, 7]) ?>
            </div>
            <a href="<?= esc_url(home_url('/storage-types/')) ?>" class="btn dark-btn">All storage types <?= gs_icon('arrow-right', 18) ?></a>
        </div>
        <div class="types-track">
            <?php foreach ($types as $i => $t) : ?>
                <a href="<?= esc_url($t['url']) ?>" class="type-card">
                    <div class="type-door slats" aria-hidden="true"></div>
                    <div class="type-top">
                        <span class="type-num"><?= esc_html(str_pad((string) ($i + 1), 2, '0', STR_PAD_LEFT)) ?></span>
                        <span class="type-ico"><?= gs_icon($t['icon'], 26) ?></span>
                    </div>
                    <?php if ($t['points']) : ?>
                        <ul class="type-points">
                            <?php foreach (array_slice($t['points'], 0, 3) as $pt) : ?>
                                <li><?= gs_icon('check', 15) ?> <?= esc_html($pt) ?></li>
                            <?php endforeach; ?>
                        </ul>
                    <?php endif; ?>
                    <div>
                        <h3 class="h-sm"><?= esc_html($t['name']) ?></h3>
                        <p><?= esc_html($t['short']) ?></p>
                    </div>
                    <span class="type-go">Explore <?= gs_icon('arrow-up-right', 16) ?></span>
                </a>
            <?php endforeach; ?>
        </div>
    </div>
</section>

<section class="section locs" data-locs>
    <div class="wrap locs-grid">
        <div>
            <span class="eyebrow">Our locations</span>
            <?= gs_split("{$network['CountWord']} yards. One standard.", 'h2', 'h-lg', [3, 4]) ?>
            <div<?= gs_reveal(0.1) ?>>
                <p class="lede locs-lede"><?= esc_html($network['cities']) ?>, across <?= esc_html($network['oneState'] ? $network['regions'] : $network['where']) ?>. Every yard is clean, gated and managed on site.</p>
            </div>
            <ul class="loc-list">
                <?php foreach ($locations as $i => $l) : ?>
                    <li<?= gs_reveal(0.05 * $i) ?>>
                        <a href="<?= esc_url($l['url']) ?>" class="loc-row" data-slug="<?= esc_attr($l['slug']) ?>">
                            <span class="loc-city"><?= esc_html($l['city']) ?></span>
                            <span class="loc-addr"><?= gs_icon('map-pin', 14) ?> <?= esc_html("{$l['address']}, {$l['cityLine']}") ?></span>
                            <span class="loc-phone"><?= gs_icon('phone', 14) ?> <?= esc_html($l['phone']) ?></span>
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

<?php
$steps = [
    ['icon' => 'search', 'title' => 'Find your unit', 'body' => 'Search by city or ZIP, or use the size guide to see exactly what fits.'],
    ['icon' => 'mouse-pointer-click', 'title' => 'Rent in minutes', 'body' => 'Touchless online rental, or call the office and we will set you up.'],
    ['icon' => 'key-round', 'title' => 'Get your code. Move in.', 'body' => 'Bring an ID and a lock. Your personal gate code works 6 AM to 10 PM.'],
];
?>
<section class="section tint steps" data-steps>
    <div class="wrap">
        <div class="sec-head center">
            <span class="eyebrow">How it works</span>
            <?= gs_split('Three steps to more space.', 'h2', 'h-lg', [3, 4]) ?>
        </div>
        <div class="steps-row">
            <div class="steps-rail" aria-hidden="true"><div class="steps-line"></div></div>
            <?php foreach ($steps as $i => $step) : ?>
                <div class="step"<?= gs_reveal($i * 0.12) ?>>
                    <span class="step-num">0<?= (int) $i + 1 ?></span>
                    <span class="step-ico"><?= gs_icon($step['icon'], 26) ?></span>
                    <h3 class="h-sm"><?= esc_html($step['title']) ?></h3>
                    <p><?= esc_html($step['body']) ?></p>
                </div>
            <?php endforeach; ?>
        </div>
        <div class="steps-cta"<?= gs_reveal() ?>>
            <?php // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- link built from escaped parts ?>
            <?= gs_magnetic('<a href="' . esc_url(home_url('/locations/')) . '" class="btn">Start renting ' . gs_icon('arrow-right', 18) . '</a>') ?>
        </div>
    </div>
</section>

<section class="section highlights">
    <div class="wrap">
        <div class="stats">
            <div><strong data-count="<?= (int) $network['count'] ?>">0</strong><span><?= esc_html($network['statLabel']) ?></span></div>
            <div><strong data-count="<?= (int) wp_date('Y') - $brand['founded'] ?>">0</strong><span>Years in storage</span></div>
            <div><strong data-count="300" data-suffix="+">0</strong><span>Sq ft in our largest units</span></div>
            <div><strong data-count="365">0</strong><span>Days a year of gate access</span></div>
        </div>
        <div class="hl-head">
            <span class="eyebrow">Why Greens</span>
            <?= gs_split('Simple, fast, and genuinely secure.', 'h2', 'h-lg', [3, 4]) ?>
        </div>
        <div class="hl-grid">
            <?php foreach (gs_highlights() as $i => $h) : ?>
                <div class="hl-card"<?= gs_reveal(($i % 3) * 0.08) ?>>
                    <span class="hl-ico"><?= gs_icon($h['icon'], 24) ?></span>
                    <h3><?= esc_html($h['title']) ?></h3>
                    <p><?= esc_html($h['body']) ?></p>
                </div>
            <?php endforeach; ?>
        </div>
    </div>
</section>

<section class="section faq-teaser">
    <div class="wrap faq-grid">
        <div>
            <span class="eyebrow">Questions</span>
            <?= gs_split('Good to know.', 'h2', 'h-lg', [2]) ?>
            <div<?= gs_reveal(0.1) ?>><p class="lede">Straight answers on move-in, leases, access and fees.</p></div>
            <div<?= gs_reveal(0.2) ?>>
                <a href="<?= esc_url(home_url('/faq/')) ?>" class="btn dark-btn faq-btn">All FAQs <?= gs_icon('arrow-right', 18) ?></a>
            </div>
        </div>
        <?php gs_accordion(array_slice(gs_faqs(), 0, 5)); ?>
    </div>
</section>

<?php get_footer(); ?>
