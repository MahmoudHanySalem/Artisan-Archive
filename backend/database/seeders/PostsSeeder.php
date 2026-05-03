<?php

namespace Database\Seeders;

use Database\Seeders\Helpers\ImageDownloader;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

/**
 * Seeds ~20 posts (~2 per artist), a couple of post_likes per post, a couple of
 * post_comments per post, and a sparse follow graph between users.
 *
 * Runs AFTER UserSeeder + CatalogSeeder so we can:
 *   - link some posts to a real Product (the "Featured in this post" overlay)
 *   - reference real artist + buyer IDs.
 */
class PostsSeeder extends Seeder
{
    public function run(): void
    {
        $this->command->info('Seeding social posts, likes, comments, follows...');

        $artists = UserSeeder::getArtistIds();          // [handle => id]
        $buyers  = UserSeeder::getBuyerIds();
        $allUsers = array_values(array_merge($artists, $buyers));

        $captions = $this->captionsByCategory();
        $hashtagsPool = ['NileClay', 'HandmadeHeritage', 'PotteryJourney', 'EgyptianCraft', 'Ceramics', 'Handmade', 'NewRelease', 'LoomWeaving', 'Inlaid', 'CairoMakers'];

        // ── 1. Posts ──────────────────────────────────────────────────────────
        $i = 0;
        foreach ($artists as $handle => $artistId) {
            // pick one of this artist's products (if any) as the linked product
            $linkedProductId = DB::table('products')
                ->where('artist_id', $artistId)
                ->where('status', 'active')
                ->orderByDesc('id')
                ->value('id');

            // 2 posts per artist
            for ($n = 0; $n < 2; $n++) {
                $i++;
                $isVideo  = ($i % 6 === 0); // every 6th post is a "video"
                $category = ['finished_work', 'work_in_progress', 'educational'][$i % 3];
                $status   = ($i % 9 === 0) ? 'draft' : 'published';
                $caption  = $captions[$category][array_rand($captions[$category])];
                $title    = $this->titleFromCaption($caption);

                // download a single cover image (deterministic per slug)
                $slug = "post-{$handle}-{$n}";
                $relPath = ImageDownloader::picsum($slug, 'posts', 1200, 900);
                $mediaPaths = $relPath ? [$relPath] : [];

                $hashtags = array_values(array_unique(array_map(
                    fn () => $hashtagsPool[array_rand($hashtagsPool)],
                    range(1, 3)
                )));

                $createdAt = now()->subDays(rand(0, 30))->subHours(rand(0, 20));

                $postId = DB::table('posts')->insertGetId([
                    'artist_id'         => $artistId,
                    'title'             => $title,
                    'caption'           => $caption,
                    'type'              => $isVideo ? 'video' : 'image',
                    'category'          => $category,
                    'status'            => $status,
                    'media_paths'       => json_encode($mediaPaths),
                    'hashtags'          => json_encode($hashtags),
                    'linked_product_id' => ($n === 0 && $linkedProductId) ? $linkedProductId : null,
                    'likes_count'       => 0,
                    'comments_count'    => 0,
                    'created_at'        => $createdAt,
                    'updated_at'        => $createdAt,
                ]);

                // ── 2. Likes ──────────────────────────────────────────────────
                $likers = collect($allUsers)
                    ->shuffle()
                    ->take(rand(8, 25))
                    ->reject(fn ($id) => $id === $artistId);

                $likeRows = $likers->map(fn ($uid) => [
                    'user_id'    => $uid,
                    'post_id'    => $postId,
                    'created_at' => $createdAt,
                    'updated_at' => $createdAt,
                ])->all();

                if ($likeRows) {
                    DB::table('post_likes')->insert($likeRows);
                    DB::table('posts')->where('id', $postId)->update(['likes_count' => count($likeRows)]);
                }

                // ── 3. Comments ───────────────────────────────────────────────
                $commenters = collect($allUsers)
                    ->shuffle()
                    ->take(rand(2, 6))
                    ->reject(fn ($id) => $id === $artistId);

                $commentBodies = [
                    'The depth of that glaze is incredible! Will these be available for international shipping?',
                    'Stunning craftsmanship — every grain tells a story.',
                    'Where do you source the clay from? The earth tones are gorgeous.',
                    'I would love to see a video of the throwing process!',
                    'Adding this to my wishlist immediately.',
                    'The patience this requires is humbling. Thank you for sharing.',
                ];

                foreach ($commenters as $uid) {
                    DB::table('post_comments')->insert([
                        'user_id'    => $uid,
                        'post_id'    => $postId,
                        'body'       => $commentBodies[array_rand($commentBodies)],
                        'created_at' => $createdAt->copy()->addMinutes(rand(5, 240)),
                        'updated_at' => $createdAt->copy()->addMinutes(rand(5, 240)),
                    ]);
                }

                DB::table('posts')->where('id', $postId)
                    ->update(['comments_count' => $commenters->count()]);
            }
        }

        // ── 4. Follow graph ───────────────────────────────────────────────────
        $follows = [];
        foreach (array_merge($artists, $buyers) as $followerId) {
            $followCount = rand(2, 5);
            $targets = collect($artists)
                ->values()
                ->shuffle()
                ->take($followCount)
                ->reject(fn ($id) => $id === $followerId);

            foreach ($targets as $targetId) {
                $follows[] = [
                    'follower_id'  => $followerId,
                    'following_id' => $targetId,
                    'created_at'   => now(),
                    'updated_at'   => now(),
                ];
            }
        }
        // de-dupe (follower_id + following_id is unique)
        $unique = collect($follows)
            ->unique(fn ($r) => $r['follower_id'] . '-' . $r['following_id'])
            ->values()
            ->all();
        if ($unique) {
            DB::table('follows')->insert($unique);
        }

        $this->command->info('  ✓ ' . DB::table('posts')->count() . ' posts, '
            . DB::table('post_likes')->count() . ' likes, '
            . DB::table('post_comments')->count() . ' comments, '
            . DB::table('follows')->count() . ' follows.');
    }

    private function titleFromCaption(string $caption): string
    {
        // first sentence, max 80 chars
        $sentence = preg_split('/[.!?]/', $caption, 2)[0] ?? $caption;
        return mb_strimwidth(trim($sentence), 0, 80, '…');
    }

    private function captionsByCategory(): array
    {
        return [
            'finished_work' => [
                "The Deep Teal Collection: just pulled these reactive glaze bowls from the kiln this morning. The variation in the deep teal comes from a new mixture of local Nile clay and crushed copper ore. Each piece reacts slightly differently to the atmospheric reduction.",
                "Atlas Walnut Console — finished. The final polish reveals the true character of the walnut. Each grain tells a story of the soil it grew in. Ready for the marketplace.",
                "Silk & Cotton Blend: The Oasis Collection is complete. Six months of patient weaving — each thread hand-dyed with indigo from the Western Desert.",
                "The Olive Wood Bowl Journey closes today. Carved from a single piece of 80-year-old olive root rescued from a Fayoum grove.",
            ],
            'work_in_progress' => [
                "Firing the new Terracotta batch from the Delta. The ancient techniques of Delta clay firing are a core part of my heritage. This batch is firing at a steady 900 degrees, bringing out the deep terracotta hues that define our signature aesthetic.",
                "Experimenting with a new blend of Aswan clay and local river sand. The throwing process feels entirely different today.",
                "Drafting Winter Patterns for the Loom — sketching motifs inspired by the Cairo geometric tradition. Will start warping the loom next week.",
                "Day 3 of carving: rough shape locked, now starting on the rim detail.",
            ],
            'educational' => [
                "How to read a glaze: a quick walkthrough on what those tiny pinholes tell you about your firing temperature.",
                "Tools of the loom — a 2 minute tour of the heddles, beater, and shuttles I use every single day.",
                "The chemistry of indigo: why the dye looks green when it's wet and only turns blue once it hits the air.",
                "Three ways to identify hand-thrown vs. slip-cast pottery — and why it matters for collectors.",
            ],
        ];
    }
}
