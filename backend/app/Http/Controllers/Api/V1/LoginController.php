<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use App\Models\User;

class LoginController extends Controller
{
    public function login(Request $request)
    {
        $request->validate([
            'email' => 'required|email',
            'password' => 'required',
        ]);

        $user = User::where('email', $request->email)->first();

        if (!$user) {
            Log::debug('Login failed: user not found', ['email' => $request->email]);
            return response()->json(['message' => 'Invalid credentials'], 401);
        }

        if (!Hash::check($request->password, $user->password)) {
            Log::debug('Login failed: password mismatch', ['email' => $request->email]);
            return response()->json(['message' => 'Invalid credentials'], 401);
        }

        if ($user->role === 'student' && !$user->is_approved) {
            Log::debug('Login failed: account not approved', ['email' => $request->email]);
            return response()->json(['message' => 'Account not yet approved'], 403);
        }

        // Debug: log session before login
        Log::debug('Session before login', [
            'id' => $request->session()->getId(),
            'data' => $request->session()->all(),
        ]);

        Auth::login($user);

        // Regenerate session id to prevent fixation
        $request->session()->regenerate();

        // Debug: log session after login
        Log::debug('Session after login', [
            'id' => $request->session()->getId(),
            'data' => $request->session()->all(),
        ]);

        Log::debug('Login successful', ['email' => $request->email]);

        return response()->json([
            'message' => 'Login successful',
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role,
                'is_approved' => $user->is_approved,
            ],
        ]);
    }
}