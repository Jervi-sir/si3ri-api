<?php

namespace App\Policies;

use App\Models\Store;
use App\Models\User;

class StorePolicy
{
    public function manage(User $user, Store $store): bool
    {
        return $store->owner_id === $user->id || $user->isAdmin();
    }
}
