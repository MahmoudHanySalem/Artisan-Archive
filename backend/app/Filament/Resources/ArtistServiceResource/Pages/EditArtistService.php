<?php

namespace App\Filament\Resources\ArtistServiceResource\Pages;

use App\Filament\Resources\ArtistServiceResource;
use Filament\Actions;
use Filament\Resources\Pages\EditRecord;

class EditArtistService extends EditRecord
{
    protected static string $resource = ArtistServiceResource::class;

    protected function getHeaderActions(): array
    {
        return [Actions\DeleteAction::make()];
    }
}
