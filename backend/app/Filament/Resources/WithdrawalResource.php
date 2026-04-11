<?php

namespace App\Filament\Resources;

use App\Filament\Resources\WithdrawalResource\Pages;
use App\Mail\WithdrawalProcessedMail;
use App\Models\WithdrawalRequest;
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

class WithdrawalResource extends Resource
{
    protected static ?string $model = WithdrawalRequest::class;
    protected static string|\BackedEnum|null $navigationIcon = 'heroicon-o-banknotes';
    protected static string|\UnitEnum|null $navigationGroup = 'Support';
    protected static ?string $label = 'Withdrawal Request';
    protected static ?int $navigationSort = 2;

    public static function getNavigationBadge(): ?string
    {
        $count = WithdrawalRequest::where('status', 'pending')->count();
        return $count > 0 ? (string) $count : null;
    }

    public static function getNavigationBadgeColor(): ?string
    {
        return 'warning';
    }

    public static function form(Schema $schema): Schema
    {
        return $schema->components([
            Section::make('Artist Information')->schema([
                Placeholder::make('artist_name')
                    ->label('Artist')
                    ->content(fn (WithdrawalRequest $record): string => $record->wallet?->artist?->name ?? '—'),
                Placeholder::make('artist_email')
                    ->label('Email')
                    ->content(fn (WithdrawalRequest $record): string => $record->wallet?->artist?->email ?? '—'),
            ])->columns(2),

            Section::make('Wallet Balance')->schema([
                Placeholder::make('available_balance')
                    ->label('Available Balance')
                    ->content(fn (WithdrawalRequest $record): string => number_format($record->wallet?->available_balance ?? 0, 2) . ' EGP'),
                Placeholder::make('pending_balance')
                    ->label('Pending Balance (Escrow)')
                    ->content(fn (WithdrawalRequest $record): string => number_format($record->wallet?->pending_balance ?? 0, 2) . ' EGP'),
                Placeholder::make('total_earned')
                    ->label('Total Earned')
                    ->content(fn (WithdrawalRequest $record): string => number_format($record->wallet?->total_earned ?? 0, 2) . ' EGP'),
            ])->columns(3),

            Section::make('Withdrawal Details')->schema([
                Placeholder::make('amount_display')
                    ->label('Requested Amount')
                    ->content(fn (WithdrawalRequest $record): string => number_format($record->amount, 2) . ' EGP'),
                Placeholder::make('created_display')
                    ->label('Requested At')
                    ->content(fn (WithdrawalRequest $record): string => $record->created_at?->format('M d, Y H:i') ?? '—'),
                Placeholder::make('processed_display')
                    ->label('Processed At')
                    ->content(fn (WithdrawalRequest $record): string => $record->processed_at?->format('M d, Y H:i') ?? 'Not yet processed'),
            ])->columns(3),

            Section::make('Bank Details')->schema([
                Placeholder::make('bank_name_display')
                    ->label('Bank Name')
                    ->content(fn (WithdrawalRequest $record): string => $record->bank_name ?? '—'),
                Placeholder::make('account_number_display')
                    ->label('Account Number')
                    ->content(fn (WithdrawalRequest $record): string => $record->account_number ?? '—'),
                Placeholder::make('account_holder_display')
                    ->label('Account Holder')
                    ->content(fn (WithdrawalRequest $record): string => $record->account_holder_name ?? '—'),
            ])->columns(3),

            Section::make('Admin Decision')->schema([
                Select::make('status')
                    ->options(['pending' => 'Pending', 'approved' => 'Approved', 'rejected' => 'Rejected'])
                    ->disabled(fn (WithdrawalRequest $record): bool => in_array($record->status, ['approved', 'rejected'])),
                Textarea::make('admin_note')->rows(3)->label('Admin Note'),
            ]),
        ]);
    }

    public static function table(Table $table): Table
    {
        return $table
            ->columns([
                Tables\Columns\TextColumn::make('id')->label('#')->sortable(),
                Tables\Columns\TextColumn::make('wallet.artist.name')->label('Artist')->searchable(),
                Tables\Columns\TextColumn::make('amount')->money('EGP')->sortable(),
                Tables\Columns\TextColumn::make('bank_name')->label('Bank'),
                Tables\Columns\TextColumn::make('wallet.available_balance')
                    ->label('Available Bal.')
                    ->money('EGP')
                    ->color('success'),
                Tables\Columns\TextColumn::make('status')->badge()
                    ->color(fn (string $state): string => match ($state) {
                        'pending'  => 'warning',
                        'approved' => 'success',
                        'rejected' => 'danger',
                        default    => 'gray',
                    }),
                Tables\Columns\TextColumn::make('created_at')->dateTime('M d, Y')->sortable(),
            ])
            ->defaultSort('created_at', 'desc')
            ->filters([
                Tables\Filters\SelectFilter::make('status')
                    ->options(['pending' => 'Pending', 'approved' => 'Approved', 'rejected' => 'Rejected']),
            ])
            ->actions([
                Action::make('approve')
                    ->label('Approve')
                    ->icon('heroicon-o-check-circle')
                    ->color('success')
                    ->requiresConfirmation()
                    ->modalHeading('Approve Withdrawal')
                    ->modalDescription(fn (WithdrawalRequest $record): string =>
                        "This will debit {$record->amount} EGP from {$record->wallet?->artist?->name}'s available balance. Current available: " . number_format($record->wallet?->available_balance ?? 0, 2) . ' EGP.'
                    )
                    ->form([
                        Textarea::make('admin_note')
                            ->label('Admin Note (optional)')
                            ->rows(2),
                    ])
                    ->action(function (WithdrawalRequest $record, array $data) {
                        $wallet = $record->wallet;

                        if (! $wallet || $wallet->available_balance < $record->amount) {
                            Notification::make()
                                ->title('Insufficient balance')
                                ->body('The artist does not have enough available balance for this withdrawal.')
                                ->danger()
                                ->send();
                            return;
                        }

                        $walletService = app(WalletService::class);
                        $notificationService = app(NotificationService::class);

                        $walletService->debit(
                            $wallet,
                            $record->amount,
                            "Withdrawal #{$record->id} approved"
                        );

                        $record->update([
                            'status'       => 'approved',
                            'admin_note'   => $data['admin_note'] ?? null,
                            'processed_at' => now(),
                        ]);

                        $notificationService->sendWithEmail(
                            $wallet->artist,
                            'withdrawal_approved',
                            [
                                'title'  => 'Withdrawal Approved',
                                'body'   => 'Your withdrawal request of ' . number_format($record->amount, 2) . ' EGP has been approved and will be transferred to your bank account.',
                                'amount' => $record->amount,
                                'status' => 'approved',
                            ],
                            WithdrawalProcessedMail::class
                        );

                        Notification::make()
                            ->title('Withdrawal approved')
                            ->body("Debited {$record->amount} EGP from artist wallet.")
                            ->success()
                            ->send();
                    })
                    ->visible(fn (WithdrawalRequest $record): bool => $record->status === 'pending'),

                Action::make('reject')
                    ->label('Reject')
                    ->icon('heroicon-o-x-circle')
                    ->color('danger')
                    ->requiresConfirmation()
                    ->modalHeading('Reject Withdrawal')
                    ->form([
                        Textarea::make('admin_note')
                            ->label('Reason for rejection')
                            ->rows(3)
                            ->required(),
                    ])
                    ->action(function (WithdrawalRequest $record, array $data) {
                        $notificationService = app(NotificationService::class);

                        $record->update([
                            'status'       => 'rejected',
                            'admin_note'   => $data['admin_note'],
                            'processed_at' => now(),
                        ]);

                        $artist = $record->wallet?->artist;
                        if ($artist) {
                            $notificationService->sendWithEmail(
                                $artist,
                                'withdrawal_rejected',
                                [
                                    'title'  => 'Withdrawal Request Rejected',
                                    'body'   => 'Your withdrawal request of ' . number_format($record->amount, 2) . ' EGP has been rejected. Reason: ' . $data['admin_note'],
                                    'amount' => $record->amount,
                                    'status' => 'rejected',
                                ],
                                WithdrawalProcessedMail::class
                            );
                        }

                        Notification::make()
                            ->title('Withdrawal rejected')
                            ->body('Artist has been notified.')
                            ->warning()
                            ->send();
                    })
                    ->visible(fn (WithdrawalRequest $record): bool => $record->status === 'pending'),

                ViewAction::make(),
            ])
            ->bulkActions([]);
    }

    public static function getPages(): array
    {
        return [
            'index' => Pages\ListWithdrawals::route('/'),
            'view'  => Pages\ViewWithdrawal::route('/{record}'),
            'edit'  => Pages\EditWithdrawal::route('/{record}/edit'),
        ];
    }
}
