<?php

namespace App\Filament\Widgets;

use App\Models\Order;
use Filament\Widgets\ChartWidget;
use Illuminate\Support\Carbon;

class RevenueChart extends ChartWidget
{
    protected static ?int $sort = 1;
    protected int|string|array $columnSpan = 'full';

    public function getHeading(): string
    {
        return 'Revenue — Last 30 Days';
    }

    protected function getData(): array
    {
        $days = collect(range(29, 0))->map(fn ($i) => Carbon::today()->subDays($i));

        $revenue = Order::where('payment_status', 'paid')
            ->where('created_at', '>=', $days->first()->startOfDay())
            ->selectRaw('DATE(created_at) as date, SUM(total_egp) as total')
            ->groupBy('date')
            ->pluck('total', 'date')
            ->toArray();

        $orderCounts = Order::where('created_at', '>=', $days->first()->startOfDay())
            ->selectRaw('DATE(created_at) as date, COUNT(*) as count')
            ->groupBy('date')
            ->pluck('count', 'date')
            ->toArray();

        return [
            'datasets' => [
                [
                    'label'           => 'Revenue (EGP)',
                    'data'            => $days->map(fn ($day) => (float) ($revenue[$day->format('Y-m-d')] ?? 0))->toArray(),
                    'borderColor'     => '#10b981',
                    'backgroundColor' => 'rgba(16, 185, 129, 0.1)',
                    'fill'            => true,
                ],
                [
                    'label'           => 'Orders',
                    'data'            => $days->map(fn ($day) => (int) ($orderCounts[$day->format('Y-m-d')] ?? 0))->toArray(),
                    'borderColor'     => '#6366f1',
                    'backgroundColor' => 'rgba(99, 102, 241, 0.1)',
                    'fill'            => true,
                ],
            ],
            'labels' => $days->map(fn ($day) => $day->format('M d'))->toArray(),
        ];
    }

    protected function getType(): string
    {
        return 'line';
    }
}
