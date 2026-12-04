import { Head, Link, useHttp } from '@inertiajs/react';
import { MapPin, Phone, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import PublicLayout from '@/layouts/PublicLayout';
import {
    DIRECTION_LABELS,
    formatDzd,
    ORIGIN_LABELS,
    PURITY_LABELS,
    type GoldPurity,
} from '@/lib/gold-math';
import { WILAYAS } from '@/lib/wilayas';

interface ComparatorItem {
    id: string;
    purity: string;
    origin: string;
    direction: string;
    pricing_mode: string;
    current_price_dzd: string;
    updated_at: string | null;
    store: {
        id: string;
        name: string;
        slug: string;
        wilaya_code: string;
        wilaya_name: string | null;
        phone: string | null;
        address: string | null;
    };
}

export default function GoldPricesComparator({
    initial_filters,
}: {
    initial_filters: {
        wilaya_code: string;
        purity: string;
        origin: string;
        direction: string;
    };
}) {
    const [wilayaCode, setWilayaCode] = useState(
        initial_filters.wilaya_code || '',
    );
    const [purity, setPurity] = useState(initial_filters.purity || '18k');
    const [origin, setOrigin] = useState(initial_filters.origin || '');
    const [direction, setDirection] = useState(
        initial_filters.direction || 'sell',
    );
    const [sort, setSort] = useState('price_asc');
    const [items, setItems] = useState<ComparatorItem[]>([]);

    const { get, processing } = useHttp({});

    useEffect(() => {
        const params = new URLSearchParams();
        if (wilayaCode) params.set('wilaya_code', wilayaCode);
        if (purity) params.set('purity', purity);
        if (origin) params.set('origin', origin);
        if (direction) params.set('direction', direction);
        params.set('sort', sort);

        void get(`/api/gold/prices?${params.toString()}`, {
            onSuccess: (res) => {
                const payload = res as { items?: ComparatorItem[] };
                setItems(payload.items ?? []);
            },
        });
    }, [wilayaCode, purity, origin, direction, sort]);

    return (
        <PublicLayout>
            <Head title="Comparateur de prix de l'or en Algérie - Si3ri" />

            <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
                <div className="mb-8 border-b border-border pb-6">
                    <span className="text-xs font-semibold tracking-wider text-primary uppercase">
                        Comparateur Algérie (DZD)
                    </span>
                    <h1 className="mt-1 text-3xl font-bold tracking-tight">
                        Comparez les tarifs d&apos;achat et de vente par wilaya
                    </h1>
                    <p className="mt-2 text-sm text-muted-foreground">
                        Tarifs publiés directement par les bijoutiers vérifiés
                        partout en Algérie.
                    </p>
                </div>

                {/* Filters Bar */}
                <div className="mb-6 grid gap-3 border border-border bg-card p-4 sm:grid-cols-2 lg:grid-cols-5">
                    <div className="flex flex-col gap-1">
                        <label className="text-xs font-medium text-muted-foreground">
                            Direction
                        </label>
                        <div className="grid grid-cols-2 border border-border">
                            {(['sell', 'buy'] as const).map((dir) => (
                                <button
                                    key={dir}
                                    type="button"
                                    onClick={() => setDirection(dir)}
                                    className={`px-3 py-2 text-xs font-semibold uppercase transition-colors ${
                                        direction === dir
                                            ? 'bg-foreground text-background'
                                            : 'bg-card text-foreground hover:bg-secondary'
                                    }`}
                                >
                                    {dir === 'sell' ? 'Vente' : 'Achat'}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="flex flex-col gap-1">
                        <label className="text-xs font-medium text-muted-foreground">
                            Wilaya
                        </label>
                        <select
                            value={wilayaCode}
                            onChange={(e) => setWilayaCode(e.target.value)}
                            className="h-9 border border-input bg-card px-3 text-sm"
                        >
                            <option value="">Toutes les wilayas</option>
                            {WILAYAS.map((w) => (
                                <option key={w.code} value={w.code}>
                                    {w.code} - {w.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="flex flex-col gap-1">
                        <label className="text-xs font-medium text-muted-foreground">
                            Carat
                        </label>
                        <select
                            value={purity}
                            onChange={(e) => setPurity(e.target.value)}
                            className="h-9 border border-input bg-card px-3 text-sm"
                        >
                            <option value="">Tous les carats</option>
                            {(Object.keys(PURITY_LABELS) as GoldPurity[]).map(
                                (p) => (
                                    <option key={p} value={p}>
                                        {PURITY_LABELS[p]}
                                    </option>
                                ),
                            )}
                        </select>
                    </div>

                    <div className="flex flex-col gap-1">
                        <label className="text-xs font-medium text-muted-foreground">
                            Origine
                        </label>
                        <select
                            value={origin}
                            onChange={(e) => setOrigin(e.target.value)}
                            className="h-9 border border-input bg-card px-3 text-sm"
                        >
                            <option value="">Toutes origines</option>
                            {Object.entries(ORIGIN_LABELS).map(
                                ([key, label]) => (
                                    <option key={key} value={key}>
                                        {label}
                                    </option>
                                ),
                            )}
                        </select>
                    </div>

                    <div className="flex flex-col gap-1">
                        <label className="text-xs font-medium text-muted-foreground">
                            Trier par
                        </label>
                        <select
                            value={sort}
                            onChange={(e) => setSort(e.target.value)}
                            className="h-9 border border-input bg-card px-3 text-sm"
                        >
                            <option value="price_asc">Prix croissant</option>
                            <option value="price_desc">Prix décroissant</option>
                            <option value="updated_desc">
                                Mis à jour récemment
                            </option>
                        </select>
                    </div>
                </div>

                {/* Results Table */}
                <div className="border border-border bg-card">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Bijouterie</TableHead>
                                <TableHead>Wilaya</TableHead>
                                <TableHead>Carat / Origine</TableHead>
                                <TableHead>Opération</TableHead>
                                <TableHead className="text-right">
                                    Tarif (DZD / g)
                                </TableHead>
                                <TableHead className="text-right">
                                    Contact
                                </TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {processing && items.length === 0 ? (
                                <TableRow>
                                    <TableCell
                                        colSpan={6}
                                        className="py-12 text-center text-muted-foreground"
                                    >
                                        Recherche des tarifs…
                                    </TableCell>
                                </TableRow>
                            ) : items.length === 0 ? (
                                <TableRow>
                                    <TableCell
                                        colSpan={6}
                                        className="py-12 text-center text-muted-foreground"
                                    >
                                        Aucun tarif trouvé pour ces critères.
                                    </TableCell>
                                </TableRow>
                            ) : (
                                items.map((row) => (
                                    <TableRow key={row.id}>
                                        <TableCell className="font-semibold">
                                            <Link
                                                href={`/stores/${row.store.slug}`}
                                                className="inline-flex items-center gap-1.5 hover:text-primary"
                                            >
                                                <ShieldCheck className="size-4 text-primary" />
                                                {row.store.name}
                                            </Link>
                                        </TableCell>
                                        <TableCell className="text-muted-foreground">
                                            <span className="inline-flex items-center gap-1">
                                                <MapPin className="size-3.5" />
                                                {row.store.wilaya_code} -{' '}
                                                {row.store.wilaya_name}
                                            </span>
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex items-center gap-2">
                                                <Badge
                                                    variant="secondary"
                                                    className="rounded-none uppercase"
                                                >
                                                    {row.purity}
                                                </Badge>
                                                <span className="text-xs text-muted-foreground">
                                                    {ORIGIN_LABELS[
                                                        row.origin
                                                    ] ?? row.origin}
                                                </span>
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            {DIRECTION_LABELS[row.direction] ??
                                                row.direction}
                                        </TableCell>
                                        <TableCell className="text-right text-base font-bold tabular-nums">
                                            {formatDzd(row.current_price_dzd)}
                                        </TableCell>
                                        <TableCell className="text-right">
                                            {row.store.phone ? (
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    asChild
                                                    className="rounded-none"
                                                >
                                                    <a
                                                        href={`tel:${row.store.phone}`}
                                                    >
                                                        <Phone data-icon="inline-start" />
                                                        Appeler
                                                    </a>
                                                </Button>
                                            ) : (
                                                <span className="text-xs text-muted-foreground">
                                                    -
                                                </span>
                                            )}
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </div>
            </section>
        </PublicLayout>
    );
}
