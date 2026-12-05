<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\AttendanceAnalyticsRequest;
use App\Services\AttendanceAnalyticsService;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Carbon;

class AttendanceAnalyticsController extends Controller
{
    public function __construct(
        private readonly AttendanceAnalyticsService $analyticsService,
    ) {}

    public function __invoke(AttendanceAnalyticsRequest $request): JsonResponse
    {
        $validated = $request->validated();
        $period = $validated['period'];
        $filters = array_filter([
            'group_id' => $validated['group_id'] ?? null,
            'teacher_id' => $validated['teacher_id'] ?? null,
            'course_id' => $validated['course_id'] ?? null,
        ]);

        if ($period === AttendanceAnalyticsService::PERIOD_CUSTOM) {
            $data = $this->analyticsService->analyze(
                $period,
                null,
                Carbon::parse($validated['from']),
                Carbon::parse($validated['to']),
                $filters,
            );
        } else {
            $anchor = ! empty($validated['anchor'])
                ? Carbon::parse($validated['anchor'])
                : (! empty($validated['from']) ? Carbon::parse($validated['from']) : null);

            $data = $this->analyticsService->analyze($period, $anchor, null, null, $filters);
        }

        return response()->json([
            'status' => 'success',
            'data' => $data,
        ]);
    }
}
