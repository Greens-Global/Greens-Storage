<?php
// Security hardening that doesn't depend on the host. Server-level protection (HTTPS,
// firewall, backups) is set up with hosting; see README "Before launch".

defined('ABSPATH') || exit;

const GSC_LOGIN_MAX_FAILS = 5;
const GSC_LOGIN_LOCKOUT = 15 * MINUTE_IN_SECONDS;

// No theme or plugin editing from wp-admin: a stolen admin login can't become code on
// the server. wp-config.php can still turn it back on before this runs.
if (!defined('DISALLOW_FILE_EDIT')) {
    define('DISALLOW_FILE_EDIT', true);
}

// XML-RPC is an old remote-publishing API the site doesn't use and a favourite target
// for password guessing and pingback abuse. Refuse it outright.
if (defined('XMLRPC_REQUEST') && XMLRPC_REQUEST) {
    http_response_code(403);
    header('Content-Type: text/plain; charset=utf-8');
    exit('XML-RPC is disabled on this site.');
}
add_filter('xmlrpc_enabled', '__return_false');
add_filter('wp_headers', function (array $headers) {
    unset($headers['X-Pingback']);
    return $headers;
});
remove_action('wp_head', 'rsd_link');

// Don't advertise the WordPress version.
remove_action('wp_head', 'wp_generator');
add_filter('the_generator', '__return_empty_string');

// Browser-side protections on every front-end page.
add_action('send_headers', function () {
    header('X-Content-Type-Options: nosniff');
    header('X-Frame-Options: SAMEORIGIN');
    header('Referrer-Policy: strict-origin-when-cross-origin');
    // "Near me" on the search box needs location on our own pages; nothing needs a camera or mic.
    header('Permissions-Policy: geolocation=(self), camera=(), microphone=(), usb=()');
    if (is_ssl()) {
        header('Strict-Transport-Security: max-age=31536000');
    }
});

// --- Usernames stay private: half of a login is the username. ---------------------

// /?author=1 would redirect to /author/<username>/. The site has no author pages.
add_action('template_redirect', function () {
    if (is_author()) {
        wp_safe_redirect(home_url('/'), 301);
        exit;
    }
}, 1);

// The users REST endpoints list every account to anyone; keep them for signed-in staff
// (the block editor uses them).
add_filter('rest_pre_dispatch', function ($result, $server, WP_REST_Request $request) {
    // REST routes match case-insensitively, so /wp/v2/USERS must be caught too.
    if (!is_user_logged_in() && preg_match('#^/wp/v2/users(/|$)#i', $request->get_route())) {
        return new WP_Error('rest_forbidden', 'Sorry, you are not allowed to do that.', ['status' => 401]);
    }
    return $result;
}, 10, 3);

// The users sitemap and oEmbed author fields leak usernames too.
add_filter('wp_sitemaps_add_provider', fn($provider, string $name) => $name === 'users' ? false : $provider, 10, 2);
add_filter('oembed_response_data', function (array $data) {
    unset($data['author_name'], $data['author_url']);
    return $data;
});

// --- Login: one vague error, and a lockout after repeated failures. ----------------

// "Unknown username" vs "wrong password" tells a guesser which usernames exist.
add_filter('authenticate', function ($user) {
    if (is_wp_error($user) && array_intersect($user->get_error_codes(), ['invalid_username', 'invalid_email', 'incorrect_password'])) {
        return new WP_Error('invalid_login', '<strong>Error:</strong> The username or password is incorrect.');
    }
    return $user;
}, 98);

// Runs after the password check, so a correct password doesn't get through a lockout.
add_filter('authenticate', function ($user) {
    if (gsc_rate_limited('login', GSC_LOGIN_MAX_FAILS)) {
        return new WP_Error('too_many_attempts', '<strong>Error:</strong> Too many failed sign-in attempts. Please wait 15 minutes and try again.');
    }
    return $user;
}, 99);
// Attempts during a lockout also fire wp_login_failed; not counting them keeps the
// lockout at 15 minutes instead of restarting it on every retry.
add_action('wp_login_failed', function () {
    if (!gsc_rate_limited('login', GSC_LOGIN_MAX_FAILS)) {
        gsc_rate_hit('login', GSC_LOGIN_LOCKOUT);
    }
});
add_action('wp_login', fn() => gsc_rate_reset('login'));

// --- Rate limiting by visitor, used by the login and the theme's contact form. -----

// Behind a proxy or CDN every visitor shares its address; when hosting adds one, return
// the real client IP from its trusted header with this filter.
function gsc_client_ip(): string
{
    $ip = isset($_SERVER['REMOTE_ADDR']) ? sanitize_text_field(wp_unslash($_SERVER['REMOTE_ADDR'])) : '';
    return (string) apply_filters('gsc_client_ip', $ip);
}

// IPs are hashed so the database never stores them.
function gsc_rate_key(string $bucket): string
{
    return 'gsc_rl_' . $bucket . '_' . substr(hash_hmac('sha256', gsc_client_ip(), wp_salt('nonce')), 0, 24);
}

function gsc_rate_limited(string $bucket, int $max): bool
{
    return (int) get_transient(gsc_rate_key($bucket)) >= $max;
}

// Counts one attempt; the window restarts with each attempt.
function gsc_rate_hit(string $bucket, int $window): void
{
    $key = gsc_rate_key($bucket);
    set_transient($key, (int) get_transient($key) + 1, $window);
}

function gsc_rate_reset(string $bucket): void
{
    delete_transient(gsc_rate_key($bucket));
}
