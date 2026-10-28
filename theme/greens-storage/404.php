<?php
get_header();
gs_page_hero([
    'eyebrow' => '404',
    'title' => 'This unit is empty.',
    'highlight' => [3],
    'lede' => "The page you were looking for isn't here. Let's get you back to somewhere useful.",
    'actions' => '<a href="' . esc_url(home_url('/')) . '" class="btn">Back home ' . gs_icon('arrow-right', 18) . '</a>',
]);
get_footer();
