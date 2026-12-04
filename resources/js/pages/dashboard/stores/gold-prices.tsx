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
    label = '4. Choisissez le mode de calcul',
    onChange,
}: {
    value: string;
    label?: string;
    onChange: (mode: 'automatic' | 'fixed') => void;
}) {
    const options = [
        {
            value: 'automatic' as const,
            title: 'Automatique (indexé sur XAU/USD)',
            description:
                'Recalculé automatiquement à partir du cours mondial XAU/USD × votre taux USD/DZD privé, plus votre marge (% ou DZD).',
        },
        {
            value: 'fixed' as const,
            title: 'Prix fixe (DZD)',
            description:
                'Vous saisissez un prix manuel fixe en DZD/g. Il reste identique tant que vous ne le modifiez pas.',
        },
    ];

    return (
        <div className="flex flex-col gap-2">
            <Label>{label}</Label>
            <div className="grid gap-3 sm:grid-cols-2">
                {options.map((opt) => {
                    const selected = value === opt.value;

                    return (
                        <button
                            key={opt.value}
                            type="button"
                            onClick={() => onChange(opt.value)}
                            className={`flex flex-col gap-1 border p-3.5 text-left transition-all duration-150 ${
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
    const options = [
        {
            value: 'sell' as const,
            title: 'Vente (prix client)',
            description:
                "Prix auquel vous vendez le gramme d'or (et base de calcul pour vos bijoux au poids).",
        },
        {
            value: 'buy' as const,
            title: 'Achat / Reprise',
            description:
                "Prix auquel vous rachetez ou reprenez l'or auprès de vos clients.",
        },
    ];

    return (
        <div className="flex flex-col gap-2">
            <Label>1. Choisissez le type d&apos;opération</Label>
            <div className="grid gap-3 sm:grid-cols-2">
                {options.map((opt) => {
                    const isConfigured = configuredDirections.has(opt.value);
                    const selected = value === opt.value;

                    return (
                        <button
                            key={opt.value}
                            type="button"
                            onClick={() => onChange(opt.value)}
                            className={`flex flex-col gap-1 border p-3.5 text-left transition-all duration-150 ${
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
                                            Déjà configuré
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
        <JewelerLayout store={store} title="Gestion des tarifs Or (DZD)">
            <Head title={`Tarifs Or - ${store.name}`} />

            {/* Top Row: Live XAU/USD + Confidential USD/DZD Rate */}
            <div className="mb-8 grid gap-6 lg:grid-cols-2">
                <div className="flex flex-col justify-between border border-border bg-card p-6">
                    <div>
                        <span className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                            Référence marché mondial
                        </span>
                        <div className="mt-2 text-3xl font-bold tabular-nums">
                            {latest_spot
                                ? `${formatUsd(latest_spot.price_usd_per_ounce)} / oz`
                                : '-'}
                        </div>
                        <p className="mt-2 text-xs text-muted-foreground">
                            Vos tarifs en mode <strong>Automatique</strong> sont
                            recalculés automatiquement à chaque mise à jour du
                            cours XAU/USD ou de votre taux USD/DZD.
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
                            Ouvrir l&apos;écran vitrine (TV / Porte du magasin)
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
                            Taux USD/DZD privé (confidentiel)
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">
                            Jamais visible par le public. Modifier ce taux
                            recalcule immédiatement tous vos prix automatiques.
                        </p>
                    </div>
                    <div className="flex gap-2">
                        <Input
                            type="number"
                            step="0.01"
                            placeholder="Ex : 245.00"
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
                            Enregistrer &amp; Recalculer
                        </Button>
                    </div>
                </form>
            </div>

            {/* Toggleable Creation Form FIRST (only unused combinations) */}
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h2 className="text-base font-bold">
                        Tarifs Or ({prices.length})
                    </h2>
                    <p className="text-xs text-muted-foreground">
                        Cliquez sur « Modifier » pour éditer un tarif
                        directement sous sa ligne.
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
                            Fermer le formulaire
                        </>
                    ) : (
                        <>
                            <Plus data-icon="inline-start" />
                            Ajouter un tarif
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
                                    Nouveau tarif
                                </h3>
                                <p className="text-xs text-muted-foreground">
                                    Si vous choisissez une combinaison déjà
                                    existante, vous serez dirigé directement
                                    vers sa ligne pour la modifier.
                                </p>
                            </div>
                            {addPreviewDzd && (
                                <div className="border border-primary/40 bg-accent px-3 py-1 text-sm font-bold tabular-nums">
                                    Aperçu : {formatDzd(addPreviewDzd)} / g
                                </div>
                            )}
                        </div>

                        {addForm.data.pricing_mode === 'automatic' &&
                            !store.usd_dzd_rate && (
                                <div className="flex items-center gap-2 border border-destructive/40 bg-destructive/5 px-4 py-3 text-xs text-destructive">
                                    <AlertTriangle className="size-4 shrink-0" />
                                    <span>
                                        Définissez d&apos;abord votre{' '}
                                        <strong>taux USD/DZD privé</strong>{' '}
                                        ci-dessus pour que le mode Automatique
                                        puisse calculer un prix en DZD.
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
                                <Label>2. Carat</Label>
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
                                                        title="Déjà configuré"
                                                    />
                                                )}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            <div className="flex flex-col gap-2">
                                <Label>3. Origine</Label>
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
                                                <span>
                                                    {ORIGIN_LABELS[k] ?? k}
                                                </span>
                                                {exists && (
                                                    <span
                                                        className="size-1.5 bg-primary"
                                                        title="Déjà configuré"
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
                                <Label>Prix fixe (DZD / g)</Label>
                                <Input
                                    type="number"
                                    step="0.01"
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
                                    <Label>Ajustement en pourcentage (%)</Label>
                                    <Input
                                        type="number"
                                        step="0.1"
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
                                    <Label>Ajustement fixe (DZD / g)</Label>
                                    <Input
                                        type="number"
                                        step="10"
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
                                    Publier dans le comparateur et sur la
                                    vitrine
                                </span>
                            </label>
                            <Button
                                type="submit"
                                disabled={addForm.processing}
                                className="rounded-none bg-primary text-primary-foreground transition-transform duration-150 hover:bg-[#A68538] active:scale-[0.98]"
                            >
                                Ajouter ce tarif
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
                            <TableHead>Carat</TableHead>
                            <TableHead>Origine</TableHead>
                            <TableHead>Opération</TableHead>
                            <TableHead>Mode</TableHead>
                            <TableHead>Visibilité</TableHead>
                            <TableHead className="text-right">
                                Prix actuel (DZD / g)
                            </TableHead>
                            <TableHead className="text-right">
                                Actions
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
                                    Aucun tarif enregistré. Ajoutez votre
                                    premier tarif ci-dessous.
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
                                                {ORIGIN_LABELS[row.origin] ??
                                                    row.origin}
                                            </TableCell>
                                            <TableCell>
                                                {DIRECTION_LABELS[
                                                    row.direction
                                                ] ?? row.direction}
                                            </TableCell>
                                            <TableCell className="text-xs">
                                                {row.pricing_mode ===
                                                'automatic'
                                                    ? `Auto (${row.adjustment_percentage}% / ${row.adjustment_amount_dzd} DA)`
                                                    : 'Fixe'}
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
                                                        ? 'Publié'
                                                        : 'Masqué'}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="text-right font-bold tabular-nums">
                                                {formatDzd(
                                                    row.current_price_dzd,
                                                )}
                                            </TableCell>
                                            <TableCell className="text-right">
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
                                                                Fermer
                                                            </>
                                                        ) : (
                                                            <>
                                                                <Pencil data-icon="inline-start" />
                                                                Modifier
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
                                                        title="Supprimer"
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
                                                    className="border-l-2 border-l-destructive p-4"
                                                >
                                                    <div className="flex animate-in flex-wrap items-center justify-between gap-3 duration-150 fade-in slide-in-from-top-1">
                                                        <p className="text-xs text-foreground">
                                                            Supprimer
                                                            définitivement le
                                                            tarif{' '}
                                                            <strong className="uppercase">
                                                                {row.purity}
                                                            </strong>{' '}
                                                            ·{' '}
                                                            <strong>
                                                                {ORIGIN_LABELS[
                                                                    row.origin
                                                                ] ?? row.origin}
                                                            </strong>{' '}
                                                            ·{' '}
                                                            <strong>
                                                                {DIRECTION_LABELS[
                                                                    row
                                                                        .direction
                                                                ] ??
                                                                    row.direction}
                                                            </strong>{' '}
                                                            (
                                                            <span className="tabular-nums">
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
                                                                Annuler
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
                                                                Confirmer la
                                                                suppression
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
                                                    className="border-l-2 border-l-primary p-5"
                                                >
                                                    <form
                                                        onSubmit={submitEdit}
                                                        className="flex animate-in flex-col gap-4 duration-200 fade-in slide-in-from-top-2"
                                                    >
                                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                                            <div className="text-xs font-semibold tracking-wider text-primary uppercase">
                                                                Modifier{' '}
                                                                {row.purity.toUpperCase()}{' '}
                                                                ·{' '}
                                                                {ORIGIN_LABELS[
                                                                    row.origin
                                                                ] ??
                                                                    row.origin}{' '}
                                                                ·{' '}
                                                                {DIRECTION_LABELS[
                                                                    row
                                                                        .direction
                                                                ] ??
                                                                    row.direction}
                                                            </div>
                                                            {editPreviewDzd && (
                                                                <div className="border border-primary/40 bg-accent px-3 py-1 text-xs font-bold tabular-nums">
                                                                    Nouvel
                                                                    aperçu :{' '}
                                                                    {formatDzd(
                                                                        editPreviewDzd,
                                                                    )}{' '}
                                                                    / g
                                                                </div>
                                                            )}
                                                        </div>

                                                        <PricingModeSelector
                                                            label="Mode de calcul"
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
                                                                        Prix
                                                                        fixe
                                                                        (DZD /
                                                                        g)
                                                                    </Label>
                                                                    <Input
                                                                        type="number"
                                                                        step="0.01"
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
                                                                            Ajustement
                                                                            (%)
                                                                        </Label>
                                                                        <Input
                                                                            type="number"
                                                                            step="0.1"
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
                                                                            Ajustement
                                                                            fixe
                                                                            (DZD
                                                                            / g)
                                                                        </Label>
                                                                        <Input
                                                                            type="number"
                                                                            step="10"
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
                                                                    Publier dans
                                                                    le
                                                                    comparateur
                                                                    et sur la
                                                                    vitrine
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
                                                                    Annuler
                                                                </Button>
                                                                <Button
                                                                    type="submit"
                                                                    size="sm"
                                                                    disabled={
                                                                        editForm.processing
                                                                    }
                                                                    className="rounded-none bg-primary text-primary-foreground hover:bg-[#A68538]"
                                                                >
                                                                    Enregistrer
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
                            Aperçu de l&apos;écran vitrine (TV / Porte)
                        </h2>
                        <p className="text-xs text-muted-foreground">
                            Ce que voient vos clients sur votre écran en magasin
                            ({publishedDisplayPrices.length} tarif
                            {publishedDisplayPrices.length > 1 ? 's' : ''}{' '}
                            publié
                            {publishedDisplayPrices.length > 1 ? 's' : ''}).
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
                                ? "Masquer l'aperçu"
                                : "Afficher l'aperçu"}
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
                                Ouvrir en plein écran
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
