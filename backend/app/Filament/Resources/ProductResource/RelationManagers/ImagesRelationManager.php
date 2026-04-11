<?php

namespace App\Filament\Resources\ProductResource\RelationManagers;

use App\Helpers\ImageHelper;
use Filament\Forms\Components\FileUpload;
use Filament\Forms\Components\TextInput;
use Filament\Forms\Components\Toggle;
use Filament\Resources\RelationManagers\RelationManager;
use Filament\Schemas\Schema;
use Filament\Tables;
use Filament\Tables\Table;

class ImagesRelationManager extends RelationManager
{
    protected static string $relationship = 'images';
    protected static ?string $title = 'Product Images';

    public function table(Table $table): Table
    {
        return $table
            ->columns([
                Tables\Columns\TextColumn::make('id')->label('#'),
                Tables\Columns\ImageColumn::make('path')
                    ->label('Image')
                    ->getStateUsing(fn ($record): string => ImageHelper::url($record->path) ?? ''),
                Tables\Columns\TextColumn::make('order')->label('Order')->sortable(),
                Tables\Columns\IconColumn::make('is_primary')->boolean()->label('Primary'),
            ])
            ->defaultSort('order')
            ->actions([
                \Filament\Actions\DeleteAction::make(),
            ])
            ->paginated(false);
    }
}
