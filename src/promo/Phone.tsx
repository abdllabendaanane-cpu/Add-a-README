import React from 'react';
import {Img, staticFile} from 'remotion';
import {GlobeEmblem} from '../GlobeEmblem';
import {colors, fonts} from '../theme';
import profileJson from './profile.json';

// A CSS-3D phone (front screen, back glass, layered metal edge) showing the
// page's Instagram profile, filled from profile.json. Everything is in the
// phone's own 3D space, so the parent can rotate, tilt and fly through it.

type Post = {title: string; tag?: string; tone?: keyof typeof TONES; image?: string};
type Profile = {
	instagram: string;
	verified: boolean;
	threads: string;
	facebook: string;
	name: string;
	category: string;
	bio: string[];
	link: string;
	stats: {value: string; label: string}[];
	posts: Post[];
};
export const PROFILE = profileJson as Profile;

export const PHONE = {w: 440, h: 920, depth: 22, radius: 72, bezel: 14};
const SCREEN_W = PHONE.w - PHONE.bezel * 2;
const TEXT = '#f5f5f5';
const MUTED = '#a8a8a8';

const TONES = {
	amber: ['#4a2c10', '#140a04', colors.goldLight],
	sepia: ['#3d3125', '#100c08', '#f3ece0'],
	blue: ['#0f3263', '#050b18', colors.goldLight],
	sky: ['#2a6aa8', '#0a1a33', '#ffffff'],
	red: ['#5a1812', '#140404', colors.goldLight],
} as const;

export const Verified: React.FC<{size: number}> = ({size}) => (
	<svg width={size} height={size} viewBox="0 0 24 24">
		<path
			d="M12 1.5l2.4 1.8 3-.2 1 2.8 2.6 1.6-.7 2.9 1.2 2.7-2.2 2 .1 3-2.9.8-1.6 2.6-2.9-.8L12 22.5l-2.4-1.8-2.9.8-1.6-2.6-2.9-.8.1-3-2.2-2 1.2-2.7-.7-2.9 2.6-1.6 1-2.8 3 .2z"
			fill="#3897f0"
		/>
		<path d="M7.5 12.3l3 3 6-6.2" fill="none" stroke="#fff" strokeWidth={2.3} strokeLinecap="round" strokeLinejoin="round" />
	</svg>
);

const Avatar: React.FC<{size: number}> = ({size}) => (
	<div
		style={{
			width: size,
			height: size,
			borderRadius: '50%',
			background: `radial-gradient(circle at 50% 40%, ${colors.dusk}, ${colors.night})`,
			border: `2px solid #2a2a2a`,
			boxSizing: 'border-box',
			display: 'flex',
			alignItems: 'center',
			justifyContent: 'center',
			overflow: 'hidden',
			flexShrink: 0,
		}}
	>
		<GlobeEmblem size={size * 0.8} />
	</div>
);

// Stand-in for a post cover until the real cover image is added to profile.json.
const PostTile: React.FC<{post: Post; w: number; h: number}> = ({post, w, h}) => {
	if (post.image) {
		return <Img src={staticFile(post.image)} style={{width: w, height: h, objectFit: 'cover', display: 'block'}} />;
	}
	const [c0, c1, ink] = TONES[post.tone ?? 'amber'];
	return (
		<div
			style={{
				position: 'relative',
				width: w,
				height: h,
				overflow: 'hidden',
				background: `radial-gradient(circle at 50% 72%, ${c0} 0%, ${c1} 75%)`,
				display: 'flex',
				flexDirection: 'column',
				alignItems: 'center',
				justifyContent: 'space-between',
				padding: '16px 8px 12px',
				boxSizing: 'border-box',
			}}
		>
			<div
				dir="rtl"
				style={{
					fontFamily: post.title.match(/[A-Za-z0-9]/) && !post.title.match(/[؀-ۿ]/) ? fonts.latin : fonts.arabic,
					fontWeight: 900,
					fontSize: post.title.length > 14 ? 19 : 26,
					lineHeight: 1.25,
					color: ink,
					textAlign: 'center',
					textShadow: '0 2px 0 #000, 0 0 12px rgba(0,0,0,0.9)',
				}}
			>
				{post.title}
			</div>
			<div style={{width: 44, height: 44, borderRadius: '50%', background: `radial-gradient(circle, ${ink}55, transparent 70%)`}} />
			{post.tag ? (
				<div dir="rtl" style={{fontFamily: fonts.arabic, fontWeight: 800, fontSize: 11, color: '#1a1206', background: colors.goldLight, borderRadius: 6, padding: '1px 8px'}}>
					{post.tag}
				</div>
			) : (
				<div />
			)}
			<div style={{position: 'absolute', top: 7, right: 7, width: 18, height: 18, borderRadius: 5, border: '2px solid #fff', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
				<div style={{width: 0, height: 0, borderTop: '4px solid transparent', borderBottom: '4px solid transparent', borderLeft: '6px solid #fff', marginLeft: 2}} />
			</div>
		</div>
	);
};

const Chip: React.FC<{icon: React.ReactNode; text: string}> = ({icon, text}) => (
	<div style={{display: 'flex', alignItems: 'center', gap: 6, border: '1px solid #3a3a3a', borderRadius: 18, padding: '4px 12px', fontFamily: fonts.latin, fontWeight: 800, fontSize: 13}}>
		{icon}
		{text}
	</div>
);

const ProfileScreen: React.FC<{scroll: number}> = ({scroll}) => {
	const p = PROFILE;
	const cell = (SCREEN_W - 4) / 3;
	return (
		<div style={{position: 'absolute', inset: 0, background: '#0b0b0b', overflow: 'hidden', color: TEXT}}>
			<div style={{position: 'absolute', left: 0, right: 0, top: 0, transform: `translateY(${-scroll}px)`}}>
				{/* status bar */}
				<div style={{height: 46, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 30px', fontFamily: fonts.latin, fontWeight: 800, fontSize: 17}}>
					<span>19:20</span>
					<span style={{display: 'flex', gap: 5, alignItems: 'flex-end'}}>
						{[6, 9, 12, 15].map((h) => (
							<span key={h} style={{width: 4, height: h, background: TEXT, borderRadius: 1}} />
						))}
						<span style={{width: 26, height: 13, border: `2px solid ${TEXT}`, borderRadius: 4, marginLeft: 6}} />
					</span>
				</div>
				{/* header: handle + verified badge */}
				<div style={{height: 52, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, fontFamily: fonts.latin, fontWeight: 800, fontSize: 23}}>
					{p.instagram}
					{p.verified ? <Verified size={20} /> : null}
				</div>
				{/* avatar, name, stats */}
				<div style={{display: 'flex', alignItems: 'center', gap: 16, padding: '6px 18px'}}>
					<Avatar size={96} />
					<div style={{flex: 1}}>
						<div style={{fontFamily: fonts.latin, fontWeight: 800, fontSize: 18, marginBottom: 6}}>{p.name}</div>
						<div style={{display: 'flex', justifyContent: 'space-between'}}>
							{p.stats.map((s) => (
								<div key={s.label}>
									<div style={{fontFamily: fonts.latin, fontWeight: 800, fontSize: 19}}>{s.value}</div>
									<div dir="rtl" style={{fontFamily: fonts.arabic, fontWeight: 600, fontSize: 14, color: MUTED}}>
										{s.label}
									</div>
								</div>
							))}
						</div>
					</div>
				</div>
				{/* bio */}
				<div style={{padding: '6px 18px 0', fontSize: 14.5, lineHeight: 1.5}}>
					<div dir="rtl" style={{fontFamily: fonts.arabic, fontWeight: 600, color: MUTED, textAlign: 'left'}}>
						{p.category}
					</div>
					{p.bio.map((line) => (
						<div key={line} dir="auto" style={{fontFamily: `${fonts.arabic}, 'Noto Color Emoji'`, fontWeight: 600, textAlign: 'left'}}>
							{line}
						</div>
					))}
					<div style={{fontFamily: fonts.latin, fontWeight: 800, fontSize: 13, color: '#8ab4ff', marginTop: 2, whiteSpace: 'nowrap', overflow: 'hidden'}}>
						{p.link}
					</div>
				</div>
				{/* threads / facebook chips */}
				<div style={{display: 'flex', gap: 8, padding: '10px 18px 0'}}>
					<Chip icon={<span style={{fontFamily: fonts.latin, fontWeight: 800}}>@</span>} text={p.threads} />
					<Chip
						icon={
							<span style={{width: 16, height: 16, borderRadius: '50%', border: `2px solid ${TEXT}`, fontFamily: fonts.latin, fontWeight: 800, fontSize: 11, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>f</span>
						}
						text={p.facebook}
					/>
				</div>
				{/* buttons */}
				<div style={{display: 'flex', gap: 8, padding: '12px 18px'}}>
					{['تعديل الملف', 'مشاركة الملف'].map((label) => (
						<div key={label} dir="rtl" style={{flex: 1, height: 38, borderRadius: 10, background: '#262626', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: fonts.arabic, fontWeight: 800, fontSize: 15}}>
							{label}
						</div>
					))}
				</div>
				{/* tabs */}
				<div style={{display: 'flex'}}>
					{[0, 1, 2, 3].map((i) => (
						<div key={i} style={{flex: 1, height: 44, display: 'flex', alignItems: 'center', justifyContent: 'center', borderBottom: i === 0 ? `2px solid ${TEXT}` : '1px solid transparent'}}>
							<div style={{width: 20, height: 20, border: `2.5px solid ${TEXT}`, borderRadius: i === 1 ? 6 : i === 3 ? 10 : 3, opacity: i === 0 ? 1 : 0.55}} />
						</div>
					))}
				</div>
				{/* grid */}
				<div style={{display: 'grid', gridTemplateColumns: `repeat(3, ${cell}px)`, gap: 2}}>
					{p.posts.map((post, i) => (
						<PostTile key={i} post={post} w={cell} h={cell * 1.33} />
					))}
				</div>
			</div>
			{/* dynamic island */}
			<div style={{position: 'absolute', top: 11, left: '50%', width: 120, height: 34, marginLeft: -60, borderRadius: 20, background: '#000'}} />
		</div>
	);
};

const EDGE = 'linear-gradient(135deg, #9a9ea8 0%, #4a4d55 30%, #23252b 55%, #6c7079 80%, #b4b8c0 100%)';

export const Phone: React.FC<{scroll?: number; screenOverlay?: React.ReactNode; inside3d?: React.ReactNode}> = ({
	scroll = 0,
	screenOverlay,
	inside3d,
}) => {
	const {w, h, depth, radius, bezel} = PHONE;
	const layers = 12;
	return (
		<div style={{position: 'relative', width: w, height: h, transformStyle: 'preserve-3d'}}>
			{new Array(layers).fill(0).map((_, i) => (
				<div
					key={i}
					style={{
						position: 'absolute',
						inset: 0,
						borderRadius: radius,
						background: EDGE,
						transform: `translateZ(${-depth / 2 + (i * depth) / (layers - 1)}px)`,
					}}
				/>
			))}
			{/* front: screen */}
			<div
				style={{
					position: 'absolute',
					inset: 0,
					borderRadius: radius,
					background: '#08080b',
					padding: bezel,
					boxSizing: 'border-box',
					transform: `translateZ(${depth / 2 + 0.6}px)`,
					backfaceVisibility: 'hidden',
					boxShadow: 'inset 0 0 0 3px #3b3e46',
				}}
			>
				<div style={{position: 'relative', width: '100%', height: '100%', borderRadius: radius - bezel, overflow: 'hidden'}}>
					<ProfileScreen scroll={scroll} />
					{screenOverlay}
					<div style={{position: 'absolute', inset: 0, background: 'linear-gradient(120deg, rgba(255,255,255,0.10) 0%, rgba(255,255,255,0) 35%)'}} />
				</div>
			</div>
			{/* back: glass with camera bump and the emblem */}
			<div
				style={{
					position: 'absolute',
					inset: 0,
					borderRadius: radius,
					background: `radial-gradient(circle at 30% 20%, #2a2d36, #121318 70%)`,
					transform: `rotateY(180deg) translateZ(${depth / 2 + 0.6}px)`,
					backfaceVisibility: 'hidden',
					boxShadow: 'inset 0 0 0 3px #4a4d55',
				}}
			>
				<div style={{position: 'absolute', top: 34, left: 34, width: 170, height: 170, borderRadius: 44, background: 'rgba(255,255,255,0.06)', boxShadow: 'inset 0 0 0 2px rgba(255,255,255,0.12)'}}>
					{[
						[28, 28],
						[92, 28],
						[60, 90],
					].map(([x, y]) => (
						<div key={`${x}${y}`} style={{position: 'absolute', left: x, top: y, width: 52, height: 52, borderRadius: '50%', background: 'radial-gradient(circle, #1a2a4a 0%, #050608 55%, #2b2e36 70%)', boxShadow: '0 0 0 4px #2b2e36'}} />
					))}
				</div>
				<div style={{position: 'absolute', left: 0, right: 0, top: 360, display: 'flex', justifyContent: 'center', opacity: 0.9}}>
					<GlobeEmblem size={170} />
				</div>
			</div>
			{inside3d}
		</div>
	);
};
