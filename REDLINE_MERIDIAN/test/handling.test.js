import test from "node:test";
import assert from "node:assert/strict";
import { race, drive, tracks } from "../src/race.js";
import { load } from "../src/save.js";
function road(speed, options = {}) {
	const save = load();
	const r = race({
		...save,
		parts: save.builds[0],
		mode: 3,
		track: 0,
		weather: 0,
		laps: 1,
		...options,
	});
	r.track.curve = () => 0;
	r.speed = speed;
	return r;
}
function step(r, count, keys) {
	for (let i = 0; i < count; i++) drive(r, keys, 1 / 120);
}
test("Straight acceleration has no lateral creep", () => {
	const r = road(0);
	step(r, 480, { up: true });
	assert.ok(r.speed > 20);
	assert.equal(r.x, 0);
});
test("Immediate low-speed steering both ways; tight turning and smooth release", () => {
	for (const sign of [-1, 1]) {
		const r = road(4),
			keys = sign < 0 ? { left: true } : { right: true };
		step(r, 1, keys);
		assert.ok(sign * r.steer > 0.1 && sign * r.angle > 0);
		step(r, 35, keys);
		assert.ok(sign * r.angle > 0.12);
		step(r, 1, {});
		assert.ok(sign * r.steer > 0.2);
		step(r, 14, {});
		assert.ok(Math.abs(r.steer) < 0.04);
	}
});
test("Rapid reversal crosses neutral within 25 ms", () => {
	const r = road(22);
	step(r, 36, { right: true });
	step(r, 3, { left: true });
	assert.ok(r.steer < 0);
	step(r, 9, { left: true });
	assert.ok(r.steer < -0.7);
});
test("Medium and high speed: decreasing yaw, useful grip and no unintended drift", () => {
	const mid = road(22),
		fast = road(45);
	for (const r of [mid, fast]) {
		step(r, 36, { right: true });
		assert.ok(r.x > 0.29 && r.slip < 0.3);
		assert.ok(r.angle > 0.05 && r.angle < 0.24);
	}
	assert.ok(mid.angle > fast.angle);
});
test("Braking and accelerating while cornering", () => {
	for (const brake of [true, false]) {
		const r = road(22);
		step(r, 48, { left: true, up: !brake, down: brake });
		assert.ok(r.x < -0.35);
		assert.ok(brake ? r.speed < 22 : r.speed > 22);
		assert.ok(r.slip < 0.3);
	}
});
test("Handbrake initiates drift; release restores grip", () => {
	const r = road(24);
	step(r, 42, { right: true, hand: true });
	assert.ok(r.slip > 0.5);
	step(r, 72, {});
	assert.ok(r.slip < 0.1 && Math.abs(r.slide) < 0.5 && r.damage === 0);
});
test("Glancing contact preserves forward momentum and steers clear", () => {
	const r = road(28);
	r.x = 7.85;
	r.angle = 0.1;
	step(r, 1, {});
	assert.ok(r.hit && r.speed > 23);
	step(r, 60, { left: true });
	assert.ok(r.x < 7 && r.damage < 5);
});
test("Sport default with distinct arcade and simulation response", () => {
	assert.equal(load().handling, 1);
	const angles = [0, 1, 2].map((handling) => {
		const r = road(30, { handling });
		step(r, 30, { right: true });
		return r.angle;
	});
	assert.ok(angles[0] > angles[1] && angles[1] > angles[2]);
});
test("Sport completes each circuit on digital controls without contact", () => {
	const save = load();
	for (const track of tracks.keys()) {
		const r = race({
			...save,
			parts: save.builds[0],
			mode: 3,
			track,
			weather: 0,
			laps: 1,
		});
		// A test driver makes one keyboard decision every 150 ms, never adjusting the car directly.
		for (let i = 0; i < 600 && !r.finished; i++) {
			const demand =
				r.track.curve(r.s + 6) * r.speed ** 2 * 0.55 -
				r.angle * r.speed * 3 -
				r.x * 2;
			let target = 39;
			for (let d = 0; d < 100; d += 4)
				target = Math.min(
					target,
					Math.sqrt(10 / (0.0001 + Math.abs(r.track.curve(r.s + d))) + 12 * d),
				);
			step(r, 18, {
				up: r.speed < target,
				down: r.speed > target + 1,
				left: demand < -3,
				right: demand > 3,
			});
			assert.ok(Math.abs(r.x) < 6.9, tracks[track]);
		}
		assert.ok(r.finished && r.damage === 0, tracks[track]);
	}
});
