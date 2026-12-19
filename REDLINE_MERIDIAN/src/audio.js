export class Sound {
	start() {
		if (this.ctx) {
			this.ctx.resume();
			return;
		}
		const Audio = window.AudioContext || window.webkitAudioContext;
		if (!Audio) return;
		const c = new Audio();
		this.ctx = c;
		c.resume();
		const compressor = c.createDynamicsCompressor();
		compressor.connect(c.destination);
		const gain = (out) => {
			const g = c.createGain();
			g.gain.value = 0;
			g.connect(out);
			return g;
		};
		const master = gain(compressor),
			cabin = c.createBiquadFilter();
		cabin.connect(master);
		const engine = gain(cabin),
			effects = gain(cabin),
			music = gain(master);
		this.buses = { master, engine, effects, music };
		this.cut = cabin.frequency;
		const buffer = c.createBuffer(1, c.sampleRate * 3, c.sampleRate),
			data = buffer.getChannelData(0);
		for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
		const smooth = (p, v, t = 0.035) => p.setTargetAtTime(v, c.currentTime, t);
		this.smooth = smooth;
		// All sources stay connected; envelopes reuse the same voices.
		function voice(bus, type, q = 1, spatial = false) {
			const pan = spatial ? c.createStereoPanner() : null;
			if (pan) pan.connect(bus);
			const amp = gain(pan || bus);
			let src, pitch;
			if (type === "bandpass" || type === "lowpass") {
				src = c.createBufferSource();
				src.buffer = buffer;
				src.loop = true;
				const filter = c.createBiquadFilter();
				filter.type = type;
				filter.Q.value = q;
				src.connect(filter);
				filter.connect(amp);
				pitch = filter.frequency;
				src.start(0, Math.random() * 3);
			} else {
				src = c.createOscillator();
				src.type = type;
				src.connect(amp);
				pitch = src.frequency;
				src.start();
			}
			return (hz, level, pos = 0, time = 0.035) => {
				smooth(pitch, hz, time);
				smooth(amp.gain, level, time);
				if (pan) smooth(pan.pan, pos, 0.08);
			};
		}
		const noise = (q, pan) => voice(effects, "bandpass", q, pan);
		this.v = {
			bass: voice(engine, "triangle"),
			fire: voice(engine, "sawtooth"),
			harmonic: voice(engine, "triangle"),
			boost: voice(engine, "sine"),
			air: voice(engine, "bandpass", 3),
			pop: voice(engine, "lowpass", 2),
			road: noise(0.8),
			tires: noise(5),
			brakes: noise(18),
			stones: noise(1),
			spring: noise(3),
			crash: noise(0.6),
			wind: noise(0.6),
			rain: noise(0.45, true),
			thunder: noise(2, true),
			traffic: noise(1, true),
			pad: voice(music, "sine", 1, true),
			bassNote: voice(music, "triangle"),
			lead: voice(music, "sine", 1, true),
		};
		this.clock =
			this.pop =
			this.startup =
			this.stop =
			this.hit =
			this.bump =
			this.shift =
			this.storm =
			this.side =
			this.load =
			this.spool =
				0;
	}
	update(dt, s, settings) {
		if (!this.ctx) return;
		const v = this.v,
			rand = Math.random,
			decay = (t) => Math.exp(-dt / t),
			clamp = (x) => Math.max(0, Math.min(1, x));
		for (const key in this.buses)
			this.smooth(this.buses[key].gain, (settings[key] / 100) ** 1, 0.06);
		this.smooth(this.cut, s.cockpit ? 1900 : 16000, 0.14);
		this.clock += dt;
		const t = this.clock,
			motion = clamp(Math.abs(s.speed) / 55),
			roll = clamp(motion * 8),
			gas = s.throttle;
		if (s.running && !this.on) {
			this.startup = 1;
			this.stop = 0;
		}
		if (!s.running && this.on) {
			this.stop = 1;
			this.startup = 0;
		}
		if (s.running && this.on) {
			if (this.gear !== s.gear) {
				this.shift = 1;
				this.bump = 0.65;
			}
			if (
				s.rpm > 3200 &&
				(this.load - gas > 0.24 || (!gas && rand() < dt * 1.6))
			)
				this.pop = 1;
		}
		this.gear = s.gear;
		this.load = gas;
		this.on = s.running;
		const power = s.running ? 1 : this.stop,
			cylinders = [6, 4, 8][s.car],
			blower = s.car === 2;
		const rev = clamp(s.rpm / 7500),
			start = this.startup;
		const rpm =
			(Math.max(810, s.rpm) +
				2200 * start * (1 - start) +
				18 * Math.sin(t * 29) +
				10 * Math.sin(t * 47)) *
			(1 - 0.67 * start ** 5) *
			(1 - 0.21 * this.shift) *
			power;
		const hz = Math.max(24, (rpm * cylinders) / 120),
			level = power * (0.48 + 0.52 * gas) * (1 - 0.42 * this.shift);
		v.bass(hz / 2, level * (blower ? 0.32 : 0.19));
		v.fire(hz, level * [0.13, 0.18, 0.105][s.car]);
		v.harmonic(hz * [2, 2.5, 1.5][s.car], level * (0.065 + 0.075 * rev));
		this.spool += (gas * rev - this.spool) * (1 - decay(0.32));
		v.boost(
			blower ? rpm * 0.25 + 90 : 650 + this.spool * 1850,
			power * (blower ? 0.055 * rev : 0.04 * this.spool),
		);
		v.air(
			1700 + rev * 1200,
			power *
				(blower
					? 0.06 * gas
					: 0.18 * this.spool +
						0.48 * this.shift +
						0.36 * Math.max(0, this.spool - gas)),
		);
		v.pop(
			145 + 540 * this.pop + 155 * start,
			0.94 * this.pop + 0.42 * start + 0.27 * this.stop,
			0,
			0.009,
		);
		if (s.hit) this.hit = 1;
		if (rand() < dt * roll * (s.gravel ? 12 : 0.85)) this.bump = rand();
		v.road(80 + motion * 260, 0.21 * roll);
		v.tires(800 + 420 * s.slip + rand() * 55, 0.49 * s.slip * roll);
		v.brakes(2100 + motion * 800, s.brake ? 0.23 * roll : 0);
		v.stones(
			700 + rand() * 2000,
			s.gravel ? roll * (0.13 + rand() * 0.35) : 0,
			0,
			0.012,
		);
		v.spring(68 + 60 * this.bump, this.bump * 0.65);
		v.crash(110 + this.hit ** 4 * 1900, this.hit * 1.6, 0, 0.006);
		v.wind(380 + motion * 750, 0.34 * motion ** 2);
		v.rain(4500, s.rain * 0.15, 0.25 * Math.sin(t * 0.7));
		if (s.rain > 0.45 && this.storm < 0.035 && rand() < dt * 0.07) {
			this.storm = 1;
			this.side = rand() * 2 - 1;
		}
		v.thunder(
			55 + this.storm * 75,
			this.storm * (0.62 + rand() * 0.4),
			this.side,
			0.12,
		);
		const distance = Math.abs(s.traffic);
		v.traffic(
			260 + motion * 360 + Math.sin(t) * 50,
			(s.city ? 0.063 : 0) + (distance < 100 ? 0.54 / (1 + distance * 0.4) : 0),
			distance < 100 ? Math.tanh(s.traffic / 4) : 0,
		);
		const beat = t * 3.2,
			step = Math.floor(beat),
			root = [110, 82.41, 98, 73.42][(step >> 4) % 4];
		v.bassNote(root, 0.052);
		v.pad(root * 3, 0.021, -0.48, 0.16);
		v.lead(
			root * [4, 6, 8, 9, 6, 4, 12, 8][step % 8],
			0.048 * Math.exp(-4 * (beat - step)),
			0.52,
		);
		this.hit *= decay(0.24);
		this.bump *= decay(0.085);
		this.storm *= decay(1.6);
		this.pop *= decay(0.045);
		this.shift *= decay(0.115);
		this.startup *= decay(0.42);
		this.stop *= decay(0.23);
	}
}
