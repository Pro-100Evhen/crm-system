<?php

return [
    'cv' => [
        'max_kilobytes' => (int) env('JOB_APPLICATION_CV_MAX_KB', 5120),
        'allowed_mimes' => ['pdf', 'doc', 'docx'],
        'disk' => env('JOB_APPLICATION_CV_DISK', 'local'),
        'directory' => 'job-applications/cv',
    ],
];
