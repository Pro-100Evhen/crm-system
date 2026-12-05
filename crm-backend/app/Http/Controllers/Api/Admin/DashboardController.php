<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Services\DashboardService;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Log;

class DashboardController extends Controller
{
    public function __construct(
        private readonly DashboardService $dashboardService,
    ) {}

    public function getStats(): JsonResponse
    {
        try {
            return response()->json([
                'status' => 'success',
                'data' => $this->dashboardService->getStats(),
            ]);
        } catch (\Exception $e) {
            Log::error('Dashboard Error: '.$e->getMessage());

            return response()->json([
                'status' => 'error',
                'message' => 'Помилка завантаження даних дашборду: '.$e->getMessage(),
            ], 500);
        }
    }
}
