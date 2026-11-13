<?php
$brand = gs_brand();

// Read-only values from links (the form's own result code and the "Check availability"
// prefill), so no nonce is involved; the form submission itself is nonce-checked.
// phpcs:disable WordPress.Security.NonceVerification.Recommended
$sent = isset($_GET['sent']) ? (int) $_GET['sent'] : null;

// "Check availability" on a location page links here with ?facility=City&unit=10x10.
// Only a known city is accepted; the size becomes a starter message.
$cities = array_column(gs_locations(), 'city');
$want_city = sanitize_text_field(wp_unslash($_GET['facility'] ?? ''));
$pick_city = in_array($want_city, $cities, true) ? $want_city : '';
$want_size = sanitize_text_field(wp_unslash($_GET['unit'] ?? ''));
// phpcs:enable
$size = $want_size === 'vehicle' ? null : gs_find_size($want_size);
$what = $want_size === 'vehicle' ? 'RV, car or boat parking' : ($size ? "a {$size['label']} unit" : '');
$starter = $what ? "Hi, I'd like to check availability for {$what}" . ($pick_city ? " at Greens Storage {$pick_city}" : '') . '.' : '';

gs_set_description('Ask a question, get advice on sizes, or give us feedback. Call the location nearest you or send a message.');
get_header();

gs_page_hero([
    'eyebrow' => 'Contact',
    'title' => 'Talk to a storage expert.',
    'highlight' => [3, 4],
    'lede' => 'Ask a question, get advice on sizes, or give us feedback. Fill out the form or call the location nearest you.',
]);
?>

<section class="section" id="form">
    <div class="wrap contact-grid">
        <div class="contact-form-card"<?= gs_reveal() ?>>
            <?php if ($sent === 1) : ?>
                <div class="contact-ok">
                    <span class="ok-ico"><?= gs_icon('check', 28) ?></span>
                    <h2 class="h-sm">Thanks, we got your message</h2>
                    <p class="muted">Someone from the team will get back to you soon. In a hurry? Call <?= esc_html($brand['phone']) ?>.</p>
                    <a class="btn dark-btn" href="<?= esc_url(home_url('/contact/')) ?>">Back to the form</a>
                </div>
            <?php else : ?>
                <?php if ($sent === 0) : ?>
                    <p class="contact-error">We couldn't send that. Please check the form and try again, or email <a href="mailto:<?= esc_attr($brand['email']) ?>"><?= esc_html($brand['email']) ?></a>.</p>
                <?php elseif ($sent === 2) : ?>
                    <p class="contact-error">You've sent several messages in a short time. Please wait a few minutes, or call <a href="<?= esc_url($brand['phoneHref']) ?>"><?= esc_html($brand['phone']) ?></a>.</p>
                <?php endif; ?>
                <form method="post" action="<?= esc_url(admin_url('admin-post.php')) ?>" class="contact-form">
                    <input type="hidden" name="action" value="gs_contact">
                    <?php wp_nonce_field('gs_contact', 'gs_contact_nonce'); ?>
                    <!-- honeypot: humans never see this field -->
                    <label class="sr-only" aria-hidden="true">Website <input type="text" name="website" tabindex="-1" autocomplete="off"></label>
                    <div class="field-row">
                        <label class="field"><span>Name</span><input required name="name" autocomplete="name" maxlength="<?= (int) GS_CONTACT_MAX_LENGTH['name'] ?>"></label>
                        <label class="field"><span>Phone</span><input name="phone" type="tel" autocomplete="tel" maxlength="<?= (int) GS_CONTACT_MAX_LENGTH['phone'] ?>"></label>
                    </div>
                    <label class="field"><span>Email</span><input required name="email" type="email" autocomplete="email" maxlength="<?= (int) GS_CONTACT_MAX_LENGTH['email'] ?>"></label>
                    <label class="field">
                        <span>Location</span>
                        <select name="location">
                            <option value="">Any location</option>
                            <?php foreach ($cities as $city) : ?><option value="<?= esc_attr($city) ?>"<?php selected($city, $pick_city); ?>><?= esc_html($city) ?></option><?php endforeach; ?>
                        </select>
                    </label>
                    <label class="field"><span>How can we help?</span><textarea required rows="5" name="message" maxlength="<?= (int) GS_CONTACT_MAX_LENGTH['message'] ?>"><?= esc_textarea($starter) ?></textarea></label>
                    <button type="submit" class="btn">Send message <?= gs_icon('arrow-right', 18) ?></button>
                </form>
            <?php endif; ?>
        </div>

        <div class="contact-side">
            <div class="contact-corp panel-lime"<?= gs_reveal() ?>>
                <span class="eyebrow">Corporate office</span>
                <a href="<?= esc_url($brand['phoneHref']) ?>"><?= gs_icon('phone', 18) ?> <?= esc_html($brand['phone']) ?></a>
                <a href="mailto:<?= esc_attr($brand['email']) ?>"><?= gs_icon('mail', 18) ?> <?= esc_html($brand['email']) ?></a>
            </div>
            <?php foreach (gs_locations() as $i => $l) : ?>
                <div class="contact-loc"<?= gs_reveal($i * 0.05) ?>>
                    <div>
                        <strong><?= esc_html($l['city']) ?></strong>
                        <span><?= gs_icon('map-pin', 13) ?> <?= esc_html("{$l['address']}, {$l['cityLine']}") ?></span>
                    </div>
                    <a href="<?= esc_url(gs_tel($l['phone'])) ?>" class="pill"><?= gs_icon('phone', 14) ?> <?= esc_html($l['phone']) ?></a>
                </div>
            <?php endforeach; ?>
        </div>
    </div>
</section>

<?php get_footer(); ?>
