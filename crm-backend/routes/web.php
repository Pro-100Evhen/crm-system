<?php

use Illuminate\Support\Facades\Broadcast;
use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return response()->json([
        'status' => 'ok',
        'message' => 'CRM API',
    ]);
});

require __DIR__.'/auth.php';

Broadcast::routes(['middleware' => ['auth:sanctum']]);
