<?php
$brand = gs_brand();

gs_set_description('Move-in, leases, access, payments and fees: answers to common questions about Greens Storage.');
get_header();

gs_page_hero([
    'eyebrow' => 'FAQ',
    'title' => 'Questions, answered.',
    'highlight' => [1],
    'lede' => "Move-in, leases, access, payments and fees. If you don't see your question here, our managers are a phone call away.",
]);
?>

<section class="section">
    <div class="wrap faq-page">
        <?php gs_accordion(gs_faqs()); ?>
        <aside class="faq-side">
            <div class="faq-help panel-lime"<?= gs_reveal() ?>>
                <h2 class="h-sm">Still unsure?</h2>
                <p class="muted">Talk to a storage expert. We'll help you pick a size and a location.</p>
                <a href="<?= esc_url($brand['phoneHref']) ?>" class="btn"><?= gs_icon('phone', 18) ?> <?= esc_html($brand['phone']) ?></a>
                <a href="mailto:<?= esc_attr($brand['email']) ?>" class="faq-mail"><?= gs_icon('mail', 16) ?> <?= esc_html($brand['email']) ?></a>
            </div>
            <div class="faq-fees"<?= gs_reveal(0.1) ?>>
                <h3>Good to know before move-in</h3>
                <ul class="check-list">
                    <?php foreach (gs_fees() as $f) : ?><li class="fine"><?= esc_html($f) ?></li><?php endforeach; ?>
                </ul>
                <a href="<?= esc_url(home_url('/size-guide/')) ?>" class="faq-link">Open the size guide <?= gs_icon('arrow-right', 16) ?></a>
            </div>
        </aside>
    </div>
</section>

<?php get_footer(); ?>
