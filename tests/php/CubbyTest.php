<?php

use PHPUnit\Framework\TestCase;

// inc/cubby.php: the pure helpers behind the Cubby script tag, the <cubby-facility>
// tag on each location page and the redirect from Cubby's /facility/<id> links.
final class CubbyTest extends TestCase
{
    public function test_clean_key_keeps_a_storefront_key(): void
    {
        $this->assertSame('00000000-0000-4000-8000-000000000000', gs_cubby_clean_key('00000000-0000-4000-8000-000000000000'));
        $this->assertSame('00000000-0000-4000-8000-000000000000', gs_cubby_clean_key("  00000000-0000-4000-8000-000000000000\n"));
    }

    public function test_clean_key_drops_anything_that_is_not_a_key(): void
    {
        $this->assertSame('', gs_cubby_clean_key(''));
        $this->assertSame('', gs_cubby_clean_key(null));
        $this->assertSame('', gs_cubby_clean_key(['00000000-0000-4000-8000-000000000000']));
        $this->assertSame('', gs_cubby_clean_key('short'));
        // Nothing that could break out of the data-api-key attribute.
        $this->assertSame('', gs_cubby_clean_key('00000000-0000-4000-8000-000000000000" onload="alert(1)'));
        $this->assertSame('', gs_cubby_clean_key('<script>alert(1)</script>-0000-0000'));
    }

    public function test_facility_id_defaults_to_the_greens_storage_prefix(): void
    {
        $this->assertSame('greens-storage-escondido', gs_cubby_facility_id('escondido'));
        $this->assertSame('greens-storage-valley-center', gs_cubby_facility_id('valley-center', ''));
    }

    public function test_facility_id_uses_a_valid_override(): void
    {
        $this->assertSame('sun-ray-rv-storage', gs_cubby_facility_id('fairfield', ' Sun-Ray-RV-Storage '));
    }

    public function test_facility_id_ignores_an_invalid_override(): void
    {
        $this->assertSame('greens-storage-fairfield', gs_cubby_facility_id('fairfield', 'not a slug'));
        $this->assertSame('greens-storage-fairfield', gs_cubby_facility_id('fairfield', '"><script>'));
    }

    public function test_facility_path_finds_the_location_cubby_links_to(): void
    {
        $locations = [
            ['slug' => 'escondido', 'cubbyId' => 'greens-storage-escondido', 'url' => 'https://example.test/locations/escondido/'],
            ['slug' => 'fairfield', 'cubbyId' => 'sun-ray-rv-storage', 'url' => 'https://example.test/locations/fairfield/'],
        ];

        $this->assertSame('escondido', gs_cubby_location_for_path('/facility/greens-storage-escondido', $locations)['slug']);
        $this->assertSame('escondido', gs_cubby_location_for_path('facility/greens-storage-escondido/', $locations)['slug']);
        $this->assertSame('fairfield', gs_cubby_location_for_path('/facility/sun-ray-rv-storage', $locations)['slug']);
    }

    public function test_facility_path_ignores_everything_else(): void
    {
        $locations = [['slug' => 'escondido', 'cubbyId' => 'greens-storage-escondido', 'url' => 'https://example.test/locations/escondido/']];

        $this->assertNull(gs_cubby_location_for_path('/facility/greens-storage-nowhere', $locations));
        $this->assertNull(gs_cubby_location_for_path('/facility/', $locations));
        $this->assertNull(gs_cubby_location_for_path('/locations/escondido/', $locations));
        $this->assertNull(gs_cubby_location_for_path('/facility/greens-storage-escondido/extra', $locations));
    }
}
