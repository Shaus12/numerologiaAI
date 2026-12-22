import React from 'react';
import Svg, { Circle, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { romanNumeralForMajorArcana } from '../../utils/cosmicHeroBadges';

type Props = {
    cardName: string;
    size: number;
};

const gold = '#c9a86c';
const goldB = '#d4af37';
const ink = 'rgba(8,4,16,0.95)';
const muted = 'rgba(180, 160, 200, 0.35)';
const goldDim = 'rgba(180, 150, 80, 0.45)';

function OrnateDefault({ cardName, size }: { cardName: string; size: number }) {
    const c = size / 2;
    const r = size * 0.32;
    const roman = romanNumeralForMajorArcana(cardName);
    return (
        <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
            {/* Parchment field */}
            <RectOvalFrame size={size} />
            {/* Night sky: crescent + stars */}
            <Path
                d={`M ${c - r * 0.35} ${c - r * 0.55} A ${r * 0.2} ${r * 0.2} 0 0 1 ${c - r * 0.1} ${c - r * 0.5}`}
                fill="none"
                stroke={goldB}
                strokeWidth={size * 0.02}
                strokeLinecap="round"
            />
            {[
                [c - r * 0.45, c - r * 0.62],
                [c - r * 0.15, c - r * 0.68],
                [c + r * 0.2, c - r * 0.6],
                [c + r * 0.4, c - r * 0.7],
            ].map(([x, y], i) => (
                <Circle key={i} cx={x} cy={y} r={size * 0.012} fill="rgba(244,228,180,0.45)" />
            ))}
            {/* Upright pillars (cathedral / mystery) */}
            <Path
                d={`M ${c - r * 0.5} ${c - r * 0.1} L ${c - r * 0.45} ${c + r * 0.5} M ${c + r * 0.5} ${c - r * 0.1} L ${c + r * 0.45} ${c + r * 0.5}`}
                fill="none"
                stroke={gold}
                strokeWidth={size * 0.018}
                strokeLinecap="round"
                opacity={0.75}
            />
            <Path
                d={`M ${c - r * 0.52} ${c - r * 0.12} L ${c - r * 0.4} ${c - r * 0.2} M ${c + r * 0.52} ${c - r * 0.12} L ${c + r * 0.4} ${c - r * 0.2}`}
                fill="none"
                stroke={muted}
                strokeWidth={size * 0.012}
            />
            {/* Roman numeral — anchor of “real” deck id */}
            <SvgText
                x={c}
                y={c + r * 0.75}
                fill={goldB}
                fontSize={size * 0.19}
                fontWeight="700"
                textAnchor="middle"
            >
                {roman}
            </SvgText>
        </Svg>
    );
}

function RectOvalFrame({ size }: { size: number }) {
    const c = size / 2;
    const r = size * 0.4;
    return (
        <G opacity={0.9}>
            <Path
                d={`M ${c - r} ${c - r * 0.95} L ${c + r} ${c - r * 0.95} L ${c + r * 0.9} ${c + r} L ${c - r * 0.9} ${c + r} Z`}
                fill="rgba(20, 14, 38, 0.92)"
                stroke={goldB}
                strokeWidth={size * 0.02}
            />
        </G>
    );
}

/** Minimal vector motif per Major Arcana name (deterministic from hero draw). */
export function TarotMajorArcanaMiniArt({ cardName, size }: Props) {
    const n = cardName.trim().toLowerCase();
    const c = size / 2;
    const r = size * 0.32;

    if (n.includes('high priestess') || (n.includes('priestess') && !n.includes('empress'))) {
        return (
            <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
                <RectOvalFrame size={size} />
                <Path
                    d={`M ${c - r * 0.2} ${c - r * 0.5} L ${c - r * 0.2} ${c + r * 0.45} M ${c + r * 0.2} ${c - r * 0.5} L ${c + r * 0.2} ${c + r * 0.45}`}
                    stroke={goldB}
                    strokeWidth={size * 0.025}
                />
                <Path
                    d={`M ${c - r * 0.5} ${c} Q ${c} ${c - r * 0.2} ${c + r * 0.5} ${c}`}
                    fill="none"
                    stroke={muted}
                    strokeWidth={size * 0.02}
                />
                <Circle cx={c} cy={c - r * 0.55} r={size * 0.04} fill="#6b5b8c" />
            </Svg>
        );
    }

    if (n.includes('magician')) {
        return (
            <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
                <RectOvalFrame size={size} />
                <Path
                    d={`M ${c} ${c - r * 0.6} C ${c + r * 0.2} ${c - r * 0.4} ${c - r * 0.2} ${c - r * 0.2} ${c} ${c - r * 0.35} C ${c + r * 0.15} ${c - r * 0.25} ${c} ${c - r * 0.1} ${c} ${c}`}
                    fill="none"
                    stroke={goldB}
                    strokeWidth={size * 0.018}
                />
                <Path
                    d={`M ${c} ${c - r * 0.25} L ${c} ${c + r * 0.55} M ${c} ${c + r * 0.15} L ${c - r * 0.35} ${c + r * 0.45} M ${c} ${c + r * 0.15} L ${c + r * 0.35} ${c + r * 0.45}`}
                    fill="none"
                    stroke={goldB}
                    strokeWidth={size * 0.022}
                    strokeLinecap="round"
                />
            </Svg>
        );
    }

    if (n.includes('empress')) {
        return (
            <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
                <RectOvalFrame size={size} />
                <Path
                    d={`M ${c} ${c + r * 0.2} C ${c - r * 0.45} ${c} ${c - r * 0.3} ${c - r * 0.3} ${c} ${c - r * 0.45} C ${c + r * 0.3} ${c - r * 0.3} ${c + r * 0.45} ${c} ${c} ${c + r * 0.2} Z`}
                    fill="rgba(201, 120, 140, 0.3)"
                    stroke={goldB}
                    strokeWidth={size * 0.02}
                />
                <Path
                    d={`M ${c - r * 0.1} ${c - r * 0.5} L ${c} ${c - r * 0.7} L ${c + r * 0.1} ${c - r * 0.5}`}
                    fill="none"
                    stroke={gold}
                    strokeWidth={size * 0.02}
                />
            </Svg>
        );
    }

    if (n.includes('emperor')) {
        return (
            <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
                <RectOvalFrame size={size} />
                <Rect x={c - r * 0.45} y={c - r * 0.2} width={r * 0.9} height={r * 0.5} fill="none" stroke={goldB} strokeWidth={size * 0.022} />
                <Path
                    d={`M ${c - r * 0.2} ${c - r * 0.2} L ${c - r * 0.1} ${c - r * 0.5} L ${c + r * 0.1} ${c - r * 0.5} L ${c + r * 0.2} ${c - r * 0.2}`}
                    fill="none"
                    stroke={goldB}
                    strokeWidth={size * 0.02}
                />
            </Svg>
        );
    }

    if (n.includes('hierophant')) {
        return (
            <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
                <RectOvalFrame size={size} />
                <Path
                    d={`M ${c} ${c - r * 0.5} L ${c - r * 0.2} ${c} L ${c} ${c + r * 0.45} L ${c + r * 0.2} ${c} Z`}
                    fill="none"
                    stroke={goldB}
                    strokeWidth={size * 0.02}
                />
                <Path
                    d={`M ${c} ${c - r * 0.35} L ${c} ${c + r * 0.25}`}
                    fill="none"
                    stroke={gold}
                    strokeWidth={size * 0.03}
                />
            </Svg>
        );
    }

    if (n.includes('chariot')) {
        return (
            <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
                <RectOvalFrame size={size} />
                <Circle cx={c - r * 0.3} cy={c + r * 0.15} r={r * 0.18} fill="none" stroke={goldB} strokeWidth={size * 0.02} />
                <Circle cx={c + r * 0.3} cy={c + r * 0.15} r={r * 0.18} fill="none" stroke={goldB} strokeWidth={size * 0.02} />
                <Path
                    d={`M ${c - r * 0.35} ${c - r * 0.35} L ${c + r * 0.35} ${c - r * 0.35} M ${c} ${c - r * 0.4} L ${c} ${c - r * 0.1}`}
                    fill="none"
                    stroke={goldB}
                    strokeWidth={size * 0.018}
                />
            </Svg>
        );
    }

    if (n.includes('strength')) {
        return (
            <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
                <RectOvalFrame size={size} />
                <Path
                    d={`M ${c} ${c - r * 0.1} C ${c - r * 0.55} ${c - r * 0.45} ${c - r * 0.4} ${c + r * 0.2} ${c} ${c + r * 0.35} C ${c + r * 0.4} ${c + r * 0.2} ${c + r * 0.55} ${c - r * 0.45} ${c} ${c - r * 0.1} Z`}
                    fill="none"
                    stroke={goldB}
                    strokeWidth={size * 0.02}
                />
                <Circle cx={c} cy={c - r * 0.1} r={r * 0.12} fill="rgba(212,175,55,0.2)" />
            </Svg>
        );
    }

    if (n.includes('hermit')) {
        return (
            <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
                <RectOvalFrame size={size} />
                <Path
                    d={`M ${c + r * 0.1} ${c - r * 0.4} L ${c + r * 0.05} ${c + r * 0.45} M ${c - r * 0.1} ${c} L ${c + r * 0.1} ${c - r * 0.1}`}
                    fill="none"
                    stroke={goldB}
                    strokeWidth={size * 0.022}
                    strokeLinecap="round"
                />
                <Circle cx={c} cy={c - r * 0.55} r={size * 0.04} fill="#e8c547" opacity={0.85} />
            </Svg>
        );
    }

    if (n.includes('justice')) {
        return (
            <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
                <RectOvalFrame size={size} />
                <Path
                    d={`M ${c - r * 0.1} ${c - r * 0.2} L ${c + r * 0.1} ${c - r * 0.2} M ${c} ${c} L ${c} ${c + r * 0.3}`}
                    fill="none"
                    stroke={goldB}
                    strokeWidth={size * 0.02}
                />
                <Path
                    d={`M ${c} ${c - r * 0.45} C ${c - r * 0.35} ${c - r * 0.35} ${c + r * 0.35} ${c - r * 0.35} ${c} ${c - r * 0.45} Z`}
                    fill="none"
                    stroke={goldB}
                    strokeWidth={size * 0.018}
                />
            </Svg>
        );
    }

    if (n.includes('hanged')) {
        return (
            <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
                <RectOvalFrame size={size} />
                <Path
                    d={`M ${c} ${c - r * 0.5} L ${c} ${c + r * 0.2} M ${c - r * 0.35} ${c - r * 0.15} L ${c + r * 0.35} ${c - r * 0.15} M ${c} ${c + r * 0.2} L ${c} ${c + r * 0.45} L ${c - r * 0.2} ${c + r * 0.5} M ${c} ${c + r * 0.2} L ${c + r * 0.2} ${c + r * 0.5}`}
                    fill="none"
                    stroke={goldB}
                    strokeWidth={size * 0.018}
                    strokeLinecap="round"
                />
            </Svg>
        );
    }

    if (n.includes('death')) {
        return (
            <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
                <RectOvalFrame size={size} />
                <Path
                    d={`M ${c - r * 0.45} ${c} L ${c + r * 0.45} ${c - r * 0.1}`}
                    fill="none"
                    stroke="#7a6b8a"
                    strokeWidth={size * 0.035}
                    strokeLinecap="round"
                />
                <Path
                    d={`M ${c} ${c - r * 0.35} L ${c} ${c + r * 0.45}`}
                    fill="none"
                    stroke={goldB}
                    strokeWidth={size * 0.025}
                />
                <Circle cx={c} cy={c + r * 0.1} r={r * 0.15} fill="rgba(180,200,200,0.2)" stroke={gold} strokeWidth={size * 0.012} />
            </Svg>
        );
    }

    if (n.includes('temperance')) {
        return (
            <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
                <RectOvalFrame size={size} />
                <Path
                    d={`M ${c} ${c - r * 0.45} C ${c - r * 0.15} ${c} ${c + r * 0.15} ${c} ${c} ${c + r * 0.45} Z`}
                    fill="none"
                    stroke={goldB}
                    strokeWidth={size * 0.02}
                />
                <Path
                    d={`M ${c} ${c - r * 0.35} L ${c} ${c + r * 0.35} M ${c} ${c} L ${c - r * 0.25} ${c - r * 0.15} M ${c} ${c} L ${c + r * 0.25} ${c - r * 0.15}`}
                    fill="none"
                    stroke={muted}
                    strokeWidth={size * 0.02}
                />
            </Svg>
        );
    }

    if (n.includes('devil')) {
        return (
            <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
                <RectOvalFrame size={size} />
                <Path
                    d={`M ${c} ${c - r * 0.45} C ${c - r * 0.35} ${c - r * 0.2} ${c - r * 0.35} ${c + r * 0.15} ${c} ${c + r * 0.35} C ${c + r * 0.35} ${c + r * 0.15} ${c + r * 0.35} ${c - r * 0.2} ${c} ${c - r * 0.45} Z`}
                    fill="none"
                    stroke={goldB}
                    strokeWidth={size * 0.02}
                />
                <Path
                    d={`M ${c - r * 0.15} ${c - r * 0.1} L ${c - r * 0.25} ${c + r * 0.1} M ${c + r * 0.15} ${c - r * 0.1} L ${c + r * 0.25} ${c + r * 0.1}`}
                    fill="none"
                    stroke={gold}
                    strokeWidth={size * 0.02}
                />
            </Svg>
        );
    }

    if (n.includes('judgement') || n.includes('judgment')) {
        return (
            <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
                <RectOvalFrame size={size} />
                <Path
                    d={`M ${c - r * 0.45} ${c} Q ${c} ${c - r * 0.4} ${c + r * 0.45} ${c}`}
                    fill="none"
                    stroke={goldB}
                    strokeWidth={size * 0.03}
                />
                <Path
                    d={`M ${c} ${c - r * 0.1} L ${c} ${c - r * 0.4}`}
                    stroke={goldB}
                    strokeWidth={size * 0.025}
                />
            </Svg>
        );
    }

    if (n.includes('wheel')) {
        return (
            <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
                <Circle cx={c} cy={c} r={r * 1.05} fill="none" stroke={goldB} strokeWidth={size * 0.04} opacity={0.95} />
                <Circle cx={c} cy={c} r={r * 0.45} fill="rgba(212,175,55,0.15)" stroke={goldB} strokeWidth={size * 0.025} />
                {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
                    const rad = (deg * Math.PI) / 180;
                    const x2 = c + Math.cos(rad) * r * 0.92;
                    const y2 = c + Math.sin(rad) * r * 0.92;
                    return (
                        <Line
                            key={deg}
                            x1={c}
                            y1={c}
                            x2={x2}
                            y2={y2}
                            stroke={gold}
                            strokeWidth={size * 0.03}
                            strokeLinecap="round"
                            opacity={0.85}
                        />
                    );
                })}
            </Svg>
        );
    }

    if (n.includes('sun') && !n.includes('moon')) {
        const rays = 10;
        return (
            <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
                <RectOvalFrame size={size} />
                <Circle cx={c} cy={c} r={r * 0.4} fill="#c9a227" opacity={0.85} />
                {Array.from({ length: rays }, (_, i) => {
                    const deg = (i * 360) / rays;
                    const rad = (deg * Math.PI) / 180;
                    const x1 = c + Math.cos(rad) * r * 0.48;
                    const y1 = c + Math.sin(rad) * r * 0.48;
                    const x2 = c + Math.cos(rad) * r * 0.85;
                    const y2 = c + Math.sin(rad) * r * 0.85;
                    return <Line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={goldB} strokeWidth={size * 0.028} strokeLinecap="round" />;
                })}
            </Svg>
        );
    }

    if (n.includes('moon')) {
        return (
            <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
                <RectOvalFrame size={size} />
                <Circle cx={c - size * 0.04} cy={c} r={r * 0.78} fill="#6b5a8a" opacity={0.9} />
                <Circle cx={c + size * 0.06} cy={c} r={r * 0.7} fill={ink} />
            </Svg>
        );
    }

    if (n.includes('star') && !n.includes('hierophant')) {
        const buildStarPath = (cx: number, cy: number, R: number) => {
            const pts: string[] = [];
            for (let i = 0; i < 10; i++) {
                const rad = ((i * 36 - 90) * Math.PI) / 180;
                const dist = i % 2 === 0 ? R : R * 0.42;
                pts.push(`${cx + Math.cos(rad) * dist},${cy + Math.sin(rad) * dist}`);
            }
            return `M ${pts.join(' L ')} Z`;
        };
        return (
            <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
                <RectOvalFrame size={size} />
                <Path
                    d={buildStarPath(c, c, r * 0.7)}
                    fill="none"
                    stroke={goldB}
                    strokeWidth={size * 0.03}
                    strokeLinejoin="round"
                />
                <Circle cx={c} cy={c + r * 0.35} r={size * 0.04} fill="#3d5a7a" opacity={0.8} />
            </Svg>
        );
    }

    if (n.includes('tower')) {
        return (
            <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
                <RectOvalFrame size={size} />
                <Path
                    d={`M ${c - r * 0.28} ${c + r * 0.7} L ${c - r * 0.12} ${c - r * 0.55} L ${c + r * 0.12} ${c - r * 0.55} L ${c + r * 0.28} ${c + r * 0.7} Z`}
                    fill="rgba(100, 90, 120, 0.2)"
                    stroke={goldB}
                    strokeWidth={size * 0.03}
                />
                <Path
                    d={`M ${c - r * 0.38} ${c - r * 0.1} L ${c} ${c - r * 0.7} L ${c + r * 0.38} ${c - r * 0.1}`}
                    fill="none"
                    stroke="#c47a2c"
                    strokeWidth={size * 0.035}
                    strokeLinecap="round"
                />
            </Svg>
        );
    }

    if (n.includes('heart') || n.includes('lover')) {
        return (
            <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
                <RectOvalFrame size={size} />
                <Path
                    d={`M ${c} ${c + r * 0.3} C ${c - r} ${c - r * 0.1} ${c - r * 0.9} ${c - r * 0.7} ${c} ${c - r * 0.35} C ${c + r * 0.9} ${c - r * 0.7} ${c + r} ${c - r * 0.1} ${c} ${c + r * 0.3} Z`}
                    fill="rgba(160, 60, 90, 0.3)"
                    stroke={goldB}
                    strokeWidth={size * 0.025}
                />
            </Svg>
        );
    }

    if (n.includes('world') || n.includes('universe')) {
        return (
            <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
                <RectOvalFrame size={size} />
                <Circle cx={c} cy={c} r={r * 0.8} fill="none" stroke={goldB} strokeWidth={size * 0.03} />
                <Path
                    d={`M ${c - r * 0.7} ${c} Q ${c} ${c - r * 0.28} ${c + r * 0.7} ${c}`}
                    fill="none"
                    stroke={muted}
                    strokeWidth={size * 0.02}
                />
                <Path
                    d={`M ${c - r * 0.7} ${c} Q ${c} ${c + r * 0.28} ${c + r * 0.7} ${c}`}
                    fill="none"
                    stroke={muted}
                    strokeWidth={size * 0.02}
                />
            </Svg>
        );
    }

    if (n.includes('fool')) {
        return (
            <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
                <RectOvalFrame size={size} />
                <Circle cx={c} cy={c - r * 0.1} r={size * 0.09} fill="#e8cda8" opacity={0.95} />
                <Path
                    d={`M ${c} ${c + r * 0.02} L ${c - r * 0.12} ${c + r * 0.75} M ${c} ${c + r * 0.15} L ${c - r * 0.4} ${c + r * 0.5} M ${c} ${c + r * 0.15} L ${c + r * 0.4} ${c + r * 0.5}`}
                    fill="none"
                    stroke={goldB}
                    strokeWidth={size * 0.03}
                    strokeLinecap="round"
                />
                <Path d={`M ${c - r * 0.55} ${c + r * 0.55} Q ${c} ${c + r * 0.75} ${c + r * 0.55} ${c + r * 0.55}`} fill="none" stroke={goldDim} strokeWidth={size * 0.02} />
            </Svg>
        );
    }

    return <OrnateDefault cardName={cardName} size={size} />;
}
