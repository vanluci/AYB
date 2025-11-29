<?php
namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Document;
use App\Models\Notification;
use App\Models\Requirement;
use App\Models\User;
use App\Models\ActivityLog;
use App\Models\Program;
use App\Models\College;
use App\Models\Section;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

// ...existing code...


class AdminController extends Controller
{
    // Delete an announcement batch (all notifications that belong to the same send operation)
    public function destroyAnnouncement($id)
    {
        $notification = Notification::findOrFail($id);
        $groupIds = $this->resolveAnnouncementGroupIds($notification);

        if ($groupIds->isEmpty()) {
            return response()->json([
                'message' => 'Announcement not found.',
                'deleted_rows' => 0,
            ], 404);
        }

        $deleted = Notification::whereIn('id', $groupIds)->delete();

        return response()->json([
            'message' => 'Announcement deleted successfully.',
            'deleted_rows' => $deleted,
        ]);
    }
    public function pending()
    {
        return response()->json(User::where('is_approved', false)->where('role', 'student')->get());
    }

    // Limited fields for admin review list
    public function pendingSummary()
    {
        $pending = User::where('is_approved', false)
            ->where('role', 'student')
            ->get()
            ->map(function ($u) {
                $profileUrl = $this->buildPublicUrl($u->profile_photo_path);
                $diplomaUrl = $this->buildPublicUrl($u->diploma_image_path);

                return [
                    'id' => $u->id,
                    'full_name' => $u->name,
                    'name' => $u->name,
                    'email' => $u->email,
                    'program_course' => $u->program,
                    'program' => $u->program,
                    'college' => $u->college,
                    'batch_year' => $u->batch_year,
                    'contact' => $u->phone ?? $u->contact_number,
                    'phone' => $u->phone,
                    'employment_status' => $u->employment_status,
                    'employment_reason' => $u->employment_reason,
                    'company' => $u->company,
                    'position' => $u->position,
                    'profile_photo_path' => $u->profile_photo_path,
                    'profile_photo_url' => $profileUrl,
                    'profile_picture_url' => $profileUrl,
                    'diploma_image_path' => $u->diploma_image_path,
                    'diploma_url' => $diplomaUrl,
                    'diploma_image_url' => $diplomaUrl,
                    'submitted_at' => $u->created_at,
                    'created_at' => $u->created_at,
                ];
            });

        return response()->json($pending);
    }

    protected function buildPublicUrl(?string $path): ?string
    {
        if (!$path) {
            return null;
        }

        $cleanPath = ltrim(str_replace('\\', '/', $path), '/');
        if (Str::startsWith($cleanPath, 'storage/')) {
            $cleanPath = substr($cleanPath, 8);
        }
        if (Str::startsWith($cleanPath, 'public/')) {
            $cleanPath = substr($cleanPath, 7);
        }

        return rtrim(config('app.url'), '/') . '/api/v1/media/' . $cleanPath;
    }

    public function updateAnnouncement(Request $request, $id)
    {
        $notification = Notification::whereNotNull('admin_id')->findOrFail($id);

        if (!$notification->group_key) {
            return response()->json([
                'message' => 'This notification cannot be edited as an announcement.',
            ], 400);
        }

        $validator = Validator::make($request->all(), [
            'title' => 'required|string|max:255',
            'message' => 'required|string',
            'type' => 'nullable|in:general,alert,deadline,document_feedback',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        $payload = [
            'title' => $request->input('title'),
            'message' => $request->input('message'),
            'type' => $request->input('type', $notification->type),
            'updated_at' => now(),
        ];

        $groupIds = $this->resolveAnnouncementGroupIds($notification);

        if ($groupIds->isEmpty()) {
            return response()->json([
                'message' => 'Announcement batch could not be resolved.',
            ], 404);
        }

        Notification::whereIn('id', $groupIds)->update($payload);

        $updatedGroup = Notification::whereIn('id', $groupIds)->get();
        $announcement = $this->formatAnnouncements($updatedGroup)->first();

        return response()->json([
            'message' => 'Announcement updated successfully.',
            'announcement' => $announcement,
        ]);
    }

    // List all announcements grouped by send batch
    public function announcements()
    {
        $notifications = Notification::whereNotNull('admin_id')
            ->orderByDesc('created_at')
            ->get();

        return response()->json($this->formatAnnouncements($notifications));
    }

    public function allStudents(Request $request)
    {
        $query = User::where('role', 'student');

        $filterable = ['batch_year', 'program', 'college', 'section'];
        foreach ($filterable as $column) {
            $rawValue = $request->input($column);
            if ($rawValue === null) {
                continue;
            }
            $value = trim((string) $rawValue);
            if ($value === '') {
                continue;
            }
            $query->where($column, $value);
        }

        $students = $query->get()->map(function ($student) {
            $student->status = $student->is_approved ? 'approved' : 'pending';
            return $student;
        });

        return response()->json($students);
    }

    public function filterOptions()
    {
        $students = User::query()->where('role', 'student');

        $batchYears = (clone $students)
            ->whereNotNull('batch_year')
            ->distinct()
            ->orderByDesc('batch_year')
            ->pluck('batch_year')
            ->values();

        $programRecords = Program::orderBy('name')
            ->get(['id', 'name', 'college_id'])
            ->map(function ($program) {
                return [
                    'id' => $program->id,
                    'name' => $program->name,
                    'college_id' => $program->college_id,
                    'source' => 'table',
                ];
            });

        $collegeRecords = College::orderBy('name')
            ->get(['id', 'name'])
            ->map(function ($college) {
                return [
                    'id' => $college->id,
                    'name' => $college->name,
                    'source' => 'table',
                ];
            });

        $sectionRecords = Section::with('program:id,name')
            ->orderBy('name')
            ->get()
            ->map(function ($section) {
                return [
                    'id' => $section->id,
                    'name' => $section->name,
                    'batch_year' => $section->batch_year,
                    'program_id' => $section->program_id,
                    'program_name' => optional($section->program)->name,
                    'source' => 'table',
                ];
            });

        $programNamesFromUsers = (clone $students)
            ->whereNotNull('program')
            ->select('program')
            ->distinct()
            ->orderBy('program')
            ->pluck('program')
            ->filter();

        $collegeNamesFromUsers = (clone $students)
            ->whereNotNull('college')
            ->select('college')
            ->distinct()
            ->orderBy('college')
            ->pluck('college')
            ->filter();

        $sectionCombosFromUsers = (clone $students)
            ->whereNotNull('section')
            ->select('section', 'program', 'batch_year')
            ->distinct()
            ->orderBy('section')
            ->get();

        $programs = collect($programRecords->values()->all());
        $colleges = collect($collegeRecords->values()->all());
        $sections = collect($sectionRecords->values()->all());

        $programNameIndex = $programs
            ->pluck('name')
            ->map(fn ($name) => Str::lower($name))
            ->filter()
            ->values();

        foreach ($programNamesFromUsers as $idx => $programName) {
            $normalized = Str::lower($programName);
            if (!$normalized || $programNameIndex->contains($normalized)) {
                continue;
            }
            $programs->push([
                'id' => 'user-program-' . ($idx + 1),
                'name' => $programName,
                'college_id' => null,
                'source' => 'users',
            ]);
            $programNameIndex->push($normalized);
        }

        $collegeNameIndex = $colleges
            ->pluck('name')
            ->map(fn ($name) => Str::lower($name))
            ->filter()
            ->values();

        foreach ($collegeNamesFromUsers as $idx => $collegeName) {
            $normalized = Str::lower($collegeName);
            if (!$normalized || $collegeNameIndex->contains($normalized)) {
                continue;
            }
            $colleges->push([
                'id' => 'user-college-' . ($idx + 1),
                'name' => $collegeName,
                'source' => 'users',
            ]);
            $collegeNameIndex->push($normalized);
        }

        $sectionNameIndex = $sections
            ->map(function ($section) {
                $programName = $section['program_name'] ?? '';
                $sectionName = $section['name'] ?? '';
                return Str::lower($sectionName . '|' . $programName);
            })
            ->filter()
            ->values();

        foreach ($sectionCombosFromUsers as $idx => $combo) {
            $sectionName = $combo->section;
            if (!$sectionName) {
                continue;
            }
            $programName = $combo->program;
            $key = Str::lower($sectionName . '|' . ($programName ?? ''));
            if ($key && $sectionNameIndex->contains($key)) {
                continue;
            }
            $sections->push([
                'id' => 'user-section-' . ($idx + 1),
                'name' => $sectionName,
                'batch_year' => $combo->batch_year,
                'program_id' => null,
                'program_name' => $programName,
                'source' => 'users',
            ]);
            if ($key) {
                $sectionNameIndex->push($key);
            }
        }

        return response()->json([
            'batch_years' => $batchYears,
            'programs' => $programs->sortBy('name', SORT_NATURAL | SORT_FLAG_CASE)->values(),
            'colleges' => $colleges->sortBy('name', SORT_NATURAL | SORT_FLAG_CASE)->values(),
            'sections' => $sections->sortBy('name', SORT_NATURAL | SORT_FLAG_CASE)->values(),
        ]);
    }

    public function studentProfile($id)
    {
        $student = User::with(['documents.requirement'])->findOrFail($id);
        $requirements = Requirement::all(); // All possible requirements

        // Map uploaded documents to requirements for easier display
        $studentDocuments = $student->documents->keyBy('requirement_id');
        $documentsWithStatus = $requirements->map(function ($requirement) use ($studentDocuments) {
            $document = $studentDocuments->get($requirement->id);
            if ($document) {
                // attach an accessible url for frontend convenience
                try {
                    $document->file_url = Storage::url($document->file_path);
                } catch (\Exception $e) {
                    $document->file_url = null;
                }
            }
            return [
                'requirement' => $requirement,
                'document' => $document ? $document : null,
            ];
        });

        $notifications = Notification::where('user_id', $student->id)->with('admin')->orderBy('created_at', 'desc')->get();

        return response()->json([
            'student' => $student,
            'documents_status' => $documentsWithStatus,
            'notifications' => $notifications,
        ]);
    }

    // Return students who have submitted documents grouped by program
    public function requirementsByProgram()
    {
        $studentsWithDocs = User::where('role', 'student')
            ->whereHas('documents')
            ->with(['documents.requirement'])
            ->get()
            ->map(function ($student) {
                $student->submitted_requirements = $student->documents->map(function ($d) {
                    return [
                        'requirement_id' => $d->requirement_id,
                        'requirement' => $d->requirement,
                        'status' => $d->status,
                        'uploaded_at' => $d->uploaded_at,
                    ];
                });
                return $student;
            });

        // Group by program (nullable program becomes 'Unknown')
        $grouped = $studentsWithDocs->groupBy(function ($s) {
            return $s->program ?? 'Unknown';
        });

        return response()->json($grouped->map(function ($group) {
            return $group->values();
        }));
    }

    public function approve($id)
    {
        $user = User::findOrFail($id);
        $user->update(['is_approved' => true]);
        return response()->json(['message' => 'User approved', 'user' => $user->fresh()]);
    }

    public function reject($id)
    {
        User::findOrFail($id)->delete();
        return response()->json(['message' => 'User rejected']);
    }

    public function reviewDocument(Request $request, $documentId)
    {
        $validator = Validator::make($request->all(), [
            'status' => 'required|in:approved,rejected',
            'admin_notes' => 'nullable|string|max:500',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        $document = Document::findOrFail($documentId);
        $document->update([
            'status' => $request->input('status'),
            'admin_notes' => $request->input('admin_notes'),
        ]);

        // Create a notification for the student so they can see admin feedback in their tracking
        try {
            $adminId = $request->user() ? $request->user()->id : null;
            $requirementName = $document->requirement ? $document->requirement->name : 'Requirement';
            $statusLabel = $request->input('status');
            $adminNotes = $request->input('admin_notes');

            $notification = Notification::create([
                'user_id' => $document->user_id,
                'admin_id' => $adminId,
                'title' => "{$requirementName} - {$statusLabel}",
                'message' => $adminNotes ? $adminNotes : "Your {$requirementName} was marked as {$statusLabel} by an administrator.",
                'type' => 'document_feedback',
            ]);
        } catch (\Exception $e) {
            // If notification creation fails, continue but log the error so admin action still succeeds
            logger()->error('Failed to create document review notification: ' . $e->getMessage());
            $notification = null;
        }

        return response()->json(['message' => 'Document reviewed successfully', 'document' => $document, 'notification' => $notification]);
    }

    public function sendNotification(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'user_id' => 'nullable|exists:users,id', // Can be null for general announcements
            'title' => 'required|string|max:255',
            'message' => 'required|string',
            'type' => 'in:general,alert,deadline,document_feedback',
            'target' => 'nullable|in:landing,students,student',
            'user_ids' => 'nullable|array',
            'user_ids.*' => 'integer|exists:users,id',
            'recipient_scope' => 'nullable|in:all,landing,batch,program,section,student',
            'batch_year' => 'nullable|string|max:255',
            'program' => 'nullable|string|max:255',
            'section' => 'nullable|string|max:255',
            'recipient_label' => 'nullable|string|max:255',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        $recipientScope = $this->inferRecipientScope($request);
        $groupKey = (string) Str::uuid();
        $recipientLabel = $this->resolveRecipientLabel($request, $recipientScope);

        $basePayload = [
            'admin_id' => $request->user()->id,
            'title' => $request->input('title'),
            'message' => $request->input('message'),
            'type' => $request->input('type', 'general'),
        ];

        $metaPayload = [
            'group_key' => $groupKey,
            'recipient_scope' => $recipientScope,
            'recipient_label' => $recipientLabel,
            'batch_year' => $request->input('batch_year') ?: null,
            'program' => $request->input('program') ?: null,
            'section' => $request->input('section') ?: null,
        ];

        $explicitUserIds = collect($request->input('user_ids', []))
            ->filter()
            ->unique()
            ->values();

        if ($explicitUserIds->isNotEmpty()) {
            $students = User::whereIn('id', $explicitUserIds)
                ->where('role', 'student')
                ->get();

            if ($students->isEmpty()) {
                return response()->json(['message' => 'No valid recipients found for this announcement.'], 404);
            }

            $recipientCount = $students->count();

            foreach ($students as $student) {
                Notification::create($basePayload + $metaPayload + [
                    'user_id' => $student->id,
                    'target' => 'student',
                    'recipient_count' => $recipientCount,
                ]);
            }

            return response()->json([
                'message' => 'Notification sent to selected recipients.',
                'recipients' => $students->count(),
            ]);
        }

        if ($request->filled('user_id')) {
            $notification = Notification::create($basePayload + $metaPayload + [
                'user_id' => $request->input('user_id'),
                'target' => $request->input('target', 'student'),
                'recipient_count' => 1,
            ]);

            return response()->json(['message' => 'Notification sent successfully', 'notification' => $notification]);
        }

        $recipientCount = $this->estimateBroadcastCount($recipientScope);

        $notification = Notification::create($basePayload + $metaPayload + [
            'user_id' => null,
            'target' => $request->input('target', 'students'),
            'recipient_count' => $recipientCount,
        ]);

        return response()->json(['message' => 'Notification sent successfully', 'notification' => $notification]);
    }

    public function dashboardStats()
    {
        $studentQuery = User::where('role', 'student');
        $totalStudents = (clone $studentQuery)->count();
        $approvedStudentsQuery = (clone $studentQuery)->where('is_approved', true);
        $approvedStudents = (clone $approvedStudentsQuery)->count();
        $pendingStudents = (clone $studentQuery)->where('is_approved', false)->count();
        $totalDocuments = Document::count();
        $pendingDocuments = Document::where('status', 'pending')->count();
        $approvedDocuments = Document::where('status', 'approved')->count();

        // Applications (from public Apply modal)
        $pendingApplications = \App\Models\Application::where('status', 'pending')->count();
        $approvedApplications = \App\Models\Application::where('status', 'accepted')->count();

        $programsCount = (clone $approvedStudentsQuery)
            ->whereNotNull('program')
            ->distinct('program')
            ->count('program');

        $collegesCount = (clone $approvedStudentsQuery)
            ->whereNotNull('college')
            ->distinct('college')
            ->count('college');

        return response()->json([
            'total_students' => $totalStudents,
            'approved_students' => $approvedStudents,
            'pending_students' => $pendingStudents,
            'programs_count' => $programsCount,
            'colleges_count' => $collegesCount,
            'total_documents' => $totalDocuments,
            'pending_documents' => $pendingDocuments,
            'approved_documents' => $approvedDocuments,
            'pending_applicants' => $pendingStudents,
            'approved_applicants' => $approvedApplications,
        ]);
    }

    public function requirementDefinitions()
    {
        $definitions = Requirement::orderBy('created_at', 'desc')->get();
        return response()->json($definitions);
    }

    public function createRequirement(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'name' => 'required|string|max:255',
            'description' => 'nullable|string',
            'is_active' => 'nullable|boolean',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        $requirement = Requirement::create([
            'name' => $request->input('name'),
            'description' => $request->input('description'),
            'is_active' => $request->input('is_active', true),
        ]);

        return response()->json($requirement, 201);
    }

    public function updateRequirement(Request $request, $id)
    {
        $requirement = Requirement::findOrFail($id);

        $validator = Validator::make($request->all(), [
            'name' => 'required|string|max:255',
            'description' => 'nullable|string',
            'is_active' => 'nullable|boolean',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        $requirement->update([
            'name' => $request->input('name'),
            'description' => $request->input('description'),
            'is_active' => $request->input('is_active', $requirement->is_active),
        ]);

        return response()->json($requirement->fresh());
    }

    public function activityLogs(Request $request)
    {
        $limit = (int) $request->input('limit', 10);
        $limit = max(1, min(50, $limit));

        $logs = ActivityLog::with('user')
            ->orderByDesc('created_at')
            ->limit($limit)
            ->get()
            ->map(function ($log) {
                $profilePath = optional($log->user)->profile_photo_path;
                $profileUrl = $this->buildPublicUrl($profilePath);
                return [
                    'id' => $log->id,
                    'alumni_id' => $log->user_id,
                    'alumni_name' => optional($log->user)->name,
                    'field' => $log->field,
                    'field_label' => $log->field_label,
                    'description' => $log->description,
                    'old_value' => $log->old_value,
                    'new_value' => $log->new_value,
                    'context' => $log->context,
                    'updated_at' => $log->created_at,
                    'profile_photo_path' => $profilePath,
                    'profile_photo_url' => $profileUrl,
                    'profile_picture_url' => $profileUrl,
                ];
            });

        return response()->json($logs);
    }

    protected function formatAnnouncements($notifications)
    {
        return $notifications
            ->groupBy(function ($notification) {
                return $this->deriveAnnouncementGroupKey($notification);
            })
            ->map(function ($items, $resolvedGroupKey) {
                /** @var Notification $first */
                $items = $items->sortBy('created_at');
                $first = $items->first();
                $targetedCount = $items->whereNotNull('user_id')->count();
                $recipientCount = $items
                    ->pluck('recipient_count')
                    ->filter(fn($value) => is_numeric($value))
                    ->first();
                $recipientCount = $recipientCount ?? ($targetedCount ?: null) ?? $items->count();

                return [
                    'id' => $first->id,
                    'group_key' => $resolvedGroupKey,
                    'title' => $first->title,
                    'message' => $first->message,
                    'type' => $first->type,
                    'target' => $first->target,
                    'recipient_scope' => $first->recipient_scope,
                    'recipient_label' => $first->recipient_label,
                    'batch_year' => $first->batch_year,
                    'program' => $first->program,
                    'section' => $first->section,
                    'recipient_count' => $recipientCount,
                    'audience_type' => $targetedCount > 0 ? 'targeted' : 'broadcast',
                    'created_at' => $first->created_at,
                    'updated_at' => $first->updated_at,
                    'notification_ids' => $items->pluck('id')->values(),
                ];
            })
            ->sortByDesc(function ($announcement) {
                $createdAt = $announcement['created_at'];
                return $createdAt ? $createdAt->timestamp : 0;
            })
            ->values();
    }

    protected function deriveAnnouncementGroupKey(Notification $notification): string
    {
        if ($this->usesModernGroupKey($notification->group_key)) {
            return $notification->group_key;
        }

        $timestamp = $notification->created_at
            ? $notification->created_at->format('Y-m-d H:i:s')
            : 'unknown';

        $fingerprint = implode('|', [
            $notification->admin_id,
            $notification->title,
            $notification->message,
            $notification->recipient_scope,
            $notification->recipient_label,
            $notification->batch_year,
            $notification->program,
            $notification->section,
            $timestamp,
        ]);

        return 'legacy-' . md5($fingerprint);
    }

    protected function usesModernGroupKey(?string $groupKey): bool
    {
        return !empty($groupKey) && !ctype_digit((string) $groupKey);
    }

    protected function resolveAnnouncementGroupIds(Notification $notification)
    {
        $query = Notification::query()->whereNotNull('admin_id');

        if ($this->usesModernGroupKey($notification->group_key)) {
            $query->where('group_key', $notification->group_key);
        } else {
            $query = $this->applyLegacyAnnouncementFilters($query, $notification);
        }

        return $query->pluck('id');
    }

    protected function applyLegacyAnnouncementFilters($query, Notification $reference)
    {
        $query->where('admin_id', $reference->admin_id)
            ->where('title', $reference->title)
            ->where('message', $reference->message)
            ->where('type', $reference->type ?? 'general')
            ->where('target', $reference->target ?? 'students');

        foreach (['recipient_scope', 'recipient_label', 'batch_year', 'program', 'section'] as $column) {
            $value = $reference->{$column};
            if ($value === null) {
                $query->whereNull($column);
            } else {
                $query->where($column, $value);
            }
        }

        if ($reference->created_at) {
            $query->whereBetween('created_at', [
                $reference->created_at->copy()->subSeconds(1),
                $reference->created_at->copy()->addSeconds(1),
            ]);
        }

        return $query;
    }
    protected function resolveRecipientLabel(Request $request, ?string $scope): string
    {
        if ($request->filled('recipient_label')) {
            return $request->input('recipient_label');
        }

        return match ($scope) {
            'landing' => 'Landing Page (Public)',
            'student' => 'Specific Student',
            'batch' => 'Batch ' . ($request->input('batch_year') ?: 'N/A'),
            'program' => $request->input('program') ?: 'Selected Program',
            'section' => $request->input('section') ?: 'Selected Section',
            default => 'All Alumni (General)',
        };
    }


    protected function inferRecipientScope(Request $request): string
    {
        if ($request->filled('recipient_scope')) {
            return $request->input('recipient_scope');
        }

        if ($request->input('target') === 'landing') {
            return 'landing';
        }

        if ($request->filled('user_id') || !empty($request->input('user_ids', []))) {
            return 'student';
        }

        return 'all';
    }
    protected function estimateBroadcastCount(?string $scope = null): ?int
    {
        if ($scope === 'landing') {
            return null;
        }

        return User::where('role', 'student')
            ->where('is_approved', true)
            ->count();
    }
}
