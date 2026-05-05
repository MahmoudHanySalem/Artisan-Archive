<?php

namespace App\Http\Controllers\Api\V1;

use App\Helpers\ImageHelper;
use App\Http\Requests\Commission\OpenDisputeRequest;
use App\Http\Requests\Commission\PayCommissionRequest;
use App\Http\Requests\Commission\RespondCommissionRequest;
use App\Http\Requests\Commission\StoreCommissionRequest;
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

    public function store(StoreCommissionRequest $request): JsonResponse
    {
        $data = $request->validated();

        // Infer artist_id from service when not explicitly provided
        if (empty($data['artist_id']) && ! empty($data['service_id'])) {
            $service = \App\Models\ArtistService::find($data['service_id']);
            if ($service) {
                $data['artist_id'] = $service->artist_id;
            }
        }

        if (empty($data['artist_id'])) {
            return $this->error('The artist id field is required.', 422);
        }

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
            'service_id'  => $data['service_id'] ?? null,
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

    public function respond(RespondCommissionRequest $request, CommissionRequest $commission): JsonResponse
    {
        $user = $request->user();
        $data = $request->validated();

        $statusMap = [
            'accept'       => 'in_progress', // Awaiting payment
            'decline'      => 'declined',
            'counter_offer'=> 'negotiating',
        ];

        if ($data['action'] === 'accept') {
            $lastNegotiation = $commission->negotiations()
                ->where('type', '!=', 'system')
                ->latest('id')
                ->first();
                
            $lastSenderId = $lastNegotiation ? $lastNegotiation->sender_id : $commission->buyer_id;
            
            if ((int)$lastSenderId === (int)$user->id) {
                return $this->error('You cannot accept your own offer.', 422);
            }
        }

        $commission->update(['status' => $statusMap[$data['action']]]);

        if ($data['action'] === 'accept') {
            // Find the last offer from the OTHER party
            $lastOffer = $commission->negotiations()
                ->where('sender_id', '!=', $user->id)
                ->where(function($q) {
                    $q->whereNotNull('price_offer')->orWhereNotNull('deadline_offer');
                })
                ->latest()
                ->first();

            // If no counter offer (or missing fields in counter), fall back to initial commission values
            $agreedPrice = ($lastOffer && $lastOffer->price_offer) ? $lastOffer->price_offer : ($commission->budget_max ?? $commission->budget_min);
            $agreedDeadline = ($lastOffer && $lastOffer->deadline_offer) ? $lastOffer->deadline_offer : $commission->deadline;

            if ($agreedPrice) {
                $commission->update(['agreed_price' => $agreedPrice]);
                $data['price_offer'] = $agreedPrice; // Store in the 'accept' row too
            }
            if ($agreedDeadline) {
                $commission->update(['deadline' => $agreedDeadline]);
                $data['deadline_offer'] = $agreedDeadline; // Store in the 'accept' row too
            }
        }

        $defaultMessages = [
            'accept'        => 'Offer accepted.',
            'decline'       => 'Offer declined.',
            'counter_offer' => 'Counter-offer proposed.',
        ];

        $message = $data['message'] ?? $defaultMessages[$data['action']] ?? null;

        // Handle image uploads
        $attachmentPaths = [];
        if ($request->hasFile('attachments')) {
            foreach ($request->file('attachments') as $file) {
                $attachmentPaths[] = ImageHelper::store($file, 'commission-negotiations');
            }
        }

        $commission->negotiations()->create([
            'sender_id'      => $user->id,
            'type'           => $data['action'],
            'price_offer'    => $data['price_offer'] ?? null,
            'deadline_offer' => $data['deadline_offer'] ?? null,
            'message'        => $message,
            'attachments'    => ! empty($attachmentPaths) ? $attachmentPaths : null,
        ]);

        if ($data['action'] === 'accept') {
            // System message for pending payment (now created AFTER the accept record)
            $commission->negotiations()->create([
                'sender_id' => $user->id,
                'type'      => 'system',
                'message'   => 'Pending buyer address & payment confirmation',
            ]);
        }

        // Notify the OTHER party of the response. Negotiation is two-way
        // (either buyer or artist can act), so the recipient is whoever
        // didn't perform the action — never the actor themselves.
        $recipientId = (int) $user->id === (int) $commission->buyer_id
            ? $commission->artist_id
            : $commission->buyer_id;
        $recipient = User::find($recipientId);
        if ($recipient) {
            $actionText = match ($data['action']) {
                'accept'        => 'accepted',
                'decline'       => 'declined',
                'counter_offer' => 'sent a counter-offer for',
            };
            $this->notificationService->send($recipient, 'commission_response', [
                'title'         => 'Commission Updated',
                'body'          => "{$user->name} {$actionText} your commission: {$commission->title}",
                'commission_id' => $commission->id,
                'action'        => $data['action'],
            ]);
        }

        return $this->success($this->commissionResource($commission->fresh(['buyer', 'artist', 'negotiations.sender'])));
    }

    public function pay(PayCommissionRequest $request, CommissionRequest $commission): JsonResponse
    {
        if ($commission->status !== 'in_progress') {
            return $this->error('Commission must be in awaiting payment status to pay.', 422);
        }

        $data = $request->validated();

        $commission->update([
            'payment_method'           => $data['payment_method'],
            'shipping_address'         => $data['shipping_address'],
            'stripe_payment_intent_id' => $data['stripe_payment_intent_id'] ?? null,
            'paypal_order_id'          => $data['paypal_order_id'] ?? null,
            'payment_status'           => $data['payment_method'] === 'cod' ? 'unpaid' : 'paid',
            'status'                   => 'accepted',
        ]);

        // System message for payment confirmation
        $commission->negotiations()->create([
            'sender_id' => $request->user()->id,
            'type'      => 'system',
            'message'   => 'Address & payment confirmed',
        ]);

        // Place hold in artist's wallet
        if ($commission->agreed_price > 0) {
            $artistWallet = \App\Models\Wallet::where('artist_id', $commission->artist_id)->first();
            if ($artistWallet) {
                $this->walletService->hold(
                    $artistWallet,
                    $commission->agreed_price,
                    CommissionRequest::class,
                    $commission->id,
                    "Payment held for commission #{$commission->id}"
                );
            }
        }

        return $this->success($this->commissionResource($commission->fresh()), 'Payment confirmed. Artist can now start working.');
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

    public function openDispute(OpenDisputeRequest $request, CommissionRequest $commission): JsonResponse
    {
        if (! in_array($commission->status, ['delivered', 'revision_requested'])) {
            return $this->error('Disputes can only be opened on delivered commissions.', 422);
        }

        $data = $request->validated();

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
            'service_id'    => $commission->service_id,
            'service'       => $commission->relationLoaded('service') && $commission->service
                ? ['id' => $commission->service->id, 'title' => $commission->service->title]
                : null,
            'title'         => $commission->title,
            'description'   => $commission->description,
            'status'        => $commission->status,
            'payment_method'=> $commission->payment_method,
            'payment_status'=> $commission->payment_status,
            'shipping_address' => $commission->shipping_address,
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
                    'attachments'    => collect($n->attachments ?? [])->map(fn ($p) => ImageHelper::url($p)),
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
