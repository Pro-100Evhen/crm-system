<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreJobVacancyRequest;
use App\Http\Requests\Admin\UpdateJobVacancyRequest;
use App\Http\Resources\JobVacancyResource;
use App\Models\JobVacancy;
use App\Services\JobVacancyService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class JobVacancyController extends Controller
{
    public function __construct(
        private readonly JobVacancyService $vacancies,
    ) {}

    public function index(): JsonResponse
    {
        return response()->json([
            'status' => 'success',
            'data' => JobVacancyResource::collection($this->vacancies->listForAdmin()),
        ]);
    }

    public function store(StoreJobVacancyRequest $request): JsonResponse
    {
        $vacancy = $this->vacancies->create($request->validated(), $request->user());

        return response()->json([
            'status' => 'success',
            'message' => 'Вакансію створено.',
            'data' => new JobVacancyResource($vacancy),
        ], 201);
    }

    public function update(UpdateJobVacancyRequest $request, JobVacancy $vacancy): JsonResponse
    {
        $updated = $this->vacancies->update($vacancy, $request->validated());

        return response()->json([
            'status' => 'success',
            'message' => 'Вакансію оновлено.',
            'data' => new JobVacancyResource($updated),
        ]);
    }

    public function destroy(Request $request, JobVacancy $vacancy): JsonResponse
    {
        $this->vacancies->delete($vacancy);

        return response()->json([
            'status' => 'success',
            'message' => 'Вакансію видалено.',
        ]);
    }
}
