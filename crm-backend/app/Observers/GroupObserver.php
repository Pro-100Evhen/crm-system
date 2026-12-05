<?php

namespace App\Observers;

use App\Models\Group;

class GroupObserver
{
    public function saving(Group $group): void
    {
        if (! $group->isDirty('status')) {
            return;
        }

        if ($group->status === 'finished' && $group->archived_at === null) {
            $group->archived_at = now();
        }
    }
}
