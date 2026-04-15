<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Requests\Chatbot\ChatRequest;
use App\Services\GroqService;
use Illuminate\Http\JsonResponse;

class ChatbotController extends ApiController
{
    public function __construct(private GroqService $groq) {}

    public function chat(ChatRequest $request): JsonResponse
    {
        $history = $request->validated()['history'];

        // Last item must be the user's current message
        $last = end($history);
        if (! $last || $last['role'] !== 'user') {
            return $this->error('Last message in history must be from the user.', 422);
        }

        $currentMessage = $last['text'];
        $priorHistory   = \array_slice($history, 0, -1);

        try {
            $reply = $this->groq->chat($priorHistory, $currentMessage);
        } catch (\RuntimeException $e) {
            return $this->error($e->getMessage(), 503);
        }

        return $this->success(['reply' => $reply]);
    }
}
