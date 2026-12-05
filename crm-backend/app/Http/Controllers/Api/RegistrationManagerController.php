<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Support\ManagerNameAbbreviation;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class RegistrationManagerController extends Controller
{
    public function search(Request $request): JsonResponse
    {
        if (! config('registration.enabled')) {
            abort(404);
        }

        $validated = $request->validate([
            'q' => ['required', 'string', 'min:2', 'max:120'],
        ]);

        $query = trim($validated['q']);

        $managers = User::query()
            ->role('manager')
            ->where('status', User::STATUS_ACTIVE)
            ->where('name', 'like', '%'.$query.'%')
            ->orderBy('name')
            ->limit(10)
            ->get(['id', 'name'])
            ->map(fn (User $manager) => [
                'id' => $manager->id,
                'name' => $manager->name,
                'abbreviation' => ManagerNameAbbreviation::fromName($manager->name),
            ])
            ->values()
            ->all();

        return response()->json([
            'status' => 'success',
            'data' => $managers,
        ]);
    }
}
