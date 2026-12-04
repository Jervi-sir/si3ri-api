import { Head, useHttp } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import StoreDisplayBoard, {
    type DisplayBoardPrice,
} from '@/components/store-display-board';
import { useTranslation } from '@/hooks/use-translation';

interface DisplayProps {
    store: {
        id: string;
        name: string;
        slug: string;
        wilaya_code: string;
        wilaya_name: string | null;
        address: string | null;
        phone: string | null;
    };
    gold_prices: DisplayBoardPrice[];
    market: {
        price_usd_per_ounce: string;
        quoted_at: string;
    } | null;
    refreshed_at: string;
}

export default function StoreDisplay(initialProps: DisplayProps) {
    const { t } = useTranslation();
    const [prices, setPrices] = useState<DisplayBoardPrice[]>(
        initialProps.gold_prices,
    );
    const [market, setMarket] = useState(initialProps.market);
    const [refreshedAt, setRefreshedAt] = useState(initialProps.refreshed_at);

    const { get } = useHttp({});

    useEffect(() => {
        const refreshTimer = window.setInterval(() => {
            void get(`/stores/${initialProps.store.slug}/display`, {
                onSuccess: (res) => {
                    const payload = res as Partial<DisplayProps>;
                    if (payload.gold_prices) {
                        setPrices(payload.gold_prices);
                    }
                    if (payload.market !== undefined) {
                        setMarket(payload.market);
                    }
                    if (payload.refreshed_at) {
                        setRefreshedAt(payload.refreshed_at);
                    }
                },
            });
        }, 60000);

        return () => {
            window.clearInterval(refreshTimer);
        };
    }, [initialProps.store.slug]);

    function toggleFullscreen() {
        if (!document.fullscreenElement) {
            void document.documentElement.requestFullscreen();
        } else {
            void document.exitFullscreen();
        }
    }

    return (
        <>
            <Head
                title={t('store_display.head_title', {
                    store: initialProps.store.name,
                })}
            />
            <StoreDisplayBoard
                store={initialProps.store}
                prices={prices}
                market={market}
                refreshedAt={refreshedAt}
                onToggleFullscreen={toggleFullscreen}
            />
        </>
    );
}
