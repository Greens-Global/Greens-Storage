<?php
// Any size works here, e.g. /size-guide/?size=10x40 or ?size=12x40-parking
$param = sanitize_text_field(wp_unslash($_GET['size'] ?? '')); // phpcs:ignore WordPress.Security.NonceVerification.Recommended -- read-only link parameter
$initial = gs_find_size($param) ? $param : null;
$tips = [
    ['icon' => 'sofa', 'title' => 'List the big pieces', 'body' => 'Beds, sofas, dressers and appliances set the footprint. Everything else fits around them.'],
    ['icon' => 'box', 'title' => 'Count your boxes', 'body' => 'A standard medium moving box is about 1.5 ft on a side. Stack heavy ones low.'],
    ['icon' => 'footprints', 'title' => 'Leave a walkway', 'body' => 'Plan a path down the middle so you can reach things at the back without unpacking.'],
    ['icon' => 'list-checks', 'title' => 'When in doubt, call', 'body' => 'Our managers size units every day. A two-minute call saves a second trip.'],
];

gs_set_description('Our units range from a 25 sq ft closet to a 300+ sq ft garage. Pick a size and watch it load up at true proportions.');
get_header();

gs_page_hero([
    'eyebrow' => 'Size guide',
    'title' => 'See it before you store it.',
    'highlight' => [3, 4],
    'lede' => 'Our units range from a 25 sq ft closet to a 300+ sq ft garage. Pick a size below: the door rolls up and the unit loads at true proportions.',
]);
?>

<section class="section sg-picker sp-showroom">
    <div class="wrap">
        <h2 class="sr-only">Interactive size picker</h2>
        <?php get_template_part('template-parts/size-picker', null, ['initial' => $initial]); ?>
        <!-- Packing tips. size-picker.js moves this card under the size list, so the advice sits
             beside the unit while a size is being chosen; without scripts it shows right here. -->
        <aside class="sp-tips" data-sp-tips aria-labelledby="sp-tips-title">
            <span class="eyebrow">Packing smart</span>
            <h2 class="sp-tips-title" id="sp-tips-title">Four ways to size it right.</h2>
            <ol class="sp-tips-list">
                <?php foreach ($tips as $t) : ?>
                    <li class="sp-tip">
                        <span class="sp-tip-ico"><?= gs_icon($t['icon'], 18) ?></span>
                        <div>
                            <h3 class="sp-tip-title"><?= esc_html($t['title']) ?></h3>
                            <p class="sp-tip-body"><?= esc_html($t['body']) ?></p>
                        </div>
                    </li>
                <?php endforeach; ?>
            </ol>
        </aside>
    </div>
</section>

<section class="section sg-table-sec">
    <div class="wrap">
        <div class="sg-head">
            <span class="eyebrow">Side by side</span>
            <?= gs_split('Every size at a glance.', 'h2', 'h-lg', [3]) ?>
        </div>
        <div class="sg-table" role="table" aria-label="Unit size comparison">
            <div class="sg-row sg-th" role="row">
                <span role="columnheader">Unit</span>
                <span role="columnheader">Size</span>
                <span role="columnheader">Feels like</span>
                <span role="columnheader">Holds</span>
                <span role="columnheader">Move with</span>
            </div>
            <?php $i = 0; foreach (gs_sizes() as $unit) : if ($unit['kind'] !== 'storage') continue; ?>
                <div class="sg-row" role="row"<?= gs_reveal($i++ * 0.05) ?>>
                    <span role="cell" class="sg-img"><img src="<?= esc_url($unit['img']) ?>" alt="<?= esc_attr($unit['id']) ?> unit illustration" loading="lazy"></span>
                    <span role="cell" class="sg-size"><strong><?= esc_html($unit['label']) ?></strong><small><?= esc_html($unit['sqft']) ?> sq ft · ~<?= esc_html(number_format($unit['cuft'])) ?> cu ft</small></span>
                    <span role="cell"><?= esc_html($unit['compare']) ?></span>
                    <span role="cell"><?= esc_html($unit['holds']) ?></span>
                    <span role="cell"><?= esc_html($unit['truck']) ?></span>
                </div>
            <?php endforeach; ?>
        </div>
        <p class="fine sg-disclaimer">Unit sizes are approximate and vary slightly by facility. Please inspect your unit before renting.</p>
    </div>
</section>

<section class="section sg-vehicle alt">
    <div class="wrap two-col">
        <div class="sg-vehicle-img"<?= gs_reveal() ?>><img src="<?= esc_url(gs_unit_img('vehicle.png')) ?>" alt="Vehicle parking illustration" loading="lazy"></div>
        <div class="stack">
            <span class="eyebrow">Vehicle parking</span>
            <?= gs_split('Got a boat, RV or project car?', 'h2', 'h-lg', [3, 4]) ?>
            <p class="muted">Free up garage space and keep the HOA happy. Every Greens location offers RV, car and boat parking, with covered spaces in Escondido and enclosed RV units with 12 and 14 ft doors in Valley Center.</p>
            <a href="<?= esc_url(home_url('/storage-types/rv-boat/')) ?>" class="btn">RV & boat storage <?= gs_icon('arrow-right', 18) ?></a>
        </div>
    </div>
</section>

<?php get_footer(); ?>
