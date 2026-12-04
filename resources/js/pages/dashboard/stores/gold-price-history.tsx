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
import { useTranslation } from '@/hooks/use-translation';
import type { TranslationKey } from '@/i18n';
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

export default function StoreGoldPriceHistory({
    store,
    history,
}: {
    store: { id: string; name: string; slug: string };
    history: PaginatedHistory;
}) {
    const { t, locale } = useTranslation();

    const sourceLabel = (src: string): string => {
        if (src === 'manual') return t('store_price_history.source_manual');
        if (src === 'market_update') {
            return t('store_price_history.source_market');
        }
        if (src === 'exchange_rate_update') {
            return t('store_price_history.source_rate');
        }
        return src;
    };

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
        if (dirKey === 'sell') return t('store_price_history.direction_sell');
        if (dirKey === 'buy') return t('store_price_history.direction_buy');
        return DIRECTION_LABELS[dirKey] ?? dirKey;
    };

    return (
        <JewelerLayout
            store={store}
            title={t('store_price_history.layout_title')}
        >
            <Head
                title={t('store_price_history.head_title', {
                    store: store.name,
                })}
            />

            <div className="mb-6 flex items-start gap-3 border border-border bg-card p-4 text-xs text-muted-foreground">
                <Info className="mt-0.5 size-4 shrink-0 text-primary" />
                <div>
                    <div className="font-semibold text-foreground">
                        {t('store_price_history.info_title')}
                    </div>
                    <p className="mt-1 leading-relaxed">
                        {t('store_price_history.info_body_1')}{' '}
                        <strong>{t('store_price_history.info_manual')}</strong>
                        {t('store_price_history.info_body_2')}{' '}
                        <strong>{t('store_price_history.info_market')}</strong>{' '}
                        {t('store_price_history.info_body_3')}{' '}
                        <strong>{t('store_price_history.info_rate')}</strong>{' '}
                        {t('store_price_history.info_body_4')}
                    </p>
                </div>
            </div>

            <div className="border border-border bg-card">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>
                                {t('store_price_history.col_date')}
                            </TableHead>
                            <TableHead>
                                {t('store_price_history.col_rate')}
                            </TableHead>
                            <TableHead>
                                {t('store_price_history.col_source')}
                            </TableHead>
                            <TableHead className="text-end">
                                {t('store_price_history.col_old_price')}
                            </TableHead>
                            <TableHead className="text-end">
                                {t('store_price_history.col_new_price')}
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
                                    {t('store_price_history.empty')}
                                </TableCell>
                            </TableRow>
                        ) : (
                            history.data.map((item) => (
                                <TableRow key={item.id}>
                                    <TableCell className="text-xs text-muted-foreground tabular-nums">
                                        {new Date(
                                            item.created_at,
                                        ).toLocaleString(
                                            locale === 'ar' ? 'ar-DZ' : 'fr-FR',
                                        )}
                                    </TableCell>
                                    <TableCell>
                                        <span className="font-medium uppercase">
                                            {item.purity}
                                        </span>{' '}
                                        ·{' '}
                                        {item.origin
                                            ? originLabel(item.origin)
                                            : ''}{' '}
                                        ·{' '}
                                        {item.direction
                                            ? directionLabel(item.direction)
                                            : ''}
                                    </TableCell>
                                    <TableCell>
                                        <Badge
                                            variant="outline"
                                            className="rounded-none"
                                        >
                                            {sourceLabel(item.change_source)}
                                        </Badge>
                                    </TableCell>
                                    <TableCell
                                        dir="ltr"
                                        className="text-end text-muted-foreground tabular-nums"
                                    >
                                        {formatDzd(item.previous_price_dzd)}
                                    </TableCell>
                                    <TableCell
                                        dir="ltr"
                                        className="text-end font-bold tabular-nums"
                                    >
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
                            {t('store_price_history.pagination_showing', {
                                from: history.from ?? 0,
                                to: history.to ?? 0,
                                total: history.total,
                            })}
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
                                            <ChevronLeft className="size-4 rtl:rotate-180" />
                                            {t('store_price_history.prev_btn')}
                                        </Link>
                                    </Button>
                                ) : (
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        disabled
                                        className="rounded-none"
                                    >
                                        <ChevronLeft className="size-4 rtl:rotate-180" />
                                        {t('store_price_history.prev_btn')}
                                    </Button>
                                )}

                                <span className="px-2 font-medium text-foreground tabular-nums">
                                    {t('store_price_history.page_label', {
                                        current: history.current_page,
                                        last: history.last_page,
                                    })}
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
                                            {t('store_price_history.next_btn')}
                                            <ChevronRight className="size-4 rtl:rotate-180" />
                                        </Link>
                                    </Button>
                                ) : (
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        disabled
                                        className="rounded-none"
                                    >
                                        {t('store_price_history.next_btn')}
                                        <ChevronRight className="size-4 rtl:rotate-180" />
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
