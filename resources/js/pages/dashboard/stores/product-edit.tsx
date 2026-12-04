import { Head, Link, router } from '@inertiajs/react';
import {
    ArrowLeft,
    ArrowRight,
    ExternalLink,
    Eye,
    ImagePlus,
    Star,
    X,
} from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import JewelerLayout from '@/layouts/JewelerLayout';
import { compressImage, formatFileSize } from '@/lib/compress-image';
import {
    formatDzd,
    ORIGIN_LABELS,
    PURITY_LABELS,
    type GoldPurity,
} from '@/lib/gold-math';

interface ProductEditData {
    id: string;
    name: string;
    slug: string;
    description: string | null;
    category_id: string | null;
    purity: string | null;
    origin: string;
    weight_grams: string | null;
    pricing_mode: string;
    fixed_price_dzd: string | null;
    craftsmanship_fee_dzd: string;
    computed_price_dzd: string | null;
    status: string;
    is_available: boolean;
    is_promoted: boolean;
    views_count: number;
    unique_visitors_count: number;
    media: Array<{ id: string; url: string; type: string; sort_order: number }>;
}

interface ViewRow {
    id: number;
    visitor_ref: string;
    ip_address: string | null;
    user_agent: string | null;
    viewed_at: string;
}

export default function ProductEdit({
    store,
    categories,
    product,
    views,
}: {
    store: { id: string; name: string; slug: string };
    categories: Array<{ id: string; name_fr: string; slug: string }>;
    product: ProductEditData;
    views: ViewRow[];
}) {
    const [name, setName] = useState(product.name);
    const [categoryId, setCategoryId] = useState(product.category_id ?? '');
    const [description, setDescription] = useState(product.description ?? '');
    const [purity, setPurity] = useState(product.purity ?? '18k');
    const [origin, setOrigin] = useState(product.origin);
    const [weightGrams, setWeightGrams] = useState(product.weight_grams ?? '');
    const [pricingMode, setPricingMode] = useState(product.pricing_mode);
    const [fixedPriceDzd, setFixedPriceDzd] = useState(
        product.fixed_price_dzd ?? '',
    );
    const [craftsmanshipFeeDzd, setCraftsmanshipFeeDzd] = useState(
        product.craftsmanship_fee_dzd ?? '0',
    );
    const [status, setStatus] = useState(product.status);
    const [isAvailable, setIsAvailable] = useState(product.is_available);
    const [isPromoted, setIsPromoted] = useState(product.is_promoted);

    const [existingUrls, setExistingUrls] = useState<string[]>(
        product.media.map((m) => m.url),
    );
    const [newFiles, setNewFiles] = useState<File[]>([]);
    const [compressing, setCompressing] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [draggedIdx, setDraggedIdx] = useState<number | null>(null);

    const newFilePreviews = useMemo(
        () =>
            newFiles.map((file) => ({
                name: file.name,
                size: formatFileSize(file.size),
                url: URL.createObjectURL(file),
            })),
        [newFiles],
    );

    useEffect(() => {
        return () => {
            newFilePreviews.forEach((p) => URL.revokeObjectURL(p.url));
        };
    }, [newFilePreviews]);

    const totalMediaCount = existingUrls.length + newFiles.length;

    async function handleFilesSelected(files: FileList | null) {
        if (!files || files.length === 0) return;
        const remaining = 6 - totalMediaCount;
        if (remaining <= 0) return;

        setCompressing(true);
        try {
            const incoming = Array.from(files).slice(0, remaining);
            const compressed = await Promise.all(
                incoming.map((file) => compressImage(file)),
            );
            setNewFiles((prev) => [...prev, ...compressed]);
        } finally {
            setCompressing(false);
        }
    }

    function moveExisting(from: number, to: number) {
        if (to < 0 || to >= existingUrls.length) return;
        const next = [...existingUrls];
        const [moved] = next.splice(from, 1);
        next.splice(to, 0, moved);
        setExistingUrls(next);
    }

    function submit(e: FormEvent) {
        e.preventDefault();
        setSubmitting(true);

        router.post(
            `/dashboard/stores/${store.id}/products/${product.id}`,
            {
                _method: 'put',
                category_id: categoryId || null,
                name,
                description,
                purity,
                origin,
                weight_grams: weightGrams || null,
                pricing_mode: pricingMode,
                fixed_price_dzd: pricingMode === 'fixed' ? fixedPriceDzd : null,
                craftsmanship_fee_dzd: craftsmanshipFeeDzd || '0',
                status,
                is_available: isAvailable,
                is_promoted: isPromoted,
                sync_media: true,
                media_urls: existingUrls,
                images: newFiles,
            },
            {
                forceFormData: true,
                preserveScroll: true,
                onSuccess: () => {
                    setNewFiles([]);
                },
                onFinish: () => setSubmitting(false),
            },
        );
    }

    return (
        <JewelerLayout store={store} title={`Modifier - ${product.name}`}>
            <Head title={`Modifier ${product.name} - ${store.name}`} />

            {/* Top Action & Stats Bar */}
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                <Button
                    variant="outline"
                    size="sm"
                    asChild
                    className="rounded-none"
                >
                    <Link href={`/dashboard/stores/${store.id}/products`}>
                        <ArrowLeft data-icon="inline-start" />
                        Retour au catalogue
                    </Link>
                </Button>

                <div className="flex items-center gap-2">
                    {isPromoted && (
                        <Badge
                            variant="outline"
                            className="gap-1 rounded-none border-primary text-primary"
                        >
                            <Star className="size-3 fill-primary" />
                            Carrousel
                        </Badge>
                    )}
                    <Badge variant="outline" className="rounded-none uppercase">
                        {product.status}
                    </Badge>
                    <Button size="sm" asChild className="rounded-none">
                        <Link href={`/marketplace/${product.slug}`}>
                            <ExternalLink data-icon="inline-start" />
                            Voir l&apos;aperçu
                        </Link>
                    </Button>
                </div>
            </div>

            {/* Product KPIs */}
            <div className="mb-8 grid gap-4 sm:grid-cols-3">
                <div className="border border-border bg-card p-4">
                    <div className="text-xs text-muted-foreground uppercase">
                        Prix affiché actuel
                    </div>
                    <div className="mt-1 text-2xl font-bold tabular-nums">
                        {formatDzd(product.computed_price_dzd)}
                    </div>
                </div>
                <div className="border border-border bg-card p-4">
                    <div className="text-xs text-muted-foreground uppercase">
                        Vues totales
                    </div>
                    <div className="mt-1 flex items-center gap-2 text-2xl font-bold tabular-nums">
                        <Eye className="size-5 text-primary" />
                        {product.views_count}
                    </div>
                </div>
                <div className="border border-border bg-card p-4">
                    <div className="text-xs text-muted-foreground uppercase">
                        Visiteurs uniques
                    </div>
                    <div className="mt-1 text-2xl font-bold text-primary tabular-nums">
                        {product.unique_visitors_count}
                    </div>
                </div>
            </div>

            {/* Edit Form */}
            <form
                onSubmit={submit}
                className="mb-10 flex flex-col gap-5 border border-border bg-card p-6"
            >
                <h2 className="text-base font-bold">
                    Informations &amp; photos du bijou
                </h2>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    <div className="flex flex-col gap-1.5">
                        <Label htmlFor="name">Nom du bijou *</Label>
                        <Input
                            id="name"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            className="rounded-none"
                            required
                        />
                    </div>

                    <div className="flex flex-col gap-1.5">
                        <Label>Catégorie</Label>
                        <select
                            value={categoryId}
                            onChange={(e) => setCategoryId(e.target.value)}
                            className="h-9 border border-input bg-card px-3 text-sm"
                        >
                            <option value="">Sans catégorie</option>
                            {categories.map((c) => (
                                <option key={c.id} value={c.id}>
                                    {c.name_fr}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="flex flex-col gap-1.5">
                        <Label>Mode de tarification</Label>
                        <select
                            value={pricingMode}
                            onChange={(e) => setPricingMode(e.target.value)}
                            className="h-9 border border-input bg-card px-3 text-sm"
                        >
                            <option value="weight_based">
                                Au poids (automatique)
                            </option>
                            <option value="fixed">Prix fixe (DZD)</option>
                        </select>
                    </div>

                    <div className="flex flex-col gap-1.5">
                        <Label>Carat</Label>
                        <select
                            value={purity}
                            onChange={(e) => setPurity(e.target.value)}
                            className="h-9 border border-input bg-card px-3 text-sm"
                        >
                            {(Object.keys(PURITY_LABELS) as GoldPurity[]).map(
                                (p) => (
                                    <option key={p} value={p}>
                                        {PURITY_LABELS[p]}
                                    </option>
                                ),
                            )}
                        </select>
                    </div>

                    <div className="flex flex-col gap-1.5">
                        <Label>Origine</Label>
                        <select
                            value={origin}
                            onChange={(e) => setOrigin(e.target.value)}
                            className="h-9 border border-input bg-card px-3 text-sm"
                        >
                            {Object.entries(ORIGIN_LABELS).map(([k, label]) => (
                                <option key={k} value={k}>
                                    {label}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="flex flex-col gap-1.5">
                        <Label>Poids (g)</Label>
                        <Input
                            type="number"
                            step="0.01"
                            value={weightGrams}
                            onChange={(e) => setWeightGrams(e.target.value)}
                            className="rounded-none tabular-nums"
                            required={pricingMode === 'weight_based'}
                        />
                    </div>

                    {pricingMode === 'fixed' ? (
                        <div className="flex flex-col gap-1.5">
                            <Label>Prix fixe (DZD)</Label>
                            <Input
                                type="number"
                                step="1"
                                value={fixedPriceDzd}
                                onChange={(e) =>
                                    setFixedPriceDzd(e.target.value)
                                }
                                className="rounded-none tabular-nums"
                                required
                            />
                        </div>
                    ) : (
                        <div className="flex flex-col gap-1.5">
                            <Label>Frais de façon (DZD)</Label>
                            <Input
                                type="number"
                                step="100"
                                value={craftsmanshipFeeDzd}
                                onChange={(e) =>
                                    setCraftsmanshipFeeDzd(e.target.value)
                                }
                                className="rounded-none tabular-nums"
                            />
                        </div>
                    )}

                    <div className="flex flex-col gap-1.5">
                        <Label>Statut</Label>
                        <select
                            value={status}
                            onChange={(e) => setStatus(e.target.value)}
                            className="h-9 border border-input bg-card px-3 text-sm"
                        >
                            <option value="published">Publié</option>
                            <option value="draft">Brouillon</option>
                            <option value="archived">Archivé</option>
                        </select>
                    </div>

                    <label className="flex items-center gap-2 self-end pb-2 text-sm">
                        <input
                            type="checkbox"
                            checked={isAvailable}
                            onChange={(e) => setIsAvailable(e.target.checked)}
                        />
                        <span>Disponible en stock</span>
                    </label>
                </div>

                {/* Media Gallery Manager */}
                <div className="flex flex-col gap-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <Label>Photos ({totalMediaCount} / 6)</Label>
                        <span className="text-[11px] text-muted-foreground">
                            Glissez-déposez ou utilisez les flèches pour trier
                            les photos enregistrées.
                        </span>
                    </div>

                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-6">
                        {existingUrls.map((url, idx) => (
                            <div
                                key={`${url}-${idx}`}
                                draggable
                                onDragStart={() => setDraggedIdx(idx)}
                                onDragOver={(e) => e.preventDefault()}
                                onDrop={() => {
                                    if (draggedIdx !== null) {
                                        moveExisting(draggedIdx, idx);
                                        setDraggedIdx(null);
                                    }
                                }}
                                onDragEnd={() => setDraggedIdx(null)}
                                className={`relative aspect-square cursor-move border bg-secondary ${
                                    idx === 0
                                        ? 'border-primary ring-1 ring-primary'
                                        : 'border-border'
                                }`}
                            >
                                <img
                                    src={url}
                                    alt={`Photo ${idx + 1}`}
                                    className="size-full object-cover"
                                />
                                {idx === 0 && (
                                    <span className="absolute top-1 left-1 bg-primary px-1.5 py-0.5 text-[9px] font-bold text-primary-foreground uppercase">
                                        Principale
                                    </span>
                                )}
                                <button
                                    type="button"
                                    onClick={() =>
                                        setExistingUrls((prev) =>
                                            prev.filter((_, i) => i !== idx),
                                        )
                                    }
                                    className="absolute top-1 right-1 flex size-5 items-center justify-center bg-destructive text-white"
                                    title="Supprimer"
                                >
                                    <X className="size-3" />
                                </button>
                                <div className="absolute inset-x-1 bottom-1 flex justify-between gap-1">
                                    <button
                                        type="button"
                                        disabled={idx === 0}
                                        onClick={() =>
                                            moveExisting(idx, idx - 1)
                                        }
                                        className="flex size-5 items-center justify-center bg-background/90 text-foreground disabled:opacity-30"
                                    >
                                        <ArrowLeft className="size-3" />
                                    </button>
                                    <button
                                        type="button"
                                        disabled={
                                            idx === existingUrls.length - 1
                                        }
                                        onClick={() =>
                                            moveExisting(idx, idx + 1)
                                        }
                                        className="flex size-5 items-center justify-center bg-background/90 text-foreground disabled:opacity-30"
                                    >
                                        <ArrowRight className="size-3" />
                                    </button>
                                </div>
                            </div>
                        ))}

                        {newFilePreviews.map((preview, idx) => (
                            <div
                                key={`new-${preview.name}-${idx}`}
                                className="relative aspect-square border border-primary/60 bg-secondary"
                            >
                                <img
                                    src={preview.url}
                                    alt={preview.name}
                                    className="size-full object-cover"
                                />
                                <span className="absolute top-1 left-1 bg-foreground px-1 py-0.5 text-[9px] font-bold text-background uppercase">
                                    Nouveau
                                </span>
                                <span className="absolute right-1 bottom-1 bg-black/75 px-1 py-0.5 text-[9px] text-white tabular-nums">
                                    {preview.size}
                                </span>
                                <button
                                    type="button"
                                    onClick={() =>
                                        setNewFiles((prev) =>
                                            prev.filter((_, i) => i !== idx),
                                        )
                                    }
                                    className="absolute top-1 right-1 flex size-5 items-center justify-center bg-destructive text-white"
                                >
                                    <X className="size-3" />
                                </button>
                            </div>
                        ))}

                        {totalMediaCount < 6 && (
                            <label
                                htmlFor="edit_prod_images"
                                className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1.5 border border-dashed border-border bg-background p-3 text-center transition-colors hover:border-primary"
                            >
                                <ImagePlus className="size-5 text-primary" />
                                <span className="text-[11px] font-medium">
                                    {compressing ? 'Compression…' : 'Ajouter'}
                                </span>
                                <span className="text-[10px] text-muted-foreground tabular-nums">
                                    {totalMediaCount} / 6
                                </span>
                                <input
                                    id="edit_prod_images"
                                    type="file"
                                    multiple
                                    accept="image/*"
                                    disabled={compressing}
                                    onChange={(e) => {
                                        void handleFilesSelected(
                                            e.target.files,
                                        );
                                        e.target.value = '';
                                    }}
                                    className="sr-only"
                                />
                            </label>
                        )}
                    </div>
                </div>

                <div className="flex flex-col gap-1.5">
                    <Label>Description</Label>
                    <Textarea
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                    />
                </div>

                <label className="flex items-center gap-2.5 border border-border bg-background px-4 py-3 text-sm">
                    <input
                        type="checkbox"
                        checked={isPromoted}
                        onChange={(e) => setIsPromoted(e.target.checked)}
                        className="size-4 accent-primary"
                    />
                    <Star className="size-4 shrink-0 text-primary" />
                    <span>
                        <strong>Mettre en avant dans le carrousel</strong>{' '}
                        <span className="text-xs text-muted-foreground">
                            (affiché en vedette en haut de votre vitrine
                            publique)
                        </span>
                    </span>
                </label>

                <div className="flex justify-end">
                    <Button
                        type="submit"
                        disabled={submitting || compressing}
                        className="rounded-none bg-primary text-primary-foreground hover:bg-[#A68538]"
                    >
                        Enregistrer les modifications
                    </Button>
                </div>
            </form>

            {/* Product View History */}
            <div className="border border-border bg-card">
                <div className="border-b border-border px-5 py-3">
                    <h2 className="text-sm font-bold">
                        Historique des visites de ce bijou ({views.length})
                    </h2>
                    <p className="text-xs text-muted-foreground">
                        Consultations publiques enregistrées pour ce produit.
                    </p>
                </div>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Date</TableHead>
                            <TableHead>Visiteur (ID)</TableHead>
                            <TableHead>IP</TableHead>
                            <TableHead>Appareil / Navigateur</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {views.length === 0 ? (
                            <TableRow>
                                <TableCell
                                    colSpan={4}
                                    className="py-8 text-center text-muted-foreground"
                                >
                                    Aucune visite enregistrée pour ce bijou.
                                </TableCell>
                            </TableRow>
                        ) : (
                            views.map((view) => (
                                <TableRow key={view.id}>
                                    <TableCell className="text-xs text-muted-foreground tabular-nums">
                                        {new Date(
                                            view.viewed_at,
                                        ).toLocaleString('fr-FR')}
                                    </TableCell>
                                    <TableCell className="font-mono text-xs text-muted-foreground">
                                        #{view.visitor_ref}
                                    </TableCell>
                                    <TableCell className="font-mono text-xs text-muted-foreground tabular-nums">
                                        {view.ip_address ?? '-'}
                                    </TableCell>
                                    <TableCell className="max-w-xs truncate text-xs text-muted-foreground">
                                        {view.user_agent ?? '-'}
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>
        </JewelerLayout>
    );
}
