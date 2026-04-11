<?php

namespace App\Filament\Resources;

use App\Filament\Resources\UserResource\Pages;
use App\Models\User;
use App\Services\NotificationService;
use Filament\Schemas\Components\Section;
use Filament\Forms\Components\Select;
use Filament\Forms\Components\Textarea;
use Filament\Forms\Components\TextInput;
use Filament\Forms\Components\Toggle;
use Filament\Notifications\Notification;
use Filament\Resources\Resource;
use Filament\Schemas\Schema;
use Filament\Tables;
use Filament\Actions\Action;
use Filament\Tables\Table;
use Illuminate\Support\Facades\Hash;

class UserResource extends Resource
{
    protected static ?string $model = User::class;
    protected static string|\BackedEnum|null $navigationIcon = 'heroicon-o-users';
    protected static string|\UnitEnum|null $navigationGroup = 'User Management';

    public static function form(Schema $schema): Schema
    {
        return $schema->components([
            Section::make('Account Information')->schema([
                TextInput::make('name')->required()->maxLength(255),
                TextInput::make('email')->email()->required()->unique(ignoreRecord: true)->maxLength(255),
                TextInput::make('username')->unique(ignoreRecord: true)->maxLength(50),
                Select::make('role')
                    ->options(['buyer' => 'Buyer', 'artist' => 'Artist', 'admin' => 'Admin'])
                    ->required(),
                TextInput::make('password')
                    ->password()
                    ->dehydrateStateUsing(fn (string $state): string => Hash::make($state))
                    ->dehydrated(fn (?string $state): bool => filled($state))
                    ->required(fn (string $operation): bool => $operation === 'create')
                    ->label(fn (string $operation): string => $operation === 'create' ? 'Password' : 'New Password (leave blank to keep current)'),
            ])->columns(2),

            Section::make('Profile Details')->schema([
                TextInput::make('phone')->tel()->maxLength(20),
                TextInput::make('governorate')->maxLength(100),
                Toggle::make('is_active')->default(true)->label('Active'),
                Textarea::make('bio')->rows(3)->maxLength(1000),
            ])->columns(2),

            Section::make('Statistics')->schema([
                \Filament\Forms\Components\Placeholder::make('orders_count')
                    ->label('Total Orders')
                    ->content(fn (?User $record): string => $record ? $record->loadCount('orders')->orders_count : '0'),
                \Filament\Forms\Components\Placeholder::make('products_count')
                    ->label('Total Products')
                    ->content(fn (?User $record): string => $record?->role === 'artist' ? $record->loadCount('products')->products_count : 'N/A'),
                \Filament\Forms\Components\Placeholder::make('registered_at')
                    ->label('Registered')
                    ->content(fn (?User $record): string => $record?->created_at?->format('M d, Y H:i') ?? '—'),
            ])->columns(3)->visibleOn('edit'),
        ]);
    }

    public static function table(Table $table): Table
    {
        return $table
            ->columns([
                Tables\Columns\TextColumn::make('id')->label('#')->sortable(),
                Tables\Columns\TextColumn::make('name')->searchable()->sortable(),
                Tables\Columns\TextColumn::make('email')->searchable(),
                Tables\Columns\TextColumn::make('username')->searchable(),
                Tables\Columns\TextColumn::make('role')->badge()
                    ->color(fn (string $state): string => match ($state) {
                        'buyer'  => 'primary',
                        'artist' => 'success',
                        'admin'  => 'danger',
                        default  => 'gray',
                    }),
                Tables\Columns\TextColumn::make('governorate')->toggleable(isToggledHiddenByDefault: true),
                Tables\Columns\IconColumn::make('is_active')->boolean(),
                Tables\Columns\TextColumn::make('created_at')->dateTime('M d, Y')->sortable(),
            ])
            ->defaultSort('created_at', 'desc')
            ->filters([
                Tables\Filters\SelectFilter::make('role')
                    ->options(['buyer' => 'Buyer', 'artist' => 'Artist', 'admin' => 'Admin']),
                Tables\Filters\TernaryFilter::make('is_active')->label('Active Status'),
            ])
            ->actions([
                Action::make('toggleActive')
                    ->label(fn (User $record): string => $record->is_active ? 'Deactivate' : 'Activate')
                    ->icon(fn (User $record): string => $record->is_active ? 'heroicon-o-no-symbol' : 'heroicon-o-check-circle')
                    ->color(fn (User $record): string => $record->is_active ? 'danger' : 'success')
                    ->requiresConfirmation()
                    ->modalHeading(fn (User $record): string => ($record->is_active ? 'Deactivate' : 'Activate') . ' User')
                    ->modalDescription(fn (User $record): string => $record->is_active
                        ? "This will prevent {$record->name} from logging in and hide their products."
                        : "This will restore {$record->name}'s access to the platform."
                    )
                    ->action(function (User $record) {
                        $wasActive = $record->is_active;
                        $record->update(['is_active' => ! $wasActive]);

                        app(NotificationService::class)->send(
                            $record,
                            $wasActive ? 'account_deactivated' : 'account_activated',
                            [
                                'title' => $wasActive ? 'Account Deactivated' : 'Account Activated',
                                'body'  => $wasActive
                                    ? 'Your account has been deactivated by an administrator.'
                                    : 'Your account has been re-activated. Welcome back!',
                            ]
                        );

                        Notification::make()
                            ->title($wasActive ? 'User deactivated' : 'User activated')
                            ->success()
                            ->send();
                    })
                    ->hidden(fn (User $record): bool => $record->role === 'admin'),

                \Filament\Actions\EditAction::make(),
            ])
            ->bulkActions([]);
    }

    public static function getPages(): array
    {
        return [
            'index'  => Pages\ListUsers::route('/'),
            'create' => Pages\CreateUser::route('/create'),
            'edit'   => Pages\EditUser::route('/{record}/edit'),
        ];
    }
}
