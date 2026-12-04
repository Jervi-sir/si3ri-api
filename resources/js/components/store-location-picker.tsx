import { LocateFixed, MapPin, Minus, Plus, RotateCcw, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { wilayaCoords } from '@/lib/wilayas';

const TILE_SIZE = 256;
const MIN_ZOOM = 5;
const MAX_ZOOM = 17;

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

export default function StoreLocationPicker({
    wilayaCode,
    latitude,
    longitude,
    onChange,
    height = 320,
}: {
    wilayaCode: string;
    latitude: string;
    longitude: string;
    onChange: (coords: { latitude: string; longitude: string }) => void;
    height?: number;
}) {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const [size, setSize] = useState({ width: 640, height });
    const [locating, setLocating] = useState(false);
    const [geoError, setGeoError] = useState<string | null>(null);

    const parsedPin = useMemo(() => {
        const lat = latitude !== '' ? Number(latitude) : Number.NaN;
        const lng = longitude !== '' ? Number(longitude) : Number.NaN;
        if (Number.isFinite(lat) && Number.isFinite(lng)) {
            return { lat, lng };
        }
        return null;
    }, [latitude, longitude]);

    const initialCenter = parsedPin ?? wilayaCoords(wilayaCode);
    const [center, setCenter] = useState(initialCenter);
    const [zoom, setZoom] = useState(parsedPin ? 14 : 11);

    const dragRef = useRef<{
        startX: number;
        startY: number;
        startWorldX: number;
        startWorldY: number;
        moved: boolean;
    } | null>(null);

    useEffect(() => {
        const el = containerRef.current;
        if (!el) return;
        const updateSize = () => {
            setSize({
                width: el.clientWidth || 640,
                height: el.clientHeight || height,
            });
        };
        updateSize();
        const observer = new ResizeObserver(updateSize);
        observer.observe(el);
        return () => observer.disconnect();
    }, [height]);

    const centerWorld = latLngToWorld(center.lat, center.lng, zoom);
    const originX = centerWorld.x - size.width / 2;
    const originY = centerWorld.y - size.height / 2;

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
                if (ty < 0 || ty >= maxTile) continue;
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
        if ((e.target as HTMLElement).closest('button, a')) return;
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
        if (!dragRef.current) return;
        const dx = e.clientX - dragRef.current.startX;
        const dy = e.clientY - dragRef.current.startY;
        if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
            dragRef.current.moved = true;
        }
        if (dragRef.current.moved) {
            const next = worldToLatLng(
                dragRef.current.startWorldX - dx,
                dragRef.current.startWorldY - dy,
                zoom,
            );
            setCenter({
                lat: Math.max(-75, Math.min(75, next.lat)),
                lng: next.lng,
            });
        }
    }

    function handlePointerUp(e: React.PointerEvent<HTMLDivElement>) {
        const drag = dragRef.current;
        dragRef.current = null;

        // If user clicked without dragging, drop/move the pin at the clicked point
        if (drag && !drag.moved && containerRef.current) {
            const rect = containerRef.current.getBoundingClientRect();
            const clickX = e.clientX - rect.left;
            const clickY = e.clientY - rect.top;
            const worldX = originX + clickX;
            const worldY = originY + clickY;
            const coords = worldToLatLng(worldX, worldY, zoom);
            onChange({
                latitude: coords.lat.toFixed(6),
                longitude: coords.lng.toFixed(6),
            });
        }
    }

    function useCurrentLocation() {
        if (!navigator.geolocation) {
            setGeoError('Géolocalisation non supportée par votre navigateur.');
            return;
        }
        setLocating(true);
        setGeoError(null);
        navigator.geolocation.getCurrentPosition(
            (pos) => {
                const lat = pos.coords.latitude;
                const lng = pos.coords.longitude;
                onChange({
                    latitude: lat.toFixed(6),
                    longitude: lng.toFixed(6),
                });
                setCenter({ lat, lng });
                setZoom(15);
                setLocating(false);
            },
            () => {
                setGeoError(
                    'Position refusée. Cliquez directement sur la carte pour placer votre boutique.',
                );
                setLocating(false);
            },
            { enableHighAccuracy: true, timeout: 8000 },
        );
    }

    function centerOnWilaya() {
        const coords = wilayaCoords(wilayaCode);
        setCenter(coords);
        setZoom(12);
    }

    const pinPosition = parsedPin
        ? (() => {
              const pt = latLngToWorld(parsedPin.lat, parsedPin.lng, zoom);
              return { left: pt.x - originX, top: pt.y - originY };
          })()
        : null;

    return (
        <div className="flex flex-col gap-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-muted-foreground">
                    Cliquez sur la carte pour placer le repère exact de votre
                    bijouterie, ou utilisez votre position actuelle.
                </p>
                <div className="flex flex-wrap items-center gap-1.5">
                    <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={useCurrentLocation}
                        disabled={locating}
                        className="rounded-none"
                    >
                        <LocateFixed data-icon="inline-start" />
                        {locating ? 'Localisation…' : 'Ma position'}
                    </Button>
                    <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={centerOnWilaya}
                        className="rounded-none"
                    >
                        <RotateCcw data-icon="inline-start" />
                        Centrer wilaya
                    </Button>
                    {parsedPin && (
                        <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() =>
                                onChange({ latitude: '', longitude: '' })
                            }
                            className="rounded-none text-muted-foreground hover:text-destructive"
                        >
                            <X className="size-3.5" />
                            Effacer
                        </Button>
                    )}
                </div>
            </div>

            {geoError && <p className="text-xs text-destructive">{geoError}</p>}

            <div
                ref={containerRef}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={() => {
                    dragRef.current = null;
                }}
                style={{ height }}
                className="relative w-full cursor-crosshair overflow-hidden border border-border bg-secondary/40 select-none"
            >
                {/* Tiles */}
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

                {/* Selected Pin */}
                {pinPosition && (
                    <div
                        style={{
                            left: pinPosition.left,
                            top: pinPosition.top,
                        }}
                        className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-full"
                    >
                        <div className="flex items-center gap-1 border border-foreground bg-primary px-2.5 py-1 text-xs font-bold text-primary-foreground shadow-md">
                            <MapPin className="size-3.5" />
                            Votre bijouterie
                        </div>
                        <div className="mx-auto h-2.5 w-0.5 bg-foreground" />
                    </div>
                )}

                {/* Zoom Controls */}
                <div className="absolute top-3 right-3 z-30 flex flex-col border border-border bg-card shadow-sm">
                    <button
                        type="button"
                        onClick={() =>
                            setZoom((z) => Math.min(MAX_ZOOM, z + 1))
                        }
                        className="flex size-8 items-center justify-center border-b border-border text-foreground hover:bg-secondary"
                        aria-label="Zoom avant"
                    >
                        <Plus className="size-4" />
                    </button>
                    <button
                        type="button"
                        onClick={() =>
                            setZoom((z) => Math.max(MIN_ZOOM, z - 1))
                        }
                        className="flex size-8 items-center justify-center text-foreground hover:bg-secondary"
                        aria-label="Zoom arrière"
                    >
                        <Minus className="size-4" />
                    </button>
                </div>

                {/* Coordinates Pill */}
                <div className="absolute bottom-2 left-2 z-20 border border-border bg-card/90 px-2.5 py-1 text-[11px] font-medium tabular-nums backdrop-blur-xs">
                    {parsedPin
                        ? `GPS : ${parsedPin.lat.toFixed(6)}, ${parsedPin.lng.toFixed(6)}`
                        : 'Aucun repère exact — centre wilaya utilisé par défaut'}
                </div>

                <div className="pointer-events-none absolute right-2 bottom-1 z-20 bg-card/80 px-1.5 py-0.5 text-[10px] text-muted-foreground">
                    © OpenStreetMap
                </div>
            </div>
        </div>
    );
}
