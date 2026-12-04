<?php

namespace App\Actions\Fortify;

use App\Concerns\PasswordValidationRules;
use App\Concerns\ProfileValidationRules;
use App\Enums\UserRole;
use App\Enums\UserStatus;
use App\Models\User;
use Illuminate\Support\Facades\Validator;
use Laravel\Fortify\Contracts\CreatesNewUsers;

class CreateNewUser implements CreatesNewUsers
{
    use PasswordValidationRules, ProfileValidationRules;

    /**
     * Validate and create a newly registered user.
     *
     * @param  array<string, mixed>  $input
     */
    public function create(array $input): User
    {
        $validated = Validator::make($input, [
            ...$this->profileRules(),
            'password' => $this->passwordRules(),
        ])->validate();

        $firstName = $validated['first_name'] ?? null;
        $lastName = $validated['last_name'] ?? '';

        if ($firstName === null && isset($validated['name'])) {
            $parts = preg_split('/\s+/', trim((string) $validated['name']), 2) ?: [''];
            $firstName = $parts[0];
            $lastName = $parts[1] ?? '';
        }

        return User::create([
            'first_name' => (string) $firstName,
            'last_name' => (string) $lastName,
            'email' => (string) $validated['email'],
            'phone' => isset($validated['phone']) && $validated['phone'] !== '' ? (string) $validated['phone'] : null,
            'password' => (string) $validated['password'],
            'role' => UserRole::Customer,
            'status' => UserStatus::Active,
        ]);
    }
}
