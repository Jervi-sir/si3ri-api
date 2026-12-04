import { Link } from '@inertiajs/react';
import {
    ExternalLink,
    LocateFixed,
    MapPin,
    Minus,
    Phone,
    Plus,
    ShieldCheck,
    X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { formatDzd } from '@/lib/gold-math';
import { wilayaCoords } from '@/lib/wilayas';

export interface MapStoreItem {
    id: string;
    name: string;
    slug: string;
    description: string | null;
    wilaya_code: string;
    wilaya_name: string | null;
    address: string | null;
    phone: string | null;
    latitude?: string | number | null;
    longitude?: string | number | null;
    gold_prices_count: number;
    products_count: number;
    starting_price_18k?: string | null;
}

const TILE_SIZE = 256;
const MIN_ZOOM = 5;
const MAX_ZOOM = 15;
const DEFAULT_CENTER = { lat: 34.8, lng: 3.1 };
const DEFAULT_ZOOM = 6;

function latLngToWorld(lat: number, lng: number, zoom: number) {
    const scale = TILE_SIZE * 2 ** zoom;
    const x = ((lng + 180) / 360) * scale;
    const sinLat = Math.sin((lat * Math.PI) / 180);
    const clampedSin = Math.max(-0.9999, Math.min(0.9999, sinLat));
    const y =
        (0.5 - Math.log((1 + clampedSin) / (1 - clampedSin)) / (4 * Math.PI)) *
        scale;

    return { x, y };
}

function worldToLatLng(x: number, y: number, zoom: number) {
    const scale = TILE_SIZE * 2 ** zoom;
    const lng = (x / scale) * 360 - 180;
    const n = Math.PI - (2 * Math.PI * y) / scale;
    const lat = (180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)));

    return { lat, lng };
}

export default function AlgeriaStoresMap({
    stores,
    selectedStoreId,
    onSelectStore,
    height = 520,
}: {
    stores: MapStoreItem[];
    selectedStoreId: string | null;
    onSelectStore: (id: string | null) => void;
    height?: number;
}) {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const [size, setSize] = useState({ width: 720, height });
    const [center, setCenter] = useState(DEFAULT_CENTER);
    const [zoom, setZoom] = useState(DEFAULT_ZOOM);
    const dragRef = useRef<{
        startX: number;
        startY: number;
        startWorldX: number;
        startWorldY: number;
        moved: boolean;
    } | null>(null);

    // Resolve coordinates for every store (exact lat/lng or wilaya fallback with gentle spiral jitter)
    const positionedStores = useMemo(() => {
        const wilayaCounts = new Map<string, number>();

        return stores.map((store) => {
            const parsedLat =
                store.latitude !== null && store.latitude !== undefined
                    ? Number(store.latitude)
                    : Number.NaN;
            const parsedLng =
                store.longitude !== null && store.longitude !== undefined
                    ? Number(store.longitude)
                    : Number.NaN;

            if (Number.isFinite(parsedLat) && Number.isFinite(parsedLng)) {
                return {
                    ...store,
                    lat: parsedLat,
                    lng: parsedLng,
                    isApproximate: false,
                };
            }

            const base = wilayaCoords(store.wilaya_code);
            const idx = wilayaCounts.get(store.wilaya_code) ?? 0;
            wilayaCounts.set(store.wilaya_code, idx + 1);

            const angle = idx * 2.39996; // golden angle
            const radius = idx === 0 ? 0 : 0.045 * Math.sqrt(idx);

            return {
                ...store,
                lat: base.lat + Math.sin(angle) * radius,
                lng: base.lng + Math.cos(angle) * radius,
                isApproximate: true,
            };
        });
    }, [stores]);

    const selectedStore = useMemo(
        () => positionedStores.find((s) => s.id === selectedStoreId) ?? null,
        [positionedStores, selectedStoreId],
    );

    // Measure container width/height responsively
    useEffect(() => {
        const el = containerRef.current;
        if (!el) {
            return;
        }

        const updateSize = () => {
            setSize({
                width: el.clientWidth || 720,
                height: el.clientHeight || height,
            });
        };

        updateSize();
        const observer = new ResizeObserver(updateSize);
        observer.observe(el);

        return () => observer.disconnect();
    }, [height]);

    // Pan smoothly to selected store when changed externally
    useEffect(() => {
        if (!selectedStore) {
            return;
        }
        setCenter({ lat: selectedStore.lat, lng: selectedStore.lng });
        setZoom((z) => (z < 9 ? 10 : z));
    }, [selectedStore?.id]);

    // Fit map when filtered store list changes
    function resetView() {
        if (positionedStores.length === 1) {
            setCenter({
                lat: positionedStores[0].lat,
                lng: positionedStores[0].lng,
            });
            setZoom(10);
            return;
        }
        setCenter(DEFAULT_CENTER);
        setZoom(DEFAULT_ZOOM);
    }

    const centerWorld = latLngToWorld(center.lat, center.lng, zoom);
    const originX = centerWorld.x - size.width / 2;
    const originY = centerWorld.y - size.height / 2;

    // Visible OpenStreetMap tiles
    const tiles = useMemo(() => {
        const maxTile = 2 ** zoom;
        const startTileX = Math.floor(originX / TILE_SIZE);
        const endTileX = Math.floor((originX + size.width) / TILE_SIZE);
        const startTileY = Math.floor(originY / TILE_SIZE);
        const endTileY = Math.floor((originY + size.height) / TILE_SIZE);

        const list: Array<{
            key: string;
            src: string;
            left: number;
            top: number;
        }> = [];

        for (let tx = startTileX; tx <= endTileX; tx++) {
            for (let ty = startTileY; ty <= endTileY; ty++) {
                if (ty < 0 || ty >= maxTile) {
                    continue;
                }
                const wrappedX = ((tx % maxTile) + maxTile) % maxTile;
                list.push({
                    key: `${zoom}-${tx}-${ty}`,
                    src: `https://tile.openstreetmap.org/${zoom}/${wrappedX}/${ty}.png`,
                    left: tx * TILE_SIZE - originX,
                    top: ty * TILE_SIZE - originY,
                });
            }
        }

        return list;
    }, [originX, originY, size.height, size.width, zoom]);

    function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
        if ((e.target as HTMLElement).closest('button, a')) {
            return;
        }
        e.currentTarget.setPointerCapture(e.pointerId);
        dragRef.current = {
            startX: e.clientX,
            startY: e.clientY,
            startWorldX: centerWorld.x,
            startWorldY: centerWorld.y,
            moved: false,
        };
    }

    function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
        if (!dragRef.current) {
            return;
        }
        const dx = e.clientX - dragRef.current.startX;
        const dy = e.clientY - dragRef.current.startY;
        if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
            dragRef.current.moved = true;
        }
        const nextCenter = worldToLatLng(
            dragRef.current.startWorldX - dx,
            dragRef.current.startWorldY - dy,
            zoom,
        );
        setCenter({
            lat: Math.max(-75, Math.min(75, nextCenter.lat)),
            lng: nextCenter.lng,
        });
    }

    function handlePointerUp() {
        dragRef.current = null;
    }

    return (
        <div
            ref={containerRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            style={{ height }}
            className="relative w-full cursor-grab overflow-hidden border border-border bg-secondary/40 select-none active:cursor-grabbing"
        >
            {/* Map Tile Layer */}
            <div className="pointer-events-none absolute inset-0 dark:brightness-75 dark:contrast-110 dark:invert">
                {tiles.map((tile) => (
                    <img
                        key={tile.key}
                        src={tile.src}
                        alt=""
                        draggable={false}
                        style={{
                            position: 'absolute',
                            left: Math.round(tile.left),
                            top: Math.round(tile.top),
                            width: TILE_SIZE,
                            height: TILE_SIZE,
                        }}
                        className="max-w-none"
                    />
                ))}
            </div>

            {/* Store Pins Layer */}
            <div className="pointer-events-none absolute inset-0">
                {positionedStores.map((store) => {
                    const pt = latLngToWorld(store.lat, store.lng, zoom);
                    const left = pt.x - originX;
                    const top = pt.y - originY;

                    if (
                        left < -40 ||
                        left > size.width + 40 ||
                        top < -40 ||
                        top > size.height + 40
                    ) {
                        return null;
                    }

                    const isSelected = store.id === selectedStoreId;

                    return (
                        <button
                            key={store.id}
                            type="button"
                            onClick={(e) => {
                                e.stopPropagation();
                                onSelectStore(store.id);
                            }}
                            style={{ left, top }}
                            className={`pointer-events-auto absolute -translate-x-1/2 -translate-y-full transition-transform ${
                                isSelected
                                    ? 'z-20 scale-110'
                                    : 'z-10 hover:z-20 hover:scale-105'
                            }`}
                            title={`${store.name} (${store.wilaya_name ?? store.wilaya_code})`}
                        >
                            <div
                                className={`flex items-center gap-1 border px-2 py-1 text-[11px] font-semibold whitespace-nowrap shadow-md ${
                                    isSelected
                                        ? 'border-foreground bg-primary text-primary-foreground'
                                        : 'border-border bg-card/95 text-foreground hover:border-primary'
                                }`}
                            >
                                <MapPin className="size-3 shrink-0" />
                                <span className="max-w-[120px] truncate">
                                    {store.name}
                                </span>
                            </div>
                            <div
                                className={`mx-auto h-2 w-0.5 ${
                                    isSelected ? 'bg-foreground' : 'bg-primary'
                                }`}
                            />
                        </button>
                    );
                })}
            </div>

            {/* Top-Right Zoom & Reset Controls */}
            <div className="absolute top-3 right-3 z-30 flex flex-col border border-border bg-card shadow-sm">
                <button
                    type="button"
                    onClick={() => setZoom((z) => Math.min(MAX_ZOOM, z + 1))}
                    className="flex size-8 items-center justify-center border-b border-border text-foreground hover:bg-secondary"
                    aria-label="Zoom avant"
                    title="Zoom avant"
                >
                    <Plus className="size-4" />
                </button>
                <button
                    type="button"
                    onClick={() => setZoom((z) => Math.max(MIN_ZOOM, z - 1))}
                    className="flex size-8 items-center justify-center border-b border-border text-foreground hover:bg-secondary"
                    aria-label="Zoom arrière"
                    title="Zoom arrière"
                >
                    <Minus className="size-4" />
                </button>
                <button
                    type="button"
                    onClick={resetView}
                    className="flex size-8 items-center justify-center text-foreground hover:bg-secondary"
                    aria-label="Recentrer sur l'Algérie"
                    title="Recentrer sur l'Algérie"
                >
                    <LocateFixed className="size-4" />
                </button>
            </div>

            {/* Top-Left Store Count Pill */}
            <div className="absolute top-3 left-3 z-30 border border-border bg-card/95 px-3 py-1.5 text-xs font-semibold shadow-sm backdrop-blur-sm">
                <span className="tabular-nums">{stores.length}</span> bijoutier
                {stores.length > 1 ? 's' : ''} sur la carte
            </div>

            {/* Selected Store Floating Card */}
            {selectedStore && (
                <div className="absolute right-3 bottom-3 left-3 z-30 border border-border bg-card/95 p-4 shadow-lg backdrop-blur-sm sm:right-auto sm:w-88">
                    <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                            <div className="flex items-center gap-1.5 font-semibold">
                                <ShieldCheck className="size-4 shrink-0 text-primary" />
                                <span className="truncate">
                                    {selectedStore.name}
                                </span>
                            </div>
                            <div className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                                <MapPin className="size-3 shrink-0" />
                                <span className="truncate">
                                    {selectedStore.wilaya_code} -{' '}
                                    {selectedStore.wilaya_name}
                                    {selectedStore.address
                                        ? ` · ${selectedStore.address}`
                                        : ''}
                                </span>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={() => onSelectStore(null)}
                            className="p-1 text-muted-foreground hover:text-foreground"
                            aria-label="Fermer"
                        >
                            <X className="size-4" />
                        </button>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-muted-foreground tabular-nums">
                        <span>{selectedStore.gold_prices_count} tarifs or</span>
                        <span>·</span>
                        <span>{selectedStore.products_count} bijoux</span>
                        {selectedStore.starting_price_18k && (
                            <>
                                <span>·</span>
                                <span className="font-semibold text-primary">
                                    18k :{' '}
                                    {formatDzd(
                                        selectedStore.starting_price_18k,
                                    )}
                                    /g
                                </span>
                            </>
                        )}
                    </div>

                    <div className="mt-3 flex items-center gap-2">
                        <Button
                            size="sm"
                            asChild
                            className="flex-1 rounded-none bg-primary text-primary-foreground hover:bg-[#A68538]"
                        >
                            <Link href={`/stores/${selectedStore.slug}`}>
                                Voir la boutique
                                <ExternalLink data-icon="inline-end" />
                            </Link>
                        </Button>
                        {selectedStore.phone && (
                            <Button
                                size="sm"
                                variant="outline"
                                asChild
                                className="rounded-none"
                            >
                                <a href={`tel:${selectedStore.phone}`}>
                                    <Phone className="size-3.5" />
                                </a>
                            </Button>
                        )}
                    </div>
                </div>
            )}

            {/* OSM Attribution */}
            <div className="pointer-events-auto absolute right-2 bottom-1 z-20 bg-card/80 px-1.5 py-0.5 text-[10px] text-muted-foreground">
                © OpenStreetMap
            </div>
        </div>
    );
}
