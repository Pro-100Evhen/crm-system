<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\JobVacancyResource;
use App\Models\JobVacancy;
use App\Services\JobVacancyService;
use Illuminate\Http\JsonResponse;

class JobVacancyController extends Controller
{
    public function __construct(
        private readonly JobVacancyService $vacancies,
    ) {}

    public function index(): JsonResponse
    {
        return response()->json([
            'status' => 'success',
            'data' => JobVacancyResource::collection($this->vacancies->listPublished()),
        ]);
    }

    public function show(JobVacancy $vacancy): JsonResponse
    {
        $published = $this->vacancies->findPublished($vacancy->id);
        if (! $published) {
            abort(404);
        }

        return response()->json([
            'status' => 'success',
            'data' => new JobVacancyResource($published),
        ]);
    }
}
