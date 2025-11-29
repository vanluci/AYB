<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Application;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class ApplicationController extends Controller
{
    // Public endpoint to submit an application
    public function store(Request $request)
    {
        $v = Validator::make($request->all(), [
            'name' => 'required|string|max:255',
            'email' => 'required|email|max:255',
            'contact' => 'nullable|string|max:100',
            'reason' => 'nullable|string',
        ]);

        if ($v->fails()) {
            return response()->json(['errors' => $v->errors()], 422);
        }

        $app = Application::create([
            'name' => $request->input('name'),
            'email' => $request->input('email'),
            'contact_number' => $request->input('contact'),
            'reason' => $request->input('reason'),
            'status' => 'pending',
        ]);

        return response()->json(['message' => 'Application received', 'application' => $app], 201);
    }

    // Admin: list applications
    public function index(Request $request)
    {
        $apps = Application::orderBy('created_at', 'desc')->get();
        return response()->json($apps);
    }

    // Admin: update status
    public function update(Request $request, $id)
    {
        \Log::info('Application update request', ['id' => $id, 'data' => $request->all()]);
        
        $app = Application::find($id);
        if (!$app) {
            \Log::warning('Application not found', ['id' => $id]);
            return response()->json(['message' => 'Application not found'], 404);
        }

        $v = Validator::make($request->all(), [
            'status' => 'required|in:pending,accepted,rejected',
        ]);
        
        if ($v->fails()) {
            \Log::warning('Validation failed', ['errors' => $v->errors()]);
            return response()->json(['errors' => $v->errors()], 422);
        }

        try {
            $app->update(['status' => $request->input('status')]);
            \Log::info('Application updated successfully', ['id' => $id, 'status' => $request->input('status')]);
            return response()->json(['message' => 'Application updated successfully', 'application' => $app]);
        } catch (\Exception $e) {
            \Log::error('Failed to update application', ['id' => $id, 'error' => $e->getMessage()]);
            return response()->json(['message' => 'Failed to update application', 'error' => $e->getMessage()], 500);
        }
    }
}
