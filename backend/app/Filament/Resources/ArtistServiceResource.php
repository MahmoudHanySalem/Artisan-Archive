<?php

namespace App\Filament\Resources;

use App\Filament\Resources\ArtistServiceResource\Pages;
use App\Models\ArtistService;
use Filament\Forms\Components\Placeholder;
use Filament\Schemas\Components\Section;
use Filament\Forms\Components\Select;
use Filament\Forms\Components\Textarea;
use Filament\Forms\Components\TextInput;
use Filament\Resources\Resource;
use Filament\Schemas\Schema;
use Filament\Tables;
use Filament\Actions\Action;
use Filament\Tables\Table;
use Filament\Notifications\Notification;

class ArtistServiceResource extends Resource
{
    protected static ?string $model = ArtistService::class;
    protected static string|\BackedEnum|null $navigationIcon = 'heroicon-o-briefcase';
    protected static string|\UnitEnum|null $navigationGroup = 'Marketplace';
    protected static ?string $label = 'Service';
    protected static ?int $navigationSort = 4;

    public static function form(Schema $schema): Schema
    {
        return $schema->components([
            Section::make('Service Details')->schema([
                TextInput::make('title')->required()->maxLength(255),
                Select::make('artist_id')
                    ->relationship('artist', 'name')
                    ->searchable()
                    ->preload()
                    ->required()
                    ->disabled(fn (string $operation): bool => $operation === 'edit'),
                Textarea::make('description')->rows(4)->required(),
                Select::make('category_id')
                    ->relationship('category', 'slug')
                    ->searchable()
                    ->preload(),
                Select::make('status')
                    ->options([
                        'active' => 'Active',
                        'paused' => 'Paused',
                    ])
                    ->required(),
            ])->columns(2),

            Section::make('Pricing & Delivery')->schema([
                TextInput::make('price_min')
                    ->label('Min Price (EGP)')
                    ->numeric()
                    ->required()
                    ->minValue(1),
                TextInput::make('price_max')
                    ->label('Max Price (EGP)')
                    ->numeric()
                    ->minValue(1),
                TextInput::make('delivery_days')
                    ->label('Delivery Days')
                    ->numeric()
                    ->required()
                    ->minValue(1)
                    ->maxValue(365),
                TextInput::make('revision_limit')
                    ->label('Revisions Included')
                    ->numeric()
                    ->minValue(0)
                    ->maxValue(10)
                    ->default(1),
            ])->columns(2),

            Section::make('Statistics')->schema([
                Placeholder::make('total_orders_display')
                    ->label('Total Orders')
                    ->content(fn (?ArtistService $record): string => (string) ($record?->total_orders ?? 0)),
                Placeholder::make('created_display')
                    ->label('Created At')
                    ->content(fn (?ArtistService $record): string => $record?->created_at?->format('M d, Y H:i') ?? '—'),
            ])->columns(2)->visibleOn('edit'),
        ]);
    }

    public static function table(Table $table): Table
    {
        return $table
            ->columns([
                Tables\Columns\TextColumn::make('id')->label('#')->sortable(),
                Tables\Columns\TextColumn::make('title')->searchable()->limit(40),
                Tables\Columns\TextColumn::make('artist.name')->label('Artist')->searchable(),
                Tables\Columns\TextColumn::make('category.slug')->label('Category'),
                Tables\Columns\TextColumn::make('price_min')
                    ->label('Min Price')
                    ->money('EGP')
                    ->sortable(),
                Tables\Columns\TextColumn::make('delivery_days')
                    ->label('Delivery')
                    ->formatStateUsing(fn (int $state): string => "{$state}d"),
                Tables\Columns\TextColumn::make('status')->badge()
                    ->color(fn (string $state): string => match ($state) {
                        'active' => 'success',
                        'paused' => 'warning',
                        default  => 'gray',
                    }),
                Tables\Columns\TextColumn::make('total_orders')->label('Orders')->sortable(),
                Tables\Columns\TextColumn::make('created_at')->dateTime('M d, Y')->sortable(),
            ])
            ->defaultSort('created_at', 'desc')
            ->filters([
                Tables\Filters\SelectFilter::make('status')
                    ->options([
                        'active' => 'Active',
                        'paused' => 'Paused',
                    ]),
                Tables\Filters\SelectFilter::make('artist_id')
                    ->relationship('artist', 'name')
                    ->label('Artist')
                    ->searchable()
                    ->preload(),
            ])
            ->actions([
                Action::make('toggleStatus')
                    ->label(fn (ArtistService $record): string => $record->status === 'active' ? 'Pause' : 'Activate')
                    ->icon(fn (ArtistService $record): string => $record->status === 'active' ? 'heroicon-o-pause' : 'heroicon-o-check-circle')
                    ->color(fn (ArtistService $record): string => $record->status === 'active' ? 'warning' : 'success')
                    ->requiresConfirmation()
                    ->action(function (ArtistService $record) {
                        $newStatus = $record->status === 'active' ? 'paused' : 'active';
                        $record->update(['status' => $newStatus]);

                        Notification::make()
                            ->title("Service " . ucfirst($newStatus))
                            ->success()
                            ->send();
                    }),
                \Filament\Actions\EditAction::make(),
            ])
            ->bulkActions([]);
    }

    public static function getPages(): array
    {
        return [
            'index'  => Pages\ListArtistServices::route('/'),
            'create' => Pages\CreateArtistService::route('/create'),
            'edit'   => Pages\EditArtistService::route('/{record}/edit'),
        ];
    }
}
