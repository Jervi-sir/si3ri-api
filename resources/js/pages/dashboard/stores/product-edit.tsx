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
import { useTranslation } from '@/hooks/use-translation';
import type { TranslationKey } from '@/i18n';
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
    const { t, locale } = useTranslation();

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

    const purityLabel = (p: GoldPurity): string => {
        return t(`gold.karat_${p}` as TranslationKey) || PURITY_LABELS[p];
    };

    const statusLabel = (s: string): string => {
        if (s === 'published') return t('store_products.status_published');
        if (s === 'draft') return t('store_products.status_draft');
        if (s === 'archived') return t('store_products.status_archived');
        return s;
    };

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
        <JewelerLayout
            store={store}
            title={t('store_product_edit.layout_title', {
                name: product.name,
            })}
        >
            <Head
                title={t('store_product_edit.head_title', {
                    name: product.name,
                    store: store.name,
                })}
            />

            {/* Top Action & Stats Bar */}
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                <Button
                    variant="outline"
                    size="sm"
                    asChild
                    className="rounded-none"
                >
                    <Link href={`/dashboard/stores/${store.id}/products`}>
                        <ArrowLeft
                            data-icon="inline-start"
                            className="rtl:rotate-180"
                        />
                        {t('store_product_edit.back_to_catalog')}
                    </Link>
                </Button>

                <div className="flex items-center gap-2">
                    {isPromoted && (
                        <Badge
                            variant="outline"
                            className="gap-1 rounded-none border-primary text-primary"
                        >
                            <Star className="size-3 fill-primary" />
                            {t('store_products.carousel_badge')}
                        </Badge>
                    )}
                    <Badge variant="outline" className="rounded-none uppercase">
                        {statusLabel(product.status)}
                    </Badge>
                    <Button size="sm" asChild className="rounded-none">
                        <Link href={`/marketplace/${product.slug}`}>
                            <ExternalLink data-icon="inline-start" />
                            {t('store_product_edit.view_preview_btn')}
                        </Link>
                    </Button>
                </div>
            </div>

            {/* Product KPIs */}
            <div className="mb-8 grid gap-4 sm:grid-cols-3">
                <div className="border border-border bg-card p-4">
                    <div className="text-xs text-muted-foreground uppercase">
                        {t('store_product_edit.kpi_current_price')}
                    </div>
                    <div
                        dir="ltr"
                        className="mt-1 w-fit text-2xl font-bold tabular-nums"
                    >
                        {formatDzd(product.computed_price_dzd)}
                    </div>
                </div>
                <div className="border border-border bg-card p-4">
                    <div className="text-xs text-muted-foreground uppercase">
                        {t('store_products.kpi_views')}
                    </div>
                    <div className="mt-1 flex items-center gap-2 text-2xl font-bold tabular-nums">
                        <Eye className="size-5 text-primary" />
                        {product.views_count}
                    </div>
                </div>
                <div className="border border-border bg-card p-4">
                    <div className="text-xs text-muted-foreground uppercase">
                        {t('store_products.kpi_visitors')}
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
                    {t('store_product_edit.form_heading')}
                </h2>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    <div className="flex flex-col gap-1.5">
                        <Label htmlFor="name">
                            {t('store_products.name_label')}
                        </Label>
                        <Input
                            id="name"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            className="rounded-none"
                            required
                        />
                    </div>

                    <div className="flex flex-col gap-1.5">
                        <Label>{t('store_products.category_label')}</Label>
                        <select
                            value={categoryId}
                            onChange={(e) => setCategoryId(e.target.value)}
                            className="h-9 border border-input bg-card px-3 text-sm"
                        >
                            <option value="">
                                {t('store_products.no_category')}
                            </option>
                            {categories.map((c) => (
                                <option key={c.id} value={c.id}>
                                    {c.name_fr}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="flex flex-col gap-1.5">
                        <Label>{t('store_products.pricing_mode_label')}</Label>
                        <select
                            value={pricingMode}
                            onChange={(e) => setPricingMode(e.target.value)}
                            className="h-9 border border-input bg-card px-3 text-sm"
                        >
                            <option value="weight_based">
                                {t('store_products.mode_weight')}
                            </option>
                            <option value="fixed">
                                {t('store_products.mode_fixed')}
                            </option>
                        </select>
                    </div>

                    <div className="flex flex-col gap-1.5">
                        <Label>{t('store_products.purity_label')}</Label>
                        <select
                            value={purity}
                            onChange={(e) => setPurity(e.target.value)}
                            className="h-9 border border-input bg-card px-3 text-sm"
                        >
                            {(Object.keys(PURITY_LABELS) as GoldPurity[]).map(
                                (p) => (
                                    <option key={p} value={p}>
                                        {purityLabel(p)}
                                    </option>
                                ),
                            )}
                        </select>
                    </div>

                    <div className="flex flex-col gap-1.5">
                        <Label>{t('store_products.origin_label')}</Label>
                        <select
                            value={origin}
                            onChange={(e) => setOrigin(e.target.value)}
                            className="h-9 border border-input bg-card px-3 text-sm"
                        >
                            {Object.keys(ORIGIN_LABELS).map((k) => (
                                <option key={k} value={k}>
                                    {originLabel(k)}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="flex flex-col gap-1.5">
                        <Label>{t('store_products.weight_label')}</Label>
                        <Input
                            type="number"
                            step="0.01"
                            dir="ltr"
                            value={weightGrams}
                            onChange={(e) => setWeightGrams(e.target.value)}
                            className="rounded-none tabular-nums"
                            required={pricingMode === 'weight_based'}
                        />
                    </div>

                    {pricingMode === 'fixed' ? (
                        <div className="flex flex-col gap-1.5">
                            <Label>
                                {t('store_products.fixed_price_label')}
                            </Label>
                            <Input
                                type="number"
                                step="1"
                                dir="ltr"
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
                            <Label>
                                {t('store_products.craftsmanship_label')}
                            </Label>
                            <Input
                                type="number"
                                step="100"
                                dir="ltr"
                                value={craftsmanshipFeeDzd}
                                onChange={(e) =>
                                    setCraftsmanshipFeeDzd(e.target.value)
                                }
                                className="rounded-none tabular-nums"
                            />
                        </div>
                    )}

                    <div className="flex flex-col gap-1.5">
                        <Label>{t('store_products.status_label')}</Label>
                        <select
                            value={status}
                            onChange={(e) => setStatus(e.target.value)}
                            className="h-9 border border-input bg-card px-3 text-sm"
                        >
                            <option value="published">
                                {t('store_products.status_published')}
                            </option>
                            <option value="draft">
                                {t('store_products.status_draft')}
                            </option>
                            <option value="archived">
                                {t('store_products.status_archived')}
                            </option>
                        </select>
                    </div>

                    <label className="flex items-center gap-2 self-end pb-2 text-sm">
                        <input
                            type="checkbox"
                            checked={isAvailable}
                            onChange={(e) => setIsAvailable(e.target.checked)}
                        />
                        <span>
                            {t('store_product_edit.available_checkbox')}
                        </span>
                    </label>
                </div>

                {/* Media Gallery Manager */}
                <div className="flex flex-col gap-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <Label>
                            {t('store_product_edit.photos_count_label', {
                                count: totalMediaCount,
                            })}
                        </Label>
                        <span className="text-[11px] text-muted-foreground">
                            {t('store_product_edit.photos_reorder_hint')}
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
                                    <span className="absolute start-1 top-1 bg-primary px-1.5 py-0.5 text-[9px] font-bold text-primary-foreground uppercase">
                                        {t('store_products.primary_badge')}
                                    </span>
                                )}
                                <button
                                    type="button"
                                    onClick={() =>
                                        setExistingUrls((prev) =>
                                            prev.filter((_, i) => i !== idx),
                                        )
                                    }
                                    className="absolute end-1 top-1 flex size-5 items-center justify-center bg-destructive text-white"
                                    title={t('store_product_edit.delete_title')}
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
                                        <ArrowLeft className="size-3 rtl:rotate-180" />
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
                                        <ArrowRight className="size-3 rtl:rotate-180" />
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
                                <span className="absolute start-1 top-1 bg-foreground px-1 py-0.5 text-[9px] font-bold text-background uppercase">
                                    {t('store_product_edit.new_badge')}
                                </span>
                                <span
                                    dir="ltr"
                                    className="absolute end-1 bottom-1 bg-black/75 px-1 py-0.5 text-[9px] text-white tabular-nums"
                                >
                                    {preview.size}
                                </span>
                                <button
                                    type="button"
                                    onClick={() =>
                                        setNewFiles((prev) =>
                                            prev.filter((_, i) => i !== idx),
                                        )
                                    }
                                    className="absolute end-1 top-1 flex size-5 items-center justify-center bg-destructive text-white"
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
                                    {compressing
                                        ? t('store_products.compressing')
                                        : t('store_products.add_photo')}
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
                    <Label>{t('store_products.description_label')}</Label>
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
                        <strong>{t('store_products.promote_strong')}</strong>{' '}
                        <span className="text-xs text-muted-foreground">
                            {t('store_products.promote_hint')}
                        </span>
                    </span>
                </label>

                <div className="flex justify-end">
                    <Button
                        type="submit"
                        disabled={submitting || compressing}
                        className="rounded-none bg-primary text-primary-foreground hover:bg-[#A68538]"
                    >
                        {t('store_product_edit.save_btn')}
                    </Button>
                </div>
            </form>

            {/* Product View History */}
            <div className="border border-border bg-card">
                <div className="border-b border-border px-5 py-3">
                    <h2 className="text-sm font-bold">
                        {t('store_product_edit.views_history_title', {
                            count: views.length,
                        })}
                    </h2>
                    <p className="text-xs text-muted-foreground">
                        {t('store_product_edit.views_history_sub')}
                    </p>
                </div>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>
                                {t('store_product_edit.col_date')}
                            </TableHead>
                            <TableHead>
                                {t('store_product_edit.col_visitor')}
                            </TableHead>
                            <TableHead>
                                {t('store_product_edit.col_ip')}
                            </TableHead>
                            <TableHead>
                                {t('store_product_edit.col_device')}
                            </TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {views.length === 0 ? (
                            <TableRow>
                                <TableCell
                                    colSpan={4}
                                    className="py-8 text-center text-muted-foreground"
                                >
                                    {t('store_product_edit.empty_views')}
                                </TableCell>
                            </TableRow>
                        ) : (
                            views.map((view) => (
                                <TableRow key={view.id}>
                                    <TableCell className="text-xs text-muted-foreground tabular-nums">
                                        {new Date(
                                            view.viewed_at,
                                        ).toLocaleString(
                                            locale === 'ar' ? 'ar-DZ' : 'fr-FR',
                                        )}
                                    </TableCell>
                                    <TableCell
                                        dir="ltr"
                                        className="font-mono text-xs text-muted-foreground"
                                    >
                                        #{view.visitor_ref}
                                    </TableCell>
                                    <TableCell
                                        dir="ltr"
                                        className="font-mono text-xs text-muted-foreground tabular-nums"
                                    >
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
