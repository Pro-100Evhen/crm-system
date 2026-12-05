<?php

namespace Tests\Feature\Api;

use Tests\TestCase;

class DbConnectionProbeTest extends TestCase
{
    public function test_reports_active_database_name(): void
    {
        $this->assertSame(
            'crm_business_test',
            config('database.connections.mysql.database'),
            'Tests must use crm_business_test, not crm_business',
        );
    }
}
