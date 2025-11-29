<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
class Program extends Model
{
    use HasFactory;
    protected $fillable = ['college_id', 'name'];
    public function college()
    {
        return $this->belongsTo(College::class);
    }
    public function sections()
    {
        return $this->hasMany(Section::class);
    }
}
