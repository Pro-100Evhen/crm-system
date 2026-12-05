<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\JobApplicationResource;
use App\Models\JobApplication;
use App\Services\JobApplicationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;

class JobApplicationController extends Controller
{
    public function __construct(
        private readonly JobApplicationService $applications,
    ) {}

    public function index(): JsonResponse
    {
        return response()->json([
            'status' => 'success',
            'data' => JobApplicationResource::collection($this->applications->listPending()),
        ]);
    }

    public function approve(JobApplication $application): JsonResponse
    {
        $approved = $this->applications->approve($application, request()->user());

        return response()->json([
            'status' => 'success',
            'message' => 'Заявку схвалено. Обліковий запис викладача створено.',
            'data' => new JobApplicationResource($approved),
        ]);
    }

    public function reject(JobApplication $application): JsonResponse
    {
        $rejected = $this->applications->reject($application, request()->user());

        return response()->json([
            'status' => 'success',
            'message' => 'Заявку відхилено.',
            'data' => new JobApplicationResource($rejected),
        ]);
    }

    public function downloadCv(JobApplication $application): StreamedResponse
    {
        $path = $this->applications->cvDownloadPath($application);
        if ($path === null) {
            abort(404, 'CV file not found.');
        }

        $disk = $this->applications->cvDisk();

        return Storage::disk($disk)->download($path, $application->cv_original_name);
    }
}
