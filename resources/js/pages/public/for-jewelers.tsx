import { Head, Link } from '@inertiajs/react';
import {
    ArrowRight,
    Calculator,
    Lock,
    RefreshCw,
    ShieldCheck,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import PublicLayout from '@/layouts/PublicLayout';

const PILLARS = [
    {
        icon: RefreshCw,
        title: 'Tarifs automatiques indexés sur XAU/USD',
        body: 'Définissez votre marge en pourcentage ou en DZD par carat et origine : Si3ri recalcule automatiquement vos prix à chaque variation du marché international.',
    },
    {
        icon: Lock,
        title: 'Taux USD/DZD strictement confidentiel',
        body: 'Votre taux de change interne reste chiffré et privé dans votre espace bijoutier. Il n’est jamais exposé dans vos vitrines ni dans nos API publiques.',
    },
    {
        icon: Calculator,
        title: 'Catalogue bijoux au poids ou prix fixe',
        body: 'Vos bijoux tarifés au poids s’actualisent automatiquement en fonction de votre prix de vente du gramme et de vos frais de façon.',
    },
    {
        icon: ShieldCheck,
        title: 'Badge Bijoutier Vérifié & Paiement SofizPay',
        body: 'Gagnez la confiance des acheteurs dans votre wilaya et gérez vos abonnements mensuels en toute simplicité par carte CIB ou Edahabiya.',
    },
];

export default function ForJewelers() {
    return (
        <PublicLayout>
            <Head title="Pour les bijoutiers - Si3ri" />

            <section className="border-b border-border bg-card">
                <div className="mx-auto max-w-5xl px-4 py-20 sm:px-6 lg:px-8">
                    <span className="text-xs font-semibold tracking-wider text-primary uppercase">
                        Si3ri pour les professionnels
                    </span>
                    <h1 className="mt-3 text-4xl font-bold tracking-tight sm:text-5xl">
                        Digitalisez votre bijouterie sans changer vos habitudes
                        métier.
                    </h1>
                    <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground">
                        Créez votre boutique en 2 minutes, configurez vos marges
                        et apparaissez dans le comparateur algérien des
                        bijoutiers vérifiés.
                    </p>
                    <div className="mt-8 flex flex-wrap gap-3">
                        <Button
                            size="lg"
                            asChild
                            className="rounded-none bg-primary text-primary-foreground hover:bg-[#A68538]"
                        >
                            <Link href="/register">
                                Créer mon espace bijoutier
                                <ArrowRight data-icon="inline-end" />
                            </Link>
                        </Button>
                        <Button
                            size="lg"
                            variant="outline"
                            asChild
                            className="rounded-none"
                        >
                            <Link href="/pricing">Consulter les tarifs</Link>
                        </Button>
                    </div>
                </div>
            </section>

            <section className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
                <div className="grid gap-6 md:grid-cols-2">
                    {PILLARS.map((pillar) => {
                        const Icon = pillar.icon;

                        return (
                            <div
                                key={pillar.title}
                                className="border border-border bg-card p-6"
                            >
                                <Icon className="size-6 text-primary" />
                                <h2 className="mt-4 text-lg font-bold">
                                    {pillar.title}
                                </h2>
                                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                                    {pillar.body}
                                </p>
                            </div>
                        );
                    })}
                </div>
            </section>
        </PublicLayout>
    );
}
