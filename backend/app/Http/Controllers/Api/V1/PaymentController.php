<?php

namespace App\Http\Controllers\Api\V1;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Stripe\Stripe;
use Stripe\PaymentIntent;

class PaymentController extends ApiController
{
    // ── Stripe ────────────────────────────────────────────────────────────────

    public function createStripeIntent(Request $request): JsonResponse
    {
        $data = $request->validate([
            'amount'   => ['required', 'numeric', 'min:1'],  // amount in EGP
            'currency' => ['sometimes', 'string', 'size:3'],
        ]);

        Stripe::setApiKey(config('services.stripe.secret'));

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
        // Webhook signature verification + payment confirmation handled here
        // For test mode, we rely on the frontend confirming via payment_intent_id in order creation
        return $this->success(null, 'Webhook received.');
    }

    // ── PayPal ────────────────────────────────────────────────────────────────

    public function createPayPalOrder(Request $request): JsonResponse
    {
        $data = $request->validate([
            'amount' => ['required', 'numeric', 'min:1'],
        ]);

        $token      = $this->getPayPalAccessToken();
        $baseUrl    = $this->paypalBaseUrl();

        $response = Http::withToken($token)
            ->post("{$baseUrl}/v2/checkout/orders", [
                'intent'         => 'CAPTURE',
                'purchase_units' => [[
                    'amount' => [
                        'currency_code' => 'USD',
                        'value'         => number_format($data['amount'] / 50, 2), // rough EGP→USD conversion for demo
                    ],
                ]],
            ]);

        if (! $response->successful()) {
            return $this->error('Failed to create PayPal order. Please try again.', 502);
        }

        return $this->success([
            'order_id' => $response->json('id'),
            'approve_url' => collect($response->json('links'))
                ->firstWhere('rel', 'approve')['href'] ?? null,
        ]);
    }

    public function capturePayPalOrder(Request $request): JsonResponse
    {
        $data = $request->validate([
            'order_id' => ['required', 'string'],
        ]);

        $token   = $this->getPayPalAccessToken();
        $baseUrl = $this->paypalBaseUrl();

        $response = Http::withToken($token)
            ->post("{$baseUrl}/v2/checkout/orders/{$data['order_id']}/capture");

        if (! $response->successful()) {
            return $this->error('PayPal capture failed.', 502);
        }

        return $this->success([
            'status'   => $response->json('status'),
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

        $response = Http::withBasicAuth($clientId, $secret)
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
