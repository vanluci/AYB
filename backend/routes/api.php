<?php

use App\Http\Controllers\Api\V1\LoginController;
use App\Http\Controllers\Api\V1\AlumniController;
use App\Http\Controllers\Api\V1\RegisterController;
use App\Http\Controllers\Api\V1\LogoutController;
use App\Http\Controllers\Api\AdminController;
use App\Http\Controllers\Api\MediaController;
use App\Http\Controllers\Api\MessageController;
use App\Http\Controllers\Api\StudentController;
use Illuminate\Support\Facades\Route;


Route::prefix('v1')->group(function () {

    // Temporary debug endpoint (no auth) to inspect pending students quickly
    Route::get('/debug/pending', function () {
        return response()->json(\App\Models\User::where('is_approved', false)->where('role', 'student')->get());
    });


    // Publicly accessible routes
    // Public application submission (landing page)
    Route::post('/applications', [\App\Http\Controllers\Api\ApplicationController::class, 'store']);
    // Alumni directory (approved profiles only)
    Route::get('/alumni', [AlumniController::class, 'index']);
    Route::get('/alumni/directory', [AlumniController::class, 'directory']);
    Route::get('/alumni/suggestions', [AlumniController::class, 'suggestions']);

    Route::post('/login', [LoginController::class, 'login'])
        ->middleware([
            \Laravel\Sanctum\Http\Middleware\EnsureFrontendRequestsAreStateful::class,
            \Illuminate\Session\Middleware\StartSession::class,
        ]);
    Route::post('/register', [RegisterController::class, 'register']);
    Route::post('/logout', [LogoutController::class, 'logout'])
        ->middleware(['auth:sanctum']);

    // Debugging route to log unexpected GET requests
    Route::get('/login', function () {
        \Log::debug('Unexpected GET request to /api/v1/login');
        return response()->json(['message' => 'Method not allowed. Use POST instead.'], 405);
    });

    // Add endpoint to get current authenticated user (ensure session is started)
    Route::middleware([
        \Laravel\Sanctum\Http\Middleware\EnsureFrontendRequestsAreStateful::class,
        \Illuminate\Session\Middleware\StartSession::class,
        'auth:sanctum'
    ])->get('/me', function (\Illuminate\Http\Request $request) {
        return response()->json(['user' => $request->user()]);
    });

    // Debug endpoint to inspect raw session data after login
    Route::middleware([
        \Laravel\Sanctum\Http\Middleware\EnsureFrontendRequestsAreStateful::class,
        \Illuminate\Session\Middleware\StartSession::class,
        'auth:sanctum'
    ])->get('/session-debug', function (\Illuminate\Http\Request $request) {
        return response()->json([
            'session_id' => $request->session()->getId(),
            'session' => $request->session()->all(),
            'user' => $request->user(),
        ]);
    });

    Route::middleware([
        \Laravel\Sanctum\Http\Middleware\EnsureFrontendRequestsAreStateful::class,
        \Illuminate\Session\Middleware\StartSession::class,
        'auth:sanctum'
    ])->group(function () {
        Route::get('/media/{path}', [MediaController::class, 'show'])->where('path', '.*');
        Route::prefix('messages')->group(function () {
            Route::get('/conversations', [MessageController::class, 'conversations']);
            Route::get('/thread/{user}', [MessageController::class, 'thread']);
            Route::post('/', [MessageController::class, 'store']);
        });
        // Admin Routes (Protected by role)
        // Use direct middleware class reference with parameter to avoid alias resolution issues.
        Route::middleware(\App\Http\Middleware\CheckRole::class . ':admin')->prefix('admin')->group(function () {
            Route::get('/pending', [AdminController::class, 'pending']);
            Route::get('/pending/summary', [AdminController::class, 'pendingSummary']);
            Route::patch('/announcements/{id}', [AdminController::class, 'updateAnnouncement']);
            Route::delete('/announcements/{id}', [AdminController::class, 'destroyAnnouncement']);
            Route::get('/students', [AdminController::class, 'allStudents']);
            Route::get('/filters/options', [AdminController::class, 'filterOptions']);
            Route::get('/requirements', [AdminController::class, 'requirementsByProgram']);
            Route::post('/requirements', [AdminController::class, 'createRequirement']);
            Route::get('/requirements/definitions', [AdminController::class, 'requirementDefinitions']);
            Route::patch('/requirements/{id}', [AdminController::class, 'updateRequirement']);
            Route::get('/students/{id}', [AdminController::class, 'studentProfile']);
            Route::get('/announcements', [AdminController::class, 'announcements']);
            Route::get('/activity-logs', [AdminController::class, 'activityLogs']);
            Route::post('/approve/{id}', [AdminController::class, 'approve']);
            Route::delete('/reject/{id}', [AdminController::class, 'reject']);
            Route::post('/documents/{documentId}/review', [AdminController::class, 'reviewDocument']);
            Route::post('/notifications/send', [AdminController::class, 'sendNotification']);
            Route::get('/stats', [AdminController::class, 'dashboardStats']);
            // Applications management
            Route::get('/applications', [\App\Http\Controllers\Api\ApplicationController::class, 'index']);
            Route::patch('/applications/{id}', [\App\Http\Controllers\Api\ApplicationController::class, 'update']);
        });

        // Student Routes (Protected by role)
        Route::middleware(\App\Http\Middleware\CheckRole::class . ':student')->prefix('student')->group(function () {
            Route::get('/dashboard', [StudentController::class, 'dashboard']);
            Route::delete('/notifications/{notification}', [StudentController::class, 'dismissNotification']);
            Route::post('/documents/upload', [StudentController::class, 'uploadDocument']);
            Route::post('/profile/update-photo', [StudentController::class, 'updateProfilePhoto']);
            Route::get('/profile', [StudentController::class, 'getProfile']);
            Route::patch('/profile/personal', [StudentController::class, 'updatePersonalInfo']);
            Route::patch('/profile/academic', [StudentController::class, 'updateAcademicInfo']);
            Route::patch('/profile/employment', [StudentController::class, 'updateEmploymentInfo']);
            Route::post('/profile/awards', [StudentController::class, 'addAward']);
            Route::delete('/profile/awards/{awardId}', [StudentController::class, 'deleteAward']);
            Route::post('/profile/certifications', [StudentController::class, 'addCertification']);
            Route::delete('/profile/certifications/{certId}', [StudentController::class, 'deleteCertification']);
        });
    });
});
