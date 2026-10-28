<?php
// Greens Storage theme bootstrap.

define('GS_VERSION', '1.0.0');
define('GS_DIR', get_template_directory());
define('GS_URI', get_template_directory_uri());

require GS_DIR . '/inc/units.php';
require GS_DIR . '/inc/content-types.php';
require GS_DIR . '/inc/data.php';
require GS_DIR . '/inc/template-tags.php';
require GS_DIR . '/inc/setup.php';
require GS_DIR . '/inc/customizer.php';
require GS_DIR . '/inc/contact.php';

if (is_admin()) {
    require GS_DIR . '/inc/admin-fields.php';
}
if (is_admin() || (defined('WP_CLI') && WP_CLI)) {
    require GS_DIR . '/inc/seed.php';
}
