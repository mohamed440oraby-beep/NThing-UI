import { CatmullRomCurve3, Vector3 } from "three";
export const tracks = [
	"Pacific Crest",
	"Midnight Mile",
	"Alpine Pass",
	"Copper Canyon",
	"Port Meridian",
	"Apex Raceway",
	"Vale de Oro",
];
export const cars = [
	{
		name: "Veloce R6",
		mass: 1380,
		torque: 520,
		grip: 1.19,
		turn: 1.05,
		class: "S 842",
		motor: "3.0L   /   V6 TURBO",
	},
	{
		name: "Kaito RS",
		mass: 1080,
		torque: 365,
		grip: 1.13,
		turn: 1.28,
		class: "A 780",
		motor: "2.0L   /   I4 TURBO",
	},
	{
		name: "Strada X8",
		mass: 1610,
		torque: 740,
		grip: 1.26,
		turn: 0.91,
		class: "S 931",
		motor: "5.2L   /   V8 SC",
	},
];
export const modes = [
	"Career",
	"Quick Race",
	"Free Drive",
	"Time Trial",
	"Drift",
];
export const weather = [
	"Clear",
	"Overcast",
	"Rain",
	"Heavy rain",
	"Fog",
	"Dynamic",
];
export const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
export function route(id) {
	const points = [];
	for (let i = 0; i < 16; i++) {
		const a = (i * Math.PI) / 8,
			r =
				[175, 145, 190, 240, 172, 150, 185][id] *
				(1 +
					0.16 * Math.sin((3 + (id % 3)) * a + id) +
					0.08 * Math.cos(2 * a - id));
		points.push(
			new Vector3(
				-r * Math.cos(a),
				12 + [4, 1, 10, 5, 2, 1, 7][id] * Math.sin(2 * a + id),
				-r * Math.sin(a) * (0.94 + (id % 3) * 0.14),
			),
		);
	}
	const curve = new CatmullRomCurve3(points, true);
	curve.arcLengthDivisions = 1400;
	const length = curve.getLength(),
		n = Math.ceil(length * 2),
		step = length / n;
	const p = curve.getSpacedPoints(n),
		right = [],
		bend = [];
	for (let i = 0; i < n; i++) {
		const v = p[(i + 1) % n].clone().sub(p[(i + n - 1) % n]);
		right.push(new Vector3(-v.z, 0, v.x).normalize());
	}
	for (let i = 0; i < n; i++) {
		const a = right[(i + n - 5) % n],
			b = right[(i + 5) % n];
		bend.push((a.x * b.z - a.z * b.x) / (10 * step));
	}
	function index(s) {
		return (((s % length) + length) % length) / step;
	}
	return {
		id,
		length,
		curve(s) {
			return bend[Math.floor(index(s)) % n];
		},
		at(s, x = 0) {
			const t = index(s),
				i = Math.floor(t) % n,
				j = (i + 1) % n;
			return p[i]
				.clone()
				.lerp(p[j], t % 1)
				.addScaledVector(right[i], x * (1 - (t % 1)))
				.addScaledVector(right[j], x * (t % 1));
		},
	};
}
const ratios = [0, 3.4, 2.23, 1.61, 1.24, 1, 0.81];
const handling = [
	{ grip: 1.43, response: 31, transfer: 0.32, stability: 4.6, guide: 0.78 },
	{ grip: 1.24, response: 24, transfer: 0.58, stability: 3.4, guide: 0.57 },
	{ grip: 1, response: 20, transfer: 0.94, stability: 1.8, guide: 0.21 },
];
export function race(cfg) {
	const track = route(cfg.track),
		opponents = cfg.mode <= 1 ? cfg.count : cfg.mode === 2 ? 6 : 0;
	const bots = Array.from({ length: opponents }, (_, i) => ({
		s: cfg.mode === 2 ? ((i + 0.5) * track.length) / 6 : -7 * (1 + (i >> 1)),
		x: i % 2 ? 3 : -3,
		speed: cfg.mode === 2 ? 16 : 0,
		i,
	}));
	return {
		cfg,
		track,
		bots,
		car: cfg.car,
		s: 0,
		x: 0,
		angle: 0,
		slide: 0,
		steer: 0,
		load: 0,
		rpm: 950,
		gear: 1,
		shift: 0,
		speed: 0,
		slip: 0,
		throttle: 0,
		rain: 0,
		time: 0,
		lapStart: 0,
		lap: 1,
		cp: 0,
		damage: 0,
		score: 0,
		combo: 1,
		hit: false,
		position: 1,
		traffic: 100,
		record: [],
		laps: [],
		finished: false,
	};
}
export function change(r, d) {
	if (!r.shift) {
		r.gear = clamp(r.gear + d, 1, 6);
		r.shift = 0.17;
	}
}
function rivals(r, dt) {
	const { bots, cfg, track } = r,
		L = track.length;
	r.position = 1;
	r.traffic = 100;
	for (const b of bots) {
		const gap = ((((b.s - r.s) % L) + 1.5 * L) % L) - L / 2;
		let target =
			cfg.mode === 2
				? 16 + b.i
				: [41, 52, 68][cfg.difficulty] + Math.sin(b.i * 7) * 3;
		const grip =
			[7.5, 10.6, 13][cfg.difficulty] *
			(1 - 0.24 * r.rain) *
			(1 + 0.04 * Math.sin(3 + b.i * 4));
		for (let j = 0; j < 105; j += 7)
			target = Math.min(
				target,
				Math.sqrt(
					grip / (0.0002 + Math.abs(track.curve(b.s + j))) + j * grip * 1.7,
				),
			);
		let lane =
			cfg.mode === 2
				? b.i % 2
					? 3
					: -3
				: clamp(-track.curve(b.s + 24) * 180, -3, 3) + Math.cos(b.i * 3) * 1.7;
		for (const other of [r, ...bots]) {
			if (other === b) continue;
			const d = other === r ? -gap : other.s - b.s;
			if (d >= -4 && d < 19 && Math.abs(lane - other.x) < 2.8)
				lane = clamp(other.x + (b.x >= other.x ? 3 : -3), -6, 6);
			if (d > 1 && d < 8 && Math.abs(b.x - other.x) < 2.1)
				target = Math.min(target, Math.max(0, other.speed - 2));
		}
		if (gap > -7 && gap < 15 && Math.abs(b.x - r.x) < 3.6) {
			const side =
				Math.abs(r.x) > 4 ? -Math.sign(r.x) : Math.sign(b.x - r.x || 1);
			lane = clamp(r.x + side * 3.3, -6.5, 6.5);
		}
		b.x += clamp(lane - b.x, -dt * 4, dt * 4);
		b.speed += clamp(
			target - b.speed,
			-dt * 10,
			dt * (4.1 + cfg.difficulty * 1.45),
		);
		b.s += b.speed * dt;
		if (b.s > r.s) r.position++;
		if (Math.abs(gap) < 30 && Math.abs(gap) < Math.abs(r.traffic))
			r.traffic = Math.sign(b.x - r.x || 1) * Math.hypot(gap, b.x - r.x);
		const separation = gap + b.speed * dt;
		if (Math.abs(separation) < 4.4 && Math.abs(r.x - b.x) < 1.98) {
			const f =
				Math.abs(r.x) > 5.5 ? Math.sign(r.x) : Math.sign(r.x - b.x || 1);
			b.x = r.x - f * 2.1;
			r.slide -= f * 1.2;
			if (separation > 0) r.speed = Math.min(r.speed, b.speed);
			else b.speed = Math.min(b.speed, Math.max(0, r.speed));
			impact(r, 2);
		}
	}
}
function impact(r, p) {
	if (!r.cool) {
		r.hit = true;
		r.damage = Math.min(100, r.damage + p);
		r.cool = 0.42;
		r.combo = 1;
	}
}
export function drive(r, input, dt) {
	if (r.finished) return;
	const { cfg, track } = r,
		model = cars[r.car],
		profile = handling[cfg.handling],
		{ engine, brakes, suspension, tires, tune } = cfg.parts;
	r.cool = Math.max(0, (r.cool || 0) - dt);
	r.time += dt;
	const w =
		cfg.weather === 5
			? [0, 1, 2, 3, 4, 1][Math.floor(r.time / 36) % 6]
			: cfg.weather;
	r.fog = w === 4;
	r.cloud = w !== 0;
	r.rain += ([0, 0, 0.44, 1, 0][w] - r.rain) * Math.min(1, dt * 1.3);
	const v = Math.abs(r.speed),
		rev = input.down && r.speed <= 0.1 && !input.up;
	r.brake = !!((input.down && r.speed > 0.1) || (input.up && r.speed < -0.1));
	r.gravel = Math.abs(r.x) > 6.9;
	r.shift = Math.max(0, r.shift - dt);
	if (rev) r.gear = -1;
	else if (r.gear < 0 && input.up) r.gear = 1;
	const ratio = (ratios[r.gear] || 3.2) * 3.65;
	r.rpm = clamp(v * ratio * 27, 950, 8200);
	if (!cfg.manual && r.gear > 0) {
		if (r.rpm > 7300 && r.gear < 6) change(r, 1);
		else if (r.rpm < 3300 && r.gear > 1) change(r, -1);
	}
	r.throttle = Number(
		!!(input.up || rev) && !r.brake && !r.shift && r.rpm < 8100,
	);
	const grip =
		model.grip *
		9.81 *
		(1 + 0.055 * tires) *
		profile.grip *
		(r.gravel ? 0.68 : 1) *
		(1 - r.rain * 0.31);
	const force =
		((model.torque *
			(1 + 0.09 * engine) *
			(1 - 0.36 * ((r.rpm - 5100) / 4400) ** 2) *
			ratio *
			0.89) /
			(0.35 * model.mass)) *
		r.throttle;
	const command = Number(!!input.right) - Number(!!input.left);
	const reversing = command * r.steer < 0;
	const rate = reversing ? 46 : command ? profile.response : 33;
	r.steer += (command - r.steer) * (1 - Math.exp(-rate * dt));
	const turn = Math.abs(r.steer) * Math.min(1, v / 12);
	const traction = grip * (0.83 - (cfg.tc ? 0.24 * turn : 0));
	const spin = cfg.tc ? 0 : Math.max(0, force - traction);
	const braking = r.brake
		? Math.min(
				grip * (cfg.abs ? 0.96 - 0.16 * turn : 1),
				(cfg.abs ? 10 : 8) + brakes * 0.9,
			)
		: 0;
	const accel = Math.min(force, traction) * (rev ? -1 : 1),
		resist =
			0.26 +
			v * v * 0.00031 +
			(!r.throttle ? 0.07 * ratio : 0) +
			(r.gravel ? 3.6 : 0) +
			(input.hand ? 3.2 : 0) +
			braking;
	r.speed += accel * dt;
	r.speed = Math.sign(r.speed) * Math.max(0, Math.abs(r.speed) - resist * dt);
	const bend = track.curve(r.s),
		bias = 1 + tune * 0.085;
	const speed = Math.abs(r.speed),
		sign = Math.sign(r.speed);
	// A 2.74 m wheelbase with increasing turn radius limits high-speed steering lock.
	const lock = Math.atan(2.74 / (4.1 + (speed * speed) / 18));
	const wheel = (lock * r.steer * model.turn * bias * cfg.sensitivity) / 100;
	const request = (Math.tan(wheel) * speed * speed) / 2.74;
	const longitudinal = (accel * sign - braking) / grip;
	r.load +=
		(longitudinal - r.load) * (1 - Math.exp(-dt * (8 + suspension * 2)));
	const reserve = Math.sqrt(
		Math.max(0.15, 1 - profile.transfer * longitudinal ** 2),
	);
	const balance = 1 - profile.transfer * Math.abs(r.load) * 0.13;
	const limit =
		grip *
		reserve *
		balance *
		(input.hand ? 0.55 : r.brake && !cfg.abs ? 0.68 : 1);
	// Assist fades with driver input and never targets a particular lane.
	const assist = cfg.assist && !input.hand && r.speed > 0;
	const travel = (Math.cos(r.angle) * r.speed) / Math.max(0.55, 1 - r.x * bend);
	const roadYaw = bend * travel;
	const guide = assist ? profile.guide * (1 - Math.abs(r.steer)) : 0;
	const correction = guide * (roadYaw - r.angle * profile.stability) * speed;
	const demand = request + clamp(correction, -limit * guide, limit * guide);
	const lateral = clamp(demand, -limit, limit);
	const yaw = speed > 0 ? (sign * lateral) / speed : 0;
	r.angle = clamp(r.angle + (yaw - roadYaw) * dt, -0.91, 0.91);
	const drift = (input.hand ? Math.min(speed, 21) : spin) * r.steer * bias;
	const damping = input.hand
		? 6
		: profile.stability * 2.5 + suspension + (reversing ? 4 : 0);
	r.slide += (drift - r.slide) * (1 - Math.exp(-damping * dt));
	r.slip = clamp(
		(Math.max(0, Math.abs(demand) - limit) * 0.044 +
			Math.abs(r.slide) * 0.115 +
			spin * 0.13) *
			Math.min(1, speed / 10),
		0,
		1,
	);
	r.x += Math.sin(r.angle) * r.speed * dt;
	r.s += travel * dt;
	if (Math.abs(r.x) > 7.86) {
		const f = Math.sign(r.x);
		const normal = Math.abs(Math.sin(r.angle) * r.speed);
		r.x = f * 7.83;
		if (!r.cool) r.speed *= 0.96 * Math.cos(r.angle);
		impact(r, normal * 0.65);
		r.angle = -f * Math.min(0.16, 0.05 + Math.abs(r.angle) * 0.2) * sign;
		r.slide = 0;
	}
	rivals(r, dt);
	const L = track.length;
	r.zone = Math.abs(bend) > 0.004;
	if (cfg.mode === 4 && r.zone && r.slip > 0.3 && v > 7 && !r.cool) {
		r.combo = Math.min(5, r.combo + dt * 0.58);
		r.score += r.combo * dt * v * r.slip * 12;
	} else r.combo = Math.max(1, r.combo - dt * 0.68);
	if (cfg.mode === 3) {
		r.trace ??= [];
		if (r.time - r.lapStart >= r.trace.length * 0.1 && r.trace.length < 3000)
			r.trace.push([
				Math.round((r.s - (r.lap - 1) * L) * 100) / 100,
				Math.round(r.x * 100) / 100,
			]);
	}
	if (r.s >= (r.lap - 1 + (r.cp + 1) / 4) * L) {
		r.cp++;
		if (r.cp === 4) {
			const lapTime = r.time - r.lapStart;
			if (cfg.mode === 3 && lapTime < Math.min(...r.laps)) {
				r.ghostLap = r.trace;
			}
			r.trace = [];
			r.laps.push(lapTime);
			r.lapStart = r.time;
			r.cp = 0;
			if (r.lap >= cfg.laps && cfg.mode !== 2) r.finished = true;
			else r.lap++;
		}
	}
}
