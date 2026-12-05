<?php

namespace App\Support;

use Illuminate\Http\UploadedFile;

final class HomeworkMediaRules
{
    /** @var list<string> */
    public const ALLOWED_EXTENSIONS = [
        'pdf',
        'doc',
        'docx',
        'jpg',
        'jpeg',
        'png',
        'webp',
        'mp4',
        'webm',
        'mov',
        'zip',
        'rar',
        '7z',
        'tar',
        'gz',
        'tgz',
        'tar.gz',
    ];

    /** @var list<string> */
    private const BLOCKED_EXTENSIONS = [
        'exe',
        'bat',
        'cmd',
        'com',
        'msi',
        'scr',
        'sh',
        'bash',
        'php',
        'phtml',
        'js',
        'jar',
        'app',
        'deb',
        'rpm',
    ];

    /** @var list<string> */
    private const HOMEWORK_MIMES = [
        'video/mp4',
        'video/webm',
        'video/quicktime',
        'application/pdf',
        'image/jpeg',
        'image/png',
        'image/webp',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/zip',
        'application/x-zip-compressed',
        'application/vnd.rar',
        'application/x-rar-compressed',
        'application/x-rar',
        'application/x-7z-compressed',
        'application/x-tar',
        'application/gzip',
        'application/x-gzip',
    ];

    /** @var list<string> */
    private const GENERIC_MIMES = [
        'application/octet-stream',
        'application/x-empty',
    ];

    /**
     * @var array<string, list<string>>
     */
    private const EXTENSION_MIMES = [
        'zip' => ['application/zip', 'application/x-zip-compressed'],
        'rar' => ['application/vnd.rar', 'application/x-rar-compressed', 'application/x-rar'],
        '7z' => ['application/x-7z-compressed'],
        'tar' => ['application/x-tar'],
        'gz' => ['application/gzip', 'application/x-gzip'],
        'tgz' => ['application/gzip', 'application/x-gzip'],
        'tar.gz' => ['application/gzip', 'application/x-gzip'],
    ];

    public static function isAllowed(UploadedFile $file): bool
    {
        $extension = self::resolveExtension($file);

        if ($extension === '' || in_array($extension, self::BLOCKED_EXTENSIONS, true)) {
            return false;
        }

        $mime = strtolower((string) $file->getMimeType());

        if (in_array($mime, self::HOMEWORK_MIMES, true)) {
            return true;
        }

        if (! in_array($extension, self::ALLOWED_EXTENSIONS, true)) {
            return false;
        }

        $expectedMimes = self::EXTENSION_MIMES[$extension] ?? [];

        return in_array($mime, self::GENERIC_MIMES, true)
            || in_array($mime, $expectedMimes, true);
    }

    public static function resolveExtension(UploadedFile $file): string
    {
        $name = strtolower($file->getClientOriginalName());

        if (str_ends_with($name, '.tar.gz')) {
            return 'tar.gz';
        }

        return strtolower($file->getClientOriginalExtension() ?: $file->extension());
    }

    /**
     * @return list<string>
     */
    public static function allowedExtensions(): array
    {
        return self::ALLOWED_EXTENSIONS;
    }
}
