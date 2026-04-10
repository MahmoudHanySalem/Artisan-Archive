<?php

namespace App\Filament\Resources;

use App\Filament\Resources\RefundResource\Pages;
use App\Models\RefundRequest;
use Filament\Actions\EditAction;
use Filament\Forms\Components\Select;
use Filament\Forms\Components\Textarea;
use Filament\Forms\Components\TextInput;
use Filament\Resources\Resource;
use Filament\Schemas\Schema;
use Filament\Tables;
use Filament\Tables\Table;

class RefundResource extends Resource
{
    protected static ?string $model = RefundRequest::class;
    protected static string|\BackedEnum|null $navigationIcon = 'heroicon-o-arrow-uturn-left';
    protected static string|\UnitEnum|null $navigationGroup = 'Support';
    protected static ?string $label = 'Refund Request';

    public static function form(Schema $schema): Schema
    {
        return $schema->components([
            TextInput::make('buyer.name')->disabled()->label('Buyer'),
            Textarea::make('description')->disabled()->rows(4),
            Select::make('status')
                ->options(['open' => 'Open', 'admin_review' => 'Admin Review', 'approved' => 'Approved', 'rejected' => 'Rejected']),
            Textarea::make('admin_note')->rows(3)->label('Admin Note'),
        ]);
    }

    public static function table(Table $table): Table
    {
        return $table
            ->columns([
                Tables\Columns\TextColumn::make('id')->sortable(),
                Tables\Columns\TextColumn::make('buyer.name')->searchable(),
                Tables\Columns\TextColumn::make('reason_category'),
                Tables\Columns\TextColumn::make('status')->badge()
                    ->color(fn (string $state): string => match ($state) {
                        'open'         => 'warning',
                        'admin_review' => 'info',
                        'approved'     => 'success',
                        'rejected'     => 'danger',
                        default        => 'gray',
                    }),
                Tables\Columns\TextColumn::make('created_at')->dateTime()->sortable(),
            ])
            ->filters([
                Tables\Filters\SelectFilter::make('status')
                    ->options(['open' => 'Open', 'admin_review' => 'Admin Review', 'approved' => 'Approved', 'rejected' => 'Rejected']),
            ])
            ->actions([EditAction::make()]);
    }

    public static function getPages(): array
    {
        return [
            'index' => Pages\ListRefunds::route('/'),
            'edit'  => Pages\EditRefund::route('/{record}/edit'),
        ];
    }
}
