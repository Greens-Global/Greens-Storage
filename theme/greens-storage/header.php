<?php
$brand = gs_brand();
$nav = gs_nav();
?><!doctype html>
<html <?php language_attributes(); ?>>
<head>
<meta charset="<?php bloginfo('charset'); ?>">
<meta name="viewport" content="width=device-width, initial-scale=1">
<script>document.documentElement.classList.add('js')</script>
<?php wp_head(); ?>
</head>
<body <?php body_class(); ?>>
<?php wp_body_open(); ?>
<a class="sr-only skip-link" href="#main">Skip to content</a>

<header class="site-header">
    <div class="bar">
        <?php // The logo SVG names itself "Greens Storage", matching what's written in it. ?>
        <a href="<?= esc_url(home_url('/')) ?>" class="brand"><?= gs_logo('logo', 'dark') ?></a>
        <nav class="links" aria-label="Main">
            <?php foreach ($nav as $n) : ?>
                <a href="<?= esc_url($n['url']) ?>" class="nav-link<?= gs_is_current($n['url']) ? ' active' : '' ?>"<?= gs_is_current($n['url']) ? ' aria-current="page"' : '' ?>>
                    <span class="nl-mask"><span data-text="<?= esc_attr($n['label']) ?>"><?= esc_html($n['label']) ?></span></span>
                </a>
            <?php endforeach; ?>
        </nav>
        <div class="actions">
            <a href="<?= esc_url($brand['phoneHref']) ?>" class="phone"><?= gs_icon('phone', 16) ?> <?= esc_html($brand['phone']) ?></a>
            <a href="<?= esc_url($brand['payUrl']) ?>" class="pay" target="_blank" rel="noreferrer">Pay bill</a>
            <a href="<?= esc_url(home_url('/locations/')) ?>" class="btn sm">Rent now</a>
            <button class="menu-btn" aria-expanded="false" aria-controls="mobile-menu" aria-label="Menu"><?= gs_icon('menu', 22) ?></button>
        </div>
    </div>
</header>

<div class="mobile-menu slats" id="mobile-menu" hidden>
    <ul>
        <?php foreach (array_merge([['url' => home_url('/'), 'label' => 'Home']], $nav) as $i => $n) : ?>
            <li style="--i:<?= $i ?>"><a href="<?= esc_url($n['url']) ?>"><?= esc_html($n['label']) ?></a></li>
        <?php endforeach; ?>
    </ul>
    <div class="mobile-foot">
        <div class="mobile-locs">
            <?php foreach (gs_locations() as $l) : ?>
                <a href="<?= esc_url($l['url']) ?>"><?= esc_html($l['city']) ?></a>
            <?php endforeach; ?>
        </div>
        <a href="<?= esc_url($brand['phoneHref']) ?>" class="btn"><?= gs_icon('phone', 18) ?> <?= esc_html($brand['phone']) ?></a>
        <a href="<?= esc_url($brand['payUrl']) ?>" class="btn ghost" target="_blank" rel="noreferrer">Pay bill online <?= gs_icon('arrow-up-right', 18) ?></a>
    </div>
</div>

<!-- Roll-up door: lifts as each page loads and drops before leaving (assets/js/app.js). -->
<div class="door-transition slats slats-dark" aria-hidden="true"><span class="door-handle"></span></div>

<main id="main" class="page">
