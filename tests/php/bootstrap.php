<?php
// Loads the theme files that are plain PHP (no WordPress calls at load time) so their
// functions can be tested without a WordPress install.

require dirname(__DIR__, 2) . '/vendor/autoload.php';

define('GS_URI', 'https://example.test/wp-content/themes/greens-storage');

require dirname(__DIR__, 2) . '/theme/greens-storage/inc/units.php';
require dirname(__DIR__, 2) . '/theme/greens-storage/inc/data.php';
require dirname(__DIR__, 2) . '/theme/greens-storage/inc/cubby.php';
