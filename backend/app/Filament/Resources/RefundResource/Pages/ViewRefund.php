<?php

namespace App\Filament\Resources\RefundResource\Pages;

use App\Filament\Resources\RefundResource;
use App\Mail\RefundDecisionMail;
use App\Models\RefundRequest;
use App\Models\Wallet;
use App\Services\NotificationService;
use App\Services\WalletService;
use Filament\Actions\Action;
use Filament\Forms\Components\Textarea;
use Filament\Notifications\Notification;
use Filament\Resources\Pages\ViewRecord;

class ViewRefund extends ViewRecord
{
    protected static string $resource = RefundResource::class;

    protected function getHeaderActions(): array
    {
        return [
            Action::make('approve')
                ->label(fn(): string => $this->record->commission_id ? 'Resolve in Buyer\'s Favor' : 'Approve Refund')
                ->icon('heroicon-o-check-circle')
                ->color('success')
                ->requiresConfirmation()
                ->modalHeading(fn(): string => $this->record->commission_id ? 'Resolve in Buyer\'s Favor' : 'Approve Refund')
                ->modalDescription(fn(): string => $this->record->commission_id ? 'This will reverse the wallet hold for the commission and notify the buyer. This action cannot be undone.' : 'This will reverse wallet holds for all artists involved and notify the buyer. This action cannot be undone.')
                ->form([
                    Textarea::make('admin_note')->label('Admin Note (optional)')->rows(3),
                ])
                ->action(function (array $data) {
                    $walletService = app(WalletService::class);
                    $notificationService = app(NotificationService::class);

                    if ($this->record->order) {
                        foreach ($this->record->order->items as $item) {
                            $wallet = Wallet::where('artist_id', $item->artist_id)->first();
                            if ($wallet) {
                                $walletService->reverseHold(
                                    $wallet,
                                    $item->subtotal_egp,
                                    RefundRequest::class,
                                    $this->record->id,
                                    "Refund approved for order #{$this->record->order->order_number}"
                                );
                            }
                        }
                        $this->record->order->update(['status' => 'refunded', 'payment_status' => 'refunded']);
                    }

                    if ($this->record->commission && $this->record->commission->agreed_price) {
                        $wallet = Wallet::where('artist_id', $this->record->commission->artist_id)->first();
                        if ($wallet) {
                            $walletService->reverseHold(
                                $wallet,
                                $this->record->commission->agreed_price,
                                RefundRequest::class,
                                $this->record->id,
                                "Dispute resolved in Buyer's favor for commission: {$this->record->commission->title}"
                            );
                        }
                        $this->record->commission->update(['status' => 'cancelled']);
                    }

                    $this->record->update([
                        'status'      => 'approved',
                        'admin_note'  => $data['admin_note'] ?? null,
                        'resolved_at' => now(),
                    ]);

                    $notificationService->sendWithEmail(
                        $this->record->buyer,
                        'refund_approved',
                        [
                            'title'     => $this->record->commission_id ? 'Dispute Resolved in Your Favor' : 'Refund Approved',
                            'body'      => $this->record->commission_id 
                                ? 'Your commission dispute has been resolved in your favor. The amount will be returned to your original payment method.' 
                                : 'Your refund request has been approved. The amount will be returned to your original payment method.',
                            'refund_id' => $this->record->id,
                            'status'    => 'approved',
                        ],
                        RefundDecisionMail::class
                    );

                    Notification::make()->title('Refund approved')->success()->send();
                    $this->refreshFormData(['status', 'admin_note', 'resolved_at']);
                })
                ->visible(fn (): bool => in_array($this->record->status, ['open', 'admin_review'])),

            Action::make('reject')
                ->label(fn(): string => $this->record->commission_id ? 'Resolve in Artist\'s Favor' : 'Reject Refund')
                ->icon('heroicon-o-x-circle')
                ->color('danger')
                ->requiresConfirmation()
                ->modalHeading(fn(): string => $this->record->commission_id ? 'Resolve in Artist\'s Favor' : 'Reject Refund')
                ->modalDescription(fn(): string => $this->record->commission_id ? 'The buyer will be notified that their dispute was rejected, and funds will be released to the artist.' : 'The buyer will be notified that their refund request has been rejected.')
                ->form([
                    Textarea::make('admin_note')->label('Reason for rejection')->rows(3)->required(),
                ])
                ->action(function (array $data) {
                    $notificationService = app(NotificationService::class);

                    $this->record->update([
                        'status'      => 'rejected',
                        'admin_note'  => $data['admin_note'],
                        'resolved_at' => now(),
                    ]);

                    if ($this->record->order && $this->record->order->payment_status === 'paid') {
                        $walletService = app(WalletService::class);
                        foreach ($this->record->order->items as $item) {
                            $wallet = Wallet::where('artist_id', $item->artist_id)->first();
                            if ($wallet && $wallet->pending_balance >= $item->subtotal_egp) {
                                $walletService->release(
                                    $wallet,
                                    $item->subtotal_egp,
                                    RefundRequest::class,
                                    $this->record->id,
                                    "Refund rejected — releasing funds for order #{$this->record->order->order_number}"
                                );
                            }
                        }
                    }

                    if ($this->record->commission && $this->record->commission->agreed_price) {
                        $walletService = app(WalletService::class);
                        $wallet = Wallet::where('artist_id', $this->record->commission->artist_id)->first();
                        if ($wallet && $wallet->pending_balance >= $this->record->commission->agreed_price) {
                            $walletService->release(
                                $wallet,
                                $this->record->commission->agreed_price,
                                RefundRequest::class,
                                $this->record->id,
                                "Dispute resolved in Artist's favor — releasing funds for commission: {$this->record->commission->title}"
                            );
                        }
                        $this->record->commission->update(['status' => 'completed']);
                    }

                    $notificationService->sendWithEmail(
                        $this->record->buyer,
                        'refund_rejected',
                        [
                            'title'     => $this->record->commission_id ? 'Dispute Resolved in Artist\'s Favor' : 'Refund Request Rejected',
                            'body'      => $this->record->commission_id 
                                ? 'Your commission dispute has been resolved in the artist\'s favor. Reason: ' . $data['admin_note']
                                : 'Your refund request has been rejected. Reason: ' . $data['admin_note'],
                            'refund_id' => $this->record->id,
                            'status'    => 'rejected',
                        ],
                        RefundDecisionMail::class
                    );

                    Notification::make()->title('Refund rejected')->warning()->send();
                    $this->refreshFormData(['status', 'admin_note', 'resolved_at']);
                })
                ->visible(fn (): bool => in_array($this->record->status, ['open', 'admin_review'])),

            \Filament\Actions\EditAction::make(),
        ];
    }
}
