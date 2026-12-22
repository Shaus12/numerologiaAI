import React from 'react';
import Svg, { Circle, G, Line, Path, Rect } from 'react-native-svg';

type Props = { width: number; height: number };

/**
 * Classical tarot back: deep field, interlaced lattice, and corner rosettes
 * (Marseilles / esoteric deck mood — not generic “AI sparkles”).
 */
export function TarotCardBackArt({ width, height }: Props) {
    const w = width;
    const h = height;
    const pad = Math.min(w, h) * 0.08;
    const gold = 'rgba(212, 175, 55, 0.92)';
    const goldDim = 'rgba(180, 150, 80, 0.45)';
    const cx = w / 2;
    const cy = h / 2;

    return (
        <Svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
            <Rect
                x={1}
                y={1}
                width={w - 2}
                height={h - 2}
                rx={10}
                fill="#12081c"
                stroke={gold}
                strokeWidth={1.2}
            />
            <Rect
                x={pad + 2}
                y={pad + 2}
                width={w - 2 * pad - 4}
                height={h - 2 * pad - 4}
                rx={6}
                fill="none"
                stroke={goldDim}
                strokeWidth={0.8}
            />
            {/* Interlaced vesica / lattice — center knot */}
            <G opacity={0.88}>
                <Circle cx={cx} cy={cy} r={Math.min(w, h) * 0.14} fill="none" stroke={gold} strokeWidth={0.9} />
                <Circle cx={cx - (w * 0.1)} cy={cy} r={Math.min(w, h) * 0.12} fill="none" stroke={goldDim} strokeWidth={0.7} />
                <Circle cx={cx + w * 0.1} cy={cy} r={Math.min(w, h) * 0.12} fill="none" stroke={goldDim} strokeWidth={0.7} />
                <Path
                    d={`M ${cx} ${pad + 6} L ${cx} ${h - pad - 6} M ${pad + 6} ${cy} L ${w - pad - 6} ${cy}`}
                    stroke={gold}
                    strokeWidth={0.55}
                    opacity={0.5}
                />
            </G>
            {/* Corner rosettes */}
            {[0, 1, 2, 3].map((q) => {
                const ang = (q * Math.PI) / 2 - Math.PI / 4;
                const rx = pad + 5 + Math.cos(ang) * (w * 0.32);
                const ry = pad + 5 + Math.sin(ang) * (h * 0.36);
                return (
                    <G key={q}>
                        <Circle cx={rx} cy={ry} r={2.2} fill={gold} opacity={0.7} />
                        {[0, 60, 120, 180, 240, 300].map((deg) => {
                            const r = (deg * Math.PI) / 180;
                            return (
                                <Line
                                    key={deg}
                                    x1={rx}
                                    y1={ry}
                                    x2={rx + Math.cos(r) * 4.5}
                                    y2={ry + Math.sin(r) * 4.5}
                                    stroke={goldDim}
                                    strokeWidth={0.6}
                                />
                            );
                        })}
                    </G>
                );
            })}
            {/* Inner diamond hatch */}
            <Path
                d={`M ${cx} ${cy - h * 0.2} L ${cx + w * 0.18} ${cy} L ${cx} ${cy + h * 0.2} L ${cx - w * 0.18} ${cy} Z`}
                fill="none"
                stroke={goldDim}
                strokeWidth={0.65}
                opacity={0.6}
            />
        </Svg>
    );
}
