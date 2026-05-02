<?php

namespace Database\Seeders\Helpers;

use Illuminate\Support\Facades\Storage;

/**
 * Downloads remote images into the public storage disk.
 *
 * - Idempotent: if the destination file already exists, the download is skipped.
 * - Picsum-based for products / services / chat attachments (deterministic per seed).
 * - Pravatar-based for user avatars (stable face per email).
 * - On download failure, logs a warning and returns null. The caller must decide whether
 *   to insert a DB row that references a missing path. For best results, only persist the
 *   returned path when it is non-null.
 */
class ImageDownloader
{
    private const PICSUM_BASE   = 'https://picsum.photos/seed';
    private const PRAVATAR_BASE = 'https://i.pravatar.cc';
    private const TIMEOUT_SEC   = 20;

    /**
     * Download a Picsum image by seed and store it under storage/app/public/{dir}/{filename}.
     *
     * @return string|null  Relative path inside the public disk (e.g. "products/jewelry-01.jpg"), or null on failure.
     */
    public static function picsum(string $dir, string $filename, string $seed, int $width = 800, int $height = 800): ?string
    {
        $relPath = trim($dir, '/') . '/' . $filename;
        if (Storage::disk('public')->exists($relPath)) {
            return $relPath;
        }

        $url = sprintf('%s/%s/%d/%d', self::PICSUM_BASE, urlencode($seed), $width, $height);

        return self::fetchAndStore($url, $relPath);
    }

    /**
     * Download a Pravatar avatar for an email, store under storage/app/public/avatars/{filename}.jpg.
     *
     * @return string|null  Relative path inside the public disk, or null on failure.
     */
    public static function avatar(string $email, ?string $filename = null, int $size = 300): ?string
    {
        $filename = $filename ?: (md5($email) . '.jpg');
        $relPath  = 'avatars/' . $filename;

        if (Storage::disk('public')->exists($relPath)) {
            return $relPath;
        }

        $url = sprintf('%s/%d?u=%s', self::PRAVATAR_BASE, $size, urlencode($email));

        return self::fetchAndStore($url, $relPath);
    }

    /**
     * Fetch a URL and write the body to the given relative path on the public disk.
     */
    private static function fetchAndStore(string $url, string $relPath): ?string
    {
        $bytes = self::httpGet($url);
        if ($bytes === null || strlen($bytes) < 100) {
            // Body too small / empty — likely an error response, not an image.
            error_log("[ImageDownloader] Failed to download $url");
            return null;
        }

        Storage::disk('public')->put($relPath, $bytes);
        return $relPath;
    }

    /**
     * Minimal cURL-based GET that follows redirects and returns the response body or null on error.
     */
    private static function httpGet(string $url): ?string
    {
        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_FOLLOWLOCATION => true,
            CURLOPT_MAXREDIRS      => 5,
            CURLOPT_TIMEOUT        => self::TIMEOUT_SEC,
            CURLOPT_USERAGENT      => 'ArtisanalArchive-Seeder/1.0',
            CURLOPT_SSL_VERIFYPEER => false,  // local-demo only
        ]);

        $body = curl_exec($ch);
        $code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $err  = curl_error($ch);
        curl_close($ch);

        if ($body === false || $code < 200 || $code >= 400) {
            error_log("[ImageDownloader] HTTP $code on $url — $err");
            return null;
        }

        return $body;
    }
}
