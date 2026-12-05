<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rules\File;

class StoreJobApplicationRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $maxKb = (int) config('job_applications.cv.max_kilobytes', 5120);
        $mimes = config('job_applications.cv.allowed_mimes', ['pdf', 'doc', 'docx']);

        return [
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'lowercase', 'email', 'max:255'],
            'phone' => ['nullable', 'string', 'max:32'],
            'cover_letter' => ['required', 'string', 'max:5000'],
            'cv' => [
                'required',
                File::types($mimes)->max($maxKb),
            ],
        ];
    }
}
