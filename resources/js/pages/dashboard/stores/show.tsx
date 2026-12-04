import { Head, Link, router } from '@inertiajs/react';
import {
    ArrowRight,
    Coins,
    CreditCard,
    ImagePlus,
    Monitor,
    Package,
    Pencil,
    Star,
    X,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import StoreLocationPicker from '@/components/store-location-picker';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import JewelerLayout from '@/layouts/JewelerLayout';
import { compressImage } from '@/lib/compress-image';
import { WILAYAS } from '@/lib/wilayas';

interface StoreDetail {
    id: string;
    name: string;
    slug: string;
    description: string | null;
    phone: string | null;
    email: string | null;
    wilaya_code: string;
    address: string | null;
    latitude: string | null;
    longitude: string | null;
    logo_url: string | null;
    cover_url: string | null;
    status: string;
    status_label: string;
    is_published: boolean;
    can_be_published: boolean;
    usd_dzd_rate: string | null;
}

export default function StoreShow({
    store,
    stats,
    promoted_products = [],
    active_subscription,
}: {
    store: StoreDetail;
    stats: {
        gold_prices_count: number;
        products_count: number;
        published_products_count: number;
        promoted_products_count?: number;
    };
    promoted_products?: Array<{
        id: string;
        name: string;
        slug: string;
        status: string;
        image_url: string | null;
    }>;
    active_subscription: {
        plan_name: string | null;
        ends_at: string;
    } | null;
}) {
    const [name, setName] = useState(store.name);
    const [description, setDescription] = useState(store.description ?? '');
    const [phone, setPhone] = useState(store.phone ?? '');
    const [email, setEmail] = useState(store.email ?? '');
    const [wilayaCode, setWilayaCode] = useState(store.wilaya_code);
    const [address, setAddress] = useState(store.address ?? '');
    const [latitude, setLatitude] = useState(store.latitude ?? '');
    const [longitude, setLongitude] = useState(store.longitude ?? '');
    const [isPublished, setIsPublished] = useState(store.is_published);

    const [logoFile, setLogoFile] = useState<File | null>(null);
    const [logoPreview, setLogoPreview] = useState<string | null>(
        store.logo_url,
    );
    const [removeLogo, setRemoveLogo] = useState(false);

    const [coverFile, setCoverFile] = useState<File | null>(null);
    const [coverPreview, setCoverPreview] = useState<string | null>(
        store.cover_url,
    );
    const [removeCover, setRemoveCover] = useState(false);

    const [compressing, setCompressing] = useState(false);
    const [processing, setProcessing] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});

    useEffect(() => {
        if (!logoFile) return;
        const url = URL.createObjectURL(logoFile);
        setLogoPreview(url);
        return () => URL.revokeObjectURL(url);
    }, [logoFile]);

    useEffect(() => {
        if (!coverFile) return;
        const url = URL.createObjectURL(coverFile);
        setCoverPreview(url);
        return () => URL.revokeObjectURL(url);
    }, [coverFile]);

    async function handleLogoSelect(files: FileList | null) {
        const file = files?.[0];
        if (!file) return;
        setCompressing(true);
        try {
            const compressed = await compressImage(file, 512, 0.85);
            setLogoFile(compressed);
            setRemoveLogo(false);
        } finally {
            setCompressing(false);
        }
    }

    async function handleCoverSelect(files: FileList | null) {
        const file = files?.[0];
        if (!file) return;
        setCompressing(true);
        try {
            const compressed = await compressImage(file, 1800, 0.82);
            setCoverFile(compressed);
            setRemoveCover(false);
        } finally {
            setCompressing(false);
        }
    }

    function submit(e: FormEvent) {
        e.preventDefault();
        setProcessing(true);
        setErrors({});

        router.post(
            `/dashboard/stores/${store.id}`,
            {
                _method: 'put',
                name,
                description,
                phone,
                email,
                wilaya_code: wilayaCode,
                address,
                latitude: latitude || null,
                longitude: longitude || null,
                is_published: isPublished,
                logo: logoFile,
                cover: coverFile,
                remove_logo: removeLogo,
                remove_cover: removeCover,
            },
            {
                forceFormData: true,
                preserveScroll: true,
                onError: (errs) => setErrors(errs),
                onSuccess: () => {
                    setLogoFile(null);
                    setCoverFile(null);
                    setRemoveLogo(false);
                    setRemoveCover(false);
                },
                onFinish: () => setProcessing(false),
            },
        );
    }

    return (
        <JewelerLayout store={store} title={`Vue d'ensemble - ${store.name}`}>
            <Head title={`${store.name} - Tableau de bord Si3ri`} />

            {/* Quick Action Cards */}
            <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Link
                    href={`/dashboard/stores/${store.id}/gold-prices`}
                    className="group flex flex-col justify-between border border-border bg-card p-5 transition-colors hover:border-primary"
                >
                    <div className="flex items-center justify-between text-xs text-muted-foreground uppercase">
                        <span>Tarifs Or (DZD)</span>
                        <Coins className="size-4 text-primary" />
                    </div>
                    <div className="mt-3 text-2xl font-bold tabular-nums">
                        {stats.gold_prices_count}
                    </div>
                    <div className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-primary group-hover:underline">
                        Gérer les tarifs
                        <ArrowRight className="size-3" />
                    </div>
                </Link>

                <a
                    href={`/stores/${store.slug}/display`}
                    target="_blank"
                    rel="noreferrer"
                    className="group flex flex-col justify-between border border-border bg-card p-5 transition-colors hover:border-primary"
                >
                    <div className="flex items-center justify-between text-xs text-muted-foreground uppercase">
                        <span>Écran vitrine (TV)</span>
                        <Monitor className="size-4 text-primary" />
                    </div>
                    <div className="mt-3 text-sm font-semibold">
                        Affichage porte / magasin
                    </div>
                    <div className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-primary group-hover:underline">
                        Ouvrir en plein écran
                        <ArrowRight className="size-3" />
                    </div>
                </a>

                <Link
                    href={`/dashboard/stores/${store.id}/products`}
                    className="group flex flex-col justify-between border border-border bg-card p-5 transition-colors hover:border-primary"
                >
                    <div className="flex items-center justify-between text-xs text-muted-foreground uppercase">
                        <span>Catalogue bijoux</span>
                        <Package className="size-4 text-primary" />
                    </div>
                    <div className="mt-3 text-2xl font-bold tabular-nums">
                        {stats.published_products_count} /{' '}
                        {stats.products_count}
                    </div>
                    <div className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-primary group-hover:underline">
                        Gérer les bijoux
                        {stats.promoted_products_count !== undefined && (
                            <span className="text-muted-foreground">
                                ({stats.promoted_products_count} en vedette)
                            </span>
                        )}
                        <ArrowRight className="size-3" />
                    </div>
                </Link>

                <Link
                    href={`/dashboard/stores/${store.id}/subscription`}
                    className="group flex flex-col justify-between border border-border bg-card p-5 transition-colors hover:border-primary"
                >
                    <div className="flex items-center justify-between text-xs text-muted-foreground uppercase">
                        <span>Statut &amp; Abonnement</span>
                        <CreditCard className="size-4 text-primary" />
                    </div>
                    <div className="mt-3 flex items-center gap-2">
                        <Badge className="rounded-none">
                            {store.status_label}
                        </Badge>
                        {store.is_published && (
                            <Badge variant="outline" className="rounded-none">
                                Publiée
                            </Badge>
                        )}
                    </div>
                    <div className="mt-2 text-xs text-muted-foreground">
                        {active_subscription
                            ? `${active_subscription.plan_name} · jusqu'au ${new Date(active_subscription.ends_at).toLocaleDateString('fr-FR')}`
                            : 'Voir les abonnements'}
                    </div>
                </Link>
            </div>

            {/* Promoted Carousel Products Overview */}
            <div className="mb-8 border border-border bg-card p-6">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h2 className="flex items-center gap-2 text-base font-bold">
                            <Star className="size-4 text-primary" />
                            Carrousel vitrine ({promoted_products.length})
                        </h2>
                        <p className="text-xs text-muted-foreground">
                            Bijoux mis en avant dans le carrousel principal de
                            votre vitrine publique.
                        </p>
                    </div>
                    <Button
                        variant="outline"
                        size="sm"
                        asChild
                        className="rounded-none"
                    >
                        <Link href={`/dashboard/stores/${store.id}/products`}>
                            Gérer les produits mis en avant
                            <ArrowRight data-icon="inline-end" />
                        </Link>
                    </Button>
                </div>

                {promoted_products.length === 0 ? (
                    <div className="border border-dashed border-border bg-background p-6 text-center text-xs text-muted-foreground">
                        Aucun bijou mis en avant pour le moment. Cochez{' '}
                        <strong>Mettre en avant dans le carrousel</strong> lors
                        de la création ou modification d&apos;un bijou.
                    </div>
                ) : (
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        {promoted_products.map((item) => (
                            <div
                                key={item.id}
                                className="flex items-center justify-between gap-3 border border-border bg-background p-3"
                            >
                                <div className="flex min-w-0 items-center gap-3">
                                    {item.image_url ? (
                                        <img
                                            src={item.image_url}
                                            alt={item.name}
                                            className="size-10 shrink-0 border border-border object-cover"
                                        />
                                    ) : (
                                        <div className="flex size-10 shrink-0 items-center justify-center border border-border bg-secondary">
                                            <Package className="size-4 text-muted-foreground" />
                                        </div>
                                    )}
                                    <div className="min-w-0">
                                        <div className="truncate text-sm font-semibold">
                                            {item.name}
                                        </div>
                                        <div className="text-[11px] text-muted-foreground uppercase">
                                            {item.status}
                                        </div>
                                    </div>
                                </div>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    asChild
                                    className="size-8 shrink-0 rounded-none"
                                    title="Modifier"
                                >
                                    <Link
                                        href={`/dashboard/stores/${store.id}/products/${item.id}/edit`}
                                    >
                                        <Pencil className="size-3.5" />
                                    </Link>
                                </Button>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            <form
                onSubmit={submit}
                className="flex flex-col gap-5 border border-border bg-card p-6"
            >
                <h2 className="text-base font-bold">
                    Identité visuelle &amp; Informations de la bijouterie
                </h2>

                {/* Logo & Cover Upload */}
                <div className="grid gap-5 border-b border-border pb-6 md:grid-cols-12">
                    <div className="flex flex-col gap-2 md:col-span-4">
                        <Label>Logo de la bijouterie</Label>
                        <div className="flex items-center gap-4">
                            <div className="relative size-24 shrink-0 overflow-hidden border border-border bg-secondary">
                                {logoPreview ? (
                                    <>
                                        <img
                                            src={logoPreview}
                                            alt={name}
                                            className="size-full object-cover"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setLogoFile(null);
                                                setLogoPreview(null);
                                                setRemoveLogo(true);
                                            }}
                                            className="absolute top-1 right-1 bg-background/90 p-1 text-foreground hover:text-destructive"
                                            title="Supprimer le logo"
                                        >
                                            <X className="size-3.5" />
                                        </button>
                                    </>
                                ) : (
                                    <div className="flex size-full items-center justify-center bg-[#18181B] text-lg font-bold text-primary uppercase">
                                        {name.slice(0, 2) || 'S3'}
                                    </div>
                                )}
                            </div>
                            <div className="flex flex-col gap-1.5">
                                <label
                                    htmlFor="store_logo"
                                    className="inline-flex cursor-pointer items-center gap-2 border border-border bg-background px-3 py-2 text-xs font-semibold transition-colors hover:border-primary"
                                >
                                    <ImagePlus className="size-4 text-primary" />
                                    {logoPreview
                                        ? 'Changer le logo'
                                        : 'Ajouter un logo'}
                                    <input
                                        id="store_logo"
                                        type="file"
                                        accept="image/*"
                                        disabled={compressing}
                                        onChange={(e) => {
                                            void handleLogoSelect(
                                                e.target.files,
                                            );
                                            e.target.value = '';
                                        }}
                                        className="sr-only"
                                    />
                                </label>
                                <span className="text-[11px] text-muted-foreground">
                                    Carré recommandé (compressé auto)
                                </span>
                            </div>
                        </div>
                        {errors.logo && (
                            <p className="text-xs text-destructive">
                                {errors.logo}
                            </p>
                        )}
                    </div>

                    <div className="flex flex-col gap-2 md:col-span-8">
                        <Label>
                            Image de couverture (bannière de votre vitrine)
                        </Label>
                        <div className="relative flex h-28 w-full items-center justify-center overflow-hidden border border-dashed border-border bg-background">
                            {coverPreview ? (
                                <>
                                    <img
                                        src={coverPreview}
                                        alt={`Couverture ${name}`}
                                        className="size-full object-cover"
                                    />
                                    <div className="absolute right-2 bottom-2 flex items-center gap-1.5">
                                        <label
                                            htmlFor="store_cover"
                                            className="inline-flex cursor-pointer items-center gap-1.5 bg-background/90 px-2.5 py-1.5 text-xs font-semibold text-foreground shadow-sm hover:text-primary"
                                        >
                                            <ImagePlus className="size-3.5" />
                                            Changer
                                        </label>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setCoverFile(null);
                                                setCoverPreview(null);
                                                setRemoveCover(true);
                                            }}
                                            className="bg-background/90 p-1.5 text-foreground shadow-sm hover:text-destructive"
                                            title="Supprimer la couverture"
                                        >
                                            <X className="size-3.5" />
                                        </button>
                                    </div>
                                </>
                            ) : (
                                <label
                                    htmlFor="store_cover"
                                    className="flex size-full cursor-pointer flex-col items-center justify-center gap-1 text-center transition-colors hover:bg-secondary/50"
                                >
                                    <ImagePlus className="size-5 text-primary" />
                                    <span className="text-xs font-medium">
                                        Ajouter une photo de couverture de votre
                                        boutique
                                    </span>
                                    <span className="text-[11px] text-muted-foreground">
                                        Format paysage recommandé (16:5)
                                    </span>
                                </label>
                            )}
                            <input
                                id="store_cover"
                                type="file"
                                accept="image/*"
                                disabled={compressing}
                                onChange={(e) => {
                                    void handleCoverSelect(e.target.files);
                                    e.target.value = '';
                                }}
                                className="sr-only"
                            />
                        </div>
                        {errors.cover && (
                            <p className="text-xs text-destructive">
                                {errors.cover}
                            </p>
                        )}
                    </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                    <div className="flex flex-col gap-1.5">
                        <Label htmlFor="name">Nom</Label>
                        <Input
                            id="name"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            className="rounded-none"
                        />
                        {errors.name && (
                            <p className="text-xs text-destructive">
                                {errors.name}
                            </p>
                        )}
                    </div>
                    <div className="flex flex-col gap-1.5">
                        <Label htmlFor="wilaya_code">Wilaya</Label>
                        <select
                            id="wilaya_code"
                            value={wilayaCode}
                            onChange={(e) => setWilayaCode(e.target.value)}
                            className="h-9 border border-input bg-card px-3 text-sm"
                        >
                            {WILAYAS.map((w) => (
                                <option key={w.code} value={w.code}>
                                    {w.code} - {w.name}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div className="flex flex-col gap-1.5">
                        <Label htmlFor="phone">Téléphone</Label>
                        <Input
                            id="phone"
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            className="rounded-none"
                        />
                    </div>
                    <div className="flex flex-col gap-1.5">
                        <Label htmlFor="email">Email public</Label>
                        <Input
                            id="email"
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="rounded-none"
                        />
                    </div>
                </div>
                <div className="flex flex-col gap-1.5">
                    <Label htmlFor="address">Adresse</Label>
                    <Input
                        id="address"
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        className="rounded-none"
                    />
                </div>
                <div className="flex flex-col gap-1.5">
                    <Label htmlFor="description">Description</Label>
                    <Textarea
                        id="description"
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                    />
                </div>

                {/* Exact GPS Location Picker */}
                <div className="flex flex-col gap-2 border-t border-border pt-5">
                    <Label>Position GPS exacte sur la carte</Label>
                    <StoreLocationPicker
                        wilayaCode={wilayaCode}
                        latitude={latitude}
                        longitude={longitude}
                        onChange={({ latitude: lat, longitude: lng }) => {
                            setLatitude(lat);
                            setLongitude(lng);
                        }}
                    />
                </div>

                <label className="flex items-center gap-2 text-sm">
                    <input
                        type="checkbox"
                        checked={isPublished}
                        disabled={!store.can_be_published}
                        onChange={(e) => setIsPublished(e.target.checked)}
                    />
                    <span>
                        Rendre la vitrine visible publiquement
                        {!store.can_be_published &&
                            ' (disponible une fois validée par un administrateur)'}
                    </span>
                </label>

                <div className="flex justify-end">
                    <Button
                        type="submit"
                        disabled={processing || compressing}
                        className="rounded-none bg-primary text-primary-foreground hover:bg-[#A68538]"
                    >
                        {compressing
                            ? 'Compression des images…'
                            : 'Enregistrer les modifications'}
                    </Button>
                </div>
            </form>
        </JewelerLayout>
    );
}
