<?php
// Location search. Works as a plain form (GET /locations/?q=…); assets/js/app.js adds
// live results, "Near me" and jumping straight to a single match.
$field_id = 'loc-q-' . wp_unique_id();
?>
<form class="search lg" role="search" action="<?= esc_url(home_url('/locations/')) ?>" method="get" data-search>
    <div class="search-field">
        <?= gs_icon('search', 20, 'search-ico') ?>
        <label class="sr-only" for="<?= esc_attr($field_id) ?>">City or ZIP code</label>
        <input id="<?= esc_attr($field_id) ?>" name="q" placeholder="City or ZIP, e.g. Temecula or 92026" autocomplete="off">
        <!-- aria-label: on phones the "Near me" text is hidden and only the icon shows. -->
        <button type="button" class="near-me" data-near-me aria-label="Find storage near me"><?= gs_icon('locate-fixed', 18) ?><span>Near me</span></button>
        <button type="submit" class="btn">Find storage <?= gs_icon('arrow-right', 18) ?></button>
    </div>
    <ul class="search-results" hidden></ul>
    <p class="search-msg" hidden></p>
</form>
