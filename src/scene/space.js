import * as THREE from 'three';

const STAR_COUNT = 4200;

// The galaxy's plane, tilted so the band crosses the sky behind the desk from
// where visitors start.
const GALAXY_NORMAL = new THREE.Vector3(-0.62, 0.74, 0.1).normalize();

// Faint clouds of color, painted once into a texture when the page loads.
const nebulaShader = {
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = vec4(position.xy, 0.0, 1.0);
    }
  `,
  fragmentShader: `
    varying vec2 vUv;
    uniform vec3 galaxyNormal;

    float hash(vec3 p) {
      p = fract(p * 0.3183099 + 0.1);
      p *= 17.0;
      return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
    }
    float noise(vec3 x) {
      vec3 i = floor(x), f = fract(x);
      f = f * f * (3.0 - 2.0 * f);
      return mix(
        mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x),
            mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
        mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x),
            mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y),
        f.z);
    }
    float clouds(vec3 p) {
      float sum = 0.0, size = 0.5;
      for (int i = 0; i < 6; i++) {
        sum += size * noise(p);
        p = p * 2.03 + 7.1;
        size *= 0.5;
      }
      return sum;
    }

    void main() {
      float longitude = (vUv.x - 0.5) * 6.2831853;
      float latitude = (vUv.y - 0.5) * 3.1415927;
      vec3 dir = vec3(cos(latitude) * cos(longitude), sin(latitude), cos(latitude) * sin(longitude));

      vec3 p = dir + 10.0;
      float warp = clouds(p * 2.2);
      float height = dot(dir, galaxyNormal) + (warp - 0.5) * 0.35;
      float band = exp(-height * height * 14.0);
      float core = exp(-height * height * 90.0);
      float dust = smoothstep(0.42, 0.68, clouds(p * 5.0 + warp * 2.0));
      float wisps = smoothstep(0.35, 0.8, clouds(p * 3.1 + 4.0));

      vec3 color = vec3(0.0032, 0.0048, 0.0110);
      color += wisps * warp * vec3(0.003, 0.010, 0.022);
      color += band * wisps * vec3(0.010, 0.026, 0.058);
      color += band * warp * vec3(0.002, 0.016, 0.034);
      color += core * wisps * vec3(0.085, 0.078, 0.072);
      color *= 1.0 - 0.8 * dust * band;

      gl_FragColor = vec4(color, 1.0);
    }
  `,
};

function paintNebula(renderer) {
  const target = new THREE.WebGLRenderTarget(2048, 1024, {
    type: THREE.HalfFloatType, // smooth gradients in the darkest areas
    depthBuffer: false,
  });
  const quad = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      ...nebulaShader,
      uniforms: { galaxyNormal: { value: GALAXY_NORMAL } },
      depthTest: false,
      toneMapped: false,
    }),
  );
  quad.frustumCulled = false;
  renderer.setRenderTarget(target);
  renderer.render(quad, new THREE.Camera());
  renderer.setRenderTarget(null);
  quad.geometry.dispose();
  quad.material.dispose();
  target.texture.mapping = THREE.EquirectangularReflectionMapping;
  return target.texture;
}

// Small seeded random generator, so the sky looks the same on every visit.
function createRandom(seed) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

function createStars(pixelRatio) {
  const random = createRandom(7);
  const positions = new Float32Array(STAR_COUNT * 3);
  const colors = new Float32Array(STAR_COUNT * 3);
  const details = new Float32Array(STAR_COUNT * 2); // size, twinkle offset
  const tints = [0xffffff, 0xffffff, 0xcfdcff, 0xaebfff, 0xffe6c4, 0xffcfa8];
  const direction = new THREE.Vector3();
  const color = new THREE.Color();

  for (let i = 0; i < STAR_COUNT; i += 1) {
    const y = random() * 2 - 1;
    const angle = random() * Math.PI * 2;
    const ring = Math.sqrt(1 - y * y);
    direction.set(Math.cos(angle) * ring, y, Math.sin(angle) * ring);
    // Pull half of the stars toward the galaxy's band.
    if (i % 2 === 0) {
      const height = direction.dot(GALAXY_NORMAL);
      direction.addScaledVector(GALAXY_NORMAL, -height * 0.72).normalize();
    }
    direction.multiplyScalar(30).toArray(positions, i * 3);

    const brightness = random() ** 5; // mostly faint, a few bright
    color.set(tints[Math.floor(random() * tints.length)]);
    color.multiplyScalar(0.25 + 0.75 * brightness).toArray(colors, i * 3);
    details[i * 2] = 1.3 + 2.6 * brightness;
    details[i * 2 + 1] = random() * 100;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute('details', new THREE.BufferAttribute(details, 2));

  const material = new THREE.ShaderMaterial({
    uniforms: { time: { value: 0 }, pixelRatio: { value: pixelRatio } },
    vertexShader: `
      attribute vec3 color;
      attribute vec2 details;
      uniform float time;
      uniform float pixelRatio;
      varying vec3 vColor;
      void main() {
        vColor = color * (0.82 + 0.18 * sin(time * 1.3 + details.y));
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = details.x * pixelRatio;
      }
    `,
    fragmentShader: `
      varying vec3 vColor;
      void main() {
        float edge = length(gl_PointCoord - 0.5);
        gl_FragColor = vec4(vColor * smoothstep(0.5, 0.1, edge), 1.0);
        #include <colorspace_fragment>
      }
    `,
    blending: THREE.AdditiveBlending,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  });

  const stars = new THREE.Points(geometry, material);
  stars.name = 'stars';
  stars.frustumCulled = false;
  stars.renderOrder = -1;
  return stars;
}

// Fills the scene's background with a distant galaxy. Call update every frame.
export function addSpace(scene, renderer) {
  scene.background = paintNebula(renderer);
  const stars = createStars(renderer.getPixelRatio());
  scene.add(stars);

  return {
    update(camera, seconds) {
      // Moving along with the camera makes the stars feel infinitely far away.
      stars.position.copy(camera.position);
      stars.material.uniforms.time.value = seconds;
    },
  };
}
