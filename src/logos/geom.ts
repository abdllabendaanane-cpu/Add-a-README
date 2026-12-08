import wordsJson from './words.json';

// Geometry for the "name to logo" reel: glyph outlines from words.json
// (made by scripts/make-word-outlines.py), resampling, point-by-point
// morphing and the target shapes the letters turn into.

export type Pt = [number, number];
export type Contour = {pts: Pt[]; area: number; bbox: [number, number, number, number]};
export type Glyph = {cluster: number; char: string; x: number; advance: number; bbox: [number, number, number, number] | null; contours: Contour[]};
export type Word = {id: string; text: string; bbox: [number, number, number, number]; glyphs: Glyph[]};

export const WORDS = wordsJson as unknown as Record<string, Word>;

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
export const seg = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));
export const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
export const easeOutBack = (t: number) => {
	const c1 = 1.70158;
	const c3 = c1 + 1;
	return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};

export const signedArea = (pts: Pt[]) => {
	let a = 0;
	for (let i = 0; i < pts.length; i++) {
		const [x0, y0] = pts[i];
		const [x1, y1] = pts[(i + 1) % pts.length];
		a += x0 * y1 - x1 * y0;
	}
	return a / 2;
};

export const centroid = (pts: Pt[]): Pt => {
	const [x0, y0, x1, y1] = bboxOf(pts);
	return [(x0 + x1) / 2, (y0 + y1) / 2];
};

export const bboxOf = (pts: Pt[]): [number, number, number, number] => {
	let x0 = Infinity;
	let y0 = Infinity;
	let x1 = -Infinity;
	let y1 = -Infinity;
	for (const [x, y] of pts) {
		x0 = Math.min(x0, x);
		y0 = Math.min(y0, y);
		x1 = Math.max(x1, x);
		y1 = Math.max(y1, y);
	}
	return [x0, y0, x1, y1];
};

// Evenly spaced points along a closed polygon.
export const resample = (pts: Pt[], n: number): Pt[] => {
	const lens: number[] = [];
	let total = 0;
	for (let i = 0; i < pts.length; i++) {
		const a = pts[i];
		const b = pts[(i + 1) % pts.length];
		const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
		lens.push(l);
		total += l;
	}
	const out: Pt[] = [];
	let i = 0;
	let acc = 0;
	for (let k = 0; k < n; k++) {
		const d = (k / n) * total;
		while (acc + lens[i] < d && i < pts.length - 1) {
			acc += lens[i];
			i++;
		}
		const a = pts[i];
		const b = pts[(i + 1) % pts.length];
		const t = lens[i] > 0 ? (d - acc) / lens[i] : 0;
		out.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t)]);
	}
	return out;
};

// Rotate (and if needed reverse) b so its points line up with a's.
export const align = (a: Pt[], b: Pt[]): Pt[] => {
	let bb = b;
	if (Math.sign(signedArea(a)) !== Math.sign(signedArea(b))) bb = [...b].reverse();
	const n = a.length;
	let best = 0;
	let bestCost = Infinity;
	for (let s = 0; s < n; s += 2) {
		let cost = 0;
		for (let i = 0; i < n; i += 4) {
			const p = a[i];
			const q = bb[(i + s) % n];
			cost += (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2;
		}
		if (cost < bestCost) {
			bestCost = cost;
			best = s;
		}
	}
	return a.map((_, i) => bb[(i + best) % n]);
};

export const morph = (a: Pt[], b: Pt[], t: number): Pt[] => a.map((p, i) => [lerp(p[0], b[i][0], t), lerp(p[1], b[i][1], t)]);

export const toPath = (contours: Pt[][], dx = 0, dy = 0) =>
	contours
		.map((pts) => `M${pts.map(([x, y]) => `${(x + dx).toFixed(1)} ${(y + dy).toFixed(1)}`).join('L')}Z`)
		.join('');

// Shapes, generated with the winding of `like` (outer or hole).
const orient = (pts: Pt[], like: Pt[]) => (Math.sign(signedArea(pts)) === Math.sign(signedArea(like)) ? pts : [...pts].reverse());

export const circlePts = (cx: number, cy: number, r: number, n: number, like: Pt[]): Pt[] =>
	orient(
		new Array(n).fill(0).map((_, i) => {
			const a = (i / n) * Math.PI * 2;
			return [cx + Math.cos(a) * r, cy + Math.sin(a) * r] as Pt;
		}),
		like,
	);

// Almond eye: two circular arcs meeting in sharp corners.
export const eyePts = (cx: number, cy: number, w: number, h: number, n: number, like: Pt[]): Pt[] => {
	const half = n / 2;
	const top: Pt[] = [];
	const bottom: Pt[] = [];
	for (let i = 0; i < half; i++) {
		const t = i / half;
		const x = cx - w / 2 + w * t;
		const y = Math.sin(Math.PI * t) * (h / 2);
		top.push([x, cy - y]);
		bottom.push([cx + w / 2 - w * t, cy + Math.sin(Math.PI * t) * (h / 2)]);
	}
	return orient([...top, ...bottom], like);
};

// Hourglass silhouette filling a box: caps at top and bottom, glass
// narrowing to a waist in the middle.
export const hourglassPts = (x0: number, y0: number, x1: number, y1: number, n: number, like: Pt[]): Pt[] => {
	const w = x1 - x0;
	const h = y1 - y0;
	const cx = (x0 + x1) / 2;
	const cap = h * 0.075;
	const glass = (y: number) => {
		// half-width of the glass at height y (0 = top of glass, 1 = bottom)
		const d = Math.abs(y - 0.5) * 2;
		return lerp(w * 0.09, w * 0.42, Math.pow(d, 0.75));
	};
	const right: Pt[] = [];
	const steps = 40;
	for (let i = 0; i <= steps; i++) {
		const v = i / steps;
		right.push([cx + glass(v), y0 + cap + v * (h - 2 * cap)]);
	}
	const outline: Pt[] = [
		[x0, y0],
		[x1, y0],
		[x1, y0 + cap],
		...right,
		[x1, y1 - cap],
		[x1, y1],
		[x0, y1],
		[x0, y1 - cap],
		...right.map(([x, y]) => [2 * cx - x, y] as Pt).reverse(),
		[x0, y0 + cap],
	];
	return orient(resample(outline, n), like);
};

// The glass inside the hourglass frame (same profile, inset by `wall`).
export const hourglassInnerPts = (x0: number, y0: number, x1: number, y1: number, wall: number): Pt[] => {
	const w = x1 - x0;
	const h = y1 - y0;
	const cx = (x0 + x1) / 2;
	const cap = h * 0.075;
	const top = y0 + cap + wall * 0.6;
	const bottom = y1 - cap - wall * 0.6;
	const half = (v: number) => Math.max(5, lerp(w * 0.09, w * 0.42, Math.pow(Math.abs(v - 0.5) * 2, 0.75)) - wall);
	const right: Pt[] = [];
	const steps = 60;
	for (let i = 0; i <= steps; i++) {
		const v = i / steps;
		right.push([cx + half(v), lerp(top, bottom, v)]);
	}
	return [...right, ...right.map(([x, y]) => [2 * cx - x, y] as Pt).reverse()];
};

// Open book seen from the front, as one filled silhouette.
export const bookPts = (cx: number, cy: number, w: number, h: number, n: number, like: Pt[]): Pt[] => {
	const half = w / 2;
	const quad = (a: Pt, c: Pt, b: Pt, steps = 24): Pt[] =>
		new Array(steps).fill(0).map((_, i) => {
			const t = i / steps;
			const u = 1 - t;
			return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]] as Pt;
		});
	const spineTop: Pt = [cx, cy - h * 0.28];
	const spineBottom: Pt = [cx, cy + h * 0.5];
	const lt: Pt = [cx - half, cy - h * 0.42];
	const lb: Pt = [cx - half, cy + h * 0.36];
	const rt: Pt = [cx + half, cy - h * 0.42];
	const rb: Pt = [cx + half, cy + h * 0.36];
	const outline: Pt[] = [
		...quad(spineTop, [cx + half * 0.45, cy - h * 0.55], rt),
		...quad(rt, [cx + half, cy], rb, 8),
		...quad(rb, [cx + half * 0.45, cy + h * 0.28], spineBottom),
		...quad(spineBottom, [cx - half * 0.45, cy + h * 0.28], lb),
		...quad(lb, [cx - half, cy], lt, 8),
		...quad(lt, [cx - half * 0.45, cy - h * 0.55], spineTop),
	];
	const pts = resample(outline, n);
	return Math.sign(signedArea(pts)) === Math.sign(signedArea(like)) ? pts : [...pts].reverse();
};
