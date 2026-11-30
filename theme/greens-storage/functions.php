<?php
// Greens Storage theme bootstrap. The content model (locations, storage types, FAQs,
// their edit screens and the starter import) lives in the Greens Storage Core plugin,
// so it survives a theme change; this theme is presentation only.

// One version number, from the theme header in style.css; it also busts asset caches.
define('GS_VERSION', wp_get_theme(get_template())->get('Version'));
define('GS_DIR', get_template_directory());
define('GS_URI', get_template_directory_uri());

require GS_DIR . '/inc/units.php';
require GS_DIR . '/inc/data.php';
require GS_DIR . '/inc/cubby.php';
require GS_DIR . '/inc/template-tags.php';
require GS_DIR . '/inc/setup.php';
require GS_DIR . '/inc/customizer.php';
require GS_DIR . '/inc/contact.php';

// Without the plugin there are no locations or storage types to show.
add_action('admin_notices', function () {
    if (post_type_exists('location') || !current_user_can('activate_plugins')) {
        return;
    }
    printf(
        '<div class="notice notice-error"><p>The Greens Storage theme needs the <strong>Greens Storage Core</strong> plugin for its locations, storage types and FAQs. <a href="%s">Activate it on the Plugins screen.</a></p></div>',
        esc_url(admin_url('plugins.php'))
    );
});
