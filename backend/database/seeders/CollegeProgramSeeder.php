<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class CollegeProgramSeeder extends Seeder
{
    public function run(): void
    {
        $colleges = [
            'College of Arts and Sciences' => ['Bachelor of Arts in Political Science'],
            'College of Business and Management' => ['Bachelor of Science in Entrepreneurship', 'Bachelor of Science in Tourism Management', 'Bachelor of Science in Hospitality Management'],
            'College of Computer Studies' => ['Bachelor of Science in Information Technology', 'Bachelor of Science Computer Engineering'],
            'College of Criminal Justice Education' => ['Bachelor of Science in Criminology'],
            'College of Teacher Education' => ['Bachelor of Secondary Education', 'Bachelor of Elementary Education'],
            'Institute of Fisheries' => ['Bachelor of Science in Fisheries'],
        ];

        foreach ($colleges as $collegeName => $programNames) {
            $collegeId = DB::table('colleges')->insertGetId([
                'name' => $collegeName,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
            foreach ($programNames as $programName) {
                $programId = DB::table('programs')->insertGetId([
                    'college_id' => $collegeId,
                    'name' => $programName,
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
                // Seed generic sections for recent five years
                for ($year = (int) date('Y') - 4; $year <= (int) date('Y'); $year++) {
                    DB::table('sections')->insert([
                        'program_id' => $programId,
                        'name' => 'Section A',
                        'batch_year' => $year,
                        'created_at' => now(),
                        'updated_at' => now(),
                    ]);
                }
            }
        }
    }
}
