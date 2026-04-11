<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Requests\Chatbot\ChatRequest;
use App\Services\GeminiService;
use Illuminate\Http\JsonResponse;

class ChatbotController extends ApiController
{
    public function __construct(private GeminiService $gemini) {}

    public function chat(ChatRequest $request): JsonResponse
    {
        $data = $request->validated();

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
