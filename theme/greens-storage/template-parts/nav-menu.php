<?php
// Dropdown panel under a header nav item (header.php). Opens on hover, keyboard
// focus, or the chevron button (assets/js/app.js).
// Args: kind ('locations' | 'types'), id (element id), url (the item's own page).
$kind = $args['kind'] ?? '';
$menu_id = $args['id'] ?? '';
$all_url = $args['url'] ?? '';
?>
<div class="nav-menu nav-menu-<?= esc_attr($kind) ?>" id="<?= esc_attr($menu_id) ?>">
    <?php if ($kind === 'locations') : $locations = gs_locations(); ?>
        <div class="nm-head">
            <span class="eyebrow"><?= count($locations) ?> California locations</span>
            <a href="<?= esc_url($all_url) ?>" class="nm-all">View all on the map <?= gs_icon('arrow-right', 15) ?></a>
        </div>
        <ul class="nm-grid">
            <?php foreach ($locations as $l) : ?>
                <li>
                    <a href="<?= esc_url($l['url']) ?>" class="nm-item">
                        <img class="nm-thumb" src="<?= esc_url($l['photos'][0]['thumb']) ?>" alt="" width="56" height="56" loading="lazy">
                        <span class="nm-text">
                            <strong><?= esc_html($l['city']) ?></strong>
                            <small><?= esc_html($l['region']) ?></small>
                            <small class="nm-sub"><?= esc_html("{$l['address']}, {$l['cityLine']}") ?></small>
                        </span>
                    </a>
                </li>
            <?php endforeach; ?>
        </ul>
        <div class="nm-foot">
            <span><?= gs_icon('key-round', 15) ?> Gate access 6 AM – 10 PM, every day</span>
            <a href="<?= esc_url(home_url('/contact/')) ?>">Not sure which yard? Ask us <?= gs_icon('arrow-right', 14) ?></a>
        </div>
    <?php elseif ($kind === 'types') : ?>
        <div class="nm-head">
            <span class="eyebrow">Storage types</span>
            <a href="<?= esc_url($all_url) ?>" class="nm-all">Compare all types <?= gs_icon('arrow-right', 15) ?></a>
        </div>
        <ul class="nm-grid">
            <?php foreach (gs_storage_types() as $t) : ?>
                <li>
                    <a href="<?= esc_url($t['url']) ?>" class="nm-item">
                        <span class="nm-ico"><?= gs_icon($t['icon'], 20) ?></span>
                        <span class="nm-text">
                            <strong><?= esc_html($t['name']) ?></strong>
                            <small class="nm-sub"><?= esc_html($t['short']) ?></small>
                        </span>
                    </a>
                </li>
            <?php endforeach; ?>
        </ul>
        <div class="nm-foot">
            <span><?= gs_icon('ruler', 15) ?> Units from 25 to 300+ sq ft</span>
            <a href="<?= esc_url(home_url('/size-guide/')) ?>">Find your size <?= gs_icon('arrow-right', 14) ?></a>
        </div>
    <?php endif; ?>
</div>
