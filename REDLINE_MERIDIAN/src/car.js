import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export function car(
	index,
	color = "#dc1020",
	finish = 0,
	rims = 0,
	simple = false,
) {
	const root = new T.Group(),
		body = new T.Group(),
		wheels = [],
		shift = [];
	root.add(body);
	const tuner = index === 1,
		hyper = index === 2,
		sides = [-1, 1],
		pi = Math.PI,
		V = T.Vector3;
	const mat = (color, metalness = 0, roughness = 0.4, extra = {}) =>
		new T.MeshStandardMaterial({
			color,
			metalness,
			roughness,
			side: T.DoubleSide,
			...extra,
		});
	const paint = mat(
			color,
			[0.64, 0.19, 0.32][finish],
			[0.225, 0.69, 0.11][finish],
		),
		black = mat(0x090b0f, 0.25, 0.32),
		rubber = mat(0x101014, 0, 0.83),
		steel = mat(0xbac1c7, 0.86, 0.26),
		alloy = mat([0x555862, 0xdde1e5, 0xba8749][rims], 0.78, 0.23),
		glass = mat(0x142030, 0.38, 0.095, {
			transparent: !simple,
			opacity: simple ? 1 : 0.57,
			depthWrite: simple,
		}),
		lamp = (c) => mat(c, 0.2, 0.22, { emissive: c }),
		led = lamp(0xc3eeff),
		red = lamp(0xff0712);
	function mesh(g, m, p = body, x = 0, y = 0, z = 0) {
		const o = new T.Mesh(g, m);
		o.position.set(x, y, z);
		p.add(o);
		return o;
	}
	const box = (m, x, y, z, w, h, d, p) =>
		mesh(new T.BoxGeometry(w, h, d), m, p, x, y, z);
	function oval(m, x, y, z, w, h, d) {
		const o = mesh(new T.SphereGeometry(1, 16, 10), m, body, x, y, z);
		o.scale.set(w, h, d);
		return o;
	}
	function line(m, r, ...pts) {
		mesh(
			new T.TubeGeometry(
				new T.CatmullRomCurve3(pts.map((a) => new V(...a))),
				simple ? 6 : 20,
				r,
				simple ? 5 : 8,
				false,
			),
			m,
		);
	}
	function skin(m, rows) {
		const pos = [],
			idx = [],
			n = rows[0].length;
		rows.forEach((row, i) => {
			row.forEach((v, j) => {
				const k = i * n + j;
				pos.push(...v);
				if (i && j) idx.push(k - n - 1, k - 1, k, k - n - 1, k, k - n);
			});
		});
		const g = new T.BufferGeometry();
		g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
		g.setIndex(idx);
		g.computeVertexNormals();
		mesh(g, m);
	}
	const reverse = lamp(0xeeeeff),
		signals = [lamp(0xff8000), lamp(0xff8000)],
		rotor = mat(0x656878, 0.68, 0.4, {
			emissive: 0xff2500,
			emissiveIntensity: 0,
		});
	let blink = 0;
	const axle = 1.37,
		arch = (z) => Math.abs(Math.abs(z) - axle),
		bump = (z, c, w) => Math.exp(-(((z - c) / w) ** 2)),
		width = (z) =>
			0.897 +
			0.092 * bump(Math.abs(z), axle, 0.58) -
			0.129 * (Math.abs(z) / 2.22) ** 10;
	const height = (z) =>
		0.72 +
		0.105 * Math.tanh(z * 1.45) -
		0.135 * bump(z, -2.36, 0.54) +
		(tuner ? 0.065 : hyper ? -0.045 : 0);
	const stations = Array.from(
		{ length: simple ? 39 : 101 },
		(_, i) => -2.22 + (4.44 * i) / (simple ? 38 : 100),
	);
	for (const c of [-axle, axle])
		for (let i = -10; i <= 10; i += simple ? 2 : 1)
			stations.push(c + 0.403 * Math.sin((i * pi) / 20));
	stations.sort((a, b) => a - b);
	function section(z, s) {
		const x = width(z) * s,
			y = height(z),
			a = arch(z),
			lip =
				a <= 0.40301 ? 0.35 + Math.sqrt(Math.max(0, 0.403 ** 2 - a * a)) : 0.14,
			f = Math.max(y - 0.02 + 0.19 * bump(a, 0, 0.59), lip + 0.053),
			waist = 0.085 * bump(z, 0.36, 0.52);
		return [
			[0, y, z],
			[x * 0.37, y - 0.009, z],
			[x * 0.55, y - 0.032, z],
			[x * 0.69, y * 0.52 + f * 0.48 - 0.02, z],
			[x * 0.81, f - 0.014, z],
			[x * 0.9, f, z],
			[x * 0.973, f - 0.028, z],
			[x, f - 0.049, z],
			[x * 1.006, lip + (f - lip - 0.05) * 0.81, z],
			[x * (0.972 - waist), lip + (f - lip - 0.05) * 0.32, z],
			[x * 0.986, lip, z],
			[x * 0.68, lip, z],
		];
	}
	for (const s of sides) {
		if (!simple) {
			box(reverse, s * 0.39, 0.44, 2.24, 0.129, 0.027, 0.02);
			box(signals[s > 0 ? 1 : 0], s * 0.628, 0.548, 2.245, 0.16, 0.022, 0.018);
		}
		const rows = stations.map((z) => section(z, s));
		skin(paint, rows);
		for (const row of [rows[0], rows.at(-1)])
			skin(paint, [
				row.slice(0, 11),
				row.slice(0, 11).map(([x, , z]) => [x, 0.14, z]),
			]);
		for (const c of [-axle, axle]) {
			const arc = rows.filter((r) => Math.abs(r[0][2] - c) < 0.4031);
			skin(
				black,
				arc.map((r) => [
					r[10],
					[s * 0.61, r[10][1] - 0.01, r[0][2]],
					[s * 0.61, 0.14, r[0][2]],
				]),
			);
		}
		box(black, 0.89 * s, 0.132, 0, 0.13, 0.068, 1.94);
		line(
			paint,
			0.031,
			[0.93 * s, 0.16, -0.95],
			[0.91 * s, 0.19, 0.42],
			[0.976 * s, 0.34, 0.92],
		);
		if (!tuner)
			skin(black, [
				[
					[0.885 * s, 0.22, 0.18],
					[0.86 * s, 0.37, 0.35],
				],
				[
					[0.947 * s, 0.27, 0.86],
					[0.965 * s, 0.695, 0.91],
				],
			]);
		if (!simple) {
			line(
				black,
				0.005,
				[s * 0.909, 0.666, -0.75],
				[s * 0.884, 0.31, -0.69],
				[s * 0.901, 0.21, -0.5],
				[s * 0.894, 0.21, 0.25],
				[s * 0.85, 0.44, 0.5],
				[s * 0.936, 0.72, 0.63],
			);
			box(black, s * 0.914, 0.653, 0.394, 0.036, 0.024, 0.155);
		}
		// Blade lamps follow the rising fender crowns.
		const path = [-2.2, -2.08, -1.93, -1.78].map((z, i) => {
			const [x, y] = section(z, s)[4];
			return [x + s * (i - 1) * 0.032, y + 0.013, z];
		});
		line(black, 0.055, ...path);
		line(
			led,
			0.018,
			...path.map(([x, y, z]) => [x + s * 0.035, y + 0.058, z - 0.032]),
		);
		if (!simple) {
			for (const [x, y, z] of path.slice(0, 3))
				oval(led, x - 0.018 * s, y + 0.046, z - 0.026, 0.024, 0.019, 0.033);
			for (let i = 0; i < 4; i++) {
				const z = -1.59 + i * 0.085;
				box(
					black,
					s * 0.375,
					height(z) - 0.007,
					z,
					0.21,
					0.021,
					0.052,
				).rotation.z = -s * 0.1;
			}
		}
		const nose = -2.226;
		skin(black, [
			[
				[0, 0.168, nose],
				[0, 0.405, nose],
			],
			[
				[0.49 * s, 0.168, nose],
				[0.36 * s, 0.386, nose],
			],
			[
				[0.51 * s, 0.178, nose],
				[0.515 * s, 0.182, nose],
			],
		]);
		box(black, 0.622 * s, 0.293, nose, 0.213, 0.228, 0.024);
		for (let i = 0; i < 3; i++)
			box(paint, 0.628 * s, 0.224 + i * 0.063, -2.244, 0.209, 0.014, 0.012);
		line(
			black,
			0.066,
			[0, 0.679, 2.2],
			[s * 0.59, 0.68, 2.204],
			[s * 0.748, 0.713, 2.176],
		);
		line(
			red,
			0.018,
			[s * (tuner ? 0.39 : 0.04), 0.695, 2.268],
			[s * 0.57, 0.698, 2.272],
			[s * 0.759, 0.722, 2.245],
		);
		if (!simple)
			line(
				red,
				0.009,
				[s * 0.38, 0.646, 2.262],
				[s * 0.62, 0.65, 2.263],
				[s * 0.715, 0.681, 2.248],
			);
		const tip = mesh(
			new T.CylinderGeometry(0.085, 0.085, 0.165, 24),
			steel,
			body,
			s * 0.584,
			0.254,
			2.178,
		);
		tip.rotation.x = pi / 2;
		mesh(new T.CircleGeometry(0.071, 24), black, body, s * 0.584, 0.254, 2.262);
		line(black, 0.024, [s * 0.731, 0.735, -0.59], [s * 0.883, 0.835, -0.54]);
		oval(paint, s * 0.91, 0.85, -0.55, 0.094, 0.053, 0.118);
		oval(steel, s * 0.91, 0.85, -0.485, 0.079, 0.041, 0.06);
	}
	box(black, 0, 0.116, -2.014, 1.68, 0.047, 0.472);
	box(black, 0, 0.122, 0, 1.44, 0.065, 4.35);
	box(black, 0, 0.457, 2.22, 1.374, 0.196, 0.022);
	box(black, 0, 0.209, 2.196, 1.436, 0.181, 0.058);
	for (let i = -3; i <= 3; i++)
		box(black, i * 0.133, 0.147, 2.077, 0.025, 0.143, 0.345).rotation.x = -0.16;
	if (hyper || tuner) {
		const y = hyper ? 1.16 : 0.965;
		for (const s of sides) {
			box(
				black,
				s * 0.505,
				(y + 0.82) / 2,
				1.923,
				0.042,
				y - 0.76,
				0.136,
			).rotation.x = 0.24;
			box(paint, s * 0.949, y, 1.987, 0.033, 0.169, 0.39);
		}
		box(black, 0, y, 1.987, 1.91, 0.056, 0.344).rotation.x = -0.12;
	}
	// Canopy loft: continuous beltline, separate glazed and painted spans.
	const roof = tuner ? 1.342 : hyper ? 1.126 : 1.213;
	const knots = [
		[-1.12, height(-1.12), 0.72],
		[-0.78, 0.874, 0.67],
		[-0.282, roof - 0.044, 0.581],
		[0.082, roof, 0.567],
		[0.56, roof - 0.025, 0.57],
		[0.86, roof - 0.11, 0.59],
		[1.566, height(1.566), 0.714],
	];
	for (const s of sides) {
		const cab = knots.map(([z, y, w]) => [
			[0, y + 0.031, z],
			[s * w * 0.76, y + 0.022, z],
			[s * w, y, z],
			[s * (w + 0.033), y - 0.027, z],
			[s * 0.768, height(z) - 0.028, z],
		]);
		skin(
			glass,
			cab.map((r) => r.slice(3)),
		);
		for (const [a, b, m] of [
			[0, 3, glass],
			[2, 5, paint],
			[4, 7, glass],
		])
			skin(
				m,
				cab.slice(a, b).map((r) => r.slice(0, 4)),
			);
		line(paint, 0.031, ...cab.map((r) => r[3]));
		line(paint, 0.046, cab[4][3], cab[5][3], cab[6][3]);
		skin(
			paint,
			cab.slice(5).map((r) => r.slice(3)),
		);
		if (!simple) {
			oval(black, s * 0.345, 0.564, 0.47, 0.266, 0.429, 0.111).rotation.x =
				0.245;
			oval(black, s * 0.345, 0.914, 0.55, 0.165, 0.14, 0.088);
			box(rubber, s * 0.345, 0.359, 0.19, 0.474, 0.14, 0.523);
		}
	}
	const wheel = new T.Group();
	wheel.position.set(-0.345, 0.775, -0.236);
	body.add(wheel);
	if (!simple) {
		box(black, 0, 0.655, -0.683, 1.47, 0.166, 0.535);
		box(black, 0, 0.51, 0, 0.19, 0.25, 0.94);
		mesh(new T.TorusGeometry(0.156, 0.021, 10, 48), rubber, wheel);
		box(black, 0, 0, 0, 0.295, 0.047, 0.036, wheel);
		box(steel, 0, -0.081, 0, 0.033, 0.129, 0.022, wheel);
		box(paint, 0, 0.156, 0, 0.019, 0.046, 0.046, wheel);
		oval(black, -0.345, 0.758, -0.481, 0.19, 0.085, 0.055);
		for (let i = 0; i < 12; i++)
			shift.push(
				box(led, -0.46 + i * 0.021, 0.789, -0.432, 0.016, 0.012, 0.012),
			);
	}
	for (const s of sides)
		for (const z of [-axle, axle]) {
			const hub = new T.Group(),
				spin = new T.Group();
			root.add(hub);
			hub.position.set(s * 0.825, 0.354, z);
			hub.add(spin);
			wheels.push({ hub, spin, z });
			const disc = (m, r, d, x, p = spin) => {
				const o = mesh(
					new T.CylinderGeometry(r, r, d, simple ? 20 : 48),
					m,
					p,
					x * s,
				);
				o.rotation.z = pi / 2;
			};
			disc(rubber, 0.354, 0.264, 0);
			disc(black, 0.279, 0.018, 0.13);
			disc(rotor, 0.216, 0.009, 0.143);
			if (!simple) {
				box(paint, s * 0.15, 0, 0.171, 0.036, 0.194, 0.072, hub);
				for (const r of [0.271, 0.313, 0.337])
					mesh(
						new T.TorusGeometry(r, r === 0.271 ? 0.009 : 0.004, 6, 48),
						r === 0.271 ? alloy : rubber,
						spin,
						s * 0.139,
					).rotation.y = pi / 2;
			}
			const count = [5, 9, 7][rims];
			for (let i = 0; i < count; i++) {
				const a = (i * 2 * pi) / count;
				for (const k of rims === 0 && !simple ? sides : [1])
					box(
						alloy,
						s * 0.161,
						0.153 * Math.cos(a),
						0.153 * Math.sin(a),
						0.022,
						rims === 0 ? 0.253 : 0.236,
						rims === 2 ? 0.06 : 0.031,
						spin,
					).rotation.x = a + k * 0.195;
			}
			disc(alloy, 0.066, 0.035, 0.154);
			disc(black, 0.037, 0.01, 0.171);
		}
	// Bake rigid pieces together, preserving independent steering and suspension.
	function batch(p) {
		const bins = new Map();
		for (const o of [...p.children])
			if (o.isMesh && !shift.includes(o)) {
				o.updateMatrix();
				const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry;
				g.deleteAttribute("uv");
				g.applyMatrix4(o.matrix);
				if (!bins.has(o.material)) bins.set(o.material, []);
				bins.get(o.material).push(g);
				p.remove(o);
			}
		for (const [m, gs] of bins) {
			const o = mesh(mergeGeometries(gs), m, p);
			o.castShadow = m !== glass;
			o.receiveShadow = true;
		}
	}
	batch(body);
	for (const { spin } of wheels) batch(spin);
	root.userData.driverEye = new V(-0.345, 1.018, 0.186);
	root.userData.update = (dt, speed, steer, brake, night, rpm, gear) => {
		const load = Math.min(1, Math.abs(speed) / 18);
		for (const { hub, spin, z } of wheels) {
			spin.rotation.x -= (dt * speed) / 0.354;
			if (z < 0) hub.rotation.y = -steer * 0.39;
		}
		wheel.rotation.z = -steer * 1.67;
		body.rotation.z = T.MathUtils.damp(
			body.rotation.z,
			steer * load * 0.032,
			9,
			dt,
		);
		body.rotation.x = T.MathUtils.damp(
			body.rotation.x,
			brake ? -load * 0.016 : 0,
			11,
			dt,
		);
		led.emissiveIntensity = night ? 5 : 1.45;
		red.emissiveIntensity = brake ? 6 : night ? 2 : 0.67;
		shift.forEach((o, i) => {
			o.visible = i < rpm / 700 && gear !== 0;
		});
	};
	const animate = root.userData.update;
	root.userData.update = (dt, speed, steer, brake, night, rpm, gear) => {
		animate(dt, speed, steer, brake, night, rpm, gear);
		blink += dt;
		reverse.emissiveIntensity = gear === -1 ? 3 : 0;
		reverse.color.setScalar(gear === -1 ? 1 : 0.05);
		signals.forEach((m, i) => {
			const on = steer * sides[i] > 0.48 && blink % 0.7 < 0.35;
			m.emissiveIntensity = on ? 3 : 0;
			m.color.setHex(on ? 0xff8515 : 0x361109);
		});
		rotor.emissiveIntensity = T.MathUtils.damp(
			rotor.emissiveIntensity,
			brake && Math.abs(speed) > 26 ? 1 : 0,
			brake ? 1 : 0.5,
			dt,
		);
	};
	return root;
}
