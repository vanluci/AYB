<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Str;

class AlumniController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = $this->applyDirectoryFilters($this->baseDirectoryQuery(), $request);

        if ($request->filled('q')) {
            $needle = Str::lower($request->get('q'));
            $wildcard = "%{$needle}%";
            $query->where(function ($inner) use ($wildcard) {
                $inner->whereRaw('LOWER(name) like ?', [$wildcard])
                    ->orWhereRaw('LOWER(email) like ?', [$wildcard])
                    ->orWhereRaw('LOWER(program) like ?', [$wildcard])
                    ->orWhereRaw('LOWER(college) like ?', [$wildcard])
                    ->orWhereRaw('LOWER(section) like ?', [$wildcard]);
            });
        } elseif ($request->filled('name')) {
            $name = $request->get('name');
            $query->where('name', 'like', "%{$name}%");
        }

        $perPage = (int) $request->get('per_page', 30);
        if ($request->boolean('all')) {
            $perPage = max($query->count(), 1);
        }
        $perPage = max(10, min($perPage, 500));

        $alumni = $query
            ->select($this->directorySelectColumns())
            ->orderBy('name')
            ->paginate($perPage);

        return response()->json($alumni);
    }

    public function directory(Request $request): JsonResponse
    {
        $records = $this->baseDirectoryQuery()
            ->select($this->directorySelectColumns())
            ->orderBy('name')
            ->get();

        return response()->json([
            'data' => $records,
        ]);
    }

    public function suggestions(Request $request): JsonResponse
    {
        $request->validate([
            'q' => 'required|string|min:1',
            'limit' => 'nullable|integer|min:1|max:25',
        ]);

        $limit = (int) $request->get('limit', 8);
        $limit = max(1, min($limit, 25));
        $needle = Str::lower($request->get('q'));
        $wildcard = "%{$needle}%";

        $query = $this->applyDirectoryFilters($this->baseDirectoryQuery(), $request);
        $query->where(function ($inner) use ($wildcard) {
            $inner->whereRaw('LOWER(name) like ?', [$wildcard])
                ->orWhereRaw('LOWER(email) like ?', [$wildcard])
                ->orWhereRaw('LOWER(program) like ?', [$wildcard])
                ->orWhereRaw('LOWER(college) like ?', [$wildcard])
                ->orWhereRaw('LOWER(section) like ?', [$wildcard]);
        });

        $results = $query
            ->select([
                'id',
                'name',
                'email',
                'batch_year',
                'program',
                'college',
                'section',
                'employment_status',
                'profile_photo_path',
            ])
            ->orderBy('name')
            ->limit($limit)
            ->get();

        return response()->json([
            'data' => $results,
        ]);
    }

    protected function baseDirectoryQuery(): Builder
    {
        return User::query()
            ->where('role', '!=', 'admin')
            ->where(function ($w) {
                $w->where('is_approved', true)->orWhere('status', 'approved');
            });
    }

    protected function applyDirectoryFilters(Builder $query, Request $request): Builder
    {
        if ($request->filled('batch_year')) {
            $query->where('batch_year', $request->integer('batch_year'));
        }
        if ($request->filled('program_id')) {
            $query->where('program_id', $request->integer('program_id'));
        } elseif ($request->filled('program')) {
            $program = $request->get('program');
            $query->where('program', 'like', "%{$program}%");
        }
        if ($request->filled('college_id')) {
            $query->where('college_id', $request->integer('college_id'));
        } elseif ($request->filled('college')) {
            $college = $request->get('college');
            $query->where(function ($inner) use ($college) {
                $inner->where('college', 'like', "%{$college}%")
                    ->orWhere('program', 'like', "%{$college}%");
            });
        }
        if ($request->filled('section_id')) {
            $query->where('section_id', $request->integer('section_id'));
        } elseif ($request->filled('section')) {
            $section = $request->get('section');
            $query->where('section', 'like', "%{$section}%");
        }
        if ($request->filled('employment_status')) {
            $query->where('employment_status', $request->get('employment_status'));
        }

        return $query;
    }

    protected function directorySelectColumns(): array
    {
        return [
            'id',
            'name',
            'email',
            'batch_year',
            'program',
            'program_id',
            'college',
            'college_id',
            'section',
            'section_id',
            'employment_status',
            'employment_reason',
            'company',
            'position',
            'contact',
            'contact_number',
            'phone',
            'phone_number',
            'profile_photo_path',
            'updated_at',
            'created_at',
        ];
    }
}
