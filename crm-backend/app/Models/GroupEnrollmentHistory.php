<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class GroupEnrollmentHistory extends Model
{
    public const ACTION_JOIN = 'join';

    public const ACTION_TRANSFER = 'transfer';

    public const ACTION_REMOVE = 'remove';

    public const ACTION_ARCHIVE = 'archive';

    public const ACTION_TUITION_UPDATE = 'tuition_update';

    protected $table = 'group_enrollment_history';

    protected $fillable = [
        'student_id',
        'from_group_id',
        'to_group_id',
        'action',
        'monthly_fee_before',
        'monthly_fee_after',
        'performed_by',
        'notes',
        'occurred_at',
    ];

    protected function casts(): array
    {
        return [
            'monthly_fee_before' => 'decimal:2',
            'monthly_fee_after' => 'decimal:2',
            'occurred_at' => 'datetime',
        ];
    }

    public function student(): BelongsTo
    {
        return $this->belongsTo(User::class, 'student_id');
    }

    public function fromGroup(): BelongsTo
    {
        return $this->belongsTo(Group::class, 'from_group_id');
    }

    public function toGroup(): BelongsTo
    {
        return $this->belongsTo(Group::class, 'to_group_id');
    }

    public function performer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'performed_by');
    }
}
