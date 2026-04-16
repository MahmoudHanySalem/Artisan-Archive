<?php

namespace App\Filament\Resources;

use App\Filament\Resources\ShippingRateResource\Pages;
use App\Models\ShippingRate;
use Filament\Forms\Components\TextInput;
use Filament\Forms\Components\Toggle;
use Filament\Resources\Resource;
use Filament\Schemas\Schema;
use Filament\Tables;
use Filament\Tables\Table;

class ShippingRateResource extends Resource
{
    protected static ?string $model = ShippingRate::class;
    protected static string|\BackedEnum|null $navigationIcon = 'heroicon-o-truck';
    protected static string|\UnitEnum|null $navigationGroup = 'Settings';
    protected static ?string $navigationLabel = 'Shipping Rates';

    public static function form(Schema $schema): Schema
    {
        return $schema->components([
            TextInput::make('governorate')
                ->required()
                ->maxLength(100)
                ->unique(ignoreRecord: true),
            TextInput::make('governorate_ar')
                ->label('Governorate (Arabic)')
                ->required()
                ->maxLength(100),
            TextInput::make('cost')
                ->required()
                ->numeric()
                ->prefix('EGP')
                ->minValue(0),
            TextInput::make('delivery_days_min')
                ->label('Min Delivery Days')
                ->required()
                ->integer()
                ->minValue(1),
            TextInput::make('delivery_days_max')
                ->label('Max Delivery Days')
                ->required()
                ->integer()
                ->minValue(1),
            Toggle::make('is_available')
                ->label('Available for delivery')
                ->default(true),
        ]);
    }

    public static function table(Table $table): Table
    {
        return $table
            ->columns([
                Tables\Columns\TextColumn::make('governorate')->searchable()->sortable(),
                Tables\Columns\TextColumn::make('governorate_ar')->label('Arabic Name'),
                Tables\Columns\TextColumn::make('cost')
                    ->money('EGP')
                    ->sortable(),
                Tables\Columns\TextColumn::make('delivery_days_min')
                    ->label('Min Days')
                    ->sortable(),
                Tables\Columns\TextColumn::make('delivery_days_max')
                    ->label('Max Days'),
                Tables\Columns\IconColumn::make('is_available')
                    ->label('Available')
                    ->boolean(),
            ])
            ->defaultSort('cost')
            ->actions([Tables\Actions\EditAction::make()])
            ->bulkActions([Tables\Actions\BulkActionGroup::make([Tables\Actions\DeleteBulkAction::make()])]);
    }

    public static function getPages(): array
    {
        return [
            'index'  => Pages\ListShippingRates::route('/'),
            'create' => Pages\CreateShippingRate::route('/create'),
            'edit'   => Pages\EditShippingRate::route('/{record}/edit'),
        ];
    }
}
