// Peças partilhadas pelas quatro salas: interface HTML, olhar com o rato,
// escolha de objectos por raycasting e construção de divisões.
window.FIO = window.FIO || {};

FIO.ui = (() => {
  const $ = s => document.querySelector(s);
  let aoFecharPainel = null;

  function painel(p, {aoFechar = null, extra = ""} = {}) {
    const el = $("#painel");
    const imgs = p.imagens.map(i =>
      `<figure><img src="${i.src}" alt="${i.alt}" loading="lazy"></figure>`).join("");
    const links = p.links.map(l =>
      `<a class="botao" href="${l.href}" ${l.download ? "download" : 'target="_blank" rel="noopener"'}>${l.texto}</a>`).join("");
    el.querySelector(".conteudo").innerHTML = `
      <p class="sobre">${p.data}</p>
      <h2>${p.titulo}</h2>
      <p class="papel"><b>O meu papel:</b> ${p.papel}</p>
      <p>${p.texto}</p>
      ${imgs ? `<div class="fotos">${imgs}</div>` : ""}
      ${p.creditos ? `<p class="creditos">${p.creditos}</p>` : ""}
      ${extra}
      ${links ? `<div class="links">${links}</div>` : ""}`;
    el.hidden = false;
    el.querySelector(".fechar").focus({preventScroll: true});
    aoFecharPainel = aoFechar;
  }

  function fecharPainel() {
    const el = $("#painel");
    if (el.hidden) return false;
    el.hidden = true;
    const f = aoFecharPainel;
    aoFecharPainel = null;
    if (f) f();
    return true;
  }

  let temporizador = null;
  function mensagem(texto, ms = 2600) {
    const el = $("#mensagem");
    el.textContent = texto;
    el.hidden = false;
    clearTimeout(temporizador);
    if (ms > 0) temporizador = setTimeout(() => { el.hidden = true; }, ms);
  }
  function esconderMensagem() { $("#mensagem").hidden = true; }

  // Em ecrãs táteis as dicas deixam de falar em teclas.
  function paraToque(t) {
    return t
      .replace(/WASD ou setas para andar/g, "toca no chão para andar")
      .replace(/Arrasta para olhar/g, "Arrasta o dedo para olhar")
      .replace(/arrastar para olhar/g, "arrasta o dedo para olhar")
      .replace(/\s*\((?:ou [^)]*|teclas? [^)]*|E para pegar|V|T)\)/g, "")
      .replace(/Esc para te levantares/g, "Voltar para te levantares")
      .replace(/Esc, WASD ou clique fora da tábua/g, "Toca fora da tábua ou em Voltar")
      .replace(/T, Esc ou WASD para voltar/g, "Voltar para sair desta vista")
      .replace(/Esc ou WASD para te levantares/g, "Voltar para te levantares")
      .replace(/Esc para fechar a caixa/g, "Voltar fecha a caixa")
      .replace(/ · T para ver de cima/g, "")
      .replace(/\bclica/g, "toca").replace(/\bClica/g, "Toca");
  }
  function dica(texto) {
    const el = $("#dica");
    if (texto && FIO.toque) texto = paraToque(texto);
    el.innerHTML = texto || "";
    el.hidden = !texto;
  }

  function cursor(tipo) { document.body.style.cursor = tipo; }

  return {painel, fecharPainel, mensagem, esconderMensagem, dica, cursor};
})();

// Olhar em volta arrastando o rato (ou o dedo), com limites de ângulo. A
// câmara fica parada; só a orientação muda.
FIO.Olhar = class {
  constructor(camera, {guinada = 0, inclinacao = 0, limiteGuinada = Math.PI, limiteInclinacao = 0.6} = {}) {
    this.camera = camera;
    this.guinada = guinada;
    this.inclinacao = inclinacao;
    this.alvoG = guinada;
    this.alvoI = inclinacao;
    this.base = guinada;
    this.limiteG = limiteGuinada;
    this.limiteI = limiteInclinacao;
    this.arrastar = false;
    this.moveu = 0;
  }
  premir(x, y) { this.arrastar = true; this.ux = x; this.uy = y; this.moveu = 0; }
  mover(x, y) {
    if (!this.arrastar) return;
    const dx = x - this.ux, dy = y - this.uy;
    this.ux = x; this.uy = y;
    this.moveu += Math.abs(dx) + Math.abs(dy);
    this.alvoG -= dx * 0.004;
    this.alvoI -= dy * 0.004;
    this.limitar();
  }
  soltar() { this.arrastar = false; return this.moveu; }
  // Orientar a câmara para um ponto: guinada e inclinação a partir do
  // vector de direcção (a câmara olha para -z quando os ângulos são 0).
  apontar(desde, alvo, imediato = false) {
    const d = alvo.clone().sub(desde);
    this.base = Math.atan2(-d.x, -d.z);
    this.alvoG = this.base;
    this.alvoI = Math.atan2(d.y, Math.hypot(d.x, d.z));
    if (imediato) { this.guinada = this.alvoG; this.inclinacao = this.alvoI; }
  }
  limitar() {
    if (this.limiteG < Math.PI) this.alvoG = Math.max(this.base - this.limiteG, Math.min(this.base + this.limiteG, this.alvoG));
    this.alvoI = Math.max(-this.limiteI, Math.min(this.limiteI, this.alvoI));
  }
  aplicar(dt) {
    const k = 1 - Math.exp(-dt * 10);
    this.guinada += (this.alvoG - this.guinada) * k;
    this.inclinacao += (this.alvoI - this.inclinacao) * k;
    // Ordem YXZ: primeiro a guinada à volta de y, depois a inclinação.
    this.camera.rotation.set(this.inclinacao, this.guinada, 0, "YXZ");
  }
};

// Raycasting a partir do pixel do rato, como na semana 10: o objecto
// atingido sobe na hierarquia até encontrar quem tem uma acção.
FIO.Selecionador = class {
  constructor(camera) {
    this.camera = camera;
    this.raycaster = new THREE.Raycaster();
    this.alvos = [];
    this.ndc = new THREE.Vector2();
  }
  registar(objeto, acao, nome = "") {
    objeto.userData.acao = acao;
    objeto.userData.nome = nome;
    this.alvos.push(objeto);
  }
  testar(ndcX, ndcY) {
    this.ndc.set(ndcX, ndcY);
    this.raycaster.setFromCamera(this.ndc, this.camera);
    const hits = this.raycaster.intersectObjects(this.alvos, true);
    for (const h of hits) {
      let o = h.object;
      while (o && !o.userData.acao) o = o.parent;
      if (o) return {objeto: o, ponto: h.point, uv: h.uv, distancia: h.distance, hit: h};
      return null; // o primeiro objecto bloqueia os de trás
    }
    return null;
  }
};

// Uma divisão: chão, quatro paredes e tecto, com materiais à escolha.
FIO.divisao = (largura, altura, fundo, {chao, parede, tecto}) => {
  const g = new THREE.Group();
  const pChao = new THREE.Mesh(new THREE.PlaneGeometry(largura, fundo), chao);
  pChao.rotation.x = -Math.PI / 2;
  pChao.receiveShadow = true;
  pChao.name = "chao";
  g.add(pChao);
  const pTecto = new THREE.Mesh(new THREE.PlaneGeometry(largura, fundo), tecto || parede);
  pTecto.rotation.x = Math.PI / 2;
  pTecto.position.y = altura;
  g.add(pTecto);
  const paredes = [
    [largura, 0, -fundo / 2, 0],
    [largura, 0, fundo / 2, Math.PI],
    [fundo, -largura / 2, 0, Math.PI / 2],
    [fundo, largura / 2, 0, -Math.PI / 2]
  ];
  paredes.forEach(([l, x, z, r]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(l, altura), parede);
    m.position.set(x, altura / 2, z);
    m.rotation.y = r;
    m.receiveShadow = true;
    g.add(m);
  });
  return {grupo: g, chao: pChao};
};

// Deslocação suave da câmara entre dois pontos de vista (posição e ponto
// para onde olha), com interpolação suavizada (smoothstep).
FIO.Viagem = class {
  constructor(camera, olhar) { this.camera = camera; this.olhar = olhar; this.ativa = null; }
  ir(posicao, alvo, duracao = 1.2, aoChegar = null) {
    this.ativa = {de: this.camera.position.clone(), para: posicao.clone(), alvo: alvo.clone(), t: 0, duracao, aoChegar,
      g0: this.olhar.guinada, i0: this.olhar.inclinacao};
    const tmp = new FIO.Olhar(this.camera);
    tmp.apontar(posicao, alvo, true);
    // escolher o caminho angular mais curto
    let dg = tmp.guinada - this.olhar.guinada;
    dg = Math.atan2(Math.sin(dg), Math.cos(dg));
    this.ativa.g1 = this.olhar.guinada + dg;
    this.ativa.i1 = tmp.inclinacao;
  }
  atualizar(dt) {
    const v = this.ativa;
    if (!v) return false;
    v.t = Math.min(1, v.t + dt / v.duracao);
    const k = v.t * v.t * (3 - 2 * v.t);
    this.camera.position.lerpVectors(v.de, v.para, k);
    this.olhar.guinada = this.olhar.alvoG = v.g0 + (v.g1 - v.g0) * k;
    this.olhar.inclinacao = this.olhar.alvoI = v.i0 + (v.i1 - v.i0) * k;
    this.camera.rotation.set(this.olhar.inclinacao, this.olhar.guinada, 0, "YXZ");
    if (v.t >= 1) {
      this.ativa = null;
      this.olhar.base = v.g1;
      if (v.aoChegar) v.aoChegar();
    }
    return true;
  }
};

FIO.caixa =(l, a, p, material, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(l, a, p), material);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
};

FIO.cilindro = (rTopo, rBase, a, material, x = 0, y = 0, z = 0, seg = 24) => {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rTopo, rBase, a, seg), material);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
};

FIO.mat = (cor, rugosidade = 0.7, metal = 0, extra = {}) =>
  new THREE.MeshStandardMaterial({color: cor, roughness: rugosidade, metalness: metal, ...extra});

// Andar em primeira pessoa dentro de uma sala: WASD ou setas, arrastar para
// olhar, roda do rato para avançar, clicar no chão para ir até lá (com um
// marcador no chão). Colisões de um círculo contra caixas no plano XZ.
FIO.Andar = class {
  constructor(camera, scene, {limites, obstaculos = [], altura = 1.62, velocidade = 2.2, piso = "madeira"}) {
    this.camera = camera;
    this.olhar = new FIO.Olhar(camera, {limiteGuinada: Math.PI, limiteInclinacao: 1.5});
    this.pos = new THREE.Vector3();
    this.destino = null;
    this.teclas = new Set();
    this.limites = limites;
    this.obstaculos = obstaculos;
    this.altura = altura;
    this.velocidade = velocidade;
    this.piso = piso;
    this.ativo = true;
    this.distancia = 0;
    this.raio = 0.3;
    this.marcador = new THREE.Mesh(new THREE.RingGeometry(0.16, 0.22, 32),
      new THREE.MeshBasicMaterial({color: 0xffffff, transparent: true, opacity: 0.8, depthWrite: false}));
    this.marcador.rotation.x = -Math.PI / 2;
    this.marcador.visible = false;
    this.marcador.raycast = () => {};
    scene.add(this.marcador);
  }
  colocar(pos, alvo) {
    this.pos.set(pos.x, 0, pos.z);
    this.camera.position.set(pos.x, this.altura, pos.z);
    this.olhar.apontar(this.camera.position, alvo, true);
    this.olhar.aplicar(1);
    this.parar();
    this.ativo = true;
  }
  // depois de uma viagem automática da câmara, continuar a andar dali
  retomar() {
    this.pos.set(this.camera.position.x, 0, this.camera.position.z);
    this.colidir(this.pos);
    this.olhar.base = this.olhar.guinada;
    this.ativo = true;
  }
  parar() { this.destino = null; this.teclas.clear(); this.marcador.visible = false; }
  ir(p) {
    this.destino = new THREE.Vector3(p.x, 0, p.z);
    this.colidir(this.destino);
    this.marcador.position.set(this.destino.x, 0.01, this.destino.z);
    this.marcador.visible = true;
  }
  roda(d) {
    const frente = new THREE.Vector3(-Math.sin(this.olhar.guinada), 0, -Math.cos(this.olhar.guinada));
    this.pos.addScaledVector(frente, -d * 0.0015);
    this.colidir(this.pos);
  }
  tecla(codigo, premida) {
    const usadas = ["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"];
    if (!usadas.includes(codigo)) return false;
    if (premida) this.teclas.add(codigo); else this.teclas.delete(codigo);
    return true;
  }
  aMexer() { return this.teclas.size > 0; }
  colidir(p) {
    const L = this.limites, r = this.raio;
    p.x = Math.max(L.x0 + r, Math.min(L.x1 - r, p.x));
    p.z = Math.max(L.z0 + r, Math.min(L.z1 - r, p.z));
    for (const o of this.obstaculos) {
      const cx = Math.max(o.x0, Math.min(o.x1, p.x));
      const cz = Math.max(o.z0, Math.min(o.z1, p.z));
      const dx = p.x - cx, dz = p.z - cz;
      const d = Math.hypot(dx, dz);
      if (d < r) {
        if (d > 1e-5) { p.x = cx + dx / d * r; p.z = cz + dz / d * r; }
        else p.z = o.z1 + r;
      }
    }
  }
  atualizar(dt) {
    this.olhar.aplicar(dt);
    if (!this.ativo) return;
    const g = this.olhar.guinada;
    const frente = new THREE.Vector3(-Math.sin(g), 0, -Math.cos(g));
    const direita = new THREE.Vector3(-frente.z, 0, frente.x);
    const v = new THREE.Vector3();
    const t = this.teclas;
    if (t.has("KeyW") || t.has("ArrowUp")) v.add(frente);
    if (t.has("KeyS") || t.has("ArrowDown")) v.sub(frente);
    if (t.has("KeyD") || t.has("ArrowRight")) v.add(direita);
    if (t.has("KeyA") || t.has("ArrowLeft")) v.sub(direita);
    if (v.lengthSq() > 0) { this.destino = null; this.marcador.visible = false; }
    else if (this.destino) {
      v.set(this.destino.x - this.pos.x, 0, this.destino.z - this.pos.z);
      if (v.length() < 0.12) { this.destino = null; this.marcador.visible = false; v.set(0, 0, 0); }
    }
    const antes = this.pos.clone();
    if (v.lengthSq() > 0) v.normalize().multiplyScalar(this.velocidade * dt);
    this.pos.add(v);
    this.colidir(this.pos);
    const andado = this.pos.distanceTo(antes);
    // se o caminho está bloqueado, desiste do destino
    if (this.destino && v.lengthSq() > 0 && andado < v.length() * 0.2) { this.destino = null; this.marcador.visible = false; }
    this.distancia += andado;
    if (this.distancia > 0.7) { this.distancia = 0; FIO.sons.passo(this.piso); }
    const balanco = andado > 0 && !FIO.movimentoReduzido ? Math.sin(performance.now() * 0.011) * 0.02 : 0;
    const c = this.camera.position;
    c.x = this.pos.x;
    c.z = this.pos.z;
    c.y += (this.altura + balanco - c.y) * Math.min(1, dt * 6);
    if (this.marcador.visible) this.marcador.scale.setScalar(1 + 0.15 * Math.sin(performance.now() * 0.008));
  }
};

// Porta de saída: aro, folha numa dobradiça e, por trás, um portal com as
// cores do fio a rodar. Clicar na porta (ou chegar-se a ela) abre-a e
// pede a saída da sala com o efeito de portal.
FIO.Porta = class {
  constructor(scene, sel, {x, z, ry, aoSair, corFolha = 0x7a5a42, corAro = 0xf2eee6}) {
    const LP = 0.92, AP = 2.1;
    this.aoSair = aoSair;
    this.aberta = false;
    this.angulo = 0;
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = ry;
    this.grupo = g;
    const aro = FIO.mat(corAro, 0.5);
    g.add(FIO.caixa(0.08, AP + 0.08, 0.1, aro, -LP / 2 - 0.04, (AP + 0.08) / 2, 0.03));
    g.add(FIO.caixa(0.08, AP + 0.08, 0.1, aro, LP / 2 + 0.04, (AP + 0.08) / 2, 0.03));
    g.add(FIO.caixa(LP + 0.16, 0.08, 0.1, aro, 0, AP + 0.04, 0.03));
    this.matPortal = new THREE.ShaderMaterial({
      uniforms: {uTempo: {value: 0}, uAbertura: {value: 0}},
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        uniform float uTempo;
        uniform float uAbertura;
        varying vec2 vUv;
        void main() {
          vec2 p = (vUv - 0.5) * vec2(0.92, 2.1);
          float r = length(p);
          float a = atan(p.y, p.x);
          float espiral = sin(a * 3.0 + r * 9.0 - uTempo * 3.0);
          // as cores dos quatro fios: lã, cobre, aço, madeira
          vec3 la = vec3(0.86, 0.5, 0.55), cobre = vec3(0.95, 0.55, 0.3);
          vec3 aco = vec3(0.3, 0.45, 0.75), madeira = vec3(0.7, 0.45, 0.25);
          float k = fract(a / 6.2832 + r * 0.6 - uTempo * 0.08) * 4.0;
          vec3 c = k < 1.0 ? mix(la, cobre, k) : k < 2.0 ? mix(cobre, aco, k - 1.0) : k < 3.0 ? mix(aco, madeira, k - 2.0) : mix(madeira, la, k - 3.0);
          c *= 0.75 + 0.35 * espiral;
          c += vec3(1.0, 0.95, 0.85) * exp(-r * 4.0) * (1.2 + uAbertura);
          gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
        }`
    });
    const portal = new THREE.Mesh(new THREE.PlaneGeometry(LP, AP), this.matPortal);
    portal.position.set(0, AP / 2, -0.005);
    g.add(portal);
    this.dobradica = new THREE.Group();
    this.dobradica.position.set(-LP / 2, 0, 0.03);
    const folha = FIO.caixa(LP, AP, 0.04, FIO.mat(corFolha, 0.55), LP / 2, AP / 2, 0);
    this.dobradica.add(folha);
    // almofadas da porta e puxador
    [[0.55, 1.45], [0.55, 0.6]].forEach(([y, h]) =>
      this.dobradica.add(FIO.caixa(LP - 0.24, h * 0.55, 0.01, FIO.mat(corFolha, 0.5), LP / 2, y * AP * 0.55 + 0.25, 0.024)));
    this.dobradica.add(FIO.caixa(0.12, 0.025, 0.05, FIO.mat(0xc8a46a, 0.25, 1), LP - 0.12, 1.0, 0.045));
    g.add(this.dobradica);
    const placa = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.15),
      new THREE.MeshBasicMaterial({map: FIO.texturas.etiqueta("Voltar ao fio", {fundo: "#2b2320", cor: "#f3e7da", l: 512, a: 124, tam: 58})}));
    placa.position.set(0, AP + 0.25, 0.04);
    g.add(placa);
    scene.add(g);
    sel.registar(g, () => this.abrir(), "porta");
    this.centro = new THREE.Vector3(x, 1.05, z);
  }
  reiniciar() { this.aberta = false; this.angulo = 0; this.dobradica.rotation.y = 0; this.matPortal.uniforms.uAbertura.value = 0; }
  perto(p) { return Math.hypot(p.x - this.centro.x, p.z - this.centro.z) < 0.62; }
  abrir() {
    if (this.aberta) return;
    this.aberta = true;
    FIO.sons.porta();
    setTimeout(() => this.aoSair(this.centro.clone()), 650);
  }
  atualizar(dt, tempo) {
    this.matPortal.uniforms.uTempo.value = tempo;
    const alvo = this.aberta ? 1 : 0;
    this.angulo += (alvo - this.angulo) * Math.min(1, dt * 4);
    this.dobradica.rotation.y = -1.7 * this.angulo;
    this.matPortal.uniforms.uAbertura.value = this.angulo;
  }
};
