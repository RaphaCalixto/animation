import { useState, useEffect } from 'react';
import {
  scrollState,
  subscribeDiscrete,
  type StorySectionId,
} from '../../engine/scrollStore';
import { LibrarySection } from './LibrarySection';
import { CategoriesSection } from './CategoriesSection';
import { CustomizationSection } from './CustomizationSection';
import { DistortionSection } from './DistortionSection';
import { AgentsSection } from './AgentsSection';
import { DevicesSection } from './DevicesSection';
import { ExportSection } from './ExportSection';

interface StoryStageProps {
  storyRoomRef: React.RefObject<HTMLDivElement | null>;
  onExplorePresets: () => void;
}

interface DiscreteView {
  activeSection: StorySectionId;
  activeCategory: number;
  customStep: number;
  customBgIndex: number;
  customClosing: boolean;
  distortionMode: number;
  distortionAmount: number;
  exportAspectIndex: number;
  exportResIndex: number;
  exportFpsIndex: number;
  agentsOpen: number;
  agentsTurn: number;
}

export function StoryStage({ storyRoomRef, onExplorePresets }: StoryStageProps) {
  const [view, setView] = useState<DiscreteView>(() => ({
    activeSection: scrollState.activeSection,
    activeCategory: scrollState.activeCategory,
    customStep: scrollState.customStep,
    customBgIndex: scrollState.customBgIndex,
    customClosing: scrollState.customClosing,
    distortionMode: scrollState.distortionMode,
    distortionAmount: scrollState.distortionAmount,
    exportAspectIndex: scrollState.exportAspectIndex,
    exportResIndex: scrollState.exportResIndex,
    exportFpsIndex: scrollState.exportFpsIndex,
    agentsOpen: scrollState.agentsOpen,
    agentsTurn: scrollState.agentsTurn,
  }));

  useEffect(() => {
    return subscribeDiscrete((s) => {
      setView({
        activeSection: s.activeSection,
        activeCategory: s.activeCategory,
        customStep: s.customStep,
        customBgIndex: s.customBgIndex,
        customClosing: s.customClosing,
        distortionMode: s.distortionMode,
        distortionAmount: s.distortionAmount,
        exportAspectIndex: s.exportAspectIndex,
        exportResIndex: s.exportResIndex,
        exportFpsIndex: s.exportFpsIndex,
        agentsOpen: s.agentsOpen,
        agentsTurn: s.agentsTurn,
      });
    });
  }, []);

  return (
    <div id="top" className="story">
      <div ref={storyRoomRef} className="story__room">
        <div className="story__stage">
          <LibrarySection
            active={view.activeSection === 'library'}
            onExplorePresets={onExplorePresets}
          />
          <CategoriesSection
            active={view.activeSection === 'categories'}
            activeCategory={view.activeCategory}
          />
          <CustomizationSection
            active={view.activeSection === 'customization'}
            customStep={view.customStep}
            customBgIndex={view.customBgIndex}
            customClosing={view.customClosing}
          />
          <DistortionSection
            active={view.activeSection === 'distortion'}
            distortionMode={view.distortionMode}
            distortionAmount={view.distortionAmount}
          />
          <AgentsSection
            active={view.activeSection === 'agents'}
            agentsOpen={view.agentsOpen}
            agentsTurn={view.agentsTurn}
          />
          <DevicesSection active={view.activeSection === 'devices'} />
          <ExportSection
            active={view.activeSection === 'export'}
            aspectIndex={view.exportAspectIndex}
            resIndex={view.exportResIndex}
            fpsIndex={view.exportFpsIndex}
          />
        </div>
      </div>
    </div>
  );
}
