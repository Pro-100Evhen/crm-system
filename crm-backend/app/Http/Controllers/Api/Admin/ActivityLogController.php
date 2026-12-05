<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Spatie\Activitylog\Models\Activity;

class ActivityLogController extends Controller
{
    private const SUBJECT_TYPE_MAP = [
        'student' => \App\Models\User::class,
        'user' => \App\Models\User::class,
        'group' => \App\Models\Group::class,
        'payment' => \App\Models\Payment::class,
    ];

    /**
     * Получить список всех действий в системе.
     */
    public function index(Request $request): JsonResponse
    {
        try {
            $query = Activity::query()
                ->with(['causer' => fn ($q) => $q->select('id', 'name')])
                ->latest();

            $search = trim((string) $request->query('search', ''));
            if ($search !== '') {
                $like = '%'.$search.'%';
                $query->where(function ($builder) use ($like) {
                    $builder
                        ->where('description', 'like', $like)
                        ->orWhere('event', 'like', $like)
                        ->orWhere('subject_type', 'like', $like)
                        ->orWhereRaw('CAST(subject_id AS CHAR) like ?', [$like])
                        ->orWhereHas('causer', fn ($causer) => $causer->where('name', 'like', $like));
                });
            }

            $event = strtolower(trim((string) $request->query('event', '')));
            if (in_array($event, ['created', 'updated', 'deleted'], true)) {
                $query->where('event', $event);
            }

            $subject = strtolower(trim((string) $request->query('subject', '')));
            if ($subject !== '' && $subject !== 'all' && isset(self::SUBJECT_TYPE_MAP[$subject])) {
                $query->where('subject_type', self::SUBJECT_TYPE_MAP[$subject]);
            }

            $logs = $query->paginate(10);

            return response()->json([
                'status' => 'success',
                'data' => $logs,
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Получить историю изменений для конкретной модели (например, только по студенту #1).
     *
     * @param  string  $modelType  ('student', 'user', 'group')
     */
    public function showByModel(string $modelType, int $modelId): JsonResponse
    {
        // Карта соответствия коротких имен полным путям классов моделей
        $modelsMap = self::SUBJECT_TYPE_MAP;

        $className = $modelsMap[strtolower($modelType)] ?? null;

        if (! $className) {
            return response()->json([
                'status' => 'error',
                'message' => 'Тип модели не поддерживается',
            ], 404);
        }

        $logs = Activity::where('subject_type', $className)
            ->where('subject_id', $modelId)
            ->with(['causer' => fn ($q) => $q->select('id', 'name')])
            ->latest()
            ->get();

        return response()->json([
            'status' => 'success',
            'data' => $logs,
        ]);
    }

    /**
     * Очистка старых логов (опционально).
     */
    public function clean(): JsonResponse
    {
        // Удаляет логи старше срока, указанного в конфиге activitylog.php
        \Illuminate\Support\Facades\Artisan::call('activitylog:clean');

        return response()->json([
            'status' => 'success',
            'data' => null,
            'message' => 'Старые логи успешно удалены',
        ]);
    }
}
