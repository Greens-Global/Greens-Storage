<?php
// Cubby (cubbystorage.com) holds the live inventory and prices and runs the rent/reserve
// checkout. One script from their CDN, tagged with the storefront's API key, upgrades the
// <cubby-facility> and <cubby-checkout> tags the templates print. The key is set under
// Appearance → Customize → Greens Storage; without one the site keeps its static size
// cards and "Check availability" links.
//
// Functions only (the hooks are in inc/setup.php) so the pure ones can be unit tested.

const GS_CUBBY_SCRIPT = 'https://cdn.cubbystorage.com/components/latest';
// Where Cubby sends people: "Rent" goes to /checkout, and its own links to a facility
// use /facility/<id>. Both paths are settings on the storefront in Cubby, so these must
// match what is configured there.
const GS_CUBBY_CHECKOUT_SLUG = 'checkout';
const GS_CUBBY_FACILITY_BASE = 'facility';

// Storefront keys look like a UUID. Anything else typed into the Customizer is dropped,
// so nothing unexpected ever reaches the script tag.
function gs_cubby_clean_key($key): string
{
    $key = is_string($key) ? trim($key) : '';
    return preg_match('/^[A-Za-z0-9_-]{16,64}\z/', $key) ? $key : '';
}

// Customizer check: a mistyped key shows an error instead of being dropped without a word.
function gs_cubby_validate_key(WP_Error $validity, $value): WP_Error
{
    if (is_string($value) && trim($value) !== '' && gs_cubby_clean_key($value) === '') {
        $validity->add('gs_cubby_key', 'That does not look like a Cubby API key. Copy it again from your storefront Settings in Cubby (letters, numbers and dashes only).');
    }
    return $validity;
}

function gs_cubby_key(): string
{
    return gs_cubby_clean_key(get_theme_mod('gs_cubby_key', ''));
}

// Cubby's ID for a facility: "greens-storage-escondido", unless the location sets its own.
function gs_cubby_facility_id(string $slug, string $override = ''): string
{
    $override = strtolower(trim($override));
    return preg_match('/^[a-z0-9]+(-[a-z0-9]+)*\z/', $override) ? $override : "greens-storage-{$slug}";
}

// The location behind a /facility/<cubby id> address, or null for any other path.
function gs_cubby_location_for_path(string $path, array $locations): ?array
{
    if (!preg_match('#^/?' . GS_CUBBY_FACILITY_BASE . '/([a-z0-9-]+)/?\z#', $path, $m)) {
        return null;
    }
    foreach ($locations as $location) {
        if ($location['cubbyId'] === $m[1]) {
            return $location;
        }
    }
    return null;
}

// Whether this page prints Cubby components and so needs their script. It is a large
// file, so pages without components (home, locations list, guides) never load it.
function gs_cubby_on_page(): bool
{
    return gs_cubby_key() !== '' && in_array(gs_view(), ['facility', 'checkout'], true);
}
