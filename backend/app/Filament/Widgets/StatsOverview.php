<?php

namespace App\Filament\Widgets;

use App\Models\CommissionRequest;
use App\Models\Order;
use App\Models\Product;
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

        $lastMonthRevenue = Order::where('payment_status', 'paid')
            ->whereMonth('created_at', now()->subMonth()->month)
            ->whereYear('created_at', now()->subMonth()->year)
            ->sum('total_egp');

        $revenueChange = $lastMonthRevenue > 0
            ? round((($monthRevenue - $lastMonthRevenue) / $lastMonthRevenue) * 100, 1)
            : null;

        $totalProducts = Product::where('status', 'active')->count();
        $pendingWithdrawals = WithdrawalRequest::where('status', 'pending');
        $openRefunds = RefundRequest::whereIn('status', ['open', 'admin_review'])->count();

        return [
            Stat::make('Orders Today', $todayOrders)
                ->description("{$monthOrders} this month")
                ->descriptionIcon('heroicon-m-shopping-bag')
                ->color('success'),

            Stat::make('Revenue This Month', number_format($monthRevenue, 2) . ' EGP')
                ->description($revenueChange !== null
                    ? ($revenueChange >= 0 ? "+{$revenueChange}%" : "{$revenueChange}%") . ' vs last month'
                    : 'Paid orders only'
                )
                ->descriptionIcon($revenueChange !== null && $revenueChange >= 0
                    ? 'heroicon-m-arrow-trending-up'
                    : 'heroicon-m-arrow-trending-down'
                )
                ->color($revenueChange !== null && $revenueChange >= 0 ? 'success' : 'danger'),

            Stat::make('Active Products', $totalProducts)
                ->description('Across all artists')
                ->descriptionIcon('heroicon-m-shopping-bag')
                ->color('info'),

            Stat::make('Active Artists', User::where('role', 'artist')->where('is_active', true)->count())
                ->description('Total buyers: ' . User::where('role', 'buyer')->count())
                ->descriptionIcon('heroicon-m-users')
                ->color('info'),

            Stat::make('Pending Withdrawals', $pendingWithdrawals->count())
                ->description(number_format($pendingWithdrawals->sum('amount'), 2) . ' EGP total')
                ->descriptionIcon('heroicon-m-banknotes')
                ->color($pendingWithdrawals->count() > 0 ? 'warning' : 'success'),

            Stat::make('Open Refunds', $openRefunds)
                ->description($openRefunds > 0 ? 'Needs attention' : 'All clear')
                ->descriptionIcon('heroicon-m-arrow-uturn-left')
                ->color($openRefunds > 0 ? 'danger' : 'success'),

            Stat::make('Disputed Commissions', CommissionRequest::where('status', 'disputed')->count())
                ->description('Active: ' . CommissionRequest::whereIn('status', ['pending', 'negotiating', 'accepted'])->count())
                ->descriptionIcon('heroicon-m-clipboard-document-list')
                ->color('primary'),
        ];
    }
}
