import React from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {Wordmark} from '../Brand';
import {GlobeEmblem} from '../GlobeEmblem';
import {colors, fonts} from '../theme';
import cues from './cues.json';
import {
	Pt,
	WORDS,
	Word,
	align,
	bboxOf,
	bookPts,
	circlePts,
	easeInOut,
	easeOut,
	easeOutBack,
	eyePts,
	hourglassInnerPts,
	hourglassPts,
	lerp,
	morph,
	resample,
	seg,
	toPath,
} from './geom';
import {Cursor, Handle, InstagramGlyph, Key, Selection, anchorsOf, cursorAt, sizeLabel} from './ui';

// "Name to logo" reel: five takes on the page name, each turned into a
// logo by a cursor in a design app, then the real logo and an end card.

export const LOGO_FPS = 30;
const SCENE = cues.sceneSec;
export const LOGO_DURATION = Math.round((5 * SCENE + cues.endSec) * LOGO_FPS);

const BG = '#f6f6f4';
const INK = '#121212';
const W = 1080;
const H = 1920;

const useT = () => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	return frame / fps;
};

const place = (w: Word, cx = 540, cy = 960): Pt => [cx - (w.bbox[0] + w.bbox[2]) / 2, cy - (w.bbox[1] + w.bbox[3]) / 2];
const shift = (pts: Pt[], d: Pt): Pt[] => pts.map(([x, y]) => [x + d[0], y + d[1]]);
const contourOf = (w: Word, d: Pt, g: number, c: number) => shift(w.glyphs[g].contours[c].pts as Pt[], d);

// Every contour of a word in canvas space; `swap` replaces or drops some.
const wordContours = (w: Word, d: Pt, swap: (g: number, c: number) => Pt[] | null | undefined = () => undefined) =>
	w.glyphs.flatMap((gl, g) =>
		gl.contours
			.map((c, ci) => {
				const s = swap(g, ci);
				return s === undefined ? shift(c.pts as Pt[], d) : s;
			})
			.filter((p): p is Pt[] => p !== null),
	);

const glyphBox = (w: Word, d: Pt, g: number) => {
	const b = w.glyphs[g].bbox!;
	return [b[0] + d[0], b[1] + d[1], b[2] + d[0], b[3] + d[1]] as [number, number, number, number];
};

const nearest = (pts: Pt[], target: Pt) => {
	let best = 0;
	let bd = Infinity;
	pts.forEach(([x, y], i) => {
		const d = (x - target[0]) ** 2 + (y - target[1]) ** 2;
		if (d < bd) {
			bd = d;
			best = i;
		}
	});
	return best;
};

const sceneClicks = (i: number) => cues.clicks[i];

// Shared frame: background, a slow push-in after the change, the handle.
const Frame: React.FC<{t: number; children: React.ReactNode; html?: React.ReactNode; dark?: boolean; bg?: React.ReactNode}> = ({t, children, html, dark = false, bg}) => {
	const zoom = 1 + 0.04 * easeOut(seg(t, 3.0, SCENE));
	const enter = easeOut(seg(t, 0, 0.3));
	return (
		<AbsoluteFill style={{background: BG}}>
			{bg}
			<AbsoluteFill style={{transform: `scale(${zoom * lerp(0.97, 1, enter)})`, opacity: enter}}>
				<svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
					{children}
				</svg>
				{html}
			</AbsoluteFill>
			<Handle dark={dark} />
		</AbsoluteFill>
	);
};

const selOpacity = (t: number, a: number, b: number) => easeOut(seg(t, a, a + 0.1)) * (1 - seg(t, b, b + 0.15));

/* ---------------- 1. "asr" serif: the bowl of the a becomes a globe ---------------- */

const W1 = WORDS.serif;
const D1 = place(W1);
const A_HOLE = resample(contourOf(W1, D1, 0, 1), 160);
const A_BOX = bboxOf(A_HOLE);
const A_C: Pt = [(A_BOX[0] + A_BOX[2]) / 2, (A_BOX[1] + A_BOX[3]) / 2];
const A_R = (Math.max(A_BOX[2] - A_BOX[0], A_BOX[3] - A_BOX[1]) / 2) * 0.98;
const A_CIRCLE = align(A_HOLE, circlePts(A_C[0], A_C[1], A_R, 160, A_HOLE));
const ORBIT = {rx: A_R * 2.25, ry: A_R * 0.46, rot: -16};
const orbitPt = (p: number): Pt => {
	const a = -Math.PI * 0.85 + p * Math.PI * 2;
	const x = Math.cos(a) * ORBIT.rx;
	const y = Math.sin(a) * ORBIT.ry;
	const r = (ORBIT.rot * Math.PI) / 180;
	return [A_C[0] + x * Math.cos(r) - y * Math.sin(r), A_C[1] + x * Math.sin(r) + y * Math.cos(r)];
};

const SerifGlobe: React.FC = () => {
	const t = useT();
	const m = easeInOut(seg(t, 1.15, 1.85));
	const hole = morph(A_HOLE, A_CIRCLE, m);
	const lines = easeInOut(seg(t, 1.9, 2.45));
	const orbit = easeInOut(seg(t, 2.0, 2.9));
	const grab = nearest(A_CIRCLE, [A_C[0] + A_R, A_C[1] - A_R]);
	const keys: Key[] = [
		{t: 0.2, x: 900, y: 1480},
		{t: 0.95, x: hole[grab][0], y: hole[grab][1]},
	];
	let cur = cursorAt(keys, t);
	if (t > 1.0 && t <= 1.95) cur = hole[grab];
	if (t > 1.95 && t <= 2.95) cur = orbitPt(orbit);
	if (t > 2.95) cur = cursorAt([{t: 2.95, ...xy(orbitPt(1))}, {t: 3.6, x: 920, y: 1560}], t);
	const contours = wordContours(W1, D1, (g, c) => (g === 0 && c === 1 ? hole : undefined));
	const box = glyphBox(W1, D1, 0);
	const electron = orbitPt(0.12 + (t - 2.9) * 0.45);
	return (
		<Frame t={t}>
			<path d={toPath(contours)} fill={INK} />
			<clipPath id="globeClip">
				<circle cx={A_C[0]} cy={A_C[1]} r={A_R - 1} />
			</clipPath>
			<g clipPath="url(#globeClip)" fill="none" stroke={INK} strokeWidth={4} opacity={m}>
				<path d={`M${A_C[0] - A_R} ${A_C[1]} L${A_C[0] + A_R} ${A_C[1]}`} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - lines} />
				<path d={`M${A_C[0]} ${A_C[1] - A_R} L${A_C[0]} ${A_C[1] + A_R}`} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - lines} />
				<ellipse cx={A_C[0]} cy={A_C[1]} rx={A_R * 0.55} ry={A_R} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - lines} />
			</g>
			{orbit > 0 ? (
				<g fill="none" strokeLinecap="round">
					<ellipse
						cx={A_C[0]}
						cy={A_C[1]}
						rx={ORBIT.rx}
						ry={ORBIT.ry}
						transform={`rotate(${ORBIT.rot} ${A_C[0]} ${A_C[1]})`}
						stroke={BG}
						strokeWidth={17}
						pathLength={1}
						strokeDasharray={`${orbit} 1`}
						strokeDashoffset={0.075}
					/>
					<ellipse
						cx={A_C[0]}
						cy={A_C[1]}
						rx={ORBIT.rx}
						ry={ORBIT.ry}
						transform={`rotate(${ORBIT.rot} ${A_C[0]} ${A_C[1]})`}
						stroke={INK}
						strokeWidth={7}
						pathLength={1}
						strokeDasharray={`${orbit} 1`}
						strokeDashoffset={0.075}
					/>
				</g>
			) : null}
			{t > 2.9 ? <circle cx={electron[0]} cy={electron[1]} r={11} fill={INK} stroke={BG} strokeWidth={5} /> : null}
			<Selection box={box} anchors={anchorsOf(hole)} opacity={selOpacity(t, 1.0, 2.95)} label={sizeLabel(box)} />
			<Cursor x={cur[0]} y={cur[1]} t={t} clicks={sceneClicks(0)} opacity={1 - seg(t, 3.5, 3.7)} />
		</Frame>
	);
};

function xy(p: Pt) {
	return {x: p[0], y: p[1]};
}

/* ---------------- 2. "عصر": the loop of the ص becomes an eye ---------------- */

const W2 = WORDS.arabic;
const D2 = place(W2);
const SAD = W2.glyphs.findIndex((g) => g.char === 'ص');
const S_HOLE = resample(contourOf(W2, D2, SAD, 1), 160);
const S_BOX = bboxOf(S_HOLE);
const S_C: Pt = [(S_BOX[0] + S_BOX[2]) / 2, (S_BOX[1] + S_BOX[3]) / 2];
const EYE_W = (S_BOX[2] - S_BOX[0]) * 1.06;
const EYE_H = 50;
const S_EYE = align(S_HOLE, eyePts(S_C[0], S_C[1], EYE_W, EYE_H, 160, S_HOLE));

const ArabicEye: React.FC = () => {
	const t = useT();
	const m = easeInOut(seg(t, 1.15, 1.9));
	const blink = t > 3.7 && t < 3.95 ? Math.sin(((t - 3.7) / 0.25) * Math.PI) : 0;
	const hole = morph(S_HOLE, S_EYE, m).map(([x, y]) => [x, S_C[1] + (y - S_C[1]) * (1 - 0.92 * blink)] as Pt);
	const iris = easeOutBack(seg(t, 2.1, 2.45));
	const look = t > 2.6 ? Math.sin((t - 2.6) * 2.2) * EYE_W * 0.18 : 0;
	const irisR = EYE_H * 0.38;
	const grab = nearest(S_EYE, [S_BOX[2] + 10, S_C[1]]);
	let cur = cursorAt([{t: 0.2, x: 880, y: 1500}, {t: 0.95, x: hole[grab][0], y: hole[grab][1]}], t);
	if (t > 1.0 && t <= 2.0) cur = hole[grab];
	if (t > 2.0) cur = cursorAt([{t: 2.0, ...xy(hole[grab])}, {t: 2.08, x: S_C[0] + 6, y: S_C[1] + 6}, {t: 2.5, x: S_C[0] + 6, y: S_C[1] + 6}, {t: 3.2, x: 900, y: 1560}], t);
	const contours = wordContours(W2, D2, (g, c) => (g === SAD && c === 1 ? hole : undefined));
	const box = glyphBox(W2, D2, SAD);
	return (
		<Frame t={t}>
			<path d={toPath(contours)} fill={INK} />
			<clipPath id="eyeClip">
				<path d={toPath([hole])} />
			</clipPath>
			<g clipPath="url(#eyeClip)">
				<g transform={`translate(${S_C[0] + look} ${S_C[1]}) scale(${iris})`}>
					<circle r={irisR} fill={INK} />
					<circle cx={-irisR * 0.32} cy={-irisR * 0.32} r={irisR * 0.28} fill={BG} />
				</g>
			</g>
			<Selection box={box} anchors={anchorsOf(hole)} opacity={selOpacity(t, 1.0, 2.0)} label={sizeLabel(box)} />
			<Cursor x={cur[0]} y={cur[1]} t={t} clicks={sceneClicks(1)} opacity={1 - seg(t, 3.1, 3.3)} />
		</Frame>
	);
};

/* ---------------- 3. "DOC": the O becomes a film reel ---------------- */

const W3 = WORDS.doc;
const D3 = place(W3);
const O_HOLE = resample(contourOf(W3, D3, 1, 1), 160);
const O_BOX = bboxOf(O_HOLE);
const O_C: Pt = [(O_BOX[0] + O_BOX[2]) / 2, (O_BOX[1] + O_BOX[3]) / 2];
const O_R = ((O_BOX[2] - O_BOX[0] + O_BOX[3] - O_BOX[1]) / 4) * 1.32;
const O_CIRCLE = align(O_HOLE, circlePts(O_C[0], O_C[1], O_R, 160, O_HOLE));
const REEL_HOLES = new Array(6).fill(0).map((_, i) => {
	const a = -Math.PI / 2 + (i * Math.PI) / 3;
	return [O_C[0] + Math.cos(a) * O_R * 0.5, O_C[1] + Math.sin(a) * O_R * 0.5] as Pt;
});

const DocReel: React.FC = () => {
	const t = useT();
	const m = easeInOut(seg(t, 1.15, 1.55));
	const hole = morph(O_HOLE, O_CIRCLE, m);
	const hub = easeOutBack(seg(t, 1.35, 1.7));
	const clicks = sceneClicks(2);
	const spin = 120 * easeInOut(seg(t, 2.9, 3.8)) + Math.max(0, t - 3.8) * 30;
	const keys: Key[] = [
		{t: 0.2, x: 880, y: 1480},
		{t: 0.95, x: O_C[0] + O_R * 0.7, y: O_C[1] + O_R * 0.7},
		{t: 1.6, x: O_C[0] + O_R * 0.7, y: O_C[1] + O_R * 0.7},
		...REEL_HOLES.map((p, i) => ({t: clicks[1 + i] - 0.02, x: p[0], y: p[1]})),
		{t: clicks[7] - 0.05, x: O_C[0], y: O_C[1]},
		{t: 2.7, x: O_C[0], y: O_C[1]},
		{t: 3.4, x: 920, y: 1560},
	];
	const cur = cursorAt(keys, t);
	const contours = wordContours(W3, D3, (g, c) => (g === 1 && c === 1 ? hole : undefined));
	const box = glyphBox(W3, D3, 1);
	return (
		<Frame t={t}>
			<path d={toPath(contours)} fill={INK} />
			<g transform={`rotate(${spin} ${O_C[0]} ${O_C[1]})`}>
				<circle cx={O_C[0]} cy={O_C[1]} r={O_R * 0.84 * hub} fill={INK} />
				{REEL_HOLES.map((p, i) => {
					const k = easeOutBack(seg(t, clicks[1 + i], clicks[1 + i] + 0.15));
					return <circle key={i} cx={p[0]} cy={p[1]} r={O_R * 0.17 * k} fill={BG} />;
				})}
				<circle cx={O_C[0]} cy={O_C[1]} r={O_R * 0.1 * easeOutBack(seg(t, clicks[7], clicks[7] + 0.15))} fill={BG} />
			</g>
			<Selection box={box} anchors={anchorsOf(hole, 8)} opacity={selOpacity(t, 1.0, 2.75)} label={sizeLabel(box)} />
			<Cursor x={cur[0]} y={cur[1]} t={t} clicks={clicks} opacity={1 - seg(t, 3.3, 3.5)} />
		</Frame>
	);
};

/* ---------------- 4. "asr" condensed: the s melts into an hourglass ---------------- */

const W4 = WORDS.condensed;
const D4 = place(W4);
const S4 = resample(contourOf(W4, D4, 1, 0), 360);
const S4_BOX = bboxOf(S4);
const HOURGLASS = align(S4, hourglassPts(S4_BOX[0], S4_BOX[1], S4_BOX[2], S4_BOX[3], 360, S4));
const GLASS = hourglassInnerPts(S4_BOX[0], S4_BOX[1], S4_BOX[2], S4_BOX[3], 20);
const G_TOP = S4_BOX[1] + (S4_BOX[3] - S4_BOX[1]) * 0.075 + 12;
const G_BOTTOM = S4_BOX[3] - (S4_BOX[3] - S4_BOX[1]) * 0.075 - 12;
const G_MID = (G_TOP + G_BOTTOM) / 2;
const G_CX = (S4_BOX[0] + S4_BOX[2]) / 2;

const CondensedHourglass: React.FC = () => {
	const t = useT();
	const m = easeInOut(seg(t, 1.15, 2.15));
	const shape = morph(S4, HOURGLASS, m);
	const glass = easeOut(seg(t, 2.3, 2.55));
	const flow = easeInOut(seg(t, 2.5, 4.9));
	const topLevel = lerp(G_MID - (G_MID - G_TOP) * 0.62, G_MID - 4, flow);
	const bottomLevel = lerp(G_BOTTOM, G_BOTTOM - (G_BOTTOM - G_MID) * 0.6, flow);
	const grab = nearest(HOURGLASS, [S4_BOX[2], G_MID]);
	let cur = cursorAt([{t: 0.2, x: 880, y: 1500}, {t: 0.95, x: shape[grab][0], y: shape[grab][1]}], t);
	if (t > 1.0 && t <= 2.2) cur = shape[grab];
	if (t > 2.2) cur = cursorAt([{t: 2.2, ...xy(shape[grab])}, {t: 2.28, x: G_CX + 4, y: G_MID - 40}, {t: 2.6, x: G_CX + 4, y: G_MID - 40}, {t: 3.3, x: 920, y: 1560}], t);
	const contours = wordContours(W4, D4, (g, c) => (g === 1 && c === 0 ? shape : undefined));
	const box = glyphBox(W4, D4, 1);
	return (
		<Frame t={t}>
			<path d={toPath(contours)} fill={INK} />
			<clipPath id="glassClip">
				<path d={toPath([GLASS])} />
			</clipPath>
			<g opacity={glass}>
				<path d={toPath([GLASS])} fill={BG} />
				<g clipPath="url(#glassClip)" fill={INK}>
					<rect x={S4_BOX[0]} y={topLevel} width={S4_BOX[2] - S4_BOX[0]} height={Math.max(0, G_MID - topLevel)} />
					<rect x={S4_BOX[0]} y={bottomLevel} width={S4_BOX[2] - S4_BOX[0]} height={G_BOTTOM - bottomLevel + 20} />
					{flow > 0 && flow < 1 ? <rect x={G_CX - 3} y={G_MID - 4} width={6} height={bottomLevel - G_MID + 4} /> : null}
				</g>
			</g>
			<Selection box={box} anchors={anchorsOf(shape, 14)} opacity={selOpacity(t, 1.0, 2.25)} label={sizeLabel(box)} />
			<Cursor x={cur[0]} y={cur[1]} t={t} clicks={sceneClicks(3)} opacity={1 - seg(t, 3.2, 3.4)} />
		</Frame>
	);
};

/* ---------------- 5. "Al.Asr_Doc": the dot becomes the globe, the underscore the book ---------------- */

const W5 = WORDS.wordmark;
const D5 = place(W5, 540, 1000);
const DOT = 2;
const UND = 6;
const DOT_PTS = resample(contourOf(W5, D5, DOT, 0), 120);
const DOT_BOX = bboxOf(DOT_PTS);
const DOT_C: Pt = [(DOT_BOX[0] + DOT_BOX[2]) / 2, (DOT_BOX[1] + DOT_BOX[3]) / 2];
const DOT_R = (DOT_BOX[2] - DOT_BOX[0]) / 2;
const GLOBE_C: Pt = [540, 690];
const GLOBE_R = 125;
const UND_PTS = resample(contourOf(W5, D5, UND, 0), 200);
const BOOK = align(UND_PTS, bookPts(540, 885, 330, 96, 200, UND_PTS));
const EMBLEM_K = GLOBE_R / 72;
const EMBLEM_SIZE = 240 * EMBLEM_K;

// Letters close the gaps left by the dot and the underscore, then drop
// below the book.
const LETTER_SHIFT = (() => {
	const advDot = W5.glyphs[DOT].advance;
	const advUnd = W5.glyphs[UND].advance;
	const total = W5.bbox[2] - W5.bbox[0] - advDot - advUnd;
	const startX = 540 - total / 2 - (W5.bbox[0] + D5[0]);
	return W5.glyphs.map((_, g) => startX - (g > DOT ? advDot : 0) - (g > UND ? advUnd : 0));
})();
const TEXT_DROP = 90;

const WordmarkToLogo: React.FC = () => {
	const t = useT();
	const d = easeInOut(seg(t, 1.15, 1.85));
	const dotCenter: Pt = [lerp(DOT_C[0], GLOBE_C[0], d), lerp(DOT_C[1], GLOBE_C[1], d)];
	const dot = circlePts(dotCenter[0], dotCenter[1], lerp(DOT_R, GLOBE_R, d), 120, DOT_PTS);
	const u = easeInOut(seg(t, 2.0, 2.55));
	const und = morph(UND_PTS, BOOK, u);
	const close = easeInOut(seg(t, 2.55, 2.95));
	const reveal = easeInOut(seg(t, 3.0, 3.45));
	const wipe = easeOut(seg(t, 2.95, 3.5));
	const tagline = easeOut(seg(t, 3.5, 3.9));

	const contours = W5.glyphs.flatMap((gl, g) => {
		if (g === DOT) return [dot];
		if (g === UND) return [und];
		const dx = LETTER_SHIFT[g] * close;
		const dy = TEXT_DROP * close;
		return gl.contours.map((c) => shift(c.pts as Pt[], [D5[0] + dx, D5[1] + dy]));
	});

	const undC = bboxOf(und);
	let cur = cursorAt([{t: 0.2, x: 880, y: 1480}, {t: 0.95, x: DOT_C[0] + 4, y: DOT_C[1] + 4}], t);
	if (t > 1.0 && t <= 1.85) cur = [dotCenter[0] + 6, dotCenter[1] + lerp(4, GLOBE_R * 0.3, d)];
	if (t > 1.85) cur = cursorAt([{t: 1.85, x: GLOBE_C[0] + 6, y: GLOBE_C[1] + GLOBE_R * 0.3}, {t: 1.88, x: GLOBE_C[0] + 6, y: GLOBE_C[1] + GLOBE_R * 0.3}, {t: 1.98, x: (bboxOf(UND_PTS)[0] + bboxOf(UND_PTS)[2]) / 2, y: bboxOf(UND_PTS)[1] + 6}], t);
	if (t > 2.0 && t <= 2.55) cur = [(undC[0] + undC[2]) / 2 + 10, undC[3] - 6];
	if (t > 2.55) cur = cursorAt([{t: 2.55, x: (undC[0] + undC[2]) / 2 + 10, y: undC[3] - 6}, {t: 3.1, x: 920, y: 1560}], t);

	const dotBox = bboxOf(dot);
	const undBox = bboxOf(und);
	return (
		<Frame
			t={t}
			dark={reveal > 0.5}
			bg={
				<AbsoluteFill
					style={{
						background: `radial-gradient(circle at ${GLOBE_C[0]}px ${GLOBE_C[1]}px, ${colors.dusk} 0%, ${colors.navy} 45%, ${colors.night} 100%)`,
						clipPath: `circle(${wipe * 2300}px at ${GLOBE_C[0]}px ${GLOBE_C[1]}px)`,
					}}
				/>
			}
			html={
				<>
					<div
						style={{
							position: 'absolute',
							left: GLOBE_C[0] - 120 * EMBLEM_K,
							top: GLOBE_C[1] - 104 * EMBLEM_K,
							opacity: reveal,
							transform: `scale(${lerp(0.96, 1, reveal)})`,
						}}
					>
						<GlobeEmblem size={EMBLEM_SIZE} />
					</div>
					<div style={{position: 'absolute', left: 0, right: 0, top: 1000 + TEXT_DROP - 70, display: 'flex', flexDirection: 'column', alignItems: 'center', opacity: reveal}}>
						<Wordmark fontSize={112} variant="asrdoc" />
						<div style={{marginTop: 30, fontFamily: fonts.latin, fontWeight: 800, fontSize: 34, letterSpacing: '0.05em', color: colors.goldLight, opacity: tagline}}>
							Science | History | Psychology
						</div>
					</div>
				</>
			}
		>
			<path d={toPath(contours)} fill={INK} opacity={1 - reveal} />
			<Selection box={dotBox} anchors={anchorsOf(dot, 8)} opacity={selOpacity(t, 1.0, 1.85)} label={sizeLabel(dotBox)} />
			<Selection box={undBox} anchors={anchorsOf(und, 10)} opacity={selOpacity(t, 1.9, 2.55)} label={sizeLabel(undBox)} />
			<Cursor x={cur[0]} y={cur[1]} t={t} clicks={sceneClicks(4)} opacity={1 - seg(t, 3.0, 3.2)} />
		</Frame>
	);
};

/* ---------------- End card ---------------- */

const EndCard: React.FC = () => {
	const t = useT();
	const enter = easeOut(seg(t, 0, 0.35));
	const ig = t < 0.9 ? 'white' : t < 2.4 ? 'color' : 'white';
	const rise = (a: number) => ({opacity: easeOut(seg(t, a, a + 0.3)), transform: `translateY(${lerp(18, 0, easeOut(seg(t, a, a + 0.3)))}px)`});
	return (
		<AbsoluteFill style={{background: '#2d2d30', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', opacity: enter}}>
			<div dir="rtl" style={{fontFamily: fonts.arabic, fontWeight: 700, fontSize: 42, color: '#c6c6c8', ...rise(0.1)}}>
				كل حرف يخفي قصة
			</div>
			<div style={{fontFamily: fonts.latin, fontWeight: 800, fontSize: 84, color: '#fff', letterSpacing: '0.14em', marginTop: 12, ...rise(0.2)}}>
				AL<span style={{color: colors.gold}}>.</span>ASR<span style={{color: colors.gold}}>_</span>DOC
			</div>
			<div style={{fontFamily: fonts.latin, fontWeight: 800, fontSize: 28, color: '#9d9ea2', letterSpacing: '0.08em', marginTop: 8, ...rise(0.3)}}>
				Science | History | Psychology
			</div>
			<div style={{marginTop: 80, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16, ...rise(0.45)}}>
				<svg width={0} height={0}>
					<defs>
						<linearGradient id="igGrad" x1="0" y1="1" x2="1" y2="0">
							<stop offset="0" stopColor="#feda75" />
							<stop offset="0.35" stopColor="#fa7e1e" />
							<stop offset="0.6" stopColor="#d62976" />
							<stop offset="1" stopColor="#4f5bd5" />
						</linearGradient>
					</defs>
				</svg>
				<InstagramGlyph size={110} color="#ffffff" fill={ig === 'color' ? 'url(#igGrad)' : undefined} />
				<div style={{fontFamily: fonts.latin, fontWeight: 800, fontSize: 34, color: '#fff', letterSpacing: '0.06em'}}>@AL.ASR_DOC</div>
				<div style={{fontFamily: fonts.latin, fontWeight: 800, fontSize: 26, color: '#9d9ea2', letterSpacing: '0.04em'}}>facebook: Al.Asr.Doc</div>
			</div>
		</AbsoluteFill>
	);
};

const SCENES = [SerifGlobe, ArabicEye, DocReel, CondensedHourglass, WordmarkToLogo];

export const LogoReel: React.FC<{audio?: boolean}> = ({audio = true}) => (
	<AbsoluteFill style={{background: BG}}>
		{SCENES.map((S, i) => (
			<Sequence key={i} from={Math.round(i * SCENE * LOGO_FPS)} durationInFrames={Math.round(SCENE * LOGO_FPS)}>
				<S />
			</Sequence>
		))}
		<Sequence from={Math.round(5 * SCENE * LOGO_FPS)}>
			<EndCard />
		</Sequence>
		{audio ? <Audio src={staticFile('audio/logo-reel.wav')} /> : null}
	</AbsoluteFill>
);
