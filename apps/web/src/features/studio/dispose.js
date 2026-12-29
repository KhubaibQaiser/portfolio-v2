export function disposeScene(scene) {
  const resources = new Set();
  scene.traverse((node) => {
    if (node.geometry) resources.add(node.geometry);
    if (node.material) {
      resources.add(node.material);
      if (node.material.map) resources.add(node.material.map);
    }
  });
  resources.forEach((r) => r.dispose());
}
