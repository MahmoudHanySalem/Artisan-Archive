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
                ->label('Approve Refund')
                ->icon('heroicon-o-check-circle')
                ->color('success')
                ->requiresConfirmation()
                ->modalHeading('Approve Refund')
                ->modalDescription('This will reverse wallet holds for all artists involved and notify the buyer.')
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
                                "Refund approved for commission: {$this->record->commission->title}"
                            );
                        }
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
                            'title'     => 'Refund Approved',
                            'body'      => 'Your refund request has been approved.',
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
                ->label('Reject Refund')
                ->icon('heroicon-o-x-circle')
                ->color('danger')
                ->requiresConfirmation()
                ->modalHeading('Reject Refund')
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

                    $notificationService->sendWithEmail(
                        $this->record->buyer,
                        'refund_rejected',
                        [
                            'title'     => 'Refund Request Rejected',
                            'body'      => 'Your refund request has been rejected. Reason: ' . $data['admin_note'],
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
