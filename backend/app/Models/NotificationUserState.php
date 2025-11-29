<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class NotificationUserState extends Model
{
    use HasFactory;

    protected $fillable = [
        'notification_id',
        'user_id',
        'dismissed_at',
        'read_at',
    ];

    protected $casts = [
        'dismissed_at' => 'datetime',
        'read_at' => 'datetime',
    ];

    public function notification()
    {
        return $this->belongsTo(Notification::class);
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }
}
