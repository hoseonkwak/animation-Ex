import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

(() => {
  "use strict";

  // DOM ---------------------------------------------------------------
  const canvas = document.querySelector("#scene");
  const fireBtn = document.querySelector("#fireBtn");
  const rotateBtn = document.querySelector("#rotateBtn");
  const status = document.querySelector(".status");
  const statusText = document.querySelector("#statusText");

  // Colours -----------------------------------------------------------
  const COLORS = {
    background: 0x5530ab,
    purple: 0xb665eb,
    purpleDark: 0x7840a9,
    purpleDeep: 0x3b166d,
    cyan: 0x5de3d1,
    white: 0xf2eff2,
    black: 0x212121,
    charcoal: 0x2c2930,
    ground: 0x17151f
  };

  // Dimensions --------------------------------------------------------
  const SOURCE_SIZE = 600;
  const SOURCE_GROUND_Y = 534;
  const S = 0.012;
  const PLATFORM_TOP = 0.24;
  const BODY_DEPTH = 1.55;
  const FRONT_Z = BODY_DEPTH / 2;
  const FRONT_DETAIL_Z = FRONT_Z + 0.055;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const wx = (x) => (x - 300) * S;
  const wy = (y) => (SOURCE_GROUND_Y - y) * S + PLATFORM_TOP;

  // Three.js ----------------------------------------------------------
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: "high-performance"
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(COLORS.background, 13, 32);

  const camera = new THREE.PerspectiveCamera(
    40,
    window.innerWidth / window.innerHeight,
    0.1,
    100
  );

  const target = new THREE.Vector3(0.05, 2.95, 0);
  const INITIAL_CAMERA_RADIUS = 11.3;
  const INITIAL_CAMERA_YAW = 2.38;
  const INITIAL_CAMERA_PITCH = 0.09;
  let autoRotate = !reduceMotion;
  let cameraShake = 0;

  const initialHorizontal = Math.cos(INITIAL_CAMERA_PITCH) * INITIAL_CAMERA_RADIUS;
  camera.position.set(
    Math.cos(INITIAL_CAMERA_YAW) * initialHorizontal,
    target.y + Math.sin(INITIAL_CAMERA_PITCH) * INITIAL_CAMERA_RADIUS,
    Math.sin(INITIAL_CAMERA_YAW) * initialHorizontal
  );

  // Controls ----------------------------------------------------------
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.copy(target);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.enableZoom = true;
  controls.enableRotate = true;
  controls.enablePan = true;
  controls.minDistance = 8.2;
  controls.maxDistance = 17;
  controls.minPolarAngle = Math.PI / 2 - 0.52;
  controls.maxPolarAngle = Math.PI / 2 + 0.18;
  controls.autoRotate = autoRotate;
  controls.autoRotateSpeed = reduceMotion ? 0.10 : 0.35;
  controls.update();

  // Lighting ----------------------------------------------------------
  const hemi = new THREE.HemisphereLight(0xeae4ff, 0x21142e, 2.15);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xffffff, 4.0);
  keyLight.position.set(-6, 11, 8);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.left = -8;
  keyLight.shadow.camera.right = 8;
  keyLight.shadow.camera.top = 9;
  keyLight.shadow.camera.bottom = -2;
  keyLight.shadow.camera.near = 0.5;
  keyLight.shadow.camera.far = 28;
  scene.add(keyLight);

  const cyanLight = new THREE.PointLight(COLORS.cyan, 5.5, 11, 2);
  cyanLight.position.set(-4, 5.5, 5);
  scene.add(cyanLight);

  const purpleRim = new THREE.PointLight(COLORS.purple, 7, 12, 2);
  purpleRim.position.set(4, 6.5, -5);
  scene.add(purpleRim);

  // Materials ---------------------------------------------------------
  function material(color, options = {}) {
    return new THREE.MeshStandardMaterial({
      color,
      metalness: options.metalness ?? 0.38,
      roughness: options.roughness ?? 0.38,
      emissive: options.emissive ?? 0x000000,
      emissiveIntensity: options.emissiveIntensity ?? 0,
      map: options.map ?? null,
      transparent: options.transparent ?? false,
      opacity: options.opacity ?? 1,
      side: THREE.DoubleSide
    });
  }

  const MAT = {
    purple: material(COLORS.purple, { metalness: 0.32, roughness: 0.34 }),
    purpleDark: material(COLORS.purpleDark, { metalness: 0.42, roughness: 0.34 }),
    purpleDeep: material(COLORS.purpleDeep, { metalness: 0.42, roughness: 0.34 }),
    white: material(COLORS.white, { metalness: 0.12, roughness: 0.28 }),
    black: material(COLORS.black, { metalness: 0.42, roughness: 0.31 }),
    charcoal: material(COLORS.charcoal, { metalness: 0.45, roughness: 0.34 }),
    cyan: material(COLORS.cyan, {
      metalness: 0.04,
      roughness: 0.16,
      emissive: COLORS.cyan,
      emissiveIntensity: 1.7
    })
  };

  // Helpers -----------------------------------------------------------
  function finishMesh(mesh, cast = true, receive = true) {
    mesh.castShadow = cast;
    mesh.receiveShadow = receive;
    return mesh;
  }

  function box(parent, size, position, mat, rotation = [0, 0, 0]) {
    const mesh = finishMesh(new THREE.Mesh(
      new THREE.BoxGeometry(size[0], size[1], size[2]),
      mat
    ));
    mesh.position.set(...position);
    mesh.rotation.set(...rotation);
    parent.add(mesh);
    return mesh;
  }

  function sphere(parent, radius, position, mat, scale = [1, 1, 1]) {
    const mesh = finishMesh(new THREE.Mesh(
      new THREE.SphereGeometry(radius, 28, 18),
      mat
    ));
    mesh.position.set(...position);
    mesh.scale.set(...scale);
    parent.add(mesh);
    return mesh;
  }

  function cylinder(parent, radius, length, position, mat, axis = "y", segments = 24) {
    const mesh = finishMesh(new THREE.Mesh(
      new THREE.CylinderGeometry(radius, radius, length, segments),
      mat
    ));
    mesh.position.set(...position);
    if (axis === "x") mesh.rotation.z = Math.PI / 2;
    if (axis === "z") mesh.rotation.x = Math.PI / 2;
    parent.add(mesh);
    return mesh;
  }

  function torus(parent, radius, tube, position, mat, rotation = [0, 0, 0]) {
    const mesh = finishMesh(new THREE.Mesh(
      new THREE.TorusGeometry(radius, tube, 10, 40),
      mat
    ));
    mesh.position.set(...position);
    mesh.rotation.set(...rotation);
    parent.add(mesh);
    return mesh;
  }

  function shapeFromCommands(commands) {
    const shape = new THREE.Shape();
    for (const command of commands) {
      const [type, ...v] = command;
      if (type === "M") shape.moveTo(wx(v[0]), wy(v[1]));
      if (type === "L") shape.lineTo(wx(v[0]), wy(v[1]));
      if (type === "C") {
        shape.bezierCurveTo(
          wx(v[0]), wy(v[1]),
          wx(v[2]), wy(v[3]),
          wx(v[4]), wy(v[5])
        );
      }
      if (type === "Q") {
        shape.quadraticCurveTo(wx(v[0]), wy(v[1]), wx(v[2]), wy(v[3]));
      }
    }
    shape.closePath();
    return shape;
  }

  function extrudedShape(parent, commands, depth, zCenter, mat, bevel = 0.02) {
    const shape = shapeFromCommands(commands);
    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth,
      steps: 1,
      bevelEnabled: bevel > 0,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: bevel > 0 ? 2 : 1,
      curveSegments: 18
    });
    geometry.translate(0, 0, zCenter - depth / 2);
    geometry.computeVertexNormals();
    const mesh = finishMesh(new THREE.Mesh(geometry, mat));
    parent.add(mesh);
    return mesh;
  }

  function setCylinderBetween(mesh, a, b, radiusScale = 1) {
    const midpoint = a.clone().add(b).multiplyScalar(0.5);
    const direction = b.clone().sub(a);
    const length = direction.length();
    mesh.position.copy(midpoint);
    mesh.scale.set(radiusScale, length, radiusScale);
    mesh.quaternion.setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      direction.clone().normalize()
    );
  }

  function makeDynamicRod(parent, radius, mat, segments = 18) {
    const mesh = finishMesh(new THREE.Mesh(
      new THREE.CylinderGeometry(radius, radius, 1, segments),
      mat
    ));
    parent.add(mesh);
    return mesh;
  }

  function makeDynamicCapsule(parent, radius, length, mat) {
    const bodyLength = Math.max(0.02, length - radius * 2);
    const mesh = finishMesh(new THREE.Mesh(
      new THREE.CapsuleGeometry(radius, bodyLength, 7, 14),
      mat
    ));
    parent.add(mesh);
    return mesh;
  }

  function setCapsuleBetween(mesh, a, b) {
    const midpoint = a.clone().add(b).multiplyScalar(0.5);
    const direction = b.clone().sub(a);
    mesh.position.copy(midpoint);
    mesh.quaternion.setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      direction.clone().normalize()
    );
  }

  function line3D(parent, points, color, width = 1) {
    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    const materialLine = new THREE.LineBasicMaterial({ color, linewidth: width });
    const line = new THREE.Line(geometry, materialLine);
    parent.add(line);
    return line;
  }

  // Ground ------------------------------------------------------------
  const platform = finishMesh(new THREE.Mesh(
    new THREE.CylinderGeometry(6.25, 6.25, 0.26, 72),
    material(0x181520, { metalness: 0.2, roughness: 0.65 })
  ), false, true);
  platform.position.y = PLATFORM_TOP - 0.13;
  scene.add(platform);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(6.15, 0.035, 8, 96),
    new THREE.MeshBasicMaterial({ color: COLORS.cyan, transparent: true, opacity: 0.0 })
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = PLATFORM_TOP + 0.012;
  scene.add(ring);

  const groundCanvas = document.createElement("canvas");
  groundCanvas.width = 512;
  groundCanvas.height = 512;
  const gctx = groundCanvas.getContext("2d");
  gctx.fillStyle = "#16141e";
  gctx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 96) {
    gctx.fillStyle = y % 192 === 0 ? "rgba(255,255,255,0.025)" : "rgba(0,0,0,0.04)";
    gctx.fillRect(0, y, 512, 24);
  }
  const groundTexture = new THREE.CanvasTexture(groundCanvas);
  groundTexture.colorSpace = THREE.SRGBColorSpace;
  groundTexture.wrapS = THREE.RepeatWrapping;
  groundTexture.wrapT = THREE.RepeatWrapping;
  groundTexture.repeat.set(1.0, 4.0);

  const ground = finishMesh(new THREE.Mesh(
    new THREE.CircleGeometry(6.05, 72),
    material(COLORS.ground, { metalness: 0.08, roughness: 0.90, map: groundTexture })
  ), false, true);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = PLATFORM_TOP + 0.004;
  scene.add(ground);

  const motionLineCanvas = document.createElement("canvas");
  motionLineCanvas.width = 16;
  motionLineCanvas.height = 256;
  const mlctx = motionLineCanvas.getContext("2d");
  mlctx.fillStyle = "rgba(255,255,255,0.92)";
  mlctx.fillRect(4, 0, 8, 256);
  const motionLineTexture = new THREE.CanvasTexture(motionLineCanvas);
  motionLineTexture.colorSpace = THREE.SRGBColorSpace;

  const motionLineGroup = new THREE.Group();
  scene.add(motionLineGroup);
  const motionLines = [];
  const MOTION_LINE_COUNT = 13;
  const MOTION_LINE_SPACING = 0.38;
  const MOTION_LINE_SPAN = MOTION_LINE_COUNT * MOTION_LINE_SPACING;
  const MOTION_LINE_START_X = 2.30;
  const MOTION_LINE_FADE = 0.16;
  for (let i = 0; i < MOTION_LINE_COUNT; i++) {
    const band = new THREE.Mesh(
      new THREE.PlaneGeometry(0.07, 3.8),
      new THREE.MeshBasicMaterial({ map: motionLineTexture, transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide })
    );
    band.rotation.x = -Math.PI / 2;
    band.position.set(MOTION_LINE_START_X - i * MOTION_LINE_SPACING, PLATFORM_TOP + 0.006, 0.10);
    motionLineGroup.add(band);
    motionLines.push({ mesh: band, base: i * MOTION_LINE_SPACING });
  }

  // RoboCat -----------------------------------------------------------
  const robocat = new THREE.Group();
  scene.add(robocat);

  const bodyMotion = new THREE.Group();
  robocat.add(bodyMotion);

  bodyMotion.rotation.y = -Math.PI / 2;

  // Body --------------------------------------------------------------
  const FACE_LEFT = 198;
  const FACE_RIGHT = 410;
  const FACE_TOP = 172;
  const FACE_BOTTOM = 372;
  const FACE_PIVOT_Y = wy(300);
  const FACE_CENTER_Y = (wy(FACE_TOP) + wy(FACE_BOTTOM)) * 0.5;
  const FACE_WIDTH = (FACE_RIGHT - FACE_LEFT) * S;
  const FACE_HEIGHT = (FACE_BOTTOM - FACE_TOP) * S;
  const FACE_CENTER_X = wx((FACE_LEFT + FACE_RIGHT) * 0.5);
  const FACE_TILT = THREE.MathUtils.degToRad(-14);

  const topY = wy(FACE_TOP);
  const bottomY = wy(FACE_BOTTOM);
  const topRelativeY = topY - FACE_PIVOT_Y;
  const faceAssemblyZ = FRONT_Z + Math.abs(Math.sin(FACE_TILT)) * topRelativeY + 0.045;
  const faceZAtY = (y) => faceAssemblyZ + (y - FACE_PIVOT_Y) * Math.sin(FACE_TILT);
  const faceTopZ = faceZAtY(topY);
  const faceBottomZ = faceZAtY(bottomY);

  const SHELL_WIDTH = FACE_WIDTH + 0.18;
  const SHELL_LEFT_X = FACE_CENTER_X - SHELL_WIDTH / 2;
  const SHELL_RIGHT_X = FACE_CENTER_X + SHELL_WIDTH / 2;
  const SHELL_BACK_Z = -0.78;

  // Body shell --------------------------------------------------------
  function makeBodyShell() {
    const profile = new THREE.Shape();
    profile.moveTo(faceTopZ - 0.025, topY);
    profile.lineTo(SHELL_BACK_Z + 0.20, topY);
    profile.quadraticCurveTo(SHELL_BACK_Z, topY, SHELL_BACK_Z, topY - 0.20);
    profile.lineTo(SHELL_BACK_Z, bottomY + 0.22);
    profile.quadraticCurveTo(SHELL_BACK_Z, bottomY, SHELL_BACK_Z + 0.22, bottomY);
    profile.lineTo(faceBottomZ - 0.025, bottomY);
    profile.closePath();

    const geometry = new THREE.ExtrudeGeometry(profile, {
      depth: SHELL_WIDTH,
      steps: 1,
      bevelEnabled: true,
      bevelThickness: 0.035,
      bevelSize: 0.035,
      bevelSegments: 3,
      curveSegments: 20
    });

    geometry.rotateY(-Math.PI / 2);
    geometry.translate(FACE_CENTER_X + SHELL_WIDTH / 2, 0, 0);
    geometry.computeVertexNormals();

    const mesh = finishMesh(new THREE.Mesh(geometry, MAT.purple));
    bodyMotion.add(mesh);
    return mesh;
  }

  const bodyShell = makeBodyShell();
  bodyShell.castShadow = true;
  bodyShell.receiveShadow = true;

  // Face --------------------------------------------------------------
  const faceAssembly = new THREE.Group();
  bodyMotion.add(faceAssembly);
  faceAssembly.position.set(0, FACE_PIVOT_Y, faceAssemblyZ);
  faceAssembly.rotation.x = FACE_TILT;

  const facePlate = box(
    faceAssembly,
    [FACE_WIDTH, FACE_HEIGHT, 0.070],
    [FACE_CENTER_X, FACE_CENTER_Y - FACE_PIVOT_Y, 0],
    MAT.white
  );
  facePlate.castShadow = true;

  box(bodyMotion, [1.92, 0.28, 0.94], [FACE_CENTER_X, wy(384), 0.01], MAT.black);

  function earShape(centerX, halfWidth, baseY, tipY) {
    const shape = new THREE.Shape();
    shape.moveTo(centerX - halfWidth, baseY);
    shape.lineTo(centerX - halfWidth * 0.62, baseY + (tipY - baseY) * 0.48);
    shape.quadraticCurveTo(centerX - halfWidth * 0.25, tipY, centerX, tipY);
    shape.quadraticCurveTo(centerX + halfWidth * 0.25, tipY, centerX + halfWidth * 0.62, baseY + (tipY - baseY) * 0.48);
    shape.lineTo(centerX + halfWidth, baseY);
    shape.closePath();
    return shape;
  }

  function bendGeometryToFace(geometry, backwardOffset = 0) {
    const pos = geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      const extrusion = pos.getZ(i);
      pos.setZ(i, faceZAtY(y) + 0.020 - extrusion - backwardOffset);
    }
    pos.needsUpdate = true;
    geometry.computeVertexNormals();
  }

  // Ears --------------------------------------------------------------
  function createEar(centerX) {
    const baseY = topY + 0.015;
    const tipY = topY + 0.82;
    const earSetback = 0.18;
    const outer = earShape(centerX, 0.31, baseY, tipY);
    const outerGeometry = new THREE.ExtrudeGeometry(outer, {
      depth: 0.62,
      steps: 1,
      bevelEnabled: false,
      curveSegments: 18
    });
    bendGeometryToFace(outerGeometry, earSetback);
    const blackEar = finishMesh(new THREE.Mesh(outerGeometry, MAT.black));
    bodyMotion.add(blackEar);

    const inner = earShape(centerX, 0.255, baseY + 0.035, tipY - 0.050);
    const whiteGeometry = new THREE.ShapeGeometry(inner, 18);
    const p = whiteGeometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i);
      p.setZ(i, faceZAtY(y) + 0.036 - earSetback);
    }
    p.needsUpdate = true;
    whiteGeometry.computeVertexNormals();
    const whiteEar = finishMesh(new THREE.Mesh(whiteGeometry, MAT.white), false, false);
    bodyMotion.add(whiteEar);

    const lineY0 = baseY + 0.12;
    const lineY1 = baseY + 0.42;
    const lineY2 = tipY - 0.17;
    const points = [
      new THREE.Vector3(centerX - 0.145, lineY0, faceZAtY(lineY0) + 0.048 - earSetback),
      new THREE.Vector3(centerX - 0.095, lineY1, faceZAtY(lineY1) + 0.048 - earSetback),
      new THREE.Vector3(centerX, lineY2, faceZAtY(lineY2) + 0.048 - earSetback),
      new THREE.Vector3(centerX + 0.095, lineY1, faceZAtY(lineY1) + 0.048 - earSetback),
      new THREE.Vector3(centerX + 0.145, lineY0, faceZAtY(lineY0) + 0.048 - earSetback)
    ];
    line3D(bodyMotion, points, COLORS.cyan);
  }

  const EAR_SPACING = 0.47;
  createEar(FACE_CENTER_X - EAR_SPACING);
  createEar(FACE_CENTER_X + EAR_SPACING);

  // Face artwork ------------------------------------------------------
  const frontCanvas = document.createElement("canvas");
  frontCanvas.width = 1200;
  frontCanvas.height = 1200;
  const fctx = frontCanvas.getContext("2d");
  fctx.scale(2, 2);
  const frontTexture = new THREE.CanvasTexture(frontCanvas);
  frontTexture.colorSpace = THREE.SRGBColorSpace;
  frontTexture.anisotropy = renderer.capabilities.getMaxAnisotropy();

  function cHex(value) {
    return `#${value.toString(16).padStart(6, "0")}`;
  }

  function canvasPath(ctx, commands) {
    ctx.beginPath();
    for (const command of commands) {
      const [type, ...v] = command;
      if (type === "M") ctx.moveTo(v[0], v[1]);
      if (type === "L") ctx.lineTo(v[0], v[1]);
      if (type === "C") ctx.bezierCurveTo(...v);
      if (type === "Q") ctx.quadraticCurveTo(...v);
    }
    ctx.closePath();
  }

  function strokeLine(ctx, points, color, width = 2) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
    ctx.stroke();
  }

  function ellipse(ctx, x, y, w, h, fill, stroke = null, lineWidth = 1) {
    ctx.beginPath();
    ctx.ellipse(x, y, w / 2, h / 2, 0, 0, Math.PI * 2);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lineWidth;
      ctx.stroke();
    }
  }

  function drawFrontArtwork(blink = false) {
    fctx.setTransform(2, 0, 0, 2, 0, 0);
    fctx.clearRect(0, 0, 600, 600);
    fctx.lineCap = "round";
    fctx.lineJoin = "round";

    const dark = cHex(COLORS.black);
    const accent = cHex(COLORS.cyan);

    const panelCenterX = (FACE_LEFT + FACE_RIGHT) * 0.5; // 304
    const panelCenterY = (FACE_TOP + FACE_BOTTOM) * 0.5; // 272

    const faceCX = panelCenterX;
    const faceCY = panelCenterY + 2;
    const faceW = 144;
    const faceH = 142;
    ellipse(fctx, faceCX, faceCY, faceW, faceH, dark, accent, 3);

    strokeLine(fctx, [[356, 182], [390, 182]], dark, 2);
    strokeLine(fctx, [[369, 190], [387, 190]], dark, 2);

    strokeLine(fctx, [[352, 346], [372, 346]], dark, 2);
    fctx.strokeStyle = dark;
    fctx.lineWidth = 2;
    fctx.beginPath();
    fctx.roundRect(337, 352, 39, 10, 5);
    fctx.stroke();

    strokeLine(fctx, [[218, 182], [252, 182]], dark, 2);
    strokeLine(fctx, [[221, 190], [239, 190]], dark, 2);

    strokeLine(fctx, [[236, 346], [256, 346]], dark, 2);
    fctx.strokeStyle = dark;
    fctx.lineWidth = 2;
    fctx.beginPath();
    fctx.roundRect(232, 352, 39, 10, 5);
    fctx.stroke();

    const eyeY = faceCY + 4;
    if (!blink) {
      strokeLine(fctx, [[faceCX - 34, eyeY - 12], [faceCX - 20, eyeY - 8]], accent, 2);
      strokeLine(fctx, [[faceCX + 34, eyeY - 12], [faceCX + 20, eyeY - 8]], accent, 2);
      ellipse(fctx, faceCX - 25, eyeY + 1, 15, 16, accent);
      ellipse(fctx, faceCX + 25, eyeY + 1, 15, 16, accent);
    } else {
      strokeLine(fctx, [[faceCX - 31, eyeY - 2], [faceCX - 24, eyeY + 6], [faceCX - 37, eyeY + 7]], accent, 3);
      strokeLine(fctx, [[faceCX + 31, eyeY - 2], [faceCX + 21, eyeY + 6], [faceCX + 35, eyeY + 7]], accent, 3);
    }

    fctx.strokeStyle = accent;
    fctx.lineWidth = 2;
    fctx.beginPath();
    fctx.moveTo(faceCX + 5, faceCY + 13);
    fctx.bezierCurveTo(faceCX + 3, faceCY + 22, faceCX - 5, faceCY + 22, faceCX - 6, faceCY + 13);
    fctx.stroke();

    strokeLine(fctx, [[faceCX - 39, faceCY + 21], [faceCX - 58, faceCY + 27]], accent, 2);
    strokeLine(fctx, [[faceCX - 41, faceCY + 15], [faceCX - 62, faceCY + 23]], accent, 2);
    strokeLine(fctx, [[faceCX - 42, faceCY + 9], [faceCX - 59, faceCY + 15]], accent, 2);
    strokeLine(fctx, [[faceCX + 39, faceCY + 21], [faceCX + 58, faceCY + 27]], accent, 2);
    strokeLine(fctx, [[faceCX + 41, faceCY + 15], [faceCX + 62, faceCY + 23]], accent, 2);
    strokeLine(fctx, [[faceCX + 42, faceCY + 9], [faceCX + 59, faceCY + 15]], accent, 2);

    frontTexture.needsUpdate = true;
  }

  drawFrontArtwork(false);

  const frontMaterial = new THREE.MeshBasicMaterial({
    map: frontTexture,
    transparent: true,
    depthWrite: false,
    side: THREE.FrontSide,
    toneMapped: false
  });

  const frontPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(SOURCE_SIZE * S, SOURCE_SIZE * S),
    frontMaterial
  );
  frontPlane.position.set(0, 0, 0.046);
  frontPlane.renderOrder = 3;
  faceAssembly.add(frontPlane);

  // Antenna -----------------------------------------------------------
  const antennaBase = new THREE.Vector3(SHELL_RIGHT_X - 0.10, topY + 0.015, -0.12);
  const antennaTop = antennaBase.clone().add(new THREE.Vector3(0, 1.02, 0));
  line3D(bodyMotion, [antennaBase, antennaTop], COLORS.black);
  sphere(bodyMotion, 0.07, [antennaTop.x, antennaTop.y, antennaTop.z], MAT.purple);

  const jagged = [
    antennaBase.clone().add(new THREE.Vector3(0.10, 0.00, 0)),
    antennaBase.clone().add(new THREE.Vector3(0.10, 0.44, 0)),
    antennaBase.clone().add(new THREE.Vector3(0.05, 0.53, 0)),
    antennaBase.clone().add(new THREE.Vector3(0.13, 0.59, 0)),
    antennaBase.clone().add(new THREE.Vector3(0.08, 0.67, 0)),
    antennaBase.clone().add(new THREE.Vector3(0.10, 0.80, 0))
  ];
  line3D(bodyMotion, jagged, COLORS.black);

  // Weapon ------------------------------------------------------------
  const weaponPod = new THREE.Group();
  bodyMotion.add(weaponPod);
  const WEAPON_BASE_X = -0.06;
  const WEAPON_BASE_Z = 0.00;
  weaponPod.position.set(WEAPON_BASE_X, 0, WEAPON_BASE_Z);

  extrudedShape(weaponPod, [
    ["M", 118, 210], ["L", 141, 210], ["C", 158, 212, 166, 225, 165, 238],
    ["L", 165, 344], ["C", 162, 362, 154, 368, 141, 370], ["L", 118, 370]
  ], 0.72, -0.18, MAT.purple, 0.03);

  extrudedShape(weaponPod, [
    ["M", 144, 228], ["L", 144, 353], ["C", 137, 387, 88, 387, 80, 353],
    ["L", 80, 228], ["C", 90, 195, 137, 195, 144, 228]
  ], 0.78, -0.10, MAT.white, 0.035);

  extrudedShape(weaponPod, [
    ["M", 131, 230], ["L", 131, 349], ["C", 127, 373, 97, 373, 92, 349],
    ["L", 92, 230], ["C", 97, 210, 127, 210, 131, 230]
  ], 0.085, 0.34, MAT.black, 0.01);

  const gunMountY = wy(290);
  const gunMountZ = WEAPON_BASE_Z;
  const gunShellX = SHELL_LEFT_X + 0.025;
  const gunSocketEndX = gunShellX - 0.47;

  torus(
    bodyMotion,
    0.29,
    0.024,
    [gunShellX, gunMountY, gunMountZ],
    MAT.cyan,
    [0, Math.PI / 2, 0]
  );
  cylinder(
    bodyMotion,
    0.22,
    gunShellX - gunSocketEndX,
    [(gunShellX + gunSocketEndX) / 2, gunMountY, gunMountZ],
    MAT.white,
    "x",
    28
  );
  box(
    weaponPod,
    [0.30, 0.62, 0.42],
    [wx(158), gunMountY, 0.0],
    MAT.purple
  );

  const barrelSourceYs = [240, 275, 310, 345];
  const muzzleMarkers = [];
  const chargeNodes = [];
  const barrelGroups = [];

  barrelSourceYs.forEach((sourceY) => {
    const barrel = new THREE.Group();
    barrel.position.set(wx(111), wy(sourceY), 0.34);
    weaponPod.add(barrel);

    const tube = cylinder(barrel, 0.105, 0.36, [0, 0, 0.18], MAT.purple, "z", 28);
    tube.castShadow = true;
    cylinder(barrel, 0.16, 0.09, [0, 0, 0.405], MAT.white, "z", 28);
    cylinder(barrel, 0.082, 0.10, [0, 0, 0.465], MAT.black, "z", 28);

    const marker = new THREE.Object3D();
    marker.position.set(0, 0, 0.54);
    barrel.add(marker);
    muzzleMarkers.push(marker);

    const charge = sphere(barrel, 0.07, [0, 0, 0.55], MAT.cyan);
    charge.visible = false;
    charge.castShadow = false;
    chargeNodes.push(charge);
    barrelGroups.push(barrel);
  });

  const muzzleLight = new THREE.PointLight(COLORS.cyan, 0, 6.5, 2);
  muzzleLight.position.set(wx(111), wy(292), 0.90);
  weaponPod.add(muzzleLight);

  // Arm ---------------------------------------------------------------
  const armRoot = new THREE.Group();
  bodyMotion.add(armRoot);

  const shoulderY = wy(306);
  const shoulderShellX = SHELL_RIGHT_X - 0.035;
  const shoulderOutX = SHELL_RIGHT_X + 0.22;
  const shoulderZ = 0.42;
  const ARM_PLANE_X = shoulderOutX + 0.06;

  const shoulderMount = cylinder(
    bodyMotion,
    0.22,
    shoulderOutX - shoulderShellX,
    [(shoulderShellX + shoulderOutX) / 2, shoulderY, shoulderZ],
    MAT.white,
    "x",
    34
  );
  shoulderMount.castShadow = false;

  torus(
    bodyMotion,
    0.31,
    0.025,
    [SHELL_RIGHT_X + 0.015, shoulderY, shoulderZ],
    MAT.cyan,
    [0, Math.PI / 2, 0]
  );

  const shoulderBall = sphere(armRoot, 0.23, [ARM_PLANE_X, shoulderY, shoulderZ], MAT.black);
  const elbowBall = sphere(armRoot, 0.22, [0, 0, 0], MAT.purple);
  const handBall = sphere(armRoot, 0.30, [0, 0, 0], MAT.white, [0.95, 1, 0.9]);

  const upperArm = makeDynamicRod(armRoot, 0.12, MAT.black, 22);
  const upperAccent = makeDynamicRod(armRoot, 0.022, MAT.cyan, 12);
  const lowerArm = makeDynamicRod(armRoot, 0.12, MAT.black, 22);
  const lowerAccent = makeDynamicRod(armRoot, 0.022, MAT.cyan, 12);
  const elbowRing = torus(armRoot, 0.22, 0.022, [0, 0, 0], MAT.cyan, [0, 0, 0]);

  const fingerRods = [];
  for (let i = 0; i < 3; i++) {
    const a = makeDynamicRod(armRoot, 0.078, MAT.black, 14);
    const b = makeDynamicRod(armRoot, 0.068, MAT.black, 14);
    fingerRods.push({ a, b });
  }

  let armJoint1 = 0;
  let armJoint2 = 0;
  let armJoint1Target = 0;
  let armJoint2Target = 0;
  let nextArmTargetTime = 0;

  function rotate2D(vector, angle) {
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    return new THREE.Vector2(
      vector.x * c - vector.y * s,
      vector.x * s + vector.y * c
    );
  }

  function updateArm(elapsed) {
    if (elapsed >= nextArmTargetTime) {
      armJoint1Target = THREE.MathUtils.degToRad(-7 + Math.random() * 14);
      armJoint2Target = THREE.MathUtils.degToRad(-9 + Math.random() * 18);
      nextArmTargetTime = elapsed + 1.1 + Math.random() * 1.5;
    }

    armJoint1 = THREE.MathUtils.lerp(armJoint1, armJoint1Target, 0.035);
    armJoint2 = THREE.MathUtils.lerp(armJoint2, armJoint2Target, 0.035);

    const shoulder = new THREE.Vector3(ARM_PLANE_X, shoulderY, shoulderZ);
    shoulderBall.position.copy(shoulder);

    const upperBase = new THREE.Vector2(0.52, -0.88);
    const lowerBase = new THREE.Vector2(0.58, 0.40);
    const upperRot = rotate2D(upperBase, armJoint1);
    const lowerRot = rotate2D(lowerBase, armJoint1 + armJoint2);

    const elbow = new THREE.Vector3(
      ARM_PLANE_X + 0.12,
      shoulder.y + upperRot.y,
      shoulder.z + upperRot.x
    );
    const hand = new THREE.Vector3(
      ARM_PLANE_X + 0.09,
      elbow.y + lowerRot.y,
      elbow.z + lowerRot.x
    );

    elbowBall.position.copy(elbow);
    elbowRing.position.copy(elbow);
    handBall.position.copy(hand);

    setCylinderBetween(upperArm, shoulder, elbow);
    setCylinderBetween(upperAccent, shoulder, elbow);
    setCylinderBetween(lowerArm, elbow, hand);
    setCylinderBetween(lowerAccent, elbow, hand);

    const clawCurl = THREE.MathUtils.clamp(Math.sin(elapsed * Math.PI) * 0.26, 0, 0.26);
    const fingerBases = [
      { angle:  0.38 + clawCurl, len1: 0.28, len2: 0.19, y:  0.11 },
      { angle:  0.00 + clawCurl * 0.45, len1: 0.30, len2: 0.21, y:  0.00 },
      { angle: -0.38 - clawCurl, len1: 0.28, len2: 0.19, y: -0.11 }
    ];

    fingerBases.forEach((f, i) => {
      const start = hand.clone();
      start.z += 0.06;
      start.y += f.y;
      const joint = new THREE.Vector3(
        start.x,
        start.y + Math.sin(f.angle) * f.len1,
        start.z + Math.cos(f.angle) * f.len1
      );
      const endAngle = f.angle + (f.angle >= 0 ? 0.32 : -0.32);
      const end = new THREE.Vector3(
        joint.x,
        joint.y + Math.sin(endAngle) * f.len2,
        joint.z + Math.cos(endAngle) * f.len2
      );
      setCylinderBetween(fingerRods[i].a, start, joint);
      setCylinderBetween(fingerRods[i].b, joint, end);
    });
  }

  // Legs --------------------------------------------------------------
  const legsRoot = new THREE.Group();
  robocat.add(legsRoot);

  function createLeg(name, hipX, baseFootX, z, phaseOffset) {
    const upperBack = makeDynamicCapsule(legsRoot, 0.255, 0.84, MAT.white);
    const upperFront = makeDynamicCapsule(legsRoot, 0.235, 0.82, MAT.purple);
    const lower = makeDynamicRod(legsRoot, 0.15, MAT.black, 20);
    const lowerAccent = makeDynamicRod(legsRoot, 0.025, MAT.cyan, 12);
    const hip = sphere(legsRoot, 0.19, [0, 0, 0], MAT.black);
    const knee = sphere(legsRoot, 0.22, [0, 0, 0], MAT.purple);
    const kneeRing = torus(legsRoot, 0.24, 0.024, [0, 0, 0], MAT.cyan, [0, 0, 0]);
    const ankle = sphere(legsRoot, 0.13, [0, 0, 0], MAT.purpleDark);

    const foot = new THREE.Group();
    legsRoot.add(foot);
    box(foot, [0.84, 0.31, 0.54], [0.04, -0.12, 0], MAT.purple);
    box(foot, [0.42, 0.29, 0.56], [-0.60, -0.12, 0], MAT.white);
    cylinder(foot, 0.155, 0.54, [0.46, -0.12, 0], MAT.purple, "z", 26);
    cylinder(foot, 0.145, 0.56, [-0.81, -0.12, 0], MAT.white, "z", 26);

    return {
      name,
      hipX,
      baseFootX,
      z,
      phaseOffset,
      upperBack,
      upperFront,
      lower,
      lowerAccent,
      hip,
      knee,
      kneeRing,
      ankle,
      foot,
      L1: 0.86,
      L2: 0.82
    };
  }

  const rearLeg = createLeg("left", 0.14, 0.08, -0.48, 0.5);
  const frontLeg = createLeg("right", 0.14, 0.08, 0.48, 0.0);

  function solveKnee(hip, ankle, L1, L2, bendDirection = -1) {
    const dx = ankle.x - hip.x;
    const dy = ankle.y - hip.y;
    const dRaw = Math.hypot(dx, dy);
    const d = THREE.MathUtils.clamp(dRaw, 0.001, L1 + L2 - 0.002);
    const ux = dx / Math.max(dRaw, 0.001);
    const uy = dy / Math.max(dRaw, 0.001);
    const along = (L1 * L1 - L2 * L2 + d * d) / (2 * d);
    const height = Math.sqrt(Math.max(0, L1 * L1 - along * along));

    const px = hip.x + ux * along;
    const py = hip.y + uy * along;
    const perpX = -uy * bendDirection;
    const perpY = ux * bendDirection;

    return new THREE.Vector3(
      px + perpX * height,
      py + perpY * height,
      hip.z
    );
  }

  function smooth01(t) {
    t = THREE.MathUtils.clamp(t, 0, 1);
    return t * t * (3 - 2 * t);
  }

  function gaitAtPhase(phase) {
    const p = ((phase % 1) + 1) % 1;
    const stancePortion = 0.62;
    const stepLength = 0.68;

    if (p < stancePortion) {
      const t = smooth01(p / stancePortion);
      return {
        x: THREE.MathUtils.lerp(-stepLength * 0.5, stepLength * 0.5, t),
        lift: 0,
        tilt: 0
      };
    }

    const t = smooth01((p - stancePortion) / (1 - stancePortion));
    const arc = Math.sin(Math.PI * t);
    return {
      x: THREE.MathUtils.lerp(stepLength * 0.5, -stepLength * 0.5, t),
      lift: arc * 0.36,
      tilt: Math.sin((t - 0.5) * Math.PI) * 0.075
    };
  }

  function updateLeg(leg, gait, bodyLift) {
    const hip = new THREE.Vector3(
      leg.hipX,
      wy(393) + bodyLift,
      leg.z
    );

    const footPivotY = PLATFORM_TOP + 0.285 + gait.lift;
    const ankle = new THREE.Vector3(
      leg.baseFootX + gait.x,
      footPivotY + 0.145,
      leg.z
    );

    const knee = solveKnee(hip, ankle, leg.L1, leg.L2, -1);

    const upperDirection = knee.clone().sub(hip).normalize();
    const plateOffset = new THREE.Vector3(-upperDirection.y, upperDirection.x, 0).multiplyScalar(0.055);
    setCapsuleBetween(leg.upperBack, hip.clone().add(plateOffset), knee.clone().add(plateOffset));
    setCapsuleBetween(leg.upperFront, hip.clone().addScaledVector(plateOffset, -0.25), knee.clone().addScaledVector(plateOffset, -0.25));
    setCylinderBetween(leg.lower, knee, ankle);
    setCylinderBetween(leg.lowerAccent, knee, ankle);

    leg.hip.position.copy(hip);
    leg.knee.position.copy(knee);
    leg.kneeRing.position.copy(knee);
    leg.ankle.position.copy(ankle);

    leg.foot.position.set(ankle.x - 0.12, footPivotY, leg.z);
    leg.foot.rotation.z = gait.tilt;
  }

  // Projectiles -------------------------------------------------------
  const bullets = [];
  const smokes = [];
  const bulletGeometry = new THREE.SphereGeometry(0.11, 16, 12);
  const bulletMaterial = new THREE.MeshStandardMaterial({
    color: COLORS.black,
    emissive: COLORS.cyan,
    emissiveIntensity: 0.55,
    metalness: 0.28,
    roughness: 0.26
  });
  const smokeGeometry = new THREE.SphereGeometry(0.11, 10, 8);

  let recoil = 0;
  let muzzleFlash = 0;
  let lastAutoFireCycle = -1;
  let currentStatus = "walk";
  let nextBlink = 1.2 + Math.random() * 2.8;
  let blinkUntil = -1;
  let blinkState = false;

  const AUTO_CYCLE = 8.0;
  const CHARGE_START = 5.0;
  const FIRE_AT = 7.45;

  function setStatus(mode) {
    if (mode === currentStatus) return;
    currentStatus = mode;
    status.dataset.state = mode;
    if (mode === "charge") statusText.textContent = "CHARGING ×4";
    else if (mode === "fire") statusText.textContent = "4-BARREL BURST";
    else statusText.textContent = "WALK CYCLE";
  }

  function worldDirectionFromObject(object, localDirection) {
    const q = new THREE.Quaternion();
    object.getWorldQuaternion(q);
    return localDirection.clone().applyQuaternion(q).normalize();
  }

  function spawnSmoke(position, direction) {
    const mat = new THREE.MeshBasicMaterial({
      color: COLORS.cyan,
      transparent: true,
      opacity: 0.25,
      depthWrite: false
    });
    const mesh = new THREE.Mesh(smokeGeometry, mat);
    mesh.position.copy(position);
    scene.add(mesh);
    const spread = new THREE.Vector3(
      (Math.random() - 0.5) * 0.28,
      (Math.random() - 0.5) * 0.28,
      (Math.random() - 0.5) * 0.28
    );
    smokes.push({
      mesh,
      velocity: direction.clone().multiplyScalar(0.7 + Math.random() * 0.35).add(spread),
      life: 0.65,
      maxLife: 0.65
    });
  }

  function fireBurst() {
    robocat.updateMatrixWorld(true);

    muzzleMarkers.forEach((marker, barrelIndex) => {
      const position = new THREE.Vector3();
      marker.getWorldPosition(position);
      const direction = worldDirectionFromObject(marker, new THREE.Vector3(0, 0, 1));

      const bullet = new THREE.Mesh(bulletGeometry, bulletMaterial);
      bullet.position.copy(position);
      bullet.scale.set(1, 1, 1.10);
      bullet.castShadow = true;
      scene.add(bullet);
      bullets.push({
        mesh: bullet,
        velocity: direction.clone().multiplyScalar(12.8),
        life: 2.2,
        barrelIndex
      });

      for (let i = 0; i < 3; i++) spawnSmoke(position, direction);
    });

    recoil = 1;
    muzzleFlash = 1;
    cameraShake = 1;
    setStatus("fire");
  }

  function updateProjectiles(delta) {
    for (let i = bullets.length - 1; i >= 0; i--) {
      const bullet = bullets[i];
      bullet.mesh.position.addScaledVector(bullet.velocity, delta);
      bullet.life -= delta;
      if (bullet.life <= 0) {
        scene.remove(bullet.mesh);
        bullets.splice(i, 1);
      }
    }

    for (let i = smokes.length - 1; i >= 0; i--) {
      const smoke = smokes[i];
      smoke.mesh.position.addScaledVector(smoke.velocity, delta);
      smoke.velocity.multiplyScalar(Math.pow(0.34, delta));
      smoke.mesh.scale.addScalar(delta * 0.65);
      smoke.life -= delta;
      smoke.mesh.material.opacity = Math.max(0, 0.25 * (smoke.life / smoke.maxLife));
      if (smoke.life <= 0) {
        scene.remove(smoke.mesh);
        smoke.mesh.material.dispose();
        smokes.splice(i, 1);
      }
    }
  }

  function updateBlink(elapsed) {
    if (elapsed >= nextBlink && elapsed >= blinkUntil) {
      blinkUntil = elapsed + 0.12;
      nextBlink = elapsed + 1.5 + Math.random() * 3.0;
    }

    const shouldBlink = elapsed < blinkUntil;
    if (shouldBlink !== blinkState) {
      blinkState = shouldBlink;
      drawFrontArtwork(blinkState);
    }
  }

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  // Walking -----------------------------------------------------------
  function updateWalk(elapsed) {
    const WALK_CYCLE = 1.45;
    const phase = (elapsed / WALK_CYCLE) % 1;
    const frontGait = gaitAtPhase(phase + frontLeg.phaseOffset);
    const rearGait = gaitAtPhase(phase + rearLeg.phaseOffset);

    const supportWave = Math.abs(Math.sin(phase * Math.PI * 2));
    const bodyLift = 0.035 + supportWave * 0.045;
    const bodySway = Math.sin(phase * Math.PI * 2) * 0.025;

    bodyMotion.position.x = 0;
    bodyMotion.position.y = bodyLift;
    bodyMotion.position.z = bodySway;
    bodyMotion.rotation.y = -Math.PI / 2;
    bodyMotion.rotation.z = Math.sin(phase * Math.PI * 2) * 0.006;

    updateLeg(frontLeg, frontGait, bodyLift);
    updateLeg(rearLeg, rearGait, bodyLift);

    updateArm(elapsed);

    weaponPod.position.x = WEAPON_BASE_X;
    weaponPod.position.y = Math.sin(elapsed * 1.3) * 0.010;
    weaponPod.position.z = WEAPON_BASE_Z - recoil * 0.16;
  }

  // Firing ------------------------------------------------------------
  function updateFireCycle(elapsed, delta) {
    const cycleIndex = Math.floor(elapsed / AUTO_CYCLE);
    const cycleTime = elapsed - cycleIndex * AUTO_CYCLE;

    let charge = 0;
    if (cycleTime >= CHARGE_START && cycleTime < FIRE_AT) {
      charge = THREE.MathUtils.smoothstep(cycleTime, CHARGE_START, FIRE_AT - 0.2);
      setStatus("charge");
    } else if (muzzleFlash < 0.08) {
      setStatus("walk");
    }

    if (cycleTime >= FIRE_AT && lastAutoFireCycle !== cycleIndex) {
      lastAutoFireCycle = cycleIndex;
      fireBurst();
    }

    chargeNodes.forEach((node, index) => {
      const pulse = 1 + Math.sin(elapsed * 8 + index * 1.1) * 0.12;
      node.visible = charge > 0.02 || muzzleFlash > 0.04;
      node.scale.setScalar((0.72 + charge * 0.62 + muzzleFlash * 0.38) * pulse);
      node.material.emissiveIntensity = 1.8 + charge * 4 + muzzleFlash * 5;
    });

    muzzleLight.intensity = charge * 8 + muzzleFlash * 30;
    recoil = Math.max(0, recoil - delta * 5.2);
    muzzleFlash = Math.max(0, muzzleFlash - delta * 6.0);
  }

  function updateCamera(delta) {
    controls.autoRotate = autoRotate;
    controls.update(delta);

    cameraShake = Math.max(0, cameraShake - delta * 4.4);
    if (cameraShake > 0.001) {
      const amount = cameraShake * 0.012;
      camera.position.x += (Math.random() - 0.5) * amount;
      camera.position.y += (Math.random() - 0.5) * amount * 0.5;
      camera.position.z += (Math.random() - 0.5) * amount;
    }
  }

  const timer = new THREE.Timer();
  timer.connect(document);

  // Animation ---------------------------------------------------------
  function animate(timestamp) {
    timer.update(timestamp);
    const delta = Math.min(timer.getDelta(), 0.04);
    const elapsed = timer.getElapsed();

    updateWalk(elapsed);
    updateBlink(elapsed);
    updateFireCycle(elapsed, delta);
    updateProjectiles(delta);
    updateCamera(delta);

    ring.material.opacity = 0.46 + Math.sin(elapsed * 2.2) * 0.07;
    const WALK_CYCLE = 1.45;
    const STEP_LENGTH = 0.68;
    const groundSpeed = (STEP_LENGTH / WALK_CYCLE) * 1.14;
    groundTexture.offset.y = (1 - ((elapsed / WALK_CYCLE) * 0.24 % 1));
    for (let i = 0; i < motionLines.length; i++) {
      const band = motionLines[i];
      const path = (elapsed * groundSpeed + band.base) % MOTION_LINE_SPAN;
      const x = (MOTION_LINE_START_X - MOTION_LINE_SPAN) + path;
      band.mesh.position.x = x;
      const t = path / MOTION_LINE_SPAN;
      const fadeIn = THREE.MathUtils.smoothstep(t, 0, MOTION_LINE_FADE);
      const fadeOut = THREE.MathUtils.smoothstep(1 - t, 0, MOTION_LINE_FADE);
      band.mesh.material.opacity = 0.64 * fadeIn * fadeOut;
    }

    renderer.render(scene, camera);
  }

  renderer.setAnimationLoop(animate);

  // Resize ------------------------------------------------------------
  function resize() {
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
  }

  window.addEventListener("resize", resize);

  // Events ------------------------------------------------------------
  fireBtn.addEventListener("click", fireBurst);
  rotateBtn.addEventListener("click", () => {
    autoRotate = !autoRotate;
    controls.autoRotate = autoRotate;
    rotateBtn.textContent = `Auto rotate: ${autoRotate ? "On" : "Off"}`;
  });

  window.addEventListener("keydown", (event) => {
    if (event.code === "Space") {
      event.preventDefault();
      fireBurst();
    }
  });

  status.dataset.state = "walk";
  rotateBtn.textContent = `Auto rotate: ${autoRotate ? "On" : "Off"}`;
})();