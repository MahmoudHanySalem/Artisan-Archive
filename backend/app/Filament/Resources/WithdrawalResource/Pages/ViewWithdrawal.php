<?php

namespace App\Filament\Resources\WithdrawalResource\Pages;

use App\Filament\Resources\WithdrawalResource;
use App\Mail\WithdrawalProcessedMail;
use App\Services\NotificationService;
use App\Services\WalletService;
use Filament\Actions\Action;
use Filament\Forms\Components\Textarea;
use Filament\Notifications\Notification;
use Filament\Resources\Pages\ViewRecord;

class ViewWithdrawal extends ViewRecord
{
    protected static string $resource = WithdrawalResource::class;

    protected function getHeaderActions(): array
    {
        return [
            Action::make('approve')
                ->label('Approve Withdrawal')
                ->icon('heroicon-o-check-circle')
                ->color('success')
                ->requiresConfirmation()
                ->modalHeading('Approve Withdrawal')
                ->modalDescription(fn (): string =>
                    "Debit {$this->record->amount} EGP from {$this->record->wallet?->artist?->name}'s wallet. " .
                    "Available balance: " . number_format((float) ($this->record->wallet?->available_balance ?? 0), 2) . " EGP."
                )
                ->form([
                    Textarea::make('admin_note')->label('Admin Note (optional)')->rows(2),
                ])
                ->action(function (array $data) {
                    $wallet = $this->record->wallet;

                    if (! $wallet || $wallet->available_balance < $this->record->amount) {
                        Notification::make()->title('Insufficient balance')->danger()->send();
                        return;
                    }

                    app(WalletService::class)->debit(
                        $wallet,
                        $this->record->amount,
                        "Withdrawal #{$this->record->id} approved"
                    );

                    $this->record->update([
                        'status'       => 'approved',
                        'admin_note'   => $data['admin_note'] ?? null,
                        'processed_at' => now(),
                    ]);

                    app(NotificationService::class)->sendWithEmail(
                        $wallet->artist,
                        'withdrawal_approved',
                        [
                            'title'  => 'Withdrawal Approved',
                            'body'   => 'Your withdrawal of ' . number_format((float) $this->record->amount, 2) . ' EGP has been approved.',
                            'amount' => $this->record->amount,
                            'status' => 'approved',
                        ],
                        WithdrawalProcessedMail::class
                    );

                    Notification::make()->title('Withdrawal approved')->success()->send();
                    $this->refreshFormData(['status', 'processed_at', 'admin_note']);
                })
                ->visible(fn (): bool => $this->record->status === 'pending'),

            Action::make('reject')
                ->label('Reject Withdrawal')
                ->icon('heroicon-o-x-circle')
                ->color('danger')
                ->requiresConfirmation()
                ->form([
                    Textarea::make('admin_note')->label('Reason for rejection')->rows(3)->required(),
                ])
                ->action(function (array $data) {
                    $this->record->update([
                        'status'       => 'rejected',
                        'admin_note'   => $data['admin_note'],
                        'processed_at' => now(),
                    ]);

                    $artist = $this->record->wallet?->artist;
                    if ($artist) {
                        app(NotificationService::class)->sendWithEmail(
                            $artist,
                            'withdrawal_rejected',
                            [
                                'title'  => 'Withdrawal Request Rejected',
                                'body'   => 'Your withdrawal of ' . number_format((float) $this->record->amount, 2) . ' EGP was rejected. Reason: ' . $data['admin_note'],
                                'amount' => $this->record->amount,
                                'status' => 'rejected',
                            ],
                            WithdrawalProcessedMail::class
                        );
                    }

                    Notification::make()->title('Withdrawal rejected')->warning()->send();
                    $this->refreshFormData(['status', 'processed_at', 'admin_note']);
                })
                ->visible(fn (): bool => $this->record->status === 'pending'),
        ];
    }
}
