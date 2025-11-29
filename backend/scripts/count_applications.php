<?php
require __DIR__ . '/../vendor/autoload.php';
$app = require_once __DIR__ . '/../bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

use App\Models\Application;

$count = Application::count();
echo "APPLICATION_COUNT=" . $count . PHP_EOL;
$rows = Application::orderBy('id','desc')->take(5)->get()->toArray();
echo json_encode($rows, JSON_PRETTY_PRINT) . PHP_EOL;
