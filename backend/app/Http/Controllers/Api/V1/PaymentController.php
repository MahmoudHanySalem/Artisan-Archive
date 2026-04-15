<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Requests\Payment\CapturePayPalOrderRequest;
use App\Http\Requests\Payment\CreatePayPalOrderRequest;
use App\Http\Requests\Payment\CreateStripeIntentRequest;
use App\Models\Order;
use App\Models\Wallet;
use App\Services\WalletService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Stripe\Stripe;
use Stripe\PaymentIntent;
use Stripe\Webhook;
use Stripe\Exception\SignatureVerificationException;

class PaymentController extends ApiController
{
    public function __construct(private WalletService $walletService) {}

    // ── Stripe ────────────────────────────────────────────────────────────────

    public function createStripeIntent(CreateStripeIntentRequest $request): JsonResponse
    {
        $data = $request->validated();

        Stripe::setApiKey(config('services.stripe.secret'));
        Stripe::setVerifySslCerts(false); // disable SSL verification for local Windows dev

        $intent = PaymentIntent::create([
            'amount'   => (int) ($data['amount'] * 100), // Stripe uses piastres (cents)
            'currency' => strtolower($data['currency'] ?? 'egp'),
            'metadata' => ['user_id' => $request->user()->id],
        ]);

        return $this->success([
            'client_secret'      => $intent->client_secret,
            'payment_intent_id'  => $intent->id,
        ]);
    }

    public function stripeWebhook(Request $request): JsonResponse
    {
        $payload   = $request->getContent();
        $sigHeader = $request->header('Stripe-Signature');
        $secret    = config('services.stripe.webhook_secret');

        // Verify signature if webhook secret is configured
        if ($secret) {
            try {
                Webhook::constructEvent($payload, $sigHeader, $secret);
            } catch (SignatureVerificationException $e) {
                Log::warning('Stripe webhook signature verification failed.', ['error' => $e->getMessage()]);
                return $this->error('Invalid signature.', 400);
            }
        }

        $event = json_decode($payload, true);
        $type  = $event['type'] ?? null;

        if ($type === 'payment_intent.succeeded') {
            $paymentIntentId = $event['data']['object']['id'] ?? null;

            if ($paymentIntentId) {
                $order = Order::where('stripe_payment_intent_id', $paymentIntentId)->first();

                if ($order && $order->payment_status !== 'paid') {
                    $order->update(['payment_status' => 'paid']);

                    // Hold funds in artist wallets (escrow)
                    foreach ($order->items as $item) {
                        $artistWallet = Wallet::firstOrCreate(
                            ['artist_id' => $item->artist_id],
                            ['available_balance' => 0, 'pending_balance' => 0, 'total_earned' => 0]
                        );
                        $this->walletService->hold(
                            $artistWallet,
                            $item->subtotal_egp,
                            Order::class,
                            $order->id,
                            "Stripe payment confirmed for order #{$order->order_number}"
                        );
                    }

                    Log::info("Stripe webhook: order #{$order->order_number} payment confirmed.");
                }
            }
        }

        if ($type === 'payment_intent.payment_failed') {
            $paymentIntentId = $event['data']['object']['id'] ?? null;

            if ($paymentIntentId) {
                $order = Order::where('stripe_payment_intent_id', $paymentIntentId)->first();
                if ($order) {
                    $order->update(['payment_status' => 'failed']);
                    Log::info("Stripe webhook: order #{$order->order_number} payment failed.");
                }
            }
        }

        return $this->success(null, 'Webhook processed.');
    }

    // ── PayPal ────────────────────────────────────────────────────────────────

    public function createPayPalOrder(CreatePayPalOrderRequest $request): JsonResponse
    {
        $data = $request->validated();

        $token   = $this->getPayPalAccessToken();
        $baseUrl = $this->paypalBaseUrl();

        $response = Http::withoutVerifying()->withToken($token)
            ->post("{$baseUrl}/v2/checkout/orders", [
                'intent'         => 'CAPTURE',
                'purchase_units' => [[
                    'amount' => [
                        'currency_code' => 'USD',
                        'value'         => number_format($data['amount'] / 50, 2, '.', ''), // rough EGP→USD for demo
                    ],
                ]],
            ]);

        if (! $response->successful()) {
            return $this->error('Failed to create PayPal order. Please try again.', 502);
        }

        return $this->success([
            'order_id'    => $response->json('id'),
            'approve_url' => collect($response->json('links'))
                ->firstWhere('rel', 'approve')['href'] ?? null,
        ]);
    }

    public function capturePayPalOrder(CapturePayPalOrderRequest $request): JsonResponse
    {
        $data = $request->validated();

        $token   = $this->getPayPalAccessToken();
        $baseUrl = $this->paypalBaseUrl();

        $response = Http::withoutVerifying()->withToken($token)
            ->post("{$baseUrl}/v2/checkout/orders/{$data['order_id']}/capture");

        if (! $response->successful()) {
            return $this->error('PayPal capture failed.', 502);
        }

        $captureStatus = $response->json('status');

        // Update the platform order if provided
        if ($captureStatus === 'COMPLETED' && ! empty($data['platform_order_id'])) {
            $order = Order::find($data['platform_order_id']);
            if ($order && $order->payment_status !== 'paid') {
                $order->update(['payment_status' => 'paid']);

                // Hold funds in artist wallets (escrow)
                foreach ($order->items as $item) {
                    $artistWallet = Wallet::firstOrCreate(
                        ['artist_id' => $item->artist_id],
                        ['available_balance' => 0, 'pending_balance' => 0, 'total_earned' => 0]
                    );
                    $this->walletService->hold(
                        $artistWallet,
                        $item->subtotal_egp,
                        Order::class,
                        $order->id,
                        "PayPal payment confirmed for order #{$order->order_number}"
                    );
                }
            }
        }

        return $this->success([
            'status'   => $captureStatus,
            'order_id' => $response->json('id'),
        ], 'Payment captured.');
    }

    // ── PayPal Helpers ────────────────────────────────────────────────────────

    private function getPayPalAccessToken(): string
    {
        $config   = config('services.paypal');
        $baseUrl  = $this->paypalBaseUrl();
        $clientId = $config['sandbox_client_id'];
        $secret   = $config['sandbox_client_secret'];

        $response = Http::withoutVerifying()->withBasicAuth($clientId, $secret)
            ->asForm()
            ->post("{$baseUrl}/v1/oauth2/token", ['grant_type' => 'client_credentials']);

        return $response->json('access_token');
    }

    private function paypalBaseUrl(): string
    {
        return config('services.paypal.mode') === 'sandbox'
            ? 'https://api-m.sandbox.paypal.com'
            : 'https://api-m.paypal.com';
    }
}
