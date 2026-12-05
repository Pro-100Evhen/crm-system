<?php

namespace Tests;

use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Http\Middleware\ValidateCsrfToken;
use Illuminate\Foundation\Testing\TestCase as BaseTestCase;

abstract class TestCase extends BaseTestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        $database = (string) config('database.connections.mysql.database');
        if ($database !== 'crm_business_test') {
            $this->fail(
                "Tests must run against crm_business_test, not «{$database}». "
                .'Check phpunit.xml <env force="true"> for DB_DATABASE.',
            );
        }

        $this->withoutMiddleware(ValidateCsrfToken::class);
        $this->withoutVite();
        $this->seed(RoleSeeder::class);
    }
}
