<?php

namespace Tests\Unit;

use App\Support\HomeworkMediaRules;
use Illuminate\Http\UploadedFile;
use Tests\TestCase;

class HomeworkMediaRulesTest extends TestCase
{
    public function test_allows_common_homework_archives_by_mime(): void
    {
        $cases = [
            ['homework.zip', 'application/zip'],
            ['homework.rar', 'application/vnd.rar'],
            ['homework.rar', 'application/x-rar-compressed'],
            ['homework.7z', 'application/x-7z-compressed'],
            ['homework.tar.gz', 'application/gzip'],
            ['homework.tgz', 'application/x-gzip'],
        ];

        foreach ($cases as [$name, $mime]) {
            $file = UploadedFile::fake()->create($name, 64, $mime);
            $this->assertTrue(HomeworkMediaRules::isAllowed($file), "Expected {$name} with {$mime} to be allowed");
        }
    }

    public function test_allows_archive_when_mime_is_octet_stream_but_extension_is_allowed(): void
    {
        $file = UploadedFile::fake()->create('homework.rar', 64, 'application/octet-stream');

        $this->assertTrue(HomeworkMediaRules::isAllowed($file));
    }

    public function test_rejects_executable_files_even_with_allowed_archive_extension(): void
    {
        $file = UploadedFile::fake()->create('malware.exe', 64, 'application/octet-stream');

        $this->assertFalse(HomeworkMediaRules::isAllowed($file));
    }

    public function test_rejects_unknown_extension_with_generic_mime(): void
    {
        $file = UploadedFile::fake()->create('notes.txt', 64, 'application/octet-stream');

        $this->assertFalse(HomeworkMediaRules::isAllowed($file));
    }

    public function test_resolves_tar_gz_extension(): void
    {
        $file = UploadedFile::fake()->create('archive.tar.gz', 64, 'application/gzip');

        $this->assertSame('tar.gz', HomeworkMediaRules::resolveExtension($file));
        $this->assertTrue(HomeworkMediaRules::isAllowed($file));
    }
}
