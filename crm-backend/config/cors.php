<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Cross-Origin Resource Sharing (CORS) Configuration
    |--------------------------------------------------------------------------
    */

    'paths' => ['api/*', 'sanctum/csrf-cookie', 'login', 'logout', 'register', 'broadcasting/auth', 'api/broadcasting/auth'],

    'allowed_methods' => ['*'],

    // Указываем конкретные адреса фронтенда (обязательно для supports_credentials)
    'allowed_origins' => array_values(array_filter(array_map(
        'trim',
        explode(',', env('FRONTEND_URL', 'http://localhost:5173,http://localhost:4173,http://127.0.0.1:5173,http://127.0.0.1:4173'))
    ))),

    // Local dev: Vite may use 5174+ if 5173 is busy (strictPort: false)
    'allowed_origins_patterns' => filter_var(env('APP_DEBUG', false), FILTER_VALIDATE_BOOLEAN)
        ? [
            '#^https?://localhost(:\d+)?$#',
            '#^https?://127\.0\.0\.1(:\d+)?$#',
        ]
        : [],

    'allowed_headers' => ['*'],

    'exposed_headers' => [],

    'max_age' => 0,

    // КРИТИЧНО: разрешаем передачу куки и заголовков авторизации
    'supports_credentials' => true,

];
