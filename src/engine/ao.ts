// Lightweight, clip-plane-aware, transparent-background-safe Screen-Space Ambient Occlusion (AG-5).
//
// Why a custom pass instead of EffectComposer + GTAOPass:
// - Preserves native WebGL2 MSAA on the main canvas (no full-res offscreen color target needed);
// - Preserves the stencil buffer used by Caps (src/engine/caps.ts) without conflict;
// - Preserves alpha: true so the CSS .studio radial gradient stays intact (blends RGB via multiply, keeps dst.a);
// - Renders a single half-resolution depth pass with clippingPlanes enabled, keeping FPS >= 50 on Apple M4.

import * as THREE from 'three'
import type { Caps } from './caps'

const AO_VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`

const AO_FRAG = /* glsl */ `
precision highp float;

uniform sampler2D tDepth;
uniform vec2 uRes;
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

// Interleaved gradient noise (Jimenez 2014) rotated per half-res texel, then removed by the bilateral blur.
float ign(vec2 p) {
  return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715))));
}

void main() {
  float d = readDepth(vUv);
  if (d >= 0.9999) {
    gl_FragColor = vec4(1.0);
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

  vec3 nCross = cross(pX, pY);
  float nLen = length(nCross);
  if (nLen < 1e-7) {
    gl_FragColor = vec4(1.0);
    return;
  }
  vec3 normal = nCross / nLen;

  // Project world radius to screen UV radius at current depth.
  float viewZ = max(0.0001, -pos.z);
  float screenR = clamp((uRadius * uProj[1][1]) / (2.0 * viewZ), 0.004, 0.055);
  float aspect = uRes.x / max(1.0, uRes.y);

  float angle0 = ign(gl_FragCoord.xy) * 6.2831853;
  float occ = 0.0;
  const int SAMPLES = 16;
  // Positive tangent-plane height bias prevents self-occlusion stipple on flat and curved surfaces at close zoom.
  float bias = uRadius * 0.05 + viewZ * 0.002;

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
    if (dist < 1e-5 || dist > uRadius * 2.0) continue;

    float h = dot(normal, diff);
    float ndotl = h / dist;
    float planeMask = smoothstep(bias, bias * 2.5, h);
    float rangeFade = 1.0 - smoothstep(uRadius * 0.5, uRadius * 2.0, dist);
    occ += max(0.0, ndotl - 0.16) * planeMask * rangeFade;
  }

  occ = clamp((occ / float(SAMPLES)) * 2.8, 0.0, 1.0);
  float ao = 1.0 - occ * uIntensity;
  gl_FragColor = vec4(vec3(ao), 1.0);
}
`

// Separable depth-aware (bilateral) Gaussian blur at half-res to eliminate IGN stippling while keeping edges crisp.
const BLUR_FRAG = /* glsl */ `
precision highp float;

uniform sampler2D tAO;
uniform sampler2D tDepth;
uniform vec2 uDir;
uniform float uNear;
uniform float uFar;
uniform float uRadius;

varying vec2 vUv;

float linearDepth(float d) {
  float z = d * 2.0 - 1.0;
  return (2.0 * uNear * uFar) / max(1e-5, uFar + uNear - z * (uFar - uNear));
}

void main() {
  float d0 = texture2D(tDepth, vUv).r;
  if (d0 >= 0.9999) {
    gl_FragColor = vec4(1.0);
    return;
  }
  float z0 = linearDepth(d0);
  float invSigmaZ = 1.0 / max(uRadius * 0.75, z0 * 0.025);

  float sum = 0.0;
  float wSum = 0.0;
  for (int k = -3; k <= 3; k++) {
    float fk = float(k);
    vec2 suv = clamp(vUv + uDir * fk, vec2(0.001), vec2(0.999));
    float dk = texture2D(tDepth, suv).r;
    if (dk >= 0.9999) continue;
    float zk = linearDepth(dk);
    float wSpatial = exp(-0.18 * fk * fk);
    float wDepth = exp(-abs(zk - z0) * invSigmaZ);
    float w = wSpatial * wDepth;
    sum += texture2D(tAO, suv).r * w;
    wSum += w;
  }

  float ao = wSum > 1e-4 ? sum / wSum : 1.0;
  gl_FragColor = vec4(vec3(ao), 1.0);
}
`

// Bilinearly upsample the smoothed half-res AO buffer and multiply onto the main framebuffer.
const COMPOSITE_FRAG = /* glsl */ `
precision highp float;
uniform sampler2D tAO;
varying vec2 vUv;
void main() {
  float ao = texture2D(tAO, vUv).r;
  gl_FragColor = vec4(vec3(ao), 1.0);
}
`

export class LightAO {
  enabled = true
  intensity = 0.42
  /** World-space sampling radius (automatically updated per scene size). */
  radius = 4

  private depthRT: THREE.WebGLRenderTarget | null = null
  private aoRT: THREE.WebGLRenderTarget | null = null
  private blurRT: THREE.WebGLRenderTarget | null = null
  private depthMat: THREE.MeshDepthMaterial
  private quadScene = new THREE.Scene()
  private quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  private aoMat: THREE.ShaderMaterial
  private blurMat: THREE.ShaderMaterial
  private compMat: THREE.ShaderMaterial
  private quadMesh: THREE.Mesh
  private width = 1
  private height = 1

  constructor(clipPlanes: THREE.Plane[]) {
    this.depthMat = new THREE.MeshDepthMaterial({
      depthPacking: THREE.BasicDepthPacking,
      clippingPlanes: clipPlanes,
    })

    this.aoMat = new THREE.ShaderMaterial({
      vertexShader: AO_VERT,
      fragmentShader: AO_FRAG,
      uniforms: {
        tDepth: { value: null },
        uRes: { value: new THREE.Vector2(1, 1) },
        uRadius: { value: this.radius },
        uIntensity: { value: this.intensity },
        uInvProj: { value: new THREE.Matrix4() },
        uProj: { value: new THREE.Matrix4() },
      },
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    })

    this.blurMat = new THREE.ShaderMaterial({
      vertexShader: AO_VERT,
      fragmentShader: BLUR_FRAG,
      uniforms: {
        tAO: { value: null },
        tDepth: { value: null },
        uDir: { value: new THREE.Vector2(0, 0) },
        uNear: { value: 0.1 },
        uFar: { value: 1000 },
        uRadius: { value: this.radius },
      },
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    })

    this.compMat = new THREE.ShaderMaterial({
      vertexShader: AO_VERT,
      fragmentShader: COMPOSITE_FRAG,
      uniforms: {
        tAO: { value: null },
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

    this.quadMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.compMat)
    this.quadMesh.frustumCulled = false
    this.quadScene.add(this.quadMesh)
  }

  resize(width: number, height: number) {
    const hw = Math.max(2, Math.floor(width * 0.5))
    const hh = Math.max(2, Math.floor(height * 0.5))
    if (this.depthRT && this.width === hw && this.height === hh) return
    this.width = hw
    this.height = hh

    this.depthRT?.depthTexture?.dispose()
    this.depthRT?.dispose()
    this.aoRT?.dispose()
    this.blurRT?.dispose()

    const depthTexture = new THREE.DepthTexture(hw, hh)
    depthTexture.format = THREE.DepthStencilFormat // the stencil draws the section caps
    depthTexture.type = THREE.UnsignedInt248Type
    depthTexture.minFilter = THREE.NearestFilter
    depthTexture.magFilter = THREE.NearestFilter
    this.depthRT = new THREE.WebGLRenderTarget(hw, hh, {
      depthBuffer: true,
      stencilBuffer: true,
      depthTexture,
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
    })

    const rtOpts: THREE.RenderTargetOptions = {
      depthBuffer: false,
      stencilBuffer: false,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
    }
    this.aoRT = new THREE.WebGLRenderTarget(hw, hh, rtOpts)
    this.blurRT = new THREE.WebGLRenderTarget(hw, hh, rtOpts)

    this.aoMat.uniforms.tDepth.value = depthTexture
    this.aoMat.uniforms.uRes.value.set(hw, hh)
    this.blurMat.uniforms.tDepth.value = depthTexture
    this.compMat.uniforms.tAO.value = this.aoRT.texture
  }

  /** Render half-res depth + AO + separable bilateral blur, then multiply-composite onto the main framebuffer. */
  apply(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera, caps: Caps) {
    if (!this.enabled || this.intensity <= 0.001 || !this.depthRT || !this.aoRT || !this.blurRT) return

    // Hide section caps (added below, with their stencil) and highly transparent fluid meshes so they never cast false opaque AO.
    const hidden: THREE.Object3D[] = []
    const prevCapsVis = caps.group.visible
    caps.group.visible = false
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

    // 1. Half-res depth pass.
    scene.overrideMaterial = this.depthMat
    renderer.setRenderTarget(this.depthRT)
    renderer.autoClear = true
    renderer.clear(true, true, true)
    renderer.render(scene, camera)

    // Restore scene visibility and override material.
    scene.overrideMaterial = prevOverride
    caps.group.visible = prevCapsVis
    for (const o of hidden) o.visible = true

    // Cut faces are solid tissue: without them the hollow inside of a clipped mesh would shade its own section.
    renderer.autoClear = false
    caps.renderDepth(renderer, scene, camera)
    renderer.autoClear = true

    // 2. Half-res raw AO pass.
    this.aoMat.uniforms.uRadius.value = this.radius
    this.aoMat.uniforms.uIntensity.value = this.intensity
    this.aoMat.uniforms.uProj.value.copy(camera.projectionMatrix)
    this.aoMat.uniforms.uInvProj.value.copy(camera.projectionMatrixInverse)
    this.quadMesh.material = this.aoMat
    renderer.setRenderTarget(this.aoRT)
    renderer.render(this.quadScene, this.quadCam)

    // 3. Separable bilateral blur (horizontal -> blurRT, vertical -> aoRT).
    this.blurMat.uniforms.uNear.value = camera.near
    this.blurMat.uniforms.uFar.value = camera.far
    this.blurMat.uniforms.uRadius.value = this.radius
    this.quadMesh.material = this.blurMat

    this.blurMat.uniforms.tAO.value = this.aoRT.texture
    this.blurMat.uniforms.uDir.value.set(1 / this.width, 0)
    renderer.setRenderTarget(this.blurRT)
    renderer.render(this.quadScene, this.quadCam)

    this.blurMat.uniforms.tAO.value = this.blurRT.texture
    this.blurMat.uniforms.uDir.value.set(0, 1 / this.height)
    renderer.setRenderTarget(this.aoRT)
    renderer.render(this.quadScene, this.quadCam)

    // 4. Composite smoothed AO onto the main framebuffer (multiply RGB, keep alpha).
    this.quadMesh.material = this.compMat
    renderer.setRenderTarget(prevTarget)
    renderer.autoClear = false
    renderer.render(this.quadScene, this.quadCam)
    renderer.autoClear = prevAutoClear
  }

  dispose() {
    this.depthRT?.depthTexture?.dispose()
    this.depthRT?.dispose()
    this.aoRT?.dispose()
    this.blurRT?.dispose()
    this.depthMat.dispose()
    this.aoMat.dispose()
    this.blurMat.dispose()
    this.compMat.dispose()
    this.quadMesh.geometry.dispose()
  }
}
