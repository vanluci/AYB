<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Document extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'requirement_id',
        'file_path',
        'file_name',
        'status',
        'admin_notes',
        'uploaded_at',
    ];

    protected $casts = ['uploaded_at' => 'datetime'];

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function requirement()
    {
        return $this->belongsTo(Requirement::class);
    }
}