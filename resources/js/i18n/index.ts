import { ar } from './ar';
import { fr, type TranslationDictionary } from './fr';

export type Locale = 'fr' | 'ar';
export type TextDirection = 'ltr' | 'rtl';

type DotNestedKeys<T, Prefix extends string = ''> = {
    [K in keyof T & string]: T[K] extends string
        ? `${Prefix}${K}`
        : DotNestedKeys<T[K], `${Prefix}${K}.`>;
}[keyof T & string];

export type TranslationKey = DotNestedKeys<TranslationDictionary>;

export const dictionaries: Record<Locale, TranslationDictionary> = {
    fr,
    ar,
};

function resolvePath(dict: TranslationDictionary, key: string): string {
    const parts = key.split('.');
    let current: unknown = dict;

    for (const part of parts) {
        if (current && typeof current === 'object' && part in current) {
            current = (current as Record<string, unknown>)[part];
        } else {
            return key;
        }
    }

    return typeof current === 'string' ? current : key;
}

export function translate(
    locale: Locale,
    key: TranslationKey,
    params?: Record<string, string | number>,
): string {
    const dict = dictionaries[locale] ?? dictionaries.fr;
    let value = resolvePath(dict, key);

    if (params) {
        for (const [paramKey, paramValue] of Object.entries(params)) {
            value = value.replaceAll(`{${paramKey}}`, String(paramValue));
        }
    }

    return value;
}
