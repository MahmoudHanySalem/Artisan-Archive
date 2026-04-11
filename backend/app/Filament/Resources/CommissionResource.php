<?php

namespace App\Filament\Resources;

use App\Filament\Resources\CommissionResource\Pages;
use App\Filament\Resources\CommissionResource\RelationManagers\NegotiationsRelationManager;
use App\Models\CommissionRequest;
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

class CommissionResource extends Resource
{
    protected static ?string $model = CommissionRequest::class;
    protected static string|\BackedEnum|null $navigationIcon = 'heroicon-o-paint-brush';
    protected static string|\UnitEnum|null $navigationGroup = 'Marketplace';
    protected static ?string $label = 'Commission';
    protected static ?int $navigationSort = 3;

    public static function getNavigationBadge(): ?string
    {
        $count = CommissionRequest::where('status', 'disputed')->count();
        return $count > 0 ? (string) $count : null;
    }

    public static function getNavigationBadgeColor(): ?string
    {
        return 'danger';
    }

    public static function form(Schema $schema): Schema
    {
        return $schema->components([
            Section::make('Commission Details')->schema([
                Placeholder::make('title_display')
                    ->label('Title')
                    ->content(fn (CommissionRequest $record): string => $record->title),
                Placeholder::make('description_display')
                    ->label('Description')
                    ->content(fn (CommissionRequest $record): string => $record->description ?? '—'),
            ]),

            Section::make('Parties')->schema([
                Placeholder::make('buyer_name')
                    ->label('Buyer')
                    ->content(fn (CommissionRequest $record): string => ($record->buyer?->name ?? '—') . ' (' . ($record->buyer?->email ?? '') . ')'),
                Placeholder::make('artist_name')
                    ->label('Artist')
                    ->content(fn (CommissionRequest $record): string => ($record->artist?->name ?? '—') . ' (' . ($record->artist?->email ?? '') . ')'),
            ])->columns(2),

            Section::make('Pricing & Timeline')->schema([
                Placeholder::make('budget_display')
                    ->label('Budget Range')
                    ->content(fn (CommissionRequest $record): string =>
                        number_format($record->budget_min, 2) . ' — ' . number_format($record->budget_max, 2) . ' EGP'
                    ),
                Placeholder::make('agreed_price_display')
                    ->label('Agreed Price')
                    ->content(fn (CommissionRequest $record): string =>
                        $record->agreed_price ? number_format($record->agreed_price, 2) . ' EGP' : 'Not yet agreed'
                    ),
                Placeholder::make('deadline_display')
                    ->label('Deadline')
                    ->content(fn (CommissionRequest $record): string => $record->deadline?->format('M d, Y') ?? 'Not set'),
                Placeholder::make('delivered_display')
                    ->label('Delivered At')
                    ->content(fn (CommissionRequest $record): string => $record->delivered_at?->format('M d, Y H:i') ?? '—'),
                Placeholder::make('completed_display')
                    ->label('Completed At')
                    ->content(fn (CommissionRequest $record): string => $record->completed_at?->format('M d, Y H:i') ?? '—'),
                Placeholder::make('revision_display')
                    ->label('Revision Count')
                    ->content(fn (CommissionRequest $record): string => (string) ($record->revision_count ?? 0)),
            ])->columns(3),

            Section::make('Payment')->schema([
                Placeholder::make('payment_method_display')
                    ->label('Payment Method')
                    ->content(fn (CommissionRequest $record): string => ucfirst($record->payment_method ?? 'Not set')),
            ])->visible(fn (CommissionRequest $record): bool => $record->payment_method !== null),

            Section::make('Dispute Details')->schema([
                Placeholder::make('refund_info')
                    ->label('Related Refund')
                    ->content(function (CommissionRequest $record): string {
                        $refund = $record->refundRequest;
                        if (! $refund) return 'No refund request';
                        return "Refund #{$refund->id} — Status: " . ucfirst($refund->status) .
                            " — Reason: " . ucwords(str_replace('_', ' ', $refund->reason_category ?? '')) .
                            ($refund->description ? " — {$refund->description}" : '');
                    }),
            ])->visible(fn (CommissionRequest $record): bool => $record->status === 'disputed'),

            Section::make('Admin Controls')->schema([
                Select::make('status')
                    ->options([
                        'pending'     => 'Pending',
                        'negotiating' => 'Negotiating',
                        'accepted'    => 'Accepted',
                        'declined'    => 'Declined',
                        'delivered'   => 'Delivered',
                        'completed'   => 'Completed',
                        'disputed'    => 'Disputed',
                    ]),
            ]),
        ]);
    }

    public static function table(Table $table): Table
    {
        return $table
            ->columns([
                Tables\Columns\TextColumn::make('id')->label('#')->sortable(),
                Tables\Columns\TextColumn::make('title')->searchable()->limit(35),
                Tables\Columns\TextColumn::make('buyer.name')->label('Buyer')->searchable(),
                Tables\Columns\TextColumn::make('artist.name')->label('Artist')->searchable(),
                Tables\Columns\TextColumn::make('agreed_price')
                    ->label('Price')
                    ->money('EGP')
                    ->placeholder('Not agreed'),
                Tables\Columns\TextColumn::make('status')->badge()
                    ->color(fn (string $state): string => match ($state) {
                        'pending'     => 'warning',
                        'negotiating' => 'info',
                        'accepted'    => 'primary',
                        'declined'    => 'danger',
                        'delivered'   => 'success',
                        'completed'   => 'success',
                        'disputed'    => 'danger',
                        default       => 'gray',
                    }),
                Tables\Columns\TextColumn::make('deadline')->date('M d, Y')
                    ->color(fn (?CommissionRequest $record): string =>
                        $record?->deadline?->isPast() ? 'danger' : 'gray'
                    ),
                Tables\Columns\TextColumn::make('created_at')->dateTime('M d, Y')->sortable(),
            ])
            ->defaultSort('created_at', 'desc')
            ->filters([
                Tables\Filters\SelectFilter::make('status')
                    ->options([
                        'pending'     => 'Pending',
                        'negotiating' => 'Negotiating',
                        'accepted'    => 'Accepted',
                        'declined'    => 'Declined',
                        'delivered'   => 'Delivered',
                        'completed'   => 'Completed',
                        'disputed'    => 'Disputed',
                    ]),
            ])
            ->actions([
                // Resolve dispute: side with buyer (refund)
                Action::make('resolveForBuyer')
                    ->label('Refund Buyer')
                    ->icon('heroicon-o-user')
                    ->color('warning')
                    ->requiresConfirmation()
                    ->modalHeading('Resolve Dispute — Refund Buyer')
                    ->modalDescription('This will reverse the wallet hold for the artist and notify both parties.')
                    ->form([
                        Textarea::make('admin_note')
                            ->label('Resolution Note')
                            ->rows(3)
                            ->required(),
                    ])
                    ->action(function (CommissionRequest $record, array $data) {
                        $walletService = app(WalletService::class);
                        $notificationService = app(NotificationService::class);

                        // Reverse wallet hold
                        if ($record->agreed_price && $record->artist_id) {
                            $wallet = Wallet::where('artist_id', $record->artist_id)->first();
                            if ($wallet) {
                                $walletService->reverseHold(
                                    $wallet,
                                    $record->agreed_price,
                                    CommissionRequest::class,
                                    $record->id,
                                    "Dispute resolved in buyer's favor"
                                );
                            }
                        }

                        $record->update(['status' => 'declined']);

                        // Update related refund if exists
                        $record->refundRequest?->update([
                            'status'      => 'approved',
                            'admin_note'  => $data['admin_note'],
                            'resolved_at' => now(),
                        ]);

                        $notificationService->send($record->buyer, 'dispute_resolved', [
                            'title' => 'Dispute Resolved in Your Favor',
                            'body'  => "The dispute for commission \"{$record->title}\" has been resolved. You will receive a refund.",
                        ]);
                        $notificationService->send($record->artist, 'dispute_resolved', [
                            'title' => 'Dispute Resolved',
                            'body'  => "The dispute for commission \"{$record->title}\" has been resolved in the buyer's favor. The held funds have been reversed.",
                        ]);

                        Notification::make()->title('Dispute resolved — buyer refunded')->success()->send();
                    })
                    ->visible(fn (CommissionRequest $record): bool => $record->status === 'disputed'),

                // Resolve dispute: side with artist (release funds)
                Action::make('resolveForArtist')
                    ->label('Release to Artist')
                    ->icon('heroicon-o-paint-brush')
                    ->color('success')
                    ->requiresConfirmation()
                    ->modalHeading('Resolve Dispute — Release to Artist')
                    ->modalDescription('This will release escrowed funds to the artist (minus platform commission) and notify both parties.')
                    ->form([
                        Textarea::make('admin_note')
                            ->label('Resolution Note')
                            ->rows(3)
                            ->required(),
                    ])
                    ->action(function (CommissionRequest $record, array $data) {
                        $walletService = app(WalletService::class);
                        $notificationService = app(NotificationService::class);

                        // Release funds to artist
                        if ($record->agreed_price && $record->artist_id) {
                            $wallet = Wallet::where('artist_id', $record->artist_id)->first();
                            if ($wallet) {
                                $walletService->release(
                                    $wallet,
                                    $record->agreed_price,
                                    CommissionRequest::class,
                                    $record->id,
                                    "Dispute resolved in artist's favor"
                                );
                            }
                        }

                        $record->update([
                            'status'       => 'completed',
                            'completed_at' => now(),
                        ]);

                        // Reject related refund if exists
                        $record->refundRequest?->update([
                            'status'      => 'rejected',
                            'admin_note'  => $data['admin_note'],
                            'resolved_at' => now(),
                        ]);

                        $notificationService->send($record->artist, 'dispute_resolved', [
                            'title' => 'Dispute Resolved in Your Favor',
                            'body'  => "The dispute for commission \"{$record->title}\" has been resolved. Funds have been released to your wallet.",
                        ]);
                        $notificationService->send($record->buyer, 'dispute_resolved', [
                            'title' => 'Dispute Resolved',
                            'body'  => "The dispute for commission \"{$record->title}\" has been resolved in the artist's favor.",
                        ]);

                        Notification::make()->title('Dispute resolved — artist paid')->success()->send();
                    })
                    ->visible(fn (CommissionRequest $record): bool => $record->status === 'disputed'),

                // Force-complete a delivered commission
                Action::make('forceComplete')
                    ->label('Force Complete')
                    ->icon('heroicon-o-check-badge')
                    ->color('success')
                    ->requiresConfirmation()
                    ->modalHeading('Force Complete Commission')
                    ->modalDescription('This will mark the commission as completed and release funds to the artist.')
                    ->action(function (CommissionRequest $record) {
                        $walletService = app(WalletService::class);
                        $notificationService = app(NotificationService::class);

                        if ($record->agreed_price && $record->artist_id) {
                            $wallet = Wallet::where('artist_id', $record->artist_id)->first();
                            if ($wallet) {
                                $walletService->release(
                                    $wallet,
                                    $record->agreed_price,
                                    CommissionRequest::class,
                                    $record->id,
                                    "Commission force-completed by admin"
                                );
                            }
                        }

                        $record->update([
                            'status'       => 'completed',
                            'completed_at' => now(),
                        ]);

                        $notificationService->send($record->artist, 'commission_completed', [
                            'title' => 'Commission Completed',
                            'body'  => "Your commission \"{$record->title}\" has been marked as completed. Funds released to your wallet.",
                        ]);
                        $notificationService->send($record->buyer, 'commission_completed', [
                            'title' => 'Commission Completed',
                            'body'  => "The commission \"{$record->title}\" has been marked as completed by an administrator.",
                        ]);

                        Notification::make()->title('Commission force-completed')->success()->send();
                    })
                    ->visible(fn (CommissionRequest $record): bool => $record->status === 'delivered'),

                ViewAction::make(),
            ])
            ->bulkActions([]);
    }

    public static function getRelations(): array
    {
        return [
            NegotiationsRelationManager::class,
        ];
    }

    public static function getPages(): array
    {
        return [
            'index' => Pages\ListCommissions::route('/'),
            'view'  => Pages\ViewCommission::route('/{record}'),
            'edit'  => Pages\EditCommission::route('/{record}/edit'),
        ];
    }
}
