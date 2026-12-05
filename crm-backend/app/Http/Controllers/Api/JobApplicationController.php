<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreJobApplicationRequest;
use App\Http\Resources\JobApplicationResource;
use App\Models\JobVacancy;
use App\Services\JobApplicationService;
use Illuminate\Http\JsonResponse;

class JobApplicationController extends Controller
{
    public function __construct(
        private readonly JobApplicationService $applications,
    ) {}

    public function store(StoreJobApplicationRequest $request, JobVacancy $vacancy): JsonResponse
    {
        $application = $this->applications->submit(
            $vacancy,
            $request->validated(),
            $request->file('cv'),
        );

        return response()->json([
            'status' => 'success',
            'message' => 'Заявку надіслано. Очікуйте рішення адміністратора.',
            'data' => new JobApplicationResource($application),
        ], 201);
    }
}
