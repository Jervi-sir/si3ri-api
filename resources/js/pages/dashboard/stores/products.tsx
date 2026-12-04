import { Head, Link, router, useForm } from '@inertiajs/react';
import {
    ArrowLeft,
    ArrowRight,
    ExternalLink,
    Eye,
    ImagePlus,
    Pencil,
    Plus,
    Star,
    Trash2,
    X,
} from 'lucide-react';
import { Fragment, useEffect, useMemo, useState, type FormEvent } from 'react';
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

interface ProductRow {
    id: string;
    name: string;
    slug: string;
    category_name: string | null;
    purity: string | null;
    origin: string;
    weight_grams: string | null;
    pricing_mode: string;
    computed_price_dzd: string | null;
    status: string;
    is_available: boolean;
    is_promoted: boolean;
    views_count: number;
    unique_visitors_count: number;
    media: Array<{ id: string; url: string; type: string; sort_order: number }>;
}

export default function StoreProducts({
    store,
    categories,
    products,
    view_stats = { total_views: 0, total_unique_visitors: 0 },
}: {
    store: { id: string; name: string; slug: string };
    categories: Array<{ id: string; name_fr: string; slug: string }>;
    products: ProductRow[];
    view_stats?: { total_views: number; total_unique_visitors: number };
}) {
    const { t } = useTranslation();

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

    const [showCreateForm, setShowCreateForm] = useState(false);
    const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
    const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
    const [compressing, setCompressing] = useState(false);

    const { data, setData, post, processing, reset, errors } = useForm<{
        category_id: string;
        name: string;
        description: string;
        purity: string;
        origin: string;
        weight_grams: string;
        pricing_mode: string;
        fixed_price_dzd: string;
        craftsmanship_fee_dzd: string;
        status: string;
        is_available: boolean;
        is_promoted: boolean;
        images: File[];
    }>({
        category_id: categories[0]?.id ?? '',
        name: '',
        description: '',
        purity: '18k',
        origin: 'italian',
        weight_grams: '',
        pricing_mode: 'weight_based',
        fixed_price_dzd: '',
        craftsmanship_fee_dzd: '0',
        status: 'published',
        is_available: true,
        is_promoted: false,
        images: [],
    });

    const previews = useMemo(
        () =>
            data.images.map((file) => ({
                name: file.name,
                size: formatFileSize(file.size),
                url: URL.createObjectURL(file),
            })),
        [data.images],
    );

    useEffect(() => {
        return () => {
            previews.forEach((p) => URL.revokeObjectURL(p.url));
        };
    }, [previews]);

    async function handleFilesSelected(files: FileList | null) {
        if (!files || files.length === 0) {
            return;
        }
        const remainingSlots = 6 - data.images.length;
        if (remainingSlots <= 0) {
            return;
        }

        setCompressing(true);
        try {
            const incoming = Array.from(files).slice(0, remainingSlots);
            const compressed = await Promise.all(
                incoming.map((file) => compressImage(file)),
            );
            setData('images', [...data.images, ...compressed]);
        } finally {
            setCompressing(false);
        }
    }

    function removeImage(index: number) {
        setData(
            'images',
            data.images.filter((_, i) => i !== index),
        );
    }

    function moveImage(from: number, to: number) {
        if (
            from === to ||
            to < 0 ||
            to >= data.images.length ||
            from < 0 ||
            from >= data.images.length
        ) {
            return;
        }
        const next = [...data.images];
        const [moved] = next.splice(from, 1);
        next.splice(to, 0, moved);
        setData('images', next);
    }

    function submit(e: FormEvent) {
        e.preventDefault();
        post(`/dashboard/stores/${store.id}/products`, {
            forceFormData: true,
            onSuccess: () => {
                reset();
                setShowCreateForm(false);
            },
        });
    }

    return (
        <JewelerLayout store={store} title={t('store_products.layout_title')}>
            <Head
                title={t('store_products.head_title', { store: store.name })}
            />

            <div className="mb-6 grid gap-4 sm:grid-cols-3">
                <div className="border border-border bg-card p-4">
                    <div className="text-xs text-muted-foreground uppercase">
                        {t('store_products.kpi_count')}
                    </div>
                    <div className="mt-1 text-2xl font-bold tabular-nums">
                        {products.length}
                    </div>
                </div>
                <div className="border border-border bg-card p-4">
                    <div className="text-xs text-muted-foreground uppercase">
                        {t('store_products.kpi_views')}
                    </div>
                    <div className="mt-1 text-2xl font-bold tabular-nums">
                        {view_stats.total_views}
                    </div>
                </div>
                <div className="border border-border bg-card p-4">
                    <div className="text-xs text-muted-foreground uppercase">
                        {t('store_products.kpi_visitors')}
                    </div>
                    <div className="mt-1 text-2xl font-bold text-primary tabular-nums">
                        {view_stats.total_unique_visitors}
                    </div>
                </div>
            </div>

            <div className="mb-6 flex items-center justify-between">
                <h2 className="text-sm font-bold tracking-wide uppercase">
                    {t('store_products.list_heading', {
                        count: products.length,
                    })}
                </h2>
                <Button
                    type="button"
                    variant={showCreateForm ? 'outline' : 'default'}
                    onClick={() => setShowCreateForm((prev) => !prev)}
                    className={
                        showCreateForm
                            ? 'rounded-none'
                            : 'rounded-none bg-primary text-primary-foreground hover:bg-[#A68538]'
                    }
                >
                    {showCreateForm ? (
                        <>
                            <X className="size-4" />
                            {t('store_products.close_btn')}
                        </>
                    ) : (
                        <>
                            <Plus className="size-4" />
                            {t('store_products.add_btn')}
                        </>
                    )}
                </Button>
            </div>

            {showCreateForm && (
                <form
                    onSubmit={submit}
                    className="mb-8 flex flex-col gap-4 border border-border bg-card p-6"
                >
                    <h2 className="text-base font-bold">
                        {t('store_products.add_heading')}
                    </h2>

                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor="prod_name">
                                {t('store_products.name_label')}
                            </Label>
                            <Input
                                id="prod_name"
                                value={data.name}
                                onChange={(e) =>
                                    setData('name', e.target.value)
                                }
                                placeholder={t(
                                    'store_products.name_placeholder',
                                )}
                                className="rounded-none"
                                required
                            />
                            {errors.name && (
                                <p className="text-xs text-destructive">
                                    {errors.name}
                                </p>
                            )}
                        </div>

                        <div className="flex flex-col gap-1.5">
                            <Label>{t('store_products.category_label')}</Label>
                            <select
                                value={data.category_id}
                                onChange={(e) =>
                                    setData('category_id', e.target.value)
                                }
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
                            <Label>
                                {t('store_products.pricing_mode_label')}
                            </Label>
                            <select
                                value={data.pricing_mode}
                                onChange={(e) =>
                                    setData('pricing_mode', e.target.value)
                                }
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
                                value={data.purity}
                                onChange={(e) =>
                                    setData('purity', e.target.value)
                                }
                                className="h-9 border border-input bg-card px-3 text-sm"
                            >
                                {(
                                    Object.keys(PURITY_LABELS) as GoldPurity[]
                                ).map((p) => (
                                    <option key={p} value={p}>
                                        {purityLabel(p)}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="flex flex-col gap-1.5">
                            <Label>{t('store_products.origin_label')}</Label>
                            <select
                                value={data.origin}
                                onChange={(e) =>
                                    setData('origin', e.target.value)
                                }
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
                                value={data.weight_grams}
                                onChange={(e) =>
                                    setData('weight_grams', e.target.value)
                                }
                                className="rounded-none tabular-nums"
                                required={data.pricing_mode === 'weight_based'}
                            />
                        </div>

                        {data.pricing_mode === 'fixed' ? (
                            <div className="flex flex-col gap-1.5">
                                <Label>
                                    {t('store_products.fixed_price_label')}
                                </Label>
                                <Input
                                    type="number"
                                    step="1"
                                    dir="ltr"
                                    value={data.fixed_price_dzd}
                                    onChange={(e) =>
                                        setData(
                                            'fixed_price_dzd',
                                            e.target.value,
                                        )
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
                                    value={data.craftsmanship_fee_dzd}
                                    onChange={(e) =>
                                        setData(
                                            'craftsmanship_fee_dzd',
                                            e.target.value,
                                        )
                                    }
                                    className="rounded-none tabular-nums"
                                />
                            </div>
                        )}

                        <div className="flex flex-col gap-1.5">
                            <Label>{t('store_products.status_label')}</Label>
                            <select
                                value={data.status}
                                onChange={(e) =>
                                    setData('status', e.target.value)
                                }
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

                        <div className="flex flex-col gap-2 sm:col-span-2 lg:col-span-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <Label htmlFor="prod_images">
                                    {t('store_products.photos_label')}
                                </Label>
                                {previews.length > 0 && (
                                    <span className="text-[11px] text-muted-foreground">
                                        {t('store_products.photos_hint')}
                                    </span>
                                )}
                            </div>
                            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-6">
                                {previews.map((preview, idx) => (
                                    <div
                                        key={`${preview.name}-${idx}`}
                                        draggable
                                        onDragStart={() => setDraggedIndex(idx)}
                                        onDragOver={(e) => e.preventDefault()}
                                        onDrop={() => {
                                            if (draggedIndex !== null) {
                                                moveImage(draggedIndex, idx);
                                                setDraggedIndex(null);
                                            }
                                        }}
                                        onDragEnd={() => setDraggedIndex(null)}
                                        className={`group relative aspect-square cursor-move border bg-secondary transition-all ${
                                            draggedIndex === idx
                                                ? 'scale-95 border-primary opacity-60'
                                                : idx === 0
                                                  ? 'border-primary ring-1 ring-primary'
                                                  : 'border-border'
                                        }`}
                                    >
                                        <img
                                            src={preview.url}
                                            alt={preview.name}
                                            className="size-full object-cover"
                                        />
                                        {idx === 0 && (
                                            <span className="absolute start-1 top-1 bg-primary px-1.5 py-0.5 text-[9px] font-bold text-primary-foreground uppercase">
                                                {t(
                                                    'store_products.primary_badge',
                                                )}
                                            </span>
                                        )}
                                        <span
                                            dir="ltr"
                                            className="absolute end-1 bottom-7 bg-black/75 px-1 py-0.5 text-[9px] text-white tabular-nums"
                                        >
                                            {preview.size}
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() => removeImage(idx)}
                                            className="absolute end-1 top-1 flex size-5 items-center justify-center bg-destructive text-white opacity-90 hover:opacity-100"
                                            title={t(
                                                'store_products.remove_title',
                                            )}
                                        >
                                            <X className="size-3" />
                                        </button>
                                        <div className="absolute inset-x-1 bottom-1 flex justify-between gap-1">
                                            <button
                                                type="button"
                                                disabled={idx === 0}
                                                onClick={() =>
                                                    moveImage(idx, idx - 1)
                                                }
                                                className="flex size-5 items-center justify-center bg-background/90 text-foreground disabled:opacity-30"
                                                title={t(
                                                    'store_products.move_left_title',
                                                )}
                                            >
                                                <ArrowLeft className="size-3 rtl:rotate-180" />
                                            </button>
                                            <button
                                                type="button"
                                                disabled={
                                                    idx === previews.length - 1
                                                }
                                                onClick={() =>
                                                    moveImage(idx, idx + 1)
                                                }
                                                className="flex size-5 items-center justify-center bg-background/90 text-foreground disabled:opacity-30"
                                                title={t(
                                                    'store_products.move_right_title',
                                                )}
                                            >
                                                <ArrowRight className="size-3 rtl:rotate-180" />
                                            </button>
                                        </div>
                                    </div>
                                ))}

                                {data.images.length < 6 && (
                                    <label
                                        htmlFor="prod_images"
                                        className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1.5 border border-dashed border-border bg-background p-3 text-center transition-colors hover:border-primary"
                                    >
                                        <ImagePlus className="size-5 text-primary" />
                                        <span className="text-[11px] leading-tight font-medium">
                                            {compressing
                                                ? t(
                                                      'store_products.compressing',
                                                  )
                                                : t('store_products.add_photo')}
                                        </span>
                                        <span className="text-[10px] text-muted-foreground tabular-nums">
                                            {data.images.length} / 6
                                        </span>
                                        <input
                                            id="prod_images"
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
                            {errors.images && (
                                <p className="text-xs text-destructive">
                                    {errors.images}
                                </p>
                            )}
                        </div>
                    </div>

                    <div className="flex flex-col gap-1.5">
                        <Label>{t('store_products.description_label')}</Label>
                        <Textarea
                            value={data.description}
                            onChange={(e) =>
                                setData('description', e.target.value)
                            }
                        />
                    </div>

                    <label className="flex items-center gap-2.5 border border-border bg-background px-4 py-3 text-sm">
                        <input
                            type="checkbox"
                            checked={data.is_promoted}
                            onChange={(e) =>
                                setData('is_promoted', e.target.checked)
                            }
                            className="size-4 accent-primary"
                        />
                        <Star className="size-4 shrink-0 text-primary" />
                        <span>
                            <strong>
                                {t('store_products.promote_strong')}
                            </strong>{' '}
                            <span className="text-xs text-muted-foreground">
                                {t('store_products.promote_hint')}
                            </span>
                        </span>
                    </label>

                    <div className="flex justify-end gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setShowCreateForm(false)}
                            className="rounded-none"
                        >
                            {t('store_products.cancel_btn')}
                        </Button>
                        <Button
                            type="submit"
                            disabled={processing || compressing}
                            className="rounded-none bg-primary text-primary-foreground hover:bg-[#A68538]"
                        >
                            {t('store_products.publish_submit_btn')}
                        </Button>
                    </div>
                </form>
            )}

            <div className="border border-border bg-card">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>
                                {t('store_products.col_product')}
                            </TableHead>
                            <TableHead>
                                {t('store_products.col_purity_weight')}
                            </TableHead>
                            <TableHead>
                                {t('store_products.col_mode')}
                            </TableHead>
                            <TableHead>
                                {t('store_products.col_status')}
                            </TableHead>
                            <TableHead>
                                {t('store_products.col_views')}
                            </TableHead>
                            <TableHead className="text-end">
                                {t('store_products.col_price')}
                            </TableHead>
                            <TableHead className="text-end">
                                {t('store_products.col_action')}
                            </TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {products.length === 0 ? (
                            <TableRow>
                                <TableCell
                                    colSpan={7}
                                    className="py-10 text-center text-muted-foreground"
                                >
                                    {t('store_products.empty_table')}
                                </TableCell>
                            </TableRow>
                        ) : (
                            products.map((product) => (
                                <Fragment key={product.id}>
                                    <TableRow>
                                        <TableCell className="font-semibold">
                                            <div className="flex items-center gap-3">
                                                {product.media[0] && (
                                                    <div className="relative size-10 shrink-0 border border-border bg-secondary">
                                                        <img
                                                            src={
                                                                product.media[0]
                                                                    .url
                                                            }
                                                            alt={product.name}
                                                            className="size-full object-cover"
                                                        />
                                                        {product.media.length >
                                                            1 && (
                                                            <span
                                                                dir="ltr"
                                                                className="absolute end-0 bottom-0 bg-foreground px-1 text-[9px] font-bold text-background tabular-nums"
                                                            >
                                                                +
                                                                {product.media
                                                                    .length - 1}
                                                            </span>
                                                        )}
                                                    </div>
                                                )}
                                                <div>
                                                    <div>{product.name}</div>
                                                    <div className="text-xs font-normal text-muted-foreground">
                                                        {product.category_name ??
                                                            '-'}
                                                    </div>
                                                </div>
                                            </div>
                                        </TableCell>
                                        <TableCell className="tabular-nums">
                                            <span className="uppercase">
                                                {product.purity ?? '-'}
                                            </span>
                                            {product.weight_grams ? (
                                                <span dir="ltr">
                                                    {' '}
                                                    ·{' '}
                                                    {Number(
                                                        product.weight_grams,
                                                    ).toFixed(2)}{' '}
                                                    g
                                                </span>
                                            ) : (
                                                ''
                                            )}
                                        </TableCell>
                                        <TableCell>
                                            {product.pricing_mode ===
                                            'weight_based'
                                                ? t(
                                                      'store_products.mode_weight_short',
                                                  )
                                                : t(
                                                      'store_products.mode_fixed_short',
                                                  )}
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex flex-wrap items-center gap-1.5">
                                                <Badge
                                                    variant={
                                                        product.status ===
                                                        'published'
                                                            ? 'default'
                                                            : 'secondary'
                                                    }
                                                    className="rounded-none"
                                                >
                                                    {statusLabel(
                                                        product.status,
                                                    )}
                                                </Badge>
                                                {product.is_promoted && (
                                                    <Badge
                                                        variant="outline"
                                                        className="gap-1 rounded-none border-primary text-primary"
                                                    >
                                                        <Star className="size-3 fill-primary" />
                                                        {t(
                                                            'store_products.carousel_badge',
                                                        )}
                                                    </Badge>
                                                )}
                                            </div>
                                        </TableCell>
                                        <TableCell className="text-xs tabular-nums">
                                            <span className="inline-flex items-center gap-1 font-semibold">
                                                <Eye className="size-3.5 text-primary" />
                                                {product.views_count}
                                            </span>
                                            <span className="ms-1.5 text-muted-foreground">
                                                ({product.unique_visitors_count}{' '}
                                                {product.unique_visitors_count >
                                                1
                                                    ? t(
                                                          'store_products.visitor_plural',
                                                      )
                                                    : t(
                                                          'store_products.visitor_singular',
                                                      )}
                                                )
                                            </span>
                                        </TableCell>
                                        <TableCell
                                            dir="ltr"
                                            className="text-end font-bold tabular-nums"
                                        >
                                            {formatDzd(
                                                product.computed_price_dzd,
                                            )}
                                        </TableCell>
                                        <TableCell className="text-end">
                                            <div className="inline-flex items-center gap-1">
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    asChild
                                                    className="rounded-none"
                                                    title={t(
                                                        'store_products.edit_views_title',
                                                    )}
                                                >
                                                    <Link
                                                        href={`/dashboard/stores/${store.id}/products/${product.id}/edit`}
                                                    >
                                                        <Pencil data-icon="inline-start" />
                                                        {t(
                                                            'store_products.edit_btn',
                                                        )}
                                                    </Link>
                                                </Button>
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    asChild
                                                    className="rounded-none"
                                                    title={t(
                                                        'store_products.preview_title',
                                                    )}
                                                >
                                                    <Link
                                                        href={`/marketplace/${product.slug}`}
                                                    >
                                                        <ExternalLink className="size-4" />
                                                    </Link>
                                                </Button>
                                                <Button
                                                    variant={
                                                        deleteTargetId ===
                                                        product.id
                                                            ? 'destructive'
                                                            : 'ghost'
                                                    }
                                                    size="sm"
                                                    onClick={() =>
                                                        setDeleteTargetId(
                                                            (current) =>
                                                                current ===
                                                                product.id
                                                                    ? null
                                                                    : product.id,
                                                        )
                                                    }
                                                    className={
                                                        deleteTargetId ===
                                                        product.id
                                                            ? 'rounded-none'
                                                            : 'rounded-none text-destructive hover:text-destructive'
                                                    }
                                                >
                                                    <Trash2 className="size-4" />
                                                </Button>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                    {deleteTargetId === product.id && (
                                        <TableRow className="bg-destructive/5 hover:bg-destructive/5">
                                            <TableCell
                                                colSpan={7}
                                                className="border-s-2 border-s-destructive p-4"
                                            >
                                                <div className="flex animate-in flex-wrap items-center justify-between gap-3 duration-150 fade-in slide-in-from-top-1">
                                                    <p className="text-xs text-foreground">
                                                        {t(
                                                            'store_products.delete_confirm_prefix',
                                                        )}{' '}
                                                        <strong>
                                                            {product.name}
                                                        </strong>{' '}
                                                        {t(
                                                            'store_products.delete_confirm_suffix',
                                                        )}
                                                    </p>
                                                    <div className="flex items-center gap-2">
                                                        <Button
                                                            type="button"
                                                            size="sm"
                                                            variant="outline"
                                                            onClick={() =>
                                                                setDeleteTargetId(
                                                                    null,
                                                                )
                                                            }
                                                            className="rounded-none bg-card"
                                                        >
                                                            {t(
                                                                'store_products.cancel_btn',
                                                            )}
                                                        </Button>
                                                        <Button
                                                            type="button"
                                                            size="sm"
                                                            variant="destructive"
                                                            onClick={() => {
                                                                setDeleteTargetId(
                                                                    null,
                                                                );
                                                                router.delete(
                                                                    `/dashboard/stores/${store.id}/products/${product.id}`,
                                                                    {
                                                                        preserveScroll: true,
                                                                    },
                                                                );
                                                            }}
                                                            className="rounded-none"
                                                        >
                                                            {t(
                                                                'store_products.confirm_delete_btn',
                                                            )}
                                                        </Button>
                                                    </div>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    )}
                                </Fragment>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>
        </JewelerLayout>
    );
}
