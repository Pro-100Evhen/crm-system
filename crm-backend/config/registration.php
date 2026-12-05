<?php

$flag = env('REGISTRATION_ENABLED');

return [
    /*
    |--------------------------------------------------------------------------
    | Public registration
    |--------------------------------------------------------------------------
    |
    | When REGISTRATION_ENABLED is set in .env, that value is used.
    | Otherwise registration is enabled only in local and testing environments.
    |
    */
    'enabled' => $flag !== null
        ? filter_var($flag, FILTER_VALIDATE_BOOL)
        : in_array(env('APP_ENV'), ['local', 'testing'], true),
];
