import { Head, Link } from '@inertiajs/react';
import { ChevronLeft, ChevronRight, Info } from 'lucide-react';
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
import JewelerLayout from '@/layouts/JewelerLayout';
import { DIRECTION_LABELS, formatDzd, ORIGIN_LABELS } from '@/lib/gold-math';

interface HistoryItem {
    id: number;
    purity: string | null;
    origin: string | null;
    direction: string | null;
    pricing_mode: string;
    previous_price_dzd: string | null;
    price_dzd: string;
    change_source: string;
    created_at: string;
}

interface PaginatedHistory {
    data: HistoryItem[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number | null;
    to: number | null;
    prev_page_url: string | null;
    next_page_url: string | null;
}

const SOURCE_LABELS: Record<string, string> = {
    manual: 'Modification manuelle',
    market_update: 'Cours XAU/USD',
    exchange_rate_update: 'Taux USD/DZD',
};

export default function StoreGoldPriceHistory({
    store,
    history,
}: {
    store: { id: string; name: string; slug: string };
    history: PaginatedHistory;
}) {
    return (
        <JewelerLayout store={store} title="Historique des variations de prix">
            <Head title={`Historique prix - ${store.name}`} />

            <div className="mb-6 flex items-start gap-3 border border-border bg-card p-4 text-xs text-muted-foreground">
                <Info className="mt-0.5 size-4 shrink-0 text-primary" />
                <div>
                    <div className="font-semibold text-foreground">
                        Journal automatique de vos tarifs (DZD / g)
                    </div>
                    <p className="mt-1 leading-relaxed">
                        Chaque changement effectif de prix - suite à une{' '}
                        <strong>modification manuelle</strong>, à une mise à
                        jour du <strong>cours mondial XAU/USD</strong> ou à un
                        changement de votre <strong>taux USD/DZD</strong> - est
                        enregistré ici automatiquement pour votre suivi.
                    </p>
                </div>
            </div>

            <div className="border border-border bg-card">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Date</TableHead>
                            <TableHead>Tarif</TableHead>
                            <TableHead>Source</TableHead>
                            <TableHead className="text-right">
                                Ancien prix
                            </TableHead>
                            <TableHead className="text-right">
                                Nouveau prix
                            </TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {history.data.length === 0 ? (
                            <TableRow>
                                <TableCell
                                    colSpan={5}
                                    className="py-10 text-center text-muted-foreground"
                                >
                                    Aucun historique enregistré.
                                </TableCell>
                            </TableRow>
                        ) : (
                            history.data.map((item) => (
                                <TableRow key={item.id}>
                                    <TableCell className="text-xs text-muted-foreground tabular-nums">
                                        {new Date(
                                            item.created_at,
                                        ).toLocaleString('fr-FR')}
                                    </TableCell>
                                    <TableCell>
                                        <span className="font-medium uppercase">
                                            {item.purity}
                                        </span>{' '}
                                        ·{' '}
                                        {item.origin
                                            ? (ORIGIN_LABELS[item.origin] ??
                                              item.origin)
                                            : ''}{' '}
                                        ·{' '}
                                        {item.direction
                                            ? (DIRECTION_LABELS[
                                                  item.direction
                                              ] ?? item.direction)
                                            : ''}
                                    </TableCell>
                                    <TableCell>
                                        <Badge
                                            variant="outline"
                                            className="rounded-none"
                                        >
                                            {SOURCE_LABELS[
                                                item.change_source
                                            ] ?? item.change_source}
                                        </Badge>
                                    </TableCell>
                                    <TableCell className="text-right text-muted-foreground tabular-nums">
                                        {formatDzd(item.previous_price_dzd)}
                                    </TableCell>
                                    <TableCell className="text-right font-bold tabular-nums">
                                        {formatDzd(item.price_dzd)}
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>

                {history.total > 0 && (
                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3 text-xs text-muted-foreground">
                        <span className="tabular-nums">
                            Affichage {history.from ?? 0}–{history.to ?? 0} sur{' '}
                            {history.total} variation
                            {history.total > 1 ? 's' : ''}
                        </span>

                        {history.last_page > 1 && (
                            <div className="flex items-center gap-2">
                                {history.prev_page_url ? (
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        asChild
                                        className="rounded-none"
                                    >
                                        <Link
                                            href={history.prev_page_url}
                                            preserveScroll
                                        >
                                            <ChevronLeft className="size-4" />
                                            Précédent
                                        </Link>
                                    </Button>
                                ) : (
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        disabled
                                        className="rounded-none"
                                    >
                                        <ChevronLeft className="size-4" />
                                        Précédent
                                    </Button>
                                )}

                                <span className="px-2 font-medium text-foreground tabular-nums">
                                    Page {history.current_page} /{' '}
                                    {history.last_page}
                                </span>

                                {history.next_page_url ? (
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        asChild
                                        className="rounded-none"
                                    >
                                        <Link
                                            href={history.next_page_url}
                                            preserveScroll
                                        >
                                            Suivant
                                            <ChevronRight className="size-4" />
                                        </Link>
                                    </Button>
                                ) : (
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        disabled
                                        className="rounded-none"
                                    >
                                        Suivant
                                        <ChevronRight className="size-4" />
                                    </Button>
                                )}
                            </div>
                        )}
                    </div>
                )}
            </div>
        </JewelerLayout>
    );
}
