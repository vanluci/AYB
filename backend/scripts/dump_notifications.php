<?php
require __DIR__ . '/../vendor/autoload.php';
$app = require_once __DIR__ . '/../bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

$notifications = App\Models\Notification::orderByDesc('id')
    ->take(10)
    ->get(['id', 'title', 'group_key', 'recipient_count', 'recipient_scope', 'recipient_label', 'user_id', 'created_at'])
    ->toArray();

echo json_encode($notifications, JSON_PRETTY_PRINT);
