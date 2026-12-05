<?php

namespace App\Http\Middleware;

use App\Models\User;
use App\Services\AccountAccessService;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureAccountIsActive
{
    public function __construct(
        private readonly AccountAccessService $accountAccessService,
    ) {}

    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if ($user instanceof User
            && $this->accountAccessService->mustBlockAccess($user)
            && ! $this->accountAccessService->allowsAccessDuringBlock($user, $request)
        ) {
            return response()->json([
                'status' => 'error',
                'message' => $this->accountAccessService->blockMessage($user),
                'account_status' => $user->status,
            ], 403);
        }

        return $next($request);
    }
}
