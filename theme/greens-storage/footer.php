<?php
$brand = gs_brand();
?>
</main>

<footer class="site-footer">
    <div class="wrap">
        <!-- One compact dark band, not a poster-sized heading: the ask, and the two ways to act on it. -->
        <div class="foot-cta">
            <h2 class="h-md">Need space? <span class="accent">Let's open a door.</span></h2>
            <div class="foot-cta-actions">
                <?php // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- link built from escaped parts ?>
                <?= gs_magnetic('<a href="' . esc_url(home_url('/locations/')) . '" class="btn">Find a unit ' . gs_icon('arrow-right', 18) . '</a>') ?>
                <a href="<?= esc_url($brand['phoneHref']) ?>" class="btn ghost"><?= gs_icon('phone', 18) ?> <?= esc_html($brand['phone']) ?></a>
            </div>
        </div>

        <div class="foot-cols">
            <div class="foot-brand">
                <?= gs_logo('foot-logo', 'dark') ?>
                <p>The storage arm of Greens Global, a family-owned Southern California company operating since <?= esc_html($brand['parentSince']) ?>.</p>
                <a href="mailto:<?= esc_attr($brand['email']) ?>" class="foot-mail"><?= gs_icon('mail', 16) ?> <?= esc_html($brand['email']) ?></a>
            </div>
            <div>
                <h3>Locations</h3>
                <ul>
                    <?php foreach (gs_locations() as $l) : ?>
                        <li>
                            <a href="<?= esc_url($l['url']) ?>"><?= esc_html($l['city']) ?></a>
                            <a href="<?= esc_url(gs_tel($l['phone'])) ?>" class="foot-phone"><?= esc_html($l['phone']) ?></a>
                        </li>
                    <?php endforeach; ?>
                </ul>
            </div>
            <div class="foot-storage">
                <h3>Storage</h3>
                <ul>
                    <?php foreach (gs_storage_types() as $t) : ?>
                        <li><a href="<?= esc_url($t['url']) ?>"><?= esc_html($t['name']) ?></a></li>
                    <?php endforeach; ?>
                </ul>
            </div>
            <div>
                <h3>Resources</h3>
                <ul>
                    <li><a href="<?= esc_url(home_url('/size-guide/')) ?>">Size guide</a></li>
                    <li><a href="<?= esc_url(home_url('/faq/')) ?>">FAQ</a></li>
                    <li><a href="<?= esc_url(home_url('/about/')) ?>">About us</a></li>
                    <li><a href="<?= esc_url(home_url('/contact/')) ?>">Contact</a></li>
                    <li><a href="<?= esc_url($brand['payUrl']) ?>" target="_blank" rel="noreferrer">Pay bill online <?= gs_icon('arrow-up-right', 14) ?></a></li>
                </ul>
            </div>
        </div>

        <!-- Fine print in one block: the fees on a line, then the legal line. -->
        <div class="foot-legal">
            <ul class="foot-fees">
                <?php foreach (gs_fees() as $f) : ?>
                    <li><?= esc_html($f) ?></li>
                <?php endforeach; ?>
            </ul>
            <div class="foot-legal-row">
                <span>© <?= esc_html(wp_date('Y')) ?> Greens Storage. All rights reserved.</span>
                <span>Unit sizes are approximate. Inspect your unit before renting.</span>
            </div>
        </div>
    </div>
</footer>

<?php wp_footer(); ?>
</body>
</html>
