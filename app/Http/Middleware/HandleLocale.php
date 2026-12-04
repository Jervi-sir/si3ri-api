<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\App;
use Illuminate\Support\Facades\View;
use Symfony\Component\HttpFoundation\Response;

class HandleLocale
{
    /** @var array<int, string> */
    public const array SUPPORTED = ['fr', 'ar'];

    /**
     * Handle an incoming request.
     *
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $candidate = $request->session()->get('locale')
            ?? $request->cookie('locale')
            ?? 'fr';

        $locale = is_string($candidate) && in_array($candidate, self::SUPPORTED, true)
            ? $candidate
            : 'fr';

        App::setLocale($locale);
        View::share('locale', $locale);
        View::share('dir', $locale === 'ar' ? 'rtl' : 'ltr');

        return $next($request);
    }
}
