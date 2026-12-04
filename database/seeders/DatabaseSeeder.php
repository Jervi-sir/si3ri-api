<?php

namespace Database\Seeders;

use App\Enums\GoldDirection;
use App\Enums\GoldOrigin;
use App\Enums\GoldPricingMode;
use App\Enums\GoldPurity;
use App\Enums\ProductPricingMode;
use App\Enums\ProductStatus;
use App\Enums\StoreStatus;
use App\Enums\UserRole;
use App\Enums\UserStatus;
use App\Models\GoldPriceSnapshot;
use App\Models\Product;
use App\Models\ProductCategory;
use App\Models\Store;
use App\Models\StoreGoldPrice;
use App\Models\SubscriptionPlan;
use App\Models\User;
use App\Support\GoldMath;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $admin = User::query()->firstOrCreate(
            ['email' => 'admin@si3ri.dz'],
            [
                'first_name' => 'Admin',
                'last_name' => 'Si3ri',
                'phone' => '+213550000001',
                'password' => 'password',
                'role' => UserRole::Admin,
                'status' => UserStatus::Active,
                'email_verified_at' => now(),
            ],
        );

        $jeweler = User::query()->firstOrCreate(
            ['email' => 'bijoutier@si3ri.dz'],
            [
                'first_name' => 'Karim',
                'last_name' => 'Benali',
                'phone' => '+213550000002',
                'password' => 'password',
                'role' => UserRole::Customer,
                'status' => UserStatus::Active,
                'email_verified_at' => now(),
            ],
        );

        $categories = [
            ['name_fr' => 'Bagues', 'name_ar' => 'خواتم', 'name_en' => 'Rings', 'slug' => 'bagues', 'sort_order' => 1],
            ['name_fr' => 'Colliers & Chaînes', 'name_ar' => 'عقود وسلاسل', 'name_en' => 'Necklaces', 'slug' => 'colliers-chaines', 'sort_order' => 2],
            ['name_fr' => 'Bracelets', 'name_ar' => 'أساور', 'name_en' => 'Bracelets', 'slug' => 'bracelets', 'sort_order' => 3],
            ['name_fr' => 'Parures', 'name_ar' => 'أطقم', 'name_en' => 'Sets', 'slug' => 'parures', 'sort_order' => 4],
            ['name_fr' => 'Boucles d\'oreilles', 'name_ar' => 'أقراط', 'name_en' => 'Earrings', 'slug' => 'boucles-oreilles', 'sort_order' => 5],
            ['name_fr' => 'Lingots & Pièces', 'name_ar' => 'سبائك وعملات', 'name_en' => 'Bullion & Coins', 'slug' => 'lingots-pieces', 'sort_order' => 6],
        ];

        $categoryModels = [];
        foreach ($categories as $cat) {
            $categoryModels[$cat['slug']] = ProductCategory::query()->firstOrCreate(
                ['slug' => $cat['slug']],
                [...$cat, 'is_active' => true],
            );
        }

        SubscriptionPlan::query()->firstOrCreate(
            ['slug' => 'essentiel-mensuel'],
            [
                'name' => 'Essentiel',
                'price_dzd' => '3500.00',
                'duration_days' => 30,
                'features' => [
                    'Vitrine vérifiée sur Si3ri',
                    'Tarifs achat/vente en direct dans le comparateur',
                    'Tarification automatique indexée sur XAU/USD',
                    'Jusqu\'à 50 bijoux publiés',
                ],
                'is_active' => true,
            ],
        );

        SubscriptionPlan::query()->firstOrCreate(
            ['slug' => 'pro-mensuel'],
            [
                'name' => 'Pro Bijoutier',
                'price_dzd' => '6500.00',
                'duration_days' => 30,
                'features' => [
                    'Tout le plan Essentiel',
                    'Catalogue bijoux illimité (prix fixe ou au poids)',
                    'Mise en avant prioritaire par wilaya',
                    'Historique complet des variations de prix',
                ],
                'is_active' => true,
            ],
        );

        SubscriptionPlan::query()->firstOrCreate(
            ['slug' => 'annuel-pro'],
            [
                'name' => 'Pro Annuel',
                'price_dzd' => '65000.00',
                'duration_days' => 365,
                'features' => [
                    '2 mois offerts sur le plan Pro Bijoutier',
                    'Badge Bijoutier Partenaire',
                    'Support prioritaire',
                ],
                'is_active' => true,
            ],
        );

        $snapshot = GoldPriceSnapshot::query()->latest('quoted_at')->first();
        if ($snapshot === null) {
            $basePrices = ['2638.40', '2641.15', '2644.80', '2642.30', '2647.90', '2651.25'];
            foreach ($basePrices as $index => $price) {
                $quotedAt = now()->subHours(count($basePrices) - $index);
                $snapshot = GoldPriceSnapshot::query()->create([
                    'source' => 'gold_api',
                    'price_usd_per_ounce' => $price,
                    'quoted_at' => $quotedAt,
                    'created_at' => $quotedAt,
                ]);
            }
        }

        $store = Store::query()->firstOrCreate(
            ['slug' => 'maison-benali-alger'],
            [
                'owner_id' => $jeweler->id,
                'name' => 'Maison Benali Joaillerie',
                'description' => 'Bijouterie artisanale spécialisée en or 18k italien et algérien au cœur d\'Alger.',
                'phone' => '+213550123456',
                'email' => 'contact@maisonbenali.dz',
                'wilaya_code' => '16',
                'address' => 'Rue Didouche Mourad, Alger Centre',
                'usd_dzd_rate' => '245.0000',
                'status' => StoreStatus::Active,
                'verified_at' => now(),
                'is_published' => true,
            ],
        );

        $priceTuples = [
            [GoldPurity::K18, GoldOrigin::Algerian, GoldDirection::Sell, '3.5000', '200.00'],
            [GoldPurity::K18, GoldOrigin::Algerian, GoldDirection::Buy, '-4.0000', '0.00'],
            [GoldPurity::K18, GoldOrigin::Italian, GoldDirection::Sell, '6.0000', '350.00'],
            [GoldPurity::K18, GoldOrigin::Italian, GoldDirection::Buy, '-3.0000', '0.00'],
            [GoldPurity::K21, GoldOrigin::Turkish, GoldDirection::Sell, '4.5000', '250.00'],
            [GoldPurity::K24, GoldOrigin::Unspecified, GoldDirection::Sell, '2.0000', '0.00'],
        ];

        foreach ($priceTuples as [$purity, $origin, $direction, $adjPct, $adjAmt]) {
            $computed = GoldMath::automaticStorePriceDzd(
                (string) $snapshot->price_usd_per_ounce,
                $purity,
                (string) $store->usd_dzd_rate,
                $adjPct,
                $adjAmt,
            );

            StoreGoldPrice::query()->firstOrCreate(
                [
                    'store_id' => $store->id,
                    'purity' => $purity,
                    'origin' => $origin,
                    'direction' => $direction,
                ],
                [
                    'pricing_mode' => GoldPricingMode::Automatic,
                    'fixed_price_dzd' => null,
                    'adjustment_percentage' => $adjPct,
                    'adjustment_amount_dzd' => $adjAmt,
                    'current_price_dzd' => $computed,
                    'is_published' => true,
                ],
            );
        }

        Product::query()->firstOrCreate(
            ['slug' => 'bague-solitaire-or-18k-italien'],
            [
                'store_id' => $store->id,
                'category_id' => $categoryModels['bagues']->id,
                'name' => 'Bague Solitaire Or 18k Italien',
                'description' => 'Bague fine façonnée en or 18 carats d\'importation italienne, finition polie miroir.',
                'purity' => GoldPurity::K18,
                'origin' => GoldOrigin::Italian,
                'weight_grams' => '4.2500',
                'pricing_mode' => ProductPricingMode::WeightBased,
                'fixed_price_dzd' => null,
                'craftsmanship_fee_dzd' => '9500.00',
                'status' => ProductStatus::Published,
                'is_available' => true,
            ],
        );

        Product::query()->firstOrCreate(
            ['slug' => 'bracelet-miskia-algerien-18k'],
            [
                'store_id' => $store->id,
                'category_id' => $categoryModels['bracelets']->id,
                'name' => 'Bracelet Miskia Traditionnel 18k',
                'description' => 'Bracelet traditionnel algérien en or 18 carats certifié, travaillé à la main.',
                'purity' => GoldPurity::K18,
                'origin' => GoldOrigin::Algerian,
                'weight_grams' => '11.4000',
                'pricing_mode' => ProductPricingMode::WeightBased,
                'fixed_price_dzd' => null,
                'craftsmanship_fee_dzd' => '14000.00',
                'status' => ProductStatus::Published,
                'is_available' => true,
            ],
        );

        // Ensure admin user variable is used for static analysis clarity
        unset($admin);
    }
}
