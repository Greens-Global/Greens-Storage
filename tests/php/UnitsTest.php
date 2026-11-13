<?php

use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

// inc/units.php: any width × depth becomes a described unit the size picker can show.
final class UnitsTest extends TestCase
{
    public function test_parses_a_storage_size(): void
    {
        $unit = gs_parse_size('10x40');

        $this->assertSame('10x40', $unit['id']);
        $this->assertSame('10×40', $unit['label']);
        $this->assertSame(400, $unit['sqft']);
        $this->assertSame(3200, $unit['cuft']);
        $this->assertSame('storage', $unit['kind']);
        $this->assertSame('Extra large', $unit['tier']);
    }

    public function test_parses_a_parking_size(): void
    {
        $unit = gs_parse_size('12x40-parking');

        $this->assertSame('12x40-parking', $unit['id']);
        $this->assertSame('parking', $unit['kind']);
        $this->assertSame('rv', $unit['vehicle']);
        $this->assertStringEndsWith('/assets/img/units/vehicle.png', $unit['img']);
    }

    #[DataProvider('not_sizes')]
    public function test_rejects_anything_that_is_not_a_size(?string $input): void
    {
        $this->assertNull(gs_parse_size($input));
    }

    public static function not_sizes(): array
    {
        return [
            'empty' => [''],
            'null' => [null],
            'words' => ['large'],
            'zero side' => ['0x10'],
            'too wide' => ['61x10'],
            'too deep' => ['10x61'],
            'markup' => ['10x10<script>'],
            'four digits' => ['1000x10'],
        ];
    }

    public function test_orders_sides_so_width_is_the_short_one(): void
    {
        $unit = gs_describe_unit(['w' => 20, 'd' => 10]);

        $this->assertSame('10x20', $unit['id']);
        $this->assertSame(10, $unit['w']);
        $this->assertSame(20, $unit['d']);
    }

    #[DataProvider('tier_edges')]
    public function test_picks_the_tier_by_floor_area(int $w, int $d, string $compare): void
    {
        $this->assertSame($compare, gs_describe_unit(['w' => $w, 'd' => $d])['compare']);
    }

    public static function tier_edges(): array
    {
        return [
            '35 sq ft is still a closet' => [5, 7, 'A walk-in closet'],
            '36 sq ft is a shed' => [6, 6, 'A large shed'],
            '100 sq ft' => [10, 10, 'Half a standard garage'],
            '600 sq ft' => [20, 30, 'A small warehouse bay'],
        ];
    }

    public function test_uses_the_closest_illustration(): void
    {
        $this->assertStringEndsWith('/10x10.png', gs_describe_unit(['w' => 9, 'd' => 12])['img']);
        $this->assertStringEndsWith('/10x30.png', gs_describe_unit(['w' => 20, 'd' => 30])['img']);
    }

    public function test_hand_written_copy_wins_over_generated_copy(): void
    {
        $unit = gs_describe_unit(['w' => 5, 'd' => 5, 'copy' => 'Our smallest unit.']);

        $this->assertSame('Our smallest unit.', $unit['copy']);
        $this->assertSame('A walk-in closet', $unit['compare']);
    }

    public function test_storage_stats_match_the_unit(): void
    {
        $stats = array_column(gs_describe_unit(['w' => 10, 'd' => 15])['stats'], 1, 0);

        $this->assertSame('150 sq ft', $stats['Floor']);
        $this->assertSame('~1,200 cu ft', $stats['Volume']);
        $this->assertSame('16 ft truck', $stats['Move with']);
    }
}
