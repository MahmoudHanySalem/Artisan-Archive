<?php

namespace App\Filament\Resources\CommissionResource\Pages;

use App\Filament\Resources\CommissionResource;
use App\Models\CommissionRequest;
use App\Models\Wallet;
use App\Services\NotificationService;
use App\Services\WalletService;
use Filament\Actions\Action;
use Filament\Forms\Components\Textarea;
use Filament\Notifications\Notification;
use Filament\Resources\Pages\ViewRecord;

class ViewCommission extends ViewRecord
{
    protected static string $resource = CommissionResource::class;

    protected function getHeaderActions(): array
    {
        return [
            Action::make('resolveForBuyer')
                ->label('Refund Buyer')
                ->icon('heroicon-o-user')
                ->color('warning')
                ->requiresConfirmation()
                ->modalHeading('Resolve Dispute — Refund Buyer')
                ->modalDescription('Reverses wallet hold for the artist and notifies both parties.')
                ->form([
                    Textarea::make('admin_note')->label('Resolution Note')->rows(3)->required(),
                ])
                ->action(function (array $data) {
                    if ($this->record->agreed_price && $this->record->artist_id) {
                        $wallet = Wallet::where('artist_id', $this->record->artist_id)->first();
                        if ($wallet) {
                            app(WalletService::class)->reverseHold(
                                $wallet,
                                $this->record->agreed_price,
                                CommissionRequest::class,
                                $this->record->id,
                                "Dispute resolved in buyer's favor"
                            );
                        }
                    }

                    $this->record->update(['status' => 'declined']);
                    $this->record->refundRequest?->update([
                        'status'      => 'approved',
                        'admin_note'  => $data['admin_note'],
                        'resolved_at' => now(),
                    ]);

                    $notificationService = app(NotificationService::class);
                    $notificationService->send($this->record->buyer, 'dispute_resolved', [
                        'title' => 'Dispute Resolved in Your Favor',
                        'body'  => "The dispute for \"{$this->record->title}\" has been resolved. You will receive a refund.",
                    ]);
                    $notificationService->send($this->record->artist, 'dispute_resolved', [
                        'title' => 'Dispute Resolved',
                        'body'  => "The dispute for \"{$this->record->title}\" was resolved in the buyer's favor.",
                    ]);

                    Notification::make()->title('Dispute resolved — buyer refunded')->success()->send();
                    $this->refreshFormData(['status']);
                })
                ->visible(fn (): bool => $this->record->status === 'disputed'),

            Action::make('resolveForArtist')
                ->label('Release to Artist')
                ->icon('heroicon-o-paint-brush')
                ->color('success')
                ->requiresConfirmation()
                ->modalHeading('Resolve Dispute — Release to Artist')
                ->modalDescription('Releases escrowed funds to the artist (minus platform commission).')
                ->form([
                    Textarea::make('admin_note')->label('Resolution Note')->rows(3)->required(),
                ])
                ->action(function (array $data) {
                    if ($this->record->agreed_price && $this->record->artist_id) {
                        $wallet = Wallet::where('artist_id', $this->record->artist_id)->first();
                        if ($wallet) {
                            app(WalletService::class)->release(
                                $wallet,
                                $this->record->agreed_price,
                                CommissionRequest::class,
                                $this->record->id,
                                "Dispute resolved in artist's favor"
                            );
                        }
                    }

                    $this->record->update(['status' => 'completed', 'completed_at' => now()]);
                    $this->record->refundRequest?->update([
                        'status'      => 'rejected',
                        'admin_note'  => $data['admin_note'],
                        'resolved_at' => now(),
                    ]);

                    $notificationService = app(NotificationService::class);
                    $notificationService->send($this->record->artist, 'dispute_resolved', [
                        'title' => 'Dispute Resolved in Your Favor',
                        'body'  => "The dispute for \"{$this->record->title}\" was resolved. Funds released to your wallet.",
                    ]);
                    $notificationService->send($this->record->buyer, 'dispute_resolved', [
                        'title' => 'Dispute Resolved',
                        'body'  => "The dispute for \"{$this->record->title}\" was resolved in the artist's favor.",
                    ]);

                    Notification::make()->title('Dispute resolved — artist paid')->success()->send();
                    $this->refreshFormData(['status', 'completed_at']);
                })
                ->visible(fn (): bool => $this->record->status === 'disputed'),

            Action::make('forceComplete')
                ->label('Force Complete')
                ->icon('heroicon-o-check-badge')
                ->color('success')
                ->requiresConfirmation()
                ->modalHeading('Force Complete Commission')
                ->modalDescription('Marks as completed and releases funds to the artist.')
                ->action(function () {
                    if ($this->record->agreed_price && $this->record->artist_id) {
                        $wallet = Wallet::where('artist_id', $this->record->artist_id)->first();
                        if ($wallet) {
                            app(WalletService::class)->release(
                                $wallet,
                                $this->record->agreed_price,
                                CommissionRequest::class,
                                $this->record->id,
                                "Commission force-completed by admin"
                            );
                        }
                    }

                    $this->record->update(['status' => 'completed', 'completed_at' => now()]);

                    $notificationService = app(NotificationService::class);
                    $notificationService->send($this->record->artist, 'commission_completed', [
                        'title' => 'Commission Completed',
                        'body'  => "Your commission \"{$this->record->title}\" has been completed. Funds released.",
                    ]);
                    $notificationService->send($this->record->buyer, 'commission_completed', [
                        'title' => 'Commission Completed',
                        'body'  => "The commission \"{$this->record->title}\" has been marked complete by an administrator.",
                    ]);

                    Notification::make()->title('Commission force-completed')->success()->send();
                    $this->refreshFormData(['status', 'completed_at']);
                })
                ->visible(fn (): bool => $this->record->status === 'delivered'),

            \Filament\Actions\EditAction::make(),
        ];
    }
}
