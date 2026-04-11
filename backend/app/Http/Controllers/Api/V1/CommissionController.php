<?php

namespace App\Http\Controllers\Api\V1;

use App\Helpers\ImageHelper;
use App\Models\CommissionNegotiation;
use App\Models\CommissionRequest;
use App\Models\Conversation;
use App\Models\User;
use App\Models\Wallet;
use App\Services\NotificationService;
use App\Services\WalletService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class CommissionController extends ApiController
{
    public function __construct(
        private WalletService $walletService,
        private NotificationService $notificationService,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        $query = $user->isArtist()
            ? CommissionRequest::where('artist_id', $user->id)
            : CommissionRequest::where('buyer_id', $user->id);

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }

        $commissions = $query->with(['buyer', 'artist'])
            ->orderByDesc('created_at')
            ->paginate(10);

        return $this->paginated($commissions);
    }

    public function show(Request $request, CommissionRequest $commission): JsonResponse
    {
        $this->authorizeAccess($request, $commission);
        $commission->load(['buyer', 'artist.artistProfile', 'negotiations.sender']);
        return $this->success($this->commissionResource($commission));
    }

    public function store(Request $request): JsonResponse
    {
        if (! $request->user()->isBuyer() && ! $request->user()->isArtist()) {
            return $this->forbidden('Only buyers can submit commission requests.');
        }

        $data = $request->validate([
            'artist_id'   => ['required', 'exists:users,id'],
            'title'       => ['required', 'string', 'max:255'],
            'description' => ['required', 'string'],
            'budget_min'  => ['nullable', 'numeric', 'min:1'],
            'budget_max'  => ['nullable', 'numeric', 'min:1', 'gte:budget_min'],
            'deadline'    => ['nullable', 'date', 'after:today'],
            'ref_images'  => ['nullable', 'array', 'max:5'],
            'ref_images.*'=> ['required', 'file', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
        ]);

        $artist = \App\Models\User::findOrFail($data['artist_id']);
        if (! $artist->isArtist()) {
            return $this->error('The selected user is not an artist.', 422);
        }
        if ($artist->artistProfile?->commission_status === 'closed') {
            return $this->error('This artist is not accepting commissions at the moment.', 422);
        }

        // Upload ref images
        $refImagePaths = [];
        if ($request->hasFile('ref_images')) {
            foreach ($request->file('ref_images') as $file) {
                $refImagePaths[] = ImageHelper::store($file, 'commission-refs');
            }
        }

        $commission = CommissionRequest::create([
            'buyer_id'    => $request->user()->id,
            'artist_id'   => $data['artist_id'],
            'title'       => $data['title'],
            'description' => $data['description'],
            'budget_min'  => $data['budget_min'] ?? null,
            'budget_max'  => $data['budget_max'] ?? null,
            'deadline'    => $data['deadline'] ?? null,
            'ref_images'  => $refImagePaths,
            'status'      => 'pending',
        ]);

        // Create a conversation for this commission
        Conversation::create([
            'type'         => 'commission',
            'reference_id' => $commission->id,
            'buyer_id'     => $request->user()->id,
            'artist_id'    => $data['artist_id'],
        ]);

        // Notify artist of new commission request
        $artist = User::find($data['artist_id']);
        if ($artist) {
            $this->notificationService->send($artist, 'new_commission', [
                'title'         => 'New Commission Request',
                'body'          => "{$request->user()->name} sent you a commission request: {$commission->title}",
                'commission_id' => $commission->id,
            ]);
        }

        return $this->created($this->commissionResource($commission), 'Commission request submitted.');
    }

    public function respond(Request $request, CommissionRequest $commission): JsonResponse
    {
        $user = $request->user();

        if ($commission->artist_id !== $user->id && ! $user->isAdmin()) {
            return $this->forbidden('Only the assigned artist can respond to this commission.');
        }

        $data = $request->validate([
            'action'         => ['required', Rule::in(['accept', 'decline', 'counter_offer'])],
            'price_offer'    => ['required_if:action,counter_offer', 'nullable', 'numeric', 'min:1'],
            'deadline_offer' => ['required_if:action,counter_offer', 'nullable', 'date', 'after:today'],
            'message'        => ['nullable', 'string', 'max:1000'],
        ]);

        $statusMap = [
            'accept'       => 'accepted',
            'decline'      => 'declined',
            'counter_offer'=> 'negotiating',
        ];

        $commission->update(['status' => $statusMap[$data['action']]]);

        if ($data['action'] === 'accept' && $commission->budget_max) {
            $commission->update(['agreed_price' => $commission->budget_max]);
        }

        if ($data['action'] === 'accept' && $data['price_offer'] ?? false) {
            $commission->update(['agreed_price' => $data['price_offer']]);
        }

        $commission->negotiations()->create([
            'sender_id'      => $user->id,
            'type'           => $data['action'],
            'price_offer'    => $data['price_offer'] ?? null,
            'deadline_offer' => $data['deadline_offer'] ?? null,
            'message'        => $data['message'] ?? null,
        ]);

        // Notify buyer of artist's response
        $buyer = User::find($commission->buyer_id);
        if ($buyer) {
            $actionText = match ($data['action']) {
                'accept'        => 'accepted',
                'decline'       => 'declined',
                'counter_offer' => 'sent a counter-offer for',
            };
            $this->notificationService->send($buyer, 'commission_response', [
                'title'         => 'Commission Updated',
                'body'          => "{$user->name} {$actionText} your commission: {$commission->title}",
                'commission_id' => $commission->id,
                'action'        => $data['action'],
            ]);
        }

        return $this->success($this->commissionResource($commission->fresh(['buyer', 'artist', 'negotiations.sender'])));
    }

    public function deliver(Request $request, CommissionRequest $commission): JsonResponse
    {
        if ($commission->artist_id !== $request->user()->id) {
            return $this->forbidden('Only the assigned artist can mark delivery.');
        }
        if (! in_array($commission->status, ['accepted', 'in_progress', 'revision_requested'])) {
            return $this->error('Commission is not in a deliverable state.', 422);
        }

        $commission->update([
            'status'       => 'delivered',
            'delivered_at' => now(),
        ]);

        $commission->negotiations()->create([
            'sender_id' => $request->user()->id,
            'type'      => 'message',
            'message'   => $request->input('message', 'Work has been delivered. Please review.'),
        ]);

        // Notify buyer that work has been delivered
        $buyer = User::find($commission->buyer_id);
        if ($buyer) {
            $this->notificationService->send($buyer, 'commission_delivered', [
                'title'         => 'Commission Delivered',
                'body'          => "Your commission \"{$commission->title}\" has been delivered. Please review.",
                'commission_id' => $commission->id,
            ]);
        }

        return $this->success($this->commissionResource($commission->fresh()), 'Marked as delivered.');
    }

    public function confirmDelivery(Request $request, CommissionRequest $commission): JsonResponse
    {
        if ($commission->buyer_id !== $request->user()->id) {
            return $this->forbidden('Only the buyer can confirm delivery.');
        }
        if ($commission->status !== 'delivered') {
            return $this->error('Commission has not been delivered yet.', 422);
        }

        DB::transaction(function () use ($commission) {
            $commission->update(['status' => 'completed', 'completed_at' => now()]);

            // Release funds to artist wallet
            if ($commission->agreed_price) {
                $artistWallet = Wallet::firstOrCreate(
                    ['artist_id' => $commission->artist_id],
                    ['available_balance' => 0, 'pending_balance' => 0, 'total_earned' => 0]
                );
                $this->walletService->release(
                    $artistWallet,
                    $commission->agreed_price,
                    CommissionRequest::class,
                    $commission->id,
                    "Commission #{$commission->id} completed"
                );
            }
        });

        // Notify artist that delivery was confirmed and funds released
        $artist = User::find($commission->artist_id);
        if ($artist) {
            $this->notificationService->send($artist, 'payment_received', [
                'title'         => 'Payment Released',
                'body'          => "Payment for commission \"{$commission->title}\" has been released to your wallet.",
                'commission_id' => $commission->id,
                'amount'        => $commission->agreed_price,
            ]);
        }

        return $this->success($this->commissionResource($commission->fresh()), 'Delivery confirmed. Funds released to artist.');
    }

    public function requestRevision(Request $request, CommissionRequest $commission): JsonResponse
    {
        if ($commission->buyer_id !== $request->user()->id) {
            return $this->forbidden('Only the buyer can request revisions.');
        }
        if ($commission->status !== 'delivered') {
            return $this->error('Can only request revision on delivered commissions.', 422);
        }

        $commission->increment('revision_count');
        $commission->update(['status' => 'revision_requested']);

        $commission->negotiations()->create([
            'sender_id' => $request->user()->id,
            'type'      => 'message',
            'message'   => $request->input('message', 'Revision requested.'),
        ]);

        return $this->success($this->commissionResource($commission->fresh()), 'Revision requested.');
    }

    public function openDispute(Request $request, CommissionRequest $commission): JsonResponse
    {
        if ($commission->buyer_id !== $request->user()->id) {
            return $this->forbidden('Only the buyer can open a dispute.');
        }
        if (! in_array($commission->status, ['delivered', 'revision_requested'])) {
            return $this->error('Disputes can only be opened on delivered commissions.', 422);
        }

        $data = $request->validate([
            'reason_category' => ['required', Rule::in(['item_not_as_described', 'not_delivered', 'quality_issue', 'wrong_item', 'other'])],
            'description'     => ['required', 'string'],
        ]);

        $commission->update(['status' => 'disputed']);

        $refund = \App\Models\RefundRequest::create([
            'buyer_id'        => $request->user()->id,
            'commission_id'   => $commission->id,
            'reason_category' => $data['reason_category'],
            'description'     => $data['description'],
            'status'          => 'open',
        ]);

        return $this->created(['refund_request_id' => $refund->id], 'Dispute opened. Admin will review.');
    }

    // ── Resources ─────────────────────────────────────────────────────────────

    private function commissionResource(CommissionRequest $commission): array
    {
        return [
            'id'            => $commission->id,
            'title'         => $commission->title,
            'description'   => $commission->description,
            'status'        => $commission->status,
            'budget_min'    => $commission->budget_min,
            'budget_max'    => $commission->budget_max,
            'agreed_price'  => $commission->agreed_price,
            'deadline'      => $commission->deadline,
            'revision_count'=> $commission->revision_count,
            'ref_images'    => collect($commission->ref_images ?? [])->map(fn ($p) => ImageHelper::url($p)),
            'delivered_at'  => $commission->delivered_at,
            'completed_at'  => $commission->completed_at,
            'created_at'    => $commission->created_at,
            'buyer'         => $commission->relationLoaded('buyer') && $commission->buyer
                ? ['id' => $commission->buyer->id, 'name' => $commission->buyer->name, 'username' => $commission->buyer->username]
                : null,
            'artist'        => $commission->relationLoaded('artist') && $commission->artist
                ? ['id' => $commission->artist->id, 'name' => $commission->artist->name, 'username' => $commission->artist->username]
                : null,
            'negotiations'  => $commission->relationLoaded('negotiations')
                ? $commission->negotiations->map(fn ($n) => [
                    'id'             => $n->id,
                    'type'           => $n->type,
                    'message'        => $n->message,
                    'price_offer'    => $n->price_offer,
                    'deadline_offer' => $n->deadline_offer,
                    'sender'         => $n->sender ? ['id' => $n->sender->id, 'name' => $n->sender->name] : null,
                    'created_at'     => $n->created_at,
                ])
                : [],
        ];
    }

    private function authorizeAccess(Request $request, CommissionRequest $commission): void
    {
        $user = $request->user();
        if (! $user->isAdmin() && $commission->buyer_id !== $user->id && $commission->artist_id !== $user->id) {
            abort(403, 'Access denied.');
        }
    }
}
