<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Document;
use App\Models\Notification;
use App\Models\NotificationUserState;
use App\Models\Requirement;
use App\Models\ActivityLog;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;

class StudentController extends Controller
{
    public function dashboard(Request $request)
    {
        $user = $request->user();
        $requirements = Requirement::where('is_active', true)->get();
        $documents = $user->documents()->with('requirement')->get();
        // attach file_url for convenience (Storage::url)
        foreach ($documents as $doc) {
            try {
                $doc->file_url = Storage::url($doc->file_path);
            } catch (\Exception $e) {
                $doc->file_url = null;
            }
        }
        $dismissedIds = NotificationUserState::where('user_id', $user->id)
            ->whereNotNull('dismissed_at')
            ->pluck('notification_id')
            ->all();

        $notifications = Notification::where(function ($query) use ($user) {
            $query->where('user_id', $user->id)
                ->orWhereNull('user_id');
        })
            ->when(!empty($dismissedIds), function ($query) use ($dismissedIds) {
                $query->whereNotIn('id', $dismissedIds);
            })
            ->orderByDesc('created_at')
            ->get();

        return response()->json([
            'user' => $user,
            'requirements' => $requirements,
            'documents' => $documents,
            'notifications' => $notifications,
        ]);
    }

    public function dismissNotification(Request $request, Notification $notification)
    {
        $user = $request->user();

        if ($notification->user_id && $notification->user_id !== $user->id) {
            return response()->json(['message' => 'You are not allowed to delete this notification.'], 403);
        }

        if ($notification->user_id === $user->id) {
            $notification->delete();

            return response()->json([
                'message' => 'Notification deleted successfully.',
            ]);
        }

        NotificationUserState::updateOrCreate(
            [
                'notification_id' => $notification->id,
                'user_id' => $user->id,
            ],
            [
                'dismissed_at' => now(),
            ]
        );

        return response()->json([
            'message' => 'Notification dismissed successfully.',
        ]);
    }

    public function uploadDocument(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'requirement_id' => 'required|exists:requirements,id',
            // Allow up to 10MB to match frontend messaging
            'document' => 'required|file|mimes:pdf,doc,docx,jpg,jpeg,png|max:10240', // Max 10MB
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        $user = $request->user();
        $requirementId = $request->input('requirement_id');

        // Check if user already uploaded this document type
        $existingDocument = $user->documents()->where('requirement_id', $requirementId)->first();
        if ($existingDocument) {
            // Optionally, allow re-uploading or return an error
            // For now, let's update the existing one
            Storage::delete($existingDocument->file_path); // Delete old file
        }

        $file = $request->file('document');
        $fileName = time() . '_' . $file->getClientOriginalName();
        $filePath = $file->storeAs('documents/' . $user->id, $fileName, 'public'); // Store in public/storage/documents/{user_id}/

        if ($existingDocument) {
            $existingDocument->update([
                'file_path' => $filePath,
                'file_name' => $file->getClientOriginalName(),
                'status' => 'pending', // Reset status on re-upload
                'uploaded_at' => now(),
            ]);
            $doc = $existingDocument->fresh();
        } else {
            $doc = Document::create([
                'user_id' => $user->id,
                'requirement_id' => $requirementId,
                'file_path' => $filePath,
                'file_name' => $file->getClientOriginalName(),
                'status' => 'pending',
                'uploaded_at' => now(),
            ]);
        }

        return response()->json(['message' => 'Document uploaded successfully', 'document' => $doc, 'file_path' => Storage::url($filePath)], 201);
    }

    public function updateProfilePhoto(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'profile_picture' => 'required|image|mimes:jpeg,jpg,png,gif|max:4096', // Max 4MB
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        $user = $request->user();

        // Delete old profile picture if exists
        if ($user->profile_photo_path) {
            Storage::disk('public')->delete($user->profile_photo_path);
        }

        // Store new profile picture
        $file = $request->file('profile_picture');
        $fileName = time() . '_' . uniqid() . '.' . $file->getClientOriginalExtension();
        $filePath = $file->storeAs('profile_photos', $fileName, 'public');

        $previous = $user->profile_photo_path;
        // Update user record
        $user->profile_photo_path = $filePath;
        $user->save();

        $this->recordSingleActivity(
            $user,
            'profile_photo',
            'profile_photo_path',
            $previous,
            $filePath,
            ($user->name ?? 'Alumni') . ' updated profile picture'
        );

        return response()->json([
            'message' => 'Profile picture updated successfully',
            'profile_photo_path' => $filePath,
            'profile_photo_url' => Storage::url($filePath),
            'user' => $user
        ], 200);
    }

    public function updatePersonalInfo(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'name' => 'nullable|string|max:255',
            'email' => 'nullable|email|unique:users,email,' . $request->user()->id,
            'phone' => 'nullable|string|max:20',
            'address' => 'nullable|string|max:500',
            'gender' => 'nullable|in:male,female,other',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        $user = $request->user();
        $payload = $this->extractPayload($request, ['name', 'email', 'phone', 'address', 'gender']);
        $changes = $this->detectFieldChanges($user, $payload);
        if (!empty($payload)) {
            $user->update($payload);
            if (!empty($changes)) {
                $this->recordFieldActivities($user, $changes, 'personal');
            }
        }

        return response()->json([
            'message' => 'Personal information updated successfully',
            'user' => $user->fresh()
        ], 200);
    }

    public function updateAcademicInfo(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'college' => 'nullable|string|max:255',
            'program' => 'nullable|string|max:255', // Program/Course
            'batch_year' => 'nullable|integer|min:1900|max:2100',
            'section' => 'nullable|string|max:100',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        $user = $request->user();
        $payload = $this->extractPayload($request, ['college', 'program', 'batch_year', 'section']);
        $changes = $this->detectFieldChanges($user, $payload);
        if (!empty($payload)) {
            $user->update($payload);
            if (!empty($changes)) {
                $this->recordFieldActivities($user, $changes, 'academic');
            }
        }

        return response()->json([
            'message' => 'Academic information updated successfully',
            'user' => $user->fresh()
        ], 200);
    }

    public function updateEmploymentInfo(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'company' => 'nullable|string|max:255',
            'position' => 'nullable|string|max:255',
            'employment_status' => 'nullable|in:employed,unemployed,self-employed,student',
            'employment_reason' => 'nullable|string|max:500',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        $user = $request->user();
        $payload = $this->extractPayload($request, ['company', 'position', 'employment_status', 'employment_reason']);
        $changes = $this->detectFieldChanges($user, $payload);
        if (!empty($payload)) {
            $user->update($payload);
            if (!empty($changes)) {
                $this->recordFieldActivities($user, $changes, 'employment');
            }
        }

        return response()->json([
            'message' => 'Employment information updated successfully',
            'user' => $user->fresh()
        ], 200);
    }

    public function getProfile(Request $request)
    {
        $user = $request->user();

        // Get awards and certifications (stored as JSON in user table or separate tables)
        $awards = $user->awards ?? [];
        $certifications = $user->certifications ?? [];

        return response()->json([
            'user' => $user,
            'awards' => $awards,
            'certifications' => $certifications,
        ], 200);
    }

    public function addAward(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'title' => 'required|string|max:255',
            'issuer' => 'nullable|string|max:255',
            'date' => 'nullable|date',
            'description' => 'nullable|string|max:1000',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        $user = $request->user();
        $awards = $user->awards ?? [];

        $newAward = [
            'id' => uniqid(),
            'title' => $request->title,
            'issuer' => $request->issuer,
            'date' => $request->date,
            'description' => $request->description,
            'created_at' => now()->toDateTimeString(),
        ];

        $awards[] = $newAward;
        $user->awards = $awards;
        $user->save();

        $this->recordSingleActivity(
            $user,
            'awards',
            'awards',
            null,
            $newAward['title'],
            ($user->name ?? 'Alumni') . ' added award "' . $newAward['title'] . '"'
        );

        return response()->json([
            'message' => 'Award added successfully',
            'award' => $newAward,
            'awards' => $awards
        ], 201);
    }

    public function deleteAward(Request $request, $awardId)
    {
        $user = $request->user();
        $awards = $user->awards ?? [];

        $removed = null;
        $awards = array_filter($awards, function ($award) use ($awardId, &$removed) {
            if ($award['id'] === $awardId) {
                $removed = $award;
                return false;
            }
            return true;
        });

        $user->awards = array_values($awards);
        $user->save();

        if ($removed) {
            $this->recordSingleActivity(
                $user,
                'awards',
                'awards',
                $removed['title'] ?? 'Award',
                null,
                ($user->name ?? 'Alumni') . ' removed award "' . ($removed['title'] ?? 'Award') . '"'
            );
        }

        return response()->json([
            'message' => 'Award deleted successfully',
            'awards' => $user->awards
        ], 200);
    }

    public function addCertification(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'title' => 'required|string|max:255',
            'issuer' => 'nullable|string|max:255',
            'date' => 'nullable|date',
            'expiry_date' => 'nullable|date',
            'credential_id' => 'nullable|string|max:255',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        $user = $request->user();
        $certifications = $user->certifications ?? [];

        $newCert = [
            'id' => uniqid(),
            'title' => $request->title,
            'issuer' => $request->issuer,
            'date' => $request->date,
            'expiry_date' => $request->expiry_date,
            'credential_id' => $request->credential_id,
            'created_at' => now()->toDateTimeString(),
        ];

        $certifications[] = $newCert;
        $user->certifications = $certifications;
        $user->save();

        $this->recordSingleActivity(
            $user,
            'certifications',
            'certifications',
            null,
            $newCert['title'],
            ($user->name ?? 'Alumni') . ' added certification "' . $newCert['title'] . '"'
        );

        return response()->json([
            'message' => 'Certification added successfully',
            'certification' => $newCert,
            'certifications' => $certifications
        ], 201);
    }

    public function deleteCertification(Request $request, $certId)
    {
        $user = $request->user();
        $certifications = $user->certifications ?? [];

        $removed = null;
        $certifications = array_filter($certifications, function ($cert) use ($certId, &$removed) {
            if ($cert['id'] === $certId) {
                $removed = $cert;
                return false;
            }
            return true;
        });

        $user->certifications = array_values($certifications);
        $user->save();

        if ($removed) {
            $this->recordSingleActivity(
                $user,
                'certifications',
                'certifications',
                $removed['title'] ?? 'Certification',
                null,
                ($user->name ?? 'Alumni') . ' removed certification "' . ($removed['title'] ?? 'Certification') . '"'
            );
        }

        return response()->json([
            'message' => 'Certification deleted successfully',
            'certifications' => $user->certifications
        ], 200);
    }

    protected function extractPayload(Request $request, array $fields): array
    {
        $payload = [];
        foreach ($fields as $field) {
            if ($request->exists($field)) {
                $payload[$field] = $request->input($field);
            }
        }
        return $payload;
    }

    protected function detectFieldChanges($user, array $payload): array
    {
        $changes = [];
        foreach ($payload as $field => $value) {
            $current = $user->{$field} ?? null;
            if ($this->normalizeForComparison($current) === $this->normalizeForComparison($value)) {
                continue;
            }
            $changes[$field] = [
                'old' => $current,
                'new' => $value,
            ];
        }
        return $changes;
    }

    protected function recordFieldActivities($user, array $changes, string $context): void
    {
        foreach ($changes as $field => $change) {
            $this->recordSingleActivity(
                $user,
                $context,
                $field,
                $change['old'],
                $change['new'],
                ($user->name ?? 'Alumni') . ' updated ' . $this->formatFieldLabel($field)
            );
        }
    }

    protected function recordSingleActivity($user, string $context, string $field, $oldValue, $newValue, ?string $description = null): void
    {
        if (!$user || !$user->id) {
            return;
        }

        ActivityLog::create([
            'user_id' => $user->id,
            'actor_id' => $user->id,
            'field' => $field,
            'field_label' => $this->formatFieldLabel($field),
            'old_value' => $this->stringifyValue($oldValue),
            'new_value' => $this->stringifyValue($newValue),
            'context' => $context,
            'description' => $description ?? (($user->name ?? 'Alumni') . ' updated ' . $this->formatFieldLabel($field)),
        ]);
    }

    protected function formatFieldLabel(string $field): string
    {
        return Str::of($field)->replace('_', ' ')->title();
    }

    protected function normalizeForComparison($value): ?string
    {
        if ($value instanceof \DateTimeInterface) {
            return $value->format('Y-m-d H:i:s');
        }
        if (is_bool($value)) {
            return $value ? '1' : '0';
        }
        if (is_array($value) || is_object($value)) {
            return json_encode($value);
        }
        if ($value === null) {
            return null;
        }
        return (string) $value;
    }

    protected function stringifyValue($value): ?string
    {
        if ($value instanceof \DateTimeInterface) {
            return $value->format('Y-m-d H:i:s');
        }
        if (is_array($value) || is_object($value)) {
            return json_encode($value);
        }
        if ($value === null) {
            return null;
        }
        return (string) $value;
    }
}