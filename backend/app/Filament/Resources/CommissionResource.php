<?php

namespace App\Filament\Resources;

use App\Filament\Resources\CommissionResource\Pages;
use App\Models\CommissionRequest;
use Filament\Actions\EditAction;
use Filament\Forms\Components\Select;
use Filament\Forms\Components\Textarea;
use Filament\Forms\Components\TextInput;
use Filament\Resources\Resource;
use Filament\Schemas\Schema;
use Filament\Tables;
use Filament\Tables\Table;

class CommissionResource extends Resource
{
    protected static ?string $model = CommissionRequest::class;
    protected static string|\BackedEnum|null $navigationIcon = 'heroicon-o-paint-brush';
    protected static string|\UnitEnum|null $navigationGroup = 'Marketplace';
    protected static ?string $label = 'Commission';

    public static function form(Schema $schema): Schema
    {
        return $schema->components([
            TextInput::make('title')->disabled(),
            TextInput::make('buyer.name')->disabled()->label('Buyer'),
            TextInput::make('artist.name')->disabled()->label('Artist'),
            TextInput::make('budget_min')->disabled()->prefix('EGP'),
            TextInput::make('budget_max')->disabled()->prefix('EGP'),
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
            Textarea::make('description')->disabled()->rows(4),
        ]);
    }

    public static function table(Table $table): Table
    {
        return $table
            ->columns([
                Tables\Columns\TextColumn::make('id')->sortable(),
                Tables\Columns\TextColumn::make('title')->searchable()->limit(40),
                Tables\Columns\TextColumn::make('buyer.name')->searchable(),
                Tables\Columns\TextColumn::make('artist.name')->searchable(),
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
                Tables\Columns\TextColumn::make('created_at')->dateTime()->sortable(),
            ])
            ->filters([
                Tables\Filters\SelectFilter::make('status')
                    ->options([
                        'pending' => 'Pending', 'negotiating' => 'Negotiating',
                        'accepted' => 'Accepted', 'declined' => 'Declined',
                        'delivered' => 'Delivered', 'completed' => 'Completed', 'disputed' => 'Disputed',
                    ]),
            ])
            ->actions([EditAction::make()]);
    }

    public static function getPages(): array
    {
        return [
            'index' => Pages\ListCommissions::route('/'),
            'edit'  => Pages\EditCommission::route('/{record}/edit'),
        ];
    }
}
