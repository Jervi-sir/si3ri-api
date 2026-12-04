import { router, usePage } from '@inertiajs/react';
import { useCallback, useEffect } from 'react';
import {
    translate,
    type Locale,
    type TextDirection,
    type TranslationKey,
} from '@/i18n';

interface LocaleSharedProps {
    [key: string]: unknown;
    locale?: string;
    dir?: string;
}

export function useTranslation() {
    const page = usePage<LocaleSharedProps>();
    const locale: Locale = page.props.locale === 'ar' ? 'ar' : 'fr';
    const dir: TextDirection = locale === 'ar' ? 'rtl' : 'ltr';
    const isRtl = dir === 'rtl';

    useEffect(() => {
        if (typeof document === 'undefined') {
            return;
        }
        document.documentElement.lang = locale;
        document.documentElement.dir = dir;
    }, [dir, locale]);

    const t = useCallback(
        (key: TranslationKey, params?: Record<string, string | number>) =>
            translate(locale, key, params),
        [locale],
    );

    const setLocale = useCallback((nextLocale: Locale) => {
        if (typeof document !== 'undefined') {
            document.documentElement.lang = nextLocale;
            document.documentElement.dir = nextLocale === 'ar' ? 'rtl' : 'ltr';
        }

        router.post(
            '/locale',
            { locale: nextLocale },
            {
                preserveScroll: true,
                preserveState: true,
            },
        );
    }, []);

    return { t, locale, dir, isRtl, setLocale };
}
