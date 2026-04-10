<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class ValidateImageUpload
{
    private const ALLOWED_MIMES = ['image/jpeg', 'image/png', 'image/webp'];
    private const MAX_SIZE_KB   = 5120; // 5 MB

    public function handle(Request $request, Closure $next, string ...$fields): Response
    {
        $fieldsToCheck = empty($fields) ? ['image', 'images', 'avatar', 'cover_image'] : $fields;

        foreach ($fieldsToCheck as $field) {
            if ($request->hasFile($field)) {
                $files = is_array($request->file($field))
                    ? $request->file($field)
                    : [$request->file($field)];

                foreach ($files as $file) {
                    if (! $file->isValid()) {
                        continue;
                    }

                    if (! in_array($file->getMimeType(), self::ALLOWED_MIMES)) {
                        return response()->json([
                            'success' => false,
                            'message' => 'Invalid image type. Only JPG, PNG, and WebP are allowed.',
                            'errors'  => [$field => ['Only JPG, PNG, and WebP images are allowed.']],
                        ], 422);
                    }

                    if ($file->getSize() > self::MAX_SIZE_KB * 1024) {
                        return response()->json([
                            'success' => false,
                            'message' => 'Image too large. Maximum size is 5MB.',
                            'errors'  => [$field => ['Image must not exceed 5MB.']],
                        ], 422);
                    }
                }
            }
        }

        return $next($request);
    }
}
