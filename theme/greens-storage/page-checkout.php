<?php
// Cubby's checkout. "Rent" on a location page puts the unit in the cart and sends the
// visitor here; the address must match the storefront's checkout path in Cubby.
$brand = gs_brand();

gs_set_description('Finish renting your Greens Storage unit online: move-in date, lease and payment.');
get_header();

gs_page_hero([
    'eyebrow' => 'Checkout',
    'title' => 'Complete your rental.',
    'highlight' => [2],
    // Short heading: the form is what people came for.
    'compact' => true,
    'lede' => "Pick your move-in date, sign the lease and pay online. Need a hand? Call {$brand['phone']}.",
]);
?>

<section class="section checkout">
    <div class="wrap">
        <?php if (gs_cubby_key() !== '') : ?>
            <?php // Opened without a unit in the cart, Cubby shows an empty form; point people to where a rental starts. ?>
            <p class="muted checkout-start">Haven't picked a unit yet? <a href="<?= esc_url(home_url('/locations/')) ?>">Choose a location</a> and press Rent on the size you want.</p>
            <!-- The fallback shows only if Cubby's script never arrives (assets/css/cubby.css). -->
            <div class="cubby-box">
                <cubby-checkout></cubby-checkout>
                <div class="cubby-fallback">
                    <p>The checkout is taking longer than usual to load. Call us and we'll finish your rental over the phone.</p>
                    <a href="<?= esc_url($brand['phoneHref']) ?>" class="btn"><?= gs_icon('phone', 18) ?> <?= esc_html($brand['phone']) ?></a>
                </div>
            </div>
        <?php else : ?>
            <div class="stack">
                <p class="lede">Online rental isn't switched on yet. Call us and we'll set up your unit over the phone.</p>
                <div class="checkout-ctas">
                    <a href="<?= esc_url($brand['phoneHref']) ?>" class="btn"><?= gs_icon('phone', 18) ?> <?= esc_html($brand['phone']) ?></a>
                    <a href="<?= esc_url(home_url('/locations/')) ?>" class="btn ghost">Find a location <?= gs_icon('arrow-right', 18) ?></a>
                </div>
            </div>
        <?php endif; ?>
    </div>
</section>

<?php get_footer(); ?>
