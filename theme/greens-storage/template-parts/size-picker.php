<?php
// Mount point for the 3D size picker (assets/js/size-picker.js).
// Args: initial (size id such as "10x10" or "12x40-parking"), compact (bool).
$initial = $args['initial'] ?? null;
$compact = !empty($args['compact']);
$sizes = gs_sizes();
// Any "WxD" (or "WxD-parking") works, even if it isn't in the standard list.
if ($initial && !in_array($initial, array_column($sizes, 'id'), true)) {
    $custom = gs_parse_size($initial);
    if ($custom) {
        $sizes[] = $custom;
    } else {
        $initial = null;
    }
}
$config = [
    'sizes' => $sizes,
    'initial' => $initial,
    'compact' => $compact,
    'locationsUrl' => home_url('/locations/'),
    'sizeGuideUrl' => home_url('/size-guide/'),
    'icons' => [
        'pointer' => gs_icon('mouse-pointer-click', 16),
        'truck' => gs_icon('truck', 15),
        'check' => gs_icon('check', 16),
        'arrow' => gs_icon('arrow-right', 18),
    ],
];
?>
<div class="size-picker<?= $compact ? ' compact' : '' ?>" data-size-picker="<?= esc_attr(wp_json_encode($config)) ?>"></div>
