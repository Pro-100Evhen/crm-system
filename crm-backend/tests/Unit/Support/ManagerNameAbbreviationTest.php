<?php

namespace Tests\Unit\Support;

use App\Support\ManagerNameAbbreviation;
use PHPUnit\Framework\TestCase;

class ManagerNameAbbreviationTest extends TestCase
{
    public function test_builds_initials_from_full_name(): void
    {
        $this->assertSame('ІП', ManagerNameAbbreviation::fromName('Іван Петренко'));
        $this->assertSame('ОК', ManagerNameAbbreviation::fromName('Олена Коваленко'));
    }

    public function test_returns_empty_string_for_blank_name(): void
    {
        $this->assertSame('', ManagerNameAbbreviation::fromName('   '));
    }
}
