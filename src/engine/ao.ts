// Lightweight, clip-plane-aware, transparent-background-safe Screen-Space Ambient Occlusion (AG-5).
//
// Why a custom pass instead of EffectComposer + GTAOPass:
// - Preserves native WebGL2 MSAA on the main canvas (no full-res offscreen color target needed);
// - Preserves the stencil buffer used by Caps (src/engine/caps.ts) without conflict;
// - Preserves alpha: true so the CSS .studio radial gradient stays intact (blends RGB via multiply, keeps dst.a);
// - Renders a single half-resolution depth pass with clippingPlanes enabled, keeping FPS >= 50 on Apple M4.

import * as THREE from 'three'

const AO_VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`

const AO_FRAG = /* glsl */ `
#include <packing>
precision highp float;

uniform sampler2D tDepth;
uniform vec2 uRes;
uniform float uNear;
uniform float uFar;
uniform float uRadius;
uniform float uIntensity;
uniform mat4 uInvProj;
uniform mat4 uProj;

varying vec2 vUv;

float readDepth(vec2 uv) {
  return texture2D(tDepth, uv).r;
}

vec3 viewPosFromDepth(vec2 uv, float depth) {
  vec4 ndc = vec4(uv * 2.0 - 1.0, depth * 2.0 - 1.0, 1.0);
  vec4 view = uInvProj * ndc;
  return view.xyz / view.w;
}

// Interleaved gradient noise (Jimenez 2014) for clean, alias-free sample rotation.
float ign(vec2 p) {
  return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715))));
}

void main() {
  float d = readDepth(vUv);
  if (d >= 0.9999) {
    gl_FragColor = vec4(1.0, 1.0, 1.0, 1.0);
    return;
  }

  vec3 pos = viewPosFromDepth(vUv, d);
  vec2 texel = 1.0 / uRes;

  // Reconstruct view-space normal from depth neighbors (picking closer neighbor to avoid haloing at silhouettes).
  float dR = readDepth(vUv + vec2(texel.x, 0.0));
  float dL = readDepth(vUv - vec2(texel.x, 0.0));
  float dU = readDepth(vUv + vec2(0.0, texel.y));
  float dD = readDepth(vUv - vec2(0.0, texel.y));

  vec3 pX = abs(dR - d) < abs(dL - d)
    ? viewPosFromDepth(vUv + vec2(texel.x, 0.0), dR) - pos
    : pos - viewPosFromDepth(vUv - vec2(texel.x, 0.0), dL);
  vec3 pY = abs(dU - d) < abs(dD - d)
    ? viewPosFromDepth(vUv + vec2(0.0, texel.y), dU) - pos
    : pos - viewPosFromDepth(vUv - vec2(0.0, texel.y), dD);

  vec3 normal = normalize(cross(pX, pY));

  // Project world radius to screen UV radius at current depth.
  float viewZ = max(0.0001, -pos.z);
  float screenR = clamp((uRadius * uProj[1][1]) / (2.0 * viewZ), 0.004, 0.055);
  float aspect = uRes.x / max(1.0, uRes.y);

  float angle0 = ign(gl_FragCoord.xy) * 6.2831853;
  float occ = 0.0;
  const int SAMPLES = 12;
  float bias = uRadius * 0.06;

  for (int i = 0; i < SAMPLES; i++) {
    float fi = (float(i) + 0.5) / float(SAMPLES);
    float a = angle0 + fi * 6.2831853 * 2.399963; // golden-angle spiral
    float r = sqrt(fi) * screenR;
    vec2 off = vec2(cos(a) / aspect, sin(a)) * r;
    vec2 suv = clamp(vUv + off, vec2(0.001), vec2(0.999));
    float sd = readDepth(suv);
    if (sd >= 0.9999) continue;

    vec3 spos = viewPosFromDepth(suv, sd);
    vec3 diff = spos - pos;
    float dist = length(diff);
    if (dist < 1e-5 || dist > uRadius * 2.2) continue;

    float ndotl = dot(normal, diff / dist);
    float rangeFade = 1.0 - smoothstep(uRadius * 0.6, uRadius * 2.2, dist);
    occ += max(0.0, ndotl - 0.14) * step(bias, diff.z + bias * 2.0) * rangeFade;
  }

  occ = clamp((occ / float(SAMPLES)) * 2.6, 0.0, 1.0);
  float ao = mix(1.0, 1.0 - occ * uIntensity, 1.0);
  gl_FragColor = vec4(vec3(ao), 1.0);
}
`

export class LightAO {
  enabled = true
  intensity = 0.42
  /** World-space sampling radius (automatically updated per scene size). */
  radius = 4

  private depthRT: THREE.WebGLRenderTarget | null = null
  private depthMat: THREE.MeshDepthMaterial
  private quadScene = new THREE.Scene()
  private quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  private quadMat: THREE.ShaderMaterial
  private quadMesh: THREE.Mesh
  private width = 1
  private height = 1

  constructor(clipPlanes: THREE.Plane[]) {
    this.depthMat = new THREE.MeshDepthMaterial({
      depthPacking: THREE.BasicDepthPacking,
      clippingPlanes: clipPlanes,
    })

    this.quadMat = new THREE.ShaderMaterial({
      vertexShader: AO_VERT,
      fragmentShader: AO_FRAG,
      uniforms: {
        tDepth: { value: null },
        uRes: { value: new THREE.Vector2(1, 1) },
        uNear: { value: 0.1 },
        uFar: { value: 1000 },
        uRadius: { value: this.radius },
        uIntensity: { value: this.intensity },
        uInvProj: { value: new THREE.Matrix4() },
        uProj: { value: new THREE.Matrix4() },
      },
      depthTest: false,
      depthWrite: false,
      transparent: true,
      toneMapped: false,
      // Multiply destination RGB by AO factor while keeping destination alpha untouched.
      blending: THREE.CustomBlending,
      blendEquation: THREE.AddEquation,
      blendSrc: THREE.DstColorFactor,
      blendDst: THREE.ZeroFactor,
      blendEquationAlpha: THREE.AddEquation,
      blendSrcAlpha: THREE.ZeroFactor,
      blendDstAlpha: THREE.OneFactor,
    })

    this.quadMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.quadMat)
    this.quadMesh.frustumCulled = false
    this.quadScene.add(this.quadMesh)
  }

  resize(width: number, height: number) {
    const hw = Math.max(2, Math.floor(width * 0.5))
    const hh = Math.max(2, Math.floor(height * 0.5))
    if (this.depthRT && this.width === hw && this.height === hh) return
    this.width = hw
    this.height = hh
    this.depthRT?.dispose()
    const depthTexture = new THREE.DepthTexture(hw, hh)
    depthTexture.format = THREE.DepthFormat
    depthTexture.type = THREE.UnsignedIntType
    depthTexture.minFilter = THREE.NearestFilter
    depthTexture.magFilter = THREE.NearestFilter
    this.depthRT = new THREE.WebGLRenderTarget(hw, hh, {
      depthBuffer: true,
      stencilBuffer: false,
      depthTexture,
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
    })
    this.quadMat.uniforms.tDepth.value = depthTexture
    this.quadMat.uniforms.uRes.value.set(hw, hh)
  }

  /** Render half-res depth and multiply-composite subtle AO onto the current framebuffer. */
  apply(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera, capsGroup: THREE.Group) {
    if (!this.enabled || this.intensity <= 0.001 || !this.depthRT) return

    // Hide section caps and highly transparent fluid meshes so they never cast false opaque AO.
    const hidden: THREE.Object3D[] = []
    const prevCapsVis = capsGroup.visible
    capsGroup.visible = false
    scene.traverse((o) => {
      if (!o.visible) return
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      if (o.userData.ovInternal || o.userData.helper) {
        o.visible = false
        hidden.push(o)
        return
      }
      const mat = Array.isArray(m.material) ? m.material[0] : m.material
      if (mat && mat.transparent && mat.opacity < 0.5) {
        o.visible = false
        hidden.push(o)
      }
    })

    const prevOverride = scene.overrideMaterial
    const prevTarget = renderer.getRenderTarget()
    const prevAutoClear = renderer.autoClear

    scene.overrideMaterial = this.depthMat
    renderer.setRenderTarget(this.depthRT)
    renderer.autoClear = true
    renderer.clear(true, true, false)
    renderer.render(scene, camera)

    // Restore scene visibility and override material.
    scene.overrideMaterial = prevOverride
    capsGroup.visible = prevCapsVis
    for (const o of hidden) o.visible = true

    // Composite AO multiply pass directly onto the main framebuffer.
    this.quadMat.uniforms.uNear.value = camera.near
    this.quadMat.uniforms.uFar.value = camera.far
    this.quadMat.uniforms.uRadius.value = this.radius
    this.quadMat.uniforms.uIntensity.value = this.intensity
    this.quadMat.uniforms.uProj.value.copy(camera.projectionMatrix)
    this.quadMat.uniforms.uInvProj.value.copy(camera.projectionMatrixInverse)

    renderer.setRenderTarget(prevTarget)
    renderer.autoClear = false
    renderer.render(this.quadScene, this.quadCam)
    renderer.autoClear = prevAutoClear
  }

  dispose() {
    this.depthRT?.depthTexture?.dispose()
    this.depthRT?.dispose()
    this.depthMat.dispose()
    this.quadMat.dispose()
    this.quadMesh.geometry.dispose()
  }
}
