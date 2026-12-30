(() => {
  const yard = document.querySelector('.yard');
  const button = document.querySelector('#wind');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const grit = document.querySelector('#grit').getContext('2d');
  const ground = document.querySelector('#ground').getContext('2d');
  const air = document.querySelector('#air').getContext('2d');
  if (!grit || !ground || !air) return;

  const random = (min, max) => min + Math.random() * (max - min);
  const tau = Math.PI * 2;
  const sand = ['#e6b783', '#b67c48', '#dac2a4', '#f7deba', '#966438'];
  const stones = ['#90725a', '#9c8c79', '#806652', '#a18874', '#706159'];
  const pick = list => list[Math.floor(random(0, list.length))];
  const unit = n => Math.max(0, Math.min(n, 1));
  let width, height, scale, rocks, motes, clouds;
  let enabled = !reduced.matches;
  let time = 0, last = 0, frame = 0;

  // Build irregular, soft-edged dust textures once. Each octave adds finer swirls.
  function plume() {
    const texture = document.createElement('canvas');
    texture.width = 256;
    texture.height = 96;
    const ctx = texture.getContext('2d');
    const pixels = ctx.createImageData(texture.width, texture.height);
    const field = new Float32Array(texture.width * texture.height);
    for (let step = 32; step >= 2; step /= 2) {
      const cols = Math.ceil(texture.width / step) + 1;
      const grid = Float32Array.from({length: cols * (Math.ceil(texture.height / step) + 1)}, () => Math.random() - .5);
      for (let y = 0; y < texture.height; y++) {
        const fy = (y % step) / step;
        for (let x = 0; x < texture.width; x++) {
          const fx = (x % step) / step;
          const i = Math.floor(y / step) * cols + Math.floor(x / step);
          const a = grid[i] * (1 - fx) + grid[i + 1] * fx;
          const b = grid[i + cols] * (1 - fx) + grid[i + cols + 1] * fx;
          field[y * texture.width + x] += (a * (1 - fy) + b * fy) * Math.sqrt(step / 32);
        }
      }
    }
    for (let i = 0; i < field.length; i++) {
      const x = (i % texture.width) / 128 - 1;
      const y = Math.floor(i / texture.width) / 48 - 1 + .17 * Math.sin(6 * x);
      const fade = unit(1 - x * x - y * y);
      const density = unit(.36 + field[i] * .85) * fade * fade;
      pixels.data.set([228, 193, 149, 255 * density], i * 4);
    }
    ctx.putImageData(pixels, 0, 0);
    return texture;
  }
  const textures = [plume(), plume(), plume()];

  // A stationary layer of individually shadowed grit covers the slab, without piles.
  function scatter(count) {
    for (let i = 0; i < count; i++) {
      const x = random(0, width);
      const y = random(.06 * height, height);
      const size = (.38 + Math.pow(Math.random(), 4) * 1.85) * scale;
      grit.globalAlpha = random(.25, .78);
      grit.fillStyle = '#20150e';
      grit.fillRect(x + .35 * size, y + .64 * size, 1.3 * size, size);
      grit.fillStyle = pick(sand);
      grit.fillRect(x, y, size * random(.8, 1.5), size * random(.56, 1));
    }
  }

  function pebble() {
    const radius = random(1.8, 5.2) * scale;
    const points = Array.from({length: 8}, (_, i) => {
      const angle = tau * (i + random(-.25, .25)) / 8;
      const r = radius * random(.76, 1.18);
      return [r * Math.cos(angle), r * .82 * Math.sin(angle)];
    });
    const edge = new Path2D();
    points.forEach(([x, y]) => edge.lineTo(x, y));
    edge.closePath();
    return {
      x: random(0, width), y: random(height * .09, height), vx: 0, vy: 0,
      radius, edge, angle: random(0, tau), travel: 0,
      threshold: random(.58, 1) + radius / scale * .035, tint: pick(stones)
    };
  }

  function roll(p, dt, force, drift) {
    // Static friction is higher than rolling friction. Fast gusts lift the light stones.
    const drive = Math.max(0, force - p.threshold + (p.vx > 1 ? .12 : 0));
    p.vx = Math.max(0, p.vx + dt * (drive * 570 * scale - 25 * p.radius - 2.1 * p.vx));
    p.vy += (drift * p.vx - p.vy) * dt * 4;
    const dx = p.vx * dt;
    p.travel += dx;
    p.angle += dx / (p.radius * 1.45);
    p.x += dx;
    p.y += p.vy * dt;
    if (p.x > width + 14) {
      p.x = -12;
      p.y = random(.1, .95) * height;
    }
    if (p.y > height + 8) p.y = .08 * height;
    if (p.y < .06 * height) p.y = height;
    const hop = unit(p.vx / 65) * Math.abs(Math.sin(p.travel / (p.radius * 3))) * p.radius;
    const r = p.radius;
    ground.save();
    ground.translate(p.x, p.y);
    ground.fillStyle = 'rgba(20,12,7,.6)';
    ground.translate(r * .38 + hop, r * .62 + hop);
    ground.rotate(p.angle);
    ground.fill(p.edge);
    ground.restore();

    // Shade in world coordinates, independently of the rotating silhouette.
    ground.save();
    ground.translate(p.x, p.y - hop * .5);
    const shade = ground.createLinearGradient(-r * .65, -r * .8, r * .55, r * .7);
    shade.addColorStop(0, '#f0d6b6');
    shade.addColorStop(.28, p.tint);
    shade.addColorStop(.7, p.tint);
    shade.addColorStop(1, '#3c281b');
    ground.rotate(p.angle);
    ground.clip(p.edge);
    ground.rotate(-p.angle);
    ground.fillStyle = shade;
    ground.fillRect(-r * 1.5, -r * 1.5, r * 3, r * 3);
    ground.rotate(p.angle);
    ground.fillStyle = 'rgba(40,24,15,.24)';
    ground.fillRect(-r, -.3 * r, .85 * r, r);
    ground.restore();
  }

  function dust(radius, speed) {
    return {
      x: random(0, width), y: random(.1, .96) * height,
      phase: random(0, tau), speed: speed * scale, radius: radius * scale,
      tint: pick(sand), texture: pick(textures)
    };
  }

  // A front travels across the slab. Low clouds lead the sand and heavier grit.
  function gust(x, y) {
    const t = time - x / (440 * scale) + .34 * Math.sin(y / (125 * scale));
    const pulse = .5 + .5 * Math.cos(1.04 * t + .58 * Math.sin(t * .5));
    return .16 + .12 * Math.sin(t * 2.5 + y * .013) + pulse * pulse * (.95 + .23 * Math.cos(t * 2.7));
  }

  function blow(p, dt, isCloud) {
    const strength = gust(p.x, p.y);
    const eddy = time * 1.9 + p.phase + p.x * .008;
    const drift = .21 * Math.sin(.91 * time) + .16 * Math.cos(eddy);
    const speed = p.speed * (.35 + strength);
    p.x += speed * dt;
    p.y += (speed * drift + 6 * Math.sin(eddy * 1.91)) * dt;
    if (p.x - p.radius > width) {
      p.x = -p.radius;
      p.y = random(.08, .97) * height;
    }
    if (p.y < height * .05 - p.radius) p.y = height + p.radius;
    if (p.y > height + p.radius) p.y = height * .05 - p.radius;
    const fade = unit((p.y / height - .055) * 12) * unit((1 - p.y / height) * 14);
    if (isCloud) {
      air.save();
      air.globalAlpha = fade * (.075 + .15 * strength);
      air.translate(p.x, p.y);
      air.rotate(drift * .75);
      const h = p.radius * (.52 + .16 * Math.sin(eddy * .6));
      air.drawImage(p.texture, -p.radius, -h / 2, p.radius * 2, h);
      air.restore();
    } else {
      air.globalAlpha = fade * (.23 + strength * .33) * (.62 + .32 * Math.sin(eddy));
      air.fillStyle = p.tint;
      air.fillRect(p.x, p.y, p.radius + speed * .005, p.radius);
    }
  }

  function paint(dt) {
    time += dt;
    ground.clearRect(0, 0, width, height);
    air.clearRect(0, 0, width, height);
    for (const stone of rocks) {
      roll(stone, dt, gust(stone.x, stone.y), .25 * Math.sin(time + stone.y * .015));
    }
    for (const cloud of clouds) blow(cloud, dt, true);
    for (const mote of motes) blow(mote, dt, false);
    air.globalAlpha = 1;
  }

  function resize() {
    width = yard.clientWidth;
    height = yard.clientHeight;
    const area = width * height;
    scale = Math.max(.82, Math.min(1.6, Math.sqrt(area / 1150000)));
    // Limit backing-store size on large or high density displays.
    const dpr = Math.min(devicePixelRatio, 2, Math.sqrt(2600000 / area));
    for (const ctx of [grit, ground, air]) {
      ctx.canvas.width = Math.ceil(width * dpr);
      ctx.canvas.height = Math.ceil(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    const density = Math.max(.36, Math.min(1.65, area / 1320000));
    scatter(3400 * density);
    rocks = Array.from({length: 31 * density}, pebble);
    motes = Array.from({length: 300 * density}, () => dust(random(.55, 1.8), random(38, 165)));
    clouds = Array.from({length: 13 * density}, () => dust(random(112, 280), random(82, 153)));
    paint(0);
  }

  function tick(now) {
    if (!last) last = now;
    const elapsed = now - last;
    if (elapsed >= 1000 / 40) {
      paint(Math.min(elapsed / 1000, .05));
      last = now;
    }
    frame = requestAnimationFrame(tick);
  }

  function sync() {
    cancelAnimationFrame(frame);
    last = 0;
    button.setAttribute('aria-pressed', String(enabled));
    button.title = enabled ? '바람 멈추기' : '바람 켜기';
    if (enabled && !document.hidden) frame = requestAnimationFrame(tick);
  }

  button.addEventListener('click', () => { enabled = !enabled; sync(); });
  reduced.addEventListener('change', () => { enabled = !reduced.matches; sync(); });
  document.addEventListener('visibilitychange', sync);
  new ResizeObserver(resize).observe(yard);
  button.hidden = false;
  sync();
})();
