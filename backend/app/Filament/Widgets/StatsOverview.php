<?php

namespace App\Filament\Widgets;

use App\Models\CommissionRequest;
use App\Models\Order;
use App\Models\RefundRequest;
use App\Models\User;
use App\Models\WithdrawalRequest;
use Filament\Widgets\StatsOverviewWidget;
use Filament\Widgets\StatsOverviewWidget\Stat;

class StatsOverview extends StatsOverviewWidget
{
    protected static ?int $sort = 0;

    protected function getStats(): array
    {
        $todayOrders = Order::whereDate('created_at', today())->count();
        $monthOrders = Order::whereMonth('created_at', now()->month)
            ->whereYear('created_at', now()->year)
            ->count();

        $monthRevenue = Order::where('payment_status', 'paid')
            ->whereMonth('created_at', now()->month)
            ->whereYear('created_at', now()->year)
            ->sum('total_egp');

        return [
            Stat::make('Orders Today', $todayOrders)
                ->description("{$monthOrders} this month")
                ->descriptionIcon('heroicon-m-shopping-bag')
                ->color('success'),

            Stat::make('Revenue This Month', number_format($monthRevenue, 2) . ' EGP')
                ->description('Paid orders only')
                ->descriptionIcon('heroicon-m-currency-dollar')
                ->color('success'),

            Stat::make('Active Artists', User::where('role', 'artist')->where('is_active', true)->count())
                ->description('Total: ' . User::where('role', 'artist')->count())
                ->descriptionIcon('heroicon-m-paint-brush')
                ->color('info'),

            Stat::make('Total Buyers', User::where('role', 'buyer')->count())
                ->descriptionIcon('heroicon-m-users')
                ->color('info'),

            Stat::make('Pending Withdrawals', WithdrawalRequest::where('status', 'pending')->count())
                ->description(number_format(WithdrawalRequest::where('status', 'pending')->sum('amount'), 2) . ' EGP')
                ->descriptionIcon('heroicon-m-banknotes')
                ->color('warning'),

            Stat::make('Open Refunds', RefundRequest::whereIn('status', ['open', 'admin_review'])->count())
                ->descriptionIcon('heroicon-m-arrow-uturn-left')
                ->color('danger'),

            Stat::make('Active Commissions', CommissionRequest::whereIn('status', ['pending', 'negotiating', 'accepted', 'in_progress'])->count())
                ->descriptionIcon('heroicon-m-clipboard-document-list')
                ->color('primary'),
        ];
    }
}
