<?php

use Illuminate\Auth\AuthenticationException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        channels: __DIR__.'/../routes/channels.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        // Sanctum SPA: сесія з /login (web) має працювати на /api/*
        $middleware->statefulApi();

        // Sanctum SPA: клієнт викликає GET /sanctum/csrf-cookie, далі надсилає X-XSRF-TOKEN на stateful-запити.
        // Широкі винятки (api/*, login, register) прибираємо; додавайте сюди лише точкові URI для інтеграцій без CSRF (напр. вебхуки).
        $middleware->validateCsrfTokens(except: []);

        $middleware->alias([
            'role' => \Spatie\Permission\Middleware\RoleMiddleware::class,
            'permission' => \Spatie\Permission\Middleware\PermissionMiddleware::class,
            'role_or_permission' => \Spatie\Permission\Middleware\RoleOrPermissionMiddleware::class,
        ]);

        $middleware->append(\App\Http\Middleware\DevStructuredRequestLogger::class);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->render(function (AuthenticationException $e, Request $request) {
            if ($request->is('api/user')) {
                return response()->json([
                    'status' => 'unauthorized',
                    'data' => null,
                ]);
            }

            return null;
        });
    })->create();
