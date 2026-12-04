import { useEffect, useRef, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

export default function ScrollReveal({
    children,
    className,
    variant = 'section',
}: {
    children: ReactNode;
    className?: string;
    variant?: 'section' | 'card';
}) {
    const ref = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        const el = ref.current;
        if (!el || typeof window === 'undefined') {
            return;
        }

        const supportsViewTimeline =
            typeof CSS !== 'undefined' &&
            typeof CSS.supports === 'function' &&
            CSS.supports(
                '(animation-timeline: view()) and (animation-range: entry)',
            );

        const allowsMotion = window.matchMedia(
            '(prefers-reduced-motion: no-preference)',
        ).matches;

        if (supportsViewTimeline || !allowsMotion) {
            return;
        }

        const rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight * 0.92) {
            el.dataset.scrollFallback = 'visible';
            return;
        }

        el.dataset.scrollFallback = 'hidden';

        const observer = new IntersectionObserver(
            (entries) => {
                for (const entry of entries) {
                    if (entry.isIntersecting) {
                        el.dataset.scrollFallback = 'visible';
                        observer.unobserve(el);
                    }
                }
            },
            { threshold: 0.12 },
        );

        observer.observe(el);

        return () => observer.disconnect();
    }, []);

    return (
        <div
            ref={ref}
            className={cn(
                variant === 'card' ? 'scroll-reveal-card' : 'scroll-reveal',
                className,
            )}
        >
            {children}
        </div>
    );
}
