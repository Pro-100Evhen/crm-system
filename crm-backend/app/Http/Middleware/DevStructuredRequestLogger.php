<?php

namespace App\Http\Middleware;

use App\Support\StructuredLog;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class DevStructuredRequestLogger
{
    public function handle(Request $request, Closure $next): Response
    {
        if (! StructuredLog::enabled()) {
            return $next($request);
        }

        $startedAt = microtime(true);

        /** @var Response $response */
        $response = $next($request);

        $durationMs = (int) round((microtime(true) - $startedAt) * 1000);
        $level = $response->getStatusCode() >= 500 ? 'error' : ($response->getStatusCode() >= 400 ? 'warn' : 'info');

        $requestData = null;
        if (! in_array($request->method(), ['GET', 'HEAD', 'OPTIONS'], true)) {
            $requestData = $request->except(['password', 'password_confirmation', 'current_password']);
        }

        StructuredLog::write($level, 'api request', [
            'requestMethod' => $request->method(),
            'requestPath' => '/'.$request->path(),
            'requestDuration' => $durationMs,
            'requestData' => $requestData ?: null,
            'responseStatus' => $response->getStatusCode(),
            'data' => [
                'query' => $request->query(),
                'userId' => $request->user()?->id,
                'ip' => $request->ip(),
            ],
        ]);

        return $response;
    }
}
