<?php

namespace App\Http\Controllers\Api\V1;

use App\Models\Category;
use Illuminate\Http\JsonResponse;

class CategoryController extends ApiController
{
    public function index(): JsonResponse
    {
        $categories = Category::where('is_active', true)
            ->whereNull('parent_id')
            ->with(['children' => fn ($q) => $q->where('is_active', true)])
            ->orderBy('sort_order')
            ->get()
            ->map(fn ($cat) => $this->categoryResource($cat, true));

        return $this->success($categories);
    }

    public function show(Category $category): JsonResponse
    {
        return $this->success($this->categoryResource($category->load('children'), true));
    }

    private function categoryResource(Category $category, bool $withChildren = false): array
    {
        $raw = $category->getRawOriginal('name');
        $nameObj = is_string($raw) ? json_decode($raw, true) : $raw;

        $data = [
            'id'         => $category->id,
            'name'       => $nameObj ?? ['ar' => '', 'en' => ''],
            'slug'       => $category->slug,
            'icon'       => $category->icon,
            'sort_order' => $category->sort_order,
        ];

        if ($withChildren && $category->relationLoaded('children')) {
            $data['children'] = $category->children->map(fn ($c) => $this->categoryResource($c));
        }

        return $data;
    }
}
