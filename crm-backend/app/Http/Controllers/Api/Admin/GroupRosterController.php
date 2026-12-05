<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\BulkGroupRosterRequest;
use App\Http\Requests\Admin\StoreGroupWaitlistRequest;
use App\Http\Requests\Admin\TransferGroupStudentRequest;
use App\Http\Requests\Admin\UpdateGroupRosterStudentRequest;
use App\Models\Group;
use App\Models\User;
use App\Services\GroupRosterService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class GroupRosterController extends Controller
{
    public function __construct(
        private readonly GroupRosterService $rosterService,
    ) {}

    public function show(Group $group, Request $request): JsonResponse
    {
        return response()->json([
            'status' => 'success',
            'data' => $this->rosterService->buildManagementPayload($group, $request->user()),
        ]);
    }

    public function studentProfile(Group $group, User $student, Request $request): JsonResponse
    {
        return response()->json([
            'status' => 'success',
            'data' => $this->rosterService->studentProfile($group, $student, $request->user()),
        ]);
    }

    public function updateStudent(UpdateGroupRosterStudentRequest $request, Group $group, User $student): JsonResponse
    {
        /** @var User $actor */
        $actor = $request->user();
        $this->rosterService->updateStudentInGroup($group, $student, $request->validated(), $actor);

        return response()->json([
            'status' => 'success',
            'message' => 'Дані студента оновлено',
            'data' => $this->rosterService->buildManagementPayload($group, $actor),
        ]);
    }

    public function transfer(TransferGroupStudentRequest $request, Group $group, User $student): JsonResponse
    {
        /** @var User $actor */
        $actor = $request->user();
        $toGroup = Group::query()->findOrFail((int) $request->validated('to_group_id'));
        $this->rosterService->transferStudent($group, $student, $toGroup, $actor);

        return response()->json([
            'status' => 'success',
            'message' => 'Студента переведено',
            'data' => $this->rosterService->buildManagementPayload($group, $actor),
        ]);
    }

    public function archive(Request $request, Group $group, User $student): JsonResponse
    {
        /** @var User $actor */
        $actor = $request->user();
        $this->rosterService->archiveStudentFromGroup($group, $student, $actor);

        return response()->json([
            'status' => 'success',
            'message' => 'Студента архівовано в групі',
            'data' => $this->rosterService->buildManagementPayload($group, $actor),
        ]);
    }

    public function bulk(BulkGroupRosterRequest $request, Group $group): JsonResponse
    {
        $payload = $request->validated();
        $studentIds = array_map('intval', $payload['student_ids']);
        /** @var User $actor */
        $actor = $request->user();

        if ($payload['action'] === 'transfer') {
            $this->rosterService->bulkTransfer($studentIds, $group, (int) $payload['to_group_id'], $actor);
        } else {
            $this->rosterService->bulkUpdateMonthlyFee($group, $studentIds, (float) $payload['monthly_fee'], $actor);
        }

        return response()->json([
            'status' => 'success',
            'message' => 'Масову дію виконано',
            'data' => $this->rosterService->buildManagementPayload($group, $actor),
        ]);
    }

    public function storeWaitlist(StoreGroupWaitlistRequest $request, Group $group): JsonResponse
    {
        $student = User::students()->findOrFail((int) $request->validated('student_id'));
        $this->rosterService->addToWaitlist($group, $student);

        return response()->json([
            'status' => 'success',
            'message' => 'Студента додано до списку очікування',
            'data' => $this->rosterService->buildManagementPayload($group, $request->user()),
        ], 201);
    }

    public function destroyWaitlist(Request $request, Group $group, User $student): JsonResponse
    {
        $this->rosterService->removeFromWaitlist($group, $student);

        return response()->json([
            'status' => 'success',
            'message' => 'Студента видалено зі списку очікування',
            'data' => $this->rosterService->buildManagementPayload($group, $request->user()),
        ]);
    }

    public function enrollFromWaitlist(Request $request, Group $group, User $student): JsonResponse
    {
        /** @var User $actor */
        $actor = $request->user();
        $this->rosterService->enrollFromWaitlist($group, $student, $actor);

        return response()->json([
            'status' => 'success',
            'message' => 'Студента зараховано зі списку очікування',
            'data' => $this->rosterService->buildManagementPayload($group, $actor),
        ]);
    }
}
