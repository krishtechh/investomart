<?php

namespace Database\Seeders;

use App\Models\Account;
use App\Models\Listing;
use App\Models\ListingMedia;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        $builders = [
            'bld_oberoi' => Account::firstOrCreate(
                ['phone' => '9823011223'],
                [
                    'country_code' => '+91',
                    'name' => 'Oberoi Green Homes & Realty',
                    'email' => 'oberoi@greenhomes.in',
                    'role' => 'builder',
                    'provider_type' => 'builder',
                    'company_name' => 'Oberoi Green Homes & Realty',
                    'phone_verified_at' => now(),
                    'is_active' => true,
                ]
            ),
            'bld_nexa' => Account::firstOrCreate(
                ['phone' => '9876543210'],
                [
                    'country_code' => '+91',
                    'name' => 'Nexa Homes Pvt. Ltd.',
                    'email' => 'info@nexahomes.in',
                    'role' => 'builder',
                    'provider_type' => 'builder',
                    'company_name' => 'Nexa Homes Pvt. Ltd.',
                    'phone_verified_at' => now(),
                    'is_active' => true,
                ]
            ),
            'bld_godrej' => Account::firstOrCreate(
                ['phone' => '9711044556'],
                [
                    'country_code' => '+91',
                    'name' => 'Godrej Signature Estates',
                    'email' => 'sales@godrejproperties.com',
                    'role' => 'builder',
                    'provider_type' => 'builder',
                    'company_name' => 'Godrej Signature Estates',
                    'phone_verified_at' => now(),
                    'is_active' => true,
                ]
            ),
        ];

        $properties = [
            [
                'reference' => 'PROP-MV1',
                'title' => 'Modern Villa',
                'property_type' => 'Villa',
                'listing_type' => 'Sale',
                'bedrooms' => '4',
                'bathrooms' => 4,
                'price' => 12500000,
                'price_period' => null,
                'deposit' => 2500000,
                'area' => 3200,
                'area_unit' => 'sqft',
                'furnishing' => 'Fully Furnished',
                'city' => 'Noida',
                'location' => 'Sector 150, Noida',
                'address' => 'Sector 150, Noida Express Highway',
                'description' => 'Ultra-luxurious contemporary villa with double-height ceilings, private lawn, swimming pool, and Italian marble finishes.',
                'amenities' => ['Covered Parking', 'Private Garden', 'Swimming Pool', '24/7 Security', 'Power Backup'],
                'primary_image_url' => 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=600&q=80',
                'builder' => 'bld_oberoi',
            ],
            [
                'reference' => 'PROP-L3A',
                'title' => 'Luxury 3 BHK Apartment',
                'property_type' => 'Apartment',
                'listing_type' => 'Rent',
                'bedrooms' => '3',
                'bathrooms' => 2,
                'price' => 32000,
                'price_period' => 'month',
                'deposit' => 90000,
                'area' => 1450,
                'area_unit' => 'sqft',
                'furnishing' => 'Fully Furnished',
                'city' => 'Noida',
                'location' => 'Sector 62, Noida',
                'address' => 'Tower B, Express Zenith, Sector 62, Noida',
                'description' => 'Designer 3 BHK apartment with modular kitchen, wooden flooring in master bedroom, wrap-around balcony, and EV charging station.',
                'amenities' => ['Covered Parking', 'Clubhouse & Gym', '24/7 Security', 'Power Backup', 'EV Charging Station'],
                'primary_image_url' => 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=600&q=80',
                'builder' => 'bld_oberoi',
            ],
            [
                'reference' => 'PROP-PA1',
                'title' => 'Premium Apartment',
                'property_type' => 'Apartment',
                'listing_type' => 'Rent',
                'bedrooms' => '2',
                'bathrooms' => 2,
                'price' => 28000,
                'price_period' => 'month',
                'deposit' => 75000,
                'area' => 1250,
                'area_unit' => 'sqft',
                'furnishing' => 'Semi-Furnished',
                'city' => 'Gurugram',
                'location' => 'Sector 76, Gurugram',
                'address' => 'DLF Primus, Sector 76, Southern Peripheral Road, Gurugram',
                'description' => 'High-rise premium apartment facing the Aravali greens, featuring spacious living room and modular wardrobes.',
                'amenities' => ['Covered Parking', 'Swimming Pool', '24/7 Security', 'Power Backup'],
                'primary_image_url' => 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=600&q=80',
                'builder' => 'bld_oberoi',
            ],
            [
                'reference' => 'PROP-IH1',
                'title' => 'Independent House',
                'property_type' => 'Independent House',
                'listing_type' => 'Rent',
                'bedrooms' => '3',
                'bathrooms' => 3,
                'price' => 45000,
                'price_period' => 'month',
                'deposit' => 120000,
                'area' => 2200,
                'area_unit' => 'sqft',
                'furnishing' => 'Fully Furnished',
                'city' => 'Noida',
                'location' => 'Sector 45, Noida',
                'address' => 'Plot 88, Sector 45, Noida',
                'description' => 'Independent duplex house with private terrace, covered parking for 2 cars, and green quiet neighborhood.',
                'amenities' => ['Covered Parking', 'Private Garden', 'Power Backup', '24/7 Security'],
                'primary_image_url' => 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=600&q=80',
                'builder' => 'bld_oberoi',
            ],
            [
                'reference' => 'PROP-CS1',
                'title' => 'Commercial Space',
                'property_type' => 'Commercial',
                'listing_type' => 'Sale',
                'bedrooms' => null,
                'bathrooms' => 2,
                'price' => 24000000,
                'price_period' => null,
                'deposit' => null,
                'area' => 2800,
                'area_unit' => 'sqft',
                'furnishing' => null,
                'city' => 'Noida',
                'location' => 'Sector 62, Noida',
                'address' => 'Techzone Tower, Sector 62, Noida',
                'description' => 'Grade-A office and commercial space in premier IT hub with 100% power backup and ample parking.',
                'amenities' => ['Covered Parking', '24/7 Security', 'Power Backup', 'Central AC', 'High Speed Elevators'],
                'primary_image_url' => 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=600&q=80',
                'builder' => 'bld_oberoi',
            ],
            [
                'reference' => 'PROP-1',
                'title' => 'Luxury 3 BHK Skyline View Apartment',
                'property_type' => 'Apartment',
                'listing_type' => 'Rent',
                'bedrooms' => '3',
                'bathrooms' => 3,
                'price' => 42000,
                'price_period' => 'month',
                'deposit' => 120000,
                'area' => 1850,
                'area_unit' => 'sqft',
                'furnishing' => 'Fully Furnished',
                'city' => 'Delhi',
                'location' => 'Connaught Place, Central Delhi',
                'address' => 'Tower 4, Floor 14, Prestige Grove, Connaught Place, New Delhi',
                'description' => 'Breathtaking high-floor 3 BHK apartment featuring Italian marble flooring, modular kitchen with chimney & dishwasher, wrap-around balcony with city skyline views, and 24/7 power backup.',
                'amenities' => ['Covered Parking', 'Swimming Pool', 'Clubhouse & Gym', '24/7 Security', 'Power Backup', 'EV Charging Station'],
                'primary_image_url' => 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1000&q=80',
                'builder' => 'bld_nexa',
            ],
            [
                'reference' => 'PROP-2',
                'title' => 'Modern 2 BHK Gated Community Residence',
                'property_type' => 'Apartment',
                'listing_type' => 'Rent',
                'bedrooms' => '2',
                'bathrooms' => 2,
                'price' => 28000,
                'price_period' => 'month',
                'deposit' => 75000,
                'area' => 1240,
                'area_unit' => 'sqft',
                'furnishing' => 'Semi-Furnished',
                'city' => 'Gurugram',
                'location' => 'Cyber City, Gurugram',
                'address' => 'Flat 302, Godrej Splendour, Cyber Hub, Gurugram',
                'description' => 'Ideal home for working professionals. Located within 5 minutes of corporate offices. Features open-plan layout, modular wardrobes, piped gas connection, and dedicated children play area.',
                'amenities' => ['Covered Parking', '24/7 Security', 'Power Backup', 'Gymnasium', 'Jogging Track', 'CCTV Surveillance'],
                'primary_image_url' => 'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=1000&q=80',
                'builder' => 'bld_godrej',
            ],
            [
                'reference' => 'PROP-PL1',
                'title' => 'Residential Gated Villa Plot',
                'property_type' => 'Plot/Land',
                'listing_type' => 'Sale',
                'bedrooms' => null,
                'bathrooms' => null,
                'price' => 8500000,
                'price_period' => null,
                'deposit' => null,
                'area' => 2400,
                'area_unit' => 'sqft',
                'furnishing' => null,
                'city' => 'Greater Noida',
                'location' => 'Yamuna Expressway, Greater Noida',
                'address' => 'Pocket A, Sector 22D, Yamuna Expressway, Greater Noida',
                'description' => 'Freehold residential corner plot within premium gated township facing 18m wide road with immediate registry and clubhouse access.',
                'amenities' => ['24/7 Security', 'Gated Community', 'Wide Roads', 'Street Lights'],
                'primary_image_url' => 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1000&q=80',
                'builder' => 'bld_nexa',
            ],
        ];

        foreach ($properties as $prop) {
            $builderKey = $prop['builder'];
            $provider = $builders[$builderKey];
            unset($prop['builder']);

            Listing::updateOrCreate(
                ['reference' => $prop['reference']],
                array_merge($prop, [
                    'id' => (string) Str::uuid(),
                    'provider_account_id' => $provider->id,
                    'contact_name' => $provider->name,
                    'contact_phone' => $provider->phone,
                    'approval_status' => 'approved',
                    'provider_status' => 'active',
                    'capacity_status' => 'eligible',
                    'submitted_at' => now(),
                    'approved_at' => now(),
                ])
            );
        }
    }
}
