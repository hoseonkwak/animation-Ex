import React, { StrictMode, useEffect } from "react";
import { createRoot } from "react-dom/client";
import * as THREE from "three";
createRoot(document.getElementById("root")).render(React.createElement(StrictMode, null,
React.createElement(CheckerboardCylinders, null)));
function CheckerboardCylinders() {
  const tileAColor = 0xf1f2f4;
  const tileBColor = 0x0b0c0e;
  const cylinderSideColor = 0x3d71f5;
  const TILE_SIZE = 1;
  const ROWS = 13;
  const COLUMNS = 30;
  const VIEW_HEIGHT = 11;
  const FLAT_FOV = 0.5;
  const PERSPECTIVE_FOV = 50;
  const SPIN_MS = 2000;
  const HOLD_MS = 0;
  const SETTLE_MS = 0;
  const PHASE_MS = HOLD_MS + SPIN_MS + SETTLE_MS;
  const LOOP_MS = PHASE_MS * 2;
  useEffect(() => {
    const scene = new THREE.Scene();
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    document.body.appendChild(renderer.domElement);
    const camera = new THREE.PerspectiveCamera(FLAT_FOV, 1, 0.1, 5000);
    const setCameraFov = (fov) => {
      camera.fov = fov;
      const fovRadians = THREE.MathUtils.degToRad(fov);
      const distance = VIEW_HEIGHT / 2 / Math.tan(fovRadians / 2);
      camera.position.z = distance;
      camera.updateProjectionMatrix();
    };
    const radius = TILE_SIZE / 2;
    const tileGeometry = new THREE.CylinderGeometry(radius, radius, TILE_SIZE, 48, 1, false);
    const tileAMaterial = new THREE.MeshBasicMaterial({
      color: tileAColor
    });
    const tileBMaterial = new THREE.MeshBasicMaterial({
      color: tileBColor
    });
    const cylinderSideMaterial = new THREE.MeshBasicMaterial({
      color: cylinderSideColor
    });
    const tileABackground = new THREE.Color(tileAColor);
    const tileBBackground = new THREE.Color(tileBColor);
    const createField = (parity, tileMaterial) => {
      const positions = [];
      for (let row = 0; row < ROWS; row += 1) {
        for (let column = 0; column < COLUMNS; column += 1) {
          if ((row + column) % 2 !== parity)
          continue;
          const x = (column - (COLUMNS - 1) / 2) * TILE_SIZE;
          const y = ((ROWS - 1) / 2 - row) * TILE_SIZE;
          positions.push(new THREE.Vector3(x, y, 0));
        }
      }
      const mesh = new THREE.InstancedMesh(tileGeometry, [
      tileMaterial,
      cylinderSideMaterial,
      cylinderSideMaterial],
      positions.length);
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.frustumCulled = false;
      scene.add(mesh);
      return { mesh, positions };
    };
    const tileAField = createField(1, tileAMaterial);
    const tileBField = createField(0, tileBMaterial);
    const dummy = new THREE.Object3D();
    const setFieldRotation = (field, angle) => {
      dummy.rotation.set(angle, 0, 0);
      for (let index = 0; index < field.positions.length; index += 1) {
        dummy.position.copy(field.positions[index]);
        dummy.updateMatrix();
        field.mesh.setMatrixAt(index, dummy.matrix);
      }
      field.mesh.instanceMatrix.needsUpdate = true;
    };
    setFieldRotation(tileAField, 0);
    setFieldRotation(tileBField, 0);
    tileAField.mesh.visible = false;
    tileBField.mesh.visible = true;
    scene.background = tileABackground;
    const resize = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(width, height);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      setCameraFov(camera.fov);
    };
    window.addEventListener("resize", resize);
    setCameraFov(FLAT_FOV);
    resize();
    const startTime = performance.now();
    const render = (time) => {
      const elapsed = (time - startTime) % LOOP_MS;
      const phase = elapsed < PHASE_MS ? 0 : 1;
      const phaseTime = elapsed % PHASE_MS;
      const isFirstPhase = phase === 0;
      const activeField = isFirstPhase ? tileBField : tileAField;
      const inactiveField = isFirstPhase ? tileAField : tileBField;
      activeField.mesh.visible = true;
      inactiveField.mesh.visible = false;
      scene.background = isFirstPhase ? tileABackground : tileBBackground;
      let rotation;
      let fov = FLAT_FOV;
      if (phaseTime < HOLD_MS) {
        rotation = 0;
      } else
      if (phaseTime < HOLD_MS + SPIN_MS) {
        const rawProgress = (phaseTime - HOLD_MS) / SPIN_MS;
        const rotationProgress = rawProgress;
        const perspectiveProgress = Math.sin(Math.PI * rawProgress);
        const easedPerspective = perspectiveProgress;
        rotation = rotationProgress * -Math.PI;
        fov = THREE.MathUtils.lerp(FLAT_FOV, PERSPECTIVE_FOV, easedPerspective);
      } else
      {
        rotation = -Math.PI;
      }
      setCameraFov(fov);
      setFieldRotation(activeField, rotation);
      renderer.render(scene, camera);
    };
    renderer.setAnimationLoop(render);
    return () => {
      renderer.setAnimationLoop(null);
      window.removeEventListener("resize", resize);
      tileBField.mesh.removeFromParent();
      tileAField.mesh.removeFromParent();
      tileGeometry.dispose();
      cylinderSideMaterial.dispose();
      tileBMaterial.dispose();
      tileAMaterial.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);
  return null;
}