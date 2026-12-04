import { Languages } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useTranslation } from '@/hooks/use-translation';

export default function LanguageSwitcher({
    className,
}: {
    className?: string;
}) {
    const { locale, setLocale, t } = useTranslation();
    const nextLocale = locale === 'fr' ? 'ar' : 'fr';

    return (
        <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setLocale(nextLocale)}
            className={`rounded-none px-2.5 text-xs font-semibold ${className ?? ''}`}
            title={t('common.language_toggle')}
            aria-label={t('common.language_toggle')}
        >
            <Languages className="size-3.5" />
            <span>{locale === 'fr' ? 'عربي' : 'FR'}</span>
        </Button>
    );
}
