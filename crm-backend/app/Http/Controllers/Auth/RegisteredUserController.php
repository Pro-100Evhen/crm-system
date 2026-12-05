<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\RegisterRequest;
use App\Services\RegistrationService;
use Illuminate\Auth\Events\Registered;
use Illuminate\Http\Response as BaseResponse;
use Illuminate\Support\Facades\Auth;

class RegisteredUserController extends Controller
{
    public function __construct(
        private readonly RegistrationService $registrationService,
    ) {}

    /**
     * Handle an incoming registration request.
     *
     * @throws \Illuminate\Validation\ValidationException
     */
    public function store(RegisterRequest $request): BaseResponse
    {
        if (! config('registration.enabled')) {
            abort(403, 'Registration is disabled');
        }

        $result = $this->registrationService->register($request->validated());

        event(new Registered($result['user']));

        Auth::login($result['user']);

        return response()->noContent();
    }
}
