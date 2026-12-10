<?php

namespace App\Services\Listings;

use App\Models\Listing;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

class ListingPresenter
{
    /** @var array<string, string>|null */
    private ?array $amenityLookup = null;

    /** @var array<string, array{name: string, overview: string}>|null */
    private ?array $builderLookup = null;

    /** @var array<string, array{name: string, phone: ?string, type: ?string}>|null */
    private ?array $userLookup = null;

    /** @var array<string, string>|null */
    private ?array $unitLookup = null;

    /** @return array<string, mixed> */
    public function native(Listing $listing): array
    {
        $listing->loadMissing(['provider', 'media']);
        $images = $listing->media->map(fn ($media): ?string => $media->url ?: $this->mediaUrl($media->object_key))->filter()->values()->all();
        $primary = $listing->primary_image_url ?: ($images[0] ?? null);

        return [
            'id' => 'native:'.$listing->id,
            'source' => 'native',
            'source_id' => $listing->id,
            'reference' => $listing->reference,
            'read_only' => false,
            'title' => $listing->title,
            'provider' => [
                'id' => (string) $listing->provider_account_id,
                'name' => $listing->provider?->company_name ?: $listing->provider?->name ?: 'InvestorMart Provider',
                'phone' => $listing->contact_phone ?: $listing->provider?->phone,
                'verified' => $listing->provider?->phone_verified_at !== null,
                'type' => $listing->provider?->provider_type,
            ],
            'type' => $listing->property_type,
            'listing_type' => $listing->listing_type,
            'bhk' => $this->bedrooms($listing->bedrooms),
            'bedrooms_label' => $listing->bedrooms,
            'bathrooms' => $listing->bathrooms,
            'price' => (float) $listing->price,
            'price_display' => $this->priceDisplay((float) $listing->price, $listing->listing_type, $listing->price_period),
            'deposit' => $listing->deposit === null ? null : (float) $listing->deposit,
            'area_sqft' => $listing->area === null ? null : (float) $listing->area,
            'area_unit' => $listing->area_unit,
            'furnishing' => $listing->furnishing,
            'city' => $listing->city,
            'location' => $listing->location,
            'address' => $listing->address,
            'description' => $listing->description,
            'amenities' => $listing->amenities ?? [],
            'image_url' => $primary,
            'images' => $images,
            'status' => $this->status($listing),
            'approval_status' => $listing->approval_status,
            'provider_status' => $listing->provider_status,
            'capacity_status' => $listing->capacity_status,
            'posted_at' => $listing->created_at?->toIso8601String(),
            'views_count' => $listing->views_count,
            'inquiries_count' => 0,
            'details' => $listing->details ?? [],
        ];
    }

    /** @param object $property @return array<string, mixed> */
    public function legacy(object $property, bool $readOnly = true): array
    {
        $galleryImages = array_values(array_filter(array_map(
            fn (string $key): ?string => $this->legacyUrl(
                $property->{$key} ?? null,
                $key === 'por_baner' ? 'property_folder/prperty_baner' : null,
            ),
            ['por_baner', 'por_img_1', 'por_img_2', 'por_img_3', 'por_img_4', 'por_img_5', 'por_img_6', 'por_img_7'],
        )));
        $galleryImages = array_values(array_unique($galleryImages));
        $logoUrl = $this->legacyUrl($property->por_logo ?? null, 'property_folder/propety_logo');
        $image = $galleryImages[0] ?? $logoUrl;

        $amenities = $this->legacyAmenities($property);
        $price = $this->legacyPrice($property);
        $listingTypeRaw = ($property->resolved_listing_type ?? null) ?: ($property->pro_for ?? null) ?: 'Sale';
        $listingType = str_contains(strtolower((string) $listingTypeRaw), 'rent') ? 'Rent' : 'Sale';

        $provider = $this->legacyProvider($property);
        $furnishing = $this->legacyFurnishing($property);
        $address = $this->firstNonEmpty($property->por_locationmap ?? null, $property->landmarks ?? null);
        $areaUnit = $this->legacyAreaUnit($property->por_sq1 ?? null);
        $details = $this->legacyDetails($property, $provider['builder_name'], $provider['builder_overview']);

        $bhk = $this->bedrooms($property->por_bed ?? $property->configuration ?? null);
        $bathrooms = $this->positiveNumeric($property->pro_bath ?? null);
        $areaSqft = $this->positiveNumeric($this->firstNonEmpty($property->por_size ?? null, $property->super_area ?? null));

        return [
            'id' => 'legacy_property:'.$property->pro_id,
            'source' => 'legacy_property',
            'source_id' => (string) $property->pro_id,
            'reference' => 'IM-'.$property->pro_id,
            'read_only' => $readOnly,
            'title' => $this->firstNonEmpty($property->pro_name ?? null, $property->proj ?? null) ?? 'Property listing',
            'provider' => [
                'id' => (string) ($property->userid ?? ''),
                'name' => $provider['name'],
                'phone' => $provider['phone'],
                'verified' => $provider['verified'],
                'type' => $provider['type'],
            ],
            'type' => $this->firstNonEmpty($property->resolved_property_type ?? null, $property->property_type ?? null, $property->pro_type ?? null) ?? 'Property',
            'listing_type' => $listingType,
            'bhk' => $bhk,
            'bedrooms_label' => $bhk === null ? null : $this->firstNonEmpty($property->por_bed ?? null, $property->configuration ?? null),
            'bathrooms' => $bathrooms,
            'price' => $price,
            'price_display' => $price === null ? null : $this->formatIndianPrice($price, $listingType),
            'deposit' => null,
            'area_sqft' => $areaSqft,
            'area_unit' => $areaUnit,
            'furnishing' => $furnishing,
            'city' => $this->firstNonEmpty($property->resolved_city ?? null, $property->pro_city ?? null) ?? '',
            'location' => $this->firstNonEmpty($property->resolved_location ?? null, $property->por_location ?? null) ?? '',
            'address' => $address,
            'description' => $this->firstNonEmpty($property->por_overview ?? null),
            'amenities' => $amenities,
            'image_url' => $image,
            'images' => $galleryImages,
            'status' => $this->legacyWorkflowStatus($property),
            'approval_status' => $this->legacyApprovalStatus($property),
            'provider_status' => in_array(($property->mobile_status ?? null), ['paused', 'archived'], true) ? $property->mobile_status : 'active',
            'capacity_status' => 'legacy',
            'posted_at' => $this->firstNonEmpty($property->add_time ?? null, $property->time ?? null),
            'views_count' => (int) ($property->pageview ?? 0),
            'inquiries_count' => 0,
            'details' => $details,
        ];
    }

    private function status(Listing $listing): string
    {
        if ($listing->approval_status === 'draft') {
            return 'DRAFT';
        }
        if ($listing->approval_status === 'pending') {
            return 'PENDING';
        }
        if ($listing->approval_status === 'rejected') {
            return 'REJECTED';
        }
        if ($listing->provider_status === 'archived') {
            return 'ARCHIVED';
        }
        if ($listing->provider_status === 'paused') {
            return 'PAUSED';
        }
        if ($listing->capacity_status === 'plan_hold') {
            return 'PLAN_HOLD';
        }

        return 'ACTIVE';
    }

    private function bedrooms(?string $value): ?int
    {
        if (preg_match('/\d+/', (string) $value, $matches) === 1) {
            $num = (int) $matches[0];

            return $num > 0 ? $num : null;
        }

        return null;
    }

    private function numeric(mixed $value): ?float
    {
        $number = preg_replace('/[^0-9.]/', '', (string) $value) ?? '';

        return $number === '' ? null : (float) $number;
    }

    private function positiveNumeric(mixed $value): ?float
    {
        $num = $this->numeric($value);

        return ($num !== null && $num > 0) ? $num : null;
    }

    private function legacyPrice(object $property): ?float
    {
        foreach ([$property->por_inr ?? null, $property->avg_price ?? null, $property->por_rent ?? null] as $candidate) {
            $stored = $this->numeric($candidate);
            if ($stored !== null && $stored > 0) {
                return $stored;
            }
        }

        $unitTotal = ((int) ($property->crore ?? 0) * 10000000)
            + ((int) ($property->lakh ?? 0) * 100000)
            + ((int) ($property->thousand ?? 0) * 1000)
            + ((int) ($property->hundred ?? 0) * 100);

        if ($unitTotal > 0) {
            return (float) $unitTotal;
        }

        $fallbackMoney = $this->numeric($property->por_money ?? null);

        return ($fallbackMoney !== null && $fallbackMoney > 100) ? $fallbackMoney : null;
    }

    private function formatIndianPrice(float $price, string $listingType): string
    {
        $suffix = strtolower($listingType) === 'rent' ? ' /month' : '';
        if ($price >= 10000000) {
            $cr = rtrim(rtrim(number_format($price / 10000000, 2, '.', ''), '0'), '.');

            return '₹'.$cr.' Cr';
        }
        if ($price >= 100000) {
            $lakh = rtrim(rtrim(number_format($price / 100000, 2, '.', ''), '0'), '.');

            return '₹'.$lakh.' Lakh';
        }

        return '₹'.number_format($price, 0, '.', ',').$suffix;
    }

    /** @return list<string> */
    private function legacyAmenities(object $property): array
    {
        $map = $this->loadAmenityLookup();
        $result = [];
        $seen = [];

        $add = static function (string $label) use (&$result, &$seen): void {
            $clean = trim(preg_replace('/\s+/', ' ', $label) ?? '');
            if ($clean === '') {
                return;
            }
            $key = strtolower($clean);
            if (! isset($seen[$key])) {
                $seen[$key] = true;
                $result[] = $clean;
            }
        };

        $rawAmenities = (string) ($property->amenities ?? '');
        foreach (explode(',', $rawAmenities) as $token) {
            $trimmed = trim($token);
            if ($trimmed === '') {
                continue;
            }
            if (ctype_digit($trimmed) && isset($map[$trimmed])) {
                $add($map[$trimmed]);
            } elseif (! ctype_digit($trimmed)) {
                $add($trimmed);
            }
        }

        $booleanColumns = [
            'garden' => 'Garden',
            'reserve_Parking' => 'Reserved Parking',
            'visitor_Parking' => 'Visitor Parking',
            'swimming' => 'Swimming Pool',
            'powerbackup' => 'Power Backup',
            'lift' => 'Lift',
            'club' => 'Club House',
            'security' => '24/7 Security',
            'gym' => 'Gym',
        ];
        foreach ($booleanColumns as $col => $label) {
            if ((int) ($property->{$col} ?? 0) > 0) {
                $add($label);
            }
        }

        return $result;
    }

    /** @return array{name: ?string, phone: ?string, verified: bool, type: ?string, builder_name: ?string, builder_overview: ?string} */
    private function legacyProvider(object $property): array
    {
        $users = $this->loadUserLookup();
        $builders = $this->loadBuilderLookup();

        $userId = trim((string) ($property->userid ?? ''));
        $user = ($userId !== '' && isset($users[$userId])) ? $users[$userId] : null;

        $rawBuilder = trim((string) ($property->por_builder ?? ''));
        $isPlaceholder = in_array($rawBuilder, ['', '-1', '0', 'null', 'NULL'], true);
        $builder = (! $isPlaceholder && ctype_digit($rawBuilder) && isset($builders[$rawBuilder]))
            ? $builders[$rawBuilder]
            : null;

        $nonNumericBuilderName = (! $isPlaceholder && ! preg_match('/^-?\d+$/', $rawBuilder)) ? $rawBuilder : null;
        $builderName = $builder['name'] ?? $nonNumericBuilderName;

        $providerName = $this->firstNonEmpty(
            $user['name'] ?? null,
            $builderName,
        );

        $phoneFromBuilderCol = (preg_match('/^\d{10,12}$/', $rawBuilder) === 1) ? $rawBuilder : null;
        $phone = $this->firstNonEmpty(
            $property->por_contact ?? null,
            $user['phone'] ?? null,
            $phoneFromBuilderCol,
        );

        return [
            'name' => $providerName,
            'phone' => $phone,
            'verified' => (int) ($property->is_verified ?? 0) === 1,
            'type' => $user['type'] ?? ($builder !== null ? 'builder' : null),
            'builder_name' => $builderName,
            'builder_overview' => $builder['overview'] ?? null,
        ];
    }

    private function legacyFurnishing(object $property): ?string
    {
        $raw = $this->firstNonEmpty($property->pro_ptype ?? null);
        if ($raw === null) {
            $plan = $this->firstNonEmpty($property->por_plan ?? null);
            if ($plan !== null && strcasecmp($plan, 'New') !== 0) {
                $raw = $plan;
            }
        }
        if ($raw === null) {
            return null;
        }

        return match (strtolower($raw)) {
            'semi furnished', 'semi-furnished' => 'Semi-Furnished',
            'fully furnished', 'furnished' => 'Fully Furnished',
            'unfurnished' => 'Unfurnished',
            default => $raw,
        };
    }

    private function legacyAreaUnit(mixed $value): string
    {
        $key = trim((string) $value);
        if ($key === '') {
            return 'Sq Ft';
        }
        $units = $this->loadUnitLookup();
        if (isset($units[$key])) {
            return $units[$key];
        }

        return ctype_digit($key) ? 'Sq Ft' : $key;
    }

    /** @return array<string, mixed> */
    private function legacyDetails(object $property, ?string $builderName, ?string $builderOverview): array
    {
        $floor = $this->firstNonEmpty($property->floor_number ?? null);
        if ($floor === null && ! blank($property->floorNumber ?? null) && (int) $property->floorNumber > 0) {
            $floor = ! blank($property->totalFloorNumber ?? null) && (int) $property->totalFloorNumber > 0
                ? "{$property->floorNumber} out of {$property->totalFloorNumber}"
                : (string) $property->floorNumber;
        }
        if ($floor !== null && in_array(strtolower(trim($floor)), ['0', '0 out of 0'], true)) {
            $floor = null;
        }

        $parkingCount = (int) ($property->car_parking ?? 0) ?: (int) ($property->reserve_Parking ?? 0);
        $balconies = (int) ($property->pro_bal ?? 0);
        $bookingRaw = $this->firstNonEmpty($property->booking_amount ?? null);
        $bookingFormatted = ($bookingRaw !== null && ctype_digit($bookingRaw) && (int) $bookingRaw > 0)
            ? '₹'.number_format((float) $bookingRaw, 0, '.', ',')
            : ($bookingRaw !== null && $bookingRaw !== '0' ? $bookingRaw : null);

        $candidates = [
            'possession_status' => $this->firstNonEmpty($property->pro_pstatus ?? null),
            'property_age' => $this->firstNonEmpty($property->property_age ?? null),
            'floor' => $floor,
            'balconies' => $balconies > 0 ? (string) $balconies : null,
            'facing' => $this->firstNonEmpty($property->facing ?? null),
            'overlooking' => $this->firstNonEmpty($property->overlooking ?? null, $property->flat_view ?? null),
            'ownership' => $this->firstNonEmpty($property->type_of_ownership ?? null),
            'transaction_type' => $this->firstNonEmpty($property->transaction_type ?? null, $property->transactionType ?? null),
            'parking' => $parkingCount > 0 ? "{$parkingCount} Covered" : $this->firstNonEmpty($property->parking ?? null),
            'booking_amount' => $bookingFormatted,
            'price_breakup' => $this->firstNonEmpty($property->price_breakup ?? null),
            'maintenance' => $this->firstNonEmpty($property->maintenance ?? null),
            'unit_no' => $this->firstNonEmpty($property->unit_no ?? null),
            'flooring' => $this->firstNonEmpty($property->flooring ?? null),
            'water_availability' => $this->firstNonEmpty($property->water_availability ?? null),
            'electricity_status' => $this->firstNonEmpty($property->status_of_electricity ?? null),
            'additional_rooms' => $this->firstNonEmpty($property->additional_rooms ?? null),
            'video_url' => $this->firstNonEmpty($property->video_link ?? null),
            'builder_name' => $builderName,
            'builder_overview' => $builderOverview,
            'legacy_project_id' => $property->project_id ?? $property->projid ?? null,
        ];

        return array_filter($candidates, static fn ($val): bool => $val !== null && $val !== '');
    }

    private function firstNonEmpty(mixed ...$values): ?string
    {
        foreach ($values as $value) {
            $str = trim((string) ($value ?? ''));
            if ($str !== '') {
                return $str;
            }
        }

        return null;
    }

    /** @return array<string, string> */
    private function loadAmenityLookup(): array
    {
        if ($this->amenityLookup !== null) {
            return $this->amenityLookup;
        }
        $this->amenityLookup = [];
        if (Schema::hasTable('amenities')) {
            foreach (DB::table('amenities')->select('id', 'name')->get() as $row) {
                $this->amenityLookup[(string) $row->id] = trim((string) $row->name);
            }
        }

        return $this->amenityLookup;
    }

    /** @return array<string, array{name: string, overview: string}> */
    private function loadBuilderLookup(): array
    {
        if ($this->builderLookup !== null) {
            return $this->builderLookup;
        }
        $this->builderLookup = [];
        if (Schema::hasTable('builder_img')) {
            foreach (DB::table('builder_img')->select('cid', 'cname', 'overview')->get() as $row) {
                $plainOverview = trim(preg_replace('/\s+/', ' ', html_entity_decode(strip_tags((string) ($row->overview ?? '')), ENT_QUOTES | ENT_HTML5, 'UTF-8')) ?? '');
                $this->builderLookup[(string) $row->cid] = [
                    'name' => trim((string) $row->cname),
                    'overview' => $plainOverview,
                ];
            }
        }

        return $this->builderLookup;
    }

    /** @return array<string, array{name: string, phone: ?string, type: ?string}> */
    private function loadUserLookup(): array
    {
        if ($this->userLookup !== null) {
            return $this->userLookup;
        }
        $this->userLookup = [];
        if (Schema::hasTable('app_users')) {
            foreach (DB::table('app_users')->select('id', 'name', 'mobile_number', 'user_type')->get() as $row) {
                $this->userLookup[(string) $row->id] = [
                    'name' => trim((string) ($row->name ?? '')),
                    'phone' => $this->firstNonEmpty($row->mobile_number ?? null),
                    'type' => $this->firstNonEmpty($row->user_type ?? null),
                ];
            }
        }

        return $this->userLookup;
    }

    /** @return array<string, string> */
    private function loadUnitLookup(): array
    {
        if ($this->unitLookup !== null) {
            return $this->unitLookup;
        }
        $this->unitLookup = [];
        if (Schema::hasTable('sqf')) {
            foreach (DB::table('sqf')->select('id', 'name')->get() as $row) {
                $this->unitLookup[(string) $row->id] = trim((string) $row->name);
            }
        }

        return $this->unitLookup;
    }

    private function legacyWorkflowStatus(object $property): string
    {
        return match ($property->mobile_status ?? null) {
            'rejected' => 'REJECTED', 'paused' => 'PAUSED', 'archived' => 'ARCHIVED',
            'pending' => 'PENDING', default => (int) ($property->status ?? 0) === 1 ? 'ACTIVE' : 'PENDING',
        };
    }

    private function legacyApprovalStatus(object $property): string
    {
        return ($property->mobile_status ?? null) ?: ((int) ($property->status ?? 0) === 1 ? 'approved' : 'pending');
    }

    private function priceDisplay(float $price, string $listingType, ?string $period): string
    {
        $display = '₹'.number_format($price, 0, '.', ',');

        return strtolower($listingType) === 'rent' && $period !== null ? $display.' '.$period : $display;
    }

    private function legacyUrl(?string $value, ?string $overridePrefix = null): ?string
    {
        if (blank($value)) {
            return null;
        }
        if (filter_var($value, FILTER_VALIDATE_URL)) {
            return $value;
        }
        $base = config('investormart.legacy_media_base_url');

        if (blank($base)) {
            return null;
        }

        $path = ltrim($value, '/');
        if (! str_contains($path, '/')) {
            $prefix = $overridePrefix ?: config('investormart.legacy_property_media_prefix');
            $path = blank($prefix) ? $path : trim($prefix, '/').'/'.$path;
        }

        return $base.'/'.$path;
    }

    private function mediaUrl(?string $objectKey): ?string
    {
        if (blank($objectKey)) {
            return null;
        }

        $base = config('investormart.media_public_base_url');

        return blank($base) ? null : $base.'/'.ltrim($objectKey, '/');
    }
}
