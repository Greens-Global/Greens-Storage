<?php
/**
 * Plugin Name:       Greens Storage Core
 * Description:       Content for the Greens Storage site: locations, storage types and FAQs, their edit screens, the starter-content import, and security hardening. Kept out of the theme so the content survives a theme change.
 * Version:           1.0.0
 * Requires at least: 6.5
 * Requires PHP:      8.1
 * Author:            Greens Global
 * Text Domain:       greens-storage-core
 */

defined('ABSPATH') || exit;

define('GSC_VERSION', '1.0.0');
define('GSC_DIR', __DIR__);
define('GSC_URI', plugins_url('', __FILE__));

require GSC_DIR . '/inc/hardening.php';
require GSC_DIR . '/inc/content-types.php';

if (is_admin()) {
    require GSC_DIR . '/inc/admin-fields.php';
}
if (is_admin() || (defined('WP_CLI') && WP_CLI)) {
    require GSC_DIR . '/inc/seed.php';
}

// /locations/… and /storage-types/… need fresh rewrite rules when the post types appear or go.
register_activation_hook(__FILE__, function () {
    gsc_register_content_types();
    flush_rewrite_rules();
});
register_deactivation_hook(__FILE__, 'flush_rewrite_rules');
