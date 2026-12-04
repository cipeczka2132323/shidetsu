// SHIDETSU – prawdziwy model 3D logo (Three.js): wytłoczony kształt z fazą i chromowym materiałem
import * as THREE from 'three';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';

const stage = document.getElementById('stage');
const fallback = document.getElementById('logo');

try {
  const svgText = await (await fetch('logo.svg')).text();
  const data = new SVGLoader().parse(svgText);

  // --- renderer ---
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const cv = renderer.domElement;
  cv.className = 'logo-canvas';
  stage.appendChild(cv);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, 2, 1, 5000);

  // --- studio do odbić: ciemne tło + jasne paski światła (softboxy) ---
  const env = new THREE.Scene();
  // klasyczny „chromowy” gradient: jasne niebo, ciemny horyzont, szary dół
  const gc = document.createElement('canvas'); gc.width = 8; gc.height = 512;
  const gx = gc.getContext('2d'), gr = gx.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0.00, '#ffffff'); gr.addColorStop(0.30, '#cfd3da'); gr.addColorStop(0.47, '#5b5f68');
  gr.addColorStop(0.50, '#08080a'); gr.addColorStop(0.56, '#2a2b30'); gr.addColorStop(0.80, '#8d9098'); gr.addColorStop(1, '#3a3b40');
  gx.fillStyle = gr; gx.fillRect(0, 0, 8, 512);
  const gtex = new THREE.CanvasTexture(gc); gtex.colorSpace = THREE.SRGBColorSpace;
  env.add(new THREE.Mesh(new THREE.SphereGeometry(100, 48, 32),
    new THREE.MeshBasicMaterial({ map: gtex, side: THREE.BackSide })));
  const strip = (w, h, x, y, z, ry, rz, c = 1) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(c, c, c * 1.04), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); m.rotateZ(rz || 0); m.rotation.y += ry || 0;
    env.add(m);
  };
  strip(140, 10, 0, 55, 40, 0, 0, 6);          // górny pasek
  strip(12, 90, -70, 10, 45, 0, 0, 4);         // lewy softbox
  strip(12, 90, 70, 0, 45, 0, 0, 3);           // prawy softbox
  strip(120, 6, 0, -40, 60, 0, 0.25, 2.2);     // dolny skośny pasek
  strip(30, 30, 30, 30, -60, 0, 0, 1.5);       // światło z tyłu (krawędzie)
  strip(110, 40, -10, 30, 90, 0, -0.2, 1.6);    // duży softbox za kamerą – jasny przód liter
  strip(200, 25, 0, -90, 0, 0, 0, 0.35);       // podłoga – delikatne odbicie
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(env, 0.035).texture;

  // --- geometria: kształt SVG wytłoczony z fazą ---
  const shapes = [];
  data.paths.forEach(p => SVGLoader.createShapes(p).forEach(s => shapes.push(s)));
  const geo = new THREE.ExtrudeGeometry(shapes, {
    depth: 20, curveSegments: 6,
    bevelEnabled: true, bevelThickness: 5, bevelSize: 2.2, bevelOffset: 0, bevelSegments: 8
  });
  geo.scale(1, -1, 1);                // SVG ma oś Y w dół
  geo.computeBoundingBox();
  const bb = geo.boundingBox, c = new THREE.Vector3();
  bb.getCenter(c); geo.translate(-c.x, -c.y, -c.z);
  geo.computeVertexNormals();
  const W = bb.max.x - bb.min.x, H = bb.max.y - bb.min.y;
  // delikatny srebrny gradient na licu: jaśniej u góry, szarzej na dole, jak w oryginalnym logo
  const pos = geo.attributes.position, col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const yy = (pos.getY(i) + H / 2) / H, xx = (pos.getX(i) + W / 2) / W;
    const v = 0.32 + 0.68 * Math.pow(yy, 0.7) + 0.06 * Math.sin(xx * 9);
    col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = Math.min(1, v);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));

  const chrome = new THREE.MeshPhysicalMaterial({
    color: 0xf0ede9, metalness: 0.8, roughness: 0.24, vertexColors: true,
    clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 1.6
  });
  // ExtrudeGeometry: grupa 0 = przód/tył, grupa 1 = boki + faza → boki trochę ciemniejsze
  const sides = chrome.clone(); sides.color.set(0x4a4a50); sides.vertexColors = false; sides.metalness = 0.8; sides.roughness = 0.35; sides.clearcoat = 0.3;
  const mesh = new THREE.Mesh(geo, [chrome, sides]);
  const pivot = new THREE.Group(); pivot.add(mesh); scene.add(pivot);

  const spot = new THREE.DirectionalLight(0xffffff, 1.2); spot.position.set(-1, 2, 3); scene.add(spot);

  function resize() {
    const w = cv.clientWidth || stage.clientWidth, h = cv.clientHeight || stage.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const fov = THREE.MathUtils.degToRad(camera.fov);
    const distH = (H * 1.3) / 2 / Math.tan(fov / 2);
    const distW = (W * 1.16) / 2 / Math.tan(fov / 2) / camera.aspect;
    camera.position.set(0, 0, Math.max(distH, distW) + 20);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize); resize();

  // --- ruch: myszka / żyroskop / spokojne kołysanie ---
  let tx = 0, ty = 0, rx = 0, ry = 0, idle = true, idleT;
  const wake = () => { idle = false; clearTimeout(idleT); idleT = setTimeout(() => idle = true, 2500); };
  addEventListener('pointermove', e => {
    wake();
    tx = (e.clientX / innerWidth - .5) * 0.9;
    ty = (e.clientY / innerHeight - .35) * 0.5;
  });
  addEventListener('deviceorientation', e => {
    if (e.gamma == null) return; wake();
    tx = THREE.MathUtils.clamp(e.gamma / 45, -1, 1) * 0.6;
    ty = THREE.MathUtils.clamp((e.beta - 45) / 45, -1, 1) * 0.35;
  });

  const clock = new THREE.Clock();
  let first = true;
  renderer.setAnimationLoop(() => {
    const t = clock.getElapsedTime();
    const ax = idle ? Math.sin(t * 0.6) * 0.1 : tx * 0.35;
    const ay = (idle ? Math.sin(t * 0.5) * 0.04 : ty * 0.3) - 0.22;
    ry += (ax - ry) * 0.06; rx += (ay - rx) * 0.06;
    pivot.rotation.set(rx, ry, 0);
    pivot.position.y = Math.sin(t * 1.1) * H * 0.012;
    scene.environmentRotation.y = t * 0.15;          // refleksy powoli przesuwają się po chromie
    renderer.render(scene, camera);
    if (first) { first = false; fallback.style.display = 'none'; cv.classList.add('on'); }
  });
} catch (err) {
  console.warn('Logo 3D niedostępne, zostaje wersja płaska.', err);
}
