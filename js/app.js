// Arranque, máquina de estados (fio / transição / sala), entrada do
// utilizador, transição cosida entre cenas e medição de tempos de frame.
(() => {
  const $ = s => document.querySelector(s);
  const canvas = $("#cena");
  const parametros = new URLSearchParams(location.search);
  // Ecrãs táteis (telemóveis, tablets): qualidade baixa por omissão.
  FIO.toque = matchMedia("(pointer: coarse)").matches;
  const qualidade = {alta: parametros.has("q") ? parametros.get("q") !== "baixa" : !FIO.toque};
  FIO.qualidade = qualidade;
  FIO.movimentoReduzido = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const renderer = new THREE.WebGLRenderer({canvas, antialias: qualidade.alta, powerPreference: "high-performance"});
  renderer.setPixelRatio(Math.min(devicePixelRatio, qualidade.alta ? 2 : 1));
  renderer.setSize(innerWidth, innerHeight, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  // Sem tone mapping: os shaders próprios e os materiais do Three.js passam
  // todos pela mesma conversão linear → sRGB, dentro e fora das transições.
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = qualidade.alta;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.localClippingEnabled = true;

  const mundo = FIO.criarMundo(renderer, qualidade);
  const salas = {
    moda: FIO.criarSalaModa(renderer, qualidade),
    circuito: FIO.criarOficina(renderer, qualidade),
    contentores: FIO.criarArmazem(renderer, qualidade),
    site: FIO.criarQuarto(renderer, qualidade)
  };

  // -------------------------------------------------------------------
  // Transição: as duas cenas são desenhadas para render targets e um
  // shader de ecrã inteiro mistura-as com um padrão de pontos de costura
  // que avança como uma bainha, do centro para fora.
  // -------------------------------------------------------------------
  const tam = new THREE.Vector2();
  renderer.getDrawingBufferSize(tam);
  // Alvos lineares em meia precisão; a conversão para sRGB faz-se no fim,
  // no shader da transição.
  const rtA = new THREE.WebGLRenderTarget(tam.x, tam.y, {type: THREE.HalfFloatType});
  const rtB = new THREE.WebGLRenderTarget(tam.x, tam.y, {type: THREE.HalfFloatType});
  const ecra = new THREE.Scene();
  const camEcra = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  // Duas transições no mesmo shader:
  //  - modo 0 (entrar num nó): pontos de costura que avançam do centro,
  //  - modo 1 (sair por uma porta): um portal que se abre a partir da
  //    porta, com a imagem da sala a rodar em espiral à volta da abertura
  //    e um anel de luz com as cores do fio.
  const matTransicao = new THREE.ShaderMaterial({
    uniforms: {
      tA: {value: rtA.texture}, tB: {value: rtB.texture}, uP: {value: 0},
      uAspeto: {value: innerWidth / innerHeight}, uModo: {value: 0}, uCentro: {value: new THREE.Vector2(0.5, 0.5)}
    },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
    fragmentShader: `
      uniform sampler2D tA, tB;
      uniform float uP, uAspeto, uModo;
      uniform vec2 uCentro;
      varying vec2 vUv;
      vec2 rodar(vec2 v, float a) { float c = cos(a), s = sin(a); return vec2(c * v.x - s * v.y, s * v.x + c * v.y); }
      void main() {
        vec3 cor;
        if (uModo < 0.5) {
          vec2 q = (vUv - 0.5) * vec2(uAspeto, 1.0);
          // grelha de pontos de costura: cada célula tem um traço inclinado
          vec2 g = q * 22.0;
          vec2 c = fract(g) - 0.5;
          float traco = abs(c.x - c.y) < 0.18 ? 1.0 : 0.0;
          float limiar = length(floor(g) / 22.0) * 1.15 + 0.08 * fract(sin(dot(floor(g), vec2(12.9, 78.2))) * 43758.5);
          float frente = uP * 1.6;
          float revelado = step(limiar, frente - 0.06);
          float bainha = step(limiar, frente) * (1.0 - revelado) * traco;
          cor = mix(texture2D(tA, vUv).rgb, texture2D(tB, vUv).rgb, revelado);
          cor = mix(cor, vec3(0.6, 0.19, 0.21), bainha);
        } else {
          vec2 d = (vUv - uCentro) * vec2(uAspeto, 1.0);
          float r = length(d);
          float ang = atan(d.y, d.x);
          float raio = uP * uP * 2.4;
          float bordo = raio + 0.025 * sin(ang * 7.0 + uP * 18.0);
          // fora do portal a sala é sugada em espiral, mais perto do anel
          float torcao = (1.0 - smoothstep(0.0, 0.9, r - bordo)) * uP * 2.5;
          vec2 dA = rodar(d, torcao) * (1.0 + uP * 0.25 * exp(-(r - bordo) * 4.0));
          vec2 uvA = uCentro + dA / vec2(uAspeto, 1.0);
          // dentro, o fio aparece a rodar ao contrário até assentar
          vec2 dB = rodar(d, -(1.0 - uP) * 2.0 * exp(-r * 2.0));
          vec2 uvB = 0.5 + (uCentro - 0.5) * (1.0 - uP) + dB / vec2(uAspeto, 1.0);
          vec3 a = texture2D(tA, clamp(uvA, 0.0, 1.0)).rgb;
          vec3 b = texture2D(tB, clamp(uvB, 0.0, 1.0)).rgb;
          cor = mix(b, a, smoothstep(bordo - 0.01, bordo + 0.01, r));
          // anel de luz com as cores dos quatro fios
          float k = fract(ang / 6.2832 + uP);
          vec3 anelCor = k < 0.25 ? vec3(0.86, 0.5, 0.55) : k < 0.5 ? vec3(0.95, 0.55, 0.3) : k < 0.75 ? vec3(0.3, 0.45, 0.75) : vec3(0.7, 0.45, 0.25);
          float anel = exp(-pow((r - bordo) / 0.03, 2.0)) * (1.0 - smoothstep(0.85, 1.0, uP));
          cor += (anelCor * 1.5 + 0.4) * anel;
        }
        gl_FragColor = vec4(cor, 1.0);
        #include <colorspace_fragment>
      }`,
    depthTest: false, depthWrite: false
  });
  ecra.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), matTransicao));

  // Estado
  let estado = "fio";        // "fio" | "transicao" | "sala"
  let salaAtual = null;
  let transicao = null;      // {de, para, t, aoAcabar}
  let noAtivo = -1;
  let iniciado = false;

  // -------------------------------------------------------------------
  // Interface
  // -------------------------------------------------------------------
  const pontos = $("#pontos");
  mundo.nos.forEach((no, i) => {
    const b = document.createElement("button");
    b.innerHTML = `<i></i><span>${no.nome.split(" ")[0]}</span>`;
    b.title = `${i + 1}. ${no.nome}`;
    b.addEventListener("click", () => { mundo.irPara(i); atualizarBotaoLivre(); });
    pontos.appendChild(b);
  });

  function mostrarInterfaceFio(v) {
    $("#topo").hidden = false;
    $("#base").hidden = !v;
    $("#etiqueta").hidden = !v;
    $("#voltar").hidden = v;
    $("#marca").hidden = !v;
  }

  $("#comecar").addEventListener("click", () => {
    FIO.sons.iniciar();
    FIO.sons.ambienteFio(true);
    $("#abertura").hidden = true;
    mostrarInterfaceFio(true);
    iniciado = true;
  });
  $("#som").addEventListener("click", e => {
    const ligado = FIO.sons.alternar();
    e.currentTarget.textContent = ligado ? "Som: ligado" : "Som: desligado";
    e.currentTarget.setAttribute("aria-pressed", String(!ligado));
  });
  $("#qualidade").textContent = "Qualidade: " + (qualidade.alta ? "alta" : "baixa");
  $("#qualidade").addEventListener("click", () => {
    parametros.set("q", qualidade.alta ? "baixa" : "alta");
    location.search = parametros.toString();
  });
  $("#entrar").addEventListener("click", () => entrar(noAtivo));
  function atualizarBotaoLivre() {
    const l = mundo.livre();
    $("#livre").textContent = l ? "Voltar ao fio" : "Explorar livremente";
    $("#instrucoes").textContent = l
      ? "WASD ou setas para voar · Q e E para descer e subir · Shift mais rápido · arrastar para olhar · F volta ao fio"
      : "Roda do rato, setas ou arrastar para seguir o fio · 1 a 4 para saltar · Enter para entrar · F para explorar livremente";
  }
  $("#livre").addEventListener("click", e => { mundo.alternarLivre(); atualizarBotaoLivre(); e.currentTarget.blur(); });
  function recuar() {
    if (FIO.ui.fecharPainel()) return;
    if (estado === "sala" && salaAtual.escape && salaAtual.escape()) return;
    if (estado === "sala") sair();
  }
  $("#voltar").addEventListener("click", e => { recuar(); e.currentTarget.blur(); });
  if (FIO.toque) {
    $("#livre").hidden = true;
    $("#instrucoes").textContent = "Arrasta o dedo para seguir o fio · toca num nó para lá ir e outra vez para entrar";
  }
  $("#painel .fechar").addEventListener("click", () => FIO.ui.fecharPainel());

  function entrar(i) {
    if (estado !== "fio" || i < 0) return;
    if (mundo.livre()) { mundo.sairLivre(i); atualizarBotaoLivre(); }
    const sala = salas[mundo.nos[i].id];
    FIO.sons.clique(0.6);
    FIO.sons.ambienteFio(false);
    mostrarInterfaceFio(false);
    $("#topo").hidden = true;
    sala.entrar();
    iniciarTransicao(mundo, sala, () => { estado = "sala"; salaAtual = sala; $("#topo").hidden = false; }, 0);
  }

  // Sair de uma sala. Se vier de uma porta, o portal abre-se a partir dela.
  function sair(pontoPorta) {
    if (estado !== "sala") return;
    let centro = new THREE.Vector2(0.5, 0.5);
    if (pontoPorta && pontoPorta.isVector3) {
      const p = pontoPorta.clone().project(salaAtual.camera);
      if (p.z < 1) centro.set(Math.max(0.1, Math.min(0.9, p.x * 0.5 + 0.5)), Math.max(0.1, Math.min(0.9, p.y * 0.5 + 0.5)));
    }
    FIO.sons.ambienteSala(null);
    FIO.sons.portal();
    FIO.ui.fecharPainel();
    $("#telemovel").hidden = true;
    FIO.ui.dica("");
    FIO.ui.esconderMensagem();
    $("#mira").hidden = true;
    const sala = salaAtual;
    sala.sair();
    salaAtual = null;
    $("#voltar").hidden = true;
    iniciarTransicao(sala, mundo, () => {
      estado = "fio";
      mostrarInterfaceFio(true);
      FIO.sons.ambienteFio(true);
    }, 1, centro);
  }
  FIO.pedirSaida = ponto => sair(ponto);

  function iniciarTransicao(de, para, aoAcabar, modo = 0, centro = new THREE.Vector2(0.5, 0.5)) {
    estado = "transicao";
    transicao = {de, para, t: 0, aoAcabar, modo};
    matTransicao.uniforms.uModo.value = modo;
    matTransicao.uniforms.uCentro.value.copy(centro);
    if (modo === 0) FIO.sons.costuraInicio();
  }

  // -------------------------------------------------------------------
  // Entrada
  // -------------------------------------------------------------------
  const ndc = e => [(e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1];
  let arrasto = null;

  canvas.addEventListener("pointerdown", e => {
    if (!iniciado) return;
    canvas.setPointerCapture(e.pointerId);
    const [x, y] = ndc(e);
    if (estado === "fio") arrasto = {x: e.clientX, y: e.clientY, movido: 0, ux: e.clientX, uy: e.clientY};
    else if (estado === "sala") salaAtual.ponteiro("premir", x, y, e);
  });
  canvas.addEventListener("pointermove", e => {
    if (!iniciado) return;
    const [x, y] = ndc(e);
    if (estado === "fio") {
      if (arrasto) {
        const dx = e.clientX - arrasto.x, dy = e.clientY - arrasto.uy;
        arrasto.movido += Math.abs(dx) + Math.abs(dy);
        arrasto.x = e.clientX;
        arrasto.uy = e.clientY;
        if (mundo.livre()) mundo.olharLivre(dx, dy);
        else mundo.avancar(-dx * 0.00025);
      } else {
        FIO.ui.cursor(mundo.clicar(x, y) >= 0 ? "pointer" : "grab");
      }
    } else if (estado === "sala") salaAtual.ponteiro("mover", x, y, e);
  });
  canvas.addEventListener("pointerup", e => {
    if (!iniciado) return;
    const [x, y] = ndc(e);
    if (estado === "fio") {
      if (arrasto && arrasto.movido < 6) {
        const i = mundo.clicar(x, y);
        if (i >= 0) { if (i === noAtivo) entrar(i); else { mundo.irPara(i); atualizarBotaoLivre(); } }
      }
      arrasto = null;
    } else if (estado === "sala") salaAtual.ponteiro("soltar", x, y, e);
  });
  canvas.addEventListener("wheel", e => {
    e.preventDefault();
    if (estado === "fio" && iniciado) { if (mundo.livre()) mundo.rodaLivre(e.deltaY); else mundo.avancar(e.deltaY * 0.00005); }
    else if (estado === "sala" && salaAtual.roda) salaAtual.roda(e.deltaY);
  }, {passive: false});

  addEventListener("keydown", e => {
    if (!iniciado) return;
    if (e.key === "p" || e.key === "P") { perfVisivel = !perfVisivel; $("#perf").hidden = !perfVisivel; return; }
    if (e.key === "Escape") { recuar(); return; }
    if (estado === "fio") {
      if (e.code === "KeyF") { mundo.alternarLivre(); atualizarBotaoLivre(); return; }
      if (mundo.livre() && mundo.teclaLivre(e.code, true)) { e.preventDefault(); return; }
      if (e.key === "ArrowRight" || e.key === "ArrowUp") mundo.proximoNo(1);
      else if (e.key === "ArrowLeft" || e.key === "ArrowDown") mundo.proximoNo(-1);
      else if (e.key >= "1" && e.key <= "4") { mundo.irPara(Number(e.key) - 1); atualizarBotaoLivre(); }
      else if (e.key === "Enter" && noAtivo >= 0 && document.activeElement === document.body) entrar(noAtivo);
    } else if (estado === "sala" && salaAtual.tecla) {
      if (salaAtual.tecla(e.code, true)) e.preventDefault();
    }
  });
  addEventListener("keyup", e => {
    if (estado === "fio") mundo.teclaLivre(e.code, false);
    if (estado === "sala" && salaAtual.tecla) salaAtual.tecla(e.code, false);
  });

  // Em ecrãs ao alto (telemóvel) o campo de visão vertical aumenta, para
  // se continuar a ver para os lados como num ecrã largo.
  const camaras = [mundo.camera, ...Object.values(salas).map(x => x.camera)];
  camaras.forEach(c => { c.userData.fovBase = c.fov; });
  function ajustarCampo() {
    const aspeto = innerWidth / innerHeight;
    camaras.forEach(c => {
      const base = c.userData.fovBase;
      c.fov = aspeto >= 1.4 ? base : Math.min(100, 2 * Math.atan(Math.tan(base * Math.PI / 360) * 1.4 / aspeto) * 180 / Math.PI);
      c.updateProjectionMatrix();
    });
  }
  ajustarCampo();
  addEventListener("resize", () => {
    renderer.setSize(innerWidth, innerHeight, false);
    renderer.getDrawingBufferSize(tam);
    rtA.setSize(tam.x, tam.y);
    rtB.setSize(tam.x, tam.y);
    matTransicao.uniforms.uAspeto.value = innerWidth / innerHeight;
    mundo.redimensionar(innerWidth, innerHeight);
    Object.values(salas).forEach(s => s.redimensionar(innerWidth, innerHeight));
    ajustarCampo();
  });

  // -------------------------------------------------------------------
  // Medição (semana 12): tempos entre frames numa janela deslizante,
  // mediana e percentil 95. Tecla P mostra o painel.
  // -------------------------------------------------------------------
  const janela = [];
  let perfVisivel = false;
  let ultimoPerf = 0;
  function percentil(ordenado, p) {
    const i = Math.min(ordenado.length - 1, Math.floor(p * (ordenado.length - 1)));
    return ordenado[i];
  }
  function medir(ms, agora) {
    janela.push(ms);
    if (janela.length > 300) janela.shift();
    if (!perfVisivel || agora - ultimoPerf < 500) return;
    ultimoPerf = agora;
    const o = [...janela].sort((a, b) => a - b);
    const info = renderer.info;
    $("#perf").textContent =
      `cena: ${estado === "sala" ? Object.keys(salas).find(k => salas[k] === salaAtual) : "fio"}\n` +
      `mediana ${percentil(o, 0.5).toFixed(1)} ms · P95 ${percentil(o, 0.95).toFixed(1)} ms\n` +
      `chamadas ${info.render.calls} · triângulos ${info.render.triangles}\n` +
      `qualidade ${qualidade.alta ? "alta" : "baixa"} · ${tam.x}×${tam.y}`;
  }
  FIO.estatisticas = () => {
    const o = [...janela].sort((a, b) => a - b);
    return {n: o.length, mediana: percentil(o, 0.5), p95: percentil(o, 0.95)};
  };

  // -------------------------------------------------------------------
  // Ciclo
  // -------------------------------------------------------------------
  function desenhar(cenaObj, alvo, dt, tempo) {
    if (cenaObj.antesDeRenderizar) cenaObj.antesDeRenderizar(renderer, dt, tempo);
    renderer.setRenderTarget(alvo);
    renderer.render(cenaObj.scene, cenaObj.camera);
  }

  let anterior = performance.now();
  let tempo = 0;
  function ciclo(agora) {
    const ms = agora - anterior;
    anterior = agora;
    const dt = Math.min(0.05, ms / 1000);
    tempo += dt;
    medir(ms, agora);

    if (estado === "fio" || (estado === "transicao" && (transicao.de === mundo || transicao.para === mundo))) {
      noAtivo = mundo.atualizar(dt, tempo);
    }

    if (estado === "fio") {
      desenhar(mundo, null, dt, tempo);
      atualizarEtiqueta();
    } else if (estado === "sala") {
      salaAtual.atualizar(dt, tempo);
      desenhar(salaAtual, null, dt, tempo);
    } else {
      const {de, para} = transicao;
      if (de !== mundo) de.atualizar(dt, tempo);
      if (para !== mundo) para.atualizar(dt, tempo);
      const duracao = FIO.movimentoReduzido ? 0.35 : (transicao.modo === 1 ? 1.5 : 1.1);
      transicao.t += dt / duracao;
      const p = Math.min(1, transicao.t);
      if (transicao.modo === 0 && Math.floor(p * 14) !== Math.floor((p - dt / duracao) * 14)) FIO.sons.costuraPonto();
      desenhar(de, rtA, dt, tempo);
      desenhar(para, rtB, dt, tempo);
      matTransicao.uniforms.uP.value = transicao.modo === 1 ? p : p * p * (3 - 2 * p);
      renderer.setRenderTarget(null);
      renderer.render(ecra, camEcra);
      if (p >= 1) {
        if (transicao.modo === 0) FIO.sons.costuraFim();
        const f = transicao.aoAcabar;
        transicao = null;
        f();
      }
    }
    requestAnimationFrame(ciclo);
  }

  function atualizarEtiqueta() {
    const el = $("#etiqueta");
    [...pontos.children].forEach((b, i) => b.classList.toggle("ativo", i === noAtivo));
    $("#entrar").hidden = noAtivo < 0 || !iniciado;
    if (noAtivo < 0 || !iniciado) { el.style.opacity = 0; return; }
    const no = mundo.nos[noAtivo];
    const p = mundo.ecraDoNo(noAtivo);
    el.style.opacity = p.visivel ? 1 : 0;
    el.style.left = p.x + "px";
    el.style.top = p.y + "px";
    el.querySelector(".nome").textContent = no.nome;
    el.querySelector(".material").textContent = no.material;
    $("#entrar").textContent = `Entrar em ${no.nome.split(" ")[0]}`;
  }

  // Compilar os shaders de todas as cenas antes de mostrar o botão, para a
  // primeira entrada numa sala não engasgar.
  renderer.compile(mundo.scene, mundo.camera);
  Object.values(salas).forEach(s => renderer.compile(s.scene, s.camera));
  $("#comecar").disabled = false;
  $("#comecar").textContent = "Seguir o fio";
  requestAnimationFrame(ciclo);

  // Atalhos para testes automáticos (não interferem com a navegação).
  FIO.depurar = {mundo, salas, entrar, sair, estado: () => estado};
})();
