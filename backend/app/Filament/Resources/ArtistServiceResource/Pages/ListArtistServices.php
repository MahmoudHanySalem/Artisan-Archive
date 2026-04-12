<?php

namespace App\Filament\Resources\ArtistServiceResource\Pages;

use App\Filament\Resources\ArtistServiceResource;
use Filament\Actions;
use Filament\Resources\Pages\ListRecords;

class ListArtistServices extends ListRecords
{
    protected static string $resource = ArtistServiceResource::class;

    protected function getHeaderActions(): array
    {
        return [Actions\CreateAction::make()];
    }
}
