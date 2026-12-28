<?php

namespace Database\Seeders;

use App\Features\Product\Product;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class ProductSeeder extends Seeder
{
    /**
     * Run the database seeds with accurate, verified, and high-resolution Unsplash product images.
     */
    public function run(): void
    {
        $products = [
            [
                'id' => 1,
                'name' => 'Paus Biru - Kursi Lipat Camping Portable Outdoor',
                'category' => 'Outdoor',
                'price' => 89000,
                'old_price' => 240000,
                'rating' => 4.9,
                'reviews_count' => 1250,
                'image_url' => 'https://images.unsplash.com/photo-1596162954151-cdcb4c0f70a8?q=80&w=800&auto=format&fit=crop',
                'badge' => '150KG KAPASITAS BEBAN',
                'description' => 'Kursi lipat camping portable super kokoh beban max 150kg dengan rangka baja tebal dan kain oxford berkualitas tinggi, mudah dilipat untuk bersantai di alam terbuka.',
                'is_popular' => true,
                'stock' => 45,
                'specs' => [
                    'brand' => 'Paus Biru Outdoor',
                    'material' => 'Rangka Baja + Kain Oxford 600D',
                    'max_load' => '150 kg',
                    'weight' => '1.8 kg',
                ],
            ],
            [
                'id' => 2,
                'name' => 'Smart Watch AMOLED Screen Water Resistant',
                'category' => 'Electronics',
                'price' => 149000,
                'old_price' => 350000,
                'rating' => 4.8,
                'reviews_count' => 840,
                'image_url' => 'https://images.unsplash.com/photo-1579586337278-3befd40fd17a?q=80&w=800&auto=format&fit=crop',
                'badge' => 'SUPER BRAND DAY',
                'description' => 'Jam tangan pintar layar sentuh HD AMOLED jernih, tahan air, dilengkapi sensor detak jantung 24/7 dan pelacak aktivitas olahraga lengkap.',
                'is_popular' => true,
                'stock' => 30,
                'specs' => [
                    'display' => '1.43" HD AMOLED',
                    'water_resistance' => 'IP68',
                    'battery_life' => '7 Hari',
                    'connectivity' => 'Bluetooth 5.3',
                ],
            ],
            [
                'id' => 7,
                'name' => 'Backpack Tactical Outdoor 45L Waterproof',
                'category' => 'Outdoor',
                'price' => 185000,
                'old_price' => 370000,
                'rating' => 4.8,
                'reviews_count' => 530,
                'image_url' => 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?q=80&w=800&auto=format&fit=crop',
                'badge' => 'KAPASITAS BESAR',
                'description' => 'Tas ransel carrier gunung 45 liter multifungsi dengan sistem bantalan punggung ergonomis, tali dada pengunci, dan bahan cordura tahan gesekan.',
                'is_popular' => true,
                'stock' => 22,
                'specs' => [
                    'capacity' => '45 Liter',
                    'material' => 'Cordura 1000D Water-Repellent',
                    'weight' => '1.3 kg',
                ],
            ],
            [
                'id' => 8,
                'name' => 'Kamera Instan Polaroid Vintage Retro',
                'category' => 'Electronics',
                'price' => 899000,
                'old_price' => 1250000,
                'rating' => 4.9,
                'reviews_count' => 720,
                'image_url' => 'https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?q=80&w=800&auto=format&fit=crop',
                'badge' => 'GARANSI RESMI',
                'description' => 'Kamera polaroid analog cetak instan warna retro klasik dengan flash otomatis dan lensa fokus presisi untuk kenangan foto tak terlupakan.',
                'is_popular' => true,
                'stock' => 12,
                'specs' => [
                    'film_type' => 'Instant Mini Film',
                    'flash' => 'Auto Flash Built-in',
                    'warranty' => '1 Tahun Resmi',
                ],
            ],
            [
                'id' => 9,
                'name' => 'Kacamata Hitam Polarized UV400 Protection',
                'category' => 'Fashion',
                'price' => 79000,
                'old_price' => 180000,
                'rating' => 4.7,
                'reviews_count' => 1100,
                'image_url' => 'https://images.unsplash.com/photo-1572635196237-14b3f281503f?q=80&w=800&auto=format&fit=crop',
                'badge' => 'ANTI SILAU',
                'description' => 'Kacamata hitam anti silau dengan lensa polarized UV400 pelindung mata dari terik matahari pantai dan kenyamanan berkendara siang hari.',
                'is_popular' => false,
                'stock' => 60,
                'specs' => [
                    'lens' => 'TAC Polarized UV400',
                    'frame' => 'TR90 Lightweight',
                    'gender' => 'Unisex',
                ],
            ],
            [
                'id' => 10,
                'name' => 'Botol Minum Termos Stainless Steel 1000ml',
                'category' => 'Outdoor',
                'price' => 95000,
                'old_price' => 190000,
                'rating' => 4.9,
                'reviews_count' => 1430,
                'image_url' => 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?q=80&w=800&auto=format&fit=crop',
                'badge' => 'TAHAN 24 JAM',
                'description' => 'Tumbler termos travel stainless steel food grade 304 berdinding ganda, menjaga suhu dingin es hingga 24 jam dan air panas hingga 12 jam.',
                'is_popular' => true,
                'stock' => 50,
                'specs' => [
                    'capacity' => '1000 ml',
                    'material' => 'Stainless Steel 304 Food Grade',
                    'insulation' => 'Double Wall Vacuum (24h Cold / 12h Hot)',
                ],
            ],
        ];

        foreach ($products as $data) {
            Product::updateOrCreate(
                ['id' => $data['id']],
                $data
            );
        }

        if (DB::getDriverName() === 'pgsql') {
            DB::statement("SELECT setval(pg_get_serial_sequence('products', 'id'), COALESCE((SELECT MAX(id) FROM products), 1), true)");
        }
    }
}
