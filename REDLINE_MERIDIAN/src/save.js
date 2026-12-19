const key = "meridian.v1";
export const colors = [
	"#f41627",
	"#ff9122",
	"#e7ebef",
	"#30343e",
	"#1973fd",
	"#00ac89",
	"#9232ce",
];
export function load() {
	const data = {
		credits: 12000,
		completed: [],
		car: 0,
		builds: [0, 4, 1].map((i) => ({
			color: colors[i],
			finish: 0,
			rims: 0,
			engine: 0,
			tires: 0,
			suspension: 0,
			brakes: 0,
			tune: 0,
		})),
		quality: 2,
		resolution: 100,
		cap: 60,
		master: 65,
		engine: 80,
		effects: 65,
		music: 22,
		camera: 70,
		sensitivity: 85,
		handling: 1,
		abs: true,
		tc: true,
		manual: false,
		assist: true,
		mph: false,
		best: {},
		scores: {},
		last: null,
		checkpoint: null,
	};
	try {
		return Object.assign(data, JSON.parse(localStorage.getItem(key)));
	} catch {
		return data;
	}
}
export function write(save) {
	try {
		localStorage.setItem(key, JSON.stringify(save));
		return true;
	} catch {
		return false;
	}
}
export function payout(save, r) {
	const { cfg } = r,
		track = cfg.track;
	if (cfg.mode === 3) {
		const best = Math.min(...r.laps);
		if (best < (save.best[track] || Infinity)) {
			save.best[track] = best;
			save.ghosts ??= {};
			save.ghosts[track] = r.ghostLap;
		}
	}
	if (cfg.mode === 4)
		save.scores[track] = Math.max(save.scores[track] || 0, Math.floor(r.score));
	const podium = cfg.mode === 0 && r.position <= 3;
	if (podium && !save.completed.includes(track)) save.completed.push(track);
	const prize =
		cfg.mode === 0
			? podium
				? 6500
				: 1200
			: cfg.mode === 1
				? Math.max(800, 4200 - r.position * 450)
				: cfg.mode === 3
					? 1400
					: Math.min(5000, Math.floor(r.score / 4));
	save.credits += prize;
	save.checkpoint = null;
	return prize;
}
export function snapshot(r) {
	const { track, record, ...state } = r;
	return structuredClone(state);
}
