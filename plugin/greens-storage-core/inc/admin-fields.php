<?php
// Edit screens for locations, storage types and FAQs. Each field is stored as post
// meta "gs_<key>"; lists are one item per line so staff never deal with markup.

defined('ABSPATH') || exit;

const GS_ICON_CHOICES = [
    'thermometer' => 'Thermometer',
    'truck' => 'Truck',
    'caravan' => 'Caravan',
    'building-2' => 'Building',
    'bell-ring' => 'Bell',
    'clock' => 'Clock',
    'briefcase' => 'Briefcase',
    'cctv' => 'Camera',
    'shield-check' => 'Shield',
    'key-round' => 'Key',
    'ruler' => 'Ruler',
    'box' => 'Box',
];

function gs_fields(string $post_type): array
{
    switch ($post_type) {
        case 'location':
            return [
                'Basics' => [
                    'address' => ['Street address', 'text', 'e.g. 25260 North Centre City Parkway'],
                    'city_line' => ['City, state and ZIP', 'text', 'e.g. Escondido, CA 92026. The state and ZIP are read from this.'],
                    'phone' => ['Phone', 'text'],
                    'region' => ['Region', 'text', 'e.g. San Diego County. Leave empty to show the state.'],
                    'lat' => ['Latitude', 'text', 'For the map pin, e.g. 33.178'],
                    'lng' => ['Longitude', 'text', 'e.g. -117.098'],
                    'cubby_facility' => ['Cubby facility ID', 'text', 'Leave empty to use greens-storage-<this page\'s slug>, e.g. greens-storage-escondido. Fill in only if this facility has a different ID in Cubby.'],
                ],
                'Page copy' => [
                    'headline' => ['Headline', 'text', 'e.g. Premium RV, Boat & Self Storage in Escondido'],
                    'directions' => ['About / directions', 'textarea', 'Shown under the headline at the top of the page.'],
                    'serves' => ['Areas served', 'lines', 'One town per line.'],
                ],
                'Hours' => [
                    'office' => ['Office hours', 'lines', 'One row per line: days | hours, e.g. Mon – Sat | 8:30 AM – 5:30 PM'],
                    'access' => ['Gate access', 'text', 'e.g. Daily 6:00 AM – 10:00 PM'],
                ],
                'Features' => [
                    'features' => ['Features', 'lines', 'One per line. The first four show on the locations list.'],
                    'services' => ['On-site services', 'lines', 'One per line.'],
                    'extras' => ['Also here', 'lines', 'One per line.'],
                    'types' => ['Storage types offered', 'types'],
                ],
                'Photos' => [
                    'photos' => ['Gallery', 'gallery', 'The first photo is used on cards. Drag to reorder.'],
                    'hero' => ['Home page photo', 'image', 'Optional. Shown in the photo mosaic at the top of the home page. Defaults to the first gallery photo. Use a sharp photo.'],
                    'hero_rank' => ['Home photo order', 'number', 'Lower numbers come first; the lowest gets the big tile.'],
                ],
            ];
        case 'storage_type':
            return [
                'Details' => [
                    'icon' => ['Icon', 'icon'],
                    'short' => ['One-line summary', 'text', 'Shown on cards, e.g. Park right at your door. Load, lock, leave.'],
                    'body' => ['Description', 'textarea'],
                    'points' => ['Key points', 'lines', 'Four short points, one per line.'],
                ],
            ];
        case 'faq':
            return [
                'Answer' => [
                    'answer' => ['Answer', 'textarea'],
                ],
            ];
    }
    return [];
}

add_action('add_meta_boxes', function (string $post_type) {
    $titles = ['location' => 'Location details', 'storage_type' => 'Storage type details', 'faq' => 'Answer'];
    if (!isset($titles[$post_type])) {
        return;
    }
    add_meta_box('gs_fields', $titles[$post_type], 'gs_render_fields', $post_type, 'normal', 'high');
});

function gs_render_fields(WP_Post $post): void
{
    wp_nonce_field('gs_fields', 'gs_fields_nonce');
    foreach (gs_fields($post->post_type) as $group => $fields) {
        echo '<h3 class="gs-group">' . esc_html($group) . '</h3><table class="form-table gs-fields"><tbody>';
        foreach ($fields as $key => $def) {
            [$label, $type] = $def;
            $help = $def[2] ?? '';
            $name = "gs_{$key}";
            $value = get_post_meta($post->ID, $name, true);
            echo '<tr><th><label for="' . esc_attr($name) . '">' . esc_html($label) . '</label></th><td>';
            gs_render_field($name, $type, $value);
            if ($help) {
                echo '<p class="description">' . esc_html($help) . '</p>';
            }
            echo '</td></tr>';
        }
        echo '</tbody></table>';
    }
}

function gs_render_field(string $name, string $type, $value): void
{
    switch ($type) {
        case 'textarea':
            printf('<textarea id="%1$s" name="%1$s" rows="4" class="large-text">%2$s</textarea>', esc_attr($name), esc_textarea($value));
            break;
        case 'lines':
            printf('<textarea id="%1$s" name="%1$s" rows="5" class="large-text">%2$s</textarea>', esc_attr($name), esc_textarea($value));
            break;
        case 'number':
            printf('<input type="number" id="%1$s" name="%1$s" value="%2$s" class="small-text">', esc_attr($name), esc_attr($value));
            break;
        case 'icon':
            printf('<select id="%1$s" name="%1$s">', esc_attr($name));
            foreach (GS_ICON_CHOICES as $k => $label) {
                printf('<option value="%s"%s>%s</option>', esc_attr($k), selected($value, $k, false), esc_html($label));
            }
            echo '</select>';
            break;
        case 'types':
            $value = (array) ($value ?: []);
            $types = get_posts(['post_type' => 'storage_type', 'posts_per_page' => -1, 'orderby' => ['menu_order' => 'ASC', 'title' => 'ASC']]);
            if (!$types) {
                echo '<p class="description">Add storage types first.</p>';
            }
            echo '<fieldset class="gs-checks">';
            foreach ($types as $t) {
                printf(
                    '<label><input type="checkbox" name="%s[]" value="%s"%s> %s</label>',
                    esc_attr($name),
                    esc_attr($t->post_name),
                    checked(in_array($t->post_name, $value, true), true, false),
                    esc_html(get_the_title($t))
                );
            }
            echo '</fieldset>';
            break;
        case 'gallery':
        case 'image':
            $ids = array_filter(array_map('absint', (array) ($value ?: [])));
            $multiple = $type === 'gallery';
            printf('<div class="gs-media" data-multiple="%d">', (int) $multiple);
            printf('<input type="hidden" name="%s" value="%s">', esc_attr($name), esc_attr(implode(',', $ids)));
            echo '<ul class="gs-media-list">';
            foreach ($ids as $aid) {
                printf('<li data-id="%d">%s<button type="button" class="gs-media-remove" aria-label="Remove">×</button></li>', (int) $aid, wp_get_attachment_image($aid, 'thumbnail'));
            }
            echo '</ul>';
            printf('<button type="button" class="button gs-media-add">%s</button>', $multiple ? 'Add photos' : 'Choose photo');
            echo '</div>';
            break;
        default:
            printf('<input type="text" id="%1$s" name="%1$s" value="%2$s" class="regular-text">', esc_attr($name), esc_attr($value));
    }
}

add_action('save_post', function (int $post_id, WP_Post $post) {
    $fields = gs_fields($post->post_type);
    $nonce = isset($_POST['gs_fields_nonce']) ? sanitize_text_field(wp_unslash($_POST['gs_fields_nonce'])) : '';
    if (!$fields || !wp_verify_nonce($nonce, 'gs_fields')) {
        return;
    }
    if ((defined('DOING_AUTOSAVE') && DOING_AUTOSAVE) || !current_user_can('edit_post', $post_id)) {
        return;
    }
    foreach ($fields as $group) {
        foreach ($group as $key => [$label, $type]) {
            $name = "gs_{$key}";
            // Sanitized per field type in the switch below.
            $raw = wp_unslash($_POST[$name] ?? ''); // phpcs:ignore WordPress.Security.ValidatedSanitizedInput.InputNotSanitized
            switch ($type) {
                case 'textarea':
                case 'lines':
                    $value = sanitize_textarea_field($raw);
                    break;
                case 'number':
                    $value = $raw === '' ? '' : (int) $raw;
                    break;
                case 'types':
                    $value = array_map('sanitize_title', (array) ($raw ?: []));
                    break;
                case 'gallery':
                    $value = array_values(array_filter(array_map('absint', explode(',', (string) $raw))));
                    break;
                case 'image':
                    $value = absint(explode(',', (string) $raw)[0] ?? 0) ?: '';
                    break;
                case 'icon':
                    $value = array_key_exists($raw, GS_ICON_CHOICES) ? $raw : 'box';
                    break;
                default:
                    $value = sanitize_text_field($raw);
            }
            update_post_meta($post_id, $name, $value);
        }
    }
}, 10, 2);

add_action('admin_enqueue_scripts', function (string $hook) {
    $screen = get_current_screen();
    if (!in_array($hook, ['post.php', 'post-new.php'], true) || !$screen || !gs_fields($screen->post_type)) {
        return;
    }
    wp_enqueue_media();
    wp_enqueue_script('gs-admin-fields', GSC_URI . '/assets/js/admin-fields.js', ['jquery', 'jquery-ui-sortable'], GSC_VERSION, true);
    wp_add_inline_style('wp-admin', '
        .gs-group { margin: 1.5em 0 0; padding-bottom: .4em; border-bottom: 1px solid #dcdcde; }
        .gs-group:first-of-type { margin-top: .5em; }
        .gs-fields th { width: 190px; }
        .gs-checks { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 6px; }
        .gs-media-list { display: flex; flex-wrap: wrap; gap: 8px; margin: 0 0 8px; }
        .gs-media-list li { position: relative; margin: 0; cursor: move; }
        .gs-media-list img { width: 96px; height: 96px; object-fit: cover; display: block; border-radius: 4px; }
        .gs-media-remove { position: absolute; top: 2px; right: 2px; width: 22px; height: 22px; border: 0; border-radius: 50%; background: rgba(0,0,0,.7); color: #fff; cursor: pointer; line-height: 1; }
    ');
});

// Useful columns on the locations list.
add_filter('manage_location_posts_columns', function ($cols) {
    return array_slice($cols, 0, 2, true) + ['gs_address' => 'Address', 'gs_phone' => 'Phone'] + array_slice($cols, 2, null, true);
});
add_action('manage_location_posts_custom_column', function ($col, $post_id) {
    if ($col === 'gs_address') {
        echo esc_html(trim(get_post_meta($post_id, 'gs_address', true) . ', ' . get_post_meta($post_id, 'gs_city_line', true), ', '));
    }
    if ($col === 'gs_phone') {
        echo esc_html(get_post_meta($post_id, 'gs_phone', true));
    }
}, 10, 2);
