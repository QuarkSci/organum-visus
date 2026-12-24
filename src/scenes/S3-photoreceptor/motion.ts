import type * as THREE from 'three'
import type { SceneCtx } from '@/contract'

type Motion = 'phototransduction' | 'disc-renewal' | 'melanosome-migration'

interface Model {
  rod: { x: number; base: number; tip: number; radius: number; terminalY: number }
  shiftRod(fraction: number): void
  migrate(amount: number): void
}

export function createAnimations(ctx: SceneCtx, tissue: THREE.Group, { rod, shiftRod, migrate }: Model) {
  const { THREE: T } = ctx
  const rodSid = 'rod-outer-segment'
  const channelSid = 'connecting-cilium'
  const terminalSid = 'photoreceptor-synapse'
  const rpeSid = 'rpe-cell'

  function cue(sid: string, geometry: THREE.BufferGeometry, parent: THREE.Group, opacity = 1) {
    const marker = new T.Mesh(geometry, ctx.material(sid, { opacity }))
    marker.userData.sid = sid
    marker.userData.helper = true
    parent.add(marker)
    return marker
  }

  const signal = new T.Group()
  const renewal = new T.Group()
  tissue.add(signal, renewal)

  const bead = new T.SphereGeometry(1, 12, 8)
  const hoop = new T.TorusGeometry(1, 0.13, 8, 20)
  const photons = Array.from({ length: 3 }, () => {
    const photon = cue(channelSid, bead, signal)
    photon.scale.set(0.3, 1.3, 0.3)
    return photon
  })
  const flash = cue(rodSid, hoop, signal)
  flash.rotation.x = Math.PI / 2
  const gates = Array.from({ length: 6 }, () => ({
    pore: cue(channelSid, hoop, signal),
    ion: cue(rodSid, bead, signal),
    plug: cue(channelSid, bead, signal),
  }))
  const waves = Array.from({ length: 3 }, () => {
    const wave = cue(rodSid, hoop, signal)
    wave.rotation.x = Math.PI / 2
    return wave
  })
  const released = Array.from({ length: 6 }, () => cue(terminalSid, bead, signal))

  const newDiscs = cue(rodSid, new T.CylinderGeometry(0.96, 0.96, 0.43, 20), renewal)
  const packet = new T.Group()
  renewal.add(packet)
  const fragment = new T.CylinderGeometry(0.89, 0.89, 0.11, 18)
  const lamellae = Array.from({ length: 4 }, (_, i) => {
    const lamella = cue(rodSid, fragment, packet)
    lamella.position.y = i * 0.17 - 0.26
    return lamella
  })
  const phagosome = cue(rpeSid, bead, packet, 0.58)
  phagosome.scale.set(1.2, 0.84, 1.2)

  const smooth = T.MathUtils.smoothstep
  let motion: Motion | undefined
  let elapsed = 0
  signal.visible = false
  renewal.visible = false

  function transduce(t: number) {
    photons.forEach((photon, i) => {
      const travel = T.MathUtils.clamp((t - i * 0.21) / 1.47, 0, 1)
      photon.visible = travel > 0 && travel < 1
      photon.position.set(rod.x - 2 + travel * 2, T.MathUtils.lerp(-10, 37 + i * 1.6, travel), 0.9)
    })
    flash.visible = t >= 1.35 && t < 3
    flash.position.set(rod.x, 39, 0)
    flash.scale.setScalar(1.1 + Math.sin(t * 13) * 0.21)

    gates.forEach(({ pore, ion, plug }, i) => {
      const angle = -0.95 + (i % 3) * 0.92
      const x = Math.sin(angle)
      const z = Math.cos(angle)
      const y = 32 + i * 2.1
      const close = smooth(t, 3 + i * 0.12, 4.2 + i * 0.12)
      pore.visible = t >= 2 && t < 6.1
      pore.position.set(rod.x + 1.08 * x, y, 1.08 * z)
      pore.rotation.y = angle
      pore.scale.setScalar(0.29 - close * 0.14)
      plug.visible = pore.visible && close > 0
      plug.position.copy(pore.position)
      plug.scale.setScalar(Math.max(0.01, close * 0.19))
      ion.visible = pore.visible && close < 0.86
      const drift = 2.5 - ((t * 1.2 + i * 0.28) % 1) * 1.53
      ion.position.set(rod.x + x * drift, y, z * drift)
      ion.scale.setScalar(0.14)
    })

    waves.forEach((wave, i) => {
      const travel = (t - 6 - i * 0.27) / 2.66
      wave.visible = travel >= 0 && travel <= 1
      wave.position.set(rod.x, T.MathUtils.lerp(36, rod.terminalY + 1.6, travel), 0)
      wave.scale.setScalar(1.31 + 0.63 * Math.exp(-Math.pow((wave.position.y + 0.12) / 4, 2)))
    })

    released.forEach((marker, i) => {
      const travel = ((t - 9) * 0.93 + i * 0.14) % 1
      marker.visible = t >= 9 && (i === 0 || t < 10.2 - i * 0.15)
      marker.position.set(rod.x + (i % 3 - 1) * 0.46, rod.terminalY - 0.3 - 1.6 * travel, 0.38 + (i % 2) * 0.42)
      marker.scale.setScalar(0.16 + 0.06 * (1 - travel))
    })
  }

  function renew(t: number) {
    const advance = smooth(t, 0.3, 7.7)
    shiftRod(advance * 4)
    newDiscs.visible = t < 6.8
    newDiscs.position.set(rod.x, rod.base + 0.34 + advance * 1.15, 0)
    newDiscs.scale.set(0.56 + 0.46 * smooth(t, 0, 2.3), 1, 0.56 + 0.46 * smooth(t, 0, 2.3))
    const ingest = smooth(t, 7, 10.1)
    const digest = smooth(t, 10.1, 11.9)
    packet.visible = t >= 6.5
    packet.position.set(rod.x + 1.78 * ingest, rod.tip - 0.5 + 4.1 * ingest, 1.7 * ingest)
    packet.rotation.z = -0.47 * ingest
    packet.scale.setScalar(1 - 0.58 * digest)
    phagosome.visible = ingest > 0.32
    for (const lamella of lamellae) lamella.scale.setScalar(1 - 0.97 * digest)
  }

  function stop() {
    if (motion === 'disc-renewal') shiftRod(0)
    if (motion === 'melanosome-migration') migrate(0)
    signal.visible = renewal.visible = false
    motion = undefined
  }

  return {
    start(next: Motion) {
      stop()
      elapsed = 0
      motion = next
      signal.visible = next === 'phototransduction'
      renewal.visible = next === 'disc-renewal'
    },
    stop,
    tick(dt: number) {
      if (!motion) return
      elapsed += dt
      if (motion === 'phototransduction') transduce(elapsed)
      if (motion === 'disc-renewal') renew(elapsed)
      if (motion === 'melanosome-migration') migrate(smooth(elapsed, 2, 5.9) * (1 - smooth(elapsed, 7, 10.5)))
    },
  }
}
