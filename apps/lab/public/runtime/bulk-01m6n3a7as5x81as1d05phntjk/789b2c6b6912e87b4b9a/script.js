import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

(() => {
  "use strict";

  // Variables
  let autoRotate = true;
  
  // Setup
  const canvas = document.querySelector("#scene");
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: "high-performance"
  });

  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();

  // Camera
  const camera = new THREE.PerspectiveCamera( 75, window.innerWidth / window.innerHeight, 0.1, 1400 );
  camera.position.set(0, 45, 590);

  // Controls
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.enablePan = false;
  controls.minDistance = 505;
  controls.maxDistance = 700;
  controls.target.set(0, -80, 0);
  controls.autoRotate = autoRotate;
  controls.update();

  // Colours
  const COLORS = {
    background: 0xe5e5c1,
    olive: 0x9c9c31,
    lime: 0xbbc232,
    hill: 0x899b78,
    smallHill: 0x94b89c,
    coral: 0xeb5e3e,
    charcoal: 0x384145,
    bodyDark: 0x181e22,
    pupil: 0x171f24,
    white: 0xffffff,
    ground: 0x91bb59,
    groundStripe: 0x8ab356,
    dirt: 0xbc7d3d
  };

  // Lighting
  const hemisphereLight = new THREE.HemisphereLight(
    0xffffff,
    0x777660,
    1.8
  );
  scene.add(hemisphereLight);

  const directionalLight = new THREE.DirectionalLight(0xffffff, 2.25);
  directionalLight.position.set(-260, 420, 620);
  directionalLight.castShadow = true;
  directionalLight.shadow.mapSize.set(2048, 2048);
  directionalLight.shadow.camera.left = -700;
  directionalLight.shadow.camera.right = 700;
  directionalLight.shadow.camera.top = 700;
  directionalLight.shadow.camera.bottom = -700;
  directionalLight.shadow.camera.near = 1;
  directionalLight.shadow.camera.far = 1800;
  directionalLight.shadow.bias = -0.00015;
  scene.add(directionalLight);

  const lightTarget = new THREE.Object3D();
  lightTarget.position.set(0, -110, 0);
  scene.add(lightTarget);
  directionalLight.target = lightTarget;

  // Helpers
  const radians = THREE.MathUtils.degToRad;
  const clamp = THREE.MathUtils.clamp;
  const lerp = THREE.MathUtils.lerp;
  const groundTop = -212;

  function standardMaterial(color, options = {}) {
    return new THREE.MeshStandardMaterial({
      color,
      roughness: options.roughness ?? 0.82,
      metalness: 0,
      transparent: options.opacity !== undefined && options.opacity < 1,
      opacity: options.opacity ?? 1,
      depthWrite: options.depthWrite ?? true,
      side: options.side ?? THREE.FrontSide
    });
  }

  function basicMaterial(color, options = {}) {
    return new THREE.MeshBasicMaterial({
      color,
      transparent: options.opacity !== undefined && options.opacity < 1,
      opacity: options.opacity ?? 1,
      depthWrite: options.depthWrite ?? true,
      side: options.side ?? THREE.FrontSide,
      polygonOffset: options.polygonOffset ?? false,
      polygonOffsetFactor: options.polygonOffsetFactor ?? 0,
      polygonOffsetUnits: options.polygonOffsetUnits ?? 0
    });
  }

  function addShadows(mesh, cast = true, receive = true) {
    mesh.castShadow = cast;
    mesh.receiveShadow = receive;
    return mesh;
  }

  function makeShape(draw) {
    const shape = new THREE.Shape();

    const api = {
      moveTo(x, y) {
        shape.moveTo(x, y);
      },
      lineTo(x, y) {
        shape.lineTo(x, y);
      },
      bezierCurveTo(x1, y1, x2, y2, x3, y3) {
        shape.bezierCurveTo(x1, y1, x2, y2, x3, y3);
      },
      quadraticCurveTo(x1, y1, x2, y2) {
        shape.quadraticCurveTo(x1, y1, x2, y2);
      }
    };

    draw(api);
    shape.closePath();
    return shape;
  }

  function roundedExtrude(
    parent,
    shape,
    color,
    depth,
    z,
    bevelSize = 4,
    bevelThickness = 5,
    opacity = 1
  ) {
    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth,
      steps: 1,
      curveSegments: 28,
      bevelEnabled: true,
      bevelSegments: 5,
      bevelSize,
      bevelThickness
    });

    geometry.translate(0, 0, -depth * 0.5);

    const mesh = new THREE.Mesh(
      geometry,
      standardMaterial(color, {
        opacity,
        depthWrite: opacity >= 1,
        side: opacity < 1 ? THREE.DoubleSide : THREE.FrontSide
      })
    );

    mesh.position.z = z;
    parent.add(mesh);
    addShadows(mesh, opacity >= 1, opacity >= 1);
    return mesh;
  }

  function makeSphere(
    parent,
    x,
    y,
    radius,
    depth,
    color,
    z = 0,
    options = {}
  ) {
    const geometry = new THREE.SphereGeometry(radius, 36, 24);
    const materialFactory = options.basic ? basicMaterial : standardMaterial;
    const mesh = new THREE.Mesh(
      geometry,
      materialFactory(color, options)
    );

    mesh.position.set(x, y, z);
    mesh.scale.z = depth / (radius * 2);

    parent.add(mesh);
    addShadows(
      mesh,
      options.castShadow ?? !options.basic,
      options.receiveShadow ?? !options.basic
    );

    return mesh;
  }

  function makeEllipsoid(
    parent,
    x,
    y,
    rx,
    ry,
    rz,
    color,
    z = 0,
    options = {}
  ) {
    const geometry = new THREE.SphereGeometry(1, 36, 24);
    const materialFactory = options.basic ? basicMaterial : standardMaterial;
    const mesh = new THREE.Mesh(
      geometry,
      materialFactory(color, options)
    );

    mesh.position.set(x, y, z);
    mesh.scale.set(rx, ry, rz);

    parent.add(mesh);
    addShadows(
      mesh,
      options.castShadow ?? !options.basic,
      options.receiveShadow ?? !options.basic
    );

    return mesh;
  }

  function makeHalfDome(
    parent,
    x,
    y,
    rx,
    ry,
    rz,
    color,
    z = 0,
    options = {}
  ) {
    const geometry = new THREE.SphereGeometry(
      1,
      40,
      24,
      0,
      Math.PI * 2,
      0,
      Math.PI * 0.5
    );

    const mesh = new THREE.Mesh(
      geometry,
      standardMaterial(color, options)
    );

    mesh.position.set(x, y, z);
    mesh.scale.set(rx, ry, rz);

    parent.add(mesh);
    addShadows(
      mesh,
      options.castShadow ?? true,
      options.receiveShadow ?? true
    );

    return mesh;
  }

  function makeShellSpot(
    parent,
    x,
    y,
    rx,
    ry,
    z
  ) {
    const geometry = new THREE.SphereGeometry(1, 32, 18);
    const mesh = new THREE.Mesh(
      geometry,
      basicMaterial(COLORS.white, {
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -4,
        polygonOffsetUnits: -4
      })
    );

    mesh.position.set(x, y, z);
    mesh.scale.set(rx, ry, 6);
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    mesh.renderOrder = 2;

    parent.add(mesh);
    return mesh;
  }

  function makeBox(
    parent,
    x,
    y,
    width,
    height,
    depth,
    color,
    z = 0,
    options = {}
  ) {
    const geometry = new THREE.BoxGeometry(width, height, depth, 1, 1, 1);
    const mesh = new THREE.Mesh(
      geometry,
      standardMaterial(color, options)
    );

    mesh.position.set(x, y, z);
    parent.add(mesh);
    addShadows(
      mesh,
      options.castShadow ?? true,
      options.receiveShadow ?? true
    );

    return mesh;
  }

  function makeCapsule(
    parent,
    x,
    y,
    width,
    height,
    depth,
    color,
    z = 0,
    options = {}
  ) {
    const radius = Math.min(width, height) * 0.5;
    const length = Math.max(width, height) - radius * 2;
    const geometry = new THREE.CapsuleGeometry(
      radius,
      Math.max(length, 0.001),
      10,
      28
    );

    const mesh = new THREE.Mesh(
      geometry,
      standardMaterial(color, options)
    );

    mesh.position.set(x, y, z);

    if (width > height) {
      mesh.rotation.z = Math.PI * 0.5;
    }

    mesh.scale.z = depth / (radius * 2);

    parent.add(mesh);
    addShadows(
      mesh,
      options.castShadow ?? true,
      options.receiveShadow ?? true
    );

    return mesh;
  }

  function lineCurve(a, b) {
    return new THREE.LineCurve3(a, b);
  }

  function cubicCurve(a, b, c, d) {
    return new THREE.CubicBezierCurve3(a, b, c, d);
  }

  function tube(
    curve,
    radius,
    color,
    parent,
    tubularSegments = 32,
    options = {}
  ) {
    const geometry = new THREE.TubeGeometry(
      curve,
      tubularSegments,
      radius,
      12,
      false
    );

    const mesh = new THREE.Mesh(
      geometry,
      standardMaterial(color, options)
    );

    parent.add(mesh);
    addShadows(
      mesh,
      options.castShadow ?? true,
      options.receiveShadow ?? true
    );

    return mesh;
  }

  function makeRod(parent, radius, color) {
    const geometry = new THREE.CylinderGeometry(
      radius,
      radius,
      1,
      14,
      1,
      false
    );

    const mesh = new THREE.Mesh(
      geometry,
      standardMaterial(color)
    );

    parent.add(mesh);
    addShadows(mesh);
    return mesh;
  }

  function updateRod3D(mesh, a, b) {
    const delta = new THREE.Vector3().subVectors(b, a);
    const length = delta.length();

    mesh.position.copy(a).add(b).multiplyScalar(0.5);
    mesh.scale.set(1, length, 1);

    mesh.quaternion.setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      delta.normalize()
    );
  }

  function getPoint(Ax, Ay, Bx, By, b, c, direction) {
    const t = Math.atan2(By - Ay, Bx - Ax);
    const a = Math.hypot(Bx - Ax, By - Ay);

    if (!a) {
      return { x: Ax, y: Ay };
    }

    const value = (
      (Bx - Ax) ** 2 +
      (By - Ay) ** 2 +
      c ** 2 -
      b ** 2
    ) / (2 * a * b);

    const f = Math.acos(clamp(value, -1, 1));

    return {
      x: Ax + Math.cos(t + f * direction) * c,
      y: Ay + Math.sin(t + f * direction) * c
    };
  }

  function makeFoot(
    parent,
    x,
    y,
    z,
    rx,
    ry,
    rz,
    color
  ) {
    const geometry = new THREE.SphereGeometry(
      1,
      28,
      14,
      0,
      Math.PI * 2,
      0,
      Math.PI * 0.5
    );

    const mesh = new THREE.Mesh(
      geometry,
      standardMaterial(color)
    );

    mesh.position.set(x, y, z);
    mesh.scale.set(rx, ry, rz);

    parent.add(mesh);
    addShadows(mesh);
    return mesh;
  }

  function makeSector(
    parent,
    x,
    y,
    radius,
    startDeg,
    lengthDeg,
    color,
    z
  ) {
    const geometry = new THREE.CylinderGeometry(
      radius,
      radius,
      3,
      32,
      1,
      false,
      radians(startDeg),
      radians(lengthDeg)
    );

    const mesh = new THREE.Mesh(
      geometry,
      standardMaterial(color, {
        roughness: 0.86
      })
    );

    mesh.rotation.x = Math.PI * 0.5;
    mesh.position.set(x, y, z);

    parent.add(mesh);
    addShadows(mesh);
    return mesh;
  }

  // Ground texture
  function createGroundTexture() {
    const canvas = document.createElement("canvas");
    canvas.width = 15 * 128;
    canvas.height = 15 * 128;

    const ctx = canvas.getContext("2d");

    ctx.fillStyle = "#698740";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "#91bb59";
    for (let x = 0; x < canvas.width; x += 64) {
      ctx.fillRect(x, 0, 16, canvas.height);
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }

  // Scene
  const world = new THREE.Group();
  scene.add(world);

  const contentRoot = new THREE.Group();
  const backScene = new THREE.Group();
  const plantGroup = new THREE.Group();
  const frontScene = new THREE.Group();

  contentRoot.position.z = 85;
  contentRoot.add(backScene, plantGroup, frontScene);
  world.add(contentRoot);

  // Ground
  const ground = new THREE.Mesh(
    new THREE.CylinderGeometry(350, 350, 18, 72),
    new THREE.MeshStandardMaterial({
      map: createGroundTexture(),
      metalness: 0.2,
      roughness: 0.3
    })
  );

  ground.position.set(0, groundTop - 9, 0);
  ground.castShadow = false;
  ground.receiveShadow = true;
  world.add(ground);

  // Background forms
  const rightBackShape = makeShape((p) => {
    p.moveTo(209, -212);
    p.lineTo(271, -212);
    p.bezierCurveTo(271, -197, 260, -187, 243, -186);
    p.lineTo(205, -187);
  });

  roundedExtrude(
    backScene,
    rightBackShape,
    COLORS.olive,
    90,
    -150,
    5,
    8
  );

  const rightFrontShape = makeShape((p) => {
    p.moveTo(209, -212);
    p.lineTo(246, -178);
    p.bezierCurveTo(233, -164, 218, -167, 202, -178);
  });

  roundedExtrude(
    backScene,
    rightFrontShape,
    COLORS.lime,
    82,
    -100,
    5,
    8
  );

  const tallOliveShape = makeShape((p) => {
    p.moveTo(-108, 155);
    p.bezierCurveTo(-96, 156, -83, 145, -81, 125);
    p.lineTo(-84, -212);
    p.lineTo(-108, -212);
    p.lineTo(-108, 88);
    p.bezierCurveTo(-95, 94, -95, 108, -108, 114);
  });

  roundedExtrude(
    backScene,
    tallOliveShape,
    COLORS.olive,
    36,
    -150,
    4,
    6
  );

  const tallLimeShape = makeShape((p) => {
    p.moveTo(-73, 79);
    p.bezierCurveTo(-59, 76, -50, 68, -47, 53);
    p.lineTo(-47, -212);
    p.lineTo(-71, -212);
  });

  roundedExtrude(
    backScene,
    tallLimeShape,
    COLORS.lime,
    30,
    -98,
    4,
    6
  );

  makeHalfDome(
    backScene,
    57.5,
    -212,
    152.5,
    137.5,
    120,
    COLORS.hill,
    -210
  );

  // Plant
  plantGroup.position.set(-71, -170, -20);

  tube(
    cubicCurve(
      new THREE.Vector3(6, -1, 0),
      new THREE.Vector3(37, -2, 0),
      new THREE.Vector3(74, 24, 0),
      new THREE.Vector3(74, 74, 0)
    ),
    3.5,
    COLORS.lime,
    plantGroup,
    34
  );

  tube(
    lineCurve(
      new THREE.Vector3(74, 74, 0),
      new THREE.Vector3(74, 385, 0)
    ),
    3.5,
    COLORS.lime,
    plantGroup,
    44
  );

  tube(
    cubicCurve(
      new THREE.Vector3(76, 296, 0),
      new THREE.Vector3(97, 296, 0),
      new THREE.Vector3(120, 318, 0),
      new THREE.Vector3(123, 342, 0)
    ),
    3.5,
    COLORS.lime,
    plantGroup,
    28
  );

  tube(
    cubicCurve(
      new THREE.Vector3(73, 341, 0),
      new THREE.Vector3(51, 340, 0),
      new THREE.Vector3(29, 361, 0),
      new THREE.Vector3(27, 386, 0)
    ),
    3.5,
    COLORS.lime,
    plantGroup,
    28
  );

  tube(
    lineCurve(
      new THREE.Vector3(19, 4, 0),
      new THREE.Vector3(19, 59, 0)
    ),
    3.5,
    COLORS.lime,
    plantGroup,
    18
  );

  tube(
    lineCurve(
      new THREE.Vector3(39, 8, 0),
      new THREE.Vector3(94, 8, 0)
    ),
    3.5,
    COLORS.lime,
    plantGroup,
    18
  );

  tube(
    lineCurve(
      new THREE.Vector3(75, 217, 0),
      new THREE.Vector3(115, 258, 0)
    ),
    3.5,
    COLORS.lime,
    plantGroup,
    18
  );

  tube(
    lineCurve(
      new THREE.Vector3(74, 255, 0),
      new THREE.Vector3(34, 294, 0)
    ),
    3.5,
    COLORS.lime,
    plantGroup,
    18
  );

  makeCapsule(
    plantGroup,
    19,
    59,
    30,
    60,
    20,
    COLORS.lime,
    3
  );

  makeCapsule(
    plantGroup,
    94,
    8,
    60,
    30,
    20,
    COLORS.lime,
    3
  );

  const upperRightLeaf = makeCapsule(
    plantGroup,
    115,
    258,
    30,
    60,
    20,
    COLORS.lime,
    3
  );

  upperRightLeaf.rotation.z = radians(-45);

  const upperLeftLeaf = makeCapsule(
    plantGroup,
    34,
    294,
    30,
    60,
    20,
    COLORS.lime,
    3
  );

  upperLeftLeaf.rotation.z = radians(45);

  function addFlower(x, y) {
    makeSphere(
      plantGroup,
      x,
      y,
      15,
      22,
      COLORS.lime,
      0
    );

    makeSector(
      plantGroup,
      x,
      y,
      15,
      140,
      180,
      COLORS.olive,
      11.2
    );

    makeSector(
      plantGroup,
      x,
      y,
      15,
      230,
      90,
      COLORS.coral,
      11.5
    );
  }

  addFlower(74, 385);
  addFlower(123, 342);
  addFlower(27, 386);

  // Foreground forms
  const frontOliveShape = makeShape((p) => {
    p.moveTo(-240, -212);
    p.lineTo(-240, -97);
    p.bezierCurveTo(-226, -95, -215, -100, -212, -122);
    p.lineTo(-212, -212);
  });

  roundedExtrude(
    frontScene,
    frontOliveShape,
    COLORS.olive,
    94,
    -20,
    6,
    8
  );

  const frontLimeShape = makeShape((p) => {
    p.moveTo(-240, -212);
    p.lineTo(-276, -176);
    p.bezierCurveTo(-263, -164, -250, -166, -236, -180);
    p.lineTo(-223, -191);
  });

  roundedExtrude(
    frontScene,
    frontLimeShape,
    COLORS.lime,
    88,
    25,
    6,
    8
  );

  makeHalfDome(
    frontScene,
    -145,
    -212,
    95,
    102.5,
    82,
    COLORS.smallHill,
    -28
  );

  const hillAccentShape = makeShape((p) => {
    p.moveTo(-240, -213);
    p.bezierCurveTo(-235, -200, -230, -189, -216, -188);
    p.lineTo(-168, -188);
    p.bezierCurveTo(-168, -197, -172, -210, -191, -212);
  });

  roundedExtrude(
    frontScene,
    hillAccentShape,
    COLORS.olive,
    82,
    32,
    5,
    7
  );

  const LARGE_BUG_BODY_DEPTH = 128;
  const LARGE_BUG_FORWARD_SHIFT = (LARGE_BUG_BODY_DEPTH - 78) * 0.5;
  const LARGE_BUG_CENTER_X = 93.5;
  const LARGE_BUG_CENTER_Z = 4 + LARGE_BUG_FORWARD_SHIFT;
  const LARGE_BUG_TURN_DEG = -14;

  // Large bug
  const largeBug = {
    timer: 0,
    speed: 12,
    vx: 0,
    vy: 0,
    headAngle: 0,
    eyeX: 0,
    eyeY: 0,
    wingSpeed: 12,
    wings: [
      { base: 90, amplitude: 8, angle: 0, tilt: 8 },
      { base: 140, amplitude: 15, angle: 0, tilt: -7 },
      { base: 220, amplitude: 15, angle: 0, tilt: 7 },
      { base: 260, amplitude: 8, angle: 0, tilt: -8 }
    ],
    legs: [
      {
        name: "frontLeft",
        x: -33.5,
        y: -210,
        l1: 65,
        l2: 45,
        direction: -1,
        depth: 1
      },
      {
        name: "backLeft",
        x: -7.5,
        y: -210,
        l1: 65,
        l2: 45,
        direction: -1,
        depth: -1
      },
      {
        name: "backRight",
        x: 28.5,
        y: -210,
        l1: 65,
        l2: 45,
        direction: 1,
        depth: -1
      },
      {
        name: "frontRight",
        x: 53.5,
        y: -210,
        l1: 65,
        l2: 45,
        direction: 1,
        depth: 1
      }
    ]
  };

  const largeBugRoot = new THREE.Group();
  const largeBugTurnGroup = new THREE.Group();
  const largeBodyGroup = new THREE.Group();
  const largeComposite = new THREE.Group();
  const largeLegGroup = new THREE.Group();

  largeBugRoot.position.set(42, 0, 24);
  largeBugTurnGroup.position.set(
    LARGE_BUG_CENTER_X,
    0,
    LARGE_BUG_CENTER_Z
  );
  largeBugTurnGroup.rotation.y = radians(
    LARGE_BUG_TURN_DEG
  );
  largeBugTurnGroup.add(
    largeBodyGroup,
    largeComposite,
    largeLegGroup
  );
  largeBugRoot.add(largeBugTurnGroup);
  contentRoot.add(largeBugRoot);

  makeCapsule(
    largeBodyGroup,
    0,
    -53,
    167,
    90,
    LARGE_BUG_BODY_DEPTH,
    COLORS.bodyDark,
    0,
    {
      roughness: 0.86
    }
  );

  const wingAnchors = [
    { x: -45.5, y: -42, z: 2 },
    { x: -37.5, y: -64, z: 2 },
    { x: 37.5, y: -64, z: 2 },
    { x: 45.5, y: -42, z: 2 }
  ];

  const wingMeshes = largeBug.wings.map((wing, index) => {
    const holder = new THREE.Group();
    const anchor = wingAnchors[index];
    holder.position.set(anchor.x, anchor.y, anchor.z);
    largeComposite.add(holder);

    const wingMesh = makeCapsule(
      holder,
      0,
      -62.5,
      40,
      125,
      12,
      COLORS.white,
      0,
      {
        opacity: 0.58,
        depthWrite: false,
        side: THREE.DoubleSide,
        roughness: 0.5,
        castShadow: true,
        receiveShadow: false
      }
    );

    wingMesh.position.set(0, -62.5, 0);
    holder.rotation.z = -radians(wing.base);
    holder.rotation.x = radians(wing.tilt);

    return holder;
  });

  const largeHead = new THREE.Group();
  largeHead.position.set(0, -53, 54);
  largeComposite.add(largeHead);

  tube(
    cubicCurve(
      new THREE.Vector3(-13.5, 29, 12),
      new THREE.Vector3(-38.5, 45, 14),
      new THREE.Vector3(-36.5, 71, 17),
      new THREE.Vector3(-36.5, 96, 18)
    ),
    3,
    COLORS.charcoal,
    largeHead,
    26
  );

  tube(
    cubicCurve(
      new THREE.Vector3(12.5, 29, 12),
      new THREE.Vector3(37.5, 45, 14),
      new THREE.Vector3(35.5, 71, 17),
      new THREE.Vector3(35.5, 96, 18)
    ),
    3,
    COLORS.charcoal,
    largeHead,
    26
  );

  makeSphere(
    largeHead,
    -36.5,
    96,
    7.5,
    10,
    COLORS.charcoal,
    18
  );

  makeSphere(
    largeHead,
    35.5,
    96,
    7.5,
    10,
    COLORS.charcoal,
    18
  );

  makeEllipsoid(
    largeHead,
    0,
    0,
    78,
    40,
    30,
    COLORS.charcoal,
    3
  );

  makeSphere(
    largeHead,
    -38.5,
    0,
    30,
    17,
    COLORS.white,
    35
  );

  makeSphere(
    largeHead,
    38.5,
    0,
    30,
    17,
    COLORS.white,
    35
  );

  const largeLeftPupil = makeSphere(
    largeHead,
    -38.5,
    0,
    20,
    12,
    COLORS.pupil,
    47
  );

  const largeRightPupil = makeSphere(
    largeHead,
    38.5,
    0,
    20,
    12,
    COLORS.pupil,
    47
  );

  const largeLeftSpot = makeSphere(
    largeHead,
    -31,
    8,
    6.5,
    3.2,
    COLORS.white,
    52.2
  );

  const largeRightSpot = makeSphere(
    largeHead,
    46.5,
    8,
    6.5,
    3.2,
    COLORS.white,
    52.2
  );

  largeBug.legs.forEach((leg, index) => {
    leg.upper = makeRod(
      largeLegGroup,
      2.7,
      COLORS.charcoal
    );

    leg.lower = makeRod(
      largeLegGroup,
      2.7,
      COLORS.charcoal
    );

    const sideOffset = index < 2 ? -5 : 5;
    const frontLeg = leg.depth > 0;

    leg.rootZ = frontLeg
      ? 16 + LARGE_BUG_FORWARD_SHIFT
      : -16;
    leg.kneeZ = frontLeg
      ? 34 + LARGE_BUG_FORWARD_SHIFT
      : -34;
    leg.footZ = frontLeg
      ? 54 + LARGE_BUG_FORWARD_SHIFT
      : -54;

    leg.foot = makeFoot(
      largeLegGroup,
      leg.x + sideOffset,
      groundTop,
      leg.footZ,
      10,
      7,
      16,
      COLORS.charcoal
    );
  });

  // Ladybug
  const ladybug = {
    timer: 0,
    speed: 12,
    vy: 0,
    motion: 0,
    headAngle: 0,
    eyeX: 0,
    eyeY: 0,
    eyeDir: 1,
    eyeTimer: 0,
    faceYaw: 20,
    dancing: false,
    legs: [
      {
        name: "frontLeft",
        x: -168,
        y: -112,
        l1: 24,
        l2: 20,
        direction: -1,
        depth: 1
      },
      {
        name: "backLeft",
        x: -153,
        y: -112,
        l1: 18,
        l2: 15,
        direction: -1,
        depth: -1
      },
      {
        name: "backRight",
        x: -141,
        y: -112,
        l1: 18,
        l2: 15,
        direction: 1,
        depth: -1
      },
      {
        name: "frontRight",
        x: -126,
        y: -112,
        l1: 24,
        l2: 20,
        direction: 1,
        depth: 1
      }
    ]
  };

  const ladybugRoot = new THREE.Group();
  const ladybugTurnGroup = new THREE.Group();
  const ladyMoveGroup = new THREE.Group();
  const ladyLegGroup = new THREE.Group();
  const ladybugDepthOffset = -28;
  const ladybugCenterX = -148;

  ladybugRoot.position.z = ladybugDepthOffset;

  ladybugTurnGroup.position.x = ladybugCenterX;
  ladybugTurnGroup.rotation.y = radians(7);

  ladyMoveGroup.position.x = -ladybugCenterX;
  ladyLegGroup.position.x = -ladybugCenterX;

  ladybugTurnGroup.add(ladyMoveGroup, ladyLegGroup);
  ladybugRoot.add(ladybugTurnGroup);
  contentRoot.add(ladybugRoot);

  const ladyLowerShape = makeShape((p) => {
    p.moveTo(-213, -58);
    p.bezierCurveTo(-211, -75, -200, -86, -182, -86);
    p.lineTo(-105, -85);
    p.bezierCurveTo(-94, -86, -84, -75, -83, -58);
  });

  roundedExtrude(
    ladyMoveGroup,
    ladyLowerShape,
    COLORS.charcoal,
    56,
    18,
    5,
    7
  );

  const ladyShellShape = makeShape((p) => {
    p.moveTo(-218, -60);
    p.bezierCurveTo(-221, -28, -207, 2, -175, 19);
    p.bezierCurveTo(-146, 29, -120, 24, -97, 3);
    p.bezierCurveTo(-80, -17, -77, -39, -78, -60);
  });

  roundedExtrude(
    ladyMoveGroup,
    ladyShellShape,
    COLORS.coral,
    72,
    35,
    8,
    11
  );

  makeShellSpot(
    ladyMoveGroup,
    -200,
    -41,
    9,
    14,
    78
  );

  makeShellSpot(
    ladyMoveGroup,
    -158,
    -5,
    9,
    14,
    78
  );

  makeShellSpot(
    ladyMoveGroup,
    -115,
    -5,
    9,
    14,
    78
  );

  const ladyHead = new THREE.Group();
  ladyHead.position.set(-148, -53, 88);
  ladyMoveGroup.add(ladyHead);

  const ladyLeftAntenna = new THREE.Group();
  ladyLeftAntenna.position.set(-7.5, 15, 12);
  ladyHead.add(ladyLeftAntenna);

  tube(
    cubicCurve(
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(-2, 55, 1),
      new THREE.Vector3(-2, 77, 4),
      new THREE.Vector3(23, 77, 7)
    ),
    3.2,
    COLORS.charcoal,
    ladyLeftAntenna,
    28
  );

  const ladyRightAntenna = new THREE.Group();
  ladyRightAntenna.position.set(16.5, 17, 12);
  ladyHead.add(ladyRightAntenna);

  tube(
    cubicCurve(
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(-3, 52, 1),
      new THREE.Vector3(0, 76, 4),
      new THREE.Vector3(24, 75, 7)
    ),
    3.2,
    COLORS.charcoal,
    ladyRightAntenna,
    28
  );

  makeEllipsoid(
    ladyHead,
    0,
    0,
    58,
    30,
    23,
    COLORS.charcoal,
    2
  );

  makeSphere(
    ladyHead,
    -26.5,
    0,
    24,
    14,
    COLORS.white,
    29
  );

  makeSphere(
    ladyHead,
    26.5,
    0,
    24,
    14,
    COLORS.white,
    29
  );

  const ladyLeftPupil = makeSphere(
    ladyHead,
    -26.5,
    0,
    15,
    10,
    COLORS.pupil,
    39
  );

  const ladyRightPupil = makeSphere(
    ladyHead,
    26.5,
    0,
    15,
    10,
    COLORS.pupil,
    39
  );

  const ladyLeftSpot = makeSphere(
    ladyHead,
    -20.5,
    6,
    4.6,
    2.8,
    COLORS.white,
    43.2
  );

  const ladyRightSpot = makeSphere(
    ladyHead,
    32.5,
    6,
    4.6,
    2.8,
    COLORS.white,
    43.2
  );

  function getSmallHillSurfaceY(x, z) {
    const nx = (x + 145) / 95;
    const nz = (z + 28) / 82;
    const height = Math.sqrt(Math.max(0, 1 - nx * nx - nz * nz));
    return groundTop + height * 102.5;
  }

  ladybug.legs.forEach((leg, index) => {
    leg.upper = makeRod(
      ladyLegGroup,
      2.4,
      COLORS.charcoal
    );

    leg.lower = makeRod(
      ladyLegGroup,
      2.4,
      COLORS.charcoal
    );

    const frontLeg = leg.depth > 0;
    const sideOffset = index < 2
      ? (frontLeg ? -10 : -7)
      : (frontLeg ? 10 : 7);

    leg.footX = leg.x + sideOffset;
    leg.footZ = frontLeg ? 22 : -16;
    leg.rootZ = frontLeg ? 38 : -6;
    leg.kneeZ = frontLeg ? 28 : -16;
    leg.footY = getSmallHillSurfaceY(
      leg.footX,
      leg.footZ + ladybugDepthOffset
    );

    leg.foot = makeFoot(
      ladyLegGroup,
      leg.footX,
      leg.footY,
      leg.footZ,
      7.5,
      5,
      10,
      COLORS.charcoal
    );

    if (index === 0) {
      leg.foot.rotation.z = radians(15);
    }

    if (index === 3) {
      leg.foot.rotation.z = -radians(15);
    }
  });

  // Animation
  function updateLargeBug(frame) {
    largeBug.timer = frame;

    largeBug.vx = Math.sin(
      radians(largeBug.timer * largeBug.speed / 2)
    ) * 25;

    largeBug.vy = Math.cos(
      radians(largeBug.timer * largeBug.speed)
    ) * 20;

    largeBug.wingSpeed = 12 + clamp(
      Math.tan(radians(largeBug.timer * 0.2)) * 50,
      0,
      50
    );

    largeBug.wings[0].angle = Math.sin(
      radians(largeBug.timer * largeBug.wingSpeed)
    ) * 8;

    largeBug.wings[1].angle = Math.sin(
      radians(largeBug.timer * largeBug.wingSpeed)
    ) * 15;

    largeBug.wings[2].angle = Math.cos(
      radians(largeBug.timer * largeBug.wingSpeed)
    ) * 15;

    largeBug.wings[3].angle = Math.cos(
      radians(largeBug.timer * largeBug.wingSpeed)
    ) * 8;

    largeBug.headAngle = Math.cos(
      radians(largeBug.timer * largeBug.speed / 2)
    ) * 20;

    largeBug.eyeX = Math.sin(
      radians(largeBug.timer * largeBug.speed * 0.55)
    ) * 4.5;

    largeBug.eyeY = Math.cos(
      radians(largeBug.timer * largeBug.speed * 0.42)
    ) * 3;

    largeBodyGroup.position.set(
      largeBug.vx * 0.5,
      -largeBug.vy,
      0
    );

    largeComposite.position.set(
      largeBug.vx,
      -largeBug.vy,
      0
    );

    largeHead.rotation.z = -radians(largeBug.headAngle);

    largeBug.wings.forEach((wing, index) => {
      wingMeshes[index].rotation.z = -radians(wing.base + wing.angle);

      wingMeshes[index].rotation.x = radians(
        wing.tilt + Math.sin(
          radians(largeBug.timer * 8 + index * 70)
        ) * 3
      );
    });

    largeLeftPupil.position.x = -38.5 + largeBug.eyeX;
    largeLeftPupil.position.y = -largeBug.eyeY;

    largeLeftSpot.position.x = -31 + largeBug.eyeX;
    largeLeftSpot.position.y = 8 - largeBug.eyeY;

    largeRightPupil.position.x = 38.5 + largeBug.eyeX;
    largeRightPupil.position.y = -largeBug.eyeY;

    largeRightSpot.position.x = 46.5 + largeBug.eyeX;
    largeRightSpot.position.y = 8 - largeBug.eyeY;

    largeBug.legs.forEach((leg) => {
      const rootX = leg.x + largeBug.vx;
      const rootY = -85 - largeBug.vy;

      const knee2D = getPoint(
        rootX,
        rootY,
        leg.x,
        leg.y,
        leg.l1,
        leg.l2,
        leg.direction
      );

      const root = new THREE.Vector3(
        rootX,
        rootY,
        leg.rootZ
      );

      const knee = new THREE.Vector3(
        knee2D.x,
        knee2D.y,
        leg.kneeZ
      );

      const foot = new THREE.Vector3(
        leg.x,
        leg.y,
        leg.footZ
      );

      updateRod3D(
        leg.upper,
        root,
        knee
      );

      updateRod3D(
        leg.lower,
        knee,
        foot
      );
    });
  }

  function updateLadybug(frame) {
    ladybug.timer = frame;

    ladybug.motion = clamp(
      Math.sin(
        radians(
          ladybug.timer *
          ladybug.speed *
          0.05
        )
      ) * 10,
      0,
      10
    );

    ladybug.vy = Math.cos(
      radians(
        ladybug.timer *
        ladybug.speed
      )
    ) * ladybug.motion;

    ladybug.headAngle = Math.sin(
      radians(
        ladybug.timer *
        ladybug.speed *
        0.5
      )
    ) * ladybug.motion;

    ladybug.dancing = ladybug.motion > 0.15;

    if (ladybug.dancing) {
      ladybug.eyeX = Math.sin(
        radians(ladybug.timer * ladybug.speed * 0.72)
      ) * 3.8;

      ladybug.eyeY = Math.cos(
        radians(ladybug.timer * ladybug.speed * 0.58)
      ) * 2.4;
    } else {
      ladybug.eyeX = 0;
      ladybug.eyeY = 0;
    }

    const targetFaceYaw = ladybug.dancing ? 0 : 20;
    ladybug.faceYaw = lerp(
      ladybug.faceYaw,
      targetFaceYaw,
      0.08
    );

    ladyMoveGroup.position.set(
      -ladybugCenterX,
      -ladybug.vy,
      0
    );

    ladyHead.rotation.z = -radians(ladybug.headAngle);
    ladyHead.rotation.y = radians(ladybug.faceYaw);

    ladyLeftAntenna.rotation.z = -radians(ladybug.headAngle * 0.6);

    ladyRightAntenna.rotation.z = -radians(ladybug.headAngle * 0.3);

    ladyLeftPupil.position.x = -26.5 + ladybug.eyeX;
    ladyLeftPupil.position.y = -ladybug.eyeY;

    ladyRightPupil.position.x = 26.5 + ladybug.eyeX;
    ladyRightPupil.position.y = -ladybug.eyeY;

    ladyLeftSpot.position.x = -20.5 + ladybug.eyeX;
    ladyLeftSpot.position.y = 6 - ladybug.eyeY;

    ladyRightSpot.position.x = 32.5 + ladybug.eyeX;
    ladyRightSpot.position.y = 6 - ladybug.eyeY;

    plantGroup.rotation.z = -radians(ladybug.vy * 0.1);

    ladybug.legs.forEach((leg) => {
      const rootX = leg.x;
      const rootY = -84 - ladybug.vy;

      const knee2D = getPoint(
        rootX,
        rootY,
        leg.footX,
        leg.footY,
        leg.l1,
        leg.l2,
        leg.direction
      );

      const root = new THREE.Vector3(
        rootX,
        rootY,
        leg.rootZ
      );

      const knee = new THREE.Vector3(
        knee2D.x,
        knee2D.y,
        leg.kneeZ
      );

      const foot = new THREE.Vector3(
        leg.footX,
        leg.footY,
        leg.footZ
      );

      updateRod3D(
        leg.upper,
        root,
        knee
      );

      updateRod3D(
        leg.lower,
        knee,
        foot
      );
    });
  }

  function updateScene(time) {
    const frame = time * 0.06;
    updateLadybug(frame);
    updateLargeBug(frame);
  }

  // Timer
  const timer = new THREE.Timer();
  timer.connect(document);

  // Animation
  function animate(time) {
    const delta = timer.getDelta();
    const elapsed = timer.getElapsed();

    updateScene(time, delta, elapsed);

    controls.update();
    renderer.render(scene, camera);
  }

  renderer.setAnimationLoop(animate);

  // Auto rotate
  const rotateButton = document.getElementById("rotateButton");
  rotateButton.addEventListener("click", () => {
    autoRotate = !autoRotate;
    controls.autoRotate = autoRotate;
    rotateButton.textContent = `Auto rotate: ${autoRotate ? "On" : "Off"}`;
  });
  
  // Resize
  window.addEventListener("resize", () => {
    camera.aspect = window.innerWidth / window.innerHeight;

    camera.updateProjectionMatrix();

    renderer.setSize(window.innerWidth, window.innerHeight);
  });
})();