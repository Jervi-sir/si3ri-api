import { Head, Link } from '@inertiajs/react';
import { Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useTranslation } from '@/hooks/use-translation';
import PublicLayout from '@/layouts/PublicLayout';
import { formatDzd } from '@/lib/gold-math';

interface Plan {
    id: string;
    name: string;
    slug: string;
    price_dzd: string;
    duration_days: number;
    features: string[];
}

export default function Pricing({ plans }: { plans: Plan[] }) {
    const { t } = useTranslation();

    return (
        <PublicLayout>
            <Head title={t('pricing.head_title')} />

            <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
                <div className="mb-12 max-w-2xl">
                    <span className="text-xs font-semibold tracking-wider text-primary uppercase">
                        {t('pricing.eyebrow')}
                    </span>
                    <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
                        {t('pricing.title')}
                    </h1>
                    <p className="mt-3 text-sm text-muted-foreground">
                        {t('pricing.subtitle')}
                    </p>
                </div>

                <div className="grid gap-6 md:grid-cols-3">
                    {plans.map((plan, idx) => (
                        <div
                            key={plan.id}
                            className={`flex flex-col justify-between border p-8 ${
                                idx === 1
                                    ? 'border-primary bg-foreground text-background'
                                    : 'border-border bg-card text-foreground'
                            }`}
                        >
                            <div>
                                <h2 className="text-lg font-bold">
                                    {plan.name}
                                </h2>
                                <div
                                    dir="ltr"
                                    className="mt-4 w-fit text-3xl font-bold tabular-nums"
                                >
                                    {formatDzd(plan.price_dzd)}
                                </div>
                                <div
                                    className={`mt-1 text-xs ${idx === 1 ? 'text-background/70' : 'text-muted-foreground'}`}
                                >
                                    {t('pricing.duration_days', {
                                        days: plan.duration_days,
                                    })}
                                </div>

                                <ul className="mt-6 flex flex-col gap-3 border-t border-current/15 pt-6 text-sm">
                                    {plan.features.map((feat) => (
                                        <li
                                            key={feat}
                                            className="flex items-start gap-2"
                                        >
                                            <Check className="mt-0.5 size-4 shrink-0 text-primary" />
                                            <span>{feat}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>

                            <Button
                                asChild
                                className={`mt-8 w-full rounded-none ${
                                    idx === 1
                                        ? 'bg-primary text-primary-foreground hover:bg-[#A68538]'
                                        : ''
                                }`}
                            >
                                <Link href="/register">
                                    {t('pricing.choose_plan')}
                                </Link>
                            </Button>
                        </div>
                    ))}
                </div>
            </section>
        </PublicLayout>
    );
}
