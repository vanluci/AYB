<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;
use App\Models\Document;
use App\Models\ActivityLog;

class User extends Authenticatable
{
    /** @use HasFactory<\Database\Factories\UserFactory> */
    use HasApiTokens, HasFactory, Notifiable;

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'email',
        'program',
        'password',
        'role',
        'is_approved',
        'profile_photo_path',
        'address',
        'phone',
        'gender',
        'batch_year',
        'employment_status',
        'employment_reason',
        'company',
        'position',
        'college',
        'section',
        'awards',
        'certifications',
        'diploma_image_path',
        'college_id',
        'program_id',
        'section_id',
    ];

    /**
     * The attributes that should be hidden for serialization.
     *
     * @var list<string>
     */
    protected $hidden = [
        'password',
        'remember_token',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    /**
     * The attributes that should be cast to native types.
     *
     * @var array<string,string>
     */
    protected $casts = [
        'email_verified_at' => 'datetime',
        'password' => 'hashed',
        'awards' => 'array',
        'certifications' => 'array',
    ];

    /**
     * Documents uploaded by the user.
     */
    public function documents()
    {
        return $this->hasMany(Document::class);
    }

    public function college()
    {
        return $this->belongsTo(\App\Models\College::class);
    }
    public function program()
    {
        return $this->belongsTo(\App\Models\Program::class);
    }
    public function section()
    {
        return $this->belongsTo(\App\Models\Section::class);
    }

    public function activityLogs()
    {
        return $this->hasMany(ActivityLog::class);
    }
}
