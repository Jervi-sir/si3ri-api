import {
    AreaSeries,
    CandlestickSeries,
    ColorType,
    createChart,
    LineStyle,
    type IChartApi,
    type IPriceLine,
    type ISeriesApi,
    type UTCTimestamp,
} from 'lightweight-charts';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { useAppearance } from '@/hooks/use-appearance';
import { formatDzd, formatUsd } from '@/lib/gold-math';

export interface ChartPoint {
    time: number;
    value: number;
    open?: number;
    high?: number;
    low?: number;
    close?: number;
}

export default function GoldPriceChart({
    points,
    currency = 'USD',
    height = 340,
    allowCandles = true,
    showHighLowLines = true,
    emptyMessage = 'Pas encore assez de points sur cet intervalle.',
    hasMoreHistory = false,
    onLoadMoreHistory,
    resetKey,
}: {
    points: ChartPoint[];
    currency?: 'USD' | 'DZD';
    height?: number;
    allowCandles?: boolean;
    showHighLowLines?: boolean;
    emptyMessage?: string;
    hasMoreHistory?: boolean;
    onLoadMoreHistory?: () => void;
    resetKey?: string;
}) {
    const [chartMode, setChartMode] = useState<'area' | 'candles'>('area');
    const [hovered, setHovered] = useState<{
        value: number;
        time: number;
    } | null>(null);
    const containerRef = useRef<HTMLDivElement | null>(null);
    const chartRef = useRef<IChartApi | null>(null);
    const seriesRef = useRef<ISeriesApi<'Area' | 'Candlestick'> | null>(null);
    const priceLinesRef = useRef<IPriceLine[]>([]);
    const didFitRef = useRef<boolean>(false);
    const hasMoreRef = useRef<boolean>(hasMoreHistory);
    const onLoadMoreRef = useRef(onLoadMoreHistory);
    const { resolvedAppearance } = useAppearance();

    hasMoreRef.current = hasMoreHistory;
    onLoadMoreRef.current = onLoadMoreHistory;

    const useCandles = useMemo(
        () =>
            allowCandles &&
            chartMode === 'candles' &&
            points.every(
                (p) =>
                    p.open !== undefined &&
                    p.high !== undefined &&
                    p.low !== undefined &&
                    p.close !== undefined,
            ),
        [allowCandles, chartMode, points],
    );

    const stats = useMemo(() => {
        if (points.length === 0) {
            return null;
        }
        const first = points[0].open ?? points[0].value;
        const last =
            points[points.length - 1].close ?? points[points.length - 1].value;
        const high = Math.max(...points.map((p) => p.high ?? p.value));
        const low = Math.min(...points.map((p) => p.low ?? p.value));
        const changePct = first > 0 ? ((last - first) / first) * 100 : 0;

        return { first, last, high, low, changePct };
    }, [points]);

    const formatPrice = (val: number) =>
        currency === 'DZD' ? formatDzd(val) : formatUsd(val, 2);

    // Reset initial fit when switching interval/dataset
    useEffect(() => {
        didFitRef.current = false;
    }, [resetKey]);

    // Create chart instance only when layout/mode/theme changes
    useEffect(() => {
        const el = containerRef.current;
        if (!el) {
            return;
        }

        const isDark = resolvedAppearance === 'dark';

        const chart = createChart(el, {
            height,
            layout: {
                background: {
                    type: ColorType.Solid,
                    color: isDark ? '#18181B' : '#FFFFFF',
                },
                textColor: isDark ? '#FAF9F6' : '#18181B',
            },
            grid: {
                vertLines: { color: isDark ? '#27272A' : '#F0EEE9' },
                horzLines: { color: isDark ? '#27272A' : '#F0EEE9' },
            },
            rightPriceScale: {
                borderColor: isDark ? '#27272A' : '#E7E5E0',
            },
            timeScale: {
                borderColor: isDark ? '#27272A' : '#E7E5E0',
                timeVisible: true,
            },
        });

        const series = useCandles
            ? chart.addSeries(CandlestickSeries, {
                  upColor: '#15803D',
                  downColor: '#DC2626',
                  borderVisible: false,
                  wickUpColor: '#15803D',
                  wickDownColor: '#DC2626',
              })
            : chart.addSeries(AreaSeries, {
                  lineColor: '#B89545',
                  topColor: 'rgba(184, 149, 69, 0.25)',
                  bottomColor: 'rgba(184, 149, 69, 0.02)',
                  lineWidth: 2,
              });

        chartRef.current = chart;
        seriesRef.current = series;
        priceLinesRef.current = [];
        didFitRef.current = false;

        chart.subscribeCrosshairMove((param) => {
            if (!param.time || !param.seriesData) {
                setHovered(null);
                return;
            }
            const data = param.seriesData.get(series) as
                | { value?: number; close?: number }
                | undefined;
            const val = data?.value ?? data?.close;
            if (typeof val === 'number' && typeof param.time === 'number') {
                setHovered({ value: val, time: param.time });
            } else {
                setHovered(null);
            }
        });

        chart.timeScale().subscribeVisibleLogicalRangeChange((range) => {
            if (
                range !== null &&
                range.from < 5 &&
                hasMoreRef.current &&
                onLoadMoreRef.current
            ) {
                onLoadMoreRef.current();
            }
        });

        const handleResize = () => {
            chart.applyOptions({ width: el.clientWidth });
        };

        window.addEventListener('resize', handleResize);

        return () => {
            window.removeEventListener('resize', handleResize);
            chart.remove();
            chartRef.current = null;
            seriesRef.current = null;
            priceLinesRef.current = [];
        };
    }, [useCandles, height, resolvedAppearance]);

    // Update series data smoothly without recreating the chart
    useEffect(() => {
        const chart = chartRef.current;
        const series = seriesRef.current;
        if (!chart || !series || points.length === 0) {
            return;
        }

        if (useCandles) {
            series.setData(
                points.map((p) => ({
                    time: p.time as UTCTimestamp,
                    open: p.open ?? p.value,
                    high: p.high ?? p.value,
                    low: p.low ?? p.value,
                    close: p.close ?? p.value,
                })),
            );
        } else {
            series.setData(
                points.map((p) => ({
                    time: p.time as UTCTimestamp,
                    value: p.value,
                })),
            );
        }

        for (const line of priceLinesRef.current) {
            series.removePriceLine(line);
        }
        priceLinesRef.current = [];

        if (showHighLowLines && stats && points.length > 1) {
            priceLinesRef.current.push(
                series.createPriceLine({
                    price: stats.high,
                    color: '#15803D',
                    lineWidth: 1,
                    lineStyle: LineStyle.Dashed,
                    axisLabelVisible: true,
                    title: 'Max',
                }),
                series.createPriceLine({
                    price: stats.low,
                    color: '#DC2626',
                    lineWidth: 1,
                    lineStyle: LineStyle.Dashed,
                    axisLabelVisible: true,
                    title: 'Min',
                }),
            );
        }

        if (!didFitRef.current) {
            chart.timeScale().fitContent();
            didFitRef.current = true;
        }
    }, [points, useCandles, showHighLowLines, stats]);

    const isPositive = (stats?.changePct ?? 0) >= 0;

    return (
        <div className="flex flex-col gap-3">
            {/* Stats + Crosshair Readout + Chart Mode Toggle */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3 text-xs">
                <div className="flex flex-wrap items-center gap-4">
                    {stats && (
                        <>
                            <span
                                className={`px-2 py-0.5 font-bold tabular-nums ${
                                    isPositive
                                        ? 'bg-[#15803D]/15 text-[#15803D]'
                                        : 'bg-[#DC2626]/15 text-[#DC2626]'
                                }`}
                            >
                                {isPositive ? '+' : ''}
                                {stats.changePct.toFixed(2)} %
                            </span>
                            <span className="text-muted-foreground tabular-nums">
                                Max :{' '}
                                <strong className="text-foreground">
                                    {formatPrice(stats.high)}
                                </strong>
                            </span>
                            <span className="text-muted-foreground tabular-nums">
                                Min :{' '}
                                <strong className="text-foreground">
                                    {formatPrice(stats.low)}
                                </strong>
                            </span>
                        </>
                    )}
                    {hovered && (
                        <span className="border-l border-border pl-4 font-semibold text-primary tabular-nums">
                            {formatPrice(hovered.value)} ·{' '}
                            {new Date(hovered.time * 1000).toLocaleString(
                                'fr-FR',
                            )}
                        </span>
                    )}
                </div>

                {allowCandles && (
                    <div className="flex border border-border bg-background p-0.5">
                        <Button
                            type="button"
                            size="sm"
                            variant={chartMode === 'area' ? 'default' : 'ghost'}
                            onClick={() => setChartMode('area')}
                            className="h-7 rounded-none px-2.5 text-xs"
                        >
                            Courbe
                        </Button>
                        <Button
                            type="button"
                            size="sm"
                            variant={
                                chartMode === 'candles' ? 'default' : 'ghost'
                            }
                            onClick={() => setChartMode('candles')}
                            className="h-7 rounded-none px-2.5 text-xs"
                        >
                            Chandeliers
                        </Button>
                    </div>
                )}
            </div>

            <div className="relative w-full">
                <div
                    ref={containerRef}
                    className={`w-full ${points.length === 0 ? 'hidden' : ''}`}
                />
                {points.length === 0 && (
                    <div
                        style={{ height }}
                        className="flex items-center justify-center text-sm text-muted-foreground"
                    >
                        {emptyMessage}
                    </div>
                )}
            </div>
        </div>
    );
}
