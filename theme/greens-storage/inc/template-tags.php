<?php
// Small rendering helpers shared by the templates: the PHP side of the old React
// components (Icon, Logo, SplitHeading, Reveal, PageHero, Accordion).

function gs_icon(string $name, int $size = 24, string $class = ''): string
{
    static $paths = null;
    $paths ??= require GS_DIR . '/inc/icon-paths.php';
    $body = $paths[$name] ?? $paths['box'];
    $cls = trim("lucide lucide-{$name} {$class}");
    return sprintf(
        '<svg xmlns="http://www.w3.org/2000/svg" width="%1$d" height="%1$d" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="%2$s" aria-hidden="true">%3$s</svg>',
        $size,
        esc_attr($cls),
        $body
    );
}

// Vector redraw of the Greens Storage mark so it stays crisp on dark and light.
// textLength pins the wordmark to the frame regardless of font metrics.
function gs_logo(string $class = '', string $tone = 'light'): string
{
    $gray = $tone === 'light' ? '#ffffff' : '#565a64';
    $font = 'font-family:Archivo, sans-serif;font-weight:600;font-stretch:100%';
    return '<svg class="' . esc_attr($class) . '" viewBox="0 0 240 92" role="img" aria-label="Greens Storage">'
        . '<path d="M92 4H4v54h44" fill="none" stroke="' . $gray . '" stroke-width="5"/>'
        . '<path d="M92 4h144v54H64l-10-10" fill="none" stroke="#8dc63f" stroke-width="5"/>'
        . '<text x="18" y="46" textLength="204" lengthAdjust="spacingAndGlyphs" font-size="40" style="' . $font . '">'
        . '<tspan fill="' . $gray . '">G</tspan><tspan fill="#8dc63f">REENS</tspan></text>'
        . '<text x="6" y="88" textLength="228" lengthAdjust="spacing" font-size="22" style="' . $font . '" fill="' . $gray . '">STORAGE</text>'
        . '</svg>';
}

// Attributes that fade/rise an element once it scrolls into view (assets/js/app.js).
// Options: x and y offsets in px.
function gs_reveal(float $delay = 0, array $opts = []): string
{
    $style = [];
    if ($delay) {
        $style[] = "--delay:{$delay}s";
    }
    if (isset($opts['y'])) {
        $style[] = "--y:{$opts['y']}px";
    }
    if (isset($opts['x'])) {
        $style[] = "--x:{$opts['x']}px";
    }
    return ' data-reveal' . ($style ? ' style="' . esc_attr(implode(';', $style)) . '"' : '');
}

// Headline whose words slide up out of a mask, staggered. $highlight lists word
// indexes drawn in the accent color.
function gs_split(string $text, string $tag = 'h2', string $class = '', array $highlight = [], float $delay = 0): string
{
    $words = explode(' ', $text);
    $out = '';
    foreach ($words as $i => $w) {
        $cls = in_array($i, $highlight, true) ? 'word accent' : 'word';
        $out .= '<span class="word-mask" aria-hidden="true"><span class="' . $cls . '" style="--i:' . $i . '">' . esc_html($w) . '</span>'
            . ($i < count($words) - 1 ? ' ' : '') . '</span>';
    }
    $style = $delay ? ' style="--d:' . $delay . 's"' : '';
    return sprintf('<%1$s class="%2$s" data-split aria-label="%3$s"%4$s>%5$s</%1$s>', $tag, esc_attr(trim("split {$class}")), esc_attr($text), $style, $out);
}

// Indexes of the last $n words of a string, for highlighting a city name and the like.
function gs_word_range(int $from, int $count): array
{
    return $count > 0 ? range($from, $from + $count - 1) : [];
}

/**
 * Dark hero used at the top of interior pages.
 * Args: eyebrow, title, highlight (word indexes), lede, image (URL), actions (HTML).
 */
function gs_page_hero(array $a): void
{
    $image = $a['image'] ?? null;
    ?>
    <section class="page-hero<?= $image ? ' has-image' : '' ?><?= empty($a['compact']) ? '' : ' compact' ?>">
        <div class="grid-lines page-hero-grid" aria-hidden="true"></div>
        <?php if ($image) : ?>
            <div class="page-hero-img"><img src="<?= esc_url($image) ?>" alt="" fetchpriority="high"></div>
        <?php endif; ?>
        <div class="wrap page-hero-inner">
            <?php if (!empty($a['eyebrow'])) : ?>
                <span class="eyebrow"<?= gs_reveal(0.5, ['x' => -16, 'y' => 0]) ?>><?= esc_html($a['eyebrow']) ?></span>
            <?php endif; ?>
            <?= gs_split($a['title'], 'h1', 'h-xl', $a['highlight'] ?? [], 0.5) ?>
            <?php if (!empty($a['lede'])) : ?>
                <div class="page-hero-lede"<?= gs_reveal(0.85) ?>><p class="lede"><?= esc_html($a['lede']) ?></p></div>
            <?php endif; ?>
            <?php if (!empty($a['actions'])) : ?>
                <?php // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- buttons built by templates from escaped parts ?>
                <div<?= gs_reveal(1) ?>><?= $a['actions'] ?></div>
            <?php endif; ?>
        </div>
    </section>
    <?php
}

// Question/answer list; one item open at a time (assets/js/app.js).
function gs_accordion(array $items, int $open = 0): void
{
    ?>
    <div class="accordion" data-accordion>
        <?php foreach ($items as $i => [$q, $a]) :
            $on = $i === $open;
            $id = 'acc-' . wp_unique_id();
            ?>
            <div class="acc-item<?= $on ? ' on' : '' ?>">
                <button class="acc-q" aria-expanded="<?= $on ? 'true' : 'false' ?>" aria-controls="<?= esc_attr($id) ?>">
                    <span><?= esc_html($q) ?></span>
                    <span class="acc-ico"><?= gs_icon('plus', 20) ?></span>
                </button>
                <div class="acc-a" id="<?= esc_attr($id) ?>"><div><p><?= esc_html($a) ?></p></div></div>
            </div>
        <?php endforeach; ?>
    </div>
    <?php
}

// Primary call-to-action with a subtle magnetic pull toward the cursor.
function gs_magnetic(string $html): string
{
    return '<span class="magnetic">' . $html . '</span>';
}

// Which dropdown, if any, a header nav item gets: matched on the page it links to,
// so it still works when staff rename or reorder the menu in WordPress.
function gs_nav_menu_kind(string $url): ?string
{
    $path = fn(string $u) => trailingslashit((string) wp_parse_url($u, PHP_URL_PATH));
    $kinds = [
        $path(home_url('/locations/')) => 'locations',
        $path(home_url('/storage-types/')) => 'types',
    ];
    return $kinds[$path($url)] ?? null;
}

// Is $url the current page or one of its children? Used for the active nav link.
function gs_is_current(string $url): bool
{
    $path = trailingslashit((string) wp_parse_url($url, PHP_URL_PATH));
    $uri = isset($_SERVER['REQUEST_URI']) ? sanitize_text_field(wp_unslash($_SERVER['REQUEST_URI'])) : '/';
    $here = trailingslashit((string) wp_parse_url($uri, PHP_URL_PATH));
    return $path !== '/' && str_starts_with($here, $path);
}

// Per-page meta description, set by a template before get_header().
function gs_set_description(string $text): void
{
    $GLOBALS['gs_description'] = $text;
}
