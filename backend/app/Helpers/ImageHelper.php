<?php

namespace App\Helpers;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class ImageHelper
{
    /**
     * Store an uploaded image to a disk path and return the relative path.
     */
    public static function store(UploadedFile $file, string $directory, string $disk = 'public'): string
    {
        $extension = $file->getClientOriginalExtension() ?: 'jpg';
        $filename  = Str::uuid() . '.' . $extension;
        $path      = $directory . '/' . $filename;

        Storage::disk($disk)->put($path, file_get_contents($file->getRealPath()));

        return $path;
    }

    /**
     * Delete a stored image.
     */
    public static function delete(string $path, string $disk = 'public'): void
    {
        if ($path && Storage::disk($disk)->exists($path)) {
            Storage::disk($disk)->delete($path);
        }
    }

    /**
     * Return the full URL for a stored image path.
     */
    public static function url(?string $path, string $disk = 'public'): ?string
    {
        if (! $path) {
            return null;
        }

        return Storage::disk($disk)->url($path);
    }
}
