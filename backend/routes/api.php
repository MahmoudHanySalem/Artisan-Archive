<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\GoogleOAuthController;
use App\Http\Controllers\Api\V1\CategoryController;
use App\Http\Controllers\Api\V1\ProductController;
use App\Http\Controllers\Api\V1\CartController;
use App\Http\Controllers\Api\V1\OrderController;
use App\Http\Controllers\Api\V1\ProductReviewController;
use App\Http\Controllers\Api\V1\CommissionController;
use App\Http\Controllers\Api\V1\ConversationController;
use App\Http\Controllers\Api\V1\MessageController;
use App\Http\Controllers\Api\V1\WalletController;
use App\Http\Controllers\Api\V1\PaymentController;
use App\Http\Controllers\Api\V1\RefundController;
use App\Http\Controllers\Api\V1\ChatbotController;
use App\Http\Controllers\Api\V1\NotificationController;
use App\Http\Controllers\Api\V1\ArtistProfileController;
use App\Http\Controllers\Api\V1\EmailVerificationController;
use App\Http\Controllers\Api\V1\PasswordResetController;
use App\Http\Controllers\Api\V1\UserProfileController;
use App\Http\Controllers\Api\V1\ArtistServiceController;
use App\Http\Controllers\Api\V1\ShippingController;
use App\Http\Controllers\Api\V1\StubController;
use App\Http\Controllers\Api\V1\FavoriteController;
use App\Http\Controllers\Api\V1\BuyerProfileController;
use App\Http\Controllers\Api\V1\AddressController;
use App\Http\Controllers\Api\V1\PaymentMethodController;
use App\Http\Controllers\Api\V1\PostController;
use App\Http\Controllers\Api\V1\PostCommentController;
use App\Http\Controllers\Api\V1\FollowController;

/*
|--------------------------------------------------------------------------
| API Routes — /api/v1/
|--------------------------------------------------------------------------
*/

// ── Auth (public) ─────────────────────────────────────────────────────────
Route::prefix('auth')->group(function () {
    Route::post('register', [AuthController::class, 'register']);
    Route::post('login', [AuthController::class, 'login']);
    Route::get('google/redirect', [GoogleOAuthController::class, 'redirect']);
    Route::get('google/callback', [GoogleOAuthController::class, 'callback']);
    Route::post('password/forgot', [PasswordResetController::class, 'sendResetLink']);
    Route::post('password/reset', [PasswordResetController::class, 'reset']);
    Route::post('email/verify', [EmailVerificationController::class, 'verify']);
    Route::post('email/resend', [EmailVerificationController::class, 'send'])->middleware('auth:sanctum');
});

// ── Public routes ──────────────────────────────────────────────────────────
Route::get('categories', [CategoryController::class, 'index']);
Route::get('categories/{category}', [CategoryController::class, 'show']);
Route::get('products', [ProductController::class, 'index']);
Route::get('products/{product}', [ProductController::class, 'show']);
Route::get('products/{product}/reviews', [ProductReviewController::class, 'index']);
Route::get('artists/{username}', [ArtistProfileController::class, 'show']);
Route::get('buyers/{username}', [BuyerProfileController::class, 'show']);
Route::get('users/{username}/saved-posts', [PostController::class, 'savedPostsByUser']);
Route::get('services', [ArtistServiceController::class, 'index']);
Route::get('services/{service}', [ArtistServiceController::class, 'show']);
Route::get('shipping/rates', [ShippingController::class, 'rates']);
Route::get('search', \App\Http\Controllers\Api\V1\SearchController::class);

// ── Release 2 (public reads) ──────────────────────────────────────────────
Route::get('feed', [PostController::class, 'feed']);
// Static segments MUST come before the {post} wildcard so Laravel doesn't
// interpret /posts/liked or /posts/by-ids as a post slug.
Route::get('posts/liked', [PostController::class, 'likedPosts'])->middleware('auth:sanctum');
Route::get('posts/saved', [PostController::class, 'savedPosts'])->middleware('auth:sanctum');
Route::get('posts/by-ids', [PostController::class, 'byIds']);
Route::get('posts/{post}', [PostController::class, 'show']);
Route::get('posts/{post}/comments', [PostCommentController::class, 'index']);
Route::get('curated-artists', [PostController::class, 'curatedArtists']);
Route::get('trending-hashtags', [PostController::class, 'trendingHashtags']);

// ── Authenticated routes ───────────────────────────────────────────────────
Route::middleware('auth:sanctum')->group(function () {

    // Auth
    Route::post('auth/logout', [AuthController::class, 'logout']);
    Route::get('auth/user', [AuthController::class, 'user']);

    // User profile (all users)
    Route::get('profile', [UserProfileController::class, 'show']);
    Route::post('profile', [UserProfileController::class, 'update']);
    Route::post('profile/change-password', [UserProfileController::class, 'changePassword']);
    Route::delete('profile', [UserProfileController::class, 'deleteAccount']);

    // Products (artist-owned)
    Route::post('products', [ProductController::class, 'store']);
    Route::put('products/{product}', [ProductController::class, 'update']);
    Route::delete('products/{product}', [ProductController::class, 'destroy']);
    Route::post('products/{product}/images', [ProductController::class, 'uploadImages']);
    Route::delete('products/{product}/images/{image}', [ProductController::class, 'deleteImage']);

    // Product reviews (verified buyer)
    Route::post('products/{product}/reviews', [ProductReviewController::class, 'store']);

    // Cart
    Route::get('cart', [CartController::class, 'show']);
    Route::post('cart/items', [CartController::class, 'addItem']);
    Route::put('cart/items/{item}', [CartController::class, 'updateItem']);
    Route::delete('cart/items/{item}', [CartController::class, 'removeItem']);
    Route::delete('cart', [CartController::class, 'clear']);

    // Orders
    Route::get('orders', [OrderController::class, 'index']);
    Route::post('orders', [OrderController::class, 'store']);
    Route::get('orders/{order}', [OrderController::class, 'show']);
    Route::put('orders/{order}/status', [OrderController::class, 'updateStatus']);
    Route::post('orders/{order}/confirm-delivery', [OrderController::class, 'confirmDelivery']);
    Route::post('orders/{order}/cancel', [OrderController::class, 'cancel']);
    Route::get('orders/{order}/invoice', [OrderController::class, 'invoice']);

    // Commissions
    Route::get('commissions', [CommissionController::class, 'index']);
    Route::post('commissions', [CommissionController::class, 'store']);
    Route::get('commissions/{commission}', [CommissionController::class, 'show']);
    Route::post('commissions/{commission}/respond', [CommissionController::class, 'respond']);
    Route::post('commissions/{commission}/pay', [CommissionController::class, 'pay']);
    Route::post('commissions/{commission}/deliver', [CommissionController::class, 'deliver']);
    Route::post('commissions/{commission}/confirm-delivery', [CommissionController::class, 'confirmDelivery']);
    Route::post('commissions/{commission}/request-revision', [CommissionController::class, 'requestRevision']);
    Route::post('commissions/{commission}/dispute', [CommissionController::class, 'openDispute']);

    // Chat
    Route::get('conversations', [ConversationController::class, 'index']);
    Route::post('conversations', [ConversationController::class, 'store']);
    Route::get('conversations/{conversation}', [ConversationController::class, 'show']);
    Route::get('conversations/{conversation}/messages', [MessageController::class, 'index']);
    Route::post('conversations/{conversation}/messages', [MessageController::class, 'store']);

    // Wallet (artist)
    Route::get('wallet', [WalletController::class, 'show']);
    Route::get('wallet/overview', [WalletController::class, 'overview']);
    Route::get('wallet/transactions', [WalletController::class, 'transactions']);
    Route::post('wallet/withdraw', [WalletController::class, 'requestWithdrawal']);

    // Payments
    Route::post('payments/stripe/intent', [PaymentController::class, 'createStripeIntent']);
    Route::post('payments/paypal/create', [PaymentController::class, 'createPayPalOrder']);
    Route::post('payments/paypal/capture', [PaymentController::class, 'capturePayPalOrder']);

    // Refunds
    Route::get('refunds', [RefundController::class, 'index']);
    Route::post('refunds', [RefundController::class, 'store']);
    Route::get('refunds/{refund}', [RefundController::class, 'show']);

    // AI Chatbot
    Route::post('chatbot', [ChatbotController::class, 'chat']);

    // Notifications
    Route::get('notifications', [NotificationController::class, 'index']);
    Route::put('notifications/{notification}/read', [NotificationController::class, 'markRead']);
    Route::put('notifications/read-all', [NotificationController::class, 'markAllRead']);

    // Favorites
    Route::get('favorites', [FavoriteController::class, 'index']);
    Route::get('favorites/ids', [FavoriteController::class, 'ids']);
    Route::post('favorites/{type}/{id}', [FavoriteController::class, 'toggle']);
    Route::delete('favorites/{type}/{id}', [FavoriteController::class, 'toggle']);

    // Saved addresses
    Route::get('addresses', [AddressController::class, 'index']);
    Route::post('addresses', [AddressController::class, 'store']);
    Route::put('addresses/{address}', [AddressController::class, 'update']);
    Route::delete('addresses/{address}', [AddressController::class, 'destroy']);
    Route::post('addresses/{address}/default', [AddressController::class, 'setDefault']);

    // Saved payment methods
    Route::get('payment-methods', [PaymentMethodController::class, 'index']);
    Route::post('payment-methods', [PaymentMethodController::class, 'store']);
    Route::delete('payment-methods/{paymentMethod}', [PaymentMethodController::class, 'destroy']);
    Route::post('payment-methods/{paymentMethod}/default', [PaymentMethodController::class, 'setDefault']);

    // Artist profile (self)
    Route::get('artist/profile', [ArtistProfileController::class, 'showOwn']);
    Route::put('artist/profile', [ArtistProfileController::class, 'update']);
    Route::get('artist/dashboard', [ArtistProfileController::class, 'dashboard']);
    Route::get('artist/products', [ProductController::class, 'artistProducts']);
    Route::get('artist/products/stats', [ProductController::class, 'artistProductsStats']);

    // Services (artist-owned)
    Route::get('artist/services', [ArtistServiceController::class, 'artistServices']);
    Route::get('artist/services/stats', [ArtistServiceController::class, 'artistServicesStats']);
    Route::post('services', [ArtistServiceController::class, 'store']);
    Route::put('services/{service}', [ArtistServiceController::class, 'update']);
    Route::delete('services/{service}', [ArtistServiceController::class, 'destroy']);
    Route::post('services/{service}/images', [ArtistServiceController::class, 'uploadImages']);
    Route::delete('services/{service}/images/{path}', [ArtistServiceController::class, 'deleteImage']);

    // Release 2 — Posts (artist-owned write actions + interactions)
    Route::get('artist/posts', [PostController::class, 'artistPosts']);
    Route::get('artist/posts/stats', [PostController::class, 'artistPostsStats']);
    Route::post('posts', [PostController::class, 'store']);
    Route::put('posts/{post}', [PostController::class, 'update']);
    Route::post('posts/{post}', [PostController::class, 'update']); // multipart fallback
    Route::delete('posts/{post}', [PostController::class, 'destroy']);

    // Likes
    Route::post('posts/{post}/like', [PostController::class, 'like']);
    Route::delete('posts/{post}/like', [PostController::class, 'unlike']);
    Route::post('posts/{post}/save', [PostController::class, 'save']);
    Route::delete('posts/{post}/save', [PostController::class, 'unsave']);

    // Comments
    Route::post('posts/{post}/comments', [PostCommentController::class, 'store']);
    Route::delete('posts/{post}/comments/{comment}', [PostCommentController::class, 'destroy']);

    // Follows
    Route::post('artists/{username}/follow', [FollowController::class, 'follow']);
    Route::delete('artists/{username}/follow', [FollowController::class, 'unfollow']);
});

// ── Stripe webhook (no auth — uses signature verification) ──────────────────
Route::post('payments/stripe/webhook', [PaymentController::class, 'stripeWebhook']);

// ── Admin routes (refund & withdrawal decisions) ───────────────────────────
Route::middleware(['auth:sanctum', 'role:admin'])->prefix('admin')->group(function () {
    Route::put('refunds/{refund}/respond', [RefundController::class, 'adminRespond']);
    Route::put('withdrawals/{withdrawal}/respond', [WalletController::class, 'adminRespondWithdrawal']);
});

/*
|--------------------------------------------------------------------------
| Release 3 — STUBBED (Courses)
|--------------------------------------------------------------------------
*/
Route::middleware('auth:sanctum')->group(function () {
    Route::get('courses', [StubController::class, 'stub']);
    Route::post('courses', [StubController::class, 'stub']);
    Route::get('courses/{course}', [StubController::class, 'stub']);
    Route::put('courses/{course}', [StubController::class, 'stub']);
    Route::delete('courses/{course}', [StubController::class, 'stub']);
    Route::post('courses/{course}/enroll', [StubController::class, 'stub']);
    Route::get('courses/{course}/lessons', [StubController::class, 'stub']);
    Route::post('courses/{course}/lessons/{lesson}/complete', [StubController::class, 'stub']);
    Route::get('enrollments', [StubController::class, 'stub']);
    Route::get('enrollments/{enrollment}', [StubController::class, 'stub']);
    Route::get('certificates', [StubController::class, 'stub']);
    Route::get('certificates/{certificate}', [StubController::class, 'stub']);
    Route::get('courses/{course}/reviews', [StubController::class, 'stub']);
    Route::post('courses/{course}/reviews', [StubController::class, 'stub']);
});
