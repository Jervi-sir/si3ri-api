import { Head, router, useForm } from '@inertiajs/react';
import {
    AlertTriangle,
    Lock,
    Monitor,
    Pencil,
    Plus,
    Trash2,
    X,
} from 'lucide-react';
import { Fragment, useMemo, useRef, useState, type FormEvent } from 'react';
import StoreDisplayBoard from '@/components/store-display-board';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { useTranslation } from '@/hooks/use-translation';
import type { TranslationKey } from '@/i18n';
import JewelerLayout from '@/layouts/JewelerLayout';
import {
    automaticStorePriceDzd,
    DIRECTION_LABELS,
    formatDzd,
    formatUsd,
    ORIGIN_LABELS,
    PURITY_LABELS,
    type GoldPurity,
} from '@/lib/gold-math';

interface PriceRow {
    id: string;
    purity: string;
    origin: string;
    direction: string;
    pricing_mode: string;
    fixed_price_dzd: string | null;
    adjustment_percentage: string;
    adjustment_amount_dzd: string;
    current_price_dzd: string | null;
    is_published: boolean;
}

const ALL_PURITIES = Object.keys(PURITY_LABELS) as GoldPurity[];
const ALL_ORIGINS = Object.keys(ORIGIN_LABELS);
const ALL_DIRECTIONS = ['sell', 'buy'] as const;

function PricingModeSelector({
    value,
    label,
    onChange,
}: {
    value: string;
    label?: string;
    onChange: (mode: 'automatic' | 'fixed') => void;
}) {
    const { t } = useTranslation();
    const resolvedLabel = label ?? t('store_gold_prices.step_mode_label');
    const options = [
        {
            value: 'automatic' as const,
            title: t('store_gold_prices.mode_auto_title'),
            description: t('store_gold_prices.mode_auto_desc'),
        },
        {
            value: 'fixed' as const,
            title: t('store_gold_prices.mode_fixed_title'),
            description: t('store_gold_prices.mode_fixed_desc'),
        },
    ];

    return (
        <div className="flex flex-col gap-2">
            <Label>{resolvedLabel}</Label>
            <div className="grid gap-3 sm:grid-cols-2">
                {options.map((opt) => {
                    const selected = value === opt.value;

                    return (
                        <button
                            key={opt.value}
                            type="button"
                            onClick={() => onChange(opt.value)}
                            className={`flex flex-col gap-1 border p-3.5 text-start transition-all duration-150 ${
                                selected
                                    ? 'border-primary bg-accent'
                                    : 'border-border bg-background hover:border-foreground/40'
                            }`}
                        >
                            <div className="flex items-center justify-between">
                                <span className="text-sm font-semibold">
                                    {opt.title}
                                </span>
                                <span
                                    className={`size-3 border ${
                                        selected
                                            ? 'border-primary bg-primary'
                                            : 'border-muted-foreground/40'
                                    }`}
                                />
                            </div>
                            <p className="text-xs leading-relaxed text-muted-foreground">
                                {opt.description}
                            </p>
                        </button>
                    );
                })}
            </div>
        </div>
    );
}

function DirectionSelector({
    value,
    configuredDirections,
    onChange,
}: {
    value: string;
    configuredDirections: Set<string>;
    onChange: (dir: 'sell' | 'buy') => void;
}) {
    const { t } = useTranslation();
    const options = [
        {
            value: 'sell' as const,
            title: t('store_gold_prices.dir_sell_title'),
            description: t('store_gold_prices.dir_sell_desc'),
        },
        {
            value: 'buy' as const,
            title: t('store_gold_prices.dir_buy_title'),
            description: t('store_gold_prices.dir_buy_desc'),
        },
    ];

    return (
        <div className="flex flex-col gap-2">
            <Label>{t('store_gold_prices.step_direction_label')}</Label>
            <div className="grid gap-3 sm:grid-cols-2">
                {options.map((opt) => {
                    const isConfigured = configuredDirections.has(opt.value);
                    const selected = value === opt.value;

                    return (
                        <button
                            key={opt.value}
                            type="button"
                            onClick={() => onChange(opt.value)}
                            className={`flex flex-col gap-1 border p-3.5 text-start transition-all duration-150 ${
                                selected
                                    ? 'border-primary bg-accent'
                                    : 'border-border bg-background hover:border-foreground/40'
                            }`}
                        >
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-sm font-semibold">
                                    {opt.title}
                                </span>
                                <div className="flex items-center gap-2">
                                    {isConfigured && (
                                        <span className="border border-primary/40 bg-accent px-1.5 py-0.5 text-[10px] font-medium text-primary uppercase">
                                            {t(
                                                'store_gold_prices.already_configured',
                                            )}
                                        </span>
                                    )}
                                    <span
                                        className={`size-3 border ${
                                            selected
                                                ? 'border-primary bg-primary'
                                                : 'border-muted-foreground/40'
                                        }`}
                                    />
                                </div>
                            </div>
                            <p className="text-xs leading-relaxed text-muted-foreground">
                                {opt.description}
                            </p>
                        </button>
                    );
                })}
            </div>
        </div>
    );
}

export default function StoreGoldPrices({
    store,
    latest_spot,
    prices,
}: {
    store: {
        id: string;
        name: string;
        slug: string;
        usd_dzd_rate: string | null;
    };
    latest_spot: {
        price_usd_per_ounce: string;
        quoted_at: string;
    } | null;
    prices: PriceRow[];
}) {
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
        if (dirKey === 'sell') return t('store_gold_prices.direction_sell');
        if (dirKey === 'buy') return t('store_gold_prices.direction_buy');
        return DIRECTION_LABELS[dirKey] ?? dirKey;
    };

    const rowRefs = useRef<Record<string, HTMLTableRowElement | null>>({});
    const [editingId, setEditingId] = useState<string | null>(null);
    const [highlightedId, setHighlightedId] = useState<string | null>(null);
    const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
    const [showAddForm, setShowAddForm] = useState(prices.length === 0);
    const [showDisplayPreview, setShowDisplayPreview] = useState(true);

    const publishedDisplayPrices = useMemo(
        () =>
            prices
                .filter((p) => p.is_published && p.current_price_dzd !== null)
                .map((p) => ({
                    id: p.id,
                    purity: p.purity,
                    origin: p.origin,
                    direction: p.direction,
                    current_price_dzd: p.current_price_dzd as string,
                })),
        [prices],
    );

    const usedKeys = useMemo(
        () =>
            new Set(
                prices.map((p) => `${p.purity}|${p.origin}|${p.direction}`),
            ),
        [prices],
    );

    const firstUnused = useMemo(() => {
        for (const purity of ALL_PURITIES) {
            for (const origin of ALL_ORIGINS) {
                for (const direction of ALL_DIRECTIONS) {
                    if (!usedKeys.has(`${purity}|${origin}|${direction}`)) {
                        return { purity, origin, direction };
                    }
                }
            }
        }
        return {
            purity: '18k' as GoldPurity,
            origin: 'algerian',
            direction: 'sell' as const,
        };
    }, [usedKeys]);

    const rateForm = useForm({
        usd_dzd_rate: store.usd_dzd_rate ?? '',
    });

    const addForm = useForm({
        purity: firstUnused.purity,
        origin: firstUnused.origin,
        direction: firstUnused.direction,
        pricing_mode: store.usd_dzd_rate ? 'automatic' : 'fixed',
        fixed_price_dzd: '',
        adjustment_percentage: '0',
        adjustment_amount_dzd: '0',
        is_published: true,
    });

    const editForm = useForm({
        purity: '18k',
        origin: 'algerian',
        direction: 'sell',
        pricing_mode: 'automatic',
        fixed_price_dzd: '',
        adjustment_percentage: '0',
        adjustment_amount_dzd: '0',
        is_published: true,
    });

    const configuredDirectionsForPair = useMemo(() => {
        const set = new Set<string>();
        for (const dir of ALL_DIRECTIONS) {
            if (
                usedKeys.has(
                    `${addForm.data.purity}|${addForm.data.origin}|${dir}`,
                )
            ) {
                set.add(dir);
            }
        }
        return set;
    }, [usedKeys, addForm.data.purity, addForm.data.origin]);

    function jumpToExistingRow(match: PriceRow) {
        setShowAddForm(false);
        setEditingId(match.id);
        setHighlightedId(match.id);
        editForm.setData({
            purity: match.purity,
            origin: match.origin,
            direction: match.direction,
            pricing_mode: match.pricing_mode,
            fixed_price_dzd: match.fixed_price_dzd ?? '',
            adjustment_percentage: match.adjustment_percentage ?? '0',
            adjustment_amount_dzd: match.adjustment_amount_dzd ?? '0',
            is_published: match.is_published,
        });

        window.setTimeout(() => {
            rowRefs.current[match.id]?.scrollIntoView({
                behavior: 'smooth',
                block: 'center',
            });
        }, 80);

        window.setTimeout(() => {
            setHighlightedId((current) =>
                current === match.id ? null : current,
            );
        }, 2200);
    }

    function handleAddTupleChange(
        field: 'purity' | 'origin' | 'direction',
        nextValue: string,
    ) {
        const nextPurity =
            field === 'purity'
                ? (nextValue as GoldPurity)
                : addForm.data.purity;
        const nextOrigin = field === 'origin' ? nextValue : addForm.data.origin;
        const nextDirection =
            field === 'direction'
                ? (nextValue as (typeof ALL_DIRECTIONS)[number])
                : addForm.data.direction;

        addForm.setData({
            ...addForm.data,
            purity: nextPurity,
            origin: nextOrigin,
            direction: nextDirection,
        });

        const match = prices.find(
            (p) =>
                p.purity === nextPurity &&
                p.origin === nextOrigin &&
                p.direction === nextDirection,
        );

        if (match) {
            jumpToExistingRow(match);
        }
    }

    function computePreview(formData: {
        purity: string;
        pricing_mode: string;
        fixed_price_dzd: string;
        adjustment_percentage: string;
        adjustment_amount_dzd: string;
    }): string | null {
        if (formData.pricing_mode === 'fixed') {
            return formData.fixed_price_dzd || null;
        }
        if (!latest_spot?.price_usd_per_ounce || !store.usd_dzd_rate) {
            return null;
        }
        try {
            return automaticStorePriceDzd(
                latest_spot.price_usd_per_ounce,
                formData.purity as GoldPurity,
                store.usd_dzd_rate,
                formData.adjustment_percentage || '0',
                formData.adjustment_amount_dzd || '0',
            );
        } catch {
            return null;
        }
    }

    const addPreviewDzd = useMemo(
        () => computePreview(addForm.data),
        [addForm.data, latest_spot, store.usd_dzd_rate],
    );

    const editPreviewDzd = useMemo(
        () => computePreview(editForm.data),
        [editForm.data, latest_spot, store.usd_dzd_rate],
    );

    function startInlineEdit(row: PriceRow) {
        if (editingId === row.id) {
            setEditingId(null);
            return;
        }
        setEditingId(row.id);
        editForm.setData({
            purity: row.purity,
            origin: row.origin,
            direction: row.direction,
            pricing_mode: row.pricing_mode,
            fixed_price_dzd: row.fixed_price_dzd ?? '',
            adjustment_percentage: row.adjustment_percentage ?? '0',
            adjustment_amount_dzd: row.adjustment_amount_dzd ?? '0',
            is_published: row.is_published,
        });
    }

    function submitRate(e: FormEvent) {
        e.preventDefault();
        rateForm.put(`/dashboard/stores/${store.id}/exchange-rate`);
    }

    function submitEdit(e: FormEvent) {
        e.preventDefault();
        editForm.post(`/dashboard/stores/${store.id}/gold-prices`, {
            preserveScroll: true,
            onSuccess: () => setEditingId(null),
        });
    }

    function submitAdd(e: FormEvent) {
        e.preventDefault();
        addForm.post(`/dashboard/stores/${store.id}/gold-prices`, {
            preserveScroll: true,
            onSuccess: () => {
                addForm.setData({
                    ...addForm.data,
                    fixed_price_dzd: '',
                    adjustment_percentage: '0',
                    adjustment_amount_dzd: '0',
                });
            },
        });
    }

    return (
        <JewelerLayout
            store={store}
            title={t('store_gold_prices.layout_title')}
        >
            <Head
                title={t('store_gold_prices.head_title', {
                    store: store.name,
                })}
            />

            {/* Top Row: Live XAU/USD + Confidential USD/DZD Rate */}
            <div className="mb-8 grid gap-6 lg:grid-cols-2">
                <div className="flex flex-col justify-between border border-border bg-card p-6">
                    <div>
                        <span className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                            {t('store_gold_prices.spot_ref_label')}
                        </span>
                        <div
                            dir="ltr"
                            className="mt-2 w-fit text-3xl font-bold tabular-nums"
                        >
                            {latest_spot
                                ? `${formatUsd(latest_spot.price_usd_per_ounce)} / oz`
                                : '-'}
                        </div>
                        <p className="mt-2 text-xs text-muted-foreground">
                            {t('store_gold_prices.spot_auto_note_prefix')}{' '}
                            <strong>
                                {t('store_gold_prices.spot_auto_note_strong')}
                            </strong>{' '}
                            {t('store_gold_prices.spot_auto_note_suffix')}
                        </p>
                    </div>
                    <div className="mt-4 border-t border-border pt-3">
                        <a
                            href={`/stores/${store.slug}/display`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
                        >
                            <Monitor className="size-3.5" />
                            {t('store_gold_prices.open_display_link')}
                        </a>
                    </div>
                </div>

                <form
                    onSubmit={submitRate}
                    className="flex flex-col justify-between gap-4 border border-border bg-card p-6"
                >
                    <div>
                        <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-primary uppercase">
                            <Lock className="size-3.5" />
                            {t('store_gold_prices.private_rate_label')}
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">
                            {t('store_gold_prices.private_rate_note')}
                        </p>
                    </div>
                    <div className="flex gap-2">
                        <Input
                            type="number"
                            step="0.01"
                            dir="ltr"
                            placeholder={t(
                                'store_gold_prices.rate_placeholder',
                            )}
                            value={rateForm.data.usd_dzd_rate}
                            onChange={(e) =>
                                rateForm.setData('usd_dzd_rate', e.target.value)
                            }
                            className="rounded-none tabular-nums"
                            required
                        />
                        <Button
                            type="submit"
                            disabled={rateForm.processing}
                            className="rounded-none"
                        >
                            {t('store_gold_prices.save_recalc_btn')}
                        </Button>
                    </div>
                </form>
            </div>

            {/* Toggleable Creation Form FIRST (only unused combinations) */}
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h2 className="text-base font-bold">
                        {t('store_gold_prices.section_title', {
                            count: prices.length,
                        })}
                    </h2>
                    <p className="text-xs text-muted-foreground">
                        {t('store_gold_prices.section_subtitle')}
                    </p>
                </div>
                <Button
                    type="button"
                    onClick={() => {
                        if (!showAddForm) {
                            addForm.setData({
                                ...addForm.data,
                                purity: firstUnused.purity,
                                origin: firstUnused.origin,
                                direction: firstUnused.direction,
                            });
                        }
                        setShowAddForm((v) => !v);
                    }}
                    variant={showAddForm ? 'outline' : 'default'}
                    className={
                        showAddForm
                            ? 'rounded-none'
                            : 'rounded-none bg-primary text-primary-foreground hover:bg-[#A68538]'
                    }
                >
                    {showAddForm ? (
                        <>
                            <X data-icon="inline-start" />
                            {t('store_gold_prices.close_form_btn')}
                        </>
                    ) : (
                        <>
                            <Plus data-icon="inline-start" />
                            {t('store_gold_prices.add_rate_btn')}
                        </>
                    )}
                </Button>
            </div>

            <div
                className={`grid transition-all duration-300 ease-out ${
                    showAddForm
                        ? 'mb-8 grid-rows-[1fr] opacity-100'
                        : 'pointer-events-none mb-0 grid-rows-[0fr] opacity-0'
                }`}
            >
                <div className="overflow-hidden">
                    <form
                        onSubmit={submitAdd}
                        className="flex flex-col gap-4 border border-primary/50 bg-card p-6"
                    >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                                <h3 className="text-sm font-bold">
                                    {t('store_gold_prices.new_rate_title')}
                                </h3>
                                <p className="text-xs text-muted-foreground">
                                    {t('store_gold_prices.new_rate_note')}
                                </p>
                            </div>
                            {addPreviewDzd && (
                                <div
                                    dir="ltr"
                                    className="border border-primary/40 bg-accent px-3 py-1 text-sm font-bold tabular-nums"
                                >
                                    {t('store_gold_prices.preview_badge', {
                                        price: formatDzd(addPreviewDzd),
                                    })}
                                </div>
                            )}
                        </div>

                        {addForm.data.pricing_mode === 'automatic' &&
                            !store.usd_dzd_rate && (
                                <div className="flex items-center gap-2 border border-destructive/40 bg-destructive/5 px-4 py-3 text-xs text-destructive">
                                    <AlertTriangle className="size-4 shrink-0" />
                                    <span>
                                        {t(
                                            'store_gold_prices.missing_rate_prefix',
                                        )}{' '}
                                        <strong>
                                            {t(
                                                'store_gold_prices.missing_rate_strong',
                                            )}
                                        </strong>{' '}
                                        {t(
                                            'store_gold_prices.missing_rate_suffix',
                                        )}
                                    </span>
                                </div>
                            )}

                        <DirectionSelector
                            value={addForm.data.direction}
                            configuredDirections={configuredDirectionsForPair}
                            onChange={(dir) =>
                                handleAddTupleChange('direction', dir)
                            }
                        />

                        <div className="grid gap-5 lg:grid-cols-2">
                            <div className="flex flex-col gap-2">
                                <Label>
                                    {t('store_gold_prices.step_purity_label')}
                                </Label>
                                <div className="flex flex-wrap gap-2">
                                    {ALL_PURITIES.map((p) => {
                                        const selected =
                                            addForm.data.purity === p;
                                        const exists = usedKeys.has(
                                            `${p}|${addForm.data.origin}|${addForm.data.direction}`,
                                        );

                                        return (
                                            <button
                                                key={p}
                                                type="button"
                                                onClick={() =>
                                                    handleAddTupleChange(
                                                        'purity',
                                                        p,
                                                    )
                                                }
                                                className={`inline-flex items-center gap-2 border px-3 py-2 text-xs font-semibold uppercase transition-all duration-150 ${
                                                    selected
                                                        ? 'border-primary bg-accent text-foreground'
                                                        : 'border-border bg-background text-foreground/80 hover:border-foreground/40'
                                                }`}
                                            >
                                                <span>{p}</span>
                                                {exists && (
                                                    <span
                                                        className="size-1.5 bg-primary"
                                                        title={t(
                                                            'store_gold_prices.already_configured',
                                                        )}
                                                    />
                                                )}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            <div className="flex flex-col gap-2">
                                <Label>
                                    {t('store_gold_prices.step_origin_label')}
                                </Label>
                                <div className="flex flex-wrap gap-2">
                                    {ALL_ORIGINS.map((k) => {
                                        const selected =
                                            addForm.data.origin === k;
                                        const exists = usedKeys.has(
                                            `${addForm.data.purity}|${k}|${addForm.data.direction}`,
                                        );

                                        return (
                                            <button
                                                key={k}
                                                type="button"
                                                onClick={() =>
                                                    handleAddTupleChange(
                                                        'origin',
                                                        k,
                                                    )
                                                }
                                                className={`inline-flex items-center gap-2 border px-3 py-2 text-xs font-semibold transition-all duration-150 ${
                                                    selected
                                                        ? 'border-primary bg-accent text-foreground'
                                                        : 'border-border bg-background text-foreground/80 hover:border-foreground/40'
                                                }`}
                                            >
                                                <span>{originLabel(k)}</span>
                                                {exists && (
                                                    <span
                                                        className="size-1.5 bg-primary"
                                                        title={t(
                                                            'store_gold_prices.already_configured',
                                                        )}
                                                    />
                                                )}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>

                        <PricingModeSelector
                            value={addForm.data.pricing_mode}
                            onChange={(mode) =>
                                addForm.setData('pricing_mode', mode)
                            }
                        />

                        {addForm.data.pricing_mode === 'fixed' ? (
                            <div className="flex max-w-xs flex-col gap-1.5">
                                <Label>
                                    {t('store_gold_prices.fixed_price_label')}
                                </Label>
                                <Input
                                    type="number"
                                    step="0.01"
                                    dir="ltr"
                                    value={addForm.data.fixed_price_dzd}
                                    onChange={(e) =>
                                        addForm.setData(
                                            'fixed_price_dzd',
                                            e.target.value,
                                        )
                                    }
                                    className="rounded-none tabular-nums"
                                    required
                                />
                            </div>
                        ) : (
                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="flex flex-col gap-1.5">
                                    <Label>
                                        {t('store_gold_prices.adj_pct_label')}
                                    </Label>
                                    <Input
                                        type="number"
                                        step="0.1"
                                        dir="ltr"
                                        value={
                                            addForm.data.adjustment_percentage
                                        }
                                        onChange={(e) =>
                                            addForm.setData(
                                                'adjustment_percentage',
                                                e.target.value,
                                            )
                                        }
                                        className="rounded-none tabular-nums"
                                    />
                                </div>
                                <div className="flex flex-col gap-1.5">
                                    <Label>
                                        {t('store_gold_prices.adj_dzd_label')}
                                    </Label>
                                    <Input
                                        type="number"
                                        step="10"
                                        dir="ltr"
                                        value={
                                            addForm.data.adjustment_amount_dzd
                                        }
                                        onChange={(e) =>
                                            addForm.setData(
                                                'adjustment_amount_dzd',
                                                e.target.value,
                                            )
                                        }
                                        className="rounded-none tabular-nums"
                                    />
                                </div>
                            </div>
                        )}

                        <div className="flex items-center justify-between pt-2">
                            <label className="flex items-center gap-2 text-sm">
                                <input
                                    type="checkbox"
                                    checked={addForm.data.is_published}
                                    onChange={(e) =>
                                        addForm.setData(
                                            'is_published',
                                            e.target.checked,
                                        )
                                    }
                                />
                                <span>
                                    {t('store_gold_prices.publish_checkbox')}
                                </span>
                            </label>
                            <Button
                                type="submit"
                                disabled={addForm.processing}
                                className="rounded-none bg-primary text-primary-foreground transition-transform duration-150 hover:bg-[#A68538] active:scale-[0.98]"
                            >
                                {t('store_gold_prices.add_submit_btn')}
                            </Button>
                        </div>
                    </form>
                </div>
            </div>

            {/* Existing Prices Table with Inline Row Editing */}
            <div className="border border-border bg-card">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>
                                {t('store_gold_prices.col_purity')}
                            </TableHead>
                            <TableHead>
                                {t('store_gold_prices.col_origin')}
                            </TableHead>
                            <TableHead>
                                {t('store_gold_prices.col_direction')}
                            </TableHead>
                            <TableHead>
                                {t('store_gold_prices.col_mode')}
                            </TableHead>
                            <TableHead>
                                {t('store_gold_prices.col_visibility')}
                            </TableHead>
                            <TableHead className="text-end">
                                {t('store_gold_prices.col_price')}
                            </TableHead>
                            <TableHead className="text-end">
                                {t('store_gold_prices.col_actions')}
                            </TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {prices.length === 0 ? (
                            <TableRow>
                                <TableCell
                                    colSpan={7}
                                    className="py-10 text-center text-muted-foreground"
                                >
                                    {t('store_gold_prices.empty_table')}
                                </TableCell>
                            </TableRow>
                        ) : (
                            prices.map((row) => {
                                const isEditing = editingId === row.id;
                                const isHighlighted = highlightedId === row.id;

                                return (
                                    <Fragment key={row.id}>
                                        <TableRow
                                            ref={(el) => {
                                                rowRefs.current[row.id] = el;
                                            }}
                                            className={`transition-all duration-300 ${
                                                isHighlighted
                                                    ? 'bg-primary/20 ring-1 ring-primary ring-inset'
                                                    : isEditing
                                                      ? 'bg-accent/70'
                                                      : ''
                                            }`}
                                        >
                                            <TableCell>
                                                <Badge
                                                    variant="secondary"
                                                    className="rounded-none uppercase"
                                                >
                                                    {row.purity}
                                                </Badge>
                                            </TableCell>
                                            <TableCell>
                                                {originLabel(row.origin)}
                                            </TableCell>
                                            <TableCell>
                                                {directionLabel(row.direction)}
                                            </TableCell>
                                            <TableCell className="text-xs">
                                                {row.pricing_mode ===
                                                'automatic'
                                                    ? t(
                                                          'store_gold_prices.mode_auto_short',
                                                          {
                                                              pct: row.adjustment_percentage,
                                                              dzd: row.adjustment_amount_dzd,
                                                          },
                                                      )
                                                    : t(
                                                          'store_gold_prices.mode_fixed_short',
                                                      )}
                                            </TableCell>
                                            <TableCell>
                                                <Badge
                                                    variant={
                                                        row.is_published
                                                            ? 'default'
                                                            : 'outline'
                                                    }
                                                    className="rounded-none"
                                                >
                                                    {row.is_published
                                                        ? t(
                                                              'store_gold_prices.status_published',
                                                          )
                                                        : t(
                                                              'store_gold_prices.status_hidden',
                                                          )}
                                                </Badge>
                                            </TableCell>
                                            <TableCell
                                                dir="ltr"
                                                className="text-end font-bold tabular-nums"
                                            >
                                                {formatDzd(
                                                    row.current_price_dzd,
                                                )}
                                            </TableCell>
                                            <TableCell className="text-end">
                                                <div className="inline-flex items-center gap-1">
                                                    <Button
                                                        type="button"
                                                        variant={
                                                            isEditing
                                                                ? 'default'
                                                                : 'outline'
                                                        }
                                                        size="sm"
                                                        onClick={() =>
                                                            startInlineEdit(row)
                                                        }
                                                        className="rounded-none"
                                                    >
                                                        {isEditing ? (
                                                            <>
                                                                <X data-icon="inline-start" />
                                                                {t(
                                                                    'store_gold_prices.close_btn',
                                                                )}
                                                            </>
                                                        ) : (
                                                            <>
                                                                <Pencil data-icon="inline-start" />
                                                                {t(
                                                                    'store_gold_prices.edit_btn',
                                                                )}
                                                            </>
                                                        )}
                                                    </Button>
                                                    <Button
                                                        type="button"
                                                        variant={
                                                            deleteTargetId ===
                                                            row.id
                                                                ? 'destructive'
                                                                : 'ghost'
                                                        }
                                                        size="sm"
                                                        onClick={() => {
                                                            setEditingId(null);
                                                            setDeleteTargetId(
                                                                (current) =>
                                                                    current ===
                                                                    row.id
                                                                        ? null
                                                                        : row.id,
                                                            );
                                                        }}
                                                        className={
                                                            deleteTargetId ===
                                                            row.id
                                                                ? 'rounded-none'
                                                                : 'rounded-none text-destructive hover:text-destructive'
                                                        }
                                                        title={t(
                                                            'store_gold_prices.delete_title',
                                                        )}
                                                    >
                                                        <Trash2 className="size-4" />
                                                    </Button>
                                                </div>
                                            </TableCell>
                                        </TableRow>

                                        {/* Inline Delete Confirmation Directly Under the Row */}
                                        {deleteTargetId === row.id && (
                                            <TableRow className="bg-destructive/5 hover:bg-destructive/5">
                                                <TableCell
                                                    colSpan={7}
                                                    className="border-s-2 border-s-destructive p-4"
                                                >
                                                    <div className="flex animate-in flex-wrap items-center justify-between gap-3 duration-150 fade-in slide-in-from-top-1">
                                                        <p className="text-xs text-foreground">
                                                            {t(
                                                                'store_gold_prices.delete_confirm_prefix',
                                                            )}{' '}
                                                            <strong className="uppercase">
                                                                {row.purity}
                                                            </strong>{' '}
                                                            ·{' '}
                                                            <strong>
                                                                {originLabel(
                                                                    row.origin,
                                                                )}
                                                            </strong>{' '}
                                                            ·{' '}
                                                            <strong>
                                                                {directionLabel(
                                                                    row.direction,
                                                                )}
                                                            </strong>{' '}
                                                            (
                                                            <span
                                                                dir="ltr"
                                                                className="tabular-nums"
                                                            >
                                                                {formatDzd(
                                                                    row.current_price_dzd,
                                                                )}
                                                            </span>
                                                            ) ?
                                                        </p>
                                                        <div className="flex items-center gap-2">
                                                            <Button
                                                                type="button"
                                                                size="sm"
                                                                variant="outline"
                                                                onClick={() =>
                                                                    setDeleteTargetId(
                                                                        null,
                                                                    )
                                                                }
                                                                className="rounded-none bg-card"
                                                            >
                                                                {t(
                                                                    'store_gold_prices.cancel_btn',
                                                                )}
                                                            </Button>
                                                            <Button
                                                                type="button"
                                                                size="sm"
                                                                variant="destructive"
                                                                onClick={() => {
                                                                    setDeleteTargetId(
                                                                        null,
                                                                    );
                                                                    router.delete(
                                                                        `/dashboard/stores/${store.id}/gold-prices/${row.id}`,
                                                                        {
                                                                            preserveScroll: true,
                                                                        },
                                                                    );
                                                                }}
                                                                className="rounded-none"
                                                            >
                                                                {t(
                                                                    'store_gold_prices.confirm_delete_btn',
                                                                )}
                                                            </Button>
                                                        </div>
                                                    </div>
                                                </TableCell>
                                            </TableRow>
                                        )}

                                        {/* Inline Edit Form Directly Under the Row */}
                                        {isEditing && (
                                            <TableRow className="bg-background hover:bg-background">
                                                <TableCell
                                                    colSpan={7}
                                                    className="border-s-2 border-s-primary p-5"
                                                >
                                                    <form
                                                        onSubmit={submitEdit}
                                                        className="flex animate-in flex-col gap-4 duration-200 fade-in slide-in-from-top-2"
                                                    >
                                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                                            <div className="text-xs font-semibold tracking-wider text-primary uppercase">
                                                                {t(
                                                                    'store_gold_prices.editing_header',
                                                                    {
                                                                        purity: row.purity.toUpperCase(),
                                                                        origin: originLabel(
                                                                            row.origin,
                                                                        ),
                                                                        direction:
                                                                            directionLabel(
                                                                                row.direction,
                                                                            ),
                                                                    },
                                                                )}
                                                            </div>
                                                            {editPreviewDzd && (
                                                                <div
                                                                    dir="ltr"
                                                                    className="border border-primary/40 bg-accent px-3 py-1 text-xs font-bold tabular-nums"
                                                                >
                                                                    {t(
                                                                        'store_gold_prices.new_preview_badge',
                                                                        {
                                                                            price: formatDzd(
                                                                                editPreviewDzd,
                                                                            ),
                                                                        },
                                                                    )}
                                                                </div>
                                                            )}
                                                        </div>

                                                        <PricingModeSelector
                                                            label={t(
                                                                'store_gold_prices.edit_mode_label',
                                                            )}
                                                            value={
                                                                editForm.data
                                                                    .pricing_mode
                                                            }
                                                            onChange={(mode) =>
                                                                editForm.setData(
                                                                    'pricing_mode',
                                                                    mode,
                                                                )
                                                            }
                                                        />

                                                        <div className="grid gap-4 sm:grid-cols-2">
                                                            {editForm.data
                                                                .pricing_mode ===
                                                            'fixed' ? (
                                                                <div className="flex flex-col gap-1.5">
                                                                    <Label>
                                                                        {t(
                                                                            'store_gold_prices.fixed_price_label',
                                                                        )}
                                                                    </Label>
                                                                    <Input
                                                                        type="number"
                                                                        step="0.01"
                                                                        dir="ltr"
                                                                        value={
                                                                            editForm
                                                                                .data
                                                                                .fixed_price_dzd
                                                                        }
                                                                        onChange={(
                                                                            e,
                                                                        ) =>
                                                                            editForm.setData(
                                                                                'fixed_price_dzd',
                                                                                e
                                                                                    .target
                                                                                    .value,
                                                                            )
                                                                        }
                                                                        className="rounded-none tabular-nums"
                                                                        required
                                                                    />
                                                                </div>
                                                            ) : (
                                                                <>
                                                                    <div className="flex flex-col gap-1.5">
                                                                        <Label>
                                                                            {t(
                                                                                'store_gold_prices.edit_adj_pct_label',
                                                                            )}
                                                                        </Label>
                                                                        <Input
                                                                            type="number"
                                                                            step="0.1"
                                                                            dir="ltr"
                                                                            value={
                                                                                editForm
                                                                                    .data
                                                                                    .adjustment_percentage
                                                                            }
                                                                            onChange={(
                                                                                e,
                                                                            ) =>
                                                                                editForm.setData(
                                                                                    'adjustment_percentage',
                                                                                    e
                                                                                        .target
                                                                                        .value,
                                                                                )
                                                                            }
                                                                            className="rounded-none tabular-nums"
                                                                        />
                                                                    </div>
                                                                    <div className="flex flex-col gap-1.5">
                                                                        <Label>
                                                                            {t(
                                                                                'store_gold_prices.edit_adj_dzd_label',
                                                                            )}
                                                                        </Label>
                                                                        <Input
                                                                            type="number"
                                                                            step="10"
                                                                            dir="ltr"
                                                                            value={
                                                                                editForm
                                                                                    .data
                                                                                    .adjustment_amount_dzd
                                                                            }
                                                                            onChange={(
                                                                                e,
                                                                            ) =>
                                                                                editForm.setData(
                                                                                    'adjustment_amount_dzd',
                                                                                    e
                                                                                        .target
                                                                                        .value,
                                                                                )
                                                                            }
                                                                            className="rounded-none tabular-nums"
                                                                        />
                                                                    </div>
                                                                </>
                                                            )}
                                                        </div>

                                                        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                                                            <label className="flex items-center gap-2 text-xs">
                                                                <input
                                                                    type="checkbox"
                                                                    checked={
                                                                        editForm
                                                                            .data
                                                                            .is_published
                                                                    }
                                                                    onChange={(
                                                                        e,
                                                                    ) =>
                                                                        editForm.setData(
                                                                            'is_published',
                                                                            e
                                                                                .target
                                                                                .checked,
                                                                        )
                                                                    }
                                                                />
                                                                <span>
                                                                    {t(
                                                                        'store_gold_prices.publish_checkbox',
                                                                    )}
                                                                </span>
                                                            </label>
                                                            <div className="flex items-center gap-2">
                                                                <Button
                                                                    type="button"
                                                                    size="sm"
                                                                    variant="outline"
                                                                    onClick={() =>
                                                                        setEditingId(
                                                                            null,
                                                                        )
                                                                    }
                                                                    className="rounded-none"
                                                                >
                                                                    {t(
                                                                        'store_gold_prices.cancel_btn',
                                                                    )}
                                                                </Button>
                                                                <Button
                                                                    type="submit"
                                                                    size="sm"
                                                                    disabled={
                                                                        editForm.processing
                                                                    }
                                                                    className="rounded-none bg-primary text-primary-foreground hover:bg-[#A68538]"
                                                                >
                                                                    {t(
                                                                        'store_gold_prices.save_btn',
                                                                    )}
                                                                </Button>
                                                            </div>
                                                        </div>
                                                    </form>
                                                </TableCell>
                                            </TableRow>
                                        )}
                                    </Fragment>
                                );
                            })
                        )}
                    </TableBody>
                </Table>
            </div>

            {/* Live Store Display (TV / Vitrine) Preview */}
            <div className="mt-8 border border-border bg-card">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
                    <div>
                        <h2 className="flex items-center gap-2 text-sm font-bold">
                            <Monitor className="size-4 text-primary" />
                            {t('store_gold_prices.display_preview_title')}
                        </h2>
                        <p className="text-xs text-muted-foreground">
                            {publishedDisplayPrices.length > 1
                                ? t(
                                      'store_gold_prices.display_preview_sub_plural',
                                      {
                                          count: publishedDisplayPrices.length,
                                      },
                                  )
                                : t(
                                      'store_gold_prices.display_preview_sub_singular',
                                      {
                                          count: publishedDisplayPrices.length,
                                      },
                                  )}
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
                        <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => setShowDisplayPreview((v) => !v)}
                            className="rounded-none"
                        >
                            {showDisplayPreview
                                ? t('store_gold_prices.hide_preview_btn')
                                : t('store_gold_prices.show_preview_btn')}
                        </Button>
                        <Button
                            size="sm"
                            asChild
                            className="rounded-none bg-primary text-primary-foreground hover:bg-[#A68538]"
                        >
                            <a
                                href={`/stores/${store.slug}/display`}
                                target="_blank"
                                rel="noreferrer"
                            >
                                <Monitor data-icon="inline-start" />
                                {t('store_gold_prices.open_fullscreen_btn')}
                            </a>
                        </Button>
                    </div>
                </div>

                {showDisplayPreview && (
                    <div className="p-4 sm:p-5">
                        <StoreDisplayBoard
                            store={store}
                            prices={publishedDisplayPrices}
                            market={latest_spot}
                            compact
                            openFullScreenUrl={`/stores/${store.slug}/display`}
                        />
                    </div>
                )}
            </div>
        </JewelerLayout>
    );
}
