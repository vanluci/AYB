<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;

class MediaController extends Controller
{
    public function show(Request $request, $path)
    {
        $cleanPath = ltrim(str_replace(['..', '\\'], ['', '/'], $path), '/');

        if ($cleanPath === '') {
            return response()->json(['message' => 'File not found.'], 404);
        }

        $storageFile = storage_path('app/public/' . $cleanPath);
        if (is_file($storageFile)) {
            return response()->file($storageFile);
        }

        $publicFile = public_path($cleanPath);
        if (is_file($publicFile)) {
            return response()->file($publicFile);
        }

        return response()->json(['message' => 'File not found.'], 404);
    }
}
