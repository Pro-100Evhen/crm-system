<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Schedule\TeacherSalaryPreviewRequest;
use App\Http\Requests\Schedule\TeacherWorkloadRequest;
use App\Services\TeacherWorkloadAnalyticsService;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Carbon;

class TeacherWorkloadController extends Controller
{
    public function __construct(
        private readonly TeacherWorkloadAnalyticsService $analyticsService,
    ) {}

    public function workload(TeacherWorkloadRequest $request): JsonResponse
    {
        $validated = $request->validated();
        $anchor = ! empty($validated['from'])
            ? Carbon::parse($validated['from'])
            : null;

        $summary = $this->analyticsService->summaryForPeriod(
            $validated['period'],
            $anchor,
        );

        $teacherId = isset($validated['teacher_id']) ? (int) $validated['teacher_id'] : null;

        if ($teacherId !== null) {
            ['from' => $from, 'to' => $to] = $this->analyticsService->resolvePeriodBounds(
                $validated['period'],
                $anchor,
            );
            $summary['selected_teacher'] = [
                'teacher_id' => $teacherId,
                'lessons_count' => $this->analyticsService->countForTeacher($teacherId, $from, $to),
                'hours' => $this->analyticsService->hoursForTeacherActiveGroups($teacherId, $from, $to),
            ];
        }

        return response()->json([
            'status' => 'success',
            'data' => $summary,
        ]);
    }

    public function salaryPreview(TeacherSalaryPreviewRequest $request): JsonResponse
    {
        $validated = $request->validated();
        $anchor = ! empty($validated['from'])
            ? Carbon::parse($validated['from'])
            : null;

        $data = $this->analyticsService->salaryPreview(
            (int) $validated['teacher_id'],
            $validated['period'],
            (float) $validated['rate'],
            $anchor,
        );

        return response()->json([
            'status' => 'success',
            'data' => $data,
        ]);
    }
}
