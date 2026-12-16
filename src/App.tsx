import { useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import Lenis from 'lenis';

import { WebGLStage } from './components/WebGLStage';
import { Preloader } from './components/chrome/Preloader';
import { Navbar } from './components/chrome/Navbar';
import { CookiePill } from './components/chrome/CookiePill';
import { ScrollRuler } from './components/ui/ScrollRuler';
import { StoryStage } from './components/sections/StoryStage';
import { HeroSection } from './components/sections/HeroSection';
import { ShortcutSection } from './components/sections/ShortcutSection';
import { PricingSection } from './components/sections/PricingSection';
import { StartSection } from './components/sections/StartSection';
import { FooterSection } from './components/sections/FooterSection';
import { InteractiveEditorModal } from './components/sections/InteractiveEditorModal';
import {
  clamp01,
  registerScrollController,
  scrollState,
  subscribeDiscrete,
  updateScrollMetrics,
  type StorySectionId,
} from './engine/scrollStore';

gsap.registerPlugin(ScrollTrigger, useGSAP);

export function App() {
  const appRef = useRef<HTMLDivElement | null>(null);
  const storyRoomRef = useRef<HTMLDivElement | null>(null);
  const lenisRef = useRef<Lenis | null>(null);

  const [navVisible, setNavVisible] = useState(false);
  const [modalMode, setModalMode] = useState<'studio' | 'auth' | null>(null);
  const [activeSection, setActiveSection] = useState<StorySectionId>(scrollState.activeSection);

  useGSAP(
    () => {
      const unsub = subscribeDiscrete((s) => {
        setActiveSection(s.activeSection);
      });

      const lenis = new Lenis({
        duration: 1.15,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
        touchMultiplier: 1.4,
      });
      lenisRef.current = lenis;

      registerScrollController((target, opts) => {
        lenis.scrollTo(target, {
          duration: opts?.duration ?? 1.15,
          offset: opts?.offset ?? 0,
        });
      }, storyRoomRef.current);

      const computeMetrics = (velocity = 0) => {
        const scrollY = window.scrollY || document.documentElement.scrollTop;
        const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);

        let storyProgress = 0;
        const room = storyRoomRef.current;
        if (room) {
          const rect = room.getBoundingClientRect();
          const roomTop = rect.top + scrollY;
          const scrollable = Math.max(1, room.offsetHeight - window.innerHeight);
          storyProgress = clamp01((scrollY - roomTop) / scrollable);
        }

        let startProgress = 0;
        const startEl = document.querySelector('#contato');
        if (startEl) {
          const rect = startEl.getBoundingClientRect();
          const vh = window.innerHeight;
          startProgress = clamp01((vh - rect.top) / (vh + rect.height));
        }

        let handoffProgress = 0;
        const handoffEl = document.querySelector('.handoff-layer');
        if (handoffEl) {
          const rect = handoffEl.getBoundingClientRect();
          const scrollable = Math.max(1, handoffEl.clientHeight - window.innerHeight);
          handoffProgress = clamp01(-rect.top / scrollable);
        }

        updateScrollMetrics({
          scrollY,
          maxScroll,
          storyProgress,
          startProgress,
          handoffProgress,
          velocity,
        });
      };

      lenis.on('scroll', (e) => {
        ScrollTrigger.update();
        computeMetrics(e.velocity);
      });

      const tick = (time: number) => {
        lenis.raf(time * 1000);
      };
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);

      const onResize = () => computeMetrics(0);
      window.addEventListener('resize', onResize);
      computeMetrics(0);

      return () => {
        unsub();
        window.removeEventListener('resize', onResize);
        gsap.ticker.remove(tick);
        lenis.destroy();
        lenisRef.current = null;
      };
    },
    { scope: appRef },
  );

  const openModal = (mode: 'studio' | 'auth') => {
    setModalMode(mode);
    lenisRef.current?.stop();
  };

  const closeModal = () => {
    setModalMode(null);
    lenisRef.current?.start();
  };

  return (
    <div ref={appRef}>
      <Preloader onReady={() => setNavVisible(true)} />
      <WebGLStage />
      <HeroSection active={activeSection === 'hero'} />
      <ShortcutSection active={activeSection === 'shortcut'} />
      <Navbar
        visible={navVisible}
        onOpenEditor={() => openModal('studio')}
        onOpenAuthInfo={() => openModal('auth')}
      />
      <ScrollRuler />

      <main>
        <StoryStage
          storyRoomRef={storyRoomRef}
          onExplorePresets={() => openModal('studio')}
        />
        <PricingSection
          onOpenEditor={() => openModal('studio')}
          onOpenAuthInfo={() => openModal('auth')}
        />
        <StartSection onOpenEditor={() => openModal('studio')} />
      </main>

      <FooterSection onOpenEditor={() => openModal('studio')} />
      <CookiePill />

      <InteractiveEditorModal
        open={modalMode !== null}
        mode={modalMode ?? 'studio'}
        onClose={closeModal}
      />
    </div>
  );
}

export default App;
