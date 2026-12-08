import React from 'react';
import {colors, fonts} from '../theme';
import {Pt, easeInOut, lerp, seg} from './geom';

// Design-app chrome drawn over the letters: cursor, selection box with
// handles, anchor points, size tooltip, and the page handle in the corner.

export const UI_BLUE = '#2f80ed';

export type Key = {t: number; x: number; y: number};

// Cursor position from keyframes, eased between them.
export const cursorAt = (keys: Key[], t: number): Pt => {
	if (t <= keys[0].t) return [keys[0].x, keys[0].y];
	for (let i = 0; i < keys.length - 1; i++) {
		const a = keys[i];
		const b = keys[i + 1];
		if (t <= b.t) {
			const e = easeInOut(seg(t, a.t, b.t));
			return [lerp(a.x, b.x, e), lerp(a.y, b.y, e)];
		}
	}
	const last = keys[keys.length - 1];
	return [last.x, last.y];
};

export const Cursor: React.FC<{x: number; y: number; t: number; clicks: number[]; opacity?: number}> = ({x, y, t, clicks, opacity = 1}) => {
	const ripple = clicks.map((c) => t - c).find((d) => d >= 0 && d < 0.35);
	const press = clicks.some((c) => t - c >= 0 && t - c < 0.08) ? 0.9 : 1;
	return (
		<g opacity={opacity}>
			{ripple !== undefined ? (
				<circle cx={x} cy={y} r={10 + ripple * 120} fill="none" stroke={UI_BLUE} strokeWidth={3} opacity={1 - ripple / 0.35} />
			) : null}
			<g transform={`translate(${x} ${y}) scale(${1.5 * press})`}>
				<path d="M0 0 L0 30 L7.5 23 L13 35.5 L18.5 33 L13 21 L23 21 Z" fill="#111" stroke="#fff" strokeWidth={2.2} strokeLinejoin="round" />
			</g>
		</g>
	);
};

export const Selection: React.FC<{box: [number, number, number, number]; anchors?: Pt[]; opacity: number; label?: string}> = ({
	box,
	anchors = [],
	opacity,
	label,
}) => {
	if (opacity <= 0.01) return null;
	const [x0, y0, x1, y1] = box;
	const pad = 10;
	const bx0 = x0 - pad;
	const by0 = y0 - pad;
	const bx1 = x1 + pad;
	const by1 = y1 + pad;
	const handles: Pt[] = [
		[bx0, by0],
		[(bx0 + bx1) / 2, by0],
		[bx1, by0],
		[bx1, (by0 + by1) / 2],
		[bx1, by1],
		[(bx0 + bx1) / 2, by1],
		[bx0, by1],
		[bx0, (by0 + by1) / 2],
	];
	return (
		<g opacity={opacity}>
			<rect x={bx0} y={by0} width={bx1 - bx0} height={by1 - by0} fill="none" stroke={UI_BLUE} strokeWidth={2.5} />
			{anchors.map(([x, y], i) => (
				<rect key={`a${i}`} x={x - 6} y={y - 6} width={12} height={12} fill="#fff" stroke={UI_BLUE} strokeWidth={2.5} />
			))}
			{handles.map(([x, y], i) => (
				<rect key={`h${i}`} x={x - 8} y={y - 8} width={16} height={16} fill="#fff" stroke={UI_BLUE} strokeWidth={2.5} />
			))}
			{label ? (
				<g transform={`translate(${bx1 + 14} ${by1 + 10})`}>
					<rect width={label.length * 11.5 + 24} height={36} rx={8} fill="#55585f" />
					<text x={12} y={25} fontFamily={fonts.latin} fontWeight={800} fontSize={18} fill="#fff">
						{label}
					</text>
				</g>
			) : null}
		</g>
	);
};

// A dozen evenly spread anchor points on a contour.
export const anchorsOf = (pts: Pt[], count = 12): Pt[] => {
	const step = Math.max(1, Math.floor(pts.length / count));
	return pts.filter((_, i) => i % step === 0).slice(0, count);
};

export const sizeLabel = (box: [number, number, number, number]) =>
	`W: ${(box[2] - box[0]).toFixed(1)} px  H: ${(box[3] - box[1]).toFixed(1)} px`;

export const InstagramGlyph: React.FC<{size: number; color: string; fill?: string}> = ({size, color, fill}) => (
	<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2}>
		<rect x="3" y="3" width="18" height="18" rx="5.2" fill={fill ?? 'none'} stroke={fill ? 'none' : color} />
		<circle cx="12" cy="12" r="4.2" stroke={fill ? '#fff' : color} />
		<circle cx="17.3" cy="6.7" r="1.1" fill={fill ? '#fff' : color} stroke="none" />
	</svg>
);

// Page handle in the top-right corner, on every scene.
export const Handle: React.FC<{dark: boolean}> = ({dark}) => {
	const c = dark ? '#c9cbd3' : '#8d8f94';
	return (
		<div
			style={{
				position: 'absolute',
				top: 84,
				right: 56,
				display: 'flex',
				flexDirection: 'column',
				alignItems: 'flex-end',
				gap: 6,
			}}
		>
			<InstagramGlyph size={40} color={c} />
			<div style={{fontFamily: fonts.latin, fontWeight: 800, fontSize: 26, color: c, letterSpacing: '0.02em'}}>
				@al.asr<span style={{color: dark ? colors.gold : c}}>_</span>doc
			</div>
		</div>
	);
};
