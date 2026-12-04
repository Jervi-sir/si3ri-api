<?php

namespace App\Http\Controllers;

use App\Http\Middleware\HandleLocale;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class LocaleController extends Controller
{
    public function __invoke(Request $request): RedirectResponse|JsonResponse
    {
        $validated = $request->validate([
            'locale' => ['required', 'string', Rule::in(HandleLocale::SUPPORTED)],
        ]);

        $locale = (string) $validated['locale'];
        $dir = $locale === 'ar' ? 'rtl' : 'ltr';

        $request->session()->put('locale', $locale);

        $cookie = cookie(
            name: 'locale',
            value: $locale,
            minutes: 60 * 24 * 365,
            httpOnly: false,
        );

        if ($request->wantsJson() && ! $request->header('X-Inertia')) {
            return response()->json([
                'locale' => $locale,
                'dir' => $dir,
            ])->withCookie($cookie);
        }

        return back()->withCookie($cookie);
    }
}
