<?php

use App\Http\Controllers\Api\AuthController;
use Laravel\Sanctum\Http\Controllers\CsrfCookieController;
use Illuminate\Support\Facades\Route;

// Sanctum's CSRF cookie route
Route::get('/sanctum/csrf-cookie', [CsrfCookieController::class, 'show']);

// This will catch all routes that are not API routes
// and serve the main React application entry point.
// This allows React Router to handle the frontend routing.
Route::get('/{any}', function () {
    return view('app');
})->where('any', '^(?!api\/.*|login).*$');

// Add a dummy login route for SPA compatibility
Route::get('/login', function () {
    return redirect('/');
})->name('login');
?>
