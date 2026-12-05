<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Chat media upload limit (kilobytes)
    |--------------------------------------------------------------------------
    |
    | Must stay at or below PHP upload_max_filesize / post_max_size in Docker/prod.
    |
    */

    'media_max_kilobytes' => (int) env('CHAT_MEDIA_MAX_KB', 524288),

];
