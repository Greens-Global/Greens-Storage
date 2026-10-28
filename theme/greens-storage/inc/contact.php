<?php
// Contact form: posts to admin-post.php and emails the corporate inbox.

function gs_contact_url(array $args = []): string
{
    return add_query_arg($args, home_url('/contact/')) . '#form';
}

function gs_handle_contact(): void
{
    if (!wp_verify_nonce($_POST['gs_contact_nonce'] ?? '', 'gs_contact')) {
        wp_safe_redirect(gs_contact_url(['sent' => 0]));
        exit;
    }
    // Bots fill the hidden "website" field; pretend it worked.
    if (!empty($_POST['website'])) {
        wp_safe_redirect(gs_contact_url(['sent' => 1]));
        exit;
    }

    $f = fn($k) => sanitize_text_field(wp_unslash($_POST[$k] ?? ''));
    $name = $f('name');
    $email = sanitize_email(wp_unslash($_POST['email'] ?? ''));
    $phone = $f('phone');
    $location = $f('location');
    $message = sanitize_textarea_field(wp_unslash($_POST['message'] ?? ''));

    if (!$name || !is_email($email) || !$message) {
        wp_safe_redirect(gs_contact_url(['sent' => 0]));
        exit;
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

    wp_safe_redirect(gs_contact_url(['sent' => $ok ? 1 : 0]));
    exit;
}
add_action('admin_post_nopriv_gs_contact', 'gs_handle_contact');
add_action('admin_post_gs_contact', 'gs_handle_contact');
