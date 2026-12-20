const test = require("node:test");
const assert = require("node:assert/strict");
let THREE, positions, height, makeLandscape;
const { transformSync } = require("esbuild");
const fs = require("node:fs");
const code = transformSync(fs.readFileSync("src/orchard.js", "utf8"), {
  format: "cjs",
}).code;
const bundle = {};
test.before(async () => {
  THREE = await import("three");
  new Function("module", "require", code)(bundle, () => THREE);
  ({ positions, height, makeLandscape } = bundle.exports);
});
test("Every page is stable and all trees are grounded and spaced apart", () => {
  for (let n = 1; n <= 16; n++) {
    const sites = positions(n);
    assert.deepEqual(positions(n), sites);
    assert.equal(sites.length, n);
    sites.forEach(([x, y, z], i) => {
      assert.equal(y, height(x, z));
      for (const [a, , c] of sites.slice(0, i))
        assert(Math.hypot(x - a, z - c) > 1.65);
    });
  }
});
test("Each folder has one distinct mesh, taller with growth. GPU resources can be released.", () => {
  const scene = new THREE.Scene();
  const items = [0, 1000, 4000, 8000].map((count) => ({
    path: "Fiction",
    count,
  }));
  const world = makeLandscape(scene, items, 1);
  const sizes = world.trees.map((tree, i) => {
    assert.equal(tree.userData.index, i);
    tree.geometry.computeBoundingBox();
    return tree.geometry.boundingBox.getSize(new THREE.Vector3()).y;
  });
  assert(sizes[1] > sizes[0] * 1.3, "1,000 words should visibly grow a tree");
  assert(sizes[3] > sizes[2], "growth should not stop at 2,000 words");
  let released = 0;
  scene.children.forEach((o) =>
    o.geometry.addEventListener("dispose", () => released++),
  );
  world.dispose();
  assert.equal(released, items.length + 1);
});
