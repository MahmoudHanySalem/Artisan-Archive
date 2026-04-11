<?php

namespace App\Filament\Resources\OrderResource\RelationManagers;

use Filament\Resources\RelationManagers\RelationManager;
use Filament\Schemas\Schema;
use Filament\Tables;
use Filament\Tables\Table;

class ItemsRelationManager extends RelationManager
{
    protected static string $relationship = 'items';
    protected static ?string $title = 'Order Items';

    public function table(Table $table): Table
    {
        return $table
            ->columns([
                Tables\Columns\TextColumn::make('product.title')
                    ->label('Product')
                    ->limit(40)
                    ->searchable(),
                Tables\Columns\TextColumn::make('artist.name')
                    ->label('Artist'),
                Tables\Columns\TextColumn::make('quantity')
                    ->alignCenter(),
                Tables\Columns\TextColumn::make('unit_price_egp')
                    ->label('Unit Price')
                    ->money('EGP'),
                Tables\Columns\TextColumn::make('subtotal_egp')
                    ->label('Subtotal')
                    ->money('EGP'),
            ])
            ->paginated(false);
    }
}
