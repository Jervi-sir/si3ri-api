import { Head, Link, router } from '@inertiajs/react';
import {
    ArrowLeft,
    ArrowUpDown,
    CheckCircle2,
    ExternalLink,
    LayoutGrid,
    List,
    LocateFixed,
    MapPin,
    Phone,
    Search,
    ShieldCheck,
    SlidersHorizontal,
    Sparkles,
    Store,
    X,
} from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import AlgeriaStoresMap, {
    type MapStoreItem,
} from '@/components/algeria-stores-map';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
    Sheet,
    SheetContent,
    SheetHeader,
    SheetTitle,
} from '@/components/ui/sheet';
import { useTranslation } from '@/hooks/use-translation';
import type { TranslationKey } from '@/i18n';
import PublicLayout from '@/layouts/PublicLayout';
import {
    formatDzd,
    ORIGIN_LABELS,
    PURITY_LABELS,
    type GoldPurity,
} from '@/lib/gold-math';
import { WILAYAS, wilayaCoords, wilayaName } from '@/lib/wilayas';

interface ProductCard {
    id: string;
    name: string;
    slug: string;
    category_name: string | null;
    purity: string | null;
    origin: string;
    weight_grams: string | null;
    pricing_mode: string;
    computed_price_dzd: string | null;
    image_url: string | null;
    store: {
        name: string;
        slug: string;
        wilaya_name: string | null;
    };
}

type SortOption =
    | 'newest'
    | 'price_asc'
    | 'price_desc'
    | 'weight_asc'
    | 'weight_desc';

const ORIGINS = Object.keys(ORIGIN_LABELS);
const PURITIES = Object.keys(PURITY_LABELS) as GoldPurity[];

function haversineKm(
    lat1: number,
    lng1: number,
    lat2: number,
    lng2: number,
): number {
    const toRad = (deg: number) => (deg * Math.PI) / 180;
    const R = 6371;
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

interface ActiveStoreContext {
    id: string;
    name: string;
    slug: string;
    wilaya_code: string;
    wilaya_name: string | null;
    address: string | null;
    phone: string | null;
    logo_url: string | null;
}

export default function Marketplace({
    products,
    stores = [],
    categories,
    active_store = null,
    filters,
}: {
    products: ProductCard[];
    stores?: MapStoreItem[];
    categories: Array<{ id: string; name_fr: string; slug: string }>;
    active_store?: ActiveStoreContext | null;
    filters: {
        wilaya_code: string;
        category: string;
        purity: string;
        origin: string;
        q: string;
    };
}) {
    const { t, isRtl } = useTranslation();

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

    const basePath = active_store
        ? `/stores/${active_store.slug}/products`
        : '/marketplace';
    const [q, setQ] = useState(filters.q);
    const [wilaya, setWilaya] = useState(filters.wilaya_code);
    const [category, setCategory] = useState(filters.category);
    const [purity, setPurity] = useState(filters.purity);
    const [origin, setOrigin] = useState(filters.origin);

    // Nearest store finder state
    const [showNearestStores, setShowNearestStores] = useState(false);
    const [selectedStoreId, setSelectedStoreId] = useState<string | null>(
        stores[0]?.id ?? null,
    );
    const [userLocation, setUserLocation] = useState<{
        lat: number;
        lng: number;
    } | null>(null);
    const [locating, setLocating] = useState(false);
    const [locationError, setLocationError] = useState<string | null>(null);

    // Client-side refinements & view state
    const [sort, setSort] = useState<SortOption>('newest');
    const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
    const [minPrice, setMinPrice] = useState('');
    const [maxPrice, setMaxPrice] = useState('');
    const [pricingModeFilter, setPricingModeFilter] = useState<
        'all' | 'weight_based' | 'fixed'
    >('all');
    const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

    function locateNearestStores() {
        setShowNearestStores(true);
        if (!navigator.geolocation) {
            setLocationError(t('marketplace.geo_unsupported'));
            return;
        }
        setLocating(true);
        setLocationError(null);
        navigator.geolocation.getCurrentPosition(
            (pos) => {
                setUserLocation({
                    lat: pos.coords.latitude,
                    lng: pos.coords.longitude,
                });
                setLocating(false);
            },
            () => {
                setLocationError(t('marketplace.geo_error'));
                setLocating(false);
            },
            { enableHighAccuracy: false, timeout: 8000 },
        );
    }

    const storesWithDistance = useMemo(() => {
        const list = stores.map((store) => {
            const parsedLat =
                store.latitude !== null && store.latitude !== undefined
                    ? Number(store.latitude)
                    : Number.NaN;
            const parsedLng =
                store.longitude !== null && store.longitude !== undefined
                    ? Number(store.longitude)
                    : Number.NaN;
            const coords =
                Number.isFinite(parsedLat) && Number.isFinite(parsedLng)
                    ? { lat: parsedLat, lng: parsedLng }
                    : wilayaCoords(store.wilaya_code);

            const distanceKm = userLocation
                ? haversineKm(
                      userLocation.lat,
                      userLocation.lng,
                      coords.lat,
                      coords.lng,
                  )
                : null;

            return { ...store, distanceKm };
        });

        if (userLocation) {
            list.sort(
                (a, b) =>
                    (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity),
            );
        }

        return list;
    }, [stores, userLocation]);

    function navigateWithFilters(overrides?: {
        q?: string;
        wilaya_code?: string;
        category?: string;
        purity?: string;
        origin?: string;
    }) {
        const next = {
            q: overrides?.q !== undefined ? overrides.q : q,
            wilaya_code:
                overrides?.wilaya_code !== undefined
                    ? overrides.wilaya_code
                    : wilaya,
            category:
                overrides?.category !== undefined
                    ? overrides.category
                    : category,
            purity: overrides?.purity !== undefined ? overrides.purity : purity,
            origin: overrides?.origin !== undefined ? overrides.origin : origin,
        };

        router.get(
            basePath,
            {
                q: next.q || undefined,
                wilaya_code: active_store
                    ? undefined
                    : next.wilaya_code || undefined,
                category: next.category || undefined,
                purity: next.purity || undefined,
                origin: next.origin || undefined,
            },
            { preserveState: true, preserveScroll: true },
        );
    }

    function handleSearchSubmit(e: FormEvent) {
        e.preventDefault();
        navigateWithFilters();
    }

    function resetAllFilters() {
        setQ('');
        setWilaya('');
        setCategory('');
        setPurity('');
        setOrigin('');
        setMinPrice('');
        setMaxPrice('');
        setPricingModeFilter('all');
        setSort('newest');
        router.get(basePath, {}, { preserveState: true });
    }

    const displayedProducts = useMemo(() => {
        const min = minPrice !== '' ? Number(minPrice) : null;
        const max = maxPrice !== '' ? Number(maxPrice) : null;

        const filtered = products.filter((p) => {
            if (
                pricingModeFilter !== 'all' &&
                p.pricing_mode !== pricingModeFilter
            ) {
                return false;
            }
            const price =
                p.computed_price_dzd !== null
                    ? Number(p.computed_price_dzd)
                    : null;
            if (min !== null && Number.isFinite(min)) {
                if (price === null || price < min) {
                    return false;
                }
            }
            if (max !== null && Number.isFinite(max)) {
                if (price === null || price > max) {
                    return false;
                }
            }
            return true;
        });

        const sorted = [...filtered];
        sorted.sort((a, b) => {
            if (sort === 'price_asc') {
                return (
                    (Number(a.computed_price_dzd) || Infinity) -
                    (Number(b.computed_price_dzd) || Infinity)
                );
            }
            if (sort === 'price_desc') {
                return (
                    (Number(b.computed_price_dzd) || -1) -
                    (Number(a.computed_price_dzd) || -1)
                );
            }
            if (sort === 'weight_asc') {
                return (
                    (Number(a.weight_grams) || Infinity) -
                    (Number(b.weight_grams) || Infinity)
                );
            }
            if (sort === 'weight_desc') {
                return (
                    (Number(b.weight_grams) || -1) -
                    (Number(a.weight_grams) || -1)
                );
            }
            return 0;
        });

        return sorted;
    }, [maxPrice, minPrice, pricingModeFilter, products, sort]);

    const hasActiveFilters = Boolean(
        q ||
        wilaya ||
        category ||
        purity ||
        origin ||
        minPrice ||
        maxPrice ||
        pricingModeFilter !== 'all',
    );

    const activeCategoryName =
        categories.find((c) => c.slug === category)?.name_fr ?? null;

    const filterSidebarContent = (
        <div className="flex flex-col gap-6 text-sm">
            {/* Categories */}
            <div>
                <h3 className="mb-2.5 text-xs font-bold tracking-wider uppercase">
                    {t('marketplace.categories_title')}
                </h3>
                <ul className="flex flex-col gap-1">
                    <li>
                        <button
                            type="button"
                            onClick={() => {
                                setCategory('');
                                navigateWithFilters({ category: '' });
                            }}
                            className={`w-full px-2.5 py-1.5 text-start text-xs transition-colors ${
                                category === ''
                                    ? 'bg-primary font-semibold text-primary-foreground'
                                    : 'text-foreground/80 hover:bg-secondary'
                            }`}
                        >
                            {t('marketplace.all_categories')}
                        </button>
                    </li>
                    {categories.map((c) => (
                        <li key={c.id}>
                            <button
                                type="button"
                                onClick={() => {
                                    setCategory(c.slug);
                                    navigateWithFilters({ category: c.slug });
                                }}
                                className={`w-full px-2.5 py-1.5 text-start text-xs transition-colors ${
                                    category === c.slug
                                        ? 'bg-primary font-semibold text-primary-foreground'
                                        : 'text-foreground/80 hover:bg-secondary'
                                }`}
                            >
                                {c.name_fr}
                            </button>
                        </li>
                    ))}
                </ul>
            </div>

            {/* Purity / Karat */}
            <div className="border-t border-border pt-5">
                <h3 className="mb-2.5 text-xs font-bold tracking-wider uppercase">
                    {t('marketplace.purity_title')}
                </h3>
                <div className="flex flex-wrap gap-1.5">
                    <button
                        type="button"
                        onClick={() => {
                            setPurity('');
                            navigateWithFilters({ purity: '' });
                        }}
                        className={`border px-2.5 py-1 text-xs font-medium transition-colors ${
                            purity === ''
                                ? 'border-foreground bg-foreground text-background'
                                : 'border-border bg-card hover:border-foreground'
                        }`}
                    >
                        {t('marketplace.all')}
                    </button>
                    {PURITIES.map((p) => (
                        <button
                            key={p}
                            type="button"
                            onClick={() => {
                                const next = purity === p ? '' : p;
                                setPurity(next);
                                navigateWithFilters({ purity: next });
                            }}
                            className={`border px-2.5 py-1 text-xs font-medium uppercase transition-colors ${
                                purity === p
                                    ? 'border-primary bg-primary text-primary-foreground'
                                    : 'border-border bg-card hover:border-foreground'
                            }`}
                        >
                            {p}
                        </button>
                    ))}
                </div>
            </div>

            {/* Origin */}
            <div className="border-t border-border pt-5">
                <h3 className="mb-2.5 text-xs font-bold tracking-wider uppercase">
                    {t('marketplace.origin_title')}
                </h3>
                <div className="flex flex-col gap-1">
                    <button
                        type="button"
                        onClick={() => {
                            setOrigin('');
                            navigateWithFilters({ origin: '' });
                        }}
                        className={`px-2.5 py-1.5 text-start text-xs transition-colors ${
                            origin === ''
                                ? 'bg-secondary font-semibold text-foreground'
                                : 'text-muted-foreground hover:bg-secondary/60 hover:text-foreground'
                        }`}
                    >
                        {t('marketplace.all_origins')}
                    </button>
                    {ORIGINS.map((o) => (
                        <button
                            key={o}
                            type="button"
                            onClick={() => {
                                const next = origin === o ? '' : o;
                                setOrigin(next);
                                navigateWithFilters({ origin: next });
                            }}
                            className={`px-2.5 py-1.5 text-start text-xs transition-colors ${
                                origin === o
                                    ? 'bg-primary font-semibold text-primary-foreground'
                                    : 'text-foreground/80 hover:bg-secondary'
                            }`}
                        >
                            {originLabel(o)}
                        </button>
                    ))}
                </div>
            </div>

            {/* Wilaya (global marketplace only) */}
            {!active_store && (
                <div className="border-t border-border pt-5">
                    <h3 className="mb-2.5 text-xs font-bold tracking-wider uppercase">
                        {t('marketplace.wilaya_title')}
                    </h3>
                    <select
                        value={wilaya}
                        onChange={(e) => {
                            setWilaya(e.target.value);
                            navigateWithFilters({
                                wilaya_code: e.target.value,
                            });
                        }}
                        className="h-9 w-full border border-input bg-card px-2.5 text-xs"
                    >
                        <option value="">{t('marketplace.all_wilayas')}</option>
                        {WILAYAS.map((w) => (
                            <option key={w.code} value={w.code}>
                                {w.code} - {w.name}
                            </option>
                        ))}
                    </select>
                </div>
            )}

            {/* Price Range */}
            <div className="border-t border-border pt-5">
                <h3 className="mb-2.5 text-xs font-bold tracking-wider uppercase">
                    {t('marketplace.budget_title')}
                </h3>
                <div className="grid grid-cols-2 gap-2">
                    <Input
                        type="number"
                        min={0}
                        dir="ltr"
                        placeholder={t('marketplace.min_placeholder')}
                        value={minPrice}
                        onChange={(e) => setMinPrice(e.target.value)}
                        className="h-8 rounded-none text-xs tabular-nums"
                    />
                    <Input
                        type="number"
                        min={0}
                        dir="ltr"
                        placeholder={t('marketplace.max_placeholder')}
                        value={maxPrice}
                        onChange={(e) => setMaxPrice(e.target.value)}
                        className="h-8 rounded-none text-xs tabular-nums"
                    />
                </div>
            </div>

            {/* Pricing mode */}
            <div className="border-t border-border pt-5">
                <h3 className="mb-2.5 text-xs font-bold tracking-wider uppercase">
                    {t('marketplace.pricing_mode_title')}
                </h3>
                <div className="flex flex-col gap-1">
                    {(
                        [
                            {
                                value: 'all',
                                label: t('marketplace.pricing_mode_all'),
                            },
                            {
                                value: 'weight_based',
                                label: t('marketplace.pricing_mode_weight'),
                            },
                            {
                                value: 'fixed',
                                label: t('marketplace.pricing_mode_fixed'),
                            },
                        ] as const
                    ).map((opt) => (
                        <button
                            key={opt.value}
                            type="button"
                            onClick={() => setPricingModeFilter(opt.value)}
                            className={`px-2.5 py-1.5 text-start text-xs transition-colors ${
                                pricingModeFilter === opt.value
                                    ? 'bg-secondary font-semibold text-foreground'
                                    : 'text-muted-foreground hover:bg-secondary/60 hover:text-foreground'
                            }`}
                        >
                            {opt.label}
                        </button>
                    ))}
                </div>
            </div>

            {hasActiveFilters && (
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={resetAllFilters}
                    className="w-full rounded-none"
                >
                    {t('marketplace.reset_filters')}
                </Button>
            )}
        </div>
    );

    return (
        <PublicLayout>
            <Head
                title={
                    active_store
                        ? t('marketplace.head_title_store', {
                              store: active_store.name,
                          })
                        : t('marketplace.head_title')
                }
            />

            {/* Amazon-style Search & Category Command Bar */}
            <div className="border-b border-border bg-[#18181B] text-[#FAF9F6]">
                <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <span className="text-[11px] font-semibold tracking-widest text-primary uppercase">
                                {active_store
                                    ? t('marketplace.store_eyebrow', {
                                          wilaya: `${active_store.wilaya_code} - ${active_store.wilaya_name ?? ''}`,
                                      })
                                    : t('marketplace.marketplace_eyebrow')}
                            </span>
                            <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
                                {active_store
                                    ? t('marketplace.store_heading', {
                                          store: active_store.name,
                                      })
                                    : t('marketplace.marketplace_heading')}
                            </h1>
                        </div>
                        {active_store ? (
                            <div className="flex flex-wrap items-center gap-2">
                                <Link
                                    href={`/stores/${active_store.slug}`}
                                    className="inline-flex items-center gap-1.5 border border-primary/60 px-3.5 py-2 text-xs font-semibold text-primary transition-colors hover:bg-primary hover:text-primary-foreground"
                                >
                                    <ArrowLeft className="size-3.5 rtl:rotate-180" />
                                    {t('marketplace.back_to_store')}
                                </Link>
                                <Link
                                    href="/marketplace"
                                    className="inline-flex items-center gap-1.5 border border-[#3F3F46] px-3.5 py-2 text-xs font-semibold text-[#FAF9F6]/80 transition-colors hover:border-primary hover:text-primary"
                                >
                                    {t('marketplace.all_marketplace')}
                                </Link>
                            </div>
                        ) : (
                            <button
                                type="button"
                                onClick={() =>
                                    setShowNearestStores((prev) => !prev)
                                }
                                className={`inline-flex items-center gap-1.5 border px-3.5 py-2 text-xs font-semibold transition-colors ${
                                    showNearestStores
                                        ? 'border-primary bg-primary text-primary-foreground'
                                        : 'border-primary/60 text-primary hover:bg-primary hover:text-primary-foreground'
                                }`}
                            >
                                <MapPin className="size-3.5" />
                                {showNearestStores
                                    ? t('marketplace.hide_map')
                                    : t('marketplace.find_nearest')}
                            </button>
                        )}
                    </div>

                    {/* Unified Search Bar */}
                    <form
                        onSubmit={handleSearchSubmit}
                        className="flex flex-col border border-[#3F3F46] bg-card text-foreground sm:flex-row"
                    >
                        <select
                            value={category}
                            onChange={(e) => {
                                setCategory(e.target.value);
                                navigateWithFilters({
                                    category: e.target.value,
                                });
                            }}
                            aria-label={t('marketplace.category_aria')}
                            className="h-11 border-b border-border bg-secondary/70 px-3 text-xs font-semibold text-foreground sm:w-44 sm:border-e sm:border-b-0"
                        >
                            <option value="">
                                {t('marketplace.all_categories_short')}
                            </option>
                            {categories.map((c) => (
                                <option key={c.id} value={c.slug}>
                                    {c.name_fr}
                                </option>
                            ))}
                        </select>

                        <div className="relative flex-1">
                            <input
                                type="text"
                                placeholder={t(
                                    'marketplace.search_placeholder',
                                )}
                                value={q}
                                onChange={(e) => setQ(e.target.value)}
                                className="h-11 w-full bg-card px-4 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
                            />
                        </div>

                        <Button
                            type="submit"
                            className="h-11 rounded-none bg-primary px-6 text-sm font-semibold text-primary-foreground hover:bg-[#A68538]"
                        >
                            <Search data-icon="inline-start" />
                            {t('marketplace.search_button')}
                        </Button>
                    </form>

                    {/* Horizontal Quick-Category Strip */}
                    <div className="mt-4 flex items-center gap-2 overflow-x-auto pb-1">
                        <button
                            type="button"
                            onClick={() => {
                                setCategory('');
                                navigateWithFilters({ category: '' });
                            }}
                            className={`shrink-0 border px-3 py-1 text-xs font-medium transition-colors ${
                                category === ''
                                    ? 'border-primary bg-primary text-primary-foreground'
                                    : 'border-[#3F3F46] text-[#FAF9F6]/80 hover:border-primary hover:text-primary'
                            }`}
                        >
                            {t('marketplace.all_catalog')}
                        </button>
                        {categories.map((c) => (
                            <button
                                key={c.id}
                                type="button"
                                onClick={() => {
                                    setCategory(c.slug);
                                    navigateWithFilters({ category: c.slug });
                                }}
                                className={`shrink-0 border px-3 py-1 text-xs font-medium transition-colors ${
                                    category === c.slug
                                        ? 'border-primary bg-primary text-primary-foreground'
                                        : 'border-[#3F3F46] text-[#FAF9F6]/80 hover:border-primary hover:text-primary'
                                }`}
                            >
                                {c.name_fr}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {/* Trust Assurance Strip */}
            <div className="border-b border-border bg-card">
                <div className="mx-auto grid max-w-7xl grid-cols-1 divide-y divide-border px-4 text-xs sm:grid-cols-3 sm:divide-x sm:divide-y-0 sm:px-6 lg:px-8">
                    <div className="flex items-center gap-2.5 py-3 sm:pe-4">
                        <ShieldCheck className="size-4 shrink-0 text-primary" />
                        <span>
                            <strong>
                                {t('marketplace.trust_verified_strong')}
                            </strong>{' '}
                            {t('marketplace.trust_verified_rest')}
                        </span>
                    </div>
                    <div className="flex items-center gap-2.5 py-3 sm:px-4">
                        <Sparkles className="size-4 shrink-0 text-primary" />
                        <span>
                            <strong>
                                {t('marketplace.trust_transparent_strong')}
                            </strong>{' '}
                            {t('marketplace.trust_transparent_rest')}
                        </span>
                    </div>
                    <div className="flex items-center gap-2.5 py-3 sm:ps-4">
                        <CheckCircle2 className="size-4 shrink-0 text-[#15803D]" />
                        <span>
                            <strong>
                                {t('marketplace.trust_direct_strong')}
                            </strong>{' '}
                            {t('marketplace.trust_direct_rest')}
                        </span>
                    </div>
                </div>
            </div>

            {/* Nearest Store Finder Banner & Expandable Map Section (global marketplace only) */}
            {!active_store && (
                <div className="border-b border-border bg-secondary/30">
                    <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="flex items-center gap-2.5 text-xs sm:text-sm">
                                <MapPin className="size-4 shrink-0 text-primary" />
                                <span>
                                    <strong>
                                        {t('marketplace.banner_question')}
                                    </strong>{' '}
                                    <span className="text-muted-foreground">
                                        {t('marketplace.banner_locate_prefix')}{' '}
                                        <span className="tabular-nums">
                                            {stores.length}
                                        </span>{' '}
                                        {t('marketplace.banner_locate_suffix')}
                                    </span>
                                </span>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    onClick={locateNearestStores}
                                    disabled={locating}
                                    className="rounded-none bg-card"
                                >
                                    <LocateFixed data-icon="inline-start" />
                                    {locating
                                        ? t('marketplace.locating')
                                        : t('marketplace.locate_nearest_btn')}
                                </Button>
                                <Button
                                    type="button"
                                    size="sm"
                                    variant={
                                        showNearestStores
                                            ? 'default'
                                            : 'outline'
                                    }
                                    onClick={() =>
                                        setShowNearestStores((prev) => !prev)
                                    }
                                    className={
                                        showNearestStores
                                            ? 'rounded-none bg-primary text-primary-foreground hover:bg-[#A68538]'
                                            : 'rounded-none bg-card'
                                    }
                                >
                                    {showNearestStores
                                        ? t('marketplace.close_map')
                                        : t('marketplace.open_map')}
                                </Button>
                            </div>
                        </div>

                        {locationError && (
                            <p className="mt-2 text-xs text-destructive">
                                {locationError}
                            </p>
                        )}

                        {showNearestStores && (
                            <div className="mt-4 grid gap-4 border-t border-border pt-4 lg:grid-cols-12">
                                <div className="flex flex-col gap-2.5 lg:col-span-5 lg:max-h-[440px] lg:overflow-y-auto lg:pe-1">
                                    {storesWithDistance.length === 0 ? (
                                        <div className="border border-border bg-card p-8 text-center text-xs text-muted-foreground">
                                            {t('marketplace.no_stores_wilaya')}
                                        </div>
                                    ) : (
                                        storesWithDistance.map((store) => {
                                            const isSelected =
                                                store.id === selectedStoreId;
                                            return (
                                                <div
                                                    key={store.id}
                                                    role="button"
                                                    tabIndex={0}
                                                    onClick={() =>
                                                        setSelectedStoreId(
                                                            store.id,
                                                        )
                                                    }
                                                    onKeyDown={(e) => {
                                                        if (
                                                            e.key === 'Enter' ||
                                                            e.key === ' '
                                                        ) {
                                                            e.preventDefault();
                                                            setSelectedStoreId(
                                                                store.id,
                                                            );
                                                        }
                                                    }}
                                                    className={`cursor-pointer border bg-card p-3.5 transition-colors ${
                                                        isSelected
                                                            ? 'border-primary ring-1 ring-primary'
                                                            : 'border-border hover:border-foreground'
                                                    }`}
                                                >
                                                    <div className="flex items-start justify-between gap-2">
                                                        <div className="min-w-0">
                                                            <div className="flex items-center gap-1.5 text-sm font-semibold">
                                                                <ShieldCheck className="size-3.5 shrink-0 text-primary" />
                                                                <span className="truncate">
                                                                    {store.name}
                                                                </span>
                                                            </div>
                                                            <div className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                                                                <MapPin className="size-3 shrink-0" />
                                                                <span className="truncate">
                                                                    {
                                                                        store.wilaya_code
                                                                    }{' '}
                                                                    -{' '}
                                                                    {
                                                                        store.wilaya_name
                                                                    }
                                                                    {store.address
                                                                        ? ` · ${store.address}`
                                                                        : ''}
                                                                </span>
                                                            </div>
                                                        </div>
                                                        {store.distanceKm !==
                                                            null && (
                                                            <Badge
                                                                variant="secondary"
                                                                dir="ltr"
                                                                className="shrink-0 rounded-none text-[11px] tabular-nums"
                                                            >
                                                                {store.distanceKm <
                                                                1
                                                                    ? `${Math.round(store.distanceKm * 1000)} m`
                                                                    : `${store.distanceKm.toFixed(1)} km`}
                                                            </Badge>
                                                        )}
                                                    </div>

                                                    <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-border pt-2 text-xs">
                                                        <span className="text-muted-foreground tabular-nums">
                                                            {store.starting_price_18k ? (
                                                                <>
                                                                    18k :{' '}
                                                                    <span dir="ltr">
                                                                        {formatDzd(
                                                                            store.starting_price_18k,
                                                                        )}
                                                                        /g
                                                                    </span>
                                                                </>
                                                            ) : (
                                                                t(
                                                                    'marketplace.products_count',
                                                                    {
                                                                        count: store.products_count,
                                                                    },
                                                                )
                                                            )}
                                                        </span>
                                                        <div className="flex items-center gap-2">
                                                            {store.phone && (
                                                                <a
                                                                    href={`tel:${store.phone}`}
                                                                    onClick={(
                                                                        e,
                                                                    ) =>
                                                                        e.stopPropagation()
                                                                    }
                                                                    className="text-muted-foreground hover:text-foreground"
                                                                    title={
                                                                        store.phone
                                                                    }
                                                                >
                                                                    <Phone className="size-3.5" />
                                                                </a>
                                                            )}
                                                            <Link
                                                                href={`/stores/${store.slug}`}
                                                                onClick={(e) =>
                                                                    e.stopPropagation()
                                                                }
                                                                className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
                                                            >
                                                                {t(
                                                                    'marketplace.store_link',
                                                                )}
                                                                <ExternalLink className="size-3" />
                                                            </Link>
                                                        </div>
                                                    </div>
                                                </div>
                                            );
                                        })
                                    )}
                                    <Link
                                        href="/stores"
                                        className="mt-1 inline-flex items-center justify-center gap-1 text-center text-xs font-semibold text-primary hover:underline"
                                    >
                                        {t('marketplace.view_all_directory')}
                                        <span className="inline-block rtl:rotate-180">
                                            →
                                        </span>
                                    </Link>
                                </div>

                                <div className="lg:col-span-7">
                                    <AlgeriaStoresMap
                                        stores={storesWithDistance}
                                        selectedStoreId={selectedStoreId}
                                        onSelectStore={setSelectedStoreId}
                                        height={440}
                                    />
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Main 2-Column Marketplace Layout */}
            <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
                <div className="grid gap-8 lg:grid-cols-12">
                    {/* Desktop Left Faceted Sidebar */}
                    <aside className="hidden lg:col-span-3 lg:block">
                        <div className="sticky top-20 border border-border bg-card p-5">
                            <div className="mb-4 flex items-center justify-between border-b border-border pb-3">
                                <span className="flex items-center gap-2 text-xs font-bold tracking-wider uppercase">
                                    <SlidersHorizontal className="size-3.5 text-primary" />
                                    {t('marketplace.filters_title')}
                                </span>
                                {hasActiveFilters && (
                                    <button
                                        type="button"
                                        onClick={resetAllFilters}
                                        className="text-xs text-primary hover:underline"
                                    >
                                        {t('marketplace.clear_filters')}
                                    </button>
                                )}
                            </div>
                            {filterSidebarContent}
                        </div>
                    </aside>

                    {/* Mobile Filters Drawer */}
                    <Sheet
                        open={mobileFiltersOpen}
                        onOpenChange={setMobileFiltersOpen}
                    >
                        <SheetContent
                            side={isRtl ? 'right' : 'left'}
                            className="w-80 overflow-y-auto rounded-none p-5"
                        >
                            <SheetHeader className="mb-4 border-b border-border pb-3 text-start">
                                <SheetTitle className="text-sm font-bold uppercase">
                                    {t('marketplace.filter_sheet_title')}
                                </SheetTitle>
                            </SheetHeader>
                            {filterSidebarContent}
                        </SheetContent>
                    </Sheet>

                    {/* Right Results Column */}
                    <div className="lg:col-span-9">
                        {/* Results & Sort Bar */}
                        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border border-border bg-card px-4 py-3">
                            <div className="flex items-center gap-3">
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setMobileFiltersOpen(true)}
                                    className="rounded-none lg:hidden"
                                >
                                    <SlidersHorizontal data-icon="inline-start" />
                                    {t('marketplace.filters_title')}
                                </Button>
                                <span className="text-sm text-muted-foreground">
                                    <strong className="text-foreground tabular-nums">
                                        {displayedProducts.length}
                                    </strong>{' '}
                                    {displayedProducts.length > 1
                                        ? t('marketplace.available_plural')
                                        : t('marketplace.available_singular')}
                                </span>
                            </div>

                            <div className="flex items-center gap-2">
                                <div className="flex items-center gap-1.5">
                                    <ArrowUpDown className="size-3.5 text-muted-foreground" />
                                    <select
                                        value={sort}
                                        onChange={(e) =>
                                            setSort(
                                                e.target.value as SortOption,
                                            )
                                        }
                                        aria-label={t('marketplace.sort_aria')}
                                        className="h-8 border border-input bg-background px-2.5 text-xs font-medium"
                                    >
                                        <option value="newest">
                                            {t('marketplace.sort_newest')}
                                        </option>
                                        <option value="price_asc">
                                            {t('marketplace.sort_price_asc')}
                                        </option>
                                        <option value="price_desc">
                                            {t('marketplace.sort_price_desc')}
                                        </option>
                                        <option value="weight_asc">
                                            {t('marketplace.sort_weight_asc')}
                                        </option>
                                        <option value="weight_desc">
                                            {t('marketplace.sort_weight_desc')}
                                        </option>
                                    </select>
                                </div>

                                <div className="hidden border border-border bg-background p-0.5 sm:inline-flex">
                                    <button
                                        type="button"
                                        onClick={() => setViewMode('grid')}
                                        className={`p-1.5 ${
                                            viewMode === 'grid'
                                                ? 'bg-primary text-primary-foreground'
                                                : 'text-muted-foreground hover:text-foreground'
                                        }`}
                                        aria-label={t(
                                            'marketplace.grid_view_aria',
                                        )}
                                    >
                                        <LayoutGrid className="size-3.5" />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setViewMode('list')}
                                        className={`p-1.5 ${
                                            viewMode === 'list'
                                                ? 'bg-primary text-primary-foreground'
                                                : 'text-muted-foreground hover:text-foreground'
                                        }`}
                                        aria-label={t(
                                            'marketplace.list_view_aria',
                                        )}
                                    >
                                        <List className="size-3.5" />
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* Active Filter Chips */}
                        {hasActiveFilters && (
                            <div className="mb-5 flex flex-wrap items-center gap-2 text-xs">
                                {q && (
                                    <Badge
                                        variant="secondary"
                                        className="gap-1.5 rounded-none px-2.5 py-1"
                                    >
                                        {t('marketplace.search_chip', { q })}
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setQ('');
                                                navigateWithFilters({ q: '' });
                                            }}
                                        >
                                            <X className="size-3" />
                                        </button>
                                    </Badge>
                                )}
                                {activeCategoryName && (
                                    <Badge
                                        variant="secondary"
                                        className="gap-1.5 rounded-none px-2.5 py-1"
                                    >
                                        {activeCategoryName}
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setCategory('');
                                                navigateWithFilters({
                                                    category: '',
                                                });
                                            }}
                                        >
                                            <X className="size-3" />
                                        </button>
                                    </Badge>
                                )}
                                {purity && (
                                    <Badge
                                        variant="secondary"
                                        className="gap-1.5 rounded-none px-2.5 py-1 uppercase"
                                    >
                                        {purity}
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setPurity('');
                                                navigateWithFilters({
                                                    purity: '',
                                                });
                                            }}
                                        >
                                            <X className="size-3" />
                                        </button>
                                    </Badge>
                                )}
                                {origin && (
                                    <Badge
                                        variant="secondary"
                                        className="gap-1.5 rounded-none px-2.5 py-1"
                                    >
                                        {originLabel(origin)}
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setOrigin('');
                                                navigateWithFilters({
                                                    origin: '',
                                                });
                                            }}
                                        >
                                            <X className="size-3" />
                                        </button>
                                    </Badge>
                                )}
                                {wilaya && (
                                    <Badge
                                        variant="secondary"
                                        className="gap-1.5 rounded-none px-2.5 py-1"
                                    >
                                        {wilaya} - {wilayaName(wilaya)}
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setWilaya('');
                                                navigateWithFilters({
                                                    wilaya_code: '',
                                                });
                                            }}
                                        >
                                            <X className="size-3" />
                                        </button>
                                    </Badge>
                                )}
                                {(minPrice || maxPrice) && (
                                    <Badge
                                        variant="secondary"
                                        className="gap-1.5 rounded-none px-2.5 py-1 tabular-nums"
                                    >
                                        {t('marketplace.budget_chip', {
                                            min: minPrice || '0',
                                            max: maxPrice || '∞',
                                        })}
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setMinPrice('');
                                                setMaxPrice('');
                                            }}
                                        >
                                            <X className="size-3" />
                                        </button>
                                    </Badge>
                                )}
                            </div>
                        )}

                        {/* Empty State */}
                        {displayedProducts.length === 0 ? (
                            <div className="border border-border bg-card p-14 text-center">
                                <Store className="mx-auto size-10 text-muted-foreground/40" />
                                <p className="mt-3 text-sm font-semibold">
                                    {t('marketplace.empty_title')}
                                </p>
                                <p className="mt-1 text-xs text-muted-foreground">
                                    {t('marketplace.empty_subtitle')}
                                </p>
                                {hasActiveFilters && (
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={resetAllFilters}
                                        className="mt-4 rounded-none"
                                    >
                                        {t('marketplace.reset_filters')}
                                    </Button>
                                )}
                            </div>
                        ) : viewMode === 'grid' ? (
                            /* GRID VIEW */
                            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                                {displayedProducts.map((product) => (
                                    <Link
                                        key={product.id}
                                        href={`/marketplace/${product.slug}`}
                                        className="group flex flex-col border border-border bg-card transition-all hover:border-primary hover:shadow-md"
                                    >
                                        {/* Product Image with Floating Badges */}
                                        <div className="relative aspect-square w-full overflow-hidden border-b border-border bg-secondary/40">
                                            {product.image_url ? (
                                                <img
                                                    src={product.image_url}
                                                    alt={product.name}
                                                    className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
                                                />
                                            ) : (
                                                <div className="flex size-full items-center justify-center">
                                                    <Store className="size-10 text-muted-foreground/30" />
                                                </div>
                                            )}

                                            {/* Top-Left Carat Badge */}
                                            {product.purity && (
                                                <span className="absolute start-2.5 top-2.5 bg-[#18181B]/90 px-2 py-0.5 text-[11px] font-bold tracking-wider text-primary uppercase">
                                                    {product.purity}
                                                </span>
                                            )}

                                            {/* Top-Right Origin Badge */}
                                            <span className="absolute end-2.5 top-2.5 border border-border bg-card/90 px-2 py-0.5 text-[10px] font-semibold text-foreground backdrop-blur-xs">
                                                {originLabel(product.origin)}
                                            </span>

                                            {/* Bottom-Right Weight Pill */}
                                            {product.weight_grams && (
                                                <span
                                                    dir="ltr"
                                                    className="absolute end-2.5 bottom-2.5 bg-card/95 px-2 py-0.5 text-[11px] font-semibold text-foreground tabular-nums shadow-xs"
                                                >
                                                    {Number(
                                                        product.weight_grams,
                                                    ).toFixed(2)}{' '}
                                                    g
                                                </span>
                                            )}
                                        </div>

                                        {/* Card Body */}
                                        <div className="flex flex-1 flex-col justify-between p-4">
                                            <div>
                                                <div className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                                                    {product.category_name ??
                                                        t(
                                                            'marketplace.default_category',
                                                        )}
                                                </div>
                                                <h2 className="mt-1 line-clamp-2 text-sm leading-snug font-semibold text-foreground group-hover:text-primary">
                                                    {product.name}
                                                </h2>

                                                {/* Verified Seller Line */}
                                                <div className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
                                                    <ShieldCheck className="size-3.5 shrink-0 text-primary" />
                                                    <span className="truncate font-medium text-foreground/90">
                                                        {product.store.name}
                                                    </span>
                                                    {product.store
                                                        .wilaya_name && (
                                                        <span className="shrink-0">
                                                            ·{' '}
                                                            {
                                                                product.store
                                                                    .wilaya_name
                                                            }
                                                        </span>
                                                    )}
                                                </div>
                                            </div>

                                            {/* Amazon-style Price Block */}
                                            <div className="mt-4 border-t border-border pt-3">
                                                <div
                                                    dir="ltr"
                                                    className="w-fit text-lg font-bold text-foreground tabular-nums"
                                                >
                                                    {formatDzd(
                                                        product.computed_price_dzd,
                                                    )}
                                                </div>
                                                <div className="mt-1 flex items-center justify-between text-[11px]">
                                                    <span className="flex items-center gap-1 font-medium text-[#15803D]">
                                                        <span className="inline-block size-1.5 rounded-full bg-[#15803D]" />
                                                        {t(
                                                            'marketplace.available_badge',
                                                        )}
                                                    </span>
                                                    <span className="text-muted-foreground">
                                                        {product.pricing_mode ===
                                                        'weight_based'
                                                            ? t(
                                                                  'marketplace.indexed_badge',
                                                              )
                                                            : t(
                                                                  'marketplace.fixed_badge',
                                                              )}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    </Link>
                                ))}
                            </div>
                        ) : (
                            /* LIST VIEW (Amazon Search Results Style) */
                            <div className="flex flex-col gap-4">
                                {displayedProducts.map((product) => (
                                    <Link
                                        key={product.id}
                                        href={`/marketplace/${product.slug}`}
                                        className="group flex flex-col border border-border bg-card transition-all hover:border-primary hover:shadow-md sm:flex-row"
                                    >
                                        <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden border-b border-border bg-secondary/40 sm:aspect-square sm:w-52 sm:border-e sm:border-b-0">
                                            {product.image_url ? (
                                                <img
                                                    src={product.image_url}
                                                    alt={product.name}
                                                    className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
                                                />
                                            ) : (
                                                <div className="flex size-full items-center justify-center">
                                                    <Store className="size-10 text-muted-foreground/30" />
                                                </div>
                                            )}
                                            {product.purity && (
                                                <span className="absolute start-2.5 top-2.5 bg-[#18181B]/90 px-2 py-0.5 text-[11px] font-bold tracking-wider text-primary uppercase">
                                                    {product.purity}
                                                </span>
                                            )}
                                        </div>

                                        <div className="flex flex-1 flex-col justify-between p-5">
                                            <div>
                                                <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                                                    <span className="font-medium uppercase">
                                                        {product.category_name ??
                                                            t(
                                                                'marketplace.default_category',
                                                            )}
                                                    </span>
                                                    <span>·</span>
                                                    <span>
                                                        {originLabel(
                                                            product.origin,
                                                        )}
                                                    </span>
                                                    {product.weight_grams && (
                                                        <>
                                                            <span>·</span>
                                                            <span
                                                                dir="ltr"
                                                                className="font-semibold text-foreground tabular-nums"
                                                            >
                                                                {Number(
                                                                    product.weight_grams,
                                                                ).toFixed(
                                                                    2,
                                                                )}{' '}
                                                                g
                                                            </span>
                                                        </>
                                                    )}
                                                </div>

                                                <h2 className="mt-1.5 text-base font-bold text-foreground group-hover:text-primary">
                                                    {product.name}
                                                </h2>

                                                <div className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
                                                    <ShieldCheck className="size-4 text-primary" />
                                                    <span className="font-semibold text-foreground">
                                                        {product.store.name}
                                                    </span>
                                                    {product.store
                                                        .wilaya_name && (
                                                        <span>
                                                            ·{' '}
                                                            {
                                                                product.store
                                                                    .wilaya_name
                                                            }
                                                        </span>
                                                    )}
                                                </div>
                                            </div>

                                            <div className="mt-4 flex flex-wrap items-end justify-between gap-3 border-t border-border pt-3">
                                                <div>
                                                    <div
                                                        dir="ltr"
                                                        className="w-fit text-xl font-bold text-foreground tabular-nums"
                                                    >
                                                        {formatDzd(
                                                            product.computed_price_dzd,
                                                        )}
                                                    </div>
                                                    <div className="mt-0.5 flex items-center gap-2 text-xs">
                                                        <span className="font-medium text-[#15803D]">
                                                            {t(
                                                                'marketplace.in_stock_store',
                                                            )}
                                                        </span>
                                                        <span className="text-muted-foreground">
                                                            ·{' '}
                                                            {product.pricing_mode ===
                                                            'weight_based'
                                                                ? t(
                                                                      'marketplace.indexed_today',
                                                                  )
                                                                : t(
                                                                      'marketplace.fixed_badge',
                                                                  )}
                                                        </span>
                                                    </div>
                                                </div>

                                                <span className="inline-flex h-9 items-center bg-primary px-4 text-xs font-semibold text-primary-foreground transition-colors group-hover:bg-[#A68538]">
                                                    {t(
                                                        'marketplace.view_product_cta',
                                                    )}
                                                </span>
                                            </div>
                                        </div>
                                    </Link>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </section>
        </PublicLayout>
    );
}
