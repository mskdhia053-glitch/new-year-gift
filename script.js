(function () {
  "use strict";

  const canvas = document.getElementById("bouquet-scene");
  const sceneWrap = document.getElementById("scene-wrap");
  const openLetterButton = document.getElementById("open-letter");
  const overlay = document.getElementById("letter-overlay");
  const letterCard = overlay.querySelector(".letter-card");
  const backdrop = overlay.querySelector(".letter-backdrop");
  const letterBody = document.getElementById("letter-body");
  const heartLayer = document.getElementById("heart-layer");
  const letterText = "كلما مررتِ في بالي، صار العالم أهدأ وأجمل. أنتِ ضحكتي التي أحب، وطمأنينتي التي أعود إليها، والزهرة التي تجعل كل أيامي ربيعًا.\n\nشكرًا لأنكِ أنتِ، بكل ما فيكِ من لطف ونور. أتمنى أن تذكّركِ هذه الورود، ولو قليلًا، كم أحب وجودكِ في حياتي.";
  const newYearConfig = window.NEW_YEAR_CONFIG;
  const newYearOverlay = document.getElementById("new-year-overlay");
  const giftEnvelope = document.getElementById("gift-envelope");
  const giftLetterText = document.getElementById("gift-letter-text");
  const giftLetterParticles = document.getElementById("gift-letter-particles");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let renderer;
  let camera;
  let scene;
  let bouquet;
  let flowerGroup;
  let wrappingGroup;
  let tagMesh;
  let paperMesh;
  let paperBasePositions;
  let paperRadialOffsets;
  let paperRadialVelocities;
  let raycaster;
  let pointerNdc;
  let pointerDown = null;
  let activePointers = new Map();
  let pinchDistance = 0;
  let viewRotation = { x: -0.05, y: -0.22 };
  let targetRotation = { x: -0.05, y: -0.22 };
  let rotationVelocity = { x: 0, y: 0 };
  let previousViewRotation = { x: -0.05, y: -0.22 };
  let cameraZ = window.innerWidth < 761 ? 10 : 8.6;
  let targetCameraZ = cameraZ;
  let time = 0;
  let butterflies = [];
  let floaters = [];
  let letterTween;
  let resizeObserver;
  let baseBouquetY = 0;
  let celebrationIntensity = { value: 0 };
  let celebrationSprites = [];
  let fireworkBursts = [];
  let wishIndex = 0;
  let wishInterval = 0;
  let giftLetterTween;
  let celebrationTriggered = false;
  const newYearTimestamp = getNewYearTimestamp(newYearConfig.year, newYearConfig.timeZone);

  if (!window.THREE || !window.gsap) {
    showSceneError();
    return;
  }

  initScene();
  animate();
  bindControls();
  bindLetter();
  bindNewYearExperience();

  function showSceneError() {
    const message = document.createElement("p");
    message.textContent = "The rose garden could not load. Please check your internet connection and refresh.";
    message.style.cssText = "position:absolute;inset:50% auto auto 50%;width:min(80%,420px);color:#fff4e8;text-align:center;font:16px Georgia,serif;transform:translate(-50%,-50%);";
    sceneWrap.appendChild(message);
  }

  function initScene() {
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(33, 1, 0.1, 100);
    camera.position.set(0, 3.6, cameraZ);
    camera.lookAt(0, 0.35, 0);

    renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7));
    renderer.setSize(sceneWrap.clientWidth, sceneWrap.clientHeight, false);
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.82;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    scene.add(new THREE.HemisphereLight(0xffe6dc, 0x332139, 0.5));
    const keyLight = new THREE.DirectionalLight(0xffe6d4, 1.05);
    keyLight.position.set(-3.5, 6, 5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -4;
    keyLight.shadow.camera.right = 4;
    keyLight.shadow.camera.top = 5;
    keyLight.shadow.camera.bottom = -4;
    scene.add(keyLight);

    const roseLight = new THREE.PointLight(0xff5964, 0.72, 7, 2);
    roseLight.position.set(2.4, 2.2, 2.2);
    scene.add(roseLight);
    const warmRim = new THREE.PointLight(0xffbd83, 0.78, 8, 2);
    warmRim.position.set(-3, 0.2, -2.7);
    scene.add(warmRim);

    bouquet = new THREE.Group();
    bouquet.position.x = 0.38;
    baseBouquetY = window.innerWidth < 761 ? -0.2 : 0;
    bouquet.position.y = baseBouquetY;
    scene.add(bouquet);
    createBouquet();
    createButterflies();
    createSparkles();
    createCelebrationSprites();
    raycaster = new THREE.Raycaster();
    pointerNdc = new THREE.Vector2();

    resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(sceneWrap);
    window.addEventListener("resize", resize);
    resize();
  }

  function createBouquet() {
    const stemMaterial = new THREE.MeshStandardMaterial({ color: 0x365b3d, roughness: 0.68 });
    const leafMaterial = new THREE.MeshStandardMaterial({ color: 0x52734c, roughness: 0.5, side: THREE.DoubleSide });
    const sepalMaterial = new THREE.MeshStandardMaterial({ color: 0x365d3c, roughness: 0.64, side: THREE.DoubleSide });
    const sepalGeometry = createLeafGeometry(0.28, 0.09);
    const flowerPivotY = 1.12;
    flowerGroup = new THREE.Group();
    flowerGroup.position.y = flowerPivotY;
    wrappingGroup = new THREE.Group();
    bouquet.add(flowerGroup, wrappingGroup);
    const bloomSpecs = [
      { x: 0, y: 1.55, z: 0.17, scale: 1.08, red: 0x750818 },
      { x: -0.64, y: 1.54, z: 0.25, scale: 0.88, red: 0x79091b },
      { x: 0.67, y: 1.61, z: 0.12, scale: 0.91, red: 0x810b20 },
      { x: -0.4, y: 2.23, z: -0.12, scale: 0.84, red: 0x700716 },
      { x: 0.42, y: 2.28, z: -0.08, scale: 0.86, red: 0x79091c },
      { x: -0.05, y: 1.35, z: 0.52, scale: 0.83, red: 0x820a1f },
      { x: 0.9, y: 1.96, z: -0.25, scale: 0.69, red: 0x700716 },
      { x: -1.02, y: 1.69, z: -0.2, scale: 0.75, red: 0x79091b },
      { x: 1.06, y: 1.68, z: 0.08, scale: 0.76, red: 0x810b20 },
      { x: 0.02, y: 2.38, z: -0.48, scale: 0.74, red: 0x700716 },
      { x: -0.72, y: 1.25, z: -0.38, scale: 0.68, red: 0x750818 },
      { x: 0.75, y: 1.29, z: -0.42, scale: 0.69, red: 0x79091c },
      { x: -0.56, y: 1.32, z: 0.62, scale: 0.72, red: 0x820a1f },
      { x: 0.58, y: 1.35, z: 0.64, scale: 0.73, red: 0x810b20 }
    ];
    const ringColors = [0x810b20, 0x700716, 0x79091c, 0x750818];
    for (let i = 0; i < 10; i += 1) {
      const vertical = 1 - 2 * ((i + 0.5) / 10);
      const ringRadius = Math.sqrt(1 - vertical * vertical);
      const angle = i * 2.399963;
      bloomSpecs.push({
        x: Math.cos(angle) * ringRadius * 0.92,
        y: 1.72 + vertical * 0.58,
        z: Math.sin(angle) * ringRadius * 0.78,
        scale: 0.66 + (i % 3) * 0.035,
        red: ringColors[i % ringColors.length]
      });
    }
    bloomSpecs.forEach(function (spec) {
      spec.x *= 0.86;
      spec.z *= 0.86;
      spec.y = 1.7 + (spec.y - 1.7) * 0.87;
      spec.y = flowerPivotY + (spec.y - 1.7) * 0.48;
    });

    bloomSpecs.forEach(function (spec, index) {
      if (index % 9 === 3) {
        spec.red = 0xf1dfd4;
      } else if (index % 6 === 1 || index % 6 === 4) {
        spec.red = 0xc34b68;
      }
      const localY = spec.y - flowerPivotY;
      const stem = makeStem(stemMaterial, spec.x, localY - 0.03, spec.z, flowerPivotY);
      flowerGroup.add(stem);
      const head = new THREE.Group();
      head.position.set(spec.x, localY, spec.z);
      head.scale.setScalar(spec.scale);
      const up = new THREE.Vector3(0, 1, 0);
      const facing = new THREE.Vector3(spec.x * 0.58, 0.48, spec.z * 0.68).normalize();
      const alignment = new THREE.Quaternion().setFromUnitVectors(up, facing);
      const roll = new THREE.Quaternion().setFromAxisAngle(up, index * 2.399);
      head.quaternion.copy(alignment).multiply(roll);
      createRose(head, spec.red, index, sepalGeometry, sepalMaterial);
      flowerGroup.add(head);
      if (index % 2 === 0) {
        addLeaves(flowerGroup, leafMaterial, spec.x, localY - 0.45, spec.z, index);
      }
    });

    const fillerSpecs = createFillerSpecs();
    ["peony", "lily", "carnation", "daisy"].forEach(function (species) {
      addInstancedFlowerSpecies(
        species,
        fillerSpecs.filter(function (spec) { return spec.species === species; }),
        flowerPivotY
      );
    });
    addInstancedStems(fillerSpecs, stemMaterial, flowerPivotY);
    addBabyBreath(stemMaterial, flowerPivotY);
    addFillerLeaves(leafMaterial, flowerPivotY);

    createPaper();
    createRibbon();
    createTag();
    createGroundGlow();

    bouquet.scale.setScalar(0.94);
    if (!reducedMotion) {
      gsap.fromTo(bouquet.scale, { x: 0.72, y: 0.72, z: 0.72 }, { x: 0.94, y: 0.94, z: 0.94, duration: 1.4, ease: "back.out(1.25)" });
    }
  }

  function createRose(head, redHex, bloomIndex, sepalGeometry, sepalMaterial) {
    const base = new THREE.Color(redHex);
    const outer = base.clone().offsetHSL(0.006, 0.005, 0.035);
    const middle = base.clone().offsetHSL(0.002, -0.01, 0.005);
    const inner = base.clone().offsetHSL(-0.005, -0.035, -0.075);
    const layers = [
      { count: 14, length: 0.5, width: 0.44, radius: 0.07, height: 0.11, color: outer, phase: 0 },
      { count: 11, length: 0.37, width: 0.35, radius: 0.03, height: 0.1, color: middle, phase: 0.33 },
      { count: 8, length: 0.23, width: 0.24, radius: 0.005, height: 0.075, color: inner, phase: 0.08 }
    ];

    layers.forEach(function (layer, layerIndex) {
      const geometry = createPetalRingGeometry(layer, layerIndex, bloomIndex);
      const material = new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.48 + layerIndex * 0.035,
        metalness: 0,
        side: THREE.DoubleSide
      });
      head.add(new THREE.Mesh(geometry, material));
    });

    const core = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 16, 12),
      new THREE.MeshStandardMaterial({ color: inner, roughness: 0.48 })
    );
    core.position.y = 0.035;
    core.scale.set(0.84, 0.58, 0.84);
    head.add(core);

    const sepals = new THREE.InstancedMesh(sepalGeometry, sepalMaterial, 5);
    const sepalTransform = new THREE.Object3D();
    for (let i = 0; i < 5; i += 1) {
      sepalTransform.position.set(0, -0.08, 0);
      sepalTransform.rotation.set(-0.65, i * Math.PI * 2 / 5, 0);
      sepalTransform.updateMatrix();
      sepals.setMatrixAt(i, sepalTransform.matrix);
    }
    sepals.instanceMatrix.needsUpdate = true;
    head.add(sepals);
  }

  function createFillerSpecs() {
    const speciesOrder = ["peony", "carnation", "lily", "daisy", "peony", "carnation"];
    const tints = {
      peony: [0xdf4d7b, 0xc83b69, 0xea6d8d],
      lily: [0xfff3e4, 0xffe6d8, 0xffedf2],
      carnation: [0xd94771, 0xe66082, 0xd93d73],
      daisy: [0xfff8ec, 0xfcebdc, 0xfff3e8]
    };
    const specs = [];
    const count = 48;

    for (let i = 0; i < count; i += 1) {
      const vertical = 1 - 2 * ((i + 0.5) / count);
      const ringRadius = Math.sqrt(1 - vertical * vertical);
      const angle = i * 2.399963 + 0.37;
      const species = speciesOrder[i % speciesOrder.length];
      const sizeBySpecies = { peony: 0.69, lily: 0.62, carnation: 0.63, daisy: 0.58 };
      specs.push({
        x: Math.cos(angle) * ringRadius * 0.76,
        y: 1.12 + vertical * 0.15 + Math.sin(i * 5.17) * 0.018,
        z: Math.sin(angle) * ringRadius * 0.62,
        scale: sizeBySpecies[species] + (i % 3) * 0.025,
        species: species,
        tint: new THREE.Color(tints[species][Math.floor(i / 4) % tints[species].length])
      });
    }

    return specs;
  }

  function addInstancedFlowerSpecies(species, specs, pivotY) {
    const white = new THREE.Color(0xffffff);
    const layersBySpecies = {
      peony: [
        { count: 16, length: 0.43, width: 0.5, radius: 0.06, height: 0.13, color: white, phase: 0, profile: "peony" },
        { count: 13, length: 0.34, width: 0.43, radius: 0.025, height: 0.12, color: white, phase: 0.24, profile: "peony" },
        { count: 10, length: 0.23, width: 0.32, radius: 0, height: 0.09, color: white, phase: 0.1, profile: "peony" }
      ],
      lily: [
        { count: 6, length: 0.49, width: 0.25, radius: 0.015, height: 0.12, color: white, phase: 0, profile: "lily" },
        { count: 3, length: 0.41, width: 0.22, radius: 0.02, height: 0.1, color: white, phase: Math.PI / 6, profile: "lily" }
      ],
      carnation: [
        { count: 16, length: 0.37, width: 0.34, radius: 0.045, height: 0.1, color: white, phase: 0, profile: "carnation" },
        { count: 13, length: 0.29, width: 0.29, radius: 0.02, height: 0.09, color: white, phase: 0.22, profile: "carnation" },
        { count: 10, length: 0.19, width: 0.22, radius: 0, height: 0.07, color: white, phase: 0.08, profile: "carnation" }
      ],
      daisy: [
        { count: 16, length: 0.38, width: 0.12, radius: 0.055, height: 0.035, color: white, phase: 0, profile: "daisy" }
      ]
    };
    const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.53, side: THREE.DoubleSide });
    const transform = new THREE.Object3D();

    layersBySpecies[species].forEach(function (layer, layerIndex) {
      const geometry = createPetalRingGeometry(layer, layerIndex, 0);
      const mesh = new THREE.InstancedMesh(geometry, material, specs.length);
      specs.forEach(function (spec, index) {
        setFlowerTransform(transform, spec, pivotY, index);
        mesh.setMatrixAt(index, transform.matrix);
        mesh.setColorAt(index, spec.tint);
      });
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      flowerGroup.add(mesh);
    });

    if (species === "daisy") {
      const centers = new THREE.InstancedMesh(
        new THREE.SphereGeometry(0.13, 10, 8),
        new THREE.MeshStandardMaterial({ color: 0xe2aa54, roughness: 0.62 }),
        specs.length
      );
      specs.forEach(function (spec, index) {
        setFlowerTransform(transform, spec, pivotY, index);
        transform.position.y += 0.025;
        transform.scale.setScalar(spec.scale * 0.7);
        transform.updateMatrix();
        centers.setMatrixAt(index, transform.matrix);
      });
      centers.instanceMatrix.needsUpdate = true;
      flowerGroup.add(centers);
    } else if (species === "lily") {
      addLilyStamens(specs, pivotY);
    }
  }

  function setFlowerTransform(transform, spec, pivotY, index) {
    const up = new THREE.Vector3(0, 1, 0);
    const facing = new THREE.Vector3(spec.x * 0.58, 0.48, spec.z * 0.68).normalize();
    const alignment = new THREE.Quaternion().setFromUnitVectors(up, facing);
    const roll = new THREE.Quaternion().setFromAxisAngle(up, index * 2.399);
    transform.position.set(spec.x, spec.y - pivotY, spec.z);
    transform.quaternion.copy(alignment).multiply(roll);
    transform.scale.setScalar(spec.scale);
    transform.updateMatrix();
  }

  function addLilyStamens(specs, pivotY) {
    const material = new THREE.MeshStandardMaterial({ color: 0xd8a653, roughness: 0.43, metalness: 0.08 });
    const geometry = new THREE.CylinderGeometry(1, 1, 1, 5);
    const stamens = new THREE.InstancedMesh(geometry, material, specs.length * 3);
    const transform = new THREE.Object3D();
    const up = new THREE.Vector3(0, 1, 0);
    let instance = 0;

    specs.forEach(function (spec, flowerIndex) {
      const facing = new THREE.Vector3(spec.x * 0.58, 0.48, spec.z * 0.68).normalize();
      const alignment = new THREE.Quaternion().setFromUnitVectors(up, facing);
      const roll = new THREE.Quaternion().setFromAxisAngle(up, flowerIndex * 2.399);
      const rotation = alignment.multiply(roll);
      const center = new THREE.Vector3(spec.x, spec.y - pivotY, spec.z);

      for (let i = 0; i < 3; i += 1) {
        const angle = (i / 3) * Math.PI * 2;
        const localStart = new THREE.Vector3(Math.cos(angle) * 0.025, 0.025, Math.sin(angle) * 0.025).multiplyScalar(spec.scale).applyQuaternion(rotation);
        const localEnd = new THREE.Vector3(Math.cos(angle) * 0.045, 0.18, Math.sin(angle) * 0.045).multiplyScalar(spec.scale).applyQuaternion(rotation);
        setSegmentTransform(
          transform,
          center.clone().add(localStart),
          center.clone().add(localEnd),
          0.008 * spec.scale
        );
        stamens.setMatrixAt(instance, transform.matrix);
        instance += 1;
      }
    });

    stamens.instanceMatrix.needsUpdate = true;
    flowerGroup.add(stamens);
  }

  function addInstancedStems(specs, material, pivotY) {
    const geometry = new THREE.CylinderGeometry(1, 1, 1, 6);
    const lower = new THREE.InstancedMesh(geometry, material, specs.length);
    const upper = new THREE.InstancedMesh(geometry, material, specs.length);
    const transform = new THREE.Object3D();

    specs.forEach(function (spec, index) {
      const base = new THREE.Vector3(spec.x * 0.06, -1.22 - pivotY, spec.z * 0.06);
      const opening = new THREE.Vector3(spec.x * 0.34, 0.5 - pivotY, spec.z * 0.34);
      const bloom = new THREE.Vector3(spec.x, spec.y - pivotY - 0.03, spec.z);
      setSegmentTransform(transform, base, opening, 0.018);
      lower.setMatrixAt(index, transform.matrix);
      setSegmentTransform(transform, opening, bloom, 0.013);
      upper.setMatrixAt(index, transform.matrix);
    });

    lower.instanceMatrix.needsUpdate = true;
    upper.instanceMatrix.needsUpdate = true;
    flowerGroup.add(lower, upper);
  }

  function setSegmentTransform(transform, start, end, radius) {
    const direction = new THREE.Vector3().subVectors(end, start);
    transform.position.copy(start).add(end).multiplyScalar(0.5);
    transform.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.clone().normalize());
    transform.scale.set(radius, direction.length(), radius);
    transform.updateMatrix();
  }

  function addBabyBreath(stemMaterial, pivotY) {
    const clusterCount = 8;
    const bloomsPerCluster = 5;
    const specs = [];
    const anchors = [];
    for (let cluster = 0; cluster < clusterCount; cluster += 1) {
      const angle = cluster * 2.399963 + 0.6;
      const anchor = {
        x: Math.cos(angle) * 0.69,
        y: 1.12 + Math.sin(cluster * 1.7) * 0.1,
        z: Math.sin(angle) * 0.56
      };
      anchors.push(anchor);
      for (let i = 0; i < bloomsPerCluster; i += 1) {
        const petalAngle = (i / bloomsPerCluster) * Math.PI * 2 + cluster * 0.4;
        specs.push({
          x: anchor.x + Math.cos(petalAngle) * 0.09,
          y: anchor.y + 0.045 * Math.sin(petalAngle * 1.4),
          z: anchor.z + Math.sin(petalAngle) * 0.09,
          scale: 0.78,
          cluster: cluster
        });
      }
    }

    const whiteLayer = {
      count: 5, length: 0.065, width: 0.06, radius: 0.005, height: 0.012,
      color: new THREE.Color(0xffffff), phase: 0, profile: "daisy"
    };
    const flowers = new THREE.InstancedMesh(
      createPetalRingGeometry(whiteLayer, 0, 0),
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, side: THREE.DoubleSide }),
      specs.length
    );
    const centers = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.014, 7, 6),
      new THREE.MeshStandardMaterial({ color: 0xf3d79a, roughness: 0.58 }),
      specs.length
    );
    const branches = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(1, 1, 1, 5),
      stemMaterial,
      specs.length
    );
    const transform = new THREE.Object3D();

    specs.forEach(function (spec, index) {
      const localY = spec.y - pivotY;
      const facing = new THREE.Vector3(spec.x * 0.22, 1, spec.z * 0.22).normalize();
      transform.position.set(spec.x, localY, spec.z);
      transform.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), facing);
      transform.rotateY(index * 2.399);
      transform.scale.setScalar(spec.scale);
      transform.updateMatrix();
      flowers.setMatrixAt(index, transform.matrix);

      transform.position.y += 0.005;
      transform.scale.setScalar(0.72);
      transform.updateMatrix();
      centers.setMatrixAt(index, transform.matrix);

      const anchor = anchors[spec.cluster];
      setSegmentTransform(
        transform,
        new THREE.Vector3(anchor.x, anchor.y - pivotY, anchor.z),
        new THREE.Vector3(spec.x, localY - 0.015, spec.z),
        0.0045
      );
      branches.setMatrixAt(index, transform.matrix);
    });

    flowers.instanceMatrix.needsUpdate = true;
    centers.instanceMatrix.needsUpdate = true;
    branches.instanceMatrix.needsUpdate = true;
    flowerGroup.add(branches, flowers, centers);
  }

  function addFillerLeaves(material, pivotY) {
    const count = 28;
    const geometry = createLeafGeometry(0.3, 0.09);
    const leaves = new THREE.InstancedMesh(geometry, material, count);
    const transform = new THREE.Object3D();
    for (let i = 0; i < count; i += 1) {
      const vertical = 1 - 2 * ((i + 0.5) / count);
      const ringRadius = Math.sqrt(1 - vertical * vertical);
      const angle = i * 2.399963 + 0.8;
      const x = Math.cos(angle) * ringRadius * 0.7;
      const z = Math.sin(angle) * ringRadius * 0.57;
      const facing = new THREE.Vector3(x * 0.45, 0.75, z * 0.45).normalize();
      transform.position.set(x, 1.12 + vertical * 0.13 - pivotY, z);
      transform.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), facing);
      transform.rotateY(angle);
      transform.scale.setScalar(0.68 + (i % 3) * 0.08);
      transform.updateMatrix();
      leaves.setMatrixAt(i, transform.matrix);
    }
    leaves.instanceMatrix.needsUpdate = true;
    flowerGroup.add(leaves);
  }

  function createPetalRingGeometry(layer, layerIndex, bloomIndex) {
    const source = createPetalGeometry(layer.length, layer.width, layer.height, layer.color, layer.profile);
    const sourcePositions = source.attributes.position;
    const sourceColors = source.attributes.color;
    const sourceIndices = source.index.array;
    const positions = [];
    const colors = [];
    const indices = [];

    for (let petalIndex = 0; petalIndex < layer.count; petalIndex += 1) {
      const angle = (petalIndex / layer.count) * Math.PI * 2 + layer.phase + bloomIndex * 0.19;
      const sine = Math.sin(angle);
      const cosine = Math.cos(angle);
      const localTiltX = (layerIndex === 0 ? -0.12 : 0.08) + Math.sin(petalIndex * 2.3 + bloomIndex) * 0.06;
      const localTiltZ = Math.cos(petalIndex * 1.7 + bloomIndex) * 0.04;
      const cosineX = Math.cos(localTiltX);
      const sineX = Math.sin(localTiltX);
      const cosineZ = Math.cos(localTiltZ);
      const sineZ = Math.sin(localTiltZ);
      const vertexOffset = positions.length / 3;
      const offsetX = sine * layer.radius;
      const offsetZ = cosine * layer.radius;

      for (let vertex = 0; vertex < sourcePositions.count; vertex += 1) {
        const x = sourcePositions.getX(vertex);
        const sourceY = sourcePositions.getY(vertex);
        const z = sourcePositions.getZ(vertex);
        const yTilted = sourceY * cosineX - z * sineX;
        const zTilted = sourceY * sineX + z * cosineX;
        const xTilted = x * cosineZ - yTilted * sineZ;
        const y = x * sineZ + yTilted * cosineZ + layerIndex * 0.025;
        positions.push(xTilted * cosine + zTilted * sine + offsetX, y, -xTilted * sine + zTilted * cosine + offsetZ);
        colors.push(sourceColors.getX(vertex), sourceColors.getY(vertex), sourceColors.getZ(vertex));
      }
      for (let index = 0; index < sourceIndices.length; index += 1) {
        indices.push(sourceIndices[index] + vertexOffset);
      }
    }

    source.dispose();
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return geometry;
  }

  function createPetalGeometry(length, width, curl, edgeColor, profile) {
    const rows = 18;
    const columns = 14;
    const positions = [];
    const colors = [];
    const indices = [];
    const baseColor = edgeColor.clone().offsetHSL(0, -0.07, -0.16);
    const tipColor = edgeColor.clone().offsetHSL(0, 0.025, 0.025);

    for (let row = 0; row <= rows; row += 1) {
      const v = row / rows;
      for (let column = 0; column <= columns; column += 1) {
        const u = (column / columns) * 2 - 1;
        const shape = profile || "rose";
        const spread = shape === "lily"
          ? Math.pow(Math.max(0, Math.sin(v * Math.PI)), 0.72)
          : Math.pow(Math.sin(v * Math.PI * 0.5), shape === "daisy" ? 0.62 : 0.82);
        const ruffle = shape === "carnation"
          ? 1 + 0.13 * Math.sin((u + 1) * Math.PI * 5 + v * 13) * v
          : shape === "peony"
            ? 1 + 0.08 * Math.sin((u + 1) * Math.PI * 3 + v * 9) * v
            : 1;
        const x = u * width * 0.5 * spread * ruffle;
        const z = v * length - Math.pow(Math.abs(u), 2) * (shape === "lily" ? 0.008 : 0.045) * length * v * v;
        const edgeLift = Math.pow(Math.abs(u), 1.8) * v * v * curl;
        const frill = shape === "carnation"
          ? Math.pow(v, 2) * Math.max(0, Math.sin((u + 1) * Math.PI * 6 + v * 11)) * 0.035
          : 0;
        const rib = shape === "lily" ? (1 - Math.abs(u)) * Math.sin(v * Math.PI) * 0.035 : 0;
        const y = Math.sin(v * Math.PI * 0.82) * 0.035 + edgeLift + frill + rib;
        positions.push(x, y, z);
        const color = baseColor.clone().lerp(tipColor, Math.min(1, v * 0.78 + Math.abs(u) * 0.18));
        colors.push(color.r, color.g, color.b);
      }
    }
    for (let row = 0; row < rows; row += 1) {
      for (let column = 0; column < columns; column += 1) {
        const a = row * (columns + 1) + column;
        const b = a + columns + 1;
        indices.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return geometry;
  }

  function makeStem(material, x, topY, z, groupPivotY) {
    const base = new THREE.Vector3(x * 0.06, -1.22 - groupPivotY, z * 0.06);
    const opening = new THREE.Vector3(x * 0.34, 0.5 - groupPivotY, z * 0.34);
    const bloom = new THREE.Vector3(x, topY, z);
    const stem = new THREE.Group();
    stem.add(makeStemSegment(material, base, opening, 0.028, 0.018));
    stem.add(makeStemSegment(material, opening, bloom, 0.018, 0.014));
    return stem;
  }

  function makeStemSegment(material, start, end, radiusStart, radiusEnd) {
    const direction = new THREE.Vector3().subVectors(end, start);
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(radiusEnd, radiusStart, direction.length(), 7),
      material
    );
    mesh.position.copy(start).add(end).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
    return mesh;
  }

  function addLeaves(parent, material, x, y, z, seed) {
    [-1, 1].forEach(function (side, index) {
      const length = 0.48 + ((seed + index) % 3) * 0.06;
      const leaf = new THREE.Mesh(createLeafGeometry(length, 0.15), material);
      leaf.position.set(x * 0.82 + side * 0.05, y - index * 0.16, z * 0.82);
      leaf.rotation.y = side * (0.65 + seed * 0.06);
      leaf.rotation.z = side * (0.52 + index * 0.1);
      parent.add(leaf);
    });
  }

  function createLeafGeometry(length, width) {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.quadraticCurveTo(width * 0.74, length * 0.33, 0, length);
    shape.quadraticCurveTo(-width * 0.76, length * 0.48, 0, 0);
    const geometry = new THREE.ShapeGeometry(shape, 12);
    const positions = geometry.attributes.position;
    for (let i = 0; i < positions.count; i += 1) {
      const y = positions.getY(i);
      positions.setZ(i, Math.sin((y / length) * Math.PI) * 0.045);
    }
    geometry.computeVertexNormals();
    return geometry;
  }

  function createPaper() {
    const points = [
      new THREE.Vector2(0.11, -1.52),
      new THREE.Vector2(0.18, -1.26),
      new THREE.Vector2(0.36, -0.78),
      new THREE.Vector2(0.6, -0.15),
      new THREE.Vector2(0.93, 0.44),
      new THREE.Vector2(1.05, 0.55)
    ];
    const paperGeometry = new THREE.LatheGeometry(points, 56);
    paperMesh = new THREE.Mesh(
      paperGeometry,
      new THREE.MeshStandardMaterial({ color: 0xd9c3a3, roughness: 0.78, metalness: 0.015, side: THREE.DoubleSide })
    );
    paperMesh.castShadow = true;
    paperMesh.receiveShadow = true;
    paperBasePositions = paperGeometry.attributes.position.array.slice();
    paperRadialOffsets = new Float32Array(paperGeometry.attributes.position.count);
    paperRadialVelocities = new Float32Array(paperGeometry.attributes.position.count);
    wrappingGroup.add(paperMesh);

    const innerTissue = new THREE.Mesh(
      new THREE.ConeGeometry(0.82, 0.62, 44, 1, true),
      new THREE.MeshStandardMaterial({ color: 0xf0dfc7, roughness: 0.88, side: THREE.DoubleSide })
    );
    innerTissue.position.set(0, 0.22, -0.02);
    innerTissue.rotation.x = Math.PI;
    wrappingGroup.add(innerTissue);

    const seam = new THREE.Mesh(
      new THREE.TorusGeometry(0.93, 0.012, 6, 72),
      new THREE.MeshStandardMaterial({ color: 0xcbb18f, roughness: 0.56 })
    );
    seam.rotation.x = Math.PI / 2;
    seam.position.y = 0.42;
    wrappingGroup.add(seam);

    const frontFold = new THREE.Mesh(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(-0.78, 0.32, 0.45),
        new THREE.Vector3(-0.27, -0.72, 0.45),
        new THREE.Vector3(0, -1.45, 0.1),
        new THREE.Vector3(0.77, 0.32, 0.45)
      ]),
      new THREE.LineBasicMaterial({ color: 0xf8ead4, transparent: true, opacity: 0.65 })
    );
    wrappingGroup.add(frontFold);
  }

  function createRibbon() {
    const gold = new THREE.MeshStandardMaterial({ color: 0xd5ad66, metalness: 0.72, roughness: 0.28 });
    const ribbonY = -0.53;
    const ribbonRadius = 0.45;
    const points = [];
    for (let i = 0; i <= 96; i += 1) {
      const angle = (i / 96) * Math.PI * 2;
      points.push(new THREE.Vector3(Math.cos(angle) * ribbonRadius, ribbonY, Math.sin(angle) * ribbonRadius));
    }
    const band = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 96, 0.047, 8, true), gold);
    band.castShadow = true;
    wrappingGroup.add(band);

    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.105, 18, 12), gold);
    knot.position.set(0.24, ribbonY + 0.04, 0.4);
    knot.scale.set(1.15, 0.72, 0.72);
    wrappingGroup.add(knot);
    addBowLoop(gold, 0.24, ribbonY + 0.1, 0.37, -1);
    addBowLoop(gold, 0.24, ribbonY + 0.1, 0.37, 1);
    addRibbonTail(gold, 0.2, ribbonY - 0.04, 0.42, -1);
    addRibbonTail(gold, 0.29, ribbonY - 0.04, 0.42, 1);
  }

  function addBowLoop(material, x, y, z, side) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(x, y, z),
      new THREE.Vector3(x + side * 0.19, y + 0.19, z + 0.02),
      new THREE.Vector3(x + side * 0.42, y + 0.15, z),
      new THREE.Vector3(x + side * 0.45, y + 0.03, z + 0.02),
      new THREE.Vector3(x + side * 0.19, y - 0.01, z + 0.03),
      new THREE.Vector3(x, y, z)
    ]);
    const loop = new THREE.Mesh(new THREE.TubeGeometry(curve, 32, 0.032, 8, false), material);
    wrappingGroup.add(loop);
  }

  function addRibbonTail(material, x, y, z, side) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(x, y, z),
      new THREE.Vector3(x + side * 0.1, y - 0.15, z + 0.02),
      new THREE.Vector3(x + side * 0.16, y - 0.38, z + 0.01),
      new THREE.Vector3(x + side * 0.08, y - 0.46, z)
    ]);
    wrappingGroup.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.026, 7, false), material));
  }

  function createTagTexture() {
    const tagCanvas = document.createElement("canvas");
    tagCanvas.width = 256;
    tagCanvas.height = 320;
    const context = tagCanvas.getContext("2d");
    context.fillStyle = "#f4e8d5";
    context.fillRect(0, 0, 256, 320);
    context.strokeStyle = "#c5a674";
    context.lineWidth = 3;
    context.strokeRect(10, 10, 236, 300);
    context.strokeStyle = "rgba(181, 145, 104, .32)";
    context.lineWidth = 1;
    context.strokeRect(17, 17, 222, 286);
    context.beginPath();
    context.arc(128, 35, 6, 0, Math.PI * 2);
    context.strokeStyle = "#b28c5f";
    context.lineWidth = 2;
    context.stroke();
    context.fillStyle = "#984e5e";
    context.textAlign = "center";
    context.direction = "rtl";
    context.font = "600 43px 'Noto Naskh Arabic', Tahoma, serif";
    context.fillText("إليكِ", 128, 175);
    context.fillStyle = "#b88f6d";
    context.font = "22px Georgia, serif";
    context.fillText("بكل حب", 128, 222);
    context.fillStyle = "#bd7781";
    context.font = "20px Georgia, serif";
    context.fillText("♥", 128, 267);
    const texture = new THREE.CanvasTexture(tagCanvas);
    texture.encoding = THREE.sRGBEncoding;
    return texture;
  }

  function createTag() {
    const tagGroup = new THREE.Group();
    tagGroup.position.set(0.57, -0.48, 0.45);
    tagGroup.rotation.z = -0.13;
    tagGroup.rotation.y = -0.1;
    const tag = new THREE.Mesh(
      new THREE.PlaneGeometry(0.36, 0.45),
      new THREE.MeshStandardMaterial({ map: createTagTexture(), roughness: 0.82, side: THREE.DoubleSide })
    );
    tag.castShadow = true;
    tag.userData.isLetterTag = true;
    tagMesh = tag;
    tagGroup.add(tag);

    const eyelet = new THREE.Mesh(
      new THREE.TorusGeometry(0.027, 0.006, 6, 18),
      new THREE.MeshStandardMaterial({ color: 0xcaa661, metalness: 0.7, roughness: 0.32 })
    );
    eyelet.position.set(0, 0.19, 0.009);
    tagGroup.add(eyelet);

    const string = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.06, 0.47, 0.02),
        new THREE.Vector3(-0.06, 0.38, 0.08),
        new THREE.Vector3(0.04, 0.31, 0.06),
        new THREE.Vector3(0.01, 0.2, 0.02)
      ]), 24, 0.008, 6, false),
      new THREE.MeshStandardMaterial({ color: 0xb69b77, roughness: 0.7 })
    );
    tagGroup.add(string);
    wrappingGroup.add(tagGroup);
  }

  function createGroundGlow() {
    const halo = new THREE.Mesh(
      new THREE.CircleGeometry(1.1, 48),
      new THREE.MeshBasicMaterial({ color: 0xd184a9, transparent: true, opacity: 0.09, depthWrite: false })
    );
    halo.rotation.x = -Math.PI / 2;
    halo.scale.set(1.35, 0.72, 1);
    halo.position.set(0, -1.52, 0);
    bouquet.add(halo);
  }

  function createButterflies() {
    const colors = [0xf8d4b8, 0xf0a9c1, 0xe7c991, 0xd6b4ed];
    for (let i = 0; i < 4; i += 1) {
      const butterfly = new THREE.Group();
      const color = colors[i];
      const wingMaterial = new THREE.MeshStandardMaterial({
        color: color,
        emissive: color,
        emissiveIntensity: 0.25,
        roughness: 0.48,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9
      });
      const bodyMaterial = new THREE.MeshStandardMaterial({ color: 0x5b3b50, roughness: 0.6 });
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.15, 8), bodyMaterial);
      body.rotation.x = Math.PI / 2;
      butterfly.add(body);
      const wingShape = new THREE.Shape();
      wingShape.moveTo(0, 0);
      wingShape.bezierCurveTo(-0.025, 0.09, -0.09, 0.19, -0.21, 0.16);
      wingShape.bezierCurveTo(-0.31, 0.135, -0.28, 0.035, -0.17, 0.005);
      wingShape.bezierCurveTo(-0.27, -0.045, -0.2, -0.17, -0.095, -0.125);
      wingShape.bezierCurveTo(-0.04, -0.1, -0.02, -0.04, 0, 0);
      const wingGeometry = new THREE.ShapeGeometry(wingShape, 16);
      const leftPivot = new THREE.Group();
      const rightPivot = new THREE.Group();
      leftPivot.position.x = -0.012;
      rightPivot.position.x = 0.012;
      const leftWing = new THREE.Mesh(wingGeometry, wingMaterial);
      const rightWing = new THREE.Mesh(wingGeometry, wingMaterial);
      leftWing.position.x = -0.012;
      rightWing.position.x = 0.012;
      rightWing.scale.x = -1;
      leftWing.rotation.y = -0.15;
      rightWing.rotation.y = 0.15;
      leftPivot.add(leftWing);
      rightPivot.add(rightWing);
      butterfly.add(leftPivot, rightPivot);
      butterfly.userData.left = leftPivot;
      butterfly.userData.right = rightPivot;
      butterfly.userData.phase = i * 1.7;
      butterfly.userData.radius = 1.25 + i * 0.16;
      butterflies.push(butterfly);
      scene.add(butterfly);
    }
  }

  function createSparkles() {
    const count = 140;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const colorA = new THREE.Color(0xffdcae);
    const colorB = new THREE.Color(0xf1b8dd);
    for (let i = 0; i < count; i += 1) {
      positions[i * 3] = (Math.random() - 0.5) * 5.4;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 5.2;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 2.8;
      const color = colorA.clone().lerp(colorB, Math.random());
      colors[i * 3] = color.r;
      colors[i * 3 + 1] = color.g;
      colors[i * 3 + 2] = color.b;
      floaters.push({
        index: i,
        y: positions[i * 3 + 1],
        x: positions[i * 3],
        speed: 0.08 + Math.random() * 0.22,
        phase: Math.random() * Math.PI * 2
      });
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    const points = new THREE.Points(
      geometry,
      new THREE.PointsMaterial({ size: 0.027, vertexColors: true, transparent: true, opacity: 0.75, sizeAttenuation: true, depthWrite: false })
    );
    scene.add(points);
    scene.userData.sparkles = points;
  }

  function resize() {
    if (!renderer || !camera) return;
    const width = Math.max(1, sceneWrap.clientWidth);
    const height = Math.max(1, sceneWrap.clientHeight);
    renderer.setSize(width, height, false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7));
    camera.aspect = width / height;
    camera.fov = width < 600 ? 39 : 33;
    camera.updateProjectionMatrix();
    baseBouquetY = width < 761 ? -0.2 : 0;
    if (bouquet) bouquet.position.y = baseBouquetY;
  }

  function animate() {
    requestAnimationFrame(animate);
    const delta = Math.min(0.045, (animate.lastTime ? (performance.now() - animate.lastTime) / 1000 : 0.016));
    animate.lastTime = performance.now();
    time += delta;
    rotationVelocity.x = THREE.MathUtils.clamp(
      (rotationVelocity.x + (targetRotation.x - viewRotation.x) * 70 * delta) * Math.exp(-13 * delta),
      -5,
      5
    );
    rotationVelocity.y = THREE.MathUtils.clamp(
      (rotationVelocity.y + (targetRotation.y - viewRotation.y) * 70 * delta) * Math.exp(-13 * delta),
      -5,
      5
    );
    viewRotation.x += rotationVelocity.x * delta;
    viewRotation.y += rotationVelocity.y * delta;
    cameraZ += (targetCameraZ - cameraZ) * 0.1;
    const angularVelocityX = (viewRotation.x - previousViewRotation.x) / delta;
    const angularVelocityY = (viewRotation.y - previousViewRotation.y) / delta;
    updatePaperResponse(angularVelocityX, angularVelocityY, delta);
    previousViewRotation.x = viewRotation.x;
    previousViewRotation.y = viewRotation.y;
    bouquet.rotation.x = viewRotation.x;
    bouquet.rotation.y = viewRotation.y;
    bouquet.position.y = baseBouquetY + Math.sin(time * 1.15) * 0.035 * celebrationIntensity.value;
    camera.position.z = cameraZ;
    camera.lookAt(0, 0.28, 0);
    updateFireworkBursts(delta);
    updateCelebrationSprites();

    butterflies.forEach(function (butterfly, i) {
      const phase = time * (0.54 + i * 0.08) + butterfly.userData.phase;
      const radius = butterfly.userData.radius;
      butterfly.position.set(
        Math.sin(phase) * radius,
        1.05 + Math.sin(phase * 1.5 + i) * 0.85,
        Math.cos(phase * 0.8) * 0.8
      );
      butterfly.rotation.y = Math.cos(phase) * 0.65;
      butterfly.rotation.z = Math.sin(phase * 1.2) * 0.15;
      butterfly.userData.left.rotation.y = Math.sin(time * 11 + i) * 0.82;
      butterfly.userData.right.rotation.y = -Math.sin(time * 11 + i) * 0.82;
    });

    const sparklePositions = scene.userData.sparkles.geometry.attributes.position;
    floaters.forEach(function (floater) {
      const index = floater.index;
      const y = ((floater.y + time * floater.speed + 2.9) % 5.8) - 2.9;
      sparklePositions.setY(index, y);
      sparklePositions.setX(index, floater.x + Math.sin(time * 0.45 + floater.phase) * 0.035);
    });
    sparklePositions.needsUpdate = true;
    renderer.render(scene, camera);
  }

  function updatePaperResponse(angularVelocityX, angularVelocityY, delta) {
    if (!paperMesh) return;
    const positions = paperMesh.geometry.attributes.position;
    const damping = Math.exp(-7 * delta);
    const safeVelocityX = THREE.MathUtils.clamp(angularVelocityX, -3, 3);
    const safeVelocityY = THREE.MathUtils.clamp(angularVelocityY, -3, 3);

    for (let i = 0; i < positions.count; i += 1) {
      const offset = i * 3;
      const baseX = paperBasePositions[offset];
      const baseY = paperBasePositions[offset + 1];
      const baseZ = paperBasePositions[offset + 2];
      const heightWeight = THREE.MathUtils.clamp((baseY + 1.52) / 2.07, 0, 1);
      const angle = Math.atan2(baseZ, baseX);
      const motion = safeVelocityY * Math.cos(angle) + safeVelocityX * Math.sin(angle);
      const target = THREE.MathUtils.clamp(motion * 0.009 * heightWeight, -0.025, 0.025);
      const acceleration = (target - paperRadialOffsets[i]) * 28;
      paperRadialVelocities[i] = (paperRadialVelocities[i] + acceleration * delta) * damping;
      paperRadialOffsets[i] = THREE.MathUtils.clamp(
        paperRadialOffsets[i] + paperRadialVelocities[i] * delta,
        -0.03,
        0.03
      );
      positions.setXYZ(
        i,
        baseX + Math.cos(angle) * paperRadialOffsets[i],
        baseY,
        baseZ + Math.sin(angle) * paperRadialOffsets[i]
      );
    }

    positions.needsUpdate = true;
    paperMesh.geometry.computeVertexNormals();
  }

  function bindControls() {
    sceneWrap.addEventListener("pointerdown", onPointerDown);
    sceneWrap.addEventListener("pointermove", onPointerMove);
    sceneWrap.addEventListener("pointerup", onPointerUp);
    sceneWrap.addEventListener("pointercancel", onPointerUp);
    sceneWrap.addEventListener("wheel", function (event) {
      event.preventDefault();
      zoom(event.deltaY > 0 ? 0.38 : -0.38);
    }, { passive: false });

    document.getElementById("zoom-in").addEventListener("click", function () { zoom(-0.55); });
    document.getElementById("zoom-out").addEventListener("click", function () { zoom(0.55); });
    document.getElementById("reset-view").addEventListener("click", function () {
      targetRotation.x = -0.05;
      targetRotation.y = -0.22;
      rotationVelocity.x = 0;
      rotationVelocity.y = 0;
      targetCameraZ = window.innerWidth < 761 ? 10 : 8.6;
      if (window.gsap && !reducedMotion) {
        gsap.fromTo(bouquet.rotation, { z: bouquet.rotation.z - 0.04 }, { z: 0, duration: 0.55, ease: "power2.out" });
      }
    });
    openLetterButton.addEventListener("click", openLetter);
    window.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && overlay.classList.contains("is-open")) closeLetter();
      if (event.key === "+" || event.key === "=") zoom(-0.45);
      if (event.key === "-") zoom(0.45);
    });
  }

  function onPointerDown(event) {
    sceneWrap.setPointerCapture(event.pointerId);
    activePointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (activePointers.size === 1) {
      pointerDown = {
        x: event.clientX,
        y: event.clientY,
        lastX: event.clientX,
        lastY: event.clientY,
        lastTime: performance.now(),
        velocityX: 0,
        velocityY: 0,
        rotationX: targetRotation.x,
        rotationY: targetRotation.y,
        moved: false
      };
      sceneWrap.classList.add("is-dragging");
    } else if (activePointers.size === 2) {
      const points = Array.from(activePointers.values());
      pinchDistance = distance(points[0], points[1]);
    }
  }

  function onPointerMove(event) {
    if (!activePointers.has(event.pointerId)) return;
    activePointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (activePointers.size === 2) {
      const points = Array.from(activePointers.values());
      const nextDistance = distance(points[0], points[1]);
      if (pinchDistance > 0) zoom((pinchDistance - nextDistance) * 0.012);
      pinchDistance = nextDistance;
      return;
    }
    if (!pointerDown) return;
    const dx = event.clientX - pointerDown.x;
    const dy = event.clientY - pointerDown.y;
    const now = performance.now();
    const elapsed = Math.max(0.008, (now - pointerDown.lastTime) / 1000);
    pointerDown.velocityY = ((event.clientX - pointerDown.lastX) / elapsed) * 0.008;
    pointerDown.velocityX = ((event.clientY - pointerDown.lastY) / elapsed) * 0.005;
    pointerDown.lastX = event.clientX;
    pointerDown.lastY = event.clientY;
    pointerDown.lastTime = now;
    if (Math.abs(dx) + Math.abs(dy) > 5) pointerDown.moved = true;
    targetRotation.y = pointerDown.rotationY + dx * 0.008;
    targetRotation.x = THREE.MathUtils.clamp(pointerDown.rotationX + dy * 0.005, -0.5, 0.45);
  }

  function onPointerUp(event) {
    if (!activePointers.has(event.pointerId)) return;
    activePointers.delete(event.pointerId);
    if (activePointers.size === 0) {
      sceneWrap.classList.remove("is-dragging");
      if (pointerDown && pointerDown.moved) {
        targetRotation.y += THREE.MathUtils.clamp((pointerDown.velocityY || 0) * 0.12, -0.45, 0.45);
        targetRotation.x = THREE.MathUtils.clamp(
          targetRotation.x + THREE.MathUtils.clamp((pointerDown.velocityX || 0) * 0.12, -0.22, 0.22),
          -0.5,
          0.45
        );
      } else if (pointerDown && !pickTag(event)) {
        celebrateBouquet();
      }
      pointerDown = null;
      pinchDistance = 0;
    } else if (activePointers.size === 1) {
      const remaining = Array.from(activePointers.values())[0];
      pointerDown = {
        x: remaining.x,
        y: remaining.y,
        lastX: remaining.x,
        lastY: remaining.y,
        lastTime: performance.now(),
        rotationX: targetRotation.x,
        rotationY: targetRotation.y,
        moved: true
      };
    }
  }

  function distance(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  function pickTag(event) {
    const rect = canvas.getBoundingClientRect();
    pointerNdc.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
    raycaster.setFromCamera(pointerNdc, camera);
    const hit = raycaster.intersectObject(tagMesh, false)[0];
    if (hit) openLetter();
    return Boolean(hit);
  }

  function celebrateBouquet() {
    if (reducedMotion) return;
    gsap.timeline()
      .to(bouquet.scale, { x: 1.03, y: 1.03, z: 1.03, duration: 0.28, ease: "back.out(2)" })
      .to(bouquet.scale, { x: 0.94, y: 0.94, z: 0.94, duration: 0.65, ease: "elastic.out(1, 0.45)" });
    targetRotation.y += 0.18;
    gsap.fromTo(bouquet.rotation, { z: bouquet.rotation.z - 0.06 }, {
      z: 0,
      duration: 0.85,
      ease: "elastic.out(1, 0.5)"
    });
    gsap.fromTo(scene.userData.sparkles.material, { opacity: 0.75, size: 0.065 }, {
      opacity: 0.95,
      size: 0.027,
      duration: 1,
      ease: "sine.out"
    });
  }

  function zoom(amount) {
    targetCameraZ = THREE.MathUtils.clamp(targetCameraZ + amount, 5.35, 10.8);
  }

  function bindLetter() {
    overlay.querySelectorAll("[data-close-letter]").forEach(function (element) {
      element.addEventListener("click", closeLetter);
    });
  }

  function openLetter() {
    if (overlay.classList.contains("is-open")) return;
    overlay.classList.add("is-open");
    overlay.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    letterBody.textContent = "";
    gsap.to(overlay, { opacity: 1, duration: 0.42, ease: "power2.out" });
    gsap.to(backdrop, { opacity: 1, duration: 0.45, ease: "power2.out" });
    gsap.to(letterCard, { opacity: 1, y: 0, scale: 1, duration: 0.65, delay: 0.08, ease: "power3.out" });
    if (letterTween) letterTween.kill();
    const progress = { value: 0 };
    letterTween = gsap.to(progress, {
      value: letterText.length,
      duration: reducedMotion ? 0.01 : 8.5,
      delay: 0.65,
      ease: "none",
      onUpdate: function () {
        letterBody.textContent = letterText.slice(0, Math.floor(progress.value));
      }
    });
    launchHearts();
    window.setTimeout(function () { overlay.querySelector(".letter-close").focus(); }, 120);
  }

  function closeLetter() {
    if (!overlay.classList.contains("is-open")) return;
    if (letterTween) letterTween.kill();
    gsap.to(letterCard, { opacity: 0, y: 18, scale: 0.98, duration: 0.25, ease: "power2.in" });
    gsap.to(backdrop, { opacity: 0, duration: 0.28, ease: "power2.in" });
    gsap.to(overlay, {
      opacity: 0,
      duration: 0.32,
      delay: 0.05,
      onComplete: function () {
        overlay.classList.remove("is-open");
        overlay.setAttribute("aria-hidden", "true");
        document.body.style.overflow = "";
        heartLayer.replaceChildren();
        openLetterButton.focus();
      }
    });
  }

  function bindNewYearExperience() {
    document.getElementById("new-year-launch-label").textContent = newYearConfig.launchLabel;
    document.getElementById("countdown-label").textContent = newYearConfig.countdownLabel;
    document.getElementById("new-year-teaser").setAttribute("aria-label", newYearConfig.countdownAriaLabel);
    document.getElementById("new-year-countdown").setAttribute("aria-label", newYearConfig.countdownAriaLabel);
    document.querySelectorAll("[data-countdown-label]").forEach(function (element) {
      const unitIndex = newYearConfig.countdownLongUnits.indexOf(element.dataset.countdownLabel);
      element.textContent = element.closest(".countdown-teaser")
        ? newYearConfig.countdownShortUnits[unitIndex]
        : newYearConfig.countdownLongUnits[unitIndex];
    });
    document.getElementById("new-year-kicker").textContent = newYearConfig.kicker;
    document.getElementById("new-year-heading").textContent = newYearConfig.heading;
    document.getElementById("new-year-intro").textContent = newYearConfig.intro;
    document.getElementById("wishes-heading").textContent = newYearConfig.wishHeading;
    document.getElementById("wishes-kicker").textContent = newYearConfig.wishesKicker;
    document.getElementById("gift-kicker").textContent = newYearConfig.giftKicker;
    document.getElementById("gift-envelope-label").textContent = newYearConfig.giftLabel;
    giftEnvelope.setAttribute("aria-label", newYearConfig.giftButtonAriaLabel);

    document.getElementById("new-year-launch").addEventListener("click", openNewYear);
    newYearOverlay.querySelectorAll("[data-close-new-year]").forEach(function (element) {
      element.addEventListener("click", closeNewYear);
    });
    document.getElementById("wish-previous").addEventListener("click", function () { showWish(wishIndex - 1); });
    document.getElementById("wish-next").addEventListener("click", function () { showWish(wishIndex + 1); });
    giftEnvelope.addEventListener("click", openGiftEnvelope);
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && newYearOverlay.classList.contains("is-open")) closeNewYear();
    });

    showWish(0, false);
    updateNewYearCountdown();
    window.setInterval(updateNewYearCountdown, 1000);
  }

  function getNewYearTimestamp(year, timeZone) {
    const localMidnightAsUtc = Date.UTC(year, 0, 1, 0, 0, 0);
    const formattedParts = new Intl.DateTimeFormat("en-US", {
      timeZone: timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23"
    }).formatToParts(new Date(localMidnightAsUtc));
    const parts = {};
    formattedParts.forEach(function (part) {
      if (part.type !== "literal") parts[part.type] = Number(part.value);
    });
    const zonedTimeAsUtc = Date.UTC(
      parts.year,
      parts.month - 1,
      parts.day,
      parts.hour,
      parts.minute,
      parts.second
    );
    return localMidnightAsUtc - (zonedTimeAsUtc - localMidnightAsUtc);
  }

  function updateNewYearCountdown() {
    const remaining = Math.max(0, newYearTimestamp - Date.now());
    const values = {
      days: Math.floor(remaining / 86400000),
      hours: Math.floor((remaining % 86400000) / 3600000),
      minutes: Math.floor((remaining % 3600000) / 60000),
      seconds: Math.floor((remaining % 60000) / 1000)
    };

    Object.keys(values).forEach(function (unit) {
      const value = String(values[unit]).padStart(2, "0");
      document.querySelectorAll('[data-countdown-unit="' + unit + '"]').forEach(function (element) {
        element.textContent = value;
      });
    });

    if (remaining === 0 && !celebrationTriggered) startMidnightCelebration();
  }

  function openNewYear() {
    if (newYearOverlay.classList.contains("is-open")) return;
    newYearOverlay.classList.add("is-open");
    newYearOverlay.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    updateNewYearCountdown();
    showWish(wishIndex, false);
    gsap.to(newYearOverlay, { opacity: 1, duration: reducedMotion ? 0.01 : 0.38, ease: "power2.out" });
    gsap.to(newYearOverlay.querySelector(".new-year-backdrop"), {
      opacity: 1,
      duration: reducedMotion ? 0.01 : 0.4,
      ease: "power2.out"
    });
    gsap.to(newYearOverlay.querySelector(".new-year-card"), {
      opacity: 1,
      y: 0,
      scale: 1,
      duration: reducedMotion ? 0.01 : 0.55,
      ease: "power3.out"
    });
    wishInterval = window.setInterval(function () { showWish(wishIndex + 1); }, 4800);
    window.setTimeout(function () { newYearOverlay.querySelector(".new-year-close").focus(); }, 120);
  }

  function closeNewYear() {
    if (!newYearOverlay.classList.contains("is-open")) return;
    if (wishInterval) window.clearInterval(wishInterval);
    wishInterval = 0;
    if (giftLetterTween) giftLetterTween.kill();
    giftEnvelope.classList.remove("is-open");
    giftEnvelope.setAttribute("aria-expanded", "false");
    giftLetterText.replaceChildren();
    giftLetterParticles.replaceChildren();
    gsap.to(newYearOverlay.querySelector(".new-year-card"), {
      opacity: 0,
      y: 14,
      scale: 0.985,
      duration: reducedMotion ? 0.01 : 0.24,
      ease: "power2.in"
    });
    gsap.to(newYearOverlay.querySelector(".new-year-backdrop"), {
      opacity: 0,
      duration: reducedMotion ? 0.01 : 0.28,
      ease: "power2.in"
    });
    gsap.to(newYearOverlay, {
      opacity: 0,
      duration: reducedMotion ? 0.01 : 0.3,
      delay: reducedMotion ? 0 : 0.04,
      onComplete: function () {
        newYearOverlay.classList.remove("is-open");
        newYearOverlay.setAttribute("aria-hidden", "true");
        document.body.style.overflow = "";
        document.getElementById("new-year-launch").focus();
      }
    });
  }

  function showWish(index, animate) {
    const wishes = newYearConfig.wishes;
    wishIndex = (index + wishes.length) % wishes.length;
    const wish = document.getElementById("wish-current");
    const counter = document.getElementById("wish-counter");
    if (animate !== false && !reducedMotion) {
      gsap.to(wish, {
        opacity: 0,
        y: 5,
        duration: 0.18,
        onComplete: function () {
          wish.textContent = wishes[wishIndex];
          counter.textContent = (wishIndex + 1) + " / " + wishes.length;
          gsap.fromTo(wish, { opacity: 0, y: -5 }, { opacity: 1, y: 0, duration: 0.32, ease: "power2.out" });
        }
      });
    } else {
      wish.textContent = wishes[wishIndex];
      counter.textContent = (wishIndex + 1) + " / " + wishes.length;
      gsap.set(wish, { opacity: 1, y: 0 });
    }
  }

  function openGiftEnvelope() {
    if (giftEnvelope.classList.contains("is-open")) return;
    giftEnvelope.classList.add("is-open");
    giftEnvelope.setAttribute("aria-expanded", "true");
    giftLetterText.replaceChildren();
    giftLetterParticles.replaceChildren();
    const paragraphs = newYearConfig.letterParagraphs.map(function (text, index) {
      const paragraph = document.createElement("span");
      paragraph.className = "gift-letter-paragraph" + (index === 0 ? " is-salutation" : "");
      paragraph.setAttribute("role", "paragraph");
      paragraph.setAttribute("dir", "rtl");
      paragraph.setAttribute("lang", "ar");
      const paragraphContent = text === newYearConfig.letterEmphasis
        ? document.createElement("strong")
        : paragraph;
      appendRecipientHighlight(paragraphContent, text);
      if (paragraphContent !== paragraph) paragraph.appendChild(paragraphContent);
      giftLetterText.appendChild(paragraph);
      return paragraph;
    });
    launchGiftLetterParticles();
    if (reducedMotion) {
      gsap.set(paragraphs, { opacity: 1, y: 0 });
      return;
    }
    giftLetterTween = gsap.to(paragraphs, {
      opacity: 1,
      y: 0,
      duration: 0.42,
      delay: 0.48,
      stagger: 0.38,
      ease: "power2.out"
    });
  }

  function appendRecipientHighlight(container, text) {
    const recipient = newYearConfig.recipientArabic;
    let start = 0;
    let match = text.indexOf(recipient);
    while (match !== -1) {
      container.appendChild(document.createTextNode(text.slice(start, match)));
      const name = document.createElement("span");
      name.className = "gift-letter-recipient";
      name.textContent = recipient;
      container.appendChild(name);
      start = match + recipient.length;
      match = text.indexOf(recipient, start);
    }
    container.appendChild(document.createTextNode(text.slice(start)));
  }

  function launchGiftLetterParticles() {
    if (reducedMotion) return;
    const particles = ["❀", "♥", "✿", "♡", "❀", "♥", "✿", "♡"];
    particles.forEach(function (symbol, index) {
      const particle = document.createElement("span");
      particle.className = symbol === "♥" || symbol === "♡"
        ? "gift-letter-particle is-heart"
        : "gift-letter-particle is-petal";
      particle.textContent = symbol;
      particle.style.left = (7 + Math.random() * 86) + "%";
      giftLetterParticles.appendChild(particle);
      gsap.to(particle, {
        y: -(150 + Math.random() * 210),
        x: (Math.random() - 0.5) * 55,
        opacity: 0,
        rotation: (Math.random() - 0.5) * 100,
        duration: 4.2 + Math.random() * 2,
        delay: index * 0.34,
        ease: "sine.out",
        onComplete: function () { particle.remove(); }
      });
    });
  }

  function startMidnightCelebration() {
    celebrationTriggered = true;
    const message = document.getElementById("midnight-message");
    message.textContent = newYearConfig.greeting;
    message.classList.add("is-visible");
    document.getElementById("new-year-greeting").textContent = newYearConfig.greeting;
    gsap.to(celebrationIntensity, { value: 1, duration: reducedMotion ? 0.01 : 1.4, ease: "sine.out" });
    if (scene.userData.sparkles) {
      gsap.to(scene.userData.sparkles.material, {
        opacity: 0.96,
        size: 0.045,
        duration: reducedMotion ? 0.01 : 1.1,
        ease: "sine.out"
      });
    }
    createCelebrationSprites();
    if (!reducedMotion) {
      [0, 650, 1450, 2350].forEach(function (delay) {
        window.setTimeout(createFireworkBurst, delay);
      });
    } else {
      createFireworkBurst();
    }
    launchNewYearHearts();
    window.setTimeout(function () {
      gsap.to(message, { opacity: 0, duration: 1.1, delay: 0.2 });
    }, 11000);
  }

  function createCelebrationSprites() {
    if (celebrationSprites.length) return;
    const textures = {
      star: createSymbolTexture("✦", "#ffe4a0"),
      heart: createSymbolTexture("♥", "#f0b5c3"),
      glow: createGlowTexture()
    };
    for (let i = 0; i < 20; i += 1) {
      const angle = (i / 20) * Math.PI * 2;
      const kind = i % 5 === 4 ? "heart" : "star";
      const material = new THREE.SpriteMaterial({
        map: textures[kind],
        color: 0xffffff,
        transparent: true,
        opacity: kind === "star" ? 0.16 : 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      });
      const sprite = new THREE.Sprite(material);
      const radius = 1.15 + (i % 4) * 0.11;
      sprite.position.set(
        Math.cos(angle) * radius,
        1.05 + Math.sin(i * 1.8) * 0.58,
        Math.sin(angle) * 0.72
      );
      sprite.scale.setScalar(0.1 + (i % 3) * 0.025);
      sprite.userData.baseY = sprite.position.y;
      sprite.userData.phase = i * 0.7;
      sprite.userData.kind = kind;
      bouquet.add(sprite);
      celebrationSprites.push(sprite);
    }

    for (let i = 0; i < 12; i += 1) {
      const angle = (i / 12) * Math.PI * 2 + 0.35;
      const radius = 0.2 + (i % 3) * 0.12;
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
        map: textures.glow,
        color: i % 3 === 0 ? 0xffd98c : 0xffe6c1,
        transparent: true,
        opacity: 0.2,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      }));
      sprite.position.set(
        Math.cos(angle) * radius,
        1.52 + Math.sin(i * 1.9) * 0.32,
        Math.sin(angle) * radius * 0.72
      );
      sprite.scale.set(0.12, 0.12, 1);
      sprite.userData.baseY = sprite.position.y;
      sprite.userData.phase = i * 0.9;
      sprite.userData.kind = "glow";
      bouquet.add(sprite);
      celebrationSprites.push(sprite);
    }
  }

  function createGlowTexture() {
    const textureCanvas = document.createElement("canvas");
    textureCanvas.width = 64;
    textureCanvas.height = 64;
    const context = textureCanvas.getContext("2d");
    const gradient = context.createRadialGradient(32, 32, 1, 32, 32, 31);
    gradient.addColorStop(0, "rgba(255, 247, 211, 0.95)");
    gradient.addColorStop(0.16, "rgba(255, 222, 150, 0.65)");
    gradient.addColorStop(0.48, "rgba(255, 193, 103, 0.17)");
    gradient.addColorStop(1, "rgba(255, 193, 103, 0)");
    context.fillStyle = gradient;
    context.fillRect(0, 0, 64, 64);
    const texture = new THREE.CanvasTexture(textureCanvas);
    texture.encoding = THREE.sRGBEncoding;
    return texture;
  }

  function createSymbolTexture(symbol, color) {
    const textureCanvas = document.createElement("canvas");
    textureCanvas.width = 96;
    textureCanvas.height = 96;
    const context = textureCanvas.getContext("2d");
    context.font = "64px Georgia, serif";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.shadowColor = color;
    context.shadowBlur = 20;
    context.fillStyle = color;
    context.fillText(symbol, 48, 50);
    const texture = new THREE.CanvasTexture(textureCanvas);
    texture.encoding = THREE.sRGBEncoding;
    return texture;
  }

  function updateCelebrationSprites() {
    celebrationSprites.forEach(function (sprite) {
      sprite.position.y = sprite.userData.baseY + Math.sin(time * 1.4 + sprite.userData.phase) * 0.11;
      const baseOpacity = sprite.userData.kind === "star" ? 0.16 : sprite.userData.kind === "glow" ? 0.2 : 0;
      const celebrationOpacity = sprite.userData.kind === "glow" ? 0.3 : 0.8;
      sprite.material.opacity = baseOpacity + celebrationOpacity * celebrationIntensity.value;
    });
  }

  function createFireworkBurst() {
    const particleCount = 34;
    const origin = bouquet.localToWorld(new THREE.Vector3(
      (Math.random() - 0.5) * 1.5,
      1.15 + Math.random() * 0.7,
      (Math.random() - 0.5) * 0.55
    ));
    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);
    const velocities = new Float32Array(particleCount * 3);
    const gold = new THREE.Color(0xffd77e);
    const blush = new THREE.Color(0xf5bdc8);
    for (let i = 0; i < particleCount; i += 1) {
      positions[i * 3] = origin.x;
      positions[i * 3 + 1] = origin.y;
      positions[i * 3 + 2] = origin.z;
      const direction = new THREE.Vector3(
        Math.random() * 2 - 1,
        Math.random() * 2 - 1,
        Math.random() * 2 - 1
      ).normalize();
      const speed = 0.48 + Math.random() * 0.72;
      velocities[i * 3] = direction.x * speed;
      velocities[i * 3 + 1] = direction.y * speed;
      velocities[i * 3 + 2] = direction.z * speed;
      const color = gold.clone().lerp(blush, Math.random() * 0.36);
      colors[i * 3] = color.r;
      colors[i * 3 + 1] = color.g;
      colors[i * 3 + 2] = color.b;
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    const material = new THREE.PointsMaterial({
      size: 0.047,
      vertexColors: true,
      transparent: true,
      opacity: 0.98,
      sizeAttenuation: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const points = new THREE.Points(geometry, material);
    points.frustumCulled = false;
    scene.add(points);
    fireworkBursts.push({ points: points, velocities: velocities, age: 0, duration: 1.7 });
  }

  function updateFireworkBursts(delta) {
    for (let burstIndex = fireworkBursts.length - 1; burstIndex >= 0; burstIndex -= 1) {
      const burst = fireworkBursts[burstIndex];
      burst.age += delta;
      const position = burst.points.geometry.attributes.position;
      for (let i = 0; i < position.count; i += 1) {
        const offset = i * 3;
        burst.velocities[offset + 1] -= 0.72 * delta;
        position.setX(i, position.getX(i) + burst.velocities[offset] * delta);
        position.setY(i, position.getY(i) + burst.velocities[offset + 1] * delta);
        position.setZ(i, position.getZ(i) + burst.velocities[offset + 2] * delta);
      }
      position.needsUpdate = true;
      burst.points.material.opacity = Math.max(0, 1 - burst.age / burst.duration);
      if (burst.age >= burst.duration) {
        scene.remove(burst.points);
        burst.points.geometry.dispose();
        burst.points.material.dispose();
        fireworkBursts.splice(burstIndex, 1);
      }
    }
  }

  function launchNewYearHearts() {
    const layer = document.getElementById("new-year-hearts");
    layer.replaceChildren();
    if (reducedMotion || !newYearOverlay.classList.contains("is-open")) return;
    for (let i = 0; i < 14; i += 1) {
      const heart = document.createElement("span");
      heart.className = "new-year-heart";
      heart.textContent = i % 3 === 0 ? "✦" : "♥";
      heart.style.left = (6 + Math.random() * 88) + "%";
      heart.style.fontSize = (11 + Math.random() * 12) + "px";
      layer.appendChild(heart);
      gsap.to(heart, {
        y: -(window.innerHeight * (0.55 + Math.random() * 0.35)),
        x: (Math.random() - 0.5) * 80,
        opacity: 0,
        duration: 5 + Math.random() * 2,
        delay: Math.random() * 2,
        ease: "sine.out",
        onComplete: function () { heart.remove(); }
      });
    }
  }

  function launchHearts() {
    if (reducedMotion) return;
    heartLayer.replaceChildren();
    for (let i = 0; i < 18; i += 1) {
      const heart = document.createElement("span");
      heart.className = "heart-particle";
      heart.textContent = i % 4 === 0 ? "♡" : "♥";
      heart.style.left = (5 + Math.random() * 90) + "%";
      heart.style.fontSize = (12 + Math.random() * 15) + "px";
      heartLayer.appendChild(heart);
      gsap.to(heart, {
        y: -(window.innerHeight * (0.6 + Math.random() * 0.45)),
        x: (Math.random() - 0.5) * 100,
        rotation: (Math.random() - 0.5) * 80,
        opacity: 0,
        duration: 4 + Math.random() * 3,
        delay: Math.random() * 2.7,
        ease: "sine.out",
        onComplete: function () { heart.remove(); }
      });
    }
  }
}());
