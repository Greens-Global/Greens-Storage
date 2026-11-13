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
            <!-- Lime spotlight that glides to the hovered link and rests on the current page (app.js). -->
            <span class="nav-glide" aria-hidden="true"></span>
            <?php foreach ($nav as $n) :
                $kind = gs_nav_menu_kind($n['url']);
                $here = gs_is_current($n['url']);
                $menu_id = "nav-menu-{$kind}";
                ?>
                <div class="nav-item<?= $kind ? ' has-menu' : '' ?>">
                    <a href="<?= esc_url($n['url']) ?>" class="nav-link<?= $here ? ' active' : '' ?>"<?= $here ? ' aria-current="page"' : '' ?>>
                        <span class="nl-mask"><span data-text="<?= esc_attr($n['label']) ?>"><?= esc_html($n['label']) ?></span></span>
                    </a>
                    <?php if ($kind) : ?>
                        <button type="button" class="nav-caret" aria-expanded="false" aria-controls="<?= esc_attr($menu_id) ?>" aria-label="<?= esc_attr("Show {$n['label']} menu") ?>"><?= gs_icon('chevron-down', 15) ?></button>
                        <?php get_template_part('template-parts/nav-menu', null, ['kind' => $kind, 'id' => $menu_id, 'url' => $n['url']]); ?>
                    <?php endif; ?>
                </div>
            <?php endforeach; ?>
        </nav>
        <div class="actions">
            <a href="<?= esc_url($brand['phoneHref']) ?>" class="phone"><span class="phone-ico"><?= gs_icon('phone', 15) ?></span><span class="phone-text"><small>Call us</small><?= esc_html($brand['phone']) ?></span></a>
            <a href="<?= esc_url($brand['payUrl']) ?>" class="pay" target="_blank" rel="noreferrer"><?= gs_icon('credit-card', 15) ?> Pay bill</a>
            <a href="<?= esc_url(home_url('/locations/')) ?>" class="btn sm rent-btn">Rent now <?= gs_icon('arrow-right', 16) ?></a>
            <button class="menu-btn" aria-expanded="false" aria-controls="mobile-menu" aria-label="Menu"><?= gs_icon('menu', 22) ?></button>
        </div>
        <!-- Fills along the bottom edge of the bar as the page scrolls (app.js). -->
        <span class="bar-progress-track" aria-hidden="true"><span class="bar-progress"></span></span>
    </div>
</header>

<div class="mobile-menu slats" id="mobile-menu" hidden>
    <ul>
        <?php foreach (array_merge([['url' => home_url('/'), 'label' => 'Home']], $nav) as $i => $n) : ?>
            <li style="--i:<?= (int) $i ?>"><a href="<?= esc_url($n['url']) ?>"><?= esc_html($n['label']) ?></a></li>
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
