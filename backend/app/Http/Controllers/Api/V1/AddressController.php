<?php

namespace App\Http\Controllers\Api\V1;

use App\Models\Address;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AddressController extends ApiController
{
    public function index(Request $request): JsonResponse
    {
        $addresses = Address::where('user_id', $request->user()->id)
            ->orderByDesc('is_default')
            ->orderByDesc('created_at')
            ->get();

        return $this->success($addresses);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $this->validatePayload($request);

        $address = DB::transaction(function () use ($validated, $request) {
            $userId = $request->user()->id;
            $makeDefault = (bool) ($validated['is_default'] ?? false)
                || Address::where('user_id', $userId)->count() === 0;

            if ($makeDefault) {
                Address::where('user_id', $userId)->update(['is_default' => false]);
            }

            return Address::create([
                'user_id'        => $userId,
                'label'          => $validated['label'],
                'recipient_name' => $validated['recipient_name'],
                'line1'          => $validated['line1'],
                'city'           => $validated['city'],
                'governorate'    => $validated['governorate'],
                'phone'          => $validated['phone'],
                'is_default'     => $makeDefault,
            ]);
        });

        return $this->created($address);
    }

    public function update(Request $request, Address $address): JsonResponse
    {
        $this->authorizeOwner($request, $address);
        $validated = $this->validatePayload($request, $address->id);

        DB::transaction(function () use ($address, $validated, $request) {
            if (! empty($validated['is_default'])) {
                Address::where('user_id', $request->user()->id)
                    ->where('id', '!=', $address->id)
                    ->update(['is_default' => false]);
            }
            $address->update($validated);
        });

        return $this->success($address->fresh());
    }

    public function destroy(Request $request, Address $address): JsonResponse
    {
        $this->authorizeOwner($request, $address);

        DB::transaction(function () use ($address, $request) {
            $wasDefault = $address->is_default;
            $address->delete();

            if ($wasDefault) {
                $next = Address::where('user_id', $request->user()->id)
                    ->orderByDesc('created_at')
                    ->first();
                if ($next) {
                    $next->update(['is_default' => true]);
                }
            }
        });

        return $this->success(null, 'Address deleted.');
    }

    public function setDefault(Request $request, Address $address): JsonResponse
    {
        $this->authorizeOwner($request, $address);

        DB::transaction(function () use ($address, $request) {
            Address::where('user_id', $request->user()->id)
                ->update(['is_default' => false]);
            $address->update(['is_default' => true]);
        });

        return $this->success($address->fresh(), 'Default address updated.');
    }

    private function validatePayload(Request $request, ?int $ignoreId = null): array
    {
        return $request->validate([
            'label'          => 'required|string|max:120',
            'recipient_name' => 'required|string|max:120',
            'line1'          => 'required|string|max:255',
            'city'           => 'required|string|max:120',
            'governorate'    => 'required|string|max:120',
            'phone'          => 'required|string|max:32',
            'is_default'     => 'sometimes|boolean',
        ]);
    }

    private function authorizeOwner(Request $request, Address $address): void
    {
        abort_unless($address->user_id === $request->user()->id, 403);
    }
}
