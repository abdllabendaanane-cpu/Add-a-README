import React from 'react';
import {AbsoluteFill, Audio, Sequence, random, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {Wordmark} from '../Brand';
import {GlobeEmblem} from '../GlobeEmblem';
import {colors, fonts} from '../theme';
import {PHONE, PROFILE, Phone} from './Phone';

// Promo reel for the Instagram / Facebook page, in the style of the
// "3D phone -> logo hologram -> kinetic type -> logo" reference: 16.5 s at
// 120 BPM, every cut on a beat.

export const PROMO_FPS = 30;
const SCENES = {
	phone: [0, 3],
	holo: [3, 5],
	cube: [5, 6.5],
	white: [6.5, 9.5],
	dark: [9.5, 14],
	end: [14, 16.5],
} as const;
export const PROMO_DURATION = Math.round(16.5 * PROMO_FPS);

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const easeIn = (t: number) => t * t * t;
const seg = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));

const useT = () => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	return frame / fps;
};

const Grain: React.FC<{opacity?: number}> = ({opacity = 0.07}) => {
	const frame = useCurrentFrame();
	return (
		<AbsoluteFill style={{pointerEvents: 'none'}}>
			<svg width={1080} height={1920}>
				<filter id={`grain${frame % 4}`}>
					<feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={frame % 4} stitchTiles="stitch" />
					<feColorMatrix type="saturate" values="0" />
				</filter>
				<rect width={1080} height={1920} filter={`url(#grain${frame % 4})`} opacity={opacity} style={{mixBlendMode: 'overlay'}} />
			</svg>
		</AbsoluteFill>
	);
};

const BlueSpace: React.FC<{children?: React.ReactNode}> = ({children}) => (
	<AbsoluteFill
		style={{
			background: 'radial-gradient(ellipse 75% 60% at 50% 46%, #1b3db4 0%, #0d215f 38%, #050b26 70%, #01030b 100%)',
			overflow: 'hidden',
		}}
	>
		{children}
		<AbsoluteFill style={{background: 'radial-gradient(ellipse 85% 80% at 50% 50%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.7) 100%)'}} />
	</AbsoluteFill>
);

const Stage: React.FC<{children: React.ReactNode; perspective?: number; blur?: number}> = ({children, perspective = 1600, blur = 0}) => (
	<AbsoluteFill style={{filter: blur > 0.2 ? `blur(${blur}px)` : undefined}}>
		<AbsoluteFill style={{perspective, perspectiveOrigin: '50% 48%', alignItems: 'center', justifyContent: 'center'}}>{children}</AbsoluteFill>
	</AbsoluteFill>
);

/* ------------------------------------------------------------------ */
/* 0-3 s: the phone turns round, then the camera dives into the profile */
/* ------------------------------------------------------------------ */

const PhoneScene: React.FC = () => {
	const t = useT();
	const turn = easeInOut(seg(t, 0, 1.25));
	const dive = easeIn(seg(t, 1.2, 3.0));
	const appear = easeOut(seg(t, 0, 0.35));

	const rotY = lerp(205, 360, turn) + lerp(0, -14, dive);
	const rotX = lerp(14, 8, turn) + lerp(0, 30, dive);
	const rotZ = lerp(-22, -6, turn) + lerp(0, 9, dive);
	const scale = lerp(0.5, 0.72, turn) * lerp(1, 4.4, dive);
	const ty = lerp(40, 0, turn) + lerp(0, 420, dive);
	const scroll = lerp(0, 520, easeInOut(seg(t, 1.3, 3.0)));
	const blur = 10 * Math.max(0, 1 - Math.abs(t - 0.62) / 0.25) * 0.6 + 6 * dive * dive;

	return (
		<BlueSpace>
			<AbsoluteFill
				style={{
					background: `radial-gradient(circle at 50% 47%, rgba(140,180,255,${0.35 * appear}) 0%, rgba(80,120,255,0.08) 25%, rgba(0,0,0,0) 45%)`,
				}}
			/>
			<Stage blur={blur}>
				<div
					style={{
						transformStyle: 'preserve-3d',
						transform: `translateY(${ty}px) scale(${scale}) rotateZ(${rotZ}deg) rotateX(${rotX}deg) rotateY(${rotY}deg)`,
						opacity: appear,
					}}
				>
					<Phone scroll={scroll} />
				</div>
			</Stage>
			<Grain />
		</BlueSpace>
	);
};

/* ------------------------------------------------------------------ */
/* 3-5 s: the logo rises out of the screen as a hologram                 */
/* ------------------------------------------------------------------ */

const HoloScene: React.FC = () => {
	const t = useT();
	const {fps} = useVideoConfig();
	const frame = useCurrentFrame();
	const rz = -20 + 12 * t;
	const rise = spring({frame: frame - 6, fps, config: {damping: 14, stiffness: 70}});
	const lift = 40 + 300 * rise + Math.sin(t * 3) * 10;
	const flash = clamp01(1 - t / 0.18);
	const cx = (PHONE.w - PHONE.bezel * 2) / 2;
	const cy = (PHONE.h - PHONE.bezel * 2) / 2;

	const rings = (
		<div style={{position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.45)'}}>
			{[0, 1, 2, 3].map((i) => {
				const ph = (t * 0.9 + i / 4) % 1;
				const r = 50 + ph * 170;
				return (
					<div
						key={i}
						style={{
							position: 'absolute',
							left: cx - r,
							top: cy - r,
							width: r * 2,
							height: r * 2,
							borderRadius: '50%',
							border: `4px solid ${i % 2 ? colors.teal : colors.goldLight}`,
							boxShadow: `0 0 26px ${i % 2 ? 'rgba(76,201,208,0.9)' : 'rgba(246,213,142,0.9)'}, inset 0 0 20px rgba(76,201,208,0.5)`,
							opacity: (1 - ph) * rise,
						}}
					/>
				);
			})}
			<div
				style={{
					position: 'absolute',
					left: cx - 170,
					top: cy - 170,
					width: 340,
					height: 340,
					borderRadius: '50%',
					background: 'radial-gradient(circle, rgba(76,201,208,0.65) 0%, rgba(76,201,208,0.15) 45%, rgba(0,0,0,0) 70%)',
					opacity: rise,
				}}
			/>
		</div>
	);

	const emblem = (
		<div
			style={{
				position: 'absolute',
				left: PHONE.w / 2 - 160,
				top: PHONE.h / 2 - 160,
				width: 320,
				height: 320,
				transform: `translateZ(${PHONE.depth / 2 + lift}px) rotateZ(${-rz}deg) rotateX(-62deg)`,
				transformOrigin: '50% 100%',
			}}
		>
			<div style={{filter: 'drop-shadow(0 0 30px rgba(76,201,208,0.8))'}}>
				<GlobeEmblem size={320} />
			</div>
		</div>
	);

	return (
		<BlueSpace>
			<Stage perspective={1300}>
				<div
					style={{
						transformStyle: 'preserve-3d',
						transform: `translateY(330px) scale(1.45) rotateX(62deg) rotateZ(${rz}deg)`,
					}}
				>
					<Phone scroll={0} screenOverlay={rings} inside3d={emblem} />
				</div>
			</Stage>
			<AbsoluteFill style={{background: '#cfe9ff', opacity: flash * 0.7}} />
			<Grain />
		</BlueSpace>
	);
};

/* ------------------------------------------------------------------ */
/* 5-6.5 s: spinning cube with orbiting words                            */
/* ------------------------------------------------------------------ */

const Face: React.FC<{transform: string; children?: React.ReactNode; gold?: boolean}> = ({transform, children, gold}) => (
	<div
		style={{
			position: 'absolute',
			width: 300,
			height: 300,
			left: -150,
			top: -150,
			transform,
			borderRadius: 26,
			border: `4px solid ${colors.goldLight}`,
			background: gold
				? `linear-gradient(135deg, ${colors.goldLight}, ${colors.gold} 50%, ${colors.goldDeep})`
				: `radial-gradient(circle at 40% 35%, #2b3d8f 0%, #10195a 55%, #070b2c 100%)`,
			boxShadow: 'inset 0 0 40px rgba(120,170,255,0.45), 0 0 40px rgba(80,140,255,0.5)',
			display: 'flex',
			alignItems: 'center',
			justifyContent: 'center',
			backfaceVisibility: 'hidden',
			overflow: 'hidden',
		}}
	>
		{children}
	</div>
);

const ORBIT_WORDS = ['علوم', 'تاريخ', 'علم النفس', 'أسرار', 'ألغاز', 'وثائقيات'];

const CubeScene: React.FC = () => {
	const t = useT();
	const {fps} = useVideoConfig();
	const frame = useCurrentFrame();
	const pop = spring({frame, fps, config: {damping: 11, stiffness: 120}});
	const spin = -35 + 300 * easeOut(seg(t, 0, 1.5));
	const zoomOut = easeIn(seg(t, 1.25, 1.5));

	return (
		<BlueSpace>
			{/* faint outlined name in the background */}
			<AbsoluteFill style={{justifyContent: 'center', alignItems: 'center', gap: 10, flexDirection: 'column', opacity: 0.5}}>
				{[0, 1, 2, 3, 4, 5].map((i) => (
					<div
						key={i}
						style={{
							fontFamily: fonts.latin,
							fontWeight: 800,
							fontSize: 190,
							lineHeight: 1,
							color: 'transparent',
							WebkitTextStroke: '2px rgba(130,170,255,0.22)',
							whiteSpace: 'nowrap',
							transform: `translateX(${(i % 2 ? -1 : 1) * (120 - t * 160)}px)`,
						}}
					>
						AL.ASR_DOC
					</div>
				))}
			</AbsoluteFill>
			<AbsoluteFill style={{background: 'radial-gradient(circle at 50% 47%, rgba(90,150,255,0.45) 0%, rgba(0,0,0,0) 38%)'}} />
			<Stage perspective={1500} blur={zoomOut * 14}>
				<div style={{transformStyle: 'preserve-3d', transform: `scale(${(0.75 + 0.6 * pop) * (1 + zoomOut * 2.5)}) rotateX(-18deg)`}}>
					<div style={{transformStyle: 'preserve-3d', transform: `rotateY(${spin}deg)`}}>
						<Face transform="translateZ(150px)">
							<GlobeEmblem size={250} />
						</Face>
						<Face transform="rotateY(90deg) translateZ(150px)">
							<div dir="rtl" style={{fontFamily: fonts.arabic, fontWeight: 900, fontSize: 76, color: colors.goldLight}}>وثائقيات</div>
						</Face>
						<Face transform="rotateY(180deg) translateZ(150px)">
							<Wordmark fontSize={40} variant="asrdoc" />
						</Face>
						<Face transform="rotateY(-90deg) translateZ(150px)">
							<GlobeEmblem size={250} />
						</Face>
						<Face transform="rotateX(90deg) translateZ(150px)" gold />
						<Face transform="rotateX(-90deg) translateZ(150px)" gold />
					</div>
					<div style={{position: 'absolute', transformStyle: 'preserve-3d', transform: `rotateX(-6deg) rotateY(${-t * 150}deg)`}}>
						{ORBIT_WORDS.map((w, i) => (
							<div
								key={w}
								dir="rtl"
								style={{
									position: 'absolute',
									left: -200,
									top: -50,
									width: 400,
									textAlign: 'center',
									transform: `rotateY(${i * 60}deg) translateZ(360px)`,
									backfaceVisibility: 'hidden',
									fontFamily: fonts.arabic,
									fontWeight: 900,
									fontSize: 64,
									lineHeight: 1.4,
									color: colors.cream,
									textShadow: '0 0 18px rgba(90,150,255,0.95)',
								}}
							>
								{w}
							</div>
						))}
					</div>
				</div>
			</Stage>
			<Grain />
		</BlueSpace>
	);
};

/* ------------------------------------------------------------------ */
/* Kinetic words                                                        */
/* ------------------------------------------------------------------ */

const Word: React.FC<{
	children: React.ReactNode;
	size: number;
	color: string;
	x?: number;
	y: number;
	transform?: string;
	blur?: number;
	opacity?: number;
	glow?: string;
	box?: boolean;
}> = ({children, size, color, x = 0, y, transform = '', blur = 0, opacity = 1, glow, box}) => (
	<div style={{position: 'absolute', left: 0, right: 0, top: y, display: 'flex', justifyContent: 'center', perspective: 1000}}>
		<div
			dir="rtl"
			style={{
				fontFamily: fonts.arabic,
				fontWeight: 900,
				fontSize: size,
				lineHeight: 1.25,
				color,
				whiteSpace: 'nowrap',
				transform: `translateX(${x}px) ${transform}`,
				filter: blur > 0.2 ? `blur(${blur}px)` : undefined,
				opacity,
				textShadow: glow ? `0 0 24px ${glow}, 0 0 60px ${glow}` : undefined,
				background: box ? '#0d0d0f' : undefined,
				padding: box ? '0 34px' : undefined,
			}}
		>
			{children}
		</div>
	</div>
);

const LightBg: React.FC<{children: React.ReactNode; lens?: number}> = ({children, lens = 0}) => (
	<AbsoluteFill
		style={{
			background: 'radial-gradient(ellipse 80% 65% at 50% 50%, #fbfbfc 0%, #e5e6e9 45%, #b9bbc0 78%, #6d6f75 100%)',
			overflow: 'hidden',
		}}
	>
		{children}
		{lens > 0 ? (
			<AbsoluteFill
				style={{
					background: `radial-gradient(ellipse ${lerp(140, 52, lens)}% ${lerp(110, 24, lens)}% at 50% 50%, rgba(0,0,0,0) 92%, rgba(0,0,0,1) 100%)`,
				}}
			/>
		) : null}
		<Grain opacity={0.05} />
	</AbsoluteFill>
);

const WhiteScene: React.FC = () => {
	const t = useT();
	const k = (a: number, b: number) => t >= a && t < b;
	const inA = (a: number, d = 0.16) => easeOut(seg(t, a, a + d));
	const lens = easeInOut(seg(t, 1.6, 2.1)) * (1 - seg(t, 2.1, 2.3));
	const toDark = seg(t, 2.85, 3.0);
	return (
		<LightBg lens={lens}>
			{k(0, 0.5) ? (
				<Word size={230} color="#1d1d1f" y={760} x={lerp(320, 0, inA(0))} blur={lerp(16, 0, inA(0))} transform="rotateY(-28deg) rotateZ(-14deg)">
					كل حقيقة
				</Word>
			) : null}
			{k(0.5, 1.0) ? (
				<>
					<Word size={170} color="#2a2a2c" y={680} blur={lerp(10, 0, inA(0.5))}>
						وراءها
					</Word>
					<Word size={160} color="#ffffff" y={900} x={lerp(-700, 0, inA(0.58))} box>
						قصة…
					</Word>
				</>
			) : null}
			{k(1.0, 1.6) ? (
				<>
					<Word size={250} color="#1f1f22" y={560} x={lerp(520, -260, seg(t, 1.0, 1.6))} transform="rotateY(42deg)">
						وكل قصة
					</Word>
					<Word size={250} color="#5b3fa0" y={880} x={lerp(700, -120, seg(t, 1.0, 1.6))} transform="rotateY(42deg)">
						تخفي
					</Word>
					<Word size={190} color="#9a9ca2" y={1220} x={lerp(860, 120, seg(t, 1.0, 1.6))} transform="rotateY(42deg)" blur={3}>
						أسراراً
					</Word>
				</>
			) : null}
			{k(1.6, 2.1) ? (
				<Word size={190} color="#1d1d1f" y={800} x={lerp(520, -520, seg(t, 1.6, 2.1))} blur={4 * Math.abs(Math.sin(t * 12))}>
					اكتشف العالم
				</Word>
			) : null}
			{k(2.1, 2.6) ? (
				<>
					<Word size={170} color="#3a3a3d" y={640} transform="rotateZ(-6deg)" blur={lerp(14, 2, inA(2.1, 0.2))}>
						من منظور
					</Word>
					<Word size={150} color="#6b6d72" y={860} x={lerp(-120, 60, seg(t, 2.1, 2.6))} blur={6}>
						مختلف
					</Word>
				</>
			) : null}
			{k(2.6, 3.0) ? (
				<>
					<Word size={130} color="#232326" y={560} blur={lerp(10, 0, inA(2.6, 0.08))}>
						Science
					</Word>
					<Word size={130} color="#5b3fa0" y={760} blur={lerp(10, 0, inA(2.7, 0.08))} opacity={t >= 2.7 ? 1 : 0}>
						History
					</Word>
					<Word size={150} color="#e5392f" y={1000} x={lerp(420, -40, seg(t, 2.8, 3.0))} blur={5} opacity={t >= 2.8 ? 1 : 0}>
						Psychology
					</Word>
				</>
			) : null}
			<AbsoluteFill style={{background: '#000', opacity: toDark}} />
		</LightBg>
	);
};

/* ------------------------------------------------------------------ */
/* Dark glowing words                                                   */
/* ------------------------------------------------------------------ */

const Drips: React.FC<{t: number; width: number; y: number}> = ({t, width, y}) => (
	<svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
		<g style={{filter: 'drop-shadow(0 0 10px rgba(229,57,47,0.8))'}}>
			{new Array(11).fill(0).map((_, i) => {
				const x = 540 - width / 2 + random(`dripx${i}`) * width;
				const len = (60 + random(`dripl${i}`) * 150) * easeOut(seg(t, 0.1 + random(`dripd${i}`) * 0.3, 0.9));
				const w = 8 + random(`dripw${i}`) * 8;
				return (
					<g key={i}>
						<rect x={x - w / 2} y={y} width={w} height={len} rx={w / 2} fill="#d62c22" />
						<circle cx={x} cy={y + len} r={w * 0.8} fill="#d62c22" />
					</g>
				);
			})}
		</g>
	</svg>
);

const Bars: React.FC<{t: number}> = ({t}) => (
	<AbsoluteFill>
		{new Array(6).fill(0).map((_, i) => {
			const x = lerp(-260, 1260, clamp01(t * 1.2 - i * 0.12));
			return (
				<div
					key={i}
					style={{
						position: 'absolute',
						left: x,
						top: 0,
						bottom: 0,
						width: 70,
						background: 'linear-gradient(90deg, rgba(20,20,22,0) 0%, rgba(60,62,68,0.95) 40%, rgba(25,26,30,0.95) 70%, rgba(20,20,22,0) 100%)',
						filter: 'blur(5px)',
					}}
				/>
			);
		})}
	</AbsoluteFill>
);

const DarkScene: React.FC = () => {
	const t = useT();
	const {fps} = useVideoConfig();
	const frame = useCurrentFrame();
	const k = (a: number, b: number) => t >= a && t < b;
	const pop = (a: number) => spring({frame: frame - Math.round(a * fps), fps, config: {damping: 13, stiffness: 160}});
	const flicker = (a: number) => (t - a < 0.25 ? 0.55 + 0.45 * random(`fl${frame}`) : 1);
	const outBlur = seg(t, 4.15, 4.5);
	const haze = k(0, 1) ? 'rgba(47,139,255,0.18)' : k(1, 2) || k(2.75, 3.5) ? 'rgba(229,57,47,0.18)' : k(2, 2.75) ? 'rgba(255,122,26,0.16)' : 'rgba(76,201,208,0.16)';

	return (
		<AbsoluteFill style={{background: '#020203', overflow: 'hidden'}}>
			<AbsoluteFill style={{background: `radial-gradient(circle at 50% 45%, ${haze} 0%, rgba(0,0,0,0) 45%)`}} />
			{k(0, 1) ? (
				<div style={{position: 'absolute', inset: 0, transform: `scale(${0.8 + 0.2 * pop(0)})`}}>
					<Word size={190} color="#ffd21f" y={610} glow="rgba(255,210,31,0.55)" transform="rotateY(-14deg) rotateX(8deg)">
						ذاكرتك
					</Word>
					<Word size={160} color="#2f8bff" y={830} glow="rgba(47,139,255,0.6)" transform="rotateY(-14deg) rotateX(8deg)">
						تكذب عليك!
					</Word>
					{t > 0.5 ? (
						<Word size={100} color="#cfe0ff" y={1050} x={lerp(80, 0, easeOut(seg(t, 0.5, 0.7)))} glow="rgba(160,200,255,0.4)" opacity={easeOut(seg(t, 0.5, 0.65))}>
							Déjà vu
						</Word>
					) : null}
				</div>
			) : null}
			{k(1, 2) ? (
				<>
					<Drips t={t - 1} width={700} y={940} />
					<div style={{position: 'absolute', inset: 0, transform: `scale(${0.85 + 0.15 * pop(1)}) translateX(${(random(`sh${frame}`) - 0.5) * 6}px)`}}>
						<Word size={150} color="#e5392f" y={600} glow="rgba(229,57,47,0.6)">
							الاتفاق
						</Word>
						<Word size={200} color="#e5392f" y={760} glow="rgba(229,57,47,0.6)">
							السري
						</Word>
					</div>
				</>
			) : null}
			{k(2, 2.75) ? (
				<>
					<Word size={240} color="#ff7a1a" y={720} glow="rgba(255,122,26,0.6)" opacity={flicker(2)} transform={`scale(${0.85 + 0.15 * pop(2)})`}>
						MH370
					</Word>
					<Word size={90} color="#ffd9b8" y={1040} glow="rgba(255,122,26,0.4)" opacity={easeOut(seg(t, 2.2, 2.35))}>
						الطائرة التي اختفت
					</Word>
				</>
			) : null}
			{k(2.75, 3.5) ? (
				<>
					<Word size={150} color="#e5392f" y={620} glow="rgba(229,57,47,0.65)" transform={`scale(${0.85 + 0.15 * pop(2.75)})`}>
						آخر إنسان
					</Word>
					<Word size={130} color="#ffb4ae" y={830} glow="rgba(229,57,47,0.5)" transform={`scale(${0.85 + 0.15 * pop(2.75)})`}>
						على الأرض
					</Word>
					<Bars t={t - 2.75} />
				</>
			) : null}
			{k(3.5, 4.5) ? (
				<div style={{position: 'absolute', inset: 0, filter: outBlur > 0 ? `blur(${outBlur * 24}px)` : undefined, opacity: 1 - outBlur}}>
					<Word size={140} color={colors.goldLight} y={650} glow="rgba(246,213,142,0.5)" transform={`scale(${0.85 + 0.15 * pop(3.5)})`}>
						ماذا لو اتّحد
					</Word>
					<Word size={128} color={colors.teal} y={860} glow="rgba(76,201,208,0.6)" opacity={easeOut(seg(t, 3.75, 3.9))}>
						المغرب العربي؟
					</Word>
				</div>
			) : null}
			<Grain />
		</AbsoluteFill>
	);
};

/* ------------------------------------------------------------------ */
/* End card                                                             */
/* ------------------------------------------------------------------ */

const InstagramGlyph: React.FC<{size: number}> = ({size}) => (
	<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={colors.cream} strokeWidth={2}>
		<rect x="3" y="3" width="18" height="18" rx="5" />
		<circle cx="12" cy="12" r="4.2" />
		<circle cx="17.3" cy="6.7" r="1.1" fill={colors.cream} stroke="none" />
	</svg>
);

const FacebookGlyph: React.FC<{size: number}> = ({size}) => (
	<svg width={size} height={size} viewBox="0 0 24 24">
		<circle cx="12" cy="12" r="10.5" fill="none" stroke={colors.cream} strokeWidth={2} />
		<path d="M13.2 20.5 V13.4 H15.6 L16 10.6 H13.2 V8.9 C13.2 8.1 13.5 7.5 14.6 7.5 H16.1 V5.1 C15.8 5.1 14.9 5 13.9 5 C11.7 5 10.3 6.3 10.3 8.7 V10.6 H7.9 V13.4 H10.3 V20.5" fill={colors.cream} />
	</svg>
);

const YouTubeGlyph: React.FC<{size: number}> = ({size}) => (
	<svg width={size} height={size} viewBox="0 0 24 24">
		<rect x="2" y="5" width="20" height="14" rx="4.5" fill="none" stroke={colors.cream} strokeWidth={2} />
		<path d="M10 9 L15.5 12 L10 15 Z" fill={colors.cream} />
	</svg>
);

const EndScene: React.FC = () => {
	const t = useT();
	const reveal = easeOut(seg(t, 0, 0.5));
	const handles = easeOut(seg(t, 0.55, 0.9));
	const pulse = 0.75 + 0.25 * Math.sin(t * 4);
	return (
		<AbsoluteFill style={{background: '#000', alignItems: 'center', justifyContent: 'center', flexDirection: 'column'}}>
			<AbsoluteFill style={{background: `radial-gradient(circle at 50% 46%, rgba(246,213,142,${0.12 * pulse}) 0%, rgba(0,0,0,0) 40%)`}} />
			<div
				style={{
					display: 'flex',
					flexDirection: 'column',
					alignItems: 'center',
					filter: `blur(${(1 - reveal) * 24}px) drop-shadow(0 0 ${18 * pulse}px rgba(255,255,255,0.45))`,
					transform: `scale(${lerp(1.1, 1, reveal)})`,
					opacity: reveal,
				}}
			>
				<GlobeEmblem size={300} />
				<div style={{height: 10}} />
				<Wordmark fontSize={120} variant="asrdoc" />
				<div style={{height: 34}} />
				<div style={{fontFamily: fonts.latin, fontWeight: 800, fontSize: 44, color: colors.goldLight, letterSpacing: '0.04em'}}>
					Science | History | Psychology
				</div>
			</div>
			<div style={{marginTop: 90, display: 'flex', flexDirection: 'column', gap: 26, opacity: handles, transform: `translateY(${lerp(30, 0, handles)}px)`}}>
				<div style={{display: 'flex', alignItems: 'center', gap: 22, fontFamily: fonts.latin, fontWeight: 800, fontSize: 50, color: colors.cream}}>
					<InstagramGlyph size={58} />@{PROFILE.instagram}
				</div>
				<div style={{display: 'flex', alignItems: 'center', gap: 22, fontFamily: fonts.latin, fontWeight: 800, fontSize: 50, color: colors.cream}}>
					<FacebookGlyph size={58} />
					{PROFILE.facebook}
				</div>
				<div dir="rtl" style={{display: 'flex', alignItems: 'center', gap: 22, fontFamily: fonts.arabic, fontWeight: 800, fontSize: 46, color: colors.cream}}>
					<YouTubeGlyph size={58} />
					وثائقياتنا على YouTube
				</div>
			</div>
			<Grain />
		</AbsoluteFill>
	);
};

// The page's name at the top of the frame: logo + "Al.Asr_Doc" on a dark
// translucent pill so it reads on the blue, white and black scenes alike,
// with a light sweep every two seconds.
const PageTag: React.FC<{until: number}> = ({until}) => {
	const t = useT();
	const show = easeOut(seg(t, 0, 0.3)) * (1 - seg(t, until - 0.15, until));
	const sweep = ((t % 2) / 0.6) * 140 - 40;
	return (
		<AbsoluteFill style={{pointerEvents: 'none'}}>
			<div style={{position: 'absolute', top: 70, left: 0, right: 0, display: 'flex', justifyContent: 'center', opacity: show, transform: `translateY(${lerp(-20, 0, show)}px)`}}>
				<div
					style={{
						position: 'relative',
						display: 'flex',
						alignItems: 'center',
						gap: 14,
						padding: '10px 34px 10px 18px',
						borderRadius: 60,
						background: 'rgba(6,8,20,0.62)',
						border: '2px solid rgba(246,213,142,0.55)',
						boxShadow: '0 8px 30px rgba(0,0,0,0.45), 0 0 24px rgba(246,213,142,0.25)',
						overflow: 'hidden',
					}}
				>
					<GlobeEmblem size={82} />
					<Wordmark fontSize={52} variant="asrdoc" />
					<div
						style={{
							position: 'absolute',
							top: 0,
							bottom: 0,
							left: `${sweep}%`,
							width: '30%',
							background: 'linear-gradient(100deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.22) 50%, rgba(255,255,255,0) 100%)',
						}}
					/>
				</div>
			</div>
		</AbsoluteFill>
	);
};

const f = (sec: number) => Math.round(sec * PROMO_FPS);
const Scene: React.FC<{at: readonly [number, number]; children: React.ReactNode}> = ({at, children}) => (
	<Sequence from={f(at[0])} durationInFrames={f(at[1]) - f(at[0])}>
		{children}
	</Sequence>
);

export const PagePromo: React.FC<{audio?: boolean}> = ({audio = true}) => (
	<AbsoluteFill style={{background: '#000'}}>
		<Scene at={SCENES.phone}>
			<PhoneScene />
		</Scene>
		<Scene at={SCENES.holo}>
			<HoloScene />
		</Scene>
		<Scene at={SCENES.cube}>
			<CubeScene />
		</Scene>
		<Scene at={SCENES.white}>
			<WhiteScene />
		</Scene>
		<Scene at={SCENES.dark}>
			<DarkScene />
		</Scene>
		<Scene at={SCENES.end}>
			<EndScene />
		</Scene>
		{/* page name on every scene until the end card, which shows it large */}
		<Sequence from={f(0.25)} durationInFrames={f(SCENES.end[0]) - f(0.25)}>
			<PageTag until={SCENES.end[0] - 0.25} />
		</Sequence>
		{audio ? <Audio src={staticFile('audio/promo-beat.wav')} /> : null}
	</AbsoluteFill>
);
