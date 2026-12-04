import { Head, Link } from '@inertiajs/react';
import { MapPin, Phone, ShieldCheck, Store } from 'lucide-react';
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
import { DIRECTION_LABELS, formatDzd, ORIGIN_LABELS } from '@/lib/gold-math';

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
    };
    gold_prices: Array<{
        id: string;
        purity: string;
        origin: string;
        direction: string;
        current_price_dzd: string;
        updated_at: string | null;
    }>;
    products: Array<{
        id: string;
        name: string;
        slug: string;
        purity: string | null;
        weight_grams: string | null;
        computed_price_dzd: string | null;
        image_url: string | null;
    }>;
}

export default function Storefront({
    store,
    gold_prices,
    products,
}: StorefrontProps) {
    return (
        <PublicLayout>
            <Head title={`${store.name} - Bijoutier vérifié sur Si3ri`} />

            <section className="border-b border-border bg-card">
                <div className="mx-auto flex max-w-7xl flex-wrap items-start justify-between gap-6 px-4 py-12 sm:px-6 lg:px-8">
                    <div className="max-w-2xl">
                        <div className="inline-flex items-center gap-1.5 border border-primary/40 bg-accent px-2.5 py-1 text-xs font-semibold text-primary">
                            <ShieldCheck className="size-3.5" />
                            Bijoutier vérifié
                        </div>
                        <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
                            {store.name}
                        </h1>
                        <div className="mt-2 flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
                            <span className="inline-flex items-center gap-1">
                                <MapPin className="size-4" />
                                {store.wilaya_code} - {store.wilaya_name}
                                {store.address ? ` · ${store.address}` : ''}
                            </span>
                        </div>
                        {store.description && (
                            <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
                                {store.description}
                            </p>
                        )}
                    </div>
                    {store.phone && (
                        <Button
                            asChild
                            className="rounded-none bg-foreground text-background hover:bg-foreground/90"
                        >
                            <a href={`tel:${store.phone}`}>
                                <Phone data-icon="inline-start" />
                                {store.phone}
                            </a>
                        </Button>
                    )}
                </div>
            </section>

            <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
                <h2 className="mb-4 text-xl font-bold tracking-tight">
                    Tarifs de l&apos;or publiés (DZD / gramme)
                </h2>
                <div className="mb-12 border border-border bg-card">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Carat</TableHead>
                                <TableHead>Origine</TableHead>
                                <TableHead>Opération</TableHead>
                                <TableHead className="text-right">
                                    Prix / gramme
                                </TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {gold_prices.length === 0 ? (
                                <TableRow>
                                    <TableCell
                                        colSpan={4}
                                        className="py-8 text-center text-muted-foreground"
                                    >
                                        Aucun tarif publié pour le moment.
                                    </TableCell>
                                </TableRow>
                            ) : (
                                gold_prices.map((row) => (
                                    <TableRow key={row.id}>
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
                                            {DIRECTION_LABELS[row.direction] ??
                                                row.direction}
                                        </TableCell>
                                        <TableCell className="text-right font-bold tabular-nums">
                                            {formatDzd(row.current_price_dzd)}
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </div>

                <h2 className="mb-4 text-xl font-bold tracking-tight">
                    Catalogue bijoux ({products.length})
                </h2>
                {products.length === 0 ? (
                    <div className="border border-border bg-card p-10 text-center text-sm text-muted-foreground">
                        Aucun bijou publié dans cette vitrine.
                    </div>
                ) : (
                    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                        {products.map((product) => (
                            <Link
                                key={product.id}
                                href={`/marketplace/${product.slug}`}
                                className="group flex flex-col border border-border bg-card transition-colors hover:border-foreground"
                            >
                                <div className="flex aspect-[4/3] items-center justify-center border-b border-border bg-secondary/50">
                                    {product.image_url ? (
                                        <img
                                            src={product.image_url}
                                            alt={product.name}
                                            className="size-full object-cover"
                                        />
                                    ) : (
                                        <Store className="size-10 text-muted-foreground/30" />
                                    )}
                                </div>
                                <div className="p-5">
                                    <h3 className="font-semibold group-hover:text-primary">
                                        {product.name}
                                    </h3>
                                    <div className="mt-3 flex items-baseline justify-between border-t border-border pt-3">
                                        <span className="font-bold tabular-nums">
                                            {formatDzd(
                                                product.computed_price_dzd,
                                            )}
                                        </span>
                                        {product.weight_grams && (
                                            <span className="text-xs text-muted-foreground tabular-nums">
                                                {Number(
                                                    product.weight_grams,
                                                ).toFixed(2)}{' '}
                                                g
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </Link>
                        ))}
                    </div>
                )}
            </section>
        </PublicLayout>
    );
}
