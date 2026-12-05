<?php

namespace App\Http\Middleware;

use App\Models\User;
use App\Services\StudentAccessService;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsurePasswordIsReset
{
    public function __construct(
        private readonly StudentAccessService $studentAccessService,
    ) {}

    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if ($user instanceof User
            && $this->studentAccessService->mustResetPassword($user)
            && ! $this->studentAccessService->allowsAccessDuringPasswordReset($user, $request)
        ) {
            return response()->json([
                'status' => 'error',
                'message' => 'Потрібно змінити пароль перед продовженням роботи.',
            ], 403);
        }

        return $next($request);
    }
}
