<?php

namespace App\Filament\Resources;

use App\Filament\Resources\OrderResource\Pages;
use App\Filament\Resources\OrderResource\RelationManagers\ItemsRelationManager;
use App\Models\Order;
use App\Models\Wallet;
use App\Services\NotificationService;
use App\Services\WalletService;
use Filament\Forms\Components\Placeholder;
use Filament\Schemas\Components\Section;
use Filament\Forms\Components\Select;
use Filament\Forms\Components\Textarea;
use Filament\Notifications\Notification;
use Filament\Resources\Resource;
use Filament\Schemas\Schema;
use Filament\Tables;
use Filament\Actions\Action;
use Filament\Actions\ViewAction;
use Filament\Tables\Table;

class OrderResource extends Resource
{
    protected static ?string $model = Order::class;
    protected static string|\BackedEnum|null $navigationIcon = 'heroicon-o-shopping-cart';
    protected static string|\UnitEnum|null $navigationGroup = 'Marketplace';
    protected static ?int $navigationSort = 1;

    public static function getNavigationBadge(): ?string
    {
        $count = Order::where('status', 'placed')->count();
        return $count > 0 ? (string) $count : null;
    }

    public static function form(Schema $schema): Schema
    {
        return $schema->components([
            Section::make('Order Information')->schema([
                Placeholder::make('order_number_display')
                    ->label('Order Number')
                    ->content(fn (Order $record): string => $record->order_number),
                Placeholder::make('buyer_name')
                    ->label('Buyer')
                    ->content(fn (Order $record): string => $record->buyer?->name ?? '—'),
                Placeholder::make('buyer_email')
                    ->label('Buyer Email')
                    ->content(fn (Order $record): string => $record->buyer?->email ?? '—'),
                Placeholder::make('total_display')
                    ->label('Total')
                    ->content(fn (Order $record): string => number_format($record->total_egp, 2) . ' EGP'),
                Placeholder::make('created_display')
                    ->label('Placed At')
                    ->content(fn (Order $record): string => $record->created_at?->format('M d, Y H:i') ?? '—'),
                Placeholder::make('delivered_display')
                    ->label('Delivered At')
                    ->content(fn (Order $record): string => $record->delivered_at?->format('M d, Y H:i') ?? 'Not yet delivered'),
            ])->columns(3),

            Section::make('Payment')->schema([
                Placeholder::make('payment_method_display')
                    ->label('Payment Method')
                    ->content(fn (Order $record): string => match ($record->payment_method) {
                        'stripe' => 'Stripe (Card)',
                        'paypal' => 'PayPal',
                        'cod'    => 'Cash on Delivery',
                        default  => ucfirst($record->payment_method ?? '—'),
                    }),
                Placeholder::make('payment_status_display')
                    ->label('Payment Status')
                    ->content(fn (Order $record): string => ucfirst($record->payment_status ?? '—')),
                Placeholder::make('stripe_id')
                    ->label('Stripe Payment Intent')
                    ->content(fn (Order $record): string => $record->stripe_payment_intent_id ?? '—')
                    ->visible(fn (Order $record): bool => $record->payment_method === 'stripe'),
                Placeholder::make('paypal_id')
                    ->label('PayPal Order ID')
                    ->content(fn (Order $record): string => $record->paypal_order_id ?? '—')
                    ->visible(fn (Order $record): bool => $record->payment_method === 'paypal'),
            ])->columns(2),

            Section::make('Shipping Address')->schema([
                Placeholder::make('address_display')
                    ->label('Address')
                    ->content(function (Order $record): string {
                        $addr = $record->shipping_address;
                        if (! $addr) return '—';
                        $parts = array_filter([
                            $addr['street'] ?? null,
                            $addr['city'] ?? null,
                            $addr['governorate'] ?? null,
                            $addr['postal_code'] ?? null,
                        ]);
                        return implode(', ', $parts) ?: '—';
                    }),
                Placeholder::make('phone_display')
                    ->label('Phone')
                    ->content(fn (Order $record): string => $record->shipping_address['phone'] ?? '—'),
            ])->columns(2),

            Section::make('Notes')->schema([
                Placeholder::make('notes_display')
                    ->label('Buyer Notes')
                    ->content(fn (Order $record): string => $record->notes ?? 'No notes'),
            ])->visible(fn (Order $record): bool => ! empty($record->notes)),

            Section::make('Status Management')->schema([
                Select::make('status')
                    ->options([
                        'placed'    => 'Placed',
                        'confirmed' => 'Confirmed',
                        'shipped'   => 'Shipped',
                        'delivered' => 'Delivered',
                        'cancelled' => 'Cancelled',
                        'refunded'  => 'Refunded',
                    ]),
                Select::make('payment_status')
                    ->options([
                        'pending'  => 'Pending',
                        'paid'     => 'Paid',
                        'failed'   => 'Failed',
                        'refunded' => 'Refunded',
                    ]),
            ])->columns(2),
        ]);
    }

    public static function table(Table $table): Table
    {
        return $table
            ->columns([
                Tables\Columns\TextColumn::make('order_number')->searchable()->sortable(),
                Tables\Columns\TextColumn::make('buyer.name')->searchable(),
                Tables\Columns\TextColumn::make('total_egp')->money('EGP')->sortable(),
                Tables\Columns\TextColumn::make('items_count')
                    ->label('Items')
                    ->counts('items'),
                Tables\Columns\TextColumn::make('status')->badge()
                    ->color(fn (string $state): string => match ($state) {
                        'placed'    => 'primary',
                        'confirmed' => 'warning',
                        'shipped'   => 'info',
                        'delivered' => 'success',
                        'cancelled' => 'danger',
                        'refunded'  => 'gray',
                        default     => 'gray',
                    }),
                Tables\Columns\TextColumn::make('payment_status')->badge()
                    ->color(fn (string $state): string => match ($state) {
                        'paid'     => 'success',
                        'pending'  => 'warning',
                        'failed'   => 'danger',
                        'refunded' => 'gray',
                        default    => 'gray',
                    }),
                Tables\Columns\TextColumn::make('payment_method')
                    ->formatStateUsing(fn (string $state): string => match ($state) {
                        'stripe' => 'Stripe',
                        'paypal' => 'PayPal',
                        'cod'    => 'COD',
                        default  => ucfirst($state),
                    }),
                Tables\Columns\TextColumn::make('created_at')->dateTime('M d, Y')->sortable(),
            ])
            ->defaultSort('created_at', 'desc')
            ->filters([
                Tables\Filters\SelectFilter::make('status')
                    ->options([
                        'placed'    => 'Placed',
                        'confirmed' => 'Confirmed',
                        'shipped'   => 'Shipped',
                        'delivered' => 'Delivered',
                        'cancelled' => 'Cancelled',
                    ]),
                Tables\Filters\SelectFilter::make('payment_status')
                    ->options([
                        'pending' => 'Pending',
                        'paid'    => 'Paid',
                        'failed'  => 'Failed',
                    ]),
                Tables\Filters\SelectFilter::make('payment_method')
                    ->options([
                        'stripe' => 'Stripe',
                        'paypal' => 'PayPal',
                        'cod'    => 'Cash on Delivery',
                    ]),
            ])
            ->actions([
                Action::make('confirm')
                    ->label('Confirm')
                    ->icon('heroicon-o-check')
                    ->color('warning')
                    ->requiresConfirmation()
                    ->action(function (Order $record) {
                        $record->update(['status' => 'confirmed']);

                        app(NotificationService::class)->send(
                            $record->buyer,
                            'order_confirmed',
                            [
                                'title' => 'Order Confirmed',
                                'body'  => "Your order #{$record->order_number} has been confirmed and is being prepared.",
                            ]
                        );

                        Notification::make()->title('Order confirmed')->success()->send();
                    })
                    ->visible(fn (Order $record): bool => $record->status === 'placed'),

                Action::make('ship')
                    ->label('Ship')
                    ->icon('heroicon-o-truck')
                    ->color('info')
                    ->requiresConfirmation()
                    ->action(function (Order $record) {
                        $record->update(['status' => 'shipped']);

                        app(NotificationService::class)->send(
                            $record->buyer,
                            'order_shipped',
                            [
                                'title' => 'Order Shipped',
                                'body'  => "Your order #{$record->order_number} has been shipped!",
                            ]
                        );

                        Notification::make()->title('Order marked as shipped')->success()->send();
                    })
                    ->visible(fn (Order $record): bool => $record->status === 'confirmed'),

                Action::make('deliver')
                    ->label('Deliver')
                    ->icon('heroicon-o-gift')
                    ->color('success')
                    ->requiresConfirmation()
                    ->modalHeading('Mark as Delivered')
                    ->modalDescription('This will release escrowed funds to artists (minus platform commission). Continue?')
                    ->action(function (Order $record) {
                        $walletService = app(WalletService::class);
                        $notificationService = app(NotificationService::class);

                        $record->update([
                            'status'       => 'delivered',
                            'delivered_at' => now(),
                        ]);

                        // Release funds to each artist's wallet
                        foreach ($record->items as $item) {
                            $wallet = Wallet::where('artist_id', $item->artist_id)->first();
                            if ($wallet) {
                                $walletService->release(
                                    $wallet,
                                    $item->subtotal_egp,
                                    Order::class,
                                    $record->id,
                                    "Order #{$record->order_number} delivered — funds released"
                                );
                            }
                        }

                        $notificationService->send(
                            $record->buyer,
                            'order_delivered',
                            [
                                'title' => 'Order Delivered',
                                'body'  => "Your order #{$record->order_number} has been delivered!",
                            ]
                        );

                        Notification::make()
                            ->title('Order delivered')
                            ->body('Funds released to artist wallets.')
                            ->success()
                            ->send();
                    })
                    ->visible(fn (Order $record): bool => $record->status === 'shipped'),

                Action::make('cancel')
                    ->label('Cancel')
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
                    ->action(function (Order $record, array $data) {
                        $walletService = app(WalletService::class);
                        $notificationService = app(NotificationService::class);

                        $record->update(['status' => 'cancelled']);

                        // Reverse wallet holds if payment was received
                        if ($record->payment_status === 'paid') {
                            foreach ($record->items as $item) {
                                $wallet = Wallet::where('artist_id', $item->artist_id)->first();
                                if ($wallet) {
                                    $walletService->reverseHold(
                                        $wallet,
                                        $item->subtotal_egp,
                                        Order::class,
                                        $record->id,
                                        "Order #{$record->order_number} cancelled by admin"
                                    );
                                }
                            }
                            $record->update(['payment_status' => 'refunded']);
                        }

                        $notificationService->send(
                            $record->buyer,
                            'order_cancelled',
                            [
                                'title' => 'Order Cancelled',
                                'body'  => "Your order #{$record->order_number} has been cancelled. Reason: {$data['reason']}",
                            ]
                        );

                        Notification::make()->title('Order cancelled')->warning()->send();
                    })
                    ->visible(fn (Order $record): bool => in_array($record->status, ['placed', 'confirmed'])),

                ViewAction::make(),
            ])
            ->bulkActions([]);
    }

    public static function getRelations(): array
    {
        return [
            ItemsRelationManager::class,
        ];
    }

    public static function getPages(): array
    {
        return [
            'index' => Pages\ListOrders::route('/'),
            'view'  => Pages\ViewOrder::route('/{record}'),
            'edit'  => Pages\EditOrder::route('/{record}/edit'),
        ];
    }
}
