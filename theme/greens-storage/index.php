<?php
// Fallback for anything without its own template: ordinary pages and posts.
get_header();

if (have_posts()) :
    while (have_posts()) : the_post();
        gs_page_hero(['title' => get_the_title(), 'eyebrow' => is_page() ? '' : 'News']);
        ?>
        <section class="section">
            <div class="wrap prose"><?php the_content(); ?></div>
        </section>
        <?php
    endwhile;
else :
    gs_page_hero(['title' => 'Nothing here yet.', 'eyebrow' => 'Empty']);
endif;

get_footer();
