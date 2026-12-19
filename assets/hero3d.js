// Ascent home hero: a live solar system behind the opening screen.
// Loads after the page, pauses when off-screen or hidden, and draws one still frame for reduced motion.
(function () {
  const host = document.getElementById("space");
  if (!host || !window.THREE) return;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" }); }
  catch (e) { return; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
  host.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 400);

  // soft round texture for glows, stars and particles
  function glowTex(stops) {
    const c = document.createElement("canvas"); c.width = c.height = 128;
    const g = c.getContext("2d"), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    stops.forEach(([o, col]) => r.addColorStop(o, col));
    g.fillStyle = r; g.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }
  const dot = glowTex([[0, "rgba(255,255,255,1)"], [0.25, "rgba(255,255,255,.8)"], [1, "rgba(255,255,255,0)"]]);
  const sunGlow = glowTex([[0, "rgba(255,236,190,1)"], [0.18, "rgba(255,196,107,.85)"], [0.45, "rgba(255,120,90,.25)"], [1, "rgba(255,92,138,0)"]]);
  const blueGlow = glowTex([[0, "rgba(143,211,255,.55)"], [1, "rgba(143,211,255,0)"]]);

  // stars that twinkle
  const starMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { t: { value: 0 }, map: { value: dot } },
    vertexShader: "attribute float s;attribute float p;uniform float t;varying float a;void main(){a=.45+.55*sin(t*1.3+p);vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=s*(260./-mv.z);gl_Position=projectionMatrix*mv;}",
    fragmentShader: "uniform sampler2D map;varying float a;void main(){vec4 c=texture2D(map,gl_PointCoord);gl_FragColor=vec4(vec3(.85,.92,1.)*c.rgb,c.a*a);}"
  });
  {
    const n = 2600, pos = new Float32Array(n * 3), s = new Float32Array(n), p = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const u = Math.random() * 2 - 1, th = Math.random() * Math.PI * 2, r = 90 + Math.random() * 60, q = Math.sqrt(1 - u * u);
      pos.set([r * q * Math.cos(th), r * u, r * q * Math.sin(th)], i * 3);
      s[i] = Math.random() < 0.04 ? 2.6 : 0.6 + Math.random() * 1.1; p[i] = Math.random() * 6.28;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("s", new THREE.BufferAttribute(s, 1));
    g.setAttribute("p", new THREE.BufferAttribute(p, 1));
    scene.add(new THREE.Points(g, starMat));
  }

  // the system, tilted toward us
  const sys = new THREE.Group(); sys.rotation.x = 0.42; sys.rotation.z = -0.12; scene.add(sys);
  const sun = new THREE.Mesh(new THREE.SphereGeometry(1.15, 48, 48), new THREE.MeshBasicMaterial({ color: 0xffe2a8 }));
  sys.add(sun);
  const halo1 = new THREE.Sprite(new THREE.SpriteMaterial({ map: sunGlow, blending: THREE.AdditiveBlending, depthWrite: false }));
  const halo2 = halo1.clone(); halo2.material = halo1.material.clone(); halo2.material.opacity = 0.45;
  halo1.scale.setScalar(7); halo2.scale.setScalar(18); sys.add(halo1, halo2);
  sys.add(new THREE.PointLight(0xfff1d6, 2.4, 0, 0));
  scene.add(new THREE.AmbientLight(0x6f82a3, 0.18));

  const PL = [
    { r: 2.3, s: 0.13, c: 0x9c9488, v: 1.6 },
    { r: 3.2, s: 0.22, c: 0xe8c58f, v: 1.15 },
    { r: 4.4, s: 0.28, c: 0x3f8fd6, v: 0.85, earth: true },
    { r: 5.7, s: 0.19, c: 0xd46a4a, v: 0.65 },
    { r: 9.0, s: 0.62, c: 0xd8a878, v: 0.3 },
    { r: 12.2, s: 0.52, c: 0xe9d3a0, v: 0.2, ring: true }
  ];
  const planets = PL.map((d, i) => {
    const orbit = new THREE.LineLoop(
      new THREE.BufferGeometry().setFromPoints(Array.from({ length: 160 }, (_, k) => new THREE.Vector3(Math.cos(k / 160 * 6.283) * d.r, 0, Math.sin(k / 160 * 6.283) * d.r))),
      new THREE.LineBasicMaterial({ color: d.earth ? 0x8fd3ff : 0x5b6f96, transparent: true, opacity: d.earth ? 0.45 : 0.18 }));
    sys.add(orbit);
    const pivot = new THREE.Group(); sys.add(pivot);
    const m = new THREE.Mesh(new THREE.SphereGeometry(d.s, 32, 32), new THREE.MeshStandardMaterial({ color: d.c, roughness: 0.9, metalness: 0, emissive: d.earth ? 0x0a2a55 : 0x000000 }));
    m.position.x = d.r; pivot.add(m);
    pivot.rotation.y = i * 1.7 + 0.6;
    if (d.ring) {
      const ring = new THREE.Mesh(new THREE.RingGeometry(d.s * 1.4, d.s * 2.3, 64), new THREE.MeshBasicMaterial({ color: 0xcdb98c, side: THREE.DoubleSide, transparent: true, opacity: 0.45 }));
      ring.rotation.x = 1.2; m.add(ring);
    }
    if (d.earth) {
      // the Type I touch: a sparkling ring of orbital collectors and a glow
      const n = 220, pos = new Float32Array(n * 3);
      for (let k = 0; k < n; k++) { const a = k / n * 6.283; pos.set([Math.cos(a) * 0.52, (Math.random() - 0.5) * 0.02, Math.sin(a) * 0.52], k * 3); }
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      const swarm = new THREE.Points(g, new THREE.PointsMaterial({ map: dot, size: 0.07, color: 0xbfe6ff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
      swarm.rotation.x = 0.3; m.add(swarm); d.swarm = swarm;
      const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: blueGlow, blending: THREE.AdditiveBlending, depthWrite: false })); gl.scale.setScalar(1.6); m.add(gl);
      const moon = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 16), new THREE.MeshStandardMaterial({ color: 0xbbbbbb, roughness: 1 }));
      const mp = new THREE.Group(); moon.position.x = 0.8; mp.add(moon); m.add(mp); d.moon = mp;
    }
    return { d, pivot, m };
  });

  // asteroid belt
  const belt = (() => {
    const n = 1400, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, r = 6.6 + Math.random() * 1.1; pos.set([Math.cos(a) * r, (Math.random() - 0.5) * 0.25, Math.sin(a) * r], i * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const b = new THREE.Points(g, new THREE.PointsMaterial({ map: dot, size: 0.06, color: 0x9fb1cb, transparent: true, opacity: 0.55, depthWrite: false }));
    sys.add(b); return b;
  })();

  // shooting stars
  const shooters = Array.from({ length: 2 }, () => {
    const g = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
    const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending }));
    scene.add(l); return { l, life: 0, wait: 2 + Math.random() * 6, p: new THREE.Vector3(), v: new THREE.Vector3() };
  });

  // layout: sun sits right on wide screens, top on narrow ones
  let W = 1, H = 1, narrow = false;
  const anchor = new THREE.Vector3();
  function resize() {
    const r = host.getBoundingClientRect(); W = Math.max(1, r.width); H = Math.max(1, r.height);
    renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix();
    narrow = W < 860;
    anchor.set(narrow ? 0 : 9.5, narrow ? 8.5 : 0.8, 0);
    sys.scale.setScalar(narrow ? 0.55 : 0.9);
  }
  new ResizeObserver(resize).observe(host); resize();

  let mx = 0, my = 0, cx = 0, cy = 0, scrollK = 0;
  addEventListener("pointermove", e => { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; }, { passive: true });
  addEventListener("scroll", () => { scrollK = Math.min(1, scrollY / Math.max(1, H)); }, { passive: true });

  let visible = true;
  new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible && !reduce) loop(); }).observe(host);
  document.addEventListener("visibilitychange", () => { if (!document.hidden && !reduce) loop(); });

  const clock = new THREE.Clock(); let t = 0, running = false;
  function step(dt) {
    t += dt; starMat.uniforms.t.value = t;
    cx += (mx - cx) * Math.min(1, dt * 2); cy += (my - cy) * Math.min(1, dt * 2);
    camera.position.set(cx * 1.6, 5.2 - cy * 1.0 - scrollK * 2.5, (narrow ? 30 : 22) - scrollK * 4);
    camera.lookAt(0, -scrollK * 1.5, 0);
    sys.position.copy(anchor);
    planets.forEach(({ d, pivot, m }) => { pivot.rotation.y += dt * d.v * 0.25; m.rotation.y += dt * 0.6; if (d.swarm) d.swarm.rotation.y -= dt * 0.8; if (d.moon) d.moon.rotation.y += dt * 1.6; });
    belt.rotation.y += dt * 0.02;
    const pulse = 1 + Math.sin(t * 1.7) * 0.04;
    halo1.scale.setScalar(7 * pulse); halo2.scale.setScalar(18 * (2 - pulse));
    shooters.forEach(s => {
      if (s.life <= 0) {
        s.wait -= dt; s.l.material.opacity = 0;
        if (s.wait <= 0) {
          s.life = 1; s.wait = 4 + Math.random() * 9;
          s.p.set(-30 + Math.random() * 60, 12 + Math.random() * 10, -20 - Math.random() * 20);
          s.v.set(-14 - Math.random() * 10, -7 - Math.random() * 5, 0);
        }
        return;
      }
      s.life -= dt * 1.1; s.p.addScaledVector(s.v, dt);
      const a = s.l.geometry.attributes.position;
      a.setXYZ(0, s.p.x, s.p.y, s.p.z); a.setXYZ(1, s.p.x - s.v.x * 0.12, s.p.y - s.v.y * 0.12, s.p.z); a.needsUpdate = true;
      s.l.material.opacity = Math.sin(Math.max(0, s.life) * Math.PI) * 0.9;
    });
    renderer.render(scene, camera);
  }
  function loop() {
    if (running) return; running = true; clock.getDelta();
    (function f() {
      if (!visible || document.hidden) { running = false; return; }
      step(Math.min(clock.getDelta(), 0.05)); requestAnimationFrame(f);
    })();
  }
  if (reduce) { step(0.016); planets.forEach(() => {}); }
  else loop();
  host.classList.add("on");
})();
