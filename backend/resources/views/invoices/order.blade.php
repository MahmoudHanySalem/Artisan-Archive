<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>Invoice {{ $order->order_number }}</title>
<style>
    * { box-sizing: border-box; }
    body {
        font-family: DejaVu Sans, sans-serif;
        color: #1e1b19;
        font-size: 12px;
        margin: 0;
        padding: 32px;
        background: #ffffff;
    }
    .brand {
        font-family: DejaVu Sans, sans-serif;
        font-weight: bold;
        font-size: 22px;
        color: #9b3f25;
        letter-spacing: 1px;
    }
    .muted { color: #56423d; }
    .label-caps {
        text-transform: uppercase;
        letter-spacing: 1.2px;
        font-size: 10px;
        font-weight: bold;
        color: #56423d;
    }
    .row { width: 100%; }
    .row td { vertical-align: top; }
    .section { margin-top: 24px; }
    h1 {
        font-size: 20px;
        margin: 0 0 4px;
        color: #1e1b19;
    }
    h2 {
        font-size: 13px;
        margin: 0 0 8px;
        text-transform: uppercase;
        letter-spacing: 1.2px;
        color: #1e1b19;
    }
    .card {
        border: 1px solid #e7d6cf;
        border-radius: 6px;
        padding: 16px;
        background: #fffaf7;
    }
    table.items {
        width: 100%;
        border-collapse: collapse;
        margin-top: 8px;
    }
    table.items thead th {
        background: #fbf2ee;
        color: #56423d;
        text-align: left;
        padding: 10px;
        font-size: 10px;
        letter-spacing: 1.1px;
        text-transform: uppercase;
        border-bottom: 1px solid #e7d6cf;
    }
    table.items tbody td {
        padding: 10px;
        border-bottom: 1px solid #f2e4dd;
    }
    table.items tbody td.num { text-align: right; }
    .totals {
        width: 45%;
        float: right;
        margin-top: 16px;
    }
    .totals td {
        padding: 6px 0;
    }
    .totals .label { color: #56423d; }
    .totals .value { text-align: right; font-weight: bold; color: #1e1b19; }
    .totals .grand td {
        border-top: 1px solid #e7d6cf;
        padding-top: 10px;
        font-size: 14px;
        color: #9b3f25;
    }
    .status-pill {
        display: inline-block;
        padding: 3px 10px;
        border-radius: 999px;
        font-size: 10px;
        font-weight: bold;
        letter-spacing: 1px;
        text-transform: uppercase;
        background: #fbf2ee;
        color: #9b3f25;
    }
    .footer-note {
        margin-top: 40px;
        text-align: center;
        color: #8a726c;
        font-size: 10px;
        letter-spacing: 0.5px;
    }
    .clearfix:after { content: ""; display: table; clear: both; }
</style>
</head>
<body>

<table class="row">
    <tr>
        <td>
            <div class="brand">THE ARTISANAL ARCHIVE</div>
            <div class="muted" style="margin-top: 4px;">Handcrafted Heritage · Cairo, Egypt</div>
        </td>
        <td style="text-align: right;">
            <h1>INVOICE</h1>
            <div class="muted">{{ $order->order_number }}</div>
            <div class="muted" style="margin-top: 4px;">
                {{ \Carbon\Carbon::parse($order->created_at)->format('F j, Y') }}
            </div>
            <div style="margin-top: 8px;">
                <span class="status-pill">{{ strtoupper($order->status) }}</span>
            </div>
        </td>
    </tr>
</table>

<table class="row section" style="margin-top: 32px;">
    <tr>
        <td style="width: 50%; padding-right: 12px;">
            <div class="card">
                <h2>Billed To</h2>
                @if(!empty($address['name']))
                    <div style="font-weight: bold;">{{ $address['name'] }}</div>
                @endif
                @if(!empty($address['address']))
                    <div class="muted">{{ $address['address'] }}</div>
                @endif
                @if(!empty($address['city']) || !empty($address['governorate']))
                    <div class="muted">
                        {{ trim(($address['city'] ?? '').(!empty($address['city']) && !empty($address['governorate']) ? ', ' : '').($address['governorate'] ?? '')) }}
                    </div>
                @endif
                @if(!empty($address['phone']))
                    <div class="muted" style="direction: ltr;">{{ $address['phone'] }}</div>
                @endif
            </div>
        </td>
        <td style="width: 50%; padding-left: 12px;">
            <div class="card">
                <h2>Payment</h2>
                <div><span class="label-caps">Method</span> &nbsp; {{ $paymentLabel }}</div>
                <div style="margin-top: 4px;"><span class="label-caps">Status</span> &nbsp; {{ ucfirst($order->payment_status) }}</div>
                <div style="margin-top: 4px;"><span class="label-caps">Currency</span> &nbsp; EGP</div>
            </div>
        </td>
    </tr>
</table>

<div class="section">
    <h2>Items</h2>
    <table class="items">
        <thead>
            <tr>
                <th style="width: 55%;">Product</th>
                <th style="width: 10%; text-align: right;">Qty</th>
                <th style="width: 17.5%; text-align: right;">Unit Price</th>
                <th style="width: 17.5%; text-align: right;">Subtotal</th>
            </tr>
        </thead>
        <tbody>
            @foreach($order->items as $item)
                <tr>
                    <td>
                        <div style="font-weight: bold;">{{ $item->product?->title ?? ('#'.$item->id) }}</div>
                        @if($item->artist)
                            <div class="muted" style="font-size: 10px; margin-top: 2px;">
                                By {{ $item->artist->name }}
                            </div>
                        @endif
                    </td>
                    <td class="num">{{ number_format((int) $item->quantity) }}</td>
                    <td class="num">{{ number_format((float) $item->unit_price_egp, 2) }} EGP</td>
                    <td class="num">{{ number_format((float) $item->subtotal_egp, 2) }} EGP</td>
                </tr>
            @endforeach
        </tbody>
    </table>
</div>

<div class="clearfix">
    <table class="totals">
        <tr>
            <td class="label">Subtotal</td>
            <td class="value">{{ number_format($subtotal, 2) }} EGP</td>
        </tr>
        <tr>
            <td class="label">Shipping Fee</td>
            <td class="value">{{ number_format($shippingFee, 2) }} EGP</td>
        </tr>
        @if($tax > 0)
        <tr>
            <td class="label">Artisanal Tax</td>
            <td class="value">{{ number_format($tax, 2) }} EGP</td>
        </tr>
        @endif
        <tr class="grand">
            <td class="label">Total</td>
            <td class="value">{{ number_format((float) $order->total_egp, 2) }} EGP</td>
        </tr>
    </table>
</div>

<div class="clearfix"></div>

<div class="footer-note">
    Thank you for supporting Egyptian artisans. This invoice was generated by The Artisanal Archive on
    {{ now()->format('F j, Y') }}.
</div>

</body>
</html>
