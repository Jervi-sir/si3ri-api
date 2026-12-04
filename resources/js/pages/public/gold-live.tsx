import { Head } from '@inertiajs/react';
import GoldLiveFeed, {
    type GoldLiveMarketData,
    type SnapshotFeedPayload,
} from '@/components/gold-live-feed';
import { useTranslation } from '@/hooks/use-translation';
import PublicLayout from '@/layouts/PublicLayout';

export default function GoldLive({
    market,
    initial_feed: initialFeed,
}: {
    market: GoldLiveMarketData | null;
    initial_feed: SnapshotFeedPayload;
}) {
    const { t } = useTranslation();

    return (
        <PublicLayout>
            <Head title={t('gold_live.head_title')} />

            <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
                <GoldLiveFeed
                    initialMarket={market}
                    initialFeed={initialFeed}
                />
            </section>
        </PublicLayout>
    );
}
