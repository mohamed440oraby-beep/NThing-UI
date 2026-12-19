import * as T from "three";

export function world(scene, track, quality) {
	const { id, length: L } = track,
		at = (s, x = 0) => track.at((s + L) % L, x),
		q = quality;
	let seed = 3721 + id;
	const rand = () => {
		seed = (seed * 16807) % 2147483647;
		return seed / 2147483647;
	};
	const steel = 0xa4afb5,
		dark = 0x27313b,
		red = 0xe42a30,
		white = 0xf3f4e9,
		gold = 0xffbb32,
		blue = 0x56ddff;
	const ground = [
		0x238ca4, 0x555962, 0x566349, 0xcd9862, 0x716958, 0x688343, 0x789744,
	][id];
	const solid = new T.MeshStandardMaterial({ roughness: 0.84 }),
		lit = new T.MeshBasicMaterial(),
		lamps = new T.MeshBasicMaterial();
	const cube = new T.BoxGeometry(),
		cone = new T.ConeGeometry(0.5, 1, 6),
		rock = new T.DodecahedronGeometry(0.5),
		drum = new T.CylinderGeometry(0.5, 0.5, 1, 10);
	const batches = new Map(),
		o = new T.Object3D(),
		color = new T.Color();
	let origin, angle;
	function frame(s, x = 0) {
		origin = at(s, x);
		const r = at(s, 1).sub(at(s));
		angle = Math.atan2(-r.z, r.x);
	}
	function put(x, y, z, w, h, d, c, m = solid, g = cube, tilt = 0, yaw = 0) {
		o.position
			.set(x, y, z)
			.applyAxisAngle(T.Object3D.DEFAULT_UP, angle)
			.add(origin);
		o.rotation.set(0, angle + yaw, tilt, "YXZ");
		o.scale.set(w, h, d);
		o.updateMatrix();
		const key = g.id + ":" + m.id;
		if (!batches.has(key)) batches.set(key, { g, m, items: [] });
		batches.get(key).items.push([o.matrix.clone(), c]);
	}
	const N = 4 * Math.ceil(L / 8),
		step = L / N,
		points = Array.from({ length: N }, (_, i) => at(i * step));
	const center = new T.Vector3();
	for (const p of points) center.add(p);
	center.divideScalar(N);
	center.y = 0;
	origin = center;
	angle = 0;
	put(0, -2, 0, 3000, 4, 3000, ground);
	const radius = Math.max(...points.map((p) => p.distanceTo(center))) + 190;
	for (let i = 0; i < 60; i++) {
		const a = (i * 6.283) / 60,
			h = 45 + rand() * (id === 2 ? 260 : 95);
		if (id === 0 && i > 12 && i < 45) continue;
		const x = radius * Math.cos(a),
			z = radius * Math.sin(a);
		put(
			x,
			-5,
			z,
			240,
			h * 1.55,
			210,
			id === 3 ? 0xb06846 : 0x536476,
			solid,
			rock,
			rand() * 0.91,
			a,
		);
		put(
			x,
			-17,
			z,
			282,
			h * 1.24,
			248,
			id === 3 ? 0x924527 : 0x3b505d,
			solid,
			rock,
			-0.5,
			a,
		);
		if (h > 185)
			put(x, h * 0.54 - 5, z, 83, h * 0.38, 78, white, solid, rock, 0.3, a);
	}
	const asphalt = new T.MeshStandardMaterial({
			color: 0x42444a,
			side: T.DoubleSide,
		}),
		trim = new T.MeshStandardMaterial({
			vertexColors: true,
			side: T.DoubleSide,
		}),
		paint = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide });
	const strips = new Map();
	const pixels = new Uint8Array(128 * 128 * 4);
	for (let i = 0; i < pixels.length; i += 4) {
		const n = 160 + rand() * 95;
		pixels.set([n, n, n, 255], i);
	}
	const texture = new T.DataTexture(pixels, 128, 128);
	texture.wrapS = texture.wrapT = T.RepeatWrapping;
	texture.magFilter = T.LinearFilter;
	texture.minFilter = T.LinearMipmapLinearFilter;
	texture.generateMipmaps = true;
	texture.needsUpdate = true;
	asphalt.map = texture;
	const uv = [];
	for (let i = 0; i < N; i++) {
		const s = i * step,
			u = i / N,
			tunnel = id === 2 && u > 0.31 && u < 0.43,
			bridge = (id === 0 || id === 6) && u > 0.55 && u < 0.71;
		function band(a, b, y, Y, c, m = trim) {
			if (!strips.has(m)) strips.set(m, { pos: [], rgb: [], idx: [] });
			const { pos, rgb, idx } = strips.get(m),
				k = pos.length / 3;
			color.set(c);
			for (const t of [s, s + step])
				for (const [x, height] of [
					[a, y],
					[b, Y],
				]) {
					const p = at(t, x);
					pos.push(p.x, p.y + height, p.z);
					rgb.push(color.r, color.g, color.b);
				}
			idx.push(k, k + 1, k + 2, k + 2, k + 1, k + 3);
		}
		band(-7, 7, 0, 0, white, asphalt);
		uv.push(0, i * 0.35, 2.5, i * 0.35, 0, (i + 1) * 0.35, 2.5, (i + 1) * 0.35);
		if (i % 5 < 3) band(-0.09, 0.09, 0.026, 0.026, white, paint);
		if (!i)
			for (let j = -14; j < 14; j++)
				band(j * 0.5, (j + 1) * 0.5, 0.04, 0.04, j % 2 ? white : dark, paint);
		if (tunnel) {
			band(-10, 10, 7, 7, dark);
			if (i % 4 === 0) band(-5, 5, 6.95, 6.95, white, lit);
		}
		for (const f of [-1, 1]) {
			const x = 9 * f;
			band(6.55 * f, 6.74 * f, 0.02, 0.02, white, paint);
			band(7 * f, x, 0, 0, i % 2 ? 0xa28e78 : 0xa89279);
			band(7 * f, 7.46 * f, 0.018, 0.018, (i >> 1) % 2 ? red : white);
			band(x, x, -32, 0, 0x535961);
			if (!bridge && (id !== 0 || f > 0)) {
				const earth = [
					0x789453, 0x96979a, 0x536b42, 0xcd9e6a, 0x69696f, 0x62894d, 0x7da73c,
				][id];
				band(x, 16 * f, -0.18, -0.25, earth);
				band(16 * f, 30 * f, -0.25, id === 2 ? 6 : -1, earth);
				band(30 * f, 42 * f, id === 2 ? 6 : -1, -25, earth);
			}
			band(x, x, 0, 0.84, steel);
			band(x, x + 0.36 * f, 0.84, 0.84, dark);
			if (i % 4 === 0)
				band(x - 0.025 * f, x - 0.025 * f, 0.57, 0.7, f < 0 ? red : gold, lit);
			if (tunnel) {
				band(10 * f, 10 * f, 0, 7, 0x515661);
				band(9.94 * f, 9.94 * f, 1, 1.22, gold, lit);
				continue;
			}
			if (bridge) {
				band(x, x, 1.8, 2, steel);
				frame(s, x);
				if (i % 3 === 0) put(0, 1, 0, 0.26, 2, 0.26, steel);
				if (i % 16 === 0) {
					put(f, -4, 0, 2, 36, 2, red);
					put(f, 14, 0, 2, 0.3, 2, white, lit);
					put(-x, 12, 0, 11, 1, 1, red);
				}
				continue;
			}
			if (i % 16 === 0) {
				frame(s, x + 0.3 * f);
				put(0, 3, 0, 0.15, 9, 0.15, dark);
				put(-f, 7.5, 0, 2.2, 0.14, 0.24, steel);
				put(-2 * f, 7.42, 0, 1.15, 0.13, 0.46, white, lamps);
			}
			const turn = at(s + 14)
				.add(at(s - 14))
				.addScaledVector(points[i], -2)
				.dot(at(s, 1).sub(points[i]));
			if (turn * f < -0.88 && i % 5 === 0) {
				frame(s, x + 0.55 * f);
				put(0, 1, 0, 0.13, 2, 0.15, steel);
				put(0, 2, 0, 1.45, 1.32, 0.14, dark);
				for (const k of [-1, 1])
					put(
						0,
						2 + k * 0.26,
						0.09,
						0.85,
						0.23,
						0.06,
						gold,
						lit,
						cube,
						k * f * 0.73,
					);
			}
			if (i % Math.max(3, 7 - q)) continue;
			const town = id === 1 || id === 4,
				offset = town ? 25 : 15 + rand() * 19;
			frame(s, f * offset);
			if (
				points.some(
					(p, j) =>
						j % 3 === 0 &&
						Math.hypot(p.x - origin.x, p.z - origin.z) < (town ? 23 : 13),
				)
			)
				continue;
			const h = 5 + rand() * 8;
			if (town) {
				if (i % 40 < 7) {
					put(0, -0.44, 0, 30, 0.7, 10, 0x41454a);
					put(0, -0.075, 0, 30, 0.02, 0.15, gold);
					continue;
				}
				if (i % 10 >= 5) continue;
				if (id === 1) {
					const H = h * 5;
					put(
						0,
						H / 2 - 15,
						0,
						16,
						H + 30,
						15,
						rand() < 0.5 ? 0x364557 : 0x748293,
					);
					put(0, H, 0, 10, 4, 9, dark);
					for (let y = 2; y < H; y += 3.8)
						put(
							-8 * f,
							y,
							0,
							0.08,
							1.55,
							13,
							rand() < 0.4 ? 0xffdc98 : blue,
							lamps,
						);
					put(-8.1 * f, H / 2, 6, 0.18, H, 0.22, i % 2 ? blue : red, lit);
				} else {
					put(0, -10, 0, 13, 34, 13, steel, solid, drum);
					put(0, 5, 0, 13.2, 0.85, 13.2, red, solid, drum);
					if (i % 3 === 0)
						for (let j = 0; j < 6; j++)
							put(5, 9 + j * 4, 0, 3, 4, 3, j % 2 ? white : red, solid, drum);
				}
			} else if (id === 0) {
				put(0, h / 2 - 16, 0, 0.43, h + 32, 0.43, 0x79553b);
				for (let j = 0; j < 7; j++) {
					const a = j * 0.898;
					put(
						1.65 * Math.cos(a),
						h,
						-1.65 * Math.sin(a),
						4,
						0.25,
						1.12,
						j % 2 ? 0x32844a : 0x6ca837,
						solid,
						rock,
						-rand() * 0.52,
						a,
					);
				}
			} else if (id === 3) {
				put(
					0,
					-7,
					0,
					h,
					20 + rand() * 23,
					h,
					rand() < 0.5 ? 0xaa5836 : 0xd68a51,
					solid,
					rock,
				);
				put(-4 * f, -4, 0, 0.45, 16, 0.45, 0x54703b);
				put(-4 * f, 2, 0, 2, 0.38, 0.4, 0x54703b);
				put(1 - 4 * f, 2.5, 0, 0.4, 1.4, 0.4, 0x54703b);
			} else if (id === 5) {
				if (u < 0.22 || u > 0.8) {
					for (let j = 0; j < 5; j++)
						put(
							f * j * 1.6,
							-6 + j * 0.8,
							0,
							1.7,
							14,
							step * (7 - q),
							j % 2 ? red : steel,
						);
					put(f * 4, 9, 0, 10, 0.4, 13, white);
					put(f * 7, 4, 0, 0.4, 10, 0.5, dark);
				} else {
					put(0, 2, 0, 0.14, 6, 0.14, steel);
					put(0, 4, 0, 0.18, 2, 3, i % 2 ? red : blue);
				}
			} else {
				put(0, -10, 0, 0.65, 30, 0.65, 0x634534);
				if (id === 6 && i % 11 === 0) {
					put(0, -9, 0, 9, 26, 10, 0xab392b);
					put(0, 5, 0, 11, 5, 12, dark, solid, cone);
				} else
					put(
						0,
						h * 0.48,
						0,
						6,
						h,
						6,
						rand() < 0.5 ? 0x28553c : 0x528036,
						solid,
						id === 2 ? cone : rock,
					);
			}
		}
	}
	const signals = [];
	for (let j = 0; j < 4; j++) {
		frame((L * j) / 4);
		for (const f of [-1, 1]) {
			put(f * 8.6, 3, 0, 0.65, 7, 0.85, dark);
			put(f * 8.6, 3, 0.45, 0.25, 6, 0.05, j ? blue : red, lit);
		}
		put(0, 6.75, 0, 18, 1.55, 1, dark);
		for (let k = -17; k <= 17; k++)
			for (let r = 0; r < 2; r++)
				if (j ? Math.abs(k) > j + 1 : (k + r) % 2)
					put(
						k * 0.5,
						6.5 + r * 0.5,
						0.52,
						0.5,
						0.5,
						0.05,
						j ? blue : white,
						lit,
					);
		const light = new T.Mesh(cube, new T.MeshBasicMaterial({ color: gold }));
		light.position.copy(origin);
		light.position.y += 5.95;
		light.rotation.y = angle;
		light.scale.set(16, 0.14, 0.95);
		scene.add(light);
		signals.push(light);
	}
	for (const [m, { pos, rgb, idx }] of strips) {
		const g = new T.BufferGeometry();
		if (m === asphalt)
			g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
		g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
		g.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
		g.setIndex(idx);
		g.computeVertexNormals();
		const mesh = new T.Mesh(g, m);
		mesh.receiveShadow = true;
		scene.add(mesh);
	}
	for (const { g, m, items } of batches.values()) {
		const mesh = new T.InstancedMesh(g, m, items.length);
		items.forEach(([matrix, c], i) => {
			mesh.setMatrixAt(i, matrix);
			mesh.setColorAt(i, color.set(c));
		});
		scene.add(mesh);
	}
	return function update(distance, night, rain) {
		asphalt.roughness = 0.91 - 0.74 * rain;
		asphalt.color.setHex(0x42444a).multiplyScalar(1 - 0.42 * rain);
		lamps.color.setScalar(night ? 2 : 0.34);
		paint.color.setScalar(night ? 0.63 : 0.94);
		signals.forEach((mesh, j) => {
			mesh.material.color.setHex(
				Math.abs((distance - (j * L) / 4) % L) < 45 ? 0x52ff95 : gold,
			);
		});
	};
}
