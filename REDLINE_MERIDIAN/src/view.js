import * as T from "three";
import { car } from "./car.js";
import { world } from "./world.js";
import { clamp } from "./race.js";
const V = T.Vector3,
	pi = Math.PI;
function texture(w, h, draw) {
	const canvas = document.createElement("canvas");
	canvas.width = w;
	canvas.height = h;
	draw(canvas.getContext("2d"), w, h);
	const t = new T.CanvasTexture(canvas);
	t.colorSpace = T.SRGBColorSpace;
	return t;
}
function studioMap() {
	const t = texture(1024, 512, (g, w, h) => {
		const grd = g.createLinearGradient(0, 0, 0, h);
		for (const [p, c] of [
			[0, "#62677a"],
			[0.4, "#8794ab"],
			[0.48, "#131825"],
			[0.54, "#030510"],
			[1, "#76788a"],
		])
			grd.addColorStop(p, c);
		g.fillStyle = grd;
		g.fillRect(0, 0, w, h);
		g.fillStyle = "white";
		for (let i = 0; i < 6; i++) {
			g.fillRect(i * 181, 115, 150, 41);
			g.fillRect(i * 175, 190, 92, 9);
			g.fillRect(i * 171, 220, 8, 45);
		}
		g.fillRect(10, 65, 950, 18);
	});
	t.mapping = T.EquirectangularReflectionMapping;
	return t;
}
const plane = (scene, w, h, material, x, y, z) => {
	const o = new T.Mesh(new T.PlaneGeometry(w, h), material);
	o.position.set(x, y, z);
	scene.add(o);
	return o;
};
function shadow(parent) {
	const t = texture(128, 128, (g) => {
		const a = g.createRadialGradient(64, 64, 12, 64, 64, 64);
		a.addColorStop(0, "#000");
		a.addColorStop(0.66, "#000c");
		a.addColorStop(1, "#0000");
		g.fillStyle = a;
		g.fillRect(0, 0, 128, 128);
	});
	const o = plane(
		parent,
		3.25,
		6.6,
		new T.MeshBasicMaterial({ transparent: true, map: t, depthWrite: false }),
		0,
		0.036,
		0,
	);
	o.rotation.x = -pi / 2;
}
function studio(scene) {
	scene.background = new T.Color(0x10131d);
	scene.fog = new T.FogExp2(0x171e2b, 0.036);
	const wall = texture(2048, 1024, (g, w, h) => {
		const gr = g.createLinearGradient(0, 0, 0, h);
		gr.addColorStop(0, "#090d16");
		gr.addColorStop(0.56, "#191f2b");
		gr.addColorStop(0.78, "#445060");
		gr.addColorStop(1, "#131622");
		g.fillStyle = gr;
		g.fillRect(0, 0, w, h);
		for (let i = 0; i < 21; i++) {
			const x = i * 102;
			g.fillStyle = "#0b101966";
			g.fillRect(x, 0, 3, h);
			g.fillStyle = "#8992a344";
			g.fillRect(x + 3, 0, 2, h);
			for (let j = 0; j < 8; j++) {
				g.fillStyle = "#11161e";
				g.fillRect(x + 9, j * 130, 3, 3);
			}
		}
		for (let i = 0; i < 40000; i++) {
			g.fillStyle = "#ffffff09";
			g.fillRect(Math.random() * w, Math.random() * h, 2, 2);
		}
		g.shadowBlur = 36;
		g.shadowColor = "#ff182a";
		g.fillStyle = "#ff1c31";
		for (let i = 0; i < 4; i++) {
			g.fillRect(0, 949, 2048, 5);
			g.fillRect(0, 964, 2048, 2);
		}
		g.fillStyle = "#f4fcff";
		g.shadowColor = "#d0ddff";
		for (let i = 0; i < 10; i++) {
			g.fillRect(i * 207, 609, 196, 8);
			g.fillRect(i * 207, 612, 196, 4);
		}
	});
	const basic = (c) => new T.MeshBasicMaterial({ color: c });
	plane(scene, 34, 17, new T.MeshBasicMaterial({ map: wall }), 0, 8.5, -9);
	const floor = texture(512, 512, (g, w, h) => {
		g.fillStyle = "#89919f";
		g.fillRect(0, 0, w, h);
		for (let i = 0; i < 70000; i++) {
			g.fillStyle = Math.random() > 0.5 ? "#00000020" : "#ffffff20";
			g.fillRect(Math.random() * w, Math.random() * h, 2, 1);
		}
		g.strokeStyle = "#333b47";
		g.strokeRect(0, 0, w, h);
	});
	floor.wrapS = floor.wrapT = T.RepeatWrapping;
	floor.repeat.set(12, 12);
	plane(
		scene,
		42,
		42,
		new T.MeshStandardMaterial({
			map: floor,
			roughness: 0.41,
			metalness: 0.52,
			transparent: true,
			opacity: 0.84,
		}),
		0,
		0,
		0,
	).rotation.x = -pi / 2;
	for (let i = -5; i <= 5; i++) {
		const x = i * 3.75;
		const o = new T.Mesh(new T.BoxGeometry(0.32, 12, 0.48), basic(0x111722));
		scene.add(o);
		o.position.set(x, 6, -8.6);
		plane(
			scene,
			0.055,
			5,
			basic(i > 0 ? 0xff2737 : 0xf6ffff),
			x + 0.14,
			2.6,
			-8.34,
		);
	}
	for (let i = 0; i < 5; i++) {
		const o = plane(scene, 25, 0.24, basic(0xe9f6ff), 0, 4.3, -7 + i * 2);
		o.rotation.x = pi / 2;
	}
	for (const [x, y, z, c, p] of [
		[-3, 4, 2, 0xcde5ff, 43],
		[4, 2, -3, 0xff1525, 85],
		[1, 3, 4, 0xffe6d6, 20],
		[-2, 2, -4, 0xe5f5ff, 62],
	]) {
		const l = new T.PointLight(c, p);
		l.position.set(x, y, z);
		scene.add(l);
	}
	scene.add(new T.HemisphereLight(0xffffff, 0x858494, 1.3));
}
function dispose(group) {
	const materials = new Set();
	group.traverse((o) => {
		o.geometry?.dispose();
		if (o.isInstancedMesh || o.isLight) o.dispose?.();
		if (o.material) materials.add(o.material);
	});
	for (const m of materials) {
		m.map?.dispose();
		m.dispose();
	}
}
export class View {
	constructor(canvas) {
		this.renderer = new T.WebGLRenderer({
			canvas,
			antialias: true,
			powerPreference: "high-performance",
		});
		this.camera = new T.PerspectiveCamera(40, 1, 0.04, 1150);
		this.env = studioMap();
		this.renderer.shadowMap.type = T.PCFShadowMap;
		this.clock = 0;
		this.angle = 0;
		this.height = 0;
		this.resize();
	}
	resize() {
		this.camera.aspect = innerWidth / innerHeight;
		this.camera.updateProjectionMatrix();
		this.renderer.setSize(innerWidth, innerHeight, false);
	}
	setup(save, r) {
		const { renderer } = this,
			q = save.quality;
		this.q = q;
		renderer.setPixelRatio(
			Math.min(
				([0.52, 0.7, 1, 1.25, 1.55][q] * save.resolution) / 100,
				1920 / innerWidth,
			),
		);
		renderer.shadowMap.enabled = !!r && q >= 3;
		if (this.scene) dispose(this.scene);
		const scene = new T.Scene();
		this.scene = scene;
		scene.environment = this.env;
		const { color, finish, rims } = save.builds[save.car];
		const hero = car(save.car, color, finish, rims);
		this.hero = hero;
		scene.add(hero);
		this.snap = true;
		this.angle = 0;
		this.height = 0;
		if (!r) {
			studio(scene);
			this.mirror = hero.clone();
			this.mirror.scale.y = -1;
			scene.add(this.mirror);
			shadow(hero);
			return;
		}
		shadow(hero);
		this.updateWorld = world(scene, r.track, q);
		scene.environmentIntensity = 0.48;
		this.ghost = null;
		if (r.cfg.mode === 3 && save.ghosts?.[r.cfg.track]) {
			this.ghost = car(save.car, "#77ddff", 1, 0, true);
			this.ghost.traverse((o) => {
				if (o.material) {
					o.material.transparent = true;
					o.material.opacity = 0.21;
					o.material.depthWrite = false;
				}
			});
			scene.add(this.ghost);
		}
		this.others = createOpponents(r, scene);
		if (q < 2) {
			scene.environment = null;
			const materials = new Map();
			scene.traverse((o) => {
				if (o.material?.isMeshStandardMaterial) {
					const m = o.material;
					if (!materials.has(m))
						materials.set(
							m,
							new T.MeshLambertMaterial({
								color: m.color,
								map: m.map,
								vertexColors: m.vertexColors,
								side: m.side,
								transparent: m.transparent,
								opacity: m.opacity,
								depthWrite: m.depthWrite,
							}),
						);
					const fast = materials.get(m);
					fast.emissive = m.emissive;
					fast.color = m.color;
					o.material = fast;
				}
			});
			this.fast = materials;
		}
		function createOpponents(r, scene) {
			return r.bots.map(({ i }) => {
				const o = car(
					(i + 1) % 3,
					["#ffc430", "#1685ff", "#e5e8ee", "#823eda", "#00d98d", "#ff5932"][i],
					0,
					1,
					true,
				);
				shadow(o);
				scene.add(o);
				return o;
			});
		}
		this.sun = new T.DirectionalLight(0xffebcf, 3);
		this.sun.castShadow = q >= 3;
		Object.assign(this.sun.shadow.camera, {
			left: -17,
			right: 17,
			top: 17,
			bottom: -17,
			near: 1,
			far: 120,
		});
		this.sun.shadow.mapSize.setScalar(q === 4 ? 2048 : 1024);
		this.sun.shadow.normalBias = 0.04;
		this.ambient = new T.HemisphereLight(0xfffaff, 0x918898, 1.7);
		scene.add(this.sun, this.sun.target, this.ambient);
		this.head = new T.SpotLight(0xd3eeff, 0, 75, 0.55, 0.62, 1.2);
		hero.add(this.head, this.head.target);
		this.head.position.set(0, 0.65, -2.32);
		this.head.target.position.set(0, 0, -15);
		scene.fog = new T.FogExp2(0xd2e2f7, 0.002);
		this.sky = new T.Mesh(
			new T.SphereGeometry(820, 32, 24),
			new T.ShaderMaterial({
				side: T.BackSide,
				uniforms: {
					sky: { value: new T.Color() },
					horizon: { value: new T.Color() },
					sun: { value: new V() },
					time: { value: 0 },
				},
				vertexShader:
					"varying vec3 v; void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
				fragmentShader: `varying vec3 v;uniform vec3 sky,horizon,sun;uniform float time;
 float hash(vec2 p){return fract(sin(dot(p,vec2(13.28,72.47)))*4123.67);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 void main(){vec3 d=normalize(v);float h=max(0.,d.y);vec2 p=d.xz/(h+.05)*3.+time*.022;float c=noise(p)*.6+noise(p*2.5)*.3+noise(p*7.)*.1;vec3 col=mix(horizon,sky,pow(h,.46));col=mix(col,horizon*1.25,smoothstep(.46,.78,c)*smoothstep(.01,.26,h));float a=max(0.,dot(d,sun));gl_FragColor=vec4(col+vec3(1.,.72,.41)*(pow(a,50.)*.5+smoothstep(.999,.9993,a)*4.),1.);
 #include <colorspace_fragment>
 }`,
			}),
		);
		scene.add(this.sky);
		const g = new T.BufferGeometry();
		g.setAttribute(
			"position",
			new T.BufferAttribute(new Float32Array((q + 1) * 300 * 6), 3),
		);
		this.drops = new T.LineSegments(
			g,
			new T.LineBasicMaterial({
				color: 0xc6e4ff,
				transparent: true,
				opacity: 0.46,
			}),
		);
		this.drops.frustumCulled = false;
		scene.add(this.drops);
		this.trails = Array.from({ length: 60 + q * 24 }, () => {
			const o = plane(
				scene,
				0.26,
				0.95,
				new T.MeshBasicMaterial({ transparent: true, depthWrite: false }),
				0,
				0,
				0,
			);
			o.visible = false;
			return o;
		});
		this.cursor = 0;
	}
	render(dt, r, save, cam, garage = false) {
		const { camera: c, hero: h, scene } = this;
		this.clock += dt;
		if (!r) {
			const a = c.aspect;
			h.rotation.y = this.mirror.rotation.y =
				2.27 + this.angle + Math.sin(this.clock * 0.19) * 0.094;
			const narrow = a < 1.12;
			c.fov = 33;
			c.position.set(
				0,
				1.46 + this.height,
				Math.max(6.45, (garage ? 13 : 12.2) / a),
			);
			c.lookAt(0, 0.74, 0);
			c.setViewOffset(
				innerWidth,
				innerHeight,
				-innerWidth * (narrow ? 0 : garage ? 0.195 : 0.167),
				-innerHeight * (narrow ? -0.21 : 0.035),
				innerWidth,
				innerHeight,
			);
			c.updateProjectionMatrix();
		} else this.racing(dt, r, save, cam);
		if (r && this.q < 2)
			for (const [m, f] of this.fast) f.emissiveIntensity = m.emissiveIntensity;
		this.renderer.render(scene, c);
	}
	racing(dt, r, save, cam) {
		const { scene, hero: h, camera: c, sky, sun } = this,
			{ track, s, x, time, rain } = r;
		const point = track.at(s, x),
			dir = track
				.at(s + 1, x)
				.sub(point)
				.normalize(),
			yaw = Math.atan2(-dir.x, -dir.z),
			pitch = Math.asin(dir.y);
		const phase = [0.95, 0.13, -1.1][r.cfg.light] + time * 0.012,
			day = clamp(Math.sin(phase) * 1.85 + 0.29, 0, 1),
			night = day < 0.54,
			clear = r.cloud ? 0.45 : 1;
		const u = sky.material.uniforms;
		u.sky.value
			.setHex(r.cloud ? 0x78879c : 0x277ed6)
			.multiplyScalar(0.045 + day);
		u.horizon.value
			.setHex(r.cloud ? 0xc1c6cc : 0xffb483)
			.lerp(new T.Color(0xcce8ff), day ** 3)
			.multiplyScalar(0.055 + day);
		u.sun.value.set(Math.cos(phase), Math.sin(phase), -0.36).normalize();
		u.time.value = time;
		sky.position.copy(point);
		scene.fog.color.copy(u.horizon.value);
		scene.fog.density =
			(r.fog ? 0.018 : 0.0026 + rain * 0.005) * (this.q === 0 ? 1.4 : 1);
		sun.target.position.copy(point);
		sun.position.copy(point).addScaledVector(u.sun.value, 55);
		sun.intensity = day * clear * 3;
		this.ambient.intensity = 0.38 + day * 1.56;
		scene.environmentIntensity = 0.18 + day * 0.43;
		this.head.intensity = night || rain > 0.3 ? 160 : 0;
		this.updateWorld(s, night, rain);
		if (this.ghost) {
			const line = save.ghosts[r.cfg.track],
				t = (r.time - r.lapStart) * 10,
				i = Math.floor(t);
			this.ghost.visible = !!line[i + 1];
			if (this.ghost.visible) {
				const [a, b] = line[i],
					[d, e] = line[i + 1],
					z = a + (d - a) * (t - i),
					l = b + (e - b) * (t - i);
				this.ghost.position.copy(track.at(z, l));
				this.ghost.lookAt(track.at(z - 1, l));
			}
		}
		h.position.copy(point);
		h.rotation.set(pitch, yaw - r.angle - r.slide * 0.016, 0, "YXZ");
		h.userData.update(dt, r.speed, r.steer, r.brake, night, r.rpm, r.gear);
		this.others.forEach((o, i) => {
			const b = r.bots[i];
			o.position.copy(track.at(b.s, b.x));
			const d = o.position.distanceTo(point);
			o.visible = d < 145 + this.q * 46;
			if (o.visible) {
				o.lookAt(track.at(b.s - 1, b.x));
				if (d < 50)
					o.userData.update(
						dt,
						b.speed,
						track.curve(b.s) * 2,
						false,
						night,
						0,
						1,
					);
			}
		});
		c.clearViewOffset();
		const close = cam === 1;
		const look = new V(0, 0, -1).applyQuaternion(h.quaternion);
		const up = new V(0, 1, 0);
		let eye, aim;
		if (cam >= 2 && cam <= 4) {
			eye = h.localToWorld(
				[
					null,
					null,
					new V(0, 0.87, -1.12),
					h.userData.driverEye.clone(),
					new V(0, 0.42, -2.32),
				][cam],
			);
			aim = eye.clone().addScaledVector(look, 28);
			if (cam === 3) aim.y -= 2;
		} else if (cam === 5) {
			eye = track.at(s + 11, x > 0 ? -6 : 6);
			eye.y += 1.75;
			aim = point.clone().addScaledVector(up, 0.6);
		} else {
			const dist = close ? 5 : 7.7;
			eye = track.at(s - dist, clamp(x - r.angle * 2, -8, 8));
			eye.y += close ? 1.68 : 2.65;
			aim = track.at(s + 8, clamp(x + r.angle * 5, -8, 8));
			aim.y += 0.56;
		}
		const snap = this.snap || cam >= 2;
		this.snap = false;
		c.position.lerp(eye, snap ? 1 : 1 - Math.exp(-dt * save.camera * 0.18));
		c.position.y += (r.cool || 0) * 0.15 * Math.sin(time * 112);
		c.lookAt(aim);
		c.fov = (cam === 3 ? 78 : cam === 5 ? 41 : 59) + Math.abs(r.speed) * 0.23;
		c.updateProjectionMatrix();
		const drops = this.drops,
			attr = drops.geometry.attributes.position;
		drops.visible = rain > 0.02;
		if (drops.visible) {
			const n = Math.floor(attr.count * 0.5 * rain);
			drops.geometry.setDrawRange(0, n * 2);
			drops.position.copy(c.position);
			for (let i = 0; i < n; i++) {
				const a = Math.sin(i * 23) * 14,
					b = (i * 13.391 + time * 18) % 16,
					z = Math.cos(i * 49) * 14;
				attr.setXYZ(i * 2, a, 10 - b, z);
				attr.setXYZ(i * 2 + 1, a + 0.06, 9.32 - b, z + 0.03);
			}
			attr.needsUpdate = true;
		}
		for (const t of this.trails)
			if (t.visible) {
				t.material.opacity -= dt * (t.userData.puff ? 0.68 : 0.15);
				if (t.userData.puff) {
					t.position.y += dt * 0.9;
					t.scale.multiplyScalar(1 + dt * 1.9);
					t.quaternion.copy(c.quaternion);
				}
				t.visible = t.material.opacity > 0;
			}
		if (Math.abs(r.speed) > 5 && (r.slip > 0.35 || rain > 0.2 || r.gravel))
			for (const side of [-1, 1]) {
				const t = this.trails[this.cursor++ % this.trails.length],
					puff = !!(rain > 0.2 || r.gravel || Math.random() < 0.35);
				t.userData.puff = puff;
				t.position.copy(track.at(s - 1.42, x + side * 0.81));
				t.position.y += puff ? 0.34 : 0.047;
				t.rotation.set(pitch - pi / 2, yaw - r.angle, 0, "YXZ");
				t.scale.set(puff ? 2 : 1, puff ? 0.4 : 1, 1);
				t.visible = true;
				t.material.opacity = puff ? 0.27 : 0.59;
				t.material.color.setHex(
					puff ? (r.gravel ? 0xc69876 : 0xd5e2ef) : 0x131313,
				);
			}
	}
}
