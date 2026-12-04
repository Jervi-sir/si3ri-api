import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, MapPin, Phone, ShieldCheck, Store } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useTranslation } from '@/hooks/use-translation';
import type { TranslationKey } from '@/i18n';
import PublicLayout from '@/layouts/PublicLayout';
import { formatDzd, ORIGIN_LABELS } from '@/lib/gold-math';

interface ProductDetail {
    id: string;
    name: string;
    slug: string;
    description: string | null;
    category_name: string | null;
    purity: string | null;
    origin: string;
    weight_grams: string | null;
    pricing_mode: string;
    craftsmanship_fee_dzd: string;
    computed_price_dzd: string | null;
    media: Array<{ id: string; url: string; type: string }>;
    store: {
        name: string;
        slug: string;
        wilaya_code: string;
        wilaya_name: string | null;
        phone: string | null;
    };
}

export default function ProductShow({
    product,
    is_preview = false,
    manage_url = null,
}: {
    product: ProductDetail;
    is_preview?: boolean;
    manage_url?: string | null;
}) {
    const { t } = useTranslation();
    const [activeIndex, setActiveIndex] = useState(0);
    const activeImage = product.media[activeIndex] ?? product.media[0];

    const originLabel = (originKey: string): string => {
        if (
            originKey === 'algerian' ||
            originKey === 'italian' ||
            originKey === 'turkish' ||
            originKey === 'imported'
        ) {
            return t(`gold.origin_${originKey}` as TranslationKey);
        }
        return ORIGIN_LABELS[originKey] ?? originKey;
    };

    return (
        <PublicLayout>
            <Head title={`${product.name} - Si3ri`} />

            <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
                {(is_preview || manage_url) && (
                    <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border border-primary/40 bg-accent px-4 py-3 text-xs">
                        <div>
                            {is_preview ? (
                                <span>
                                    <strong>
                                        {t('product.preview_badge')}
                                    </strong>{' '}
                                    {t('product.preview_note')}
                                </span>
                            ) : (
                                <span>
                                    <strong>
                                        {t('product.client_preview_badge')}
                                    </strong>{' '}
                                    {t('product.client_preview_note')}
                                </span>
                            )}
                        </div>
                        {manage_url && (
                            <Button
                                size="sm"
                                variant="outline"
                                asChild
                                className="rounded-none bg-card"
                            >
                                <Link href={manage_url}>
                                    {t('product.back_to_catalog')}
                                </Link>
                            </Button>
                        )}
                    </div>
                )}

                <Link
                    href="/marketplace"
                    className="mb-6 inline-flex items-center gap-1.5 text-xs font-medium tracking-wider text-muted-foreground uppercase hover:text-foreground"
                >
                    <ArrowLeft className="size-3.5 rtl:rotate-180" />
                    {t('product.back_to_catalog')}
                </Link>

                <div className="grid gap-10 lg:grid-cols-12">
                    <div className="flex flex-col gap-3 lg:col-span-6">
                        <div className="flex aspect-square items-center justify-center border border-border bg-card">
                            {activeImage ? (
                                <img
                                    src={activeImage.url}
                                    alt={product.name}
                                    className="size-full object-cover"
                                />
                            ) : (
                                <Store className="size-16 text-muted-foreground/30" />
                            )}
                        </div>
                        {product.media.length > 1 && (
                            <div className="grid grid-cols-5 gap-2">
                                {product.media.map((media, idx) => (
                                    <button
                                        key={media.id}
                                        type="button"
                                        onClick={() => setActiveIndex(idx)}
                                        className={`aspect-square border bg-card transition-all ${
                                            idx === activeIndex
                                                ? 'border-primary ring-1 ring-primary'
                                                : 'border-border opacity-70 hover:opacity-100'
                                        }`}
                                    >
                                        <img
                                            src={media.url}
                                            alt={`${product.name} ${idx + 1}`}
                                            className="size-full object-cover"
                                        />
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="flex flex-col gap-6 lg:col-span-6">
                        <div className="border-b border-border pb-6">
                            <div className="flex items-center gap-2">
                                {product.category_name && (
                                    <Badge
                                        variant="outline"
                                        className="rounded-none"
                                    >
                                        {product.category_name}
                                    </Badge>
                                )}
                                {product.purity && (
                                    <Badge
                                        variant="secondary"
                                        className="rounded-none uppercase"
                                    >
                                        {product.purity}
                                    </Badge>
                                )}
                                <Badge
                                    variant="secondary"
                                    className="rounded-none"
                                >
                                    {originLabel(product.origin)}
                                </Badge>
                            </div>

                            <h1 className="mt-3 text-3xl font-bold tracking-tight">
                                {product.name}
                            </h1>

                            <div
                                dir="ltr"
                                className="mt-4 w-fit text-3xl font-bold text-primary tabular-nums"
                            >
                                {formatDzd(product.computed_price_dzd)}
                            </div>
                            <p className="mt-1 text-xs text-muted-foreground">
                                {product.pricing_mode === 'weight_based'
                                    ? t('product.weight_based_note')
                                    : t('product.fixed_note')}
                            </p>
                        </div>

                        <div className="grid grid-cols-2 gap-4 border border-border bg-card p-4 text-sm">
                            <div>
                                <div className="text-xs text-muted-foreground">
                                    {t('product.weight_label')}
                                </div>
                                <div
                                    dir="ltr"
                                    className="mt-1 w-fit font-semibold tabular-nums"
                                >
                                    {product.weight_grams
                                        ? `${Number(product.weight_grams).toFixed(2)} g`
                                        : '-'}
                                </div>
                            </div>
                            <div>
                                <div className="text-xs text-muted-foreground">
                                    {t('product.craftsmanship_label')}
                                </div>
                                <div
                                    dir="ltr"
                                    className="mt-1 w-fit font-semibold tabular-nums"
                                >
                                    {formatDzd(product.craftsmanship_fee_dzd)}
                                </div>
                            </div>
                        </div>

                        {product.description && (
                            <p className="text-sm leading-relaxed text-muted-foreground">
                                {product.description}
                            </p>
                        )}

                        {/* Store Contact Box */}
                        <div className="border border-border bg-card p-5">
                            <div className="flex items-center justify-between">
                                <div>
                                    <div className="flex items-center gap-1.5 font-semibold">
                                        <ShieldCheck className="size-4 text-primary" />
                                        {product.store.name}
                                    </div>
                                    <div className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                                        <MapPin className="size-3.5" />
                                        {product.store.wilaya_code} -{' '}
                                        {product.store.wilaya_name}
                                    </div>
                                </div>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    asChild
                                    className="rounded-none"
                                >
                                    <Link
                                        href={`/stores/${product.store.slug}`}
                                    >
                                        {t('product.view_store')}
                                    </Link>
                                </Button>
                            </div>
                            {product.store.phone && (
                                <Button
                                    asChild
                                    className="mt-4 w-full rounded-none bg-foreground text-background hover:bg-foreground/90"
                                >
                                    <a href={`tel:${product.store.phone}`}>
                                        <Phone data-icon="inline-start" />
                                        {t('product.contact_jeweler', {
                                            phone: product.store.phone,
                                        })}
                                    </a>
                                </Button>
                            )}
                        </div>
                    </div>
                </div>
            </section>
        </PublicLayout>
    );
}
