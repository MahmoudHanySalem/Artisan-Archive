<?php

namespace App\Http\Requests\Chatbot;

use Illuminate\Foundation\Http\FormRequest;

class ChatRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'message'        => ['required', 'string', 'max:2000'],
            'history'        => ['sometimes', 'array', 'max:20'],
            'history.*.role' => ['required_with:history', 'in:user,model'],
            'history.*.parts'=> ['required_with:history', 'array'],
            'history.*.parts.*.text' => ['required_with:history', 'string'],
        ];
    }
}
