<?php
// Content staff edit in WordPress: locations, storage types and FAQs. Fields live in
// post meta (see admin-fields.php); inc/data.php turns posts into what templates use.

add_action('init', function () {
    register_post_type('location', [
        'labels' => [
            'name' => 'Locations',
            'singular_name' => 'Location',
            'add_new_item' => 'Add location',
            'edit_item' => 'Edit location',
            'all_items' => 'All locations',
        ],
        'public' => true,
        'has_archive' => 'locations',
        'rewrite' => ['slug' => 'locations', 'with_front' => false],
        'menu_icon' => 'dashicons-location',
        'menu_position' => 20,
        // Title is the city ("Escondido"); everything else is in the Location details box.
        'supports' => ['title', 'page-attributes'],
        'show_in_rest' => true,
    ]);

    register_post_type('storage_type', [
        'labels' => [
            'name' => 'Storage Types',
            'singular_name' => 'Storage Type',
            'add_new_item' => 'Add storage type',
            'edit_item' => 'Edit storage type',
            'all_items' => 'All storage types',
            'featured_image' => 'Photo',
            'set_featured_image' => 'Set photo',
        ],
        'public' => true,
        'has_archive' => 'storage-types',
        'rewrite' => ['slug' => 'storage-types', 'with_front' => false],
        'menu_icon' => 'dashicons-archive',
        'menu_position' => 21,
        'supports' => ['title', 'thumbnail', 'page-attributes'],
        'show_in_rest' => true,
    ]);

    register_post_type('faq', [
        'labels' => [
            'name' => 'FAQs',
            'singular_name' => 'FAQ',
            'add_new_item' => 'Add question',
            'edit_item' => 'Edit question',
            'all_items' => 'All FAQs',
            'enter_title_here' => 'Question',
        ],
        // Shown on the FAQ page and home page only; no page of its own.
        'public' => false,
        'show_ui' => true,
        'menu_icon' => 'dashicons-editor-help',
        'menu_position' => 22,
        'supports' => ['title', 'page-attributes'],
    ]);
});

// Lists in the admin follow the same order as the site (Order field, then title).
add_action('pre_get_posts', function (WP_Query $q) {
    if (is_admin() && $q->is_main_query() && in_array($q->get('post_type'), ['location', 'storage_type', 'faq'], true) && !$q->get('orderby')) {
        $q->set('orderby', ['menu_order' => 'ASC', 'title' => 'ASC']);
    }
});

// Everything on the archives fits on one page.
add_action('pre_get_posts', function (WP_Query $q) {
    if (!is_admin() && $q->is_main_query() && ($q->is_post_type_archive('location') || $q->is_post_type_archive('storage_type'))) {
        $q->set('posts_per_page', -1);
    }
});
