import { Link, useHttp, usePage } from '@inertiajs/react';
import { ArrowUpRight, Menu, Moon, ShieldCheck, Sun, X } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import LanguageSwitcher from '@/components/language-switcher';
import { Button } from '@/components/ui/button';
import { useAppearance } from '@/hooks/use-appearance';
import { useTranslation } from '@/hooks/use-translation';
import { formatUsd } from '@/lib/gold-math';

interface SharedUser {
    id: string;
    name: string;
    email: string;
    role?: string;
}

interface SpotApiResponse {
    snapshot: {
        price_usd_per_ounce: string;
        quoted_at: string;
    } | null;
    is_stale: boolean;
}

const NAV_LINKS = [
    { href: '/gold', labelKey: 'nav.gold' as const },
    { href: '/gold/prices', labelKey: 'nav.comparator_calculator' as const },
    { href: '/marketplace', labelKey: 'nav.marketplace' as const },
    { href: '/stores', labelKey: 'nav.stores' as const },
    { href: '/pricing', labelKey: 'nav.pricing' as const },
];

export default function PublicLayout({ children }: { children: ReactNode }) {
    const page = usePage<{ auth?: { user?: SharedUser | null } }>();
    const user = page.props.auth?.user ?? null;
    const { resolvedAppearance, updateAppearance } = useAppearance();
    const { t } = useTranslation();
    const [mobileOpen, setMobileOpen] = useState(false);
    const [spot, setSpot] = useState<SpotApiResponse | null>(null);

    const { get } = useHttp({});

    useEffect(() => {
        let active = true;

        const fetchSpot = () => {
            void get('/api/gold/latest', {
                onSuccess: (response) => {
                    if (active) {
                        setSpot(response as SpotApiResponse);
                    }
                },
            });
        };

        fetchSpot();
        const timer = window.setInterval(fetchSpot, 60000);

        return () => {
            active = false;
            window.clearInterval(timer);
        };
    }, []);

    return (
        <div className="flex min-h-screen flex-col bg-background text-foreground">
            {/* Top Market Ticker Bar */}
            <div className="border-b border-border bg-[#18181B] text-[#FAF9F6]">
                <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-2 text-xs sm:px-6 lg:px-8">
                    <div className="flex items-center gap-3">
                        <span className="inline-block size-2 bg-primary" />
                        <span className="font-medium tracking-wider uppercase">
                            XAU/USD Spot
                        </span>
                        <span className="font-semibold tabular-nums">
                            {spot?.snapshot
                                ? `${formatUsd(spot.snapshot.price_usd_per_ounce)} / oz`
                                : 'Chargement…'}
                        </span>
                        {spot?.is_stale && (
                            <span className="border border-primary/40 px-1.5 py-0.5 text-[10px] tracking-wide text-primary uppercase">
                                Différé
                            </span>
                        )}
                    </div>
                    <div className="hidden items-center gap-4 sm:flex">
                        <Link
                            href="/for-jewelers"
                            className="text-[#FAF9F6]/80 transition-colors hover:text-primary"
                        >
                            Vous êtes bijoutier ?
                        </Link>
                        <Link
                            href="/gold/history"
                            className="inline-flex items-center gap-1 text-primary hover:underline"
                        >
                            Graphique historique
                            <ArrowUpRight className="size-3" />
                        </Link>
                    </div>
                </div>
            </div>

            {/* Main Editorial Navbar */}
            <header className="sticky top-0 z-30 border-b border-border bg-card/95 backdrop-blur-sm">
                <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
                    <div className="flex items-center gap-8">
                        <Link
                            href="/"
                            className="flex items-center gap-2 text-lg font-bold tracking-tight"
                        >
                            <span className="flex size-7 items-center justify-center bg-foreground text-xs font-bold text-primary">
                                S3
                            </span>
                            <span>SI3RI</span>
                        </Link>

                        <nav className="hidden items-center gap-6 lg:flex">
                            {NAV_LINKS.map((item) => {
                                const isActive =
                                    page.url === item.href ||
                                    (item.href !== '/gold' &&
                                        page.url.startsWith(`${item.href}/`));

                                return (
                                    <Link
                                        key={item.href}
                                        href={item.href}
                                        className={`text-sm font-medium transition-colors ${
                                            isActive
                                                ? 'text-primary'
                                                : 'text-foreground/80 hover:text-foreground'
                                        }`}
                                    >
                                        {t(item.labelKey)}
                                    </Link>
                                );
                            })}
                        </nav>
                    </div>

                    <div className="hidden items-center gap-3 lg:flex">
                        <LanguageSwitcher />
                        <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            onClick={() =>
                                updateAppearance(
                                    resolvedAppearance === 'dark'
                                        ? 'light'
                                        : 'dark',
                                )
                            }
                            className="rounded-none"
                            title={t('common.theme_toggle')}
                        >
                            <Sun className="hidden size-4 dark:block" />
                            <Moon className="size-4 dark:hidden" />
                        </Button>
                        {user ? (
                            <>
                                {user.role === 'admin' && (
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        asChild
                                        className="rounded-none"
                                    >
                                        <Link href="/admin">
                                            <ShieldCheck data-icon="inline-start" />
                                            {t('common.admin')}
                                        </Link>
                                    </Button>
                                )}
                                <Button
                                    size="sm"
                                    asChild
                                    className="rounded-none bg-foreground text-background hover:bg-foreground/90"
                                >
                                    <Link href="/dashboard">
                                        {t('common.dashboard')}
                                    </Link>
                                </Button>
                            </>
                        ) : (
                            <>
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    asChild
                                    className="rounded-none"
                                >
                                    <Link href="/login">
                                        {t('common.login')}
                                    </Link>
                                </Button>
                                <Button
                                    size="sm"
                                    asChild
                                    className="rounded-none bg-primary text-primary-foreground hover:bg-[#A68538]"
                                >
                                    <Link href="/register">
                                        {t('common.register')}
                                    </Link>
                                </Button>
                            </>
                        )}
                    </div>

                    <div className="flex items-center gap-2 lg:hidden">
                        <LanguageSwitcher />
                        <button
                            type="button"
                            onClick={() => setMobileOpen((v) => !v)}
                            className="inline-flex items-center justify-center border border-border p-2"
                            aria-label="Menu"
                        >
                            {mobileOpen ? (
                                <X className="size-5" />
                            ) : (
                                <Menu className="size-5" />
                            )}
                        </button>
                    </div>
                </div>

                {mobileOpen && (
                    <div className="border-t border-border bg-card px-4 py-4 lg:hidden">
                        <div className="flex flex-col gap-3">
                            {NAV_LINKS.map((item) => (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    onClick={() => setMobileOpen(false)}
                                    className="py-1 text-sm font-medium text-foreground"
                                >
                                    {t(item.labelKey)}
                                </Link>
                            ))}
                            <div className="mt-2 flex flex-col gap-2 border-t border-border pt-3">
                                {user ? (
                                    <Button asChild className="rounded-none">
                                        <Link href="/dashboard">
                                            Espace Bijoutier
                                        </Link>
                                    </Button>
                                ) : (
                                    <>
                                        <Button
                                            variant="outline"
                                            asChild
                                            className="rounded-none"
                                        >
                                            <Link href="/login">Connexion</Link>
                                        </Button>
                                        <Button
                                            asChild
                                            className="rounded-none bg-primary text-primary-foreground hover:bg-[#A68538]"
                                        >
                                            <Link href="/register">
                                                Ouvrir ma vitrine
                                            </Link>
                                        </Button>
                                    </>
                                )}
                            </div>
                        </div>
                    </div>
                )}
            </header>

            <main className="flex-1">{children}</main>

            <footer className="border-t border-border bg-card">
                <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-4 lg:px-8">
                    <div className="flex flex-col gap-3">
                        <div className="flex items-center gap-2 text-base font-bold tracking-tight">
                            <span className="flex size-6 items-center justify-center bg-foreground text-[11px] font-bold text-primary">
                                S3
                            </span>
                            <span>SI3RI</span>
                        </div>
                        <p className="text-xs leading-relaxed text-muted-foreground">
                            La référence algérienne du cours de l&apos;or en
                            direct, du comparateur de bijoutiers vérifiés par
                            wilaya et de la marketplace joaillière.
                        </p>
                    </div>
                    <div className="flex flex-col gap-2 text-sm">
                        <span className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                            Marché de l&apos;or
                        </span>
                        <Link href="/gold" className="hover:text-primary">
                            Cours XAU/USD en direct
                        </Link>
                        <Link
                            href="/gold/history"
                            className="hover:text-primary"
                        >
                            Graphique historique
                        </Link>
                        <Link
                            href="/gold/prices"
                            className="hover:text-primary"
                        >
                            Comparateur Algérie
                        </Link>
                        <Link
                            href="/gold/calculator"
                            className="hover:text-primary"
                        >
                            Calculateur d&apos;or
                        </Link>
                    </div>
                    <div className="flex flex-col gap-2 text-sm">
                        <span className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                            Marketplace
                        </span>
                        <Link
                            href="/marketplace"
                            className="hover:text-primary"
                        >
                            Catalogue bijoux
                        </Link>
                        <Link href="/stores" className="hover:text-primary">
                            Bijoutiers vérifiés
                        </Link>
                    </div>
                    <div className="flex flex-col gap-2 text-sm">
                        <span className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                            Espace Pro
                        </span>
                        <Link
                            href="/for-jewelers"
                            className="hover:text-primary"
                        >
                            Pour les bijoutiers
                        </Link>
                        <Link href="/pricing" className="hover:text-primary">
                            Tarifs & Abonnements
                        </Link>
                        <Link href="/dashboard" className="hover:text-primary">
                            Tableau de bord
                        </Link>
                    </div>
                </div>
                <div className="border-t border-border py-4 text-center text-xs text-muted-foreground">
                    © {new Date().getFullYear()} Si3ri Algérie - Tous droits
                    réservés. Paiements sécurisés CIB &amp; Edahabiya via
                    SofizPay.
                </div>
            </footer>
        </div>
    );
}
