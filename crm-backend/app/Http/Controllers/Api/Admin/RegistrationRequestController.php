<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\RegistrationRequestService;
use Illuminate\Http\JsonResponse;

class RegistrationRequestController extends Controller
{
    public function __construct(
        private readonly RegistrationRequestService $registrationRequests,
    ) {}

    public function index(): JsonResponse
    {
        return response()->json([
            'status' => 'success',
            'message' => 'Список заявок на реєстрацію отримано',
            'data' => $this->registrationRequests->listPending(),
        ]);
    }

    public function approve(User $user): JsonResponse
    {
        $approved = $this->registrationRequests->approve($user);

        return response()->json([
            'status' => 'success',
            'message' => 'Заявку схвалено',
            'data' => $approved,
        ]);
    }

    public function reject(User $user): JsonResponse
    {
        $rejected = $this->registrationRequests->reject($user);

        return response()->json([
            'status' => 'success',
            'message' => 'Заявку відхилено',
            'data' => $rejected,
        ]);
    }
}
