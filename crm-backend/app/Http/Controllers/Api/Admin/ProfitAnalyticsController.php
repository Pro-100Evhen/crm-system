<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\ProfitAnalyticsRequest;
use App\Services\ProfitAnalyticsService;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Carbon;

class ProfitAnalyticsController extends Controller
{
    public function __construct(
        private readonly ProfitAnalyticsService $analyticsService,
    ) {}

    public function __invoke(ProfitAnalyticsRequest $request): JsonResponse
    {
        $validated = $request->validated();
        $period = $validated['period'];

        if ($period === ProfitAnalyticsService::PERIOD_CUSTOM) {
            $data = $this->analyticsService->analyze(
                $period,
                null,
                Carbon::parse($validated['from']),
                Carbon::parse($validated['to']),
            );
        } else {
            $anchor = ! empty($validated['anchor'])
                ? Carbon::parse($validated['anchor'])
                : (! empty($validated['from']) ? Carbon::parse($validated['from']) : null);

            $data = $this->analyticsService->analyze($period, $anchor);
        }

        return response()->json([
            'status' => 'success',
            'data' => $data,
        ]);
    }
}
