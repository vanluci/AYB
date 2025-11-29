<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
class Section extends Model
{
    use HasFactory;
    protected $fillable = ['program_id', 'name', 'batch_year'];
    public function program()
    {
        return $this->belongsTo(Program::class);
    }
}
