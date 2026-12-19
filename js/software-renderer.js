import * as THREE from '../vendor/three.module.js';

// A small software renderer for the same Three.js scene used by the arena.
// It is deliberately limited to the meshes and billboards in this game. The
// simulation, perspective camera, collisions and hit tests remain unchanged.
const EPSILON = 0.00001;
const clamp = (value, low, high) => Math.max(low, Math.min(high, value));

function transformPoint(x, y, z, matrix) {
  const e = matrix.elements;
  return {
    x: e[0] * x + e[4] * y + e[8] * z + e[12],
    y: e[1] * x + e[5] * y + e[9] * z + e[13],
    z: e[2] * x + e[6] * y + e[10] * z + e[14],
  };
}

// keepCloser=false clips the camera's near plane. keepCloser=true clips a
// surface at a billboard's depth, leaving only the part in front of it.
function clipDepth(points, depth, keepCloser = false) {
  if (!points.length) return [];
  const boundary = -depth;
  const inside = p => keepCloser ? p.z >= boundary - EPSILON : p.z <= boundary + EPSILON;
  const output = [];
  let previous = points[points.length - 1];
  let previousInside = inside(previous);
  for (const current of points) {
    const currentInside = inside(current);
    if (currentInside !== previousInside) {
      const t = (boundary - previous.z) / (current.z - previous.z);
      output.push({
        x: previous.x + (current.x - previous.x) * t,
        y: previous.y + (current.y - previous.y) * t,
        z: boundary,
      });
    }
    if (currentInside) output.push(current);
    previous = current;
    previousInside = currentInside;
  }
  return output;
}

function bounds(points) {
  let left = Infinity;
  let top = Infinity;
  let right = -Infinity;
  let bottom = -Infinity;
  for (const p of points) {
    left = Math.min(left, p.x);
    right = Math.max(right, p.x);
    top = Math.min(top, p.y);
    bottom = Math.max(bottom, p.y);
  }
  return { left, top, right, bottom };
}

function overlaps(a, b) {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

function polygonPath(context, points) {
  context.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i++) context.lineTo(points[i].x, points[i].y);
  context.closePath();
}

function clipRectangle(points, box) {
  let result = points;
  for (const [axis, value, sign] of [['x', box.left, 1], ['x', box.right, -1], ['y', box.top, 1], ['y', box.bottom, -1]]) {
    if (!result.length) break;
    const output = []; let previous = result[result.length - 1], previousInside = (previous[axis] - value) * sign >= 0;
    for (const point of result) {
      const inside = (point[axis] - value) * sign >= 0;
      if (inside !== previousInside) {
        const t = (value - previous[axis]) / (point[axis] - previous[axis]);
        output.push({ x: previous.x + (point.x - previous.x) * t, y: previous.y + (point.y - previous.y) * t });
      }
      if (inside) output.push(point);
      previous = point; previousInside = inside;
    }
    result = output;
  }
  return result;
}

// All subpaths use the same winding: nonzero fill then represents their union,
// including overlapping triangles, instead of XOR holes at intersections.
function unionPolygonPath(context, points) {
  let area = 0;
  for (let i = 0; i < points.length; i++) { const a = points[i], b = points[(i + 1) % points.length]; area += a.x * b.y - b.x * a.y; }
  polygonPath(context, area < 0 ? points.slice().reverse() : points);
}

export class SoftwareRenderer {
  constructor() {
    this.domElement = document.createElement('canvas');
    this.context = this.domElement.getContext('2d', { alpha: false, desynchronized: true });
    if (!this.context) throw new Error('No se pudo crear el lienzo del juego.');
    this.context.imageSmoothingEnabled = false;
    this.spriteSurface = document.createElement('canvas');
    this.spriteContext = this.spriteSurface.getContext('2d', { alpha: true, desynchronized: true });
    if (!this.spriteContext) throw new Error('No se pudo crear el lienzo de sprites.');
    this.width = 1;
    this.height = 1;
    this.pixelRatio = 1;
    this.disposed = false;
    this.lastDraw = -Infinity;
    this.geometryCache = new WeakMap();
    this.imageCache = new WeakMap();
    this.modelView = new THREE.Matrix4();
    this.instanceMatrix = new THREE.Matrix4();
    this.instanceWorld = new THREE.Matrix4();
    this.worldPosition = new THREE.Vector3();
    this.worldScale = new THREE.Vector3();
    this.skyDirection = new THREE.Vector3();
    this.light = new THREE.Vector3(-0.44, 0.81, 0.34).normalize();
    this.color = new THREE.Color();
    this.fogColor = new THREE.Color();
    this.meshCommands = [];
    this.spriteCommands = [];
    this.occluders = [];
    this.outputColorSpace = THREE.SRGBColorSpace;
  }

  setPixelRatio(ratio) {
    this.pixelRatio = Math.max(0.5, Math.min(1, Number(ratio) || 1));
  }

  setSize(width, height, updateStyle = false) {
    this.cssWidth = Math.max(1, width);
    this.cssHeight = Math.max(1, height);
    const mobile = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
    const cap = mobile ? 640 : 800;
    const scale = Math.min(this.pixelRatio, cap / this.cssWidth, Math.sqrt(460000 / (this.cssWidth * this.cssHeight)));
    this.width = Math.max(1, Math.round(this.cssWidth * scale));
    this.height = Math.max(1, Math.round(this.cssHeight * scale));
    if (this.domElement.width !== this.width) this.domElement.width = this.width;
    if (this.domElement.height !== this.height) this.domElement.height = this.height;
    this.context.imageSmoothingEnabled = false;
    if (this.spriteSurface.width !== this.width) this.spriteSurface.width = this.width;
    if (this.spriteSurface.height !== this.height) this.spriteSurface.height = this.height;
    this.spriteContext.imageSmoothingEnabled = false;
    if (updateStyle) {
      this.domElement.style.width = `${width}px`;
      this.domElement.style.height = `${height}px`;
    }
    this.lastDraw = -Infinity;
  }

  project(point) {
    const depth = Math.max(this.near, -point.z);
    return { x: this.width * 0.5 + point.x * this.fx / depth, y: this.height * 0.5 - point.y * this.fy / depth };
  }

  onScreen(box) {
    return box.right >= 0 && box.left <= this.width && box.bottom >= 0 && box.top <= this.height;
  }

  fogAmount(depth) {
    if (!this.fog) return 0;
    return clamp((depth - this.fog.near) / (this.fog.far - this.fog.near), 0, 1);
  }

  faceColor(material, shade, depth) {
    this.color.copy(material.color || this.white).multiplyScalar(shade);
    if (material.fog !== false) this.color.lerp(this.fogColor, this.fogAmount(depth));
    return this.color.getStyle(THREE.SRGBColorSpace);
  }

  geometryData(geometry) {
    let data = this.geometryCache.get(geometry);
    if (data) return data;
    if (!geometry.boundingSphere) geometry.computeBoundingSphere();
    const attribute = geometry.getAttribute('position');
    const vertices = [];
    for (let i = 0; i < attribute.count; i++) vertices.push({ x: attribute.getX(i), y: attribute.getY(i), z: attribute.getZ(i) });
    const indices = geometry.index?.array || Array.from({ length: attribute.count }, (_, index) => index);
    data = { vertices, indices, sphere: geometry.boundingSphere, type: geometry.type };
    this.geometryCache.set(geometry, data);
    return data;
  }

  addPolygon(viewPoints, material, shade, layer = 0, groundY = 0) {
    const clipped = clipDepth(viewPoints, this.near);
    if (clipped.length < 3) return;
    const screenPoints = clipped.map(p => this.project(p));
    const box = bounds(screenPoints);
    if (!this.onScreen(box) || box.right - box.left < 0.04 || box.bottom - box.top < 0.04) return;
    const depths = clipped.map(p => -p.z);
    const depth = depths.reduce((sum, value) => sum + value, 0) / depths.length;
    if (depth > this.far) return;
    const command = {
      type: 'polygon', points: screenPoints, viewPoints: clipped, bounds: box,
      depth, minDepth: Math.min(...depths), maxDepth: Math.max(...depths),
      layer, groundY, opacity: material.opacity ?? 1,
      color: this.faceColor(material, shade, depth),
    };
    this.meshCommands.push(command);
    if (layer === 0 && command.opacity > 0.98 && material.depthWrite !== false) this.occluders.push(command);
  }

  // Splitting only long depth spans avoids a distant part of a hedge painting
  // over a nearer object when the player looks diagonally across the garden.
  addTriangle(a, b, c, material, shade, layer, groundY, divisions = 0) {
    const span = Math.max(a.z, b.z, c.z) - Math.min(a.z, b.z, c.z);
    if (layer === 0 && span > 4.5 && divisions < 5) {
      const edges = [[a, b, c], [b, c, a], [c, a, b]];
      edges.sort((one, two) => Math.abs(two[0].z - two[1].z) - Math.abs(one[0].z - one[1].z));
      const [p, q, r] = edges[0];
      const middle = { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2, z: (p.z + q.z) / 2 };
      this.addTriangle(p, middle, r, material, shade, layer, groundY, divisions + 1);
      this.addTriangle(middle, q, r, material, shade, layer, groundY, divisions + 1);
      return;
    }
    this.addPolygon([a, b, c], material, shade, layer, groundY);
  }

  addSmallShape(position, radiusX, radiusY, material, shape = 'circle') {
    const depth = -position.z;
    if (depth <= this.near || depth >= this.far) return;
    const center = this.project(position);
    const rx = Math.max(0.6, radiusX * this.fx / depth);
    const ry = Math.max(0.6, radiusY * this.fy / depth);
    const box = { left: center.x - rx, top: center.y - ry, right: center.x + rx, bottom: center.y + ry };
    if (!this.onScreen(box)) return;
    this.meshCommands.push({ type: shape, center, rx, ry, bounds: box, depth, layer: 0, groundY: 0, opacity: material.opacity ?? 1, color: this.faceColor(material, 0.94, depth) });
  }

  addMesh(object, worldMatrix = object.matrixWorld, instancedDecoration = false) {
    const material = Array.isArray(object.material) ? object.material[0] : object.material;
    if (!material || material.visible === false || material.opacity === 0) return;
    const data = this.geometryData(object.geometry);
    const e = worldMatrix.elements;
    const sx = Math.hypot(e[0], e[1], e[2]);
    const sy = Math.hypot(e[4], e[5], e[6]);
    const sz = Math.hypot(e[8], e[9], e[10]);
    this.modelView.multiplyMatrices(this.view, worldMatrix);
    const center = transformPoint(data.sphere.center.x, data.sphere.center.y, data.sphere.center.z, this.modelView);
    const radius = data.sphere.radius * Math.max(sx, sy, sz);
    if (-center.z + radius < this.near || -center.z - radius > this.far) return;
    if (-center.z > radius + this.near) {
      const projected = this.project(center);
      const r = radius * Math.max(this.fx, this.fy) / Math.max(this.near, -center.z - radius);
      if (!this.onScreen({ left: projected.x - r, right: projected.x + r, top: projected.y - r, bottom: projected.y + r })) return;
    }
    // Flowers are tiny instanced spheres. Their projected silhouettes retain
    // the same position and scale without rasterizing dozens of tiny faces.
    if (instancedDecoration) {
      this.addSmallShape(center, 0.5 * Math.max(sx, sz), 0.5 * sy, material);
      return;
    }
    if (radius * Math.max(this.fx, this.fy) / Math.max(this.near, -center.z) < 1.35) {
      this.addSmallShape(center, radius * 0.8, radius * 0.8, material, 'dot');
      return;
    }

    let layer = 0;
    let groundY = 0;
    const boxTop = e[13] + (Math.abs(e[1]) + Math.abs(e[5]) + Math.abs(e[9])) * 0.5;
    if ((data.type === 'BoxGeometry' && boxTop <= 0.08 && e[13] > -0.6) || (data.type === 'CircleGeometry' && e[13] < 0.09)) {
      layer = boxTop <= 0.005 ? -2 : -1;
      groundY = data.type === 'CircleGeometry' ? e[13] : boxTop;
    }
    const points = data.vertices.map(v => transformPoint(v.x, v.y, v.z, this.modelView));
    if (data.type === 'CircleGeometry') {
      this.addPolygon(points.slice(1, -1), material, 1, layer, groundY);
      return;
    }
    const indices = data.indices;
    for (let i = 0; i < indices.length; i += 3) {
      const a = points[indices[i]];
      const b = points[indices[i + 1]];
      const c = points[indices[i + 2]];
      if (a.z > -this.near && b.z > -this.near && c.z > -this.near) continue;
      const ux = b.x - a.x;
      const uy = b.y - a.y;
      const uz = b.z - a.z;
      const vx = c.x - a.x;
      const vy = c.y - a.y;
      const vz = c.z - a.z;
      let nx = uy * vz - uz * vy;
      let ny = uz * vx - ux * vz;
      let nz = ux * vy - uy * vx;
      const facing = nx * a.x + ny * a.y + nz * a.z;
      if (material.side !== THREE.DoubleSide && (material.side === THREE.BackSide ? facing < 0 : facing > 0)) continue;
      const normalLength = Math.hypot(nx, ny, nz);
      if (normalLength < EPSILON) continue;
      nx /= normalLength;
      ny /= normalLength;
      nz /= normalLength;
      const light = Math.max(0, nx * this.light.x + ny * this.light.y + nz * this.light.z);
      const shade = material.isMeshBasicMaterial ? 1 : 0.74 + light * 0.26;
      this.addTriangle(a, b, c, material, shade, layer, groundY);
    }
  }

  addSprite(object) {
    const material = object.material;
    if (!material || material.visible === false || material.opacity === 0) return;
    object.getWorldPosition(this.worldPosition);
    const point = transformPoint(this.worldPosition.x, this.worldPosition.y, this.worldPosition.z, this.view);
    const depth = -point.z;
    if (depth <= Math.max(this.near, object.userData.environmentProp ? .45 : .16) || depth >= this.far) return;
    object.getWorldScale(this.worldScale);
    const width = Math.abs(this.worldScale.x) * this.fx / depth;
    const height = Math.abs(this.worldScale.y) * this.fy / depth;
    const anchor = this.project(point);
    const center = object.center || { x: 0.5, y: 0.5 };
    const x = -center.x * width;
    const y = -(1 - center.y) * height;
    const rotation = -(material.rotation || 0);
    const sin = Math.sin(rotation);
    const cos = Math.cos(rotation);
    const corners = [[x, y], [x + width, y], [x + width, y + height], [x, y + height]].map(([px, py]) => ({ x: anchor.x + px * cos - py * sin, y: anchor.y + px * sin + py * cos }));
    const box = bounds(corners);
    if (!this.onScreen(box)) return;
    this.spriteCommands.push({ type: 'sprite', depth, bounds: box, anchor, x, y, width, height, rotation, material });
  }

  imageFor(material, fogOnly = false) {
    const source = material.map?.image || material.map?.source?.data;
    if (!source || !(source.width || source.videoWidth)) return null;
    const color = fogOnly ? this.fogColor.getHexString() : (material.color?.getHexString() || 'ffffff');
    const alphaTest = material.alphaTest || 0;
    const key = `${fogOnly ? 'fog' : 'tint'}/${color}/${alphaTest}`;
    let cache = this.imageCache.get(source);
    if (!cache) { cache = new Map(); this.imageCache.set(source, cache); }
    if (cache.has(key)) return cache.get(key);
    if (!fogOnly && color === 'ffffff' && !alphaTest) return source;
    const canvas = document.createElement('canvas');
    canvas.width = source.width || source.videoWidth;
    canvas.height = source.height || source.videoHeight;
    const context = canvas.getContext('2d', { willReadFrequently: alphaTest > 0 });
    context.imageSmoothingEnabled = false;
    context.drawImage(source, 0, 0);
    if (alphaTest) {
      try {
        const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
        const threshold = Math.round(alphaTest * 255);
        for (let i = 3; i < pixels.data.length; i += 4) if (pixels.data[i] < threshold) pixels.data[i] = 0;
        context.putImageData(pixels, 0, 0);
      } catch { /* Same-origin atlases allow this; keep the source otherwise. */ }
    }
    if (fogOnly) {
      context.globalCompositeOperation = 'source-in';
      context.fillStyle = `#${color}`;
      context.fillRect(0, 0, canvas.width, canvas.height);
    } else if (color !== 'ffffff') {
      // Tint only existing pixels, preserving transparent sprite boundaries.
      context.globalCompositeOperation = 'source-atop';
      context.fillStyle = `#${color}`;
      context.globalAlpha = 0.22;
      context.fillRect(0, 0, canvas.width, canvas.height);
    }
    cache.set(key, canvas);
    return canvas;
  }

  drawSprite(command) {
    const box = {
      left: Math.max(0, Math.floor(command.bounds.left)), top: Math.max(0, Math.floor(command.bounds.top)),
      right: Math.min(this.width, Math.ceil(command.bounds.right)), bottom: Math.min(this.height, Math.ceil(command.bounds.bottom)),
    };
    const width = box.right - box.left, height = box.bottom - box.top;
    if (!(width > 0 && height > 0)) return;
    const context = this.spriteContext;
    context.setTransform(1, 0, 0, 1, 0, 0); context.globalAlpha = command.material.opacity ?? 1;
    context.globalCompositeOperation = 'source-over'; context.clearRect(box.left, box.top, width, height);
    const image = this.imageFor(command.material);
    const paint = source => {
      if (Math.abs(command.rotation) < .0001) {
        // A billboard near the camera can project to tens of thousands of
        // pixels. Crop its source first, so the raster destination is bounded.
        const x = command.anchor.x + command.x, y = command.anchor.y + command.y;
        const left = Math.max(box.left, x), top = Math.max(box.top, y), right = Math.min(box.right, x + command.width), bottom = Math.min(box.bottom, y + command.height);
        if (right <= left || bottom <= top) return;
        const sw = source.width || source.videoWidth, sh = source.height || source.videoHeight;
        context.drawImage(source, (left - x) / command.width * sw, (top - y) / command.height * sh, (right - left) / command.width * sw, (bottom - top) / command.height * sh, left, top, right - left, bottom - top);
      } else {
        context.save(); context.beginPath(); context.rect(box.left, box.top, width, height); context.clip();
        context.translate(command.anchor.x, command.anchor.y); context.rotate(command.rotation);
        context.drawImage(source, command.x, command.y, command.width, command.height); context.restore();
      }
    };
    if (image) paint(image);
    else {
      context.fillStyle = command.material.color?.getStyle(THREE.SRGBColorSpace) || '#c985a1';
      context.fillRect(box.left, box.top, width, height);
    }
    const fog = command.material.fog !== false ? this.fogAmount(command.depth) : 0;
    if (fog > .005 && image) { context.globalCompositeOperation = 'source-atop'; context.globalAlpha = fog; paint(this.imageFor(command.material, true)); }

    // Subtract the union of closer faces on a reusable, viewport-sized surface.
    // Unlike a clip stack per face, this has bounded raster memory and does not
    // grow an increasingly complex nested mask for every decorative sprite.
    context.globalAlpha = 1; context.globalCompositeOperation = 'destination-out'; context.fillStyle = '#000'; context.beginPath();
    let masks = 0;
    for (const obstacle of this.occluders) {
      if (obstacle.minDepth >= command.depth - 0.025 || !overlaps(box, obstacle.bounds)) continue;
      const nearer = obstacle.maxDepth < command.depth - 0.025
        ? obstacle.points
        : clipDepth(obstacle.viewPoints, command.depth - 0.025, true).map(point => this.project(point));
      if (nearer.length < 3) continue;
      const bounded = clipRectangle(nearer, box);
      if (bounded.length < 3) continue;
      unionPolygonPath(context, bounded); masks++;
    }
    if (masks) context.fill('nonzero');
    context.globalCompositeOperation = 'source-over';
    this.context.globalAlpha = 1;
    this.context.drawImage(this.spriteSurface, box.left, box.top, width, height, box.left, box.top, width, height);
  }

  drawBackground(background, camera) {
    const context = this.context, image = background?.image || background?.source?.data;
    context.fillStyle = background?.isColor ? background.getStyle(THREE.SRGBColorSpace) : '#20273b';
    context.fillRect(0, 0, this.width, this.height);
    if (!image || !image.width || !image.height) return;
    camera.getWorldDirection(this.skyDirection);
    const yaw = Math.atan2(this.skyDirection.z, this.skyDirection.x);
    const pitch = Math.asin(clamp(this.skyDirection.y, -1, 1));
    const verticalAngle = camera.fov * Math.PI / 180;
    const horizontalAngle = 2 * Math.atan(Math.tan(verticalAngle / 2) * camera.aspect);
    const sourceWidth = Math.min(image.width, image.width * horizontalAngle / (Math.PI * 2));
    const sourceHeight = Math.min(image.height, image.height * verticalAngle / Math.PI);
    const centerX = ((yaw / (Math.PI * 2) + .5) * image.width + image.width) % image.width;
    const sourceY = clamp((.5 - pitch / Math.PI) * image.height - sourceHeight / 2, 0, image.height - sourceHeight);
    const sourceX = (centerX - sourceWidth / 2 + image.width) % image.width;
    const firstWidth = Math.min(sourceWidth, image.width - sourceX);
    context.drawImage(image, sourceX, sourceY, firstWidth, sourceHeight, 0, 0, this.width * firstWidth / sourceWidth, this.height);
    if (firstWidth < sourceWidth) context.drawImage(image, 0, sourceY, sourceWidth - firstWidth, sourceHeight, this.width * firstWidth / sourceWidth, 0, this.width * (sourceWidth - firstWidth) / sourceWidth, this.height);
  }

  render(scene, camera) {
    if (this.disposed) return false;
    const now = performance.now();
    // Rendering can run at 30 Hz; the arena's input and physics still use their
    // original animation loop and elapsed time.
    if (now - this.lastDraw < 30) return false;
    this.lastDraw = now;
    scene.updateMatrixWorld(true);
    camera.updateMatrixWorld(true);
    this.view = camera.matrixWorldInverse;
    this.near = Math.max(0.08, camera.near);
    this.far = camera.far;
    this.fx = this.width * 0.5 * camera.projectionMatrix.elements[0];
    this.fy = this.height * 0.5 * camera.projectionMatrix.elements[5];
    this.white = this.white || new THREE.Color('#ffffff');
    this.fog = scene.fog?.isFog ? scene.fog : null;
    this.fogColor.copy(scene.fog?.color || (scene.background?.isColor ? scene.background : this.white));
    this.light.set(-0.44, 0.81, 0.34).normalize().transformDirection(this.view);
    this.meshCommands.length = 0;
    this.spriteCommands.length = 0;
    this.occluders.length = 0;
    const context = this.context;
    context.globalAlpha = 1;
    context.setTransform(1, 0, 0, 1, 0, 0);
    this.drawBackground(scene.background, camera);

    scene.traverseVisible(object => {
      if (object.isSprite) this.addSprite(object);
      else if (object.isInstancedMesh) {
        for (let i = 0; i < object.count; i++) {
          object.getMatrixAt(i, this.instanceMatrix);
          this.instanceWorld.multiplyMatrices(object.matrixWorld, this.instanceMatrix);
          this.addMesh(object, this.instanceWorld, true);
        }
      } else if (object.isMesh) this.addMesh(object);
    });
    this.meshCommands.sort((a, b) => a.layer - b.layer || (a.layer < 0 ? a.groundY - b.groundY : 0) || b.depth - a.depth);
    for (const command of this.meshCommands) {
      context.fillStyle = command.color;
      context.globalAlpha = command.opacity;
      if (command.type === 'polygon') {
        context.beginPath();
        polygonPath(context, command.points);
        context.fill();
      } else if (command.type === 'dot') {
        context.fillRect(command.center.x - command.rx, command.center.y - command.ry, command.rx * 2, command.ry * 2);
      } else {
        context.beginPath();
        context.ellipse(command.center.x, command.center.y, command.rx, command.ry, 0, 0, Math.PI * 2);
        context.fill();
      }
    }
    this.spriteCommands.sort((a, b) => b.depth - a.depth);
    for (const command of this.spriteCommands) this.drawSprite(command);
    context.globalAlpha = 1;
    return true;
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.context.clearRect(0, 0, this.width, this.height);
    this.spriteContext.clearRect(0, 0, this.width, this.height);
    this.geometryCache = new WeakMap();
    this.imageCache = new WeakMap();
    this.meshCommands.length = 0;
    this.spriteCommands.length = 0;
    this.occluders.length = 0;
  }
}
