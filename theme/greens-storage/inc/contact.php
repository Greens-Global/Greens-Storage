<?php
// Contact form: posts to admin-post.php and emails the corporate inbox.
// Result codes for ?sent=: 1 sent, 0 failed or invalid, 2 too many messages.

const GS_CONTACT_MAX_PER_WINDOW = 5;
const GS_CONTACT_WINDOW = 10 * MINUTE_IN_SECONDS;
const GS_CONTACT_MAX_LENGTH = ['name' => 100, 'email' => 254, 'phone' => 40, 'location' => 100, 'message' => 5000];

function gs_contact_url(array $args = []): string
{
    return add_query_arg($args, home_url('/contact/')) . '#form';
}

function gs_contact_done(int $sent): void
{
    wp_safe_redirect(gs_contact_url(['sent' => $sent]));
    exit;
}

// Rate limiting comes from the Greens Storage Core plugin (inc/hardening.php).
function gs_contact_over_limit(): bool
{
    if (!function_exists('gsc_rate_limited')) {
        return false;
    }
    if (gsc_rate_limited('contact', GS_CONTACT_MAX_PER_WINDOW)) {
        return true;
    }
    gsc_rate_hit('contact', GS_CONTACT_WINDOW);
    return false;
}

function gs_handle_contact(): void
{
    $nonce = isset($_POST['gs_contact_nonce']) ? sanitize_text_field(wp_unslash($_POST['gs_contact_nonce'])) : '';
    if (!wp_verify_nonce($nonce, 'gs_contact')) {
        gs_contact_done(0);
    }
    // Bots fill the hidden "website" field; pretend it worked.
    if (!empty($_POST['website'])) {
        gs_contact_done(1);
    }
    // Counted before validation, so junk submissions use up the allowance too.
    if (gs_contact_over_limit()) {
        gs_contact_done(2);
    }

    // A field posted as an array (email[]=x) is treated as empty instead of crashing.
    $raw = fn($k) => isset($_POST[$k]) && is_string($_POST[$k]) ? wp_unslash($_POST[$k]) : ''; // phpcs:ignore WordPress.Security.ValidatedSanitizedInput.InputNotSanitized -- sanitized per field below
    $fields = [
        // Quotes, brackets and separators would garble the Reply-To header.
        'name' => trim(str_replace(['<', '>', '"', ',', ';'], '', sanitize_text_field($raw('name')))),
        'email' => sanitize_email($raw('email')),
        'phone' => sanitize_text_field($raw('phone')),
        'location' => sanitize_text_field($raw('location')),
        'message' => sanitize_textarea_field($raw('message')),
    ];
    foreach (GS_CONTACT_MAX_LENGTH as $key => $max) {
        if (mb_strlen($fields[$key]) > $max) {
            gs_contact_done(0);
        }
    }
    ['name' => $name, 'email' => $email, 'phone' => $phone, 'location' => $location, 'message' => $message] = $fields;
    if (!$name || !is_email($email) || !$message) {
        gs_contact_done(0);
    }

    $subject = 'Website enquiry' . ($location ? " · {$location}" : '');
    $body = implode("\n", [
        "Name: {$name}",
        "Email: {$email}",
        "Phone: {$phone}",
        'Location: ' . ($location ?: 'Any'),
        '',
        $message,
    ]);
    $ok = wp_mail(gs_brand()['email'], $subject, $body, ["Reply-To: {$name} <{$email}>"]);
    gs_contact_done($ok ? 1 : 0);
}
add_action('admin_post_nopriv_gs_contact', 'gs_handle_contact');
add_action('admin_post_gs_contact', 'gs_handle_contact');
