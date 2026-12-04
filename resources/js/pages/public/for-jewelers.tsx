import { Head, Link } from '@inertiajs/react';
import {
    ArrowRight,
    Calculator,
    Lock,
    RefreshCw,
    ShieldCheck,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useTranslation } from '@/hooks/use-translation';
import PublicLayout from '@/layouts/PublicLayout';

export default function ForJewelers() {
    const { t } = useTranslation();

    const pillars = [
        {
            icon: RefreshCw,
            title: t('for_jewelers.pillar_1_title'),
            body: t('for_jewelers.pillar_1_body'),
        },
        {
            icon: Lock,
            title: t('for_jewelers.pillar_2_title'),
            body: t('for_jewelers.pillar_2_body'),
        },
        {
            icon: Calculator,
            title: t('for_jewelers.pillar_3_title'),
            body: t('for_jewelers.pillar_3_body'),
        },
        {
            icon: ShieldCheck,
            title: t('for_jewelers.pillar_4_title'),
            body: t('for_jewelers.pillar_4_body'),
        },
    ];

    return (
        <PublicLayout>
            <Head title={t('for_jewelers.head_title')} />

            <section className="border-b border-border bg-card">
                <div className="mx-auto max-w-5xl px-4 py-20 sm:px-6 lg:px-8">
                    <span className="text-xs font-semibold tracking-wider text-primary uppercase">
                        {t('for_jewelers.eyebrow')}
                    </span>
                    <h1 className="mt-3 text-4xl font-bold tracking-tight sm:text-5xl">
                        {t('for_jewelers.title')}
                    </h1>
                    <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground">
                        {t('for_jewelers.subtitle')}
                    </p>
                    <div className="mt-8 flex flex-wrap gap-3">
                        <Button
                            size="lg"
                            asChild
                            className="rounded-none bg-primary text-primary-foreground hover:bg-[#A68538]"
                        >
                            <Link href="/register">
                                {t('for_jewelers.cta_register')}
                                <ArrowRight
                                    data-icon="inline-end"
                                    className="rtl:rotate-180"
                                />
                            </Link>
                        </Button>
                        <Button
                            size="lg"
                            variant="outline"
                            asChild
                            className="rounded-none"
                        >
                            <Link href="/pricing">
                                {t('for_jewelers.cta_pricing')}
                            </Link>
                        </Button>
                    </div>
                </div>
            </section>

            <section className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
                <div className="grid gap-6 md:grid-cols-2">
                    {pillars.map((pillar) => {
                        const Icon = pillar.icon;

                        return (
                            <div
                                key={pillar.title}
                                className="border border-border bg-card p-6"
                            >
                                <Icon className="size-6 text-primary" />
                                <h2 className="mt-4 text-lg font-bold">
                                    {pillar.title}
                                </h2>
                                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                                    {pillar.body}
                                </p>
                            </div>
                        );
                    })}
                </div>
            </section>
        </PublicLayout>
    );
}
