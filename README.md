# premotio — Design pronto transformado em motion refinado

Réplica em **React + TypeScript + Three.js + GSAP + Lenis** da experiência de scroll e palco WebGL 3D do [premotio.com](https://premotio.com/), adaptada para o Português (PT-BR) e com um acervo 100% autoral de **9 capas verticais (`3:4`)** entre **séries, filmes, livros, animes e jogos**.

![Hero Interativo — Design já pronto. Agora faça ele (mover)](./docs/screenshots/01-hero.png)

---

## Destaques & Animações

- **Hero Interativo com Física de Cursor (20 cards 3D)**: Cards `3:4` distribuídos por toda a tela que cruzam a tipografia com `mix-blend-mode: difference` e reagem ao movimento do mouse com impulso radial, torque 3D, dobramento aerodinâmico e *motion blur* direcional cromático de 7 taps + *wake* espectral de 16 taps.
- **Anel Radial 3D Giratório**: Ao iniciar o scroll, os cards convergem sobre o fundo `#f5f5f7` em uma roda radial de 38 cartões inclinados a `22°`, decolando em seguida para a parede da Biblioteca.
- **Biblioteca (`Comece pela melhor parte`)**: Parede *masonry* inclinada com recorte limpo à esquerda e fileiras alternando direção no scroll, seguida por transição em arco *S-curve* até *Categorias*.
- **7 Formações 3D em Categorias (cantos 90° retos)**: `Carrosséis`, `Anéis`, `Grades`, `Rolos`, `Campos`, `Revelações` e `Trilhas`, navegáveis por scroll ou clique na régua lateral.
- **Pegue o atalho (`Shortcut`)**: Leque central de 9 cartões com *jelly spring* enquanto o título horizontal cruza a tela com inversão `mix-blend-mode: difference`.
- **Personalização & Distorção**: Troca de mídia, overlay tipográfico (`Nova temporada`), *wipes* verticais de fundo clicáveis (`Obsidiana`, `Creme`, `Ultravioleta`, `Carmesim`), roseta 3D com timeline e shaders pós-processados em tela cheia (`Bend`, `Prism`, `Flare`, `Tunnel`).
- **Agentes de IA via MCP**: Simulação interativa de chat (`premotio × Claude`) sincronizada ao vivo com um palco WebGL 3D dentro da janela `Loop sem título`.
- **Dispositivos 3D, Exportar, Preços & Estúdio**: 3 smartphones 3D com giro `-520° → 0°` e inclinação ao cursor, moldura de exportação que alterna entre `9:16 → 1:1 → 16:9` com explosão radial, tabela de preços com dígitos rolantes, segundo campo interativo de 20 cards no CTA final e modal interativo para explorar as 9 capas.

---

## Galeria de Screenshots

### Anel Radial 3D & Biblioteca

| Anel Radial 3D (`22°`) | Biblioteca (`Comece pela melhor parte`) |
| :---: | :---: |
| ![Anel Radial 3D](./docs/screenshots/02-radial-ring.png) | ![Biblioteca](./docs/screenshots/03-library.png) |

### As 7 Formações de Categorias

| 01 · Carrosséis | 02 · Anéis |
| :---: | :---: |
| ![Carrosséis](./docs/screenshots/04-categories-carrosseis.png) | ![Anéis](./docs/screenshots/05-categories-aneis.png) |

| 03 · Grades | 04 · Rolos |
| :---: | :---: |
| ![Grades](./docs/screenshots/06-categories-grades.png) | ![Rolos](./docs/screenshots/07-categories-rolos.png) |

| 05 · Campos | 06 · Revelações |
| :---: | :---: |
| ![Campos](./docs/screenshots/08-categories-campos.png) | ![Revelações](./docs/screenshots/09-categories-revelacoes.png) |

| 07 · Trilhas | MCP Ao Vivo (`premotio × Claude`) |
| :---: | :---: |
| ![Trilhas](./docs/screenshots/10-categories-trilhas.png) | ![MCP Ao Vivo](./docs/screenshots/11-mcp-live.png) |

---

## Acervo Autoral (9 Capas `3:4`)

| # | Título | Mídia | Subtítulo |
| :---: | :--- | :--- | :--- |
| `01` | **Sinal Zero** | Série | Sci-Fi Neo-Noir · 8 episódios |
| `02` | **Horizonte de Sal** | Filme | Cinema Autoral · 134 min |
| `03` | **Kaze no Kiroku** | Anime | Longa-metragem · 118 min |
| `04` | **Cinzas do Eclipse** | Jogo | RPG Dark Fantasy · Edição Colecionador |
| `05` | **A Geometria do Silêncio** | Livro | Edição Suíça Capa Dura · 312 págs. |
| `06` | **Maré Nocturna** | Série | Suspense Nórdico · Temporada 02 |
| `07` | **Protocolo Akatsuki** | Anime | OVA Sci-Fi Retrô · Remaster 4K |
| `08` | **Veludo & Mercúrio** | Filme | Thriller Neo-Noir · Seleção Oficial |
| `09` | **Odisseia de Vidro** | Jogo | Aventura Surreal Indie · Trilha Original |

---

## Stack Tecnológica

- **React 19** + **TypeScript** + **Vite 6**
- **Three.js** (`WebGLRenderTarget`, shaders GLSL customizados para cards e pós-processamento espectral de 16 taps, além de modelos 3D procedurais em `DevicesRig`)
- **GSAP + ScrollTrigger (`@gsap/react`)**
- **Lenis** (smooth scroll sincronizado ao ticker do GSAP + régua interativa em canvas na lateral direita)

---

## Como Executar Localmente

```bash
git clone https://github.com/RaphaCalixto/animation.git
cd animation
npm install
npm run dev
```

> **Windows PowerShell**: caso a política de execução bloqueie `npm`, utilize `npm.cmd install` e `npm.cmd run dev`.

Para gerar o build de produção:

```bash
npm run build
```
