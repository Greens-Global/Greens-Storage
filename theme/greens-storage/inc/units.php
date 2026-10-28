<?php
// Turns any unit footprint (width × depth, storage or parking) into everything the
// UI shows: tier, comparison, what fits, stats, illustration. When units come from
// Cubby later, a new size like 10×40 renders without anyone writing copy for it.
// Hand-written fields passed in win over the generated ones.

const GS_STORAGE_TIERS = [
    [
        'max' => 35, 'tier' => 'Small', 'compare' => 'A walk-in closet', 'holds' => 'Seasonal items & small furniture', 'truck' => 'Car or SUV',
        'fits' => ['Boxes & seasonal decor', 'Small furniture', 'Garden tools & camping gear', 'Files & office supplies'],
    ],
    [
        'max' => 65, 'tier' => 'Small', 'compare' => 'A large shed', 'holds' => 'One room of furniture', 'truck' => 'Cargo van',
        'fits' => ['A bedroom set', 'Bikes & sports gear', 'Small appliances', 'Business files & stock'],
    ],
    [
        'max' => 115, 'tier' => 'Medium', 'compare' => 'Half a standard garage', 'holds' => 'A one-bedroom home', 'truck' => '12 ft truck',
        'fits' => ['Sofa, table & mattress set', 'Electronics & instruments', 'Bikes & garden tools', 'Office furniture'],
    ],
    [
        'max' => 170, 'tier' => 'Medium', 'compare' => 'A spacious bedroom', 'holds' => 'A two-bedroom home', 'truck' => '16 ft truck',
        'fits' => ['Two bedrooms of furniture', 'Washer, dryer & fridge', 'Outdoor gear', 'Business inventory'],
    ],
    [
        'max' => 230, 'tier' => 'Large', 'compare' => 'A one-car garage', 'holds' => 'A three to four-bedroom home', 'truck' => '20 ft truck',
        'fits' => ['Sectionals & dining sets', 'Pianos & televisions', 'Grills, bikes & small boats', 'Major appliances'],
    ],
    [
        'max' => 330, 'tier' => 'Large', 'compare' => 'A large garage', 'holds' => 'A four to five-bedroom home', 'truck' => '26 ft truck',
        'fits' => ['Oversized furniture', 'Major appliances', 'Small boats & canoes', 'Pallets of inventory'],
    ],
    [
        'max' => 500, 'tier' => 'Extra large', 'compare' => 'A two-car garage', 'holds' => 'A large home or business stock', 'truck' => 'Two or more truckloads',
        'fits' => ['A whole house of furniture', 'Vehicles & project cars', 'Contractor tools & materials', 'Pallets of business stock'],
    ],
    [
        'max' => PHP_INT_MAX, 'tier' => 'Warehouse', 'compare' => 'A small warehouse bay', 'holds' => 'Business inventory or equipment', 'truck' => 'Box trucks & forklifts',
        'fits' => ['Pallet racking & stock', 'Contractor equipment', 'Vehicles & machinery', 'Event or retail inventory'],
    ],
];

const GS_PARKING_TIERS = [
    [
        'max' => 20, 'compare' => 'A standard driveway space', 'holds' => 'Cars, motorcycles & ATVs', 'vehicle' => 'car',
        'fits' => ['Cars & project vehicles', 'Motorcycles & ATVs', 'Jet skis on a trailer', 'Small utility trailers'],
    ],
    [
        'max' => 30, 'compare' => 'A long driveway', 'holds' => 'Boats, trailers & trucks', 'vehicle' => 'boat',
        'fits' => ['Boats on trailers', 'Pickup trucks & vans', 'Camper trailers', 'Utility & cargo trailers'],
    ],
    [
        'max' => 40, 'compare' => 'A class C RV pad', 'holds' => 'Class C RVs, fifth wheels & boats', 'vehicle' => 'rv',
        'fits' => ['Class C motorhomes', 'Fifth wheels', 'Travel trailers', 'Large boats on trailers'],
    ],
    [
        'max' => PHP_INT_MAX, 'compare' => 'A full-length RV pad', 'holds' => 'Class A RVs & long trailers', 'vehicle' => 'rv',
        'fits' => ['Class A motorhomes', 'Toy haulers', 'Long travel trailers', 'Boats with long trailers'],
    ],
];

// Illustrations we have, by floor area; any other size uses the closest one.
const GS_ILLUSTRATIONS = [
    25 => '5x5.png',
    50 => '5x10.png',
    100 => '10x10.png',
    150 => '10x15.png',
    200 => '10x20.png',
    300 => '10x30.png',
];

function gs_unit_img(string $file): string
{
    return GS_URI . '/assets/img/units/' . $file;
}

function gs_closest_img(int $sqft): string
{
    $best = null;
    foreach (GS_ILLUSTRATIONS as $area => $file) {
        if ($best === null || abs($area - $sqft) < abs($best[0] - $sqft)) {
            $best = [$area, $file];
        }
    }
    return gs_unit_img($best[1]);
}

function gs_find_tier(array $tiers, int $value): array
{
    foreach ($tiers as $t) {
        if ($value <= $t['max']) {
            return $t;
        }
    }
    return end($tiers);
}

function gs_describe_unit(array $raw): array
{
    $w = min($raw['w'], $raw['d']);
    $d = max($raw['w'], $raw['d']);
    $sqft = $w * $d;
    $label = "{$w}×{$d}";

    if (!empty($raw['parking'])) {
        $t = gs_find_tier(GS_PARKING_TIERS, $d);
        return array_merge([
            'id' => "{$w}x{$d}-parking",
            'label' => $label,
            'sqft' => $sqft,
            'kind' => 'parking',
            'tier' => 'Parking',
            'compare' => $t['compare'],
            'holds' => $t['holds'],
            'vehicle' => $t['vehicle'],
            'fits' => $t['fits'],
            'copy' => "An open, gated {$label} space for vehicles up to about {$d} ft long. Drive in, park, and lock up.",
            'stats' => [
                ['Space', "{$sqft} sq ft"],
                ['Vehicle length', "Up to ~{$d} ft"],
                ['Best for', $t['holds']],
                ['Type', 'Open-air, gated lot'],
            ],
            'img' => gs_unit_img('vehicle.png'),
        ], $raw, ['w' => $w, 'd' => $d]);
    }

    $t = gs_find_tier(GS_STORAGE_TIERS, $sqft);
    $cuft = $sqft * 8;
    $unit = array_merge([
        'id' => "{$w}x{$d}",
        'label' => $label,
        'sqft' => $sqft,
        'cuft' => $cuft,
        'kind' => 'storage',
        'tier' => $t['tier'],
        'compare' => $t['compare'],
        'holds' => $t['holds'],
        'truck' => $t['truck'],
        'fits' => $t['fits'],
        'copy' => 'About the size of ' . strtolower($t['compare']) . ", a {$label} gives you {$sqft} sq ft, enough for " . strtolower($t['holds']) . '.',
        'img' => gs_closest_img($sqft),
    ], $raw, ['w' => $w, 'd' => $d]);
    $unit['stats'] = [
        ['Floor', "{$sqft} sq ft"],
        ['Volume', '~' . number_format($cuft) . ' cu ft'],
        ['Holds', $unit['holds']],
        ['Move with', $unit['truck']],
    ];
    return $unit;
}

// "10x40" or "12x40-parking" → unit, or null if it isn't a size.
function gs_parse_size(?string $str): ?array
{
    if (!$str || !preg_match('/^(\d{1,3})x(\d{1,3})(-parking)?$/', $str, $m)) {
        return null;
    }
    $w = (int) $m[1];
    $d = (int) $m[2];
    if (!$w || !$d || $w > 60 || $d > 60) {
        return null;
    }
    return gs_describe_unit(['w' => $w, 'd' => $d, 'parking' => !empty($m[3])]);
}
