<?php

namespace App\Filament\Resources;

use App\Filament\Resources\RefundResource\Pages;
use App\Mail\RefundDecisionMail;
use App\Models\RefundRequest;
use App\Models\Wallet;
use App\Services\NotificationService;
use App\Services\WalletService;
use Filament\Forms\Components\Placeholder;
use Filament\Schemas\Components\Section;
use Filament\Forms\Components\Select;
use Filament\Forms\Components\Textarea;
use Filament\Forms\Components\TextInput;
use Filament\Notifications\Notification;
use Filament\Resources\Resource;
use Filament\Schemas\Schema;
use Filament\Tables;
use Filament\Actions\Action;
use Filament\Actions\ViewAction;
use Filament\Tables\Table;

class RefundResource extends Resource
{
    protected static ?string $model = RefundRequest::class;
    protected static string|\BackedEnum|null $navigationIcon = 'heroicon-o-arrow-uturn-left';
    protected static string|\UnitEnum|null $navigationGroup = 'Support';
    protected static ?string $label = 'Refund Request';
    protected static ?int $navigationSort = 1;

    public static function getNavigationBadge(): ?string
    {
        $count = RefundRequest::whereIn('status', ['open', 'admin_review'])->count();
        return $count > 0 ? (string) $count : null;
    }

    public static function getNavigationBadgeColor(): ?string
    {
        return 'danger';
    }

    public static function form(Schema $schema): Schema
    {
        return $schema->components([
            Section::make('Refund Details')->schema([
                Placeholder::make('buyer_name')
                    ->label('Buyer')
                    ->content(fn (RefundRequest $record): string => $record->buyer?->name ?? '—'),
                Placeholder::make('buyer_email')
                    ->label('Buyer Email')
                    ->content(fn (RefundRequest $record): string => $record->buyer?->email ?? '—'),
                Placeholder::make('reason_category')
                    ->label('Reason')
                    ->content(fn (RefundRequest $record): string => ucwords(str_replace('_', ' ', $record->reason_category ?? '—'))),
                Placeholder::make('description_display')
                    ->label('Description')
                    ->content(fn (RefundRequest $record): string => $record->description ?? '—'),
                Placeholder::make('refund_amount')
                    ->label('Refund Amount')
                    ->content(function (RefundRequest $record): string {
                        if ($record->order) {
                            return number_format($record->order->total_egp, 2) . ' EGP (Order #' . $record->order->order_number . ')';
                        }
                        if ($record->commission) {
                            return number_format($record->commission->agreed_price ?? 0, 2) . ' EGP (Commission: ' . $record->commission->title . ')';
                        }
                        return '—';
                    }),
                Placeholder::make('created_display')
                    ->label('Submitted At')
                    ->content(fn (RefundRequest $record): string => $record->created_at?->format('M d, Y H:i') ?? '—'),
                Placeholder::make('resolved_display')
                    ->label('Resolved At')
                    ->content(fn (RefundRequest $record): string => $record->resolved_at?->format('M d, Y H:i') ?? 'Not yet resolved'),
            ])->columns(2),

            Section::make('Order Details')->schema([
                Placeholder::make('order_number')
                    ->label('Order Number')
                    ->content(fn (RefundRequest $record): string => $record->order?->order_number ?? '—'),
                Placeholder::make('order_status')
                    ->label('Order Status')
                    ->content(fn (RefundRequest $record): string => ucfirst($record->order?->status ?? '—')),
                Placeholder::make('payment_method')
                    ->label('Payment Method')
                    ->content(fn (RefundRequest $record): string => ucfirst($record->order?->payment_method ?? '—')),
                Placeholder::make('payment_status')
                    ->label('Payment Status')
                    ->content(fn (RefundRequest $record): string => ucfirst($record->order?->payment_status ?? '—')),
            ])->columns(2)->visible(fn (RefundRequest $record): bool => $record->order_id !== null),

            Section::make('Commission Details')->schema([
                Placeholder::make('commission_title')
                    ->label('Commission Title')
                    ->content(fn (RefundRequest $record): string => $record->commission?->title ?? '—'),
                Placeholder::make('commission_status')
                    ->label('Commission Status')
                    ->content(fn (RefundRequest $record): string => ucfirst($record->commission?->status ?? '—')),
                Placeholder::make('agreed_price')
                    ->label('Agreed Price')
                    ->content(fn (RefundRequest $record): string => $record->commission?->agreed_price ? number_format($record->commission->agreed_price, 2) . ' EGP' : '—'),
            ])->columns(2)->visible(fn (RefundRequest $record): bool => $record->commission_id !== null),

            Section::make('Admin Decision')->schema([
                Select::make('status')
                    ->options([
                        'open'         => 'Open',
                        'admin_review' => 'Admin Review',
                        'approved'     => 'Approved',
                        'rejected'     => 'Rejected',
                    ])
                    ->disabled(fn (RefundRequest $record): bool => in_array($record->status, ['approved', 'rejected'])),
                Textarea::make('admin_note')->rows(3)->label('Admin Note'),
            ]),
        ]);
    }

    public static function table(Table $table): Table
    {
        return $table
            ->columns([
                Tables\Columns\TextColumn::make('id')->label('#')->sortable(),
                Tables\Columns\TextColumn::make('buyer.name')->searchable(),
                Tables\Columns\TextColumn::make('reason_category')
                    ->label('Reason')
                    ->formatStateUsing(fn (string $state): string => ucwords(str_replace('_', ' ', $state))),
                Tables\Columns\TextColumn::make('refund_type')
                    ->label('Type')
                    ->state(fn (RefundRequest $record): string => $record->order_id ? 'Order' : 'Commission')
                    ->badge()
                    ->color(fn (string $state): string => $state === 'Order' ? 'primary' : 'info'),
                Tables\Columns\TextColumn::make('refund_amount')
                    ->label('Amount')
                    ->state(function (RefundRequest $record): string {
                        if ($record->order) {
                            return number_format($record->order->total_egp, 2) . ' EGP';
                        }
                        if ($record->commission) {
                            return number_format($record->commission->agreed_price ?? 0, 2) . ' EGP';
                        }
                        return '—';
                    }),
                Tables\Columns\TextColumn::make('status')->badge()
                    ->color(fn (string $state): string => match ($state) {
                        'open'         => 'warning',
                        'admin_review' => 'info',
                        'approved'     => 'success',
                        'rejected'     => 'danger',
                        default        => 'gray',
                    }),
                Tables\Columns\TextColumn::make('created_at')->dateTime('M d, Y')->sortable(),
            ])
            ->defaultSort('created_at', 'desc')
            ->filters([
                Tables\Filters\SelectFilter::make('status')
                    ->options([
                        'open'         => 'Open',
                        'admin_review' => 'Admin Review',
                        'approved'     => 'Approved',
                        'rejected'     => 'Rejected',
                    ]),
            ])
            ->actions([
                Action::make('approve')
                    ->label(fn(RefundRequest $record): string => $record->commission_id ? 'Resolve in Buyer\'s Favor' : 'Approve')
                    ->icon('heroicon-o-check-circle')
                    ->color('success')
                    ->requiresConfirmation()
                    ->modalHeading(fn(RefundRequest $record): string => $record->commission_id ? 'Resolve in Buyer\'s Favor' : 'Approve Refund')
                    ->modalDescription(fn(RefundRequest $record): string => $record->commission_id ? 'This will reverse the wallet hold for the commission and notify the buyer. This action cannot be undone.' : 'This will reverse wallet holds for all artists involved and notify the buyer. This action cannot be undone.')
                    ->form([
                        Textarea::make('admin_note')
                            ->label('Admin Note (optional)')
                            ->rows(3),
                    ])
                    ->action(function (RefundRequest $record, array $data) {
                        $walletService = app(WalletService::class);
                        $notificationService = app(NotificationService::class);

                        // Process order refund
                        if ($record->order) {
                            foreach ($record->order->items as $item) {
                                $wallet = Wallet::where('artist_id', $item->artist_id)->first();
                                if ($wallet) {
                                    $walletService->reverseHold(
                                        $wallet,
                                        $item->subtotal_egp,
                                        RefundRequest::class,
                                        $record->id,
                                        "Refund approved for order #{$record->order->order_number}"
                                    );
                                }
                            }
                            $record->order->update([
                                'status'         => 'refunded',
                                'payment_status' => 'refunded',
                            ]);
                        }

                        // Process commission refund
                        if ($record->commission && $record->commission->agreed_price) {
                            $wallet = Wallet::where('artist_id', $record->commission->artist_id)->first();
                            if ($wallet) {
                                $walletService->reverseHold(
                                    $wallet,
                                    $record->commission->agreed_price,
                                    RefundRequest::class,
                                    $record->id,
                                    "Dispute resolved in Buyer's favor for commission: {$record->commission->title}"
                                );
                            }
                            // Assuming if refunded, the commission might be marked as cancelled or stay disputed
                            $record->commission->update(['status' => 'cancelled']);
                        }

                        $record->update([
                            'status'      => 'approved',
                            'admin_note'  => $data['admin_note'] ?? null,
                            'resolved_at' => now(),
                        ]);

                        $notificationService->sendWithEmail(
                            $record->buyer,
                            'refund_approved',
                            [
                                'title' => $record->commission_id ? 'Dispute Resolved in Your Favor' : 'Refund Approved',
                                'body'  => $record->commission_id 
                                    ? 'Your commission dispute has been resolved in your favor. The amount will be returned to your original payment method.' 
                                    : 'Your refund request has been approved. The amount will be returned to your original payment method.',
                                'refund_id' => $record->id,
                                'status'    => 'approved',
                            ],
                            RefundDecisionMail::class
                        );

                        Notification::make()
                            ->title('Refund approved')
                            ->body('Wallet holds reversed and buyer notified.')
                            ->success()
                            ->send();
                    })
                    ->visible(fn (RefundRequest $record): bool => in_array($record->status, ['open', 'admin_review'])),

                Action::make('reject')
                    ->label(fn(RefundRequest $record): string => $record->commission_id ? 'Resolve in Artist\'s Favor' : 'Reject')
                    ->icon('heroicon-o-x-circle')
                    ->color('danger')
                    ->requiresConfirmation()
                    ->modalHeading(fn(RefundRequest $record): string => $record->commission_id ? 'Resolve in Artist\'s Favor' : 'Reject Refund')
                    ->modalDescription(fn(RefundRequest $record): string => $record->commission_id ? 'The buyer will be notified that their dispute was rejected, and funds will be released to the artist.' : 'The buyer will be notified that their refund request has been rejected.')
                    ->form([
                        Textarea::make('admin_note')
                            ->label('Reason for rejection')
                            ->rows(3)
                            ->required(),
                    ])
                    ->action(function (RefundRequest $record, array $data) {
                        $notificationService = app(NotificationService::class);

                        $record->update([
                            'status'      => 'rejected',
                            'admin_note'  => $data['admin_note'],
                            'resolved_at' => now(),
                        ]);

                        // If order refund rejected, release funds to artist (order stays delivered)
                        if ($record->order && $record->order->payment_status === 'paid') {
                            $walletService = app(WalletService::class);
                            foreach ($record->order->items as $item) {
                                $wallet = Wallet::where('artist_id', $item->artist_id)->first();
                                if ($wallet && $wallet->pending_balance >= $item->subtotal_egp) {
                                    $walletService->release(
                                        $wallet,
                                        $item->subtotal_egp,
                                        RefundRequest::class,
                                        $record->id,
                                        "Refund rejected — releasing funds for order #{$record->order->order_number}"
                                    );
                                }
                            }
                        }

                        // If commission refund rejected, release funds to artist
                        if ($record->commission && $record->commission->agreed_price) {
                            $walletService = app(WalletService::class);
                            $wallet = Wallet::where('artist_id', $record->commission->artist_id)->first();
                            if ($wallet && $wallet->pending_balance >= $record->commission->agreed_price) {
                                $walletService->release(
                                    $wallet,
                                    $record->commission->agreed_price,
                                    RefundRequest::class,
                                    $record->id,
                                    "Dispute resolved in Artist's favor — releasing funds for commission: {$record->commission->title}"
                                );
                            }
                            $record->commission->update(['status' => 'completed']);
                        }

                        $notificationService->sendWithEmail(
                            $record->buyer,
                            'refund_rejected',
                            [
                                'title'     => $record->commission_id ? 'Dispute Resolved in Artist\'s Favor' : 'Refund Request Rejected',
                                'body'      => $record->commission_id 
                                    ? 'Your commission dispute has been resolved in the artist\'s favor. Reason: ' . $data['admin_note']
                                    : 'Your refund request has been rejected. Reason: ' . $data['admin_note'],
                                'refund_id' => $record->id,
                                'status'    => 'rejected',
                            ],
                            RefundDecisionMail::class
                        );

                        Notification::make()
                            ->title('Refund rejected')
                            ->body('Buyer has been notified.')
                            ->warning()
                            ->send();
                    })
                    ->visible(fn (RefundRequest $record): bool => in_array($record->status, ['open', 'admin_review'])),

                ViewAction::make(),
            ])
            ->bulkActions([]);
    }

    public static function getPages(): array
    {
        return [
            'index' => Pages\ListRefunds::route('/'),
            'view'  => Pages\ViewRefund::route('/{record}'),
            'edit'  => Pages\EditRefund::route('/{record}/edit'),
        ];
    }
}
