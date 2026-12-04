import { Link, usePage } from '@inertiajs/react';
import {
    Coins,
    Compass,
    CreditCard,
    ExternalLink,
    History,
    LayoutDashboard,
    LineChart,
    LogOut,
    Menu,
    Monitor,
    Moon,
    Package,
    ShieldCheck,
    Store as StoreIcon,
    Sun,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';
import LanguageSwitcher from '@/components/language-switcher';
import { Button } from '@/components/ui/button';
import {
    Sheet,
    SheetContent,
    SheetHeader,
    SheetTitle,
} from '@/components/ui/sheet';
import { useAppearance } from '@/hooks/use-appearance';
import { useTranslation } from '@/hooks/use-translation';

interface StoreContext {
    id: string;
    name: string;
    slug: string;
}

interface SharedProps {
    [key: string]: unknown;
    auth?: {
        user?: {
            id: string;
            name: string;
            email: string;
            role?: string;
        } | null;
    };
    flash?: {
        toast?: { type: string; message: string } | null;
    };
}

export default function JewelerLayout({
    store,
    title,
    children,
}: {
    store?: StoreContext;
    title: string;
    children: ReactNode;
}) {
    const page = usePage<SharedProps>();
    const user = page.props.auth?.user;
    const { resolvedAppearance, updateAppearance } = useAppearance();
    const { t } = useTranslation();
    const [mobileOpen, setMobileOpen] = useState(false);

    const storeLinks = store
        ? [
              {
                  href: `/dashboard/stores/${store.id}`,
                  label: t('dashboard.overview'),
                  icon: LayoutDashboard,
              },
              {
                  href: `/dashboard/stores/${store.id}/gold-prices`,
                  label: t('dashboard.gold_prices'),
                  icon: Coins,
              },
              {
                  href: `/dashboard/stores/${store.id}/market`,
                  label: t('dashboard.market'),
                  icon: LineChart,
              },
              {
                  href: `/dashboard/stores/${store.id}/gold-prices/history`,
                  label: t('dashboard.price_history'),
                  icon: History,
              },
              {
                  href: `/dashboard/stores/${store.id}/products`,
                  label: t('dashboard.products'),
                  icon: Package,
              },
              {
                  href: `/dashboard/stores/${store.id}/subscription`,
                  label: t('dashboard.subscription'),
                  icon: CreditCard,
              },
          ]
        : [];

    const sidebarBody = (onNavigate?: () => void) => (
        <>
            <div className="flex h-16 shrink-0 items-center justify-between border-b border-border px-5">
                <Link
                    href="/"
                    onClick={onNavigate}
                    className="flex items-center gap-2 text-base font-bold tracking-tight"
                >
                    <span className="flex size-7 items-center justify-center bg-foreground text-xs font-bold text-primary">
                        S3
                    </span>
                    <span>SI3RI PRO</span>
                </Link>
            </div>

            <div className="flex flex-1 flex-col gap-6 overflow-y-auto p-4">
                <div className="flex flex-col gap-1">
                    <span className="px-2 pb-1 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                        Général
                    </span>
                    <Link
                        href="/dashboard"
                        onClick={onNavigate}
                        className={`flex items-center gap-2.5 px-3 py-2 text-sm font-medium transition-colors ${
                            page.url === '/dashboard'
                                ? 'bg-foreground text-background'
                                : 'text-foreground/80 hover:bg-secondary'
                        }`}
                    >
                        <StoreIcon className="size-4" />
                        Mes bijouteries
                    </Link>
                    <Link
                        href="/marketplace"
                        onClick={onNavigate}
                        className="flex items-center gap-2.5 px-3 py-2 text-sm font-medium text-foreground/80 transition-colors hover:bg-secondary"
                    >
                        <Compass className="size-4" />
                        Vue acheteur
                    </Link>
                    {user?.role === 'admin' && (
                        <Link
                            href="/admin"
                            onClick={onNavigate}
                            className={`flex items-center gap-2.5 px-3 py-2 text-sm font-medium transition-colors ${
                                page.url.startsWith('/admin')
                                    ? 'bg-foreground text-background'
                                    : 'text-foreground/80 hover:bg-secondary'
                            }`}
                        >
                            <ShieldCheck className="size-4" />
                            Console Admin
                        </Link>
                    )}
                </div>

                {store && (
                    <div className="flex flex-col gap-1">
                        <span className="truncate px-2 pb-1 text-[11px] font-semibold tracking-wider text-primary uppercase">
                            {store.name}
                        </span>
                        {storeLinks.map((item) => {
                            const Icon = item.icon;
                            const active = page.url === item.href;

                            return (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    onClick={onNavigate}
                                    className={`flex items-center gap-2.5 px-3 py-2 text-sm font-medium transition-colors ${
                                        active
                                            ? 'bg-primary text-primary-foreground'
                                            : 'text-foreground/80 hover:bg-secondary'
                                    }`}
                                >
                                    <Icon className="size-4" />
                                    {item.label}
                                </Link>
                            );
                        })}
                        <Link
                            href={`/stores/${store.slug}`}
                            onClick={onNavigate}
                            className="mt-2 flex items-center gap-2 border border-border px-3 py-2 text-xs font-medium text-muted-foreground hover:border-foreground hover:text-foreground"
                        >
                            <ExternalLink className="size-3.5" />
                            Voir la vitrine publique
                        </Link>
                        <a
                            href={`/stores/${store.slug}/display`}
                            target="_blank"
                            rel="noreferrer"
                            onClick={onNavigate}
                            className="flex items-center gap-2 border border-border px-3 py-2 text-xs font-medium text-muted-foreground hover:border-primary hover:text-primary"
                        >
                            <Monitor className="size-3.5" />
                            Écran vitrine (TV)
                        </a>
                    </div>
                )}
            </div>

            <div className="shrink-0 border-t border-border p-4">
                <div className="mb-3 truncate text-xs text-muted-foreground">
                    <div className="font-medium text-foreground">
                        {user?.name}
                    </div>
                    <div className="truncate">{user?.email}</div>
                </div>
                <Button
                    variant="outline"
                    size="sm"
                    asChild
                    className="w-full rounded-none"
                >
                    <Link href="/logout" method="post" as="button">
                        <LogOut data-icon="inline-start" />
                        Déconnexion
                    </Link>
                </Button>
            </div>
        </>
    );

    return (
        <div className="flex min-h-screen bg-background text-foreground">
            {/* Desktop Sidebar */}
            <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-border bg-card md:flex">
                {sidebarBody()}
            </aside>

            {/* Mobile Drawer Sidebar */}
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
                <SheetContent
                    side="left"
                    className="flex w-72 flex-col gap-0 rounded-none border-r border-border bg-card p-0"
                >
                    <SheetHeader className="sr-only">
                        <SheetTitle>Navigation Si3ri Pro</SheetTitle>
                    </SheetHeader>
                    {sidebarBody(() => setMobileOpen(false))}
                </SheetContent>
            </Sheet>

            <div className="flex min-w-0 flex-1 flex-col">
                <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-border bg-card/95 px-4 backdrop-blur-sm sm:px-8">
                    <div className="flex min-w-0 items-center gap-3">
                        <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            onClick={() => setMobileOpen(true)}
                            className="shrink-0 rounded-none md:hidden"
                            aria-label="Ouvrir le menu"
                        >
                            <Menu className="size-4" />
                        </Button>
                        <h1 className="truncate text-base font-semibold tracking-tight sm:text-lg">
                            {title}
                        </h1>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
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
                        <Button
                            variant="outline"
                            size="sm"
                            asChild
                            className="hidden rounded-none sm:inline-flex"
                        >
                            <Link href="/">{t('dashboard.public_site')}</Link>
                        </Button>
                    </div>
                </header>

                <div className="bg-hatch flex flex-1 flex-col">
                    <main className="mx-auto w-full max-w-6xl flex-1 bg-background p-4 sm:p-8 xl:border-x xl:border-border">
                        {children}
                    </main>
                </div>
            </div>
        </div>
    );
}
