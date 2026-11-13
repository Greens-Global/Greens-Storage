<?php
$brand = gs_brand();
$network = gs_network();
$years = (int) wp_date('Y') - $brand['parentSince'];
$timeline = [
    ['year' => '1955', 'title' => 'Greens Global begins', 'body' => 'A family-owned Southern California company, owned and operated by the same family ever since.'],
    ['year' => '2001', 'title' => 'Greens Storage opens in Temecula', 'body' => 'Dr. Rajesh J. Kadakia founds Greens Storage with its first facility on Rainbow Canyon Road.'],
    ['year' => 'Growth', 'title' => 'Riverside & San Diego County', 'body' => 'Murrieta, Escondido and Valley Center join, each with RV, boat and self storage.'],
    ['year' => 'Growth', 'title' => 'Northern California', 'body' => 'Fairfield, formerly Sun-Ray RV & Boat Storage, joins under new ownership and management.'],
    // The present-day entry is built from the location list, so new sites show up here.
    ['year' => 'Today', 'title' => "{$network['CountWord']} locations in {$network['where']}", 'body' => "{$network['cities']}."],
];
$values = [
    ['icon' => 'heart-handshake', 'title' => 'Customers first', 'body' => 'Our team of storage experts is always ready to answer questions and help you choose.'],
    ['icon' => 'sparkles', 'title' => 'Clean and well kept', 'body' => 'Bright, professionally maintained properties with on-site management.'],
    ['icon' => 'shield-check', 'title' => 'Secure by default', 'body' => 'Gated entry, cameras, motion sensors and alarmed units where you need them.'],
    ['icon' => 'leaf', 'title' => 'Local and flexible', 'body' => 'As local business owners we know flexibility matters, so leases stay month to month.'],
];
$hero_img = get_the_post_thumbnail_url(null, 'full') ?: null;

gs_set_description('Greens Storage is the storage arm of Greens Global, a Southern California company family owned and operated since 1955.');
get_header();

gs_page_hero([
    'eyebrow' => 'About us',
    'title' => 'Family owned. Locally run.',
    'highlight' => [2, 3],
    'lede' => 'Greens Storage is the storage arm of Greens Global, a private investment company based in Southern California and proudly family owned and operated since 1955.',
    'image' => $hero_img,
]);
?>

<section class="section">
    <div class="wrap two-col about-intro">
        <div class="stack">
            <span class="eyebrow">Our story</span>
            <?= gs_split("From one yard in Temecula to {$network['countWord']} across {$network['where']}.", 'h2', 'h-lg', [6]) ?>
        </div>
        <div class="stack about-nums">
            <div><strong data-count="<?= (int) $years ?>">0</strong><span>years as a family business</span></div>
            <div><strong data-count="<?= (int) $network['count'] ?>">0</strong><span>storage facilities</span></div>
            <p class="muted">Whether you need temporary storage during a move or long-term space for your home or business, we offer unit sizes that fit, with extended access on many units so you can get to your things without disrupting your schedule.</p>
        </div>
    </div>
</section>

<section class="section alt">
    <div class="wrap two-col">
        <div class="stack about-sticky">
            <span class="eyebrow">Milestones</span>
            <?= gs_split('How we got here.', 'h2', 'h-lg', [3]) ?>
        </div>
        <div class="timeline" data-timeline>
            <div class="tl-rail"><div class="tl-fill"></div></div>
            <?php foreach ($timeline as $t) : ?>
                <div class="tl-item"<?= gs_reveal(0.05, ['y' => 40]) ?>>
                    <span class="tl-dot"></span>
                    <span class="tl-year"><?= esc_html($t['year']) ?></span>
                    <div>
                        <h3 class="h-sm"><?= esc_html($t['title']) ?></h3>
                        <p class="muted"><?= esc_html($t['body']) ?></p>
                    </div>
                </div>
            <?php endforeach; ?>
        </div>
    </div>
</section>

<section class="section">
    <div class="wrap">
        <div class="stack" style="margin-bottom:40px">
            <span class="eyebrow">What we stand for</span>
            <?= gs_split('Simple, fast, affordable.', 'h2', 'h-lg', [2]) ?>
        </div>
        <div class="value-grid">
            <?php foreach ($values as $i => $v) : ?>
                <div class="value-card"<?= gs_reveal($i * 0.08) ?>>
                    <?= gs_icon($v['icon'], 28) ?>
                    <h3><?= esc_html($v['title']) ?></h3>
                    <p class="muted"><?= esc_html($v['body']) ?></p>
                </div>
            <?php endforeach; ?>
        </div>
        <div class="invest"<?= gs_reveal() ?>>
            <p>For information related to investing, please reach out to our corporate office at <a href="mailto:<?= esc_attr($brand['email']) ?>"><?= esc_html($brand['email']) ?></a>.</p>
            <a href="<?= esc_url(home_url('/locations/')) ?>" class="btn dark-btn">Visit a location <?= gs_icon('arrow-right', 18) ?></a>
        </div>
    </div>
</section>

<?php get_footer(); ?>
