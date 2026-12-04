import { Head, Link, router } from '@inertiajs/react';
import { LayoutGrid, Map as MapIcon, MapPin, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import AlgeriaStoresMap, {
    type MapStoreItem,
} from '@/components/algeria-stores-map';
import { Badge } from '@/components/ui/badge';
import { useTranslation } from '@/hooks/use-translation';
import PublicLayout from '@/layouts/PublicLayout';
import { formatDzd } from '@/lib/gold-math';
import { WILAYAS } from '@/lib/wilayas';

export default function StoresDirectory({
    stores,
    filters,
}: {
    stores: MapStoreItem[];
    filters: { wilaya_code: string };
}) {
    const { t } = useTranslation();
    const [viewMode, setViewMode] = useState<'map' | 'grid'>('map');
    const [selectedStoreId, setSelectedStoreId] = useState<string | null>(
        stores[0]?.id ?? null,
    );

    return (
        <PublicLayout>
            <Head title={t('stores_dir.head_title')} />

            <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
                <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-border pb-6">
                    <div>
                        <span className="text-xs font-semibold tracking-wider text-primary uppercase">
                            {t('stores_dir.eyebrow')}
                        </span>
                        <h1 className="mt-1 text-3xl font-bold tracking-tight">
                            {t('stores_dir.title')}
                        </h1>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                        <div className="inline-flex border border-border bg-card p-0.5">
                            <button
                                type="button"
                                onClick={() => setViewMode('map')}
                                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold ${
                                    viewMode === 'map'
                                        ? 'bg-primary text-primary-foreground'
                                        : 'text-muted-foreground hover:text-foreground'
                                }`}
                            >
                                <MapIcon className="size-3.5" />
                                {t('stores_dir.map_list_view')}
                            </button>
                            <button
                                type="button"
                                onClick={() => setViewMode('grid')}
                                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold ${
                                    viewMode === 'grid'
                                        ? 'bg-primary text-primary-foreground'
                                        : 'text-muted-foreground hover:text-foreground'
                                }`}
                            >
                                <LayoutGrid className="size-3.5" />
                                {t('stores_dir.grid_view')}
                            </button>
                        </div>

                        <select
                            value={filters.wilaya_code}
                            onChange={(e) =>
                                router.get(
                                    '/stores',
                                    {
                                        wilaya_code:
                                            e.target.value || undefined,
                                    },
                                    { preserveState: true },
                                )
                            }
                            className="h-9 border border-input bg-card px-3 text-sm"
                        >
                            <option value="">
                                {t('stores_dir.all_wilayas')}
                            </option>
                            {WILAYAS.map((w) => (
                                <option key={w.code} value={w.code}>
                                    {w.code} - {w.name}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                {stores.length === 0 ? (
                    <div className="border border-border bg-card p-12 text-center text-sm text-muted-foreground">
                        {t('stores_dir.empty')}
                    </div>
                ) : viewMode === 'map' ? (
                    <div className="grid gap-6 lg:grid-cols-12">
                        <div className="flex flex-col gap-3 lg:col-span-5 lg:max-h-[540px] lg:overflow-y-auto lg:pe-1">
                            {stores.map((store) => {
                                const isSelected = store.id === selectedStoreId;
                                return (
                                    <div
                                        key={store.id}
                                        role="button"
                                        tabIndex={0}
                                        onClick={() =>
                                            setSelectedStoreId(store.id)
                                        }
                                        onKeyDown={(e) => {
                                            if (
                                                e.key === 'Enter' ||
                                                e.key === ' '
                                            ) {
                                                e.preventDefault();
                                                setSelectedStoreId(store.id);
                                            }
                                        }}
                                        className={`cursor-pointer border bg-card p-5 transition-colors ${
                                            isSelected
                                                ? 'border-primary ring-1 ring-primary'
                                                : 'border-border hover:border-foreground'
                                        }`}
                                    >
                                        <div className="flex items-start justify-between gap-2">
                                            <div className="min-w-0">
                                                <div className="flex items-center gap-2 font-semibold">
                                                    <ShieldCheck className="size-4 shrink-0 text-primary" />
                                                    <span className="truncate">
                                                        {store.name}
                                                    </span>
                                                </div>
                                                <div className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                                                    <MapPin className="size-3.5 shrink-0" />
                                                    {store.wilaya_code} -{' '}
                                                    {store.wilaya_name}
                                                </div>
                                            </div>
                                            {store.starting_price_18k && (
                                                <Badge
                                                    variant="outline"
                                                    className="shrink-0 rounded-none border-primary/40 text-primary tabular-nums"
                                                >
                                                    18k :{' '}
                                                    <span dir="ltr">
                                                        {formatDzd(
                                                            store.starting_price_18k,
                                                        )}
                                                    </span>
                                                </Badge>
                                            )}
                                        </div>
                                        {store.description && (
                                            <p className="mt-2 line-clamp-2 text-xs text-muted-foreground">
                                                {store.description}
                                            </p>
                                        )}
                                        <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-xs text-muted-foreground tabular-nums">
                                            <span>
                                                {t(
                                                    'stores_dir.rates_and_products',
                                                    {
                                                        rates: store.gold_prices_count,
                                                        products:
                                                            store.products_count,
                                                    },
                                                )}
                                            </span>
                                            <Link
                                                href={`/stores/${store.slug}`}
                                                onClick={(e) =>
                                                    e.stopPropagation()
                                                }
                                                className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
                                            >
                                                {t('stores_dir.view_store')}
                                                <span className="inline-block rtl:rotate-180">
                                                    →
                                                </span>
                                            </Link>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                        <div className="lg:col-span-7">
                            <AlgeriaStoresMap
                                stores={stores}
                                selectedStoreId={selectedStoreId}
                                onSelectStore={setSelectedStoreId}
                                height={540}
                            />
                        </div>
                    </div>
                ) : (
                    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                        {stores.map((store) => (
                            <Link
                                key={store.id}
                                href={`/stores/${store.slug}`}
                                className="flex flex-col justify-between border border-border bg-card p-6 transition-colors hover:border-foreground"
                            >
                                <div>
                                    <div className="flex items-center gap-2 font-semibold">
                                        <ShieldCheck className="size-4 shrink-0 text-primary" />
                                        <span className="truncate">
                                            {store.name}
                                        </span>
                                    </div>
                                    <div className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                                        <MapPin className="size-3.5" />
                                        {store.wilaya_code} -{' '}
                                        {store.wilaya_name}
                                    </div>
                                    {store.description && (
                                        <p className="mt-3 line-clamp-2 text-sm text-muted-foreground">
                                            {store.description}
                                        </p>
                                    )}
                                </div>
                                <div className="mt-5 flex items-center justify-between border-t border-border pt-3 text-xs text-muted-foreground tabular-nums">
                                    <span>
                                        {t('stores_dir.rates_count', {
                                            count: store.gold_prices_count,
                                        })}
                                    </span>
                                    <span>
                                        {t('stores_dir.published_count', {
                                            count: store.products_count,
                                        })}
                                    </span>
                                </div>
                            </Link>
                        ))}
                    </div>
                )}
            </section>
        </PublicLayout>
    );
}
