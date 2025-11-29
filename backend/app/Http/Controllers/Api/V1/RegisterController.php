<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use App\Models\User;
// Removed College/Program dependencies to avoid missing table errors

class RegisterController extends Controller
{
    public function register(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email|unique:users,email',
            'password' => 'required|string|min:6|confirmed',

            // Academic info (string only for now)
            'program' => 'required|string|max:255',
            'batch_year' => 'nullable|string|max:20',
            'department' => 'required|string|max:255',

            // Optional profile fields
            'address' => 'nullable|string',
            'phone_number' => 'nullable|string|max:50',
            'gender' => 'nullable|string|max:20',
            'student_number' => 'nullable|string|max:100',
            'employment_status' => 'required|in:employed,unemployed',
            'employment_reason' => 'nullable|string|max:500',
            'current_company' => 'required_if:employment_status,employed|string|max:255',
            'current_position' => 'required_if:employment_status,employed|string|max:255',

            // Files
            'profile_picture' => 'nullable|image|max:4096',
            'diploma_picture' => 'nullable|image|max:6144',
        ]);

        // Parse batch year to integer if possible (extract first 4-digit number)
        $batchYearInt = null;
        if (!empty($validated['batch_year'])) {
            if (preg_match('/(19|20)\d{2}/', $validated['batch_year'], $m)) {
                $batchYearInt = (int) $m[0];
            }
        }

        // Handle file uploads
        $profilePhotoPath = null;
        $diplomaImagePath = null;
        $disk = config('filesystems.default') === 'public' ? 'public' : 'public';
        if ($request->hasFile('profile_picture')) {
            $profilePhotoPath = $request->file('profile_picture')->store('profile_photos', $disk);
        }
        if ($request->hasFile('diploma_picture')) {
            $diplomaImagePath = $request->file('diploma_picture')->store('diploma_images', $disk);
        }

        $user = User::create([
            'name' => $validated['name'],
            'email' => $validated['email'],
            // Persist submitted program/course string
            'program' => $validated['program'],
            'password' => Hash::make($validated['password']),
            'role' => 'student',
            'is_approved' => false,

            // Optional profile fields
            'profile_photo_path' => $profilePhotoPath,
            'address' => $validated['address'] ?? null,
            'phone' => $validated['phone_number'] ?? null,
            'gender' => $validated['gender'] ?? null,
            'batch_year' => $batchYearInt,
            'employment_status' => $validated['employment_status'],
            'employment_reason' => $validated['employment_reason'] ?? null,
            'company' => $validated['current_company'] ?? null,
            'position' => $validated['current_position'] ?? null,
            'college' => $validated['department'] ?? null,
            'diploma_image_path' => $diplomaImagePath,
            // No academic relations (tables may not exist in DB yet)
        ]);

        Log::debug('Registration successful', ['email' => $user->email]);
        return response()->json([
            'message' => 'Registration successful',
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
