<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Course;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CourseController extends Controller
{
    /**
     * Каталог шаблонів курсів (для довідника; розклад працює через group-courses).
     */
    public function index(Request $request): JsonResponse
    {
        $courses = Course::query()
            ->orderBy('name')
            ->get(['id', 'name', 'code', 'color', 'description', 'category', 'level']);

        return response()->json([
            'status' => 'success',
            'data' => $courses,
        ]);
    }
}
