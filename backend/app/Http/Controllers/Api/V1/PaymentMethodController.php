<?php

namespace App\Http\Controllers\Api\V1;

use App\Models\PaymentMethod;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class PaymentMethodController extends ApiController
{
    public function index(Request $request): JsonResponse
    {
        $methods = PaymentMethod::where('user_id', $request->user()->id)
            ->orderByDesc('is_default')
            ->orderByDesc('created_at')
            ->get();

        return $this->success($methods);
    }

    public function store(Request $request): JsonResponse
    {
        $type = $request->input('type');
        $validated = $this->validatePayload($request, $type);

        $method = DB::transaction(function () use ($validated, $request) {
            $userId = $request->user()->id;
            $makeDefault = (bool) ($validated['is_default'] ?? false)
                || PaymentMethod::where('user_id', $userId)->count() === 0;

            if ($makeDefault) {
                PaymentMethod::where('user_id', $userId)->update(['is_default' => false]);
            }

            $payload = array_merge($validated, [
                'user_id'    => $userId,
                'is_default' => $makeDefault,
            ]);

            return PaymentMethod::create($payload);
        });

        return $this->created($method);
    }

    public function destroy(Request $request, PaymentMethod $paymentMethod): JsonResponse
    {
        $this->authorizeOwner($request, $paymentMethod);

        DB::transaction(function () use ($paymentMethod, $request) {
            $wasDefault = $paymentMethod->is_default;
            $paymentMethod->delete();

            if ($wasDefault) {
                $next = PaymentMethod::where('user_id', $request->user()->id)
                    ->orderByDesc('created_at')
                    ->first();
                if ($next) {
                    $next->update(['is_default' => true]);
                }
            }
        });

        return $this->success(null, 'Payment method removed.');
    }

    public function setDefault(Request $request, PaymentMethod $paymentMethod): JsonResponse
    {
        $this->authorizeOwner($request, $paymentMethod);

        DB::transaction(function () use ($paymentMethod, $request) {
            PaymentMethod::where('user_id', $request->user()->id)
                ->update(['is_default' => false]);
            $paymentMethod->update(['is_default' => true]);
        });

        return $this->success($paymentMethod->fresh(), 'Default payment method updated.');
    }

    private function validatePayload(Request $request, ?string $type): array
    {
        $request->validate([
            'type' => 'required|in:card,paypal',
        ]);

        if ($type === 'card') {
            return $request->validate([
                'type'        => 'required|in:card',
                'brand'       => 'required|string|max:40',
                'last4'       => 'required|string|size:4',
                'exp_month'   => 'required|integer|min:1|max:12',
                'exp_year'    => 'required|integer|min:2025|max:2099',
                'holder_name' => 'required|string|max:120',
                'is_default'  => 'sometimes|boolean',
            ]);
        }

        return $request->validate([
            'type'         => 'required|in:paypal',
            'paypal_email' => 'required|email|max:190',
            'is_default'   => 'sometimes|boolean',
        ]);
    }

    private function authorizeOwner(Request $request, PaymentMethod $method): void
    {
        abort_unless($method->user_id === $request->user()->id, 403);
    }
}
