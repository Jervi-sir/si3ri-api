import { Head, Link } from '@inertiajs/react';
import {
    ArrowDown,
    ArrowRight,
    Award,
    ChevronLeft,
    ChevronRight,
    Coins,
    ExternalLink,
    Mail,
    MapPin,
    Monitor,
    Pause,
    Phone,
    Play,
    ShieldCheck,
    Sparkles,
    Store,
    User,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import AlgeriaStoresMap, {
    type MapStoreItem,
} from '@/components/algeria-stores-map';
import ScrollReveal from '@/components/scroll-reveal';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useTranslation } from '@/hooks/use-translation';
import type { TranslationKey } from '@/i18n';
import PublicLayout from '@/layouts/PublicLayout';
import { DIRECTION_LABELS, formatDzd, ORIGIN_LABELS } from '@/lib/gold-math';

interface StoreProduct {
    id: string;
    name: string;
    slug: string;
    description: string | null;
    category_name: string | null;
    purity: string | null;
    origin: string;
    weight_grams: string | null;
    pricing_mode: string;
    computed_price_dzd: string | null;
    image_url: string | null;
    is_promoted?: boolean;
}

interface OtherStoreItem {
    id: string;
    name: string;
    slug: string;
    wilaya_code: string;
    wilaya_name: string | null;
    address: string | null;
    logo_url: string | null;
    products_count: number;
}

interface StorefrontProps {
    store: {
        id: string;
        name: string;
        slug: string;
        description: string | null;
        wilaya_code: string;
        wilaya_name: string | null;
        address: string | null;
        phone: string | null;
        email: string | null;
        latitude: string | null;
        longitude: string | null;
        logo_url: string | null;
        cover_url: string | null;
        owner_name: string | null;
        verified_at: string | null;
    };
    gold_prices: Array<{
        id: string;
        purity: string;
        origin: string;
        direction: string;
        current_price_dzd: string;
        updated_at: string | null;
    }>;
    products: StoreProduct[];
    other_stores?: OtherStoreItem[];
}

export default function Storefront({
    store,
    gold_prices,
    products,
    other_stores = [],
}: StorefrontProps) {
    const { t } = useTranslation();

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

    const directionLabel = (dirKey: string): string => {
        if (dirKey === 'sell') {
            return t('store_front.direction_sell');
        }
        if (dirKey === 'buy') {
            return t('store_front.direction_buy');
        }
        return DIRECTION_LABELS[dirKey] ?? dirKey;
    };

    const [selectedCategory, setSelectedCategory] = useState<string>('all');
    const [activeSlide, setActiveSlide] = useState(0);
    const [isPaused, setIsPaused] = useState(false);
    const [isHoveringHero, setIsHoveringHero] = useState(false);

    const promotedProducts = useMemo(
        () => products.filter((p) => p.is_promoted),
        [products],
    );

    const safeSlideIndex =
        promotedProducts.length > 0 ? activeSlide % promotedProducts.length : 0;
    const activePromoted = promotedProducts[safeSlideIndex] ?? null;

    useEffect(() => {
        if (promotedProducts.length <= 1 || isPaused || isHoveringHero) {
            return;
        }
        if (
            typeof window !== 'undefined' &&
            window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ) {
            return;
        }

        const timer = window.setInterval(() => {
            setActiveSlide((i) => (i + 1) % promotedProducts.length);
        }, 6000);

        return () => window.clearInterval(timer);
    }, [promotedProducts.length, isPaused, isHoveringHero]);

    function prevSlide() {
        if (promotedProducts.length <= 1) return;
        setActiveSlide(
            (i) => (i - 1 + promotedProducts.length) % promotedProducts.length,
        );
    }

    function nextSlide() {
        if (promotedProducts.length <= 1) return;
        setActiveSlide((i) => (i + 1) % promotedProducts.length);
    }

    const categories = useMemo(() => {
        const set = new Set<string>();
        for (const p of products) {
            if (p.category_name) {
                set.add(p.category_name);
            }
        }
        return Array.from(set);
    }, [products]);

    const filteredProducts = useMemo(() => {
        if (selectedCategory === 'all') {
            return products;
        }
        return products.filter((p) => p.category_name === selectedCategory);
    }, [products, selectedCategory]);

    const mapStoreItem: MapStoreItem = useMemo(
        () => ({
            id: store.id,
            name: store.name,
            slug: store.slug,
            description: store.description,
            wilaya_code: store.wilaya_code,
            wilaya_name: store.wilaya_name,
            address: store.address,
            phone: store.phone,
            latitude: store.latitude,
            longitude: store.longitude,
            gold_prices_count: gold_prices.length,
            products_count: products.length,
        }),
        [gold_prices.length, products.length, store],
    );

    const googleMapsUrl =
        store.latitude && store.longitude
            ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${store.latitude},${store.longitude}`)}`
            : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${store.name} ${store.address ?? ''} ${store.wilaya_name ?? ''} Algérie`)}`;

    const heroFallbackImage = store.cover_url ?? products[0]?.image_url ?? null;

    return (
        <PublicLayout>
            <Head title={t('store_front.head_title', { store: store.name })} />

            {/* 1. FULL-SCREEN EDITORIAL HERO (PROMOTED CAROUSEL FIRST) */}
            <section
                aria-label={t('store_front.hero_aria')}
                onMouseEnter={() => setIsHoveringHero(true)}
                onMouseLeave={() => setIsHoveringHero(false)}
                className="relative flex min-h-[calc(100svh-6.5rem)] flex-col justify-between border-b border-border bg-gradient-to-br from-background via-card to-secondary/50"
            >
                <div className="mx-auto grid w-full max-w-7xl flex-1 items-center gap-10 px-4 py-10 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8 lg:py-14">
                    {/* Left Editorial Column */}
                    <div className="flex flex-col justify-center lg:col-span-6">
                        <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-widest text-primary uppercase">
                            <ShieldCheck className="size-4" />
                            <span>
                                {activePromoted
                                    ? t('store_front.featured_selection', {
                                          store: store.name,
                                      })
                                    : t('store_front.verified_house', {
                                          wilaya:
                                              store.wilaya_name ??
                                              store.wilaya_code,
                                      })}
                            </span>
                        </div>

                        {activePromoted ? (
                            <div
                                key={activePromoted.id}
                                className="animate-hero-slide"
                            >
                                <h1 className="mt-4 text-4xl font-bold tracking-tight text-foreground sm:text-5xl lg:text-6xl lg:leading-[1.06]">
                                    {activePromoted.name}
                                </h1>

                                <p className="mt-5 max-w-lg text-sm leading-relaxed text-muted-foreground sm:text-base">
                                    {activePromoted.description ||
                                        t(
                                            'store_front.featured_fallback_desc',
                                            {
                                                store: store.name,
                                                wilaya:
                                                    store.wilaya_name ??
                                                    store.wilaya_code,
                                            },
                                        )}
                                </p>

                                <div className="mt-5 flex flex-wrap items-center gap-2">
                                    {activePromoted.purity && (
                                        <Badge className="rounded-none bg-foreground px-2.5 py-1 text-xs text-background uppercase">
                                            {activePromoted.purity}
                                        </Badge>
                                    )}
                                    <Badge
                                        variant="outline"
                                        className="rounded-none px-2.5 py-1 text-xs"
                                    >
                                        {originLabel(activePromoted.origin)}
                                    </Badge>
                                    {activePromoted.weight_grams && (
                                        <Badge
                                            variant="secondary"
                                            dir="ltr"
                                            className="rounded-none px-2.5 py-1 text-xs tabular-nums"
                                        >
                                            {Number(
                                                activePromoted.weight_grams,
                                            ).toFixed(2)}{' '}
                                            g
                                        </Badge>
                                    )}
                                </div>

                                <div className="mt-8 flex flex-wrap items-center gap-3">
                                    <Button
                                        size="lg"
                                        asChild
                                        className="rounded-none bg-foreground px-7 text-background transition-transform duration-300 hover:-translate-y-0.5 hover:bg-foreground/90"
                                    >
                                        <Link
                                            href={`/marketplace/${activePromoted.slug}`}
                                        >
                                            {t('store_front.discover_piece')}
                                            <ArrowRight
                                                data-icon="inline-end"
                                                className="rtl:rotate-180"
                                            />
                                        </Link>
                                    </Button>
                                    <Button
                                        size="lg"
                                        variant="ghost"
                                        asChild
                                        className="rounded-none"
                                    >
                                        <a href="#collection">
                                            {t(
                                                'store_front.view_all_collection',
                                            )}
                                            <ArrowDown data-icon="inline-end" />
                                        </a>
                                    </Button>
                                </div>

                                {/* Key Metrics Row */}
                                <div className="mt-10 grid max-w-md grid-cols-3 gap-6 border-t border-border pt-6">
                                    <div>
                                        <div
                                            dir="ltr"
                                            className="w-fit text-xl font-bold text-primary tabular-nums sm:text-2xl"
                                        >
                                            {formatDzd(
                                                activePromoted.computed_price_dzd,
                                            )}
                                        </div>
                                        <div className="mt-0.5 text-xs text-muted-foreground">
                                            {t('store_front.displayed_price')}
                                        </div>
                                    </div>
                                    <div>
                                        <div className="text-xl font-bold tabular-nums sm:text-2xl">
                                            {products.length}
                                        </div>
                                        <div className="mt-0.5 text-xs text-muted-foreground">
                                            {t(
                                                'store_front.store_products_count',
                                            )}
                                        </div>
                                    </div>
                                    <div>
                                        <div className="text-xl font-bold tabular-nums sm:text-2xl">
                                            {promotedProducts.length}
                                        </div>
                                        <div className="mt-0.5 text-xs text-muted-foreground">
                                            {t('store_front.featured_count')}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <>
                                <h1 className="mt-4 text-4xl font-bold tracking-tight text-foreground sm:text-5xl lg:text-6xl lg:leading-[1.06]">
                                    {store.name}
                                </h1>
                                <p className="mt-5 max-w-lg text-sm leading-relaxed text-muted-foreground sm:text-base">
                                    {store.description ||
                                        t('store_front.store_fallback_desc', {
                                            store: store.name,
                                        })}
                                </p>
                                <div className="mt-8 flex flex-wrap items-center gap-3">
                                    <Button
                                        size="lg"
                                        asChild
                                        className="rounded-none bg-foreground px-7 text-background hover:bg-foreground/90"
                                    >
                                        <a href="#collection">
                                            {t(
                                                'store_front.explore_collection',
                                            )}
                                            <ArrowDown data-icon="inline-end" />
                                        </a>
                                    </Button>
                                    {store.phone && (
                                        <Button
                                            size="lg"
                                            variant="outline"
                                            asChild
                                            className="rounded-none"
                                        >
                                            <a
                                                href={`tel:${store.phone}`}
                                                dir="ltr"
                                            >
                                                <Phone data-icon="inline-start" />
                                                {store.phone}
                                            </a>
                                        </Button>
                                    )}
                                </div>
                                <div className="mt-10 grid max-w-md grid-cols-3 gap-6 border-t border-border pt-6">
                                    <div>
                                        <div className="text-xl font-bold tabular-nums sm:text-2xl">
                                            {products.length}
                                        </div>
                                        <div className="mt-0.5 text-xs text-muted-foreground">
                                            {t('store_front.published_jewelry')}
                                        </div>
                                    </div>
                                    <div>
                                        <div className="text-xl font-bold tabular-nums sm:text-2xl">
                                            {gold_prices.length}
                                        </div>
                                        <div className="mt-0.5 text-xs text-muted-foreground">
                                            {t('store_front.daily_rates_count')}
                                        </div>
                                    </div>
                                    <div>
                                        <div className="text-xl font-bold text-primary tabular-nums sm:text-2xl">
                                            {store.wilaya_code}
                                        </div>
                                        <div className="mt-0.5 text-xs text-muted-foreground">
                                            {store.wilaya_name}
                                        </div>
                                    </div>
                                </div>
                            </>
                        )}
                    </div>

                    {/* Right Full-Height Visual Stage */}
                    <div className="relative lg:col-span-6">
                        <div className="relative aspect-[4/5] w-full overflow-hidden border border-border bg-secondary/40 shadow-sm sm:aspect-[5/4] lg:aspect-[4/4.5]">
                            {promotedProducts.length > 0 ? (
                                promotedProducts.map((item, idx) => {
                                    const isActive = idx === safeSlideIndex;
                                    return (
                                        <Link
                                            key={item.id}
                                            href={`/marketplace/${item.slug}`}
                                            aria-hidden={!isActive}
                                            tabIndex={isActive ? 0 : -1}
                                            className={`group absolute inset-0 block size-full transition-all duration-700 ease-out ${
                                                isActive
                                                    ? 'z-10 scale-100 opacity-100'
                                                    : 'pointer-events-none z-0 scale-105 opacity-0'
                                            }`}
                                        >
                                            {item.image_url ? (
                                                <img
                                                    src={item.image_url}
                                                    alt={item.name}
                                                    className="size-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                                                />
                                            ) : (
                                                <div className="flex size-full items-center justify-center">
                                                    <Store className="size-16 text-muted-foreground/25" />
                                                </div>
                                            )}
                                        </Link>
                                    );
                                })
                            ) : heroFallbackImage ? (
                                <img
                                    src={heroFallbackImage}
                                    alt={store.name}
                                    className="size-full object-cover"
                                />
                            ) : (
                                <div className="flex size-full items-center justify-center">
                                    <Store className="size-16 text-muted-foreground/25" />
                                </div>
                            )}

                            {/* Floating Carousel Controls + Smooth Progress Bar */}
                            {promotedProducts.length > 1 && (
                                <div className="absolute right-4 bottom-4 left-4 z-20 overflow-hidden bg-card/90 backdrop-blur-md">
                                    <div className="flex items-center justify-between gap-3 px-4 py-3">
                                        <div className="flex items-center gap-2">
                                            <span className="text-xs font-bold tabular-nums">
                                                {String(
                                                    safeSlideIndex + 1,
                                                ).padStart(2, '0')}{' '}
                                                /{' '}
                                                {String(
                                                    promotedProducts.length,
                                                ).padStart(2, '0')}
                                            </span>
                                            <div className="flex items-center gap-1.5 pl-2">
                                                {promotedProducts.map(
                                                    (item, idx) => (
                                                        <button
                                                            key={item.id}
                                                            type="button"
                                                            onClick={() =>
                                                                setActiveSlide(
                                                                    idx,
                                                                )
                                                            }
                                                            aria-label={t(
                                                                'store_front.show_item_aria',
                                                                {
                                                                    name: item.name,
                                                                },
                                                            )}
                                                            className={`h-1.5 transition-all duration-300 ${
                                                                idx ===
                                                                safeSlideIndex
                                                                    ? 'w-7 bg-primary'
                                                                    : 'w-2 bg-border hover:bg-muted-foreground'
                                                            }`}
                                                        />
                                                    ),
                                                )}
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-1.5">
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="icon"
                                                onClick={() =>
                                                    setIsPaused((p) => !p)
                                                }
                                                className="size-8 rounded-none bg-card"
                                                aria-label={
                                                    isPaused
                                                        ? t(
                                                              'store_front.resume_slide',
                                                          )
                                                        : t(
                                                              'store_front.pause_slide',
                                                          )
                                                }
                                                title={
                                                    isPaused
                                                        ? t(
                                                              'store_front.resume_title',
                                                          )
                                                        : t(
                                                              'store_front.pause_title',
                                                          )
                                                }
                                            >
                                                {isPaused ? (
                                                    <Play className="size-3.5" />
                                                ) : (
                                                    <Pause className="size-3.5" />
                                                )}
                                            </Button>
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="icon"
                                                onClick={prevSlide}
                                                className="size-8 rounded-none bg-card"
                                                aria-label={t(
                                                    'store_front.prev_product_aria',
                                                )}
                                            >
                                                <ChevronLeft className="size-4 rtl:rotate-180" />
                                            </Button>
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="icon"
                                                onClick={nextSlide}
                                                className="size-8 rounded-none bg-card"
                                                aria-label={t(
                                                    'store_front.next_product_aria',
                                                )}
                                            >
                                                <ChevronRight className="size-4 rtl:rotate-180" />
                                            </Button>
                                        </div>
                                    </div>
                                    {!isPaused && !isHoveringHero && (
                                        <div className="h-0.5 w-full bg-border/60">
                                            <div
                                                key={`${safeSlideIndex}-${isPaused ? 'p' : 'r'}`}
                                                className="animate-hero-progress h-full w-full bg-primary"
                                            />
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </section>

            <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
                {/* 2. STORE IDENTITY, OWNER & LOCATION OVERVIEW */}
                <ScrollReveal className="mb-20">
                    <section id="atelier">
                        {store.cover_url && (
                            <div className="mb-8 h-48 w-full overflow-hidden border border-border bg-secondary/40 sm:h-64">
                                <img
                                    src={store.cover_url}
                                    alt={t('store_front.cover_alt', {
                                        store: store.name,
                                    })}
                                    className="size-full object-cover"
                                />
                            </div>
                        )}
                        <div className="mb-10 flex flex-col justify-between gap-6 border-b border-border pb-8 md:flex-row md:items-end">
                            <div className="flex items-start gap-5">
                                {store.logo_url ? (
                                    <img
                                        src={store.logo_url}
                                        alt={store.name}
                                        className="size-16 shrink-0 border border-border object-cover sm:size-20"
                                    />
                                ) : (
                                    <div className="flex size-16 shrink-0 items-center justify-center border border-border bg-[#18181B] text-xl font-bold tracking-wider text-primary uppercase sm:size-20">
                                        {store.name.slice(0, 2)}
                                    </div>
                                )}

                                <div>
                                    <span className="text-xs font-semibold tracking-widest text-primary uppercase">
                                        {t('store_front.house_eyebrow')}
                                    </span>
                                    <h2 className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">
                                        {store.name}
                                    </h2>
                                    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                                        <span className="inline-flex items-center gap-1.5">
                                            <MapPin className="size-3.5 text-primary" />
                                            {store.wilaya_code} -{' '}
                                            {store.wilaya_name}
                                            {store.address
                                                ? ` · ${store.address}`
                                                : ''}
                                        </span>
                                        {store.owner_name && (
                                            <span className="inline-flex items-center gap-1.5">
                                                <User className="size-3.5 text-primary" />
                                                {store.owner_name}
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                                {store.phone && (
                                    <Button
                                        asChild
                                        className="rounded-none bg-foreground text-background hover:bg-foreground/90"
                                    >
                                        <a
                                            href={`tel:${store.phone}`}
                                            dir="ltr"
                                        >
                                            <Phone data-icon="inline-start" />
                                            {store.phone}
                                        </a>
                                    </Button>
                                )}
                                {store.email && (
                                    <Button
                                        variant="outline"
                                        asChild
                                        className="rounded-none"
                                    >
                                        <a href={`mailto:${store.email}`}>
                                            <Mail data-icon="inline-start" />
                                            {t('store_front.email_btn')}
                                        </a>
                                    </Button>
                                )}
                                <Button
                                    variant="outline"
                                    asChild
                                    className="rounded-none"
                                >
                                    <a href="#location">
                                        <MapPin data-icon="inline-start" />
                                        {t('store_front.map_btn')}
                                    </a>
                                </Button>
                                <Button
                                    variant="outline"
                                    asChild
                                    className="rounded-none"
                                >
                                    <a
                                        href={`/stores/${store.slug}/display`}
                                        target="_blank"
                                        rel="noreferrer"
                                    >
                                        <Monitor data-icon="inline-start" />
                                        {t('store_front.display_btn')}
                                    </a>
                                </Button>
                            </div>
                        </div>

                        {store.description && (
                            <p className="mb-10 max-w-3xl text-sm leading-relaxed text-muted-foreground sm:text-base">
                                {store.description}
                            </p>
                        )}

                        {/* Minimalist 4-Card Trust Pillars */}
                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                            <div className="border border-border bg-card p-5">
                                <ShieldCheck className="size-5 text-primary" />
                                <h3 className="mt-3 text-sm font-semibold">
                                    {t('store_front.pillar_verified_title')}
                                </h3>
                                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                                    {t('store_front.pillar_verified_body')}
                                </p>
                            </div>
                            <div className="border border-border bg-card p-5">
                                <Coins className="size-5 text-primary" />
                                <h3 className="mt-3 text-sm font-semibold">
                                    {t('store_front.pillar_rates_title')}
                                </h3>
                                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                                    {t('store_front.pillar_rates_body')}
                                </p>
                            </div>
                            <div className="border border-border bg-card p-5">
                                <Sparkles className="size-5 text-primary" />
                                <h3 className="mt-3 text-sm font-semibold">
                                    {t('store_front.pillar_curated_title')}
                                </h3>
                                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                                    {t('store_front.pillar_curated_body')}
                                </p>
                            </div>
                            <div className="border border-border bg-card p-5">
                                <Award className="size-5 text-primary" />
                                <h3 className="mt-3 text-sm font-semibold">
                                    {t('store_front.pillar_direct_title')}
                                </h3>
                                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                                    {t('store_front.pillar_direct_body')}
                                </p>
                            </div>
                        </div>
                    </section>
                </ScrollReveal>

                {/* 3. PRODUCTS COLLECTION */}
                <section id="collection" className="mb-20 scroll-mt-24">
                    <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-border pb-4">
                        <div>
                            <span className="text-xs font-semibold tracking-widest text-primary uppercase">
                                {t('store_front.collection_eyebrow')}
                            </span>
                            <h2 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
                                {t('store_front.all_jewelry', {
                                    count: products.length,
                                })}
                            </h2>
                        </div>

                        <div className="flex flex-wrap items-center gap-3">
                            {categories.length > 1 && (
                                <div className="flex flex-wrap gap-1.5">
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setSelectedCategory('all')
                                        }
                                        className={`border px-3 py-1 text-xs font-medium transition-colors ${
                                            selectedCategory === 'all'
                                                ? 'border-foreground bg-foreground text-background'
                                                : 'border-border bg-card text-muted-foreground hover:border-foreground hover:text-foreground'
                                        }`}
                                    >
                                        {t('store_front.all_filter')}
                                    </button>
                                    {categories.map((cat) => (
                                        <button
                                            key={cat}
                                            type="button"
                                            onClick={() =>
                                                setSelectedCategory(cat)
                                            }
                                            className={`border px-3 py-1 text-xs font-medium transition-colors ${
                                                selectedCategory === cat
                                                    ? 'border-foreground bg-foreground text-background'
                                                    : 'border-border bg-card text-muted-foreground hover:border-foreground hover:text-foreground'
                                            }`}
                                        >
                                            {cat}
                                        </button>
                                    ))}
                                </div>
                            )}

                            <Button
                                variant="outline"
                                size="sm"
                                asChild
                                className="rounded-none"
                            >
                                <Link href={`/stores/${store.slug}/products`}>
                                    {t('store_front.full_catalog_filters')}
                                    <ArrowRight
                                        data-icon="inline-end"
                                        className="rtl:rotate-180"
                                    />
                                </Link>
                            </Button>
                        </div>
                    </div>

                    {filteredProducts.length === 0 ? (
                        <div className="border border-border bg-card p-12 text-center text-sm text-muted-foreground">
                            {t('store_front.no_products')}
                        </div>
                    ) : (
                        <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
                            {filteredProducts.map((product) => (
                                <ScrollReveal key={product.id} variant="card">
                                    <Link
                                        href={`/marketplace/${product.slug}`}
                                        className="group flex flex-col transition-transform duration-500 ease-out hover:-translate-y-1"
                                    >
                                        <div className="relative aspect-square w-full overflow-hidden border border-border bg-secondary/40">
                                            {product.image_url ? (
                                                <img
                                                    src={product.image_url}
                                                    alt={product.name}
                                                    className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
                                                />
                                            ) : (
                                                <div className="flex size-full items-center justify-center">
                                                    <Store className="size-10 text-muted-foreground/30" />
                                                </div>
                                            )}
                                            {product.purity && (
                                                <span className="absolute start-3 top-3 bg-card/90 px-2 py-0.5 text-[10px] font-bold tracking-wider uppercase backdrop-blur-xs">
                                                    {product.purity}
                                                </span>
                                            )}
                                        </div>
                                        <div className="pt-3.5">
                                            <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                                                <span>
                                                    {product.category_name ??
                                                        t(
                                                            'store_front.default_category',
                                                        )}
                                                </span>
                                                {product.weight_grams && (
                                                    <span
                                                        dir="ltr"
                                                        className="tabular-nums"
                                                    >
                                                        {Number(
                                                            product.weight_grams,
                                                        ).toFixed(2)}{' '}
                                                        g
                                                    </span>
                                                )}
                                            </div>
                                            <h3 className="mt-1 text-sm font-semibold text-foreground transition-colors group-hover:text-primary">
                                                {product.name}
                                            </h3>
                                            <div
                                                dir="ltr"
                                                className="mt-1.5 w-fit text-sm font-bold text-foreground tabular-nums"
                                            >
                                                {formatDzd(
                                                    product.computed_price_dzd,
                                                )}
                                            </div>
                                        </div>
                                    </Link>
                                </ScrollReveal>
                            ))}
                        </div>
                    )}
                </section>

                {/* 4. DAILY STORE GOLD RATES */}
                {gold_prices.length > 0 && (
                    <ScrollReveal className="mb-20">
                        <section>
                            <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-border pb-4">
                                <div>
                                    <span className="text-xs font-semibold tracking-widest text-primary uppercase">
                                        {t('store_front.rates_eyebrow')}
                                    </span>
                                    <h2 className="mt-1 text-2xl font-bold tracking-tight">
                                        {t('store_front.rates_title')}
                                    </h2>
                                </div>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    asChild
                                    className="rounded-none"
                                >
                                    <a
                                        href={`/stores/${store.slug}/display`}
                                        target="_blank"
                                        rel="noreferrer"
                                    >
                                        <Monitor data-icon="inline-start" />
                                        {t('store_front.fullscreen_display')}
                                        <ExternalLink data-icon="inline-end" />
                                    </a>
                                </Button>
                            </div>
                            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                                {gold_prices.map((row) => (
                                    <div
                                        key={row.id}
                                        className="flex flex-col justify-between border border-border bg-card p-4"
                                    >
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="text-xs font-bold tracking-wider uppercase">
                                                {row.purity} ·{' '}
                                                {originLabel(row.origin)}
                                            </span>
                                            <Badge
                                                variant="outline"
                                                className="rounded-none text-[10px] uppercase"
                                            >
                                                {directionLabel(row.direction)}
                                            </Badge>
                                        </div>
                                        <div
                                            dir="ltr"
                                            className="mt-3 w-fit text-xl font-bold tabular-nums"
                                        >
                                            {formatDzd(row.current_price_dzd)}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </section>
                    </ScrollReveal>
                )}

                {/* 5. LOCATION & MAP */}
                <ScrollReveal className="mb-20">
                    <section
                        id="location"
                        className="scroll-mt-24 border border-border bg-card"
                    >
                        <div className="grid lg:grid-cols-12">
                            <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-5">
                                <div>
                                    <span className="text-xs font-semibold tracking-widest text-primary uppercase">
                                        {t('store_front.visit_eyebrow')}
                                    </span>
                                    <h2 className="mt-1 text-2xl font-bold tracking-tight">
                                        {t('store_front.location_contact')}
                                    </h2>

                                    <div className="mt-6 flex flex-col gap-4 text-sm">
                                        <div className="flex items-start gap-3">
                                            <MapPin className="mt-0.5 size-4 shrink-0 text-primary" />
                                            <div>
                                                <div className="font-medium text-foreground">
                                                    {store.wilaya_code} -{' '}
                                                    {store.wilaya_name}
                                                </div>
                                                {store.address && (
                                                    <div className="text-muted-foreground">
                                                        {store.address}
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        {store.owner_name && (
                                            <div className="flex items-center gap-3">
                                                <User className="size-4 shrink-0 text-primary" />
                                                <div>
                                                    <div className="text-xs text-muted-foreground">
                                                        {t(
                                                            'store_front.owner_label',
                                                        )}
                                                    </div>
                                                    <div className="font-medium text-foreground">
                                                        {store.owner_name}
                                                    </div>
                                                </div>
                                            </div>
                                        )}

                                        {store.phone && (
                                            <div className="flex items-center gap-3">
                                                <Phone className="size-4 shrink-0 text-primary" />
                                                <a
                                                    href={`tel:${store.phone}`}
                                                    dir="ltr"
                                                    className="font-medium hover:text-primary hover:underline"
                                                >
                                                    {store.phone}
                                                </a>
                                            </div>
                                        )}

                                        {store.email && (
                                            <div className="flex items-center gap-3">
                                                <Mail className="size-4 shrink-0 text-primary" />
                                                <a
                                                    href={`mailto:${store.email}`}
                                                    className="font-medium hover:text-primary hover:underline"
                                                >
                                                    {store.email}
                                                </a>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <div className="mt-8 pt-4">
                                    <Button
                                        variant="outline"
                                        asChild
                                        className="w-full rounded-none"
                                    >
                                        <a
                                            href={googleMapsUrl}
                                            target="_blank"
                                            rel="noreferrer"
                                        >
                                            {t('store_front.open_google_maps')}
                                            <ExternalLink data-icon="inline-end" />
                                        </a>
                                    </Button>
                                </div>
                            </div>

                            <div className="border-t border-border lg:col-span-7 lg:border-s lg:border-t-0">
                                <AlgeriaStoresMap
                                    stores={[mapStoreItem]}
                                    selectedStoreId={store.id}
                                    onSelectStore={() => {}}
                                    height={380}
                                />
                            </div>
                        </div>
                    </section>
                </ScrollReveal>

                {/* 6. OTHER STORES BY SAME OWNER */}
                {other_stores.length > 0 && (
                    <ScrollReveal>
                        <section>
                            <div className="mb-5 border-b border-border pb-4">
                                <span className="text-xs font-semibold tracking-widest text-primary uppercase">
                                    {t('store_front.same_owner_eyebrow')}
                                </span>
                                <h2 className="mt-1 text-2xl font-bold tracking-tight">
                                    {t('store_front.other_stores_title')}
                                    {store.owner_name
                                        ? t('store_front.other_stores_of', {
                                              owner: store.owner_name,
                                          })
                                        : ''}
                                </h2>
                            </div>
                            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                                {other_stores.map((other) => (
                                    <Link
                                        key={other.id}
                                        href={`/stores/${other.slug}`}
                                        className="flex items-center justify-between gap-4 border border-border bg-card p-5 transition-colors hover:border-foreground"
                                    >
                                        <div className="min-w-0">
                                            <div className="flex items-center gap-1.5 font-semibold">
                                                <ShieldCheck className="size-4 shrink-0 text-primary" />
                                                <span className="truncate">
                                                    {other.name}
                                                </span>
                                            </div>
                                            <div className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                                                <MapPin className="size-3 shrink-0" />
                                                <span className="truncate">
                                                    {other.wilaya_code} -{' '}
                                                    {other.wilaya_name}
                                                </span>
                                            </div>
                                        </div>
                                        <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-primary tabular-nums">
                                            {t('store_front.products_short', {
                                                count: other.products_count,
                                            })}
                                            <span className="inline-block rtl:rotate-180">
                                                →
                                            </span>
                                        </span>
                                    </Link>
                                ))}
                            </div>
                        </section>
                    </ScrollReveal>
                )}
            </div>
        </PublicLayout>
    );
}
