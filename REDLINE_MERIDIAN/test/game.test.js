import test from "node:test";
import assert from "node:assert/strict";
import { drive, race, tracks, change } from "../src/race.js";
import { load, payout, snapshot } from "../src/save.js";
import { car } from "../src/car.js";
import { world } from "../src/world.js";
import { Scene } from "three";
function start(config = {}) {
	return race({
		...load(),
		weather: 0,
		track: 0,
		mode: 0,
		count: 3,
		laps: 1,
		difficulty: 0,
		parts: load().builds[0],
		...config,
	});
}
function run(r, t, input = {}) {
	for (let i = 0; i < t * 120; i++) drive(r, input, 1 / 120);
}
test("Rivals pass stationary player from a paired start", () => {
	const r = start();
	run(r, 10);
	assert.ok(r.bots.every((b) => b.s > 50));
});
test("Throttle, shifts, brake and reverse", () => {
	const r = start({ mode: 3 });
	run(r, 4, { up: true });
	assert.ok(r.gear > 1 && r.speed > 20);
	run(r, 5, { down: true });
	assert.ok(r.speed < 0);
	assert.equal(r.gear, -1);
	const m = start({ manual: true });
	change(m, 1);
	assert.equal(m.gear, 2);
	run(m, 1);
	change(m, -1);
	assert.equal(m.gear, 1);
});
test("Cornering, wet grip, drift and damage", () => {
	const r = start({ mode: 4, weather: 3 });
	run(r, 3, { up: true });
	assert.ok(r.rain > 0.9);
	run(r, 1, { up: true, hand: true, left: true });
	assert.ok(r.steer < 0 && r.slip > 0);
	run(r, 15, { up: true, right: true, hand: true });
	assert.ok(r.score > 0 && r.damage > 0);
});
test("Seven circuits close; checkpoint laps and rewards", () => {
	const save = load();
	for (let track = 0; track < tracks.length; track++) {
		const r = start({ track });
		assert.ok(r.track.at(0).distanceTo(r.track.at(r.track.length)) < 0.001);
		const scene = new Scene();
		world(scene, r.track, 0)(0, true, 1);
		assert.ok(scene.children.length > 5);
		run(r, 100, { up: true });
		assert.equal(r.laps.length, 1);
		assert.ok(r.finished);
		r.position = 2;
		payout(save, r);
	}
	assert.equal(save.completed.length, 7);
	assert.ok(save.credits > 12000);
});
test("Records and serializable event recovery", () => {
	for (const mode of [1, 2, 3, 4]) {
		const r = start({ mode });
		run(r, 4, { up: true });
		const copy = Object.assign(
			start({ mode }),
			JSON.parse(JSON.stringify(snapshot(r))),
		);
		run(copy, 1);
		run(r, 1);
		assert.equal(copy.s, r.s);
		if (mode === 2) continue;
		run(r, 100, { up: true });
		const save = load();
		payout(save, r);
		if (mode === 3) {
			assert.equal(save.best[0], r.time);
			assert.ok(save.ghosts[0].length > 100);
		}
		if (mode === 4) assert.equal(save.scores[0], Math.floor(r.score));
	}
});
test("All car bodies, rim and finish variants animate", () => {
	for (let i = 0; i < 3; i++) {
		const model = car(i, "#af1415", i, i);
		model.userData.update(0.1, 25, 1, true, true, 5600, 3);
		assert.ok(model.children.length >= 5);
	}
});
