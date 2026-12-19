import { View } from "./view.js";
import {
	race,
	drive,
	change,
	cars,
	tracks,
	modes,
	weather,
	clamp,
} from "./race.js";
import { load, write, colors, payout, snapshot } from "./save.js";
import { Sound } from "./audio.js";
const $ = (id) => document.getElementById(id),
	ui = $("ui"),
	save = load(),
	sound = new Sound(),
	canvas = $("road");
let view;
try {
	view = new View(canvas);
} catch (error) {
	ui.innerHTML =
		'<section class="center"><h1>Graphics unavailable</h1><p>Enable hardware acceleration in a WebGL 2 browser, then reload.</p></section>';
	throw error;
}
const icons = {
	Continue: "M6 3L21 12 6 21Z",
	Career:
		"M7 3H17V9Q17 15 12 15T7 9ZM7 5H3Q3 12 8 12M17 5H21Q21 12 16 12M12 15V20M8 21H16",
	"Quick Race":
		"M4 21V3M4 4Q8 1 12 4T21 4V15Q17 18 12 15T4 15M4 9L20 10M10 4V14M15 6V16",
	"Free Drive": "M12 2A10 10 0 1 1 11.9 2M16.5 7.5L14 14 7.5 16.5 10 10Z",
	Garage: "M2 21V7L12 2 22 7V21M6 20V10H18V20M6 14H18M6 18H18",
	Settings:
		"M4 6H8M12 6H21M4 12H14M18 12H21M4 18H7M11 18H21M8 4H12V8H8ZM14 10H18V14H14ZM7 16H11V20H7Z",
	"Exit Game": "M10 3H4V21H10M10 12H22M17 7L22 12 17 17",
	driver:
		"M3 16V11A9 9 0 0 1 21 11V12H10L12 16H21V19L13 21 4 19ZM4 10H7M15 6L18 9",
};
const svg = (k) =>
	`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[k]}"/></svg>`;
const names = Object.keys(icons).slice(0, 7),
	num = (n) => n.toLocaleString("en-US"),
	fmt = (t) => `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, "0")}`;
let screen = "",
	r = null,
	focus = 0,
	cam = 0,
	count = 0,
	timer,
	prev = 0,
	bank = 0,
	keys = {},
	drag,
	lastSave = 0,
	tab = 0,
	prize = 0,
	replay = 0;
const cfg = {
	track: 0,
	mode: 1,
	laps: 1,
	count: 3,
	difficulty: 0,
	weather: 0,
	light: 0,
};
function toast(msg) {
	$("notice").textContent = msg;
	clearTimeout(timer);
	timer = setTimeout(() => ($("notice").textContent = ""), 2100);
}
function persist() {
	if (!write(save)) toast("Storage unavailable · Session only");
}
function remember() {
	if (r && !r.finished) {
		save.checkpoint = snapshot(r);
		persist();
	}
}
const unlocked = (i) => save.completed.length >= [0, 1, 3][i];
const button = (name, action, cls = "secondary", disabled = false) =>
	`<button class="${cls}" data-do="${action}" ${disabled ? "disabled" : ""}>${name}</button>`;
const select = (label, key, choices, value) =>
	`<label>${label}<select data-key="${key}">${choices
		.map((choice, i) => {
			const [v, text] = Array.isArray(choice) ? choice : [i, choice];
			return `<option value="${v}" ${Number(value) === v ? "selected" : ""}>${text}</option>`;
		})
		.join("")}</select></label>`;
const carChoice = () =>
	select(
		"Vehicle",
		"car",
		cars.flatMap((m, i) => (unlocked(i) ? [[i, m.name]] : [])),
		save.car,
	);
function shell(content, hints = "") {
	ui.innerHTML = `<header><div class="brand" aria-label="Redline Meridian"><span class="mark"><i></i><i></i><i></i></span><div><b>REDLINE</b><small>MERIDIAN</small></div></div><div class="profile"><div class="wallet"><i>CR</i><span id="wallet">${num(save.credits)}</span></div><div class="identity"><div class="badge">${svg("driver")}</div><div>Driver 01<br><small>Level ${String(save.completed.length + 1).padStart(2, "0")}</small></div></div></div></header>${content}<footer><div class="row">${hints || '<span class="hint"><kbd>ESC</kbd> Back</span><span class="hint"><kbd>TAB</kbd> Navigate</span>'}</div><div class="status">${write(save) ? "Local save" : "Session only"}</div></footer>`;
}
function panel(
	title,
	body,
	kicker = "Meridian",
	center = false,
	back = "home",
) {
	shell(
		`<section class="${center ? "center" : ""}"><div class="eyebrow">${kicker}</div><h1>${title}</h1>${body}${back ? button("‹ &nbsp; Back", back, "back") : ""}</section>`,
	);
}
const held = new Set();
const taps = new Set();
function state(name, cls = "") {
	held.clear();
	taps.clear();
	screen = name;
	document.body.className = cls;
	keys = {};
}
function showroom() {
	view.setup(save, null);
}
function home() {
	if (r && !r.finished) remember();
	r = null;
	state("home");
	showroom();
	const m = cars[save.car];
	shell(
		`<nav>${names.map((n, i) => `${i === 5 ? "<hr>" : ""}<button data-do="menu${i}" class="${i >= 5 ? "minor " : ""}${i === focus ? "active" : ""}">${svg(n)}${n}</button>`).join("")}</nav><div class="carinfo"><div class="muted">Current vehicle</div><strong><span class="class">${m.class}</span>${m.name}</strong></div>`,
		'<span class="hint"><kbd>↑ ↓</kbd> Navigate</span><span class="hint"><kbd>ENTER</kbd> Select</span><span class="hint"><kbd>G</kbd> Garage</span>',
	);
}
function highlight(i) {
	focus = (i + 7) % 7;
	ui.querySelectorAll("nav button").forEach((b, j) => {
		b.classList.toggle("active", j === focus);
	});
}
function setup(mode) {
	state("setup");
	cfg.mode = mode;
	const career = mode === 0,
		solo = mode > 1;
	if (career) cfg.track = Math.min(cfg.track, save.completed.length);
	const record = mode === 3 ? save.best[cfg.track] : save.scores[cfg.track];
	panel(
		modes[mode],
		(career
			? `<p>Finish in the top three to advance. Win podiums on 1 and 3 different courses to unlock cars. ${save.completed.length}/7 cleared.</p>`
			: select(
					"Mode",
					"mode",
					modes.slice(1).map((n, i) => [i + 1, n]),
					mode,
				)) +
			carChoice() +
			select(
				"Route",
				"track",
				tracks
					.map((t, i) =>
						career && save.completed.includes(i) ? `${t} · Clear` : t,
					)
					.slice(0, career ? save.completed.length + 1 : 7),
				cfg.track,
			) +
			(!solo
				? select(
						"Difficulty",
						"difficulty",
						["Club", "Sport", "Pro"],
						cfg.difficulty,
					) +
					(career
						? ""
						: select(
								"Opponents",
								"count",
								[1, 2, 3, 4, 5, 6].map((i) => [i, i]),
								cfg.count,
							))
				: "") +
			(mode === 2 || career
				? ""
				: select(
						"Laps",
						"laps",
						[1, 2, 3].map((i) => [i, i]),
						cfg.laps,
					)) +
			select("Weather", "weather", weather, cfg.weather) +
			select("Start time", "light", ["Day", "Sunrise", "Night"], cfg.light) +
			(mode === 4
				? `<p>Slide through bends to build a combo. Best: ${num(record || 0)} pts</p>`
				: mode === 3
					? `<p>Best lap: ${record ? fmt(record) : "No record"}</p>`
					: "") +
			button(mode === 2 ? "Start drive" : "Start event", "start", "primary"),
		career ? `Event 0${cfg.track + 1} / 07` : "Event setup",
	);
}
function garage() {
	state("garage", "garage");
	const p = save.builds[save.car];
	panel(
		"Garage",
		carChoice() +
			`<p>${cars[save.car].motor} · ${cars[save.car].mass} kg</p><div class="chips">${colors.map((color, i) => `<button aria-label="${["Red", "Orange", "White", "Graphite", "Blue", "Teal", "Violet"][i]} paint" class="${p.color === color ? "chosen" : ""}" data-do="paint${i}" style="background:${color}"></button>`).join("")}</div>` +
			select("Finish", "finish", ["Metallic", "Matte", "Gloss"], p.finish) +
			select("Rims", "rims", ["Split 5", "Silver 9", "Bronze 7"], p.rims) +
			select(
				"Steering",
				"tune",
				[
					[-1, "Stable"],
					[0, "Balanced"],
					[1, "Agile"],
				],
				p.tune,
			) +
			["engine", "brakes", "suspension", "tires"]
				.map((k) =>
					button(
						`${k} · ${p[k]}/3 <span>${p[k] === 3 ? "Max" : `+ ${num(1500 * (p[k] + 1))} CR`}</span>`,
						`buy${k}`,
						"secondary",
						p[k] === 3 || save.credits < 1500 * (p[k] + 1),
					),
				)
				.join("") +
			button("Rotate vehicle &nbsp; ↻", "rotate") +
			"<p>Drag across the car to orbit or tilt the camera.</p>",
		`${cars[save.car].class} / Customization`,
	);
}
function settings() {
	state("settings", "overlay");
	const option = (n, k, v) => select(n, k, v, save[k]),
		range = (n, k, min = 0, max = 100) =>
			`<label>${n} <input data-key="${k}" type="range" min="${min}" max="${max}" value="${save[k]}"><output>${save[k]}</output></label>`;
	panel(
		"Settings",
		select(
			"Category",
			"tab",
			["Display", "Driving", "Audio", "Controls"],
			tab,
		) +
			[
				option("Graphics", "quality", [
					"Very low",
					"Low",
					"Medium",
					"High",
					"Ultra",
				]) +
					range("Resolution", "resolution", 50, 120) +
					option("FPS cap", "cap", [
						[30, 30],
						[60, 60],
						[90, 90],
						[120, 120],
					]) +
					option("Units", "mph", ["KM/H", "MPH"]) +
					range("Camera lag response", "camera", 20) +
					(location.protocol.startsWith("http")
						? '<a href="/REDLINE_MERIDIAN.zip" download>Download offline ZIP ↓</a>'
						: ""),
				option("Driving difficulty", "handling", [
					"Arcade",
					"Sport",
					"Simulation",
				]) +
					option("Transmission", "manual", ["Auto", "Manual"]) +
					option("Steering assistance", "assist", ["Off", "On"]) +
					option("ABS", "abs", ["Off", "On"]) +
					option("Traction control", "tc", ["Off", "On"]) +
					range("Steering sensitivity", "sensitivity", 45, 125),
				["master", "engine", "effects", "music"]
					.map((k) => range(k, k))
					.join("") + "<p>Original synthesized engines, effects and music.</p>",
				`<p>W / ↑ Accelerate · S / ↓ Brake, then reverse<br>A D / ← → Steer · Space Handbrake<br>Q / E Shift down / up in Manual<br>C Cycle cameras · R Return to center<br>Esc Pause / back · G Garage from menu</p>`,
			][tab],
		"Preferences",
		true,
		r ? "pause" : "home",
	);
}
function start(config, resume = false) {
	state("loading", "overlay");
	ui.innerHTML = '<div class="splash">Loading…</div>';
	requestAnimationFrame(() =>
		requestAnimationFrame(() => {
			save.car = config.car;
			save.last = config;
			cam = 0;
			lastSave = 0;
			r = race(config);
			if (resume) Object.assign(r, structuredClone(save.checkpoint));
			else save.checkpoint = null;
			for (const key of [
				"handling",
				"sensitivity",
				"manual",
				"assist",
				"abs",
				"tc",
			])
				r.cfg[key] = save[key];
			view.setup(save, r);
			count = config.mode === 2 || resume ? 0 : 3;
			persist();
			play();
		}),
	);
}
function launch() {
	start({
		...cfg,
		car: save.car,
		parts: { ...save.builds[save.car] },
		...(cfg.mode === 0
			? {
					laps: 1 + Number(cfg.track > 3),
					count: 3 + Math.floor(cfg.track / 2),
				}
			: {}),
	});
}
function play() {
	state("play", "playing");
	bank = 0;
	ui.innerHTML =
		'<div class="hud"><div id="stats"></div><button data-do="pause">Esc &nbsp; Pause</button><div class="right" id="times"></div><canvas id="map" width="250" height="250"></canvas><div id="count"></div><div class="guide">WASD &nbsp; Drive &nbsp; / &nbsp; SPACE &nbsp; Drift &nbsp; / &nbsp; C &nbsp; Camera &nbsp; / &nbsp; R &nbsp; Reset</div><div id="speed"></div></div>';
	hud();
}
function pause() {
	state("pause", "overlay");
	remember();
	panel(
		"Paused",
		button("Resume", "resume", "primary") +
			button("Restart", "restart") +
			button("Settings", "settings") +
			button("Save & quit to menu", "home"),
		tracks[r.cfg.track],
		true,
		null,
	);
}
function result() {
	state("result", "overlay");
	const mode = r.cfg.mode;
	panel(
		mode === 4
			? `${Math.floor(r.score)} pts`
			: mode === 3
				? fmt(Math.min(...r.laps))
				: `Position ${r.position} / ${r.bots.length + 1}`,
		`<p>${tracks[r.cfg.track]} · ${fmt(r.time)} · +${num(prize)} CR</p>` +
			(mode === 0 && r.position <= 3
				? `<p>Podium · ${save.completed.length}/7 courses cleared</p>`
				: "") +
			button("Race again", "restart", "primary") +
			(r.record.length ? button("Cinematic replay", "replay") : "") +
			button("Main menu", "home"),
		"Event complete",
		true,
		null,
	);
}
function action(id) {
	sound.start();
	if (id.startsWith("menu")) {
		focus = +id.slice(4);
		return [
			() => {
				if (save.checkpoint) start(save.checkpoint.cfg, true);
				else if (save.last) start(save.last);
				else {
					cfg.track = 0;
					cfg.mode = 0;
					launch();
				}
			},
			() => {
				cfg.track = Math.min(6, save.completed.length);
				setup(0);
			},
			() => setup(1),
			() => setup(2),
			garage,
			settings,
			() => {
				state("exit", "overlay");
				panel(
					"Game closed",
					"<p>You can close this tab now.</p>" +
						button("Return to game", "home", "primary"),
					"Redline / Meridian",
					true,
					null,
				);
			},
		][focus]();
	}
	if (id.startsWith("paint") || id.startsWith("buy")) {
		const p = save.builds[save.car];
		if (id.startsWith("paint")) p.color = colors[+id.slice(5)];
		else {
			const k = id.slice(3),
				price = (p[k] + 1) * 1500;
			if (p[k] >= 3 || save.credits < price) return;
			save.credits -= price;
			p[k]++;
		}
		persist();
		showroom();
		garage();
		return;
	}
	const actions = {
		home,
		pause,
		settings,
		resume: play,
		start: launch,
		restart: () => start(r.cfg),
		rotate: () => {
			view.angle += piHalf;
		},
		replay: () => {
			replay = 0;
			state("replay", "playing");
			ui.innerHTML =
				'<div class="hud">Cinematic replay<br><button data-do="result">End replay</button></div>';
		},
		result,
	};
	actions[id]?.();
}
const piHalf = Math.PI / 2;
ui.onclick = (e) => {
	const b = e.target.closest("[data-do]");
	if (b) action(b.dataset.do);
};
ui.onpointerover = ui.onfocusin = (e) => {
	const b = e.target.closest("nav button");
	if (b) highlight(+b.dataset.do.slice(4));
};
ui.oninput = (e) => {
	if (e.target.type === "range") {
		const { value, dataset } = e.target;
		save[dataset.key] = +value;
		e.target.nextElementSibling.textContent = value;
	}
};
ui.onchange = (e) => {
	const k = e.target.dataset.key,
		v = +e.target.value;
	if (!k) return;
	sound.start();
	if (k === "tab") {
		tab = v;
		settings();
		return;
	}
	if (k === "car") save.car = v;
	else if (screen === "setup") cfg[k] = v;
	else if (screen === "garage") save.builds[save.car][k] = v;
	else {
		save[k] = v;
		if (r && k in r.cfg) r.cfg[k] = v;
	}
	persist();
	if (screen === "garage" || k === "car") showroom();
	if (screen === "garage") garage();
	if (screen === "setup" && ["mode", "track"].includes(k)) setup(cfg.mode);
	if (["quality", "resolution"].includes(k)) view.setup(save, r);
};
ui.onpointerdown = (e) => {
	if (screen === "garage" && !e.target.closest("section")) {
		drag = [e.clientX, e.clientY];
		ui.setPointerCapture(e.pointerId);
	}
};
ui.onpointermove = (e) => {
	if (drag) {
		view.angle += (e.clientX - drag[0]) * 0.011;
		view.height = clamp(view.height + (drag[1] - e.clientY) * 0.013, -0.8, 4);
		drag = [e.clientX, e.clientY];
	}
};
ui.onpointerup = ui.onpointercancel = () => {
	drag = null;
};
const controls = {
	KeyW: "up",
	ArrowUp: "up",
	KeyS: "down",
	ArrowDown: "down",
	KeyA: "left",
	ArrowLeft: "left",
	KeyD: "right",
	ArrowRight: "right",
	Space: "hand",
};
window.onkeydown = (e) => {
	const k = e.code;
	if (screen === "play" && controls[k]) e.preventDefault();
	if (e.repeat) return;
	sound.start();
	if (screen === "home") {
		if (k === "ArrowUp" || k === "ArrowDown") {
			highlight(focus + (k === "ArrowUp" ? -1 : 1));
			e.preventDefault();
		}
		if (k === "Enter" || k === "Space") {
			e.preventDefault();
			action(`menu${focus}`);
		}
		if (k === "KeyG") garage();
		return;
	}
	if (k === "Escape") {
		if (screen === "play") pause();
		else if (screen === "pause") play();
		else if (screen === "settings" && r) pause();
		else if (screen === "replay") result();
		else if (screen !== "loading") home();
		return;
	}
	if (screen !== "play") return;
	if (controls[k]) {
		held.add(k);
		taps.add(controls[k]);
		keys[controls[k]] = true;
	}
	if (k === "KeyC") {
		cam = (cam + 1) % 6;
		view.snap = true;
		toast(["Chase", "Close", "Hood", "Cockpit", "Bumper", "Trackside"][cam]);
	}
	if (k === "KeyR") {
		Object.assign(r, {
			x: 0,
			angle: 0,
			speed: 0,
			slide: 0,
			gear: 1,
			steer: 0,
			load: 0,
		});
		view.snap = true;
	}
	if (save.manual && (k === "KeyE" || k === "KeyQ"))
		change(r, k === "KeyE" ? 1 : -1);
};
function release(action) {
	for (const code of held) if (controls[code] === action) return;
	delete keys[action];
}
window.onkeyup = (e) => {
	if (!held.delete(e.code)) return;
	const action = controls[e.code];
	if (!taps.has(action)) release(action);
};
window.onblur = () => {
	if (screen === "play") pause();
};
window.onpagehide = remember;
window.onresize = () => view.resize();
function hud() {
	const { cfg, track } = r,
		free = cfg.mode === 2;
	$("stats").innerHTML =
		`<div class="row"><b>${cfg.mode < 2 ? `P${r.position} / ${r.bots.length + 1}` : modes[cfg.mode]}</b><span>${free ? tracks[cfg.track] : `Lap ${r.lap} / ${cfg.laps}`}</span></div>${free ? "" : `<small>Gate ${r.cp + 1} / 4 &nbsp; ${clamp(Math.floor((r.s * 100) / track.length / cfg.laps), 0, 100)}%</small>`}`;
	$("times").innerHTML = free
		? ""
		: `<b>${fmt(r.time)}</b><br>Lap ${fmt(r.time - r.lapStart)}${cfg.mode === 4 ? `<br>${r.zone ? "Drift zone" : "Link corners"} · ${Math.floor(r.score)} pts × ${r.combo.toFixed(1)}` : ""}`;
	$("count").textContent =
		count > 0 ? Math.ceil(count) : r.time < 0.8 && !free ? "GO" : "";
	$("speed").innerHTML =
		`<strong>${r.gear < 0 ? "R" : r.gear}</strong><b>${Math.round(Math.abs(r.speed) * (save.mph ? 2.237 : 3.6))}</b> ${save.mph ? "MPH" : "KM/H"}<meter min="0" max="8200" value="${r.rpm}"></meter><small>${Math.floor(r.rpm)} RPM &nbsp; Damage ${Math.round(r.damage)}%</small>`;
	const g = $("map").getContext("2d"),
		scale = 111 / (track.length / 4.35);
	g.clearRect(0, 0, 250, 250);
	g.lineWidth = 6;
	g.strokeStyle = "#ffffffaa";
	g.beginPath();
	for (let i = 0; i <= 96; i++) {
		const v = track.at((track.length * i) / 96);
		g.lineTo(125 + v.x * scale, 125 + v.z * scale);
	}
	g.stroke();
	for (const b of [...r.bots, r]) {
		const v = track.at(b.s);
		g.fillStyle = b === r ? "#ff173a" : "white";
		g.beginPath();
		g.arc(
			125 + v.x * scale,
			125 + v.z * scale,
			b === r ? 10 : 5,
			0,
			Math.PI * 2,
		);
		g.fill();
	}
}
let lastDraw = 0;
let menuInterval = 33;
function frame(now) {
	requestAnimationFrame(frame);
	if (now - prev < 1000 / save.cap - 0.8) return;
	const dt = Math.min(0.2, (now - prev) * 0.001);
	prev = now;
	if (screen === "play") {
		if (count > 0) count -= dt;
		else {
			bank += dt;
			while (bank >= 1 / 120) {
				drive(r, keys, 1 / 120);
				for (const action of taps) release(action);
				taps.clear();
				bank -= 1 / 120;
			}
			if (
				r.cfg.mode !== 2 &&
				(!r.record.length || r.time - r.record.at(-1).time > 0.05)
			) {
				const { time, s, x, angle, slide, speed, rpm, gear, steer, brake } = r;
				r.record.push({
					bots: r.bots.map((b) => ({ ...b })),
					time,
					s,
					x,
					angle,
					slide,
					speed,
					rpm,
					gear,
					steer,
					brake,
				});
				if (r.record.length > 480) r.record.shift();
			}
			if (r.finished) {
				prize = payout(save, r);
				persist();
				result();
			} else if (r.time - lastSave > 5) {
				remember();
				lastSave = r.time;
			}
		}
		if (screen === "play") hud();
	}
	const playing = screen === "play";
	let current = r;
	if (screen === "replay") {
		replay += dt;
		const f = r.record.find((a) => a.time >= r.record[0].time + replay);
		if (!f) result();
		else current = { ...r, ...f };
	}
	const live = playing || screen === "replay";
	sound.update(
		dt,
		live
			? {
					...current,
					running: true,
					cockpit: cam === 3,
					city: r.cfg.track === 1,
				}
			: {
					running: false,
					car: save.car,
					speed: 0,
					rpm: 0,
					throttle: 0,
					rain: 0,
					traffic: 100,
					slip: 0,
				},
		save,
	);
	if (
		screen !== "loading" &&
		(live || drag || now - lastDraw >= menuInterval || view.snap)
	) {
		if (!live && lastDraw && dt > 0.12) menuInterval = 650;
		const elapsed = live ? dt : Math.min(1, (now - lastDraw) / 1000);
		lastDraw = now;
		view.render(
			live || !r ? elapsed : 0,
			current,
			save,
			screen === "replay" ? 5 : cam,
			screen === "garage" || screen === "setup",
		);
		view.snap = false;
	}
	if (r) r.hit = false;
}
home();
requestAnimationFrame(frame);
