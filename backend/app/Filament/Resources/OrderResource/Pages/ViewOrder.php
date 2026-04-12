<?php

namespace App\Filament\Resources\OrderResource\Pages;

use App\Filament\Resources\OrderResource;
use App\Models\Order;
use App\Models\Wallet;
use App\Services\NotificationService;
use App\Services\WalletService;
use Filament\Actions\Action;
use Filament\Forms\Components\Textarea;
use Filament\Notifications\Notification;
use Filament\Resources\Pages\ViewRecord;

class ViewOrder extends ViewRecord
{
    protected static string $resource = OrderResource::class;

    protected function getHeaderActions(): array
    {
        return [
            Action::make('confirm')
                ->label('Confirm Order')
                ->icon('heroicon-o-check')
                ->color('warning')
                ->requiresConfirmation()
                ->action(function () {
                    $this->record->update(['status' => 'confirmed']);

                    app(NotificationService::class)->send(
                        $this->record->buyer,
                        'order_confirmed',
                        [
                            'title' => 'Order Confirmed',
                            'body'  => "Your order #{$this->record->order_number} has been confirmed and is being prepared.",
                        ]
                    );

                    Notification::make()->title('Order confirmed')->success()->send();
                    $this->refreshFormData(['status']);
                })
                ->visible(fn (): bool => $this->record->status === 'placed'),

            Action::make('ship')
                ->label('Mark as Shipped')
                ->icon('heroicon-o-truck')
                ->color('info')
                ->requiresConfirmation()
                ->action(function () {
                    $this->record->update(['status' => 'shipped']);

                    app(NotificationService::class)->send(
                        $this->record->buyer,
                        'order_shipped',
                        [
                            'title' => 'Order Shipped',
                            'body'  => "Your order #{$this->record->order_number} has been shipped!",
                        ]
                    );

                    Notification::make()->title('Order marked as shipped')->success()->send();
                    $this->refreshFormData(['status']);
                })
                ->visible(fn (): bool => $this->record->status === 'confirmed'),

            Action::make('deliver')
                ->label('Mark as Delivered')
                ->icon('heroicon-o-gift')
                ->color('success')
                ->requiresConfirmation()
                ->modalHeading('Mark as Delivered')
                ->modalDescription('This will release escrowed funds to artists (minus platform commission).')
                ->action(function () {
                    $walletService = app(WalletService::class);

                    $this->record->update([
                        'status'       => 'delivered',
                        'delivered_at' => now(),
                    ]);

                    foreach ($this->record->items as $item) {
                        $wallet = Wallet::where('artist_id', $item->artist_id)->first();
                        if ($wallet) {
                            $walletService->release(
                                $wallet,
                                $item->subtotal_egp,
                                Order::class,
                                $this->record->id,
                                "Order #{$this->record->order_number} delivered — funds released"
                            );
                        }
                    }

                    app(NotificationService::class)->send(
                        $this->record->buyer,
                        'order_delivered',
                        [
                            'title' => 'Order Delivered',
                            'body'  => "Your order #{$this->record->order_number} has been delivered!",
                        ]
                    );

                    Notification::make()->title('Order delivered — funds released to artists')->success()->send();
                    $this->refreshFormData(['status', 'delivered_at']);
                })
                ->visible(fn (): bool => $this->record->status === 'shipped'),

            Action::make('cancel')
                ->label('Cancel Order')
                ->icon('heroicon-o-x-mark')
                ->color('danger')
                ->requiresConfirmation()
                ->modalHeading('Cancel Order')
                ->form([
                    Textarea::make('reason')
                        ->label('Cancellation Reason')
                        ->rows(2)
                        ->required(),
                ])
                ->action(function (array $data) {
                    $this->record->update(['status' => 'cancelled']);

                    if ($this->record->payment_status === 'paid') {
                        $walletService = app(WalletService::class);
                        foreach ($this->record->items as $item) {
                            $wallet = Wallet::where('artist_id', $item->artist_id)->first();
                            if ($wallet) {
                                $walletService->reverseHold(
                                    $wallet,
                                    $item->subtotal_egp,
                                    Order::class,
                                    $this->record->id,
                                    "Order #{$this->record->order_number} cancelled by admin"
                                );
                            }
                        }
                        $this->record->update(['payment_status' => 'refunded']);
                    }

                    app(NotificationService::class)->send(
                        $this->record->buyer,
                        'order_cancelled',
                        [
                            'title' => 'Order Cancelled',
                            'body'  => "Your order #{$this->record->order_number} has been cancelled. Reason: {$data['reason']}",
                        ]
                    );

                    Notification::make()->title('Order cancelled')->warning()->send();
                    $this->refreshFormData(['status', 'payment_status']);
                })
                ->visible(fn (): bool => in_array($this->record->status, ['placed', 'confirmed'])),

            \Filament\Actions\EditAction::make(),
        ];
    }
}
