import { Canvas } from '@react-three/fiber'
import { Suspense, useState } from 'react'
import PortalScene from './components/scenes/PortalScene'
import PastScene from './components/scenes/PastScene'
import PresentScene from './components/scenes/PresentScene'
import FutureScene from './components/scenes/FutureScene'
import LandingPage from './components/LandingPage'
import WarpTransition from './components/WarpTransition'
import TimeWarp from './components/TimeWarp'
import PresentWarp from './components/PresentWarp'
import FutureWarp from './components/FutureWarp'
import TimelineBar from './components/TimelineBar'

const CANVAS_STYLE = {
  position: 'fixed', top: 0, left: 0,
  width: '100%', height: '100%',
  touchAction: 'none',
}

export default function App() {
  const [phase, setPhase] = useState('landing')
  // landing → warp → portal → timewarp → past → presentwarp → present → futurewarp → future → (home)

  const eraPhase = phase === 'past' ? 'past' : phase === 'present' ? 'present' : phase === 'future' ? 'future' : null

  return (
    <>
      {eraPhase && <TimelineBar currentEra={eraPhase} />}
      {phase === 'landing' && (
        <LandingPage onEnter={() => setPhase('warp')} />
      )}

      {phase === 'warp' && (
        <WarpTransition onDone={() => setPhase('portal')} />
      )}

      {phase === 'timewarp' && (
        <TimeWarp onDone={() => setPhase('past')} />
      )}

      {phase === 'presentwarp' && (
        <PresentWarp onDone={() => setPhase('present')} />
      )}

      {phase === 'futurewarp' && (
        <FutureWarp onDone={() => setPhase('future')} />
      )}

      {phase === 'portal' && (
        <Canvas style={{ ...CANVAS_STYLE, background: '#000' }}
          camera={{ position: [0, 0, 7], fov: 75 }}
          gl={{ alpha: true, antialias: true }} dpr={[1, 2]}>
          <Suspense fallback={null}>
            <PortalScene onEnterPast={() => setPhase('timewarp')} />
          </Suspense>
        </Canvas>
      )}

      {phase === 'past' && (
        <Canvas style={{ ...CANVAS_STYLE, background: '#0a0500' }}
          camera={{ position: [0, 1, 12], fov: 75 }}
          gl={{ alpha: true, antialias: true }} dpr={[1, 2]}>
          <Suspense fallback={null}>
            <PastScene onNext={() => setPhase('presentwarp')} />
          </Suspense>
        </Canvas>
      )}

      {phase === 'present' && (
        <Canvas style={{ ...CANVAS_STYLE, background: '#000810' }}
          camera={{ position: [0, 0.5, 10], fov: 75 }}
          gl={{ alpha: true, antialias: true }} dpr={[1, 2]}>
          <Suspense fallback={null}>
            <PresentScene onNext={() => setPhase('futurewarp')} />
          </Suspense>
        </Canvas>
      )}

      {phase === 'future' && (
        <Canvas style={{ ...CANVAS_STYLE, background: '#080410' }}
          camera={{ position: [0, 0.5, 11], fov: 75 }}
          gl={{ alpha: true, antialias: true }} dpr={[1, 2]}>
          <Suspense fallback={null}>
            <FutureScene onHome={() => setPhase('landing')} />
          </Suspense>
        </Canvas>
      )}
    </>
  )
}