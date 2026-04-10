<?php

namespace App\Http\Controllers\Api\V1;

use App\Services\GeminiService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ChatbotController extends ApiController
{
    public function __construct(private GeminiService $gemini) {}

    public function chat(Request $request): JsonResponse
    {
        $data = $request->validate([
            'message'        => ['required', 'string', 'max:2000'],
            'history'        => ['sometimes', 'array', 'max:20'],
            'history.*.role' => ['required_with:history', 'in:user,model'],
            'history.*.parts'=> ['required_with:history', 'array'],
            'history.*.parts.*.text' => ['required_with:history', 'string'],
        ]);

        try {
            $reply = $this->gemini->chat(
                $data['history'] ?? [],
                $data['message']
            );
        } catch (\RuntimeException $e) {
            return $this->error('The AI assistant is temporarily unavailable. Please try again later.', 503);
        }

        return $this->success(['reply' => $reply]);
    }
}
