<?php
// Company-wide details staff can change under Appearance → Customize → Greens Storage.

add_action('customize_register', function (WP_Customize_Manager $c) {
    $c->add_section('gs_brand', ['title' => 'Greens Storage', 'priority' => 30]);

    $fields = [
        'gs_phone' => ['Main phone', '(949) 546-0570', 'text', 'sanitize_text_field'],
        'gs_email' => ['Email', 'info@greensstorage.com', 'email', 'sanitize_email'],
        'gs_pay_url' => ['Pay bill link', 'https://greensstorage.cubby.cc', 'url', 'esc_url_raw'],
        'gs_founded' => ['Greens Storage founded (year)', 2001, 'number', 'absint'],
        'gs_parent_since' => ['Greens Global since (year)', 1955, 'number', 'absint'],
        'gs_fees' => ['Fees and move-in rules (one per line)', '', 'textarea', 'sanitize_textarea_field'],
        'gs_cubby_key' => [
            'Cubby API key', '', 'text', 'gs_cubby_clean_key',
            'From marketing.cubbystorage.com: your storefront, Settings, API key. Turns on live prices and online rental on location pages. Leave empty to show "Check availability" instead.',
        ],
    ];
    foreach ($fields as $id => $field) {
        [$label, $default, $type, $sanitize] = $field;
        // Fees default lives in gs_fees() so the list isn't duplicated here.
        $c->add_setting($id, [
            'default' => $id === 'gs_fees' ? implode("\n", gs_fees()) : $default,
            'sanitize_callback' => $sanitize,
            'validate_callback' => $id === 'gs_cubby_key' ? 'gs_cubby_validate_key' : '',
        ]);
        $c->add_control($id, ['label' => $label, 'description' => $field[4] ?? '', 'section' => 'gs_brand', 'type' => $type]);
    }
});
