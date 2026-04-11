<?php

namespace App\Filament\Resources\CommissionResource\RelationManagers;

use Filament\Resources\RelationManagers\RelationManager;
use Filament\Tables;
use Filament\Tables\Table;

class NegotiationsRelationManager extends RelationManager
{
    protected static string $relationship = 'negotiations';
    protected static ?string $title = 'Negotiation History';

    public function table(Table $table): Table
    {
        return $table
            ->columns([
                Tables\Columns\TextColumn::make('sender.name')->label('From'),
                Tables\Columns\TextColumn::make('type')
                    ->badge()
                    ->color(fn (string $state): string => match ($state) {
                        'price_offer'    => 'info',
                        'deadline_offer' => 'warning',
                        'accept'         => 'success',
                        'decline'        => 'danger',
                        'message'        => 'gray',
                        default          => 'gray',
                    }),
                Tables\Columns\TextColumn::make('price_offer')
                    ->money('EGP')
                    ->placeholder('—'),
                Tables\Columns\TextColumn::make('deadline_offer')
                    ->date('M d, Y')
                    ->placeholder('—'),
                Tables\Columns\TextColumn::make('message')->limit(60),
                Tables\Columns\TextColumn::make('created_at')->dateTime('M d, H:i')->sortable(),
            ])
            ->defaultSort('created_at', 'asc')
            ->paginated(false);
    }
}
