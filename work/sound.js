;(() => {
  "use strict";
  // All sources live in this context. No audio, buffers or timers until a user gesture.
  let ctx, master, music, effects, wind, grit, air, enabled = false, place = 'home';
  let hush, ticker, bar = 0, next = 0, lastTap = -1, lastWarn = -1, lastHit = -1, lastStorm = -2;
  // A single permanent vehicle graph. The physics callback only retunes AudioParams.
  let road, motor, muffler, revs, gravel, skid, skidBand, pan, pulse;
  let rain, thunder = 0, bump = 0, beat = 0, count = 0;
  const rest = () => ({ speed: 0, brake: false, steer: 0, rough: 0, danger: 0, paused: false });
  let car = rest();
  const clamp = (n, min = 0, max = 1) => Math.min(max, Math.max(min, Number(n) || 0));
  const random = Math.random;
  function gain(to, volume = 1) {
    const g = ctx.createGain();
    g.gain.value = volume;
    g.connect(to);
    return g;
  }
  function filter(to, type, hz, q = .65) {
    const f = ctx.createBiquadFilter();
    f.type = type; f.frequency.value = hz; f.Q.value = q;
    f.connect(to);
    return f;
  }
  function oscillator(to, hz, type = 'sine') {
    const o = ctx.createOscillator();
    o.type = type; o.frequency.value = hz; o.connect(to);
    return o;
  }
  function noise(to, loop = false) {
    const s = ctx.createBufferSource();
    s.buffer = air; s.loop = loop; s.connect(to);
    if (loop) s.start(0, random() * air.duration);
    return s;
  }
  const mod = (p, rate, depth) => oscillator(gain(p, depth), rate).start();
  function fade(bus, value, tau) {
    bus.gain.setTargetAtTime(value, ctx.currentTime, tau);
  }
  function init() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    ctx = new Audio();
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -9; limiter.knee.value = 6; limiter.ratio.value = 12;
    limiter.connect(ctx.destination);
    master = gain(limiter, 0);
    effects = gain(master, .85);
    music = gain(master, 0);
    const echo = ctx.createDelay();
    echo.delayTime.value = .48;
    music.connect(echo);
    const tail = filter(master, 'lowpass', 1200);
    echo.connect(gain(tail, .25)); tail.connect(echo);

    air = ctx.createBuffer(2, ctx.sampleRate * 3, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = air.getChannelData(ch);
      for (let i = 0; i < d.length; i++) d[i] = random() * 2 - 1;
    }
    // Slow, slightly out-of-phase gusts, with a separate layer of blowing sand.
    wind = gain(master, 0); grit = gain(master, 0);
    const gust = filter(wind, 'lowpass', 375);
    mod(gust.frequency, .082, 128); mod(gust.frequency, .181, 72);
    noise(gust, true);
    const sand = filter(grit, 'bandpass', 1160, 1.7);
    mod(sand.frequency, .13, 490); noise(sand, true);
    road = gain(master, 0);
    rain = gain(road,0);
    noise(filter(rain,'bandpass',2800,.53),true);
    motor = gain(road, 0); gravel = gain(road, 0); pulse = gain(road, 0);
    muffler = filter(motor, 'lowpass', 240);
    revs = ['triangle','sawtooth','triangle'].map((shape, i) => {
      const v = oscillator(gain(muffler, [.119,.079,.039][i]), 42 * (i+1), shape);
      mod(v.frequency, 6.4 + i, .67); mod(v.frequency, .73, 1.14);
      v.start();
      return v.frequency;
    });
    // Independent road rumble and tire scrub. Slight stereo movement follows turns.
    const rumble = filter(gravel, 'bandpass', 257, .89);
    mod(rumble.frequency, 13.2, 47);
    noise(rumble, true);
    if (ctx.createStereoPanner) {
      pan = ctx.createStereoPanner(); pan.connect(road);
    }
    skid = gain(pan || road, 0);
    skidBand = filter(skid, 'bandpass', 670, 2.1);
    mod(skidBand.frequency, 8.2, 51);
    noise(skidBand, true);
    noise(filter(gain(skid, .61), 'lowpass', 470), true);
    scene(place);
  }
  function scene(name) {
    if (name !== place) {
      car = rest();
      count = beat = bump = thunder = 0;
      lastWarn = lastHit = -1;
    }
    place = name;
    if (!ctx) return;
    if (place === 'drive') { mixDrive(); return; }
    const storm = place === 'storm';
    fade(wind, storm ? .73 : .23, .33);
    fade(grit, storm ? .18 : .024, .33);
    fade(road, 0, .067);
    fade(music, storm ? .33 : place === 'shop' ? .61 : .85, .38);
  }
  function telemetry(data = {}) {
    if (place !== 'drive') return;
    const wasPaused = car.paused;
    if (data.speed != null) car.speed = clamp(data.speed, 0, 36);
    if (data.brake != null) car.brake = !!data.brake;
    if (data.steer != null) car.steer = clamp(data.steer, -1, 1);
    if (data.rough != null) car.rough = clamp(data.rough);
    if (data.danger != null) car.danger = clamp(data.danger);
    if (data.paused != null) car.paused = !!data.paused;
    if (!ctx || !enabled || document.hidden || (wasPaused && car.paused)) return;
    if (wasPaused !== car.paused) beat = bump = 0;
    const wet = [1,4,5].includes(data.chapter);
    fade(rain,wet?.028+.05*car.danger:0,.21);
    const strike=Math.floor((data.elapsed-.29)/6.6);
    if(data.chapter===5&&strike>thunder&&!car.paused){
      thunder=strike;
      note(road,ctx.currentTime,125,.59,1.85,'noise',125,.07);
      note(road,ctx.currentTime+.15,74,.18,2.2,'triangle',32,.16);
    }
    mixDrive();
  }
  function mixDrive() {
    const now = ctx.currentTime;
    if (car.paused) {
      fade(road, 0, .038);
      fade(wind, .13, .1); fade(grit, .012, .1); fade(music, .12, .14);
      return;
    }
    const v = car.speed / 36, d = car.danger, r = car.rough;
    const slide = clamp((Math.abs(car.steer) - .32) / .68);
    const slip = clamp((slide * slide * 1.16 + (car.brake ? .72 : 0)) * v * 1.3);
    const rev = 38 + v * (car.brake ? 40 : 59) + 6 * Math.sin(Math.PI * v);
    revs.forEach((p,i) => p.setTargetAtTime(rev * [1,2.012,2.987][i], now, .074));
    muffler.frequency.setTargetAtTime(113 + 290*v - (car.brake ? 85*v : 0), now, .092);
    skidBand.frequency.setTargetAtTime(427 + 554 * slip, now, .064);
    if (pan) pan.pan.setTargetAtTime(car.steer * .43, now, .09);
    fade(road, .91, .074);
    fade(motor, (.45 + .5 * v) * (car.brake ? .74 : 1), .075);
    fade(gravel, (.34 + .55 * r) * v, .08);
    fade(skid, .42 * slip, .052);
    fade(wind, .23 + .32 * v + .21 * d, .17);
    fade(grit, .024 + .047 * v + .096 * d, .15);
    fade(music, .42 - .3 * d, .22);
    fade(pulse, .16 + .84 * d, .11);
  }
  // Twin thuds and a short, dark ostinato accelerate from 62 to 145 bpm.
  function chase(now) {
    const v = car.speed / 36, r = car.rough, d = car.danger;
    if (v > .08 && now >= bump) {
      const level = (.03 + .095*r) * Math.sqrt(v);
      note(road, now, 114 + random()*34, level, .18, 'triangle', 44);
      note(road, now, 624 + random()*320, level * 2.6, .116, 'noise');
      bump = now + (.14 + random() * .53) / (.33 + .75*v + .79*r);
    }
    if (now + .12 < beat) return;
    const t = Math.max(now + .01, beat), gap = 60 / (62 + 83*d);
    const hz = [146.83,146.83,164.81,146.83,146.83,196,174.61,164.81][count++ % 8];
    note(pulse, t, 112, .176, .24, 'sine', 48, .013);
    note(pulse, t + .27*gap, 135, .113, .154, 'sine', 66, .011);
    note(pulse, t, hz, .085, .6*gap, 'triangle', hz, .027);
    if (d > .52) note(pulse, t + .5*gap, hz*1.5, .053, .42*gap, 'triangle', hz*1.5, .015);
    beat = t + gap;
  }
  function note(bus, t, hz, volume, len, type = 'sine', end = hz, attack = .005) {
    const env = gain(bus, 0), p = env.gain;
    const s = type === 'noise' ? noise(filter(env, 'bandpass', hz)) : oscillator(env, hz, type);
    if (s.frequency && end !== hz) {
      s.frequency.setValueAtTime(hz, t);
      s.frequency.exponentialRampToValueAtTime(end, t + len);
    }
    p.setValueAtTime(0, t);
    p.linearRampToValueAtTime(volume, t + attack);
    p.exponentialRampToValueAtTime(.0001, t + len);
    s.start(t); s.stop(t + len + .02);
  }
  // Sparse plucked melody over shifting open intervals. Schedule in audio time.
  const score = [
    [73.42, 220, 293.66, 329.63], [65.41, 261.63, 220], [58.27, 174.61, 220, 293.66],
    [55, 164.81], [73.42, 293.66, 392, 440], [87.31, 349.23, 293.66],
    [65.41, 196, 220, 261.63], [73.42, 220, 146.83]
  ];
  function tick() {
    if (!enabled || document.hidden) return;
    const now = ctx.currentTime;
    if (place === 'drive' && !car.paused) chase(now);
    if (now + .35 < next) return;
    const t = Math.max(now + .025, next);
    const [root, ...notes] = score[bar++ % score.length];
    note(music, t, root, .093, 8.9, 'triangle', root, 1.55);
    note(music, t, root * 1.5, .044, 8.4, 'sine', root * 1.502, 2.12);
    notes.forEach((hz, i) => {
      const at = t + [.24, 1.68, 2.4][i];
      note(music, at, hz, .065, 3.7, 'triangle', hz, .03);
      note(music, at, hz * 2.004, .018, 1.38, 'sine', hz * 2, .012);
    });
    next = t + 5.76;
  }
  function play(name) {
    if (!enabled || !ctx || document.hidden) return;
    const t = ctx.currentTime;
    const driving = place === 'drive' && ['hit','warn','loot','start'].includes(name);
    if (driving && car.paused) return;
    const fx = (delay, ...args) => note(driving ? road : effects, t + delay, ...args);
    switch (name) {
      case 'tap':
        if (t - lastTap < .045) break;
        lastTap = t;
        fx(0, 490 + random()*60, .092, .062, 'triangle', 238);
        fx(0, 1850, .15, .044, 'noise'); break;
      case 'buy': case 'loot':
        fx(0, 330, .105, .16, 'triangle');
        fx(.063, name === 'loot' ? 660 : 440, .09, .34); break;
      case 'start':
        fx(0, 310, .34, .29, 'noise');
        fx(.07, 40, .16, 1.19, 'triangle', 128, .26);
        fx(.22, 180, .34, 1.4, 'noise', 180, .2); break;
      case 'radio':
        fx(0, 1350, .28, .32, 'noise'); fx(.08, 840, .05, .13);
        fx(.18, 1200, .17, .43, 'noise'); break;
      case 'hit':
        if (t - lastHit < .112) break;
        lastHit = t;
        fx(0, 161, .288, .41, 'triangle', 36);
        fx(0, 700 + random()*330, .67, .217, 'noise');
        fx(.019, 392 + random()*46, .098, .241, 'triangle', 210);
        fx(.067, 196, .64, .54, 'noise');
        fx(.134, 87, .12, .31, 'sine', 40);
        fx(.174, 985, .25, .24, 'noise'); break;
      case 'warn':
        if (t - lastWarn < .54) break;
        lastWarn = t;
        fx(0, 587.33, .093, .128, 'sine', 554.37, .012);
        fx(.135, 440, .093, .174, 'triangle', 415.3, .01); break;
      case 'storm':
        if (t - lastStorm < 1.3) break;
        lastStorm = t;
        fx(0, 320, .93, 2.34, 'noise', 320, .245);
        fx(.025, 1110, .37, 1.51, 'noise', 1110, .2);
        fx(.18, 131, .235, 1.93, 'triangle', 36, .064);
        fx(.28, 79, .166, 1.53, 'sine', 31, .06); break;
      case 'win': case 'lose':
        fade(music, .1, .11);
        music.gain.setTargetAtTime(.8, t + 2.6, .72);
        (name === 'win' ? [146.83, 220, 293.66, 369.99, 440] : [220, 174.61, 146.83, 73.42])
          .forEach((hz, i) => fx(i * .31, hz, .115, 3.45, 'triangle', hz, .08));
    }
  }
  function sync() {
    if (!ctx) return;
    clearTimeout(hush); clearInterval(ticker);
    if (enabled && !document.hidden) {
      ctx.resume().catch(() => {});
      fade(master, .79, .04);
      if (place === 'drive') mixDrive();
      tick(); ticker = setInterval(tick, 90);
    } else {
      fade(master, 0, .018);
      const stop = () => ctx.suspend().catch(() => {});
      if (document.hidden) stop(); else hush = setTimeout(stop, 150);
    }
  }
  function enable(on) {
    if (on && enabled && ctx && ctx.state === 'running') return true;
    if (on && !ctx) {
      try { init(); } catch { enabled = false; return false; }
    }
    enabled = !!(ctx && on);
    sync();
    return enabled;
  }
  document.addEventListener('visibilitychange', sync);
  window.SFX = { enable, scene, play, telemetry };
})();
