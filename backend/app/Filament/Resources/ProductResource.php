<?php

namespace App\Filament\Resources;

use App\Filament\Resources\ProductResource\Pages;
use App\Filament\Resources\ProductResource\RelationManagers\ImagesRelationManager;
use App\Filament\Resources\ProductResource\RelationManagers\ReviewsRelationManager;
use App\Models\Product;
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
use App\Services\NotificationService;

class ProductResource extends Resource
{
    protected static ?string $model = Product::class;
    protected static string|\BackedEnum|null $navigationIcon = 'heroicon-o-shopping-bag';
    protected static string|\UnitEnum|null $navigationGroup = 'Marketplace';
    protected static ?int $navigationSort = 2;

    public static function form(Schema $schema): Schema
    {
        return $schema->components([
            Section::make('Product Details')->schema([
                TextInput::make('title')->required()->maxLength(255),
                Select::make('artist_id')
                    ->relationship('artist', 'name')
                    ->searchable()
                    ->preload()
                    ->required()
                    ->disabled(fn (string $operation): bool => $operation === 'edit'),
                Textarea::make('description')->rows(4)->maxLength(5000),
                TextInput::make('price')->numeric()->prefix('EGP')->required()->minValue(0.01),
                TextInput::make('stock')->numeric()->required()->minValue(0),
                Select::make('status')
                    ->options([
                        'draft'        => 'Draft',
                        'active'       => 'Active',
                        'out_of_stock' => 'Out of Stock',
                        'archived'     => 'Archived',
                    ])
                    ->required(),
                Select::make('category_id')
                    ->relationship('category', 'slug')
                    ->searchable()
                    ->preload(),
            ])->columns(2),

            Section::make('Statistics')->schema([
                Placeholder::make('average_rating_display')
                    ->label('Average Rating')
                    ->content(fn (?Product $record): string => $record ? ($record->average_rating . ' / 5 (' . $record->total_reviews . ' reviews)') : '—'),
                Placeholder::make('sales_count_display')
                    ->label('Total Sales')
                    ->content(fn (?Product $record): string => (string) ($record?->sales_count ?? 0)),
                Placeholder::make('created_display')
                    ->label('Created At')
                    ->content(fn (?Product $record): string => $record?->created_at?->format('M d, Y H:i') ?? '—'),
            ])->columns(3)->visibleOn('edit'),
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
                Tables\Columns\TextColumn::make('price')->money('EGP')->sortable(),
                Tables\Columns\TextColumn::make('stock')->sortable()
                    ->color(fn (int $state): string => $state === 0 ? 'danger' : ($state <= 5 ? 'warning' : 'success')),
                Tables\Columns\TextColumn::make('status')->badge()
                    ->color(fn (string $state): string => match ($state) {
                        'active'       => 'success',
                        'draft'        => 'warning',
                        'archived'     => 'danger',
                        'out_of_stock' => 'gray',
                        default        => 'gray',
                    }),
                Tables\Columns\TextColumn::make('average_rating')
                    ->label('Rating')
                    ->formatStateUsing(fn ($state, Product $record): string => $state > 0 ? "{$state} ({$record->total_reviews})" : '—')
                    ->sortable(),
                Tables\Columns\TextColumn::make('created_at')->dateTime('M d, Y')->sortable(),
            ])
            ->defaultSort('created_at', 'desc')
            ->filters([
                Tables\Filters\SelectFilter::make('status')
                    ->options([
                        'draft'        => 'Draft',
                        'active'       => 'Active',
                        'out_of_stock' => 'Out of Stock',
                        'archived'     => 'Archived',
                    ]),
                Tables\Filters\SelectFilter::make('artist_id')
                    ->relationship('artist', 'name')
                    ->label('Artist')
                    ->searchable()
                    ->preload(),
            ])
            ->actions([
                Action::make('toggleStatus')
                    ->label(fn (Product $record): string => $record->status === 'active' ? 'Archive' : 'Activate')
                    ->icon(fn (Product $record): string => $record->status === 'active' ? 'heroicon-o-archive-box' : 'heroicon-o-check-circle')
                    ->color(fn (Product $record): string => $record->status === 'active' ? 'danger' : 'success')
                    ->requiresConfirmation()
                    ->action(function (Product $record) {
                        $newStatus = $record->status === 'active' ? 'archived' : 'active';
                        $record->update(['status' => $newStatus]);

                        if ($record->artist) {
                            app(NotificationService::class)->send(
                                $record->artist,
                                'product_status_changed',
                                [
                                    'title' => 'Product ' . ucfirst($newStatus),
                                    'body'  => "Your product \"{$record->title}\" has been {$newStatus} by an administrator.",
                                ]
                            );
                        }

                        Notification::make()
                            ->title("Product {$newStatus}")
                            ->success()
                            ->send();
                    }),
                \Filament\Actions\EditAction::make(),
            ])
            ->bulkActions([]);
    }

    public static function getRelations(): array
    {
        return [
            ImagesRelationManager::class,
            ReviewsRelationManager::class,
        ];
    }

    public static function getPages(): array
    {
        return [
            'index'  => Pages\ListProducts::route('/'),
            'create' => Pages\CreateProduct::route('/create'),
            'edit'   => Pages\EditProduct::route('/{record}/edit'),
        ];
    }
}
