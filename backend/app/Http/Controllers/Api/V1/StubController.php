<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;

class StubController extends Controller
{
    public function stub(): JsonResponse
    {
        return response()->json([
            'success' => false,
            'message' => 'This feature is planned for a future release.',
        ], 501);
    }
}
