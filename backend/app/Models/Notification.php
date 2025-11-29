<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

/**
 * @property int $id
 * @property int|null $user_id
 * @property int|null $admin_id
 * @property string|null $title
 * @property string|null $message
 * @property string|null $type
 * @property string|null $target
 * @property string|null $group_key
 * @property string|null $recipient_scope
 * @property string|null $recipient_label
 * @property string|null $batch_year
 * @property string|null $program
 * @property string|null $section
 * @property int|null $recipient_count
 * @property \Illuminate\Support\Carbon $created_at
 * @property \Illuminate\Support\Carbon $updated_at
 */
class Notification extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'admin_id',
        'title',
        'message',
        'is_read',
        'type',
        'target',
        'group_key',
        'recipient_scope',
        'recipient_label',
        'batch_year',
        'program',
        'section',
        'recipient_count',
    ];

    protected $casts = ['is_read' => 'boolean'];

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function admin()
    {
        return $this->belongsTo(User::class, 'admin_id');
    }
}