import { useEffect, useRef } from 'react';
import { scrollState, subscribeFrame } from '../../engine/scrollStore';

interface AgentsSectionProps {
  active: boolean;
  agentsOpen: number;
  agentsTurn: number;
}

export function AgentsSection({ active, agentsOpen, agentsTurn }: AgentsSectionProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const isDocked = agentsOpen > 0.35;

  useEffect(() => {
    return subscribeFrame(() => {
      const el = stageRef.current;
      if (!el || !active || !isDocked) {
        scrollState.agentsStageRect.visible = false;
        return;
      }
      const rect = el.getBoundingClientRect();
      scrollState.agentsStageRect = {
        x: rect.left,
        y: rect.top,
        width: rect.width,
        height: rect.height,
        visible: rect.width > 10 && rect.height > 10,
      };
    });
  }, [active, isDocked]);

  return (
    <section id="mcp" className={`story__section agents ${active ? 'is-on' : ''}`} aria-label="Agentes de IA via MCP">
      <div className="agents__inner app-grid">
        <div className="agents__header">
          <h2 className="agents__heading t-h2">
            Conecte seu agente de IA via → MCP
          </h2>
          <div className="agents__copy">
            <p className="t-paragraph">
              Ele monta a sequência dentro do editor enquanto você mantém o controle da direção
            </p>
            <p className="agents__copy-indent t-paragraph">
              Entregue as capas, o briefing e as restrições.
            </p>
          </div>
        </div>

        {/* Floating agent pills before docking */}
        <div className={`agents__floating ${isDocked ? 'is-docked' : ''}`} aria-hidden={isDocked}>
          <span className="agents__float-pill" style={{ '--tilt': '-5deg' } as React.CSSProperties}>
            <span className="agents__dot agents__dot--claude" />
            Claude
          </span>
          <span className="agents__float-pill" style={{ '--tilt': '3deg' } as React.CSSProperties}>
            <span className="agents__dot agents__dot--gpt" />
            ChatGPT
          </span>
          <span className="agents__float-pill" style={{ '--tilt': '-2deg' } as React.CSSProperties}>
            <span className="agents__dot agents__dot--cursor" />
            Cursor
          </span>
        </div>

        {/* Docked interactive MCP chat + live editor simulation */}
        <div className={`agents__workspace ${isDocked ? 'is-open' : ''}`}>
          {/* Left: White MCP Chat Card */}
          <div className="agents__chat">
            <div className="agents__chat-header">
              <div className="agents__chat-title">
                <span className="agents__chat-pill">premotio × Claude</span>
              </div>
              <span className="agents__status">
                <span className="agents__status-dot" />
                Conectado
              </span>
            </div>

            <div className="agents__messages">
              <div className={`agents__turn ${agentsTurn >= 1 ? 'is-shown' : ''}`}>
                <div className="agents__user">Comece com Anel 07 e minhas nove capas.</div>
                <div className="agents__tool">
                  <code>premotio / add_shot</code>
                  <span>Anel 07, 9 capas</span>
                </div>
                <div className="agents__reply">Cena adicionada: Anel 07, 20 s</div>
                <div className="agents__toast">
                  <span>Claude alterou “Loop sem título”: adicionou 1 cena</span>
                  <strong>Desfazer</strong>
                </div>
              </div>

              <div className={`agents__turn ${agentsTurn >= 2 ? 'is-shown' : ''}`}>
                <div className="agents__user">Adicione mais duas cenas.</div>
                <div className="agents__tool">
                  <code>premotio / add_shot ×2</code>
                  <span>Anel 03, Anel 04</span>
                </div>
                <div className="agents__reply">Duas cenas adicionadas — 41,9 s no total</div>
                <div className="agents__toast">
                  <span>Claude alterou “Loop sem título”: adicionou 2 cenas</span>
                  <strong>Desfazer</strong>
                </div>
              </div>

              <div className={`agents__turn ${agentsTurn >= 3 ? 'is-shown' : ''}`}>
                <div className="agents__user">Aplique Whip entre as cenas.</div>
                <div className="agents__tool">
                  <code>premotio / update_shot</code>
                  <span>Transição Whip, 0,6 s</span>
                </div>
                <div className="agents__reply">As duas junções agora usam Whip</div>
                <div className="agents__toast">
                  <span>Claude alterou “Loop sem título”: 2 transições</span>
                  <strong>Desfazer</strong>
                </div>
              </div>

              {agentsTurn >= 4 && (
                <div className="agents__turn is-shown">
                  <div className="agents__user">Coloque minha trilha sonora por baixo.</div>
                  <div className="agents__tool">
                    <code>premotio / set_sound</code>
                    <span>Trilha 41,9 s · Fade out</span>
                  </div>
                </div>
              )}
            </div>

            <div className="agents__input">
              <span>
                {agentsTurn >= 4 ? 'Exportar prévia em 4K…' : 'Descreva uma alteração…'}
              </span>
              <span className="agents__send" aria-hidden="true">
                ↑
              </span>
            </div>
          </div>

          {/* Right: Live WebGL Editor Mockup with Timeline & Animated Claude Pointer */}
          <div className="agents__editor">
            <div className="agents__editor-bar">
              <span>Loop sem título</span>
              <span className="t-meta">{agentsTurn >= 2 ? '41,9 s' : '20,0 s'} · 60 FPS</span>
            </div>

            <div ref={stageRef} className="agents__editor-stage" aria-hidden="true">
              {/* Live WebGL Ring <-> Carousel + Whip swipe renders inside this stage */}
            </div>

            <div className="agents__timeline">
              <div className={`agents__clips ${agentsTurn >= 3 ? 'has-outline' : ''}`}>
                <div className="agents__clip">Anel 07 · 20s</div>
                {agentsTurn >= 2 && (
                  <>
                    <div className="agents__clip">Anel 03 · 11s</div>
                    <div className="agents__clip">Anel 04 · 10.9s</div>
                  </>
                )}
              </div>
              {agentsTurn >= 4 && (
                <div className="agents__audio-track">Trilha sonora · 41,9 s</div>
              )}

              {/* Animated Claude cursor */}
              <div
                className={`agents__hand ${agentsTurn >= 2 ? 'is-step-2' : ''} ${
                  agentsTurn >= 3 ? 'is-step-3' : ''
                }`}
                aria-hidden="true"
              >
                <span className="agents__hand-pointer" />
                <span className="agents__hand-tag">Claude</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
