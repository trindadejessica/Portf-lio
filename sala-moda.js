// Nó 1, moda: um atelier com quadros de cortiça cheios de croquis a lápis,
// uma mesa de corte com um molde de tecido estendido e uma máquina de
// costura. Sentar à máquina e carregar no pedal faz a máquina coser; ao fim
// de alguns pontos o projecto revela-se.
window.FIO = window.FIO || {};

FIO.criarSalaModa = (renderer, qualidade) => {
  const T = FIO.texturas;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x2a2522);
  const camera = new THREE.PerspectiveCamera(68, innerWidth / innerHeight, 0.05, 60);
  const sel = new FIO.Selecionador(camera);

  const L = 12, A = 3.4, F = 10;

  // Chão: betão afagado num cinzento quente, para que os papéis claros e o
  // tecido verde-água se destaquem. Paredes de estuque claro.
  const texChao = T.betao();
  texChao.repeat.set(3, 3);
  const {grupo: sala} = FIO.divisao(L, A, F, {
    chao: FIO.mat(0xb7a89a, 0.42, 0, {map: texChao}),
    parede: FIO.mat(0xefe6da, 0.95),
    tecto: FIO.mat(0xf7f2ea, 1)
  });
  scene.add(sala);
  // rodapé
  [[-F / 2 + 0.01, 0, L], [F / 2 - 0.01, Math.PI, L]].forEach(([z, r, l]) => {
    const m = FIO.caixa(l, 0.1, 0.02, FIO.mat(0xd9cbb9, 0.8), 0, 0.05, z);
    scene.add(m);
  });

  // Luz. Há três fontes que se vêem na sala e explicam a iluminação:
  //  - o sol entra pela janela grande da parede esquerda (luz direccional
  //    com sombras, um feixe visível com pó a flutuar e a mancha no chão),
  //  - dois candeeiros pendentes sobre a mesa de corte,
  //  - o candeeiro de braço sobre a máquina de costura.
  // A luz hemisférica é fraca: só o suficiente para as sombras não ficarem
  // pretas.
  scene.add(new THREE.HemisphereLight(0xfff2e2, 0xa89888, 1.3));
  const JAN = {z: 0.6, y: 1.8, l: 3.0, a: 1.8};
  const DIR_SOL = new THREE.Vector3(11, -7, -0.7).normalize(); // de fora para dentro
  // A parede da janela é refeita em quatro pedaços à volta do vão, e as
  // paredes e o tecto fazem sombra: assim o sol só entra pela janela.
  const matParede = sala.children[2].material;
  sala.remove(sala.children.find(o => Math.abs(o.position.x + L / 2) < 0.01 && o.geometry.parameters.width === F));
  const z0j = JAN.z - JAN.l / 2, z1j = JAN.z + JAN.l / 2, y0j = JAN.y - JAN.a / 2, y1j = JAN.y + JAN.a / 2;
  [[z0j - (-F / 2), A, (-F / 2 + z0j) / 2, A / 2], [F / 2 - z1j, A, (z1j + F / 2) / 2, A / 2],
   [JAN.l, y0j, JAN.z, y0j / 2], [JAN.l, A - y1j, JAN.z, (A + y1j) / 2]].forEach(([l, a, z, y]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(l, a), matParede);
    m.position.set(-L / 2, y, z);
    m.rotation.y = Math.PI / 2;
    m.receiveShadow = true;
    sala.add(m);
  });
  sala.children.forEach(o => { if (o.name !== "chao") o.castShadow = true; });
  const sol = new THREE.DirectionalLight(0xfff0d6, qualidade.alta ? 5.0 : 1.6);
  sol.position.set(-L / 2, JAN.y, JAN.z).addScaledVector(DIR_SOL, -8);
  sol.target.position.set(-L / 2, JAN.y, JAN.z).addScaledVector(DIR_SOL, 3);
  sol.castShadow = qualidade.alta;
  sol.shadow.mapSize.set(2048, 2048);
  Object.assign(sol.shadow.camera, {left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 32});
  sol.shadow.normalBias = 0.02;
  sol.shadow.bias = -0.0005;
  scene.add(sol, sol.target);

  // A janela: vidro que brilha (céu lá fora) e caixilho de madeira em cruz.
  // o vidro fica um pouco para fora do vão, para não fazer sombra
  const janela = new THREE.Mesh(new THREE.PlaneGeometry(JAN.l, JAN.a), new THREE.MeshBasicMaterial({color: 0xfffaf0}));
  janela.position.set(-L / 2 - 0.05, JAN.y, JAN.z);
  janela.rotation.y = Math.PI / 2;
  scene.add(janela);
  const caixilho = FIO.mat(0x6b5446, 0.6);
  [[0, JAN.a / 2, JAN.l + 0.1, 0.07], [0, -JAN.a / 2, JAN.l + 0.1, 0.07], [0, 0, 0.06, JAN.a], [0, 0, JAN.l, 0.05],
   [-JAN.l / 2, 0, 0.07, JAN.a], [JAN.l / 2, 0, 0.07, JAN.a]].forEach(([dz, dy, l, a]) => {
    scene.add(FIO.caixa(0.06, a, l, caixilho, -L / 2 + 0.04, JAN.y + dy, JAN.z + dz));
  });
  scene.add(FIO.caixa(0.22, 0.05, JAN.l + 0.2, FIO.mat(0xefe6da, 0.7), -L / 2 + 0.1, JAN.y - JAN.a / 2 - 0.03, JAN.z)); // parapeito

  // O feixe de sol: um volume entre o vidro e a mancha no chão, desenhado
  // com mistura aditiva e uma transparência que desvanece com a distância
  // à janela e junto às arestas.
  const cantos = [[-JAN.a / 2, -JAN.l / 2], [-JAN.a / 2, JAN.l / 2], [JAN.a / 2, JAN.l / 2], [JAN.a / 2, -JAN.l / 2]]
    .map(([dy, dz]) => new THREE.Vector3(-L / 2 + 0.03, JAN.y + dy, JAN.z + dz));
  const noChao = cantos.map(c => c.clone().addScaledVector(DIR_SOL, c.y / -DIR_SOL.y));
  const vb = [], uvb = [];
  for (let i = 0; i < 4; i += 1) {
    const a0 = cantos[i], a1 = cantos[(i + 1) % 4], b0 = noChao[i], b1 = noChao[(i + 1) % 4];
    [a0, a1, b1, a0, b1, b0].forEach(v => vb.push(v.x, v.y, v.z));
    uvb.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1);
  }
  const geoFeixe = new THREE.BufferGeometry();
  geoFeixe.setAttribute("position", new THREE.Float32BufferAttribute(vb, 3));
  geoFeixe.setAttribute("uv", new THREE.Float32BufferAttribute(uvb, 2));
  const feixe = new THREE.Mesh(geoFeixe, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      varying vec2 vUv;
      void main() {
        float borda = smoothstep(0.0, 0.25, vUv.x) * smoothstep(1.0, 0.75, vUv.x);
        float a = (1.0 - vUv.y * 0.7) * borda * 0.06;
        gl_FragColor = vec4(vec3(1.0, 0.92, 0.78) * a, 1.0);
      }`
  }));
  feixe.raycast = () => {};
  scene.add(feixe);
  // Pó que entra de fora pela janela e desce devagar ao longo do feixe:
  // cada grão tem um ponto (u, v) no vidro e avança k de 0 (lá fora) a 1
  // (no chão); quando chega ao fim recomeça lá fora.
  const NPO = 320;
  const po = new Float32Array(NPO * 3);
  const rpo = T.aleatorio(91);
  const graos = [];
  for (let i = 0; i < NPO; i += 1) graos.push({u: rpo(), v: rpo(), k: rpo() * 1.1 - 0.1, vel: 0.025 + rpo() * 0.03, fase: rpo() * 6.28});
  function posicaoGrao(g, tempo, alvo) {
    const topo = cantos[0].clone().lerp(cantos[3], g.u).lerp(cantos[1].clone().lerp(cantos[2], g.u), g.v);
    const fundo = noChao[0].clone().lerp(noChao[3], g.u).lerp(noChao[1].clone().lerp(noChao[2], g.u), g.v);
    alvo.lerpVectors(topo, fundo, g.k);
    alvo.y += Math.sin(tempo * 0.7 + g.fase) * 0.04;
    alvo.z += Math.cos(tempo * 0.5 + g.fase) * 0.04;
    return alvo;
  }
  const tmpGrao = new THREE.Vector3();
  graos.forEach((g, i) => { posicaoGrao(g, 0, tmpGrao); po.set([tmpGrao.x, tmpGrao.y, tmpGrao.z], i * 3); });
  const geoPo = new THREE.BufferGeometry();
  geoPo.setAttribute("position", new THREE.BufferAttribute(po, 3));
  const nuvemPo = new THREE.Points(geoPo, new THREE.PointsMaterial({color: 0xfff4dc, size: 0.012, transparent: true, opacity: 0.7, depthWrite: false}));
  nuvemPo.raycast = () => {};
  scene.add(nuvemPo);

  // Candeeiros pendentes sobre a mesa de corte (lâmpada que brilha,
  // abajur cónico e uma luz pontual cada).
  const pendentes = [];
  [-2.5, -0.7].forEach(x => {
    const g = new THREE.Group();
    g.add(FIO.cilindro(0.006, 0.006, 1.2, FIO.mat(0x222222, 0.6), 0, 0.6, 0, 6));
    const abajur = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.22, 28, 1, true), FIO.mat(0x2f5d54, 0.5, 0.2, {side: THREE.DoubleSide}));
    abajur.position.y = -0.05;
    g.add(abajur);
    const lampada = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 10), new THREE.MeshBasicMaterial({color: 0xfff1d0}));
    lampada.position.y = -0.12;
    g.add(lampada);
    // o abajur só deixa a luz sair para baixo: uma luz de foco, e não uma
    // luz pontual (que iluminava também o tecto por cima do candeeiro)
    const luz = new THREE.SpotLight(0xffdcae, 5, 6, 1.0, 0.6, 1.6);
    luz.position.y = -0.1;
    luz.target.position.set(0, -3, 0);
    g.add(luz, luz.target);
    g.position.set(x, A - 1.2, 0.4);
    scene.add(g);
    pendentes.push(g);
  });

  // luz do candeeiro de braço da máquina (a lâmpada vê-se dentro da cúpula)
  const lamp = new THREE.PointLight(0xffd9a8, 2.5, 3, 1.8);
  scene.add(lamp);

  // ------------------------------------------------------------------
  // Quadros de cortiça com croquis presos com pioneses.
  // ------------------------------------------------------------------
  const texCortica = T.cortica();
  const matCortica = FIO.mat(0xffffff, 0.95, 0, {map: texCortica});
  const matMoldura = FIO.mat(0x8a6a4f, 0.6);
  const corPioneses = [0xc0392b, 0x2e86c1, 0xf1c40f, 0x27ae60, 0xe67e22];
  const geoPiones = new THREE.SphereGeometry(0.012, 8, 6);
  let semente = 1;
  function quadro(l, a, x, y, z, rotY) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    const placa = new THREE.Mesh(new THREE.BoxGeometry(l, a, 0.03), matCortica);
    placa.receiveShadow = true;
    g.add(placa);
    [[0, a / 2, l + 0.06, 0.04], [0, -a / 2, l + 0.06, 0.04], [-l / 2, 0, 0.04, a], [l / 2, 0, 0.04, a]].forEach(([mx, my, ml, ma]) => {
      g.add(FIO.caixa(ml, ma, 0.05, matMoldura, mx, my, 0.01));
    });
    // folhas A4 ao alto (proporção dos croquis), umas sobre as outras
    const colunas = Math.floor(l / 0.3);
    const linhas = Math.floor(a / 0.42);
    const rnd = T.aleatorio(semente * 31);
    for (let c = 0; c < colunas; c += 1) {
      for (let r = 0; r < linhas; r += 1) {
        if (rnd() < 0.15) continue;
        const folha = new THREE.Mesh(new THREE.PlaneGeometry(0.21, 0.31),
          new THREE.MeshStandardMaterial({map: T.esboco(semente++), roughness: 0.9}));
        folha.position.set(-l / 2 + 0.17 + c * (l - 0.3) / Math.max(1, colunas - 1) + (rnd() - 0.5) * 0.04,
          a / 2 - 0.24 - r * (a - 0.42) / Math.max(1, linhas - 1) + (rnd() - 0.5) * 0.04, 0.018 + rnd() * 0.004);
        folha.rotation.z = (rnd() - 0.5) * 0.12;
        folha.castShadow = true;
        g.add(folha);
        const p = new THREE.Mesh(geoPiones, FIO.mat(corPioneses[Math.floor(rnd() * 5)], 0.35));
        p.position.set(folha.position.x, folha.position.y + 0.13, 0.03);
        g.add(p);
      }
    }
    scene.add(g);
    return g;
  }
  quadro(4.2, 1.3, -1.2, 1.75, -F / 2 + 0.03, 0);
  quadro(2.2, 1.3, 3.6, 1.95, -F / 2 + 0.03, 0);
  quadro(3.6, 1.2, L / 2 - 0.03, 1.8, -1.0, -Math.PI / 2);
  quadro(2.6, 1.1, -L / 2 + 0.03, 1.8, -3.2, Math.PI / 2);
  quadro(3.0, 1.2, 0.5, 1.8, F / 2 - 0.03, Math.PI);

  // ------------------------------------------------------------------
  // Mesa de corte grande, com o molde estendido sobre o tecido.
  // ------------------------------------------------------------------
  const madeiraMesa = FIO.mat(0xc8a27a, 0.55);
  const mesa = new THREE.Group();
  mesa.position.set(-1.6, 0, 0.4);
  mesa.add(FIO.caixa(3.6, 0.06, 1.8, madeiraMesa, 0, 0.92, 0));
  [[-1.7, -0.8], [1.7, -0.8], [-1.7, 0.8], [1.7, 0.8]].forEach(([x, z]) =>
    mesa.add(FIO.caixa(0.07, 0.89, 0.07, FIO.mat(0x5b4636, 0.6), x, 0.445, z)));
  mesa.add(FIO.caixa(3.3, 0.04, 1.5, madeiraMesa, 0, 0.18, 0)); // prateleira
  // rolos de tecido na prateleira
  [0x3a7d7c, 0xd9a3a8, 0xe9e1d2, 0x2f3b55].forEach((c, i) => {
    const rolo = FIO.cilindro(0.09, 0.09, 1.3, FIO.mat(0xffffff, 0.9, 0, {map: T.tecido(c, 6)}), -1.0 + i * 0.55, 0.29, 0);
    rolo.rotation.x = Math.PI / 2;
    mesa.add(rolo);
  });
  // o tecido aberto sobre a mesa
  const texTeal = T.tecido(0x3e8a87, 5);
  texTeal.repeat.set(4, 2);
  const tecidoMesa = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 1.45), FIO.mat(0xffffff, 0.92, 0, {map: texTeal}));
  tecidoMesa.rotation.x = -Math.PI / 2;
  tecidoMesa.position.y = 0.952;
  tecidoMesa.receiveShadow = true;
  mesa.add(tecidoMesa);

  // Peças do molde cortadas (ShapeGeometry): frente de corpete, costas,
  // manga e um painel de saia. Cada uma com a linha de giz da costura.
  function peca(pontos, x, z, rot, cor) {
    const forma = new THREE.Shape();
    forma.moveTo(pontos[0][0], pontos[0][1]);
    for (let i = 1; i < pontos.length; i += 1) {
      const p = pontos[i];
      if (p.length === 4) forma.quadraticCurveTo(p[0], p[1], p[2], p[3]);
      else forma.lineTo(p[0], p[1]);
    }
    forma.closePath();
    const g = new THREE.Group();
    const m = new THREE.Mesh(new THREE.ShapeGeometry(forma, 16), FIO.mat(0xffffff, 0.85, 0, {map: T.tecido(cor, 6), side: THREE.DoubleSide}));
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
    // linha de giz: o contorno encolhido 6% para dentro, tracejado
    const contorno = forma.getPoints(40).map(p => new THREE.Vector3(p.x * 0.94, p.y * 0.94, 0.002));
    const linha = new THREE.Line(new THREE.BufferGeometry().setFromPoints([...contorno, contorno[0]]),
      new THREE.LineDashedMaterial({color: 0xf8f4ec, dashSize: 0.025, gapSize: 0.018}));
    linha.computeLineDistances();
    g.add(linha);
    g.rotation.set(-Math.PI / 2, 0, rot);
    g.position.set(x, 0.956, z);
    mesa.add(g);
  }
  const corPeca = 0xe9b8b0;
  peca([[-0.25, -0.3], [0.25, -0.3], [0.28, 0.12], [0.2, 0.32, 0.08, 0.3], [-0.05, 0.36], [-0.12, 0.3, -0.24, 0.18], [-0.25, -0.3]], -0.8, 0.1, 0.2, corPeca);
  peca([[-0.22, -0.32], [0.22, -0.32], [0.24, 0.3], [0.0, 0.38, -0.24, 0.3]], -0.05, -0.2, -0.1, corPeca);
  peca([[-0.3, -0.12], [0.3, -0.1], [0.26, 0.05], [0.0, 0.22, -0.26, 0.05]], 0.75, 0.25, 0.5, corPeca);
  peca([[-0.18, 0.3], [0.18, 0.3], [0.42, -0.35], [0.0, -0.42, -0.42, -0.35]], 0.85, -0.3, -0.25, 0xd9a3a8);
  // tesoura, fita métrica e alfinetes
  const tesoura = new THREE.Group();
  const aco = FIO.mat(0xbfc3c7, 0.25, 0.9);
  tesoura.add(FIO.caixa(0.2, 0.006, 0.014, aco, 0.08, 0, 0.004));
  tesoura.add(FIO.caixa(0.2, 0.006, 0.014, aco, 0.08, 0.002, -0.004));
  const aro = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.007, 8, 20), FIO.mat(0x1d1d1d, 0.4));
  aro.rotation.x = Math.PI / 2;
  aro.position.set(-0.04, 0, 0.02);
  tesoura.add(aro, aro.clone().translateY(-0.04));
  tesoura.position.set(0.25, 0.962, 0.45);
  tesoura.rotation.y = 0.6;
  mesa.add(tesoura);
  const fita = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.012, 6, 24), FIO.mat(0xf2d64b, 0.6));
  fita.rotation.x = Math.PI / 2;
  fita.position.set(-1.3, 0.97, -0.45);
  mesa.add(fita);
  // croquis espalhados na mesa
  for (let i = 0; i < 5; i += 1) {
    const folha = new THREE.Mesh(new THREE.PlaneGeometry(0.21, 0.31), FIO.mat(0xffffff, 0.9, 0, {map: T.esboco(100 + i)}));
    folha.rotation.set(-Math.PI / 2, 0, (i - 2) * 0.4);
    folha.position.set(-1.45 + i * 0.12, 0.957 + i * 0.0006, -0.55 + (i % 2) * 0.1);
    folha.receiveShadow = true;
    mesa.add(folha);
  }
  scene.add(mesa);

  // Croquis caídos no chão e um manequim de costura.
  for (let i = 0; i < 6; i += 1) {
    const folha = new THREE.Mesh(new THREE.PlaneGeometry(0.21, 0.31), FIO.mat(0xffffff, 0.9, 0, {map: T.esboco(200 + i)}));
    folha.rotation.set(-Math.PI / 2, 0, i * 1.3);
    folha.position.set(-2.6 + i * 0.7 + Math.sin(i) * 0.3, 0.003 + i * 0.0004, 1.8 + Math.cos(i * 2.0) * 0.6);
    folha.receiveShadow = true;
    scene.add(folha);
  }
  const manequim = new THREE.Group();
  const matManequim = FIO.mat(0xffffff, 0.8, 0, {map: T.tecido(0xe7d6c4, 8)});
  const tronco = new THREE.Mesh(new THREE.SphereGeometry(0.2, 24, 16), matManequim);
  tronco.scale.set(1, 1.9, 0.75);
  tronco.position.y = 1.32;
  tronco.castShadow = true;
  manequim.add(tronco);
  manequim.add(FIO.cilindro(0.015, 0.015, 0.95, FIO.mat(0x2d2a28, 0.4, 0.6), 0, 0.5, 0));
  manequim.add(FIO.cilindro(0.04, 0.2, 0.04, FIO.mat(0x2d2a28, 0.4, 0.6), 0, 0.02, 0));
  manequim.add(FIO.cilindro(0.03, 0.03, 0.08, FIO.mat(0x2d2a28, 0.4, 0.6), 0, 1.72, 0));
  // saia de tule cor-de-rosa em cima do manequim
  const saia = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.6, 32, 1, true),
    FIO.mat(0xe8b4bc, 0.95, 0, {transparent: true, opacity: 0.85, side: THREE.DoubleSide}));
  saia.position.y = 0.97;
  saia.castShadow = true;
  manequim.add(saia);
  manequim.position.set(-4.4, 0, -2.4);
  scene.add(manequim);

  // ------------------------------------------------------------------
  // A máquina de costura, numa mesa própria com a frente aberta para se
  // ver o pedal. Peças: base, coluna, braço, cabeça, barra da agulha,
  // agulha, calcador e volante.
  // ------------------------------------------------------------------
  const MX = 3.5, MZ = -2.7;
  const mesaMaq = new THREE.Group();
  mesaMaq.position.set(MX, 0, MZ);
  mesaMaq.add(FIO.caixa(1.4, 0.05, 0.7, FIO.mat(0x7a5a44, 0.5), 0, 0.76, 0));
  [-0.66, 0.66].forEach(x => mesaMaq.add(FIO.caixa(0.05, 0.74, 0.62, FIO.mat(0x3b3532, 0.5, 0.5), x, 0.37, 0)));
  mesaMaq.add(FIO.caixa(1.3, 0.04, 0.04, FIO.mat(0x3b3532, 0.5, 0.5), 0, 0.1, -0.28));
  scene.add(mesaMaq);

  const maquina = new THREE.Group();
  maquina.position.set(MX, 0.785, MZ);
  const corpo = FIO.mat(0xa9cfc4, 0.35, 0.1);       // verde-menta de máquina antiga
  const cromado = FIO.mat(0xd8dadc, 0.18, 1);
  const escuro = FIO.mat(0x2e2b2a, 0.4);
  maquina.add(FIO.caixa(0.46, 0.06, 0.2, corpo, 0, 0.03, 0));                  // base
  maquina.add(FIO.caixa(0.1, 0.22, 0.15, corpo, 0.15, 0.17, 0));               // coluna
  maquina.add(FIO.caixa(0.4, 0.08, 0.13, corpo, 0.01, 0.31, 0));               // braço
  maquina.add(FIO.caixa(0.08, 0.13, 0.12, corpo, -0.16, 0.24, 0));             // cabeça
  maquina.add(FIO.caixa(0.36, 0.008, 0.16, cromado, 0, 0.062, 0));             // chapa
  const barra = new THREE.Group();
  barra.position.set(-0.17, 0.2, 0.03);
  barra.add(FIO.cilindro(0.006, 0.006, 0.1, cromado, 0, 0, 0, 10));
  const agulha = FIO.cilindro(0.0015, 0.0015, 0.05, cromado, 0, -0.07, 0, 6);
  barra.add(agulha);
  maquina.add(barra);
  maquina.add(FIO.caixa(0.03, 0.006, 0.025, cromado, -0.17, 0.07, 0.03));      // calcador
  const volante = new THREE.Group();
  volante.position.set(0.215, 0.29, 0);
  const roda = FIO.cilindro(0.065, 0.065, 0.025, escuro, 0, 0, 0, 28);
  roda.rotation.z = Math.PI / 2;
  volante.add(roda);
  const raio = FIO.caixa(0.03, 0.11, 0.008, cromado, 0.014, 0, 0);
  volante.add(raio);
  maquina.add(volante);
  // bobina de linha no topo
  maquina.add(FIO.cilindro(0.004, 0.004, 0.05, cromado, 0.08, 0.37, -0.03, 6));
  maquina.add(FIO.cilindro(0.018, 0.018, 0.035, FIO.mat(0xc9787d, 0.8), 0.08, 0.37, -0.03, 16));
  // o tecido sob a agulha, que avança a cada ponto, com a linha de pontos
  const tecidoMaq = new THREE.Group();
  tecidoMaq.position.set(-0.17, 0.068, 0.03);
  tecidoMaq.userData.avanco = 0;
  const panoMaq = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.34), FIO.mat(0xffffff, 0.9, 0, {map: T.tecido(0xd9a3a8, 6), side: THREE.DoubleSide}));
  panoMaq.rotation.x = -Math.PI / 2;
  panoMaq.position.z = 0.11;
  panoMaq.castShadow = true;
  tecidoMaq.add(panoMaq);
  const MAX_PONTOS = 26;
  const geoPonto = new THREE.BoxGeometry(0.0018, 0.0015, 0.008);
  const pontos = new THREE.InstancedMesh(geoPonto, FIO.mat(0x3d2a2a, 0.6), MAX_PONTOS);
  pontos.count = 0;
  tecidoMaq.add(pontos);
  maquina.add(tecidoMaq);
  maquina.traverse(o => { o.castShadow = true; });
  scene.add(maquina);

  // candeeiro de braço sobre a máquina
  const candeeiro = new THREE.Group();
  candeeiro.add(FIO.cilindro(0.06, 0.07, 0.02, escuro, 0, 0.79, 0));
  const hasteA = FIO.cilindro(0.008, 0.008, 0.6, escuro, 0, 1.08, 0);
  candeeiro.add(hasteA);
  const cupula = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.12, 20, 1, true), FIO.mat(0x2e2b2a, 0.5, 0.3, {side: THREE.DoubleSide}));
  cupula.position.set(-0.12, 1.4, 0);
  cupula.rotation.z = -0.5;
  candeeiro.add(cupula);
  candeeiro.add(FIO.caixa(0.2, 0.012, 0.012, escuro, -0.06, 1.38, 0));
  const lampadaMaq = new THREE.Mesh(new THREE.SphereGeometry(0.025, 12, 8), new THREE.MeshBasicMaterial({color: 0xfff1d0}));
  lampadaMaq.position.set(-0.14, 1.37, 0);
  candeeiro.add(lampadaMaq);
  candeeiro.position.set(MX + 0.45, 0, MZ - 0.15);
  scene.add(candeeiro);
  lamp.position.set(MX + 0.31, 1.33, MZ - 0.15);

  // cadeira
  const cadeira = new THREE.Group();
  const madeiraCadeira = FIO.mat(0x5e4130, 0.6);
  cadeira.add(FIO.caixa(0.45, 0.04, 0.42, madeiraCadeira, 0, 0.46, 0));
  cadeira.add(FIO.caixa(0.45, 0.5, 0.04, madeiraCadeira, 0, 0.73, 0.2));
  [[-0.2, -0.18], [0.2, -0.18], [-0.2, 0.18], [0.2, 0.18]].forEach(([x, z]) =>
    cadeira.add(FIO.caixa(0.035, 0.46, 0.035, madeiraCadeira, x, 0.23, z)));
  cadeira.position.set(MX, 0, MZ + 0.95);
  scene.add(cadeira);

  // pedal no chão, à frente dos pés
  const pedal = new THREE.Group();
  const basePedal = FIO.caixa(0.16, 0.025, 0.24, escuro, 0, 0.0125, 0);
  const tampa = FIO.caixa(0.14, 0.02, 0.2, FIO.mat(0x6a6460, 0.45, 0.4), 0, 0.045, 0);
  tampa.rotation.x = -0.18;
  pedal.add(basePedal, tampa);
  pedal.position.set(MX - 0.05, 0, MZ + 0.45);
  scene.add(pedal);
  // cabo do pedal até à máquina
  const cabo = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(MX - 0.05, 0.02, MZ + 0.33), new THREE.Vector3(MX + 0.2, 0.01, MZ + 0.1),
    new THREE.Vector3(MX + 0.5, 0.3, MZ - 0.2), new THREE.Vector3(MX + 0.3, 0.8, MZ - 0.05)
  ]), 30, 0.006, 6), escuro);
  scene.add(cabo);

  // ------------------------------------------------------------------
  // Interacção: andar livremente, sentar à máquina, coser, sair pela porta.
  // ------------------------------------------------------------------
  const chaoSala = sala.children.find(o => o.name === "chao");
  const obstaculos = [
    {x0: -1.6 - 1.85, x1: -1.6 + 1.85, z0: 0.4 - 0.95, z1: 0.4 + 0.95},       // mesa de corte
    {x0: MX - 0.72, x1: MX + 0.72, z0: MZ - 0.37, z1: MZ + 0.37},             // mesa da máquina
    {x0: MX - 0.25, x1: MX + 0.25, z0: MZ + 0.72, z1: MZ + 1.18},             // cadeira
    {x0: -4.4 - 0.45, x1: -4.4 + 0.45, z0: -2.4 - 0.45, z1: -2.4 + 0.45}      // manequim
  ];
  const andar = new FIO.Andar(camera, scene, {limites: {x0: -L / 2, x1: L / 2, z0: -F / 2, z1: F / 2}, obstaculos, piso: "betao"});
  const viagem = new FIO.Viagem(camera, andar.olhar);
  const porta = new FIO.Porta(scene, sel, {x: 3.4, z: F / 2 - 0.01, ry: Math.PI, aoSair: p => FIO.pedirSaida(p)});
  sel.registar(chaoSala, h => andar.ir(h.ponto), "chão");

  const ENTRADA = new THREE.Vector3(1.2, 1.62, 3.6);
  const OLHAR_ENTRADA = new THREE.Vector3(0.6, 1.1, -2);
  const SENTADO = new THREE.Vector3(MX, 1.3, MZ + 1.05);
  const OLHAR_SENTADO = new THREE.Vector3(MX - 0.05, 0.62, MZ + 0.05);
  const LEVANTADO = new THREE.Vector3(MX - 0.2, 1.62, MZ + 1.75);

  let modo = "pe";        // "pe" | "viagem" | "sentado"
  let pisar = false;
  let velocidade = 0;
  let fase = 0;
  let numPontos = 0;
  let revelado = false;
  let avancoAlvo = 0;     // onde o tecido deve estar (avança um ponto de cada vez)

  function sentar() {
    if (modo !== "pe") return;
    modo = "viagem";
    andar.ativo = false;
    andar.parar();
    FIO.ui.dica("");
    viagem.ir(SENTADO, OLHAR_SENTADO, 1.4, () => {
      modo = "sentado";
      FIO.ui.dica(numPontos >= MAX_PONTOS ? "Carrega no pedal para começar uma costura nova · Esc ou WASD para te levantares"
        : "Carrega no pedal e mantém (ou a barra de espaço) para coser · Esc para te levantares");
    });
  }
  function levantar() {
    if (modo !== "sentado") return;
    pararPedal();
    modo = "viagem";
    viagem.ir(LEVANTADO, new THREE.Vector3(MX - 1.5, 1.2, MZ + 3), 1.0, () => { modo = "pe"; andar.retomar(); dicaPe(); });
  }
  function dicaPe() {
    FIO.ui.dica("WASD ou setas para andar · arrastar para olhar · clica na cadeira para te sentares · a porta leva de volta ao fio");
  }

  // Um retalho novo: apaga os pontos e põe o tecido no início.
  function novaCostura() {
    numPontos = 0;
    pontos.count = 0;
    pontos.instanceMatrix.needsUpdate = true;
    tecidoMaq.userData.avanco = 0;
    avancoAlvo = 0;
    tecidoMaq.position.z = 0.03;
  }

  let inicioPedal = 0;
  let pedalTemporizador = null;
  function premirPedal() {
    clearTimeout(pedalTemporizador);
    inicioPedal = performance.now();
    if (pisar) return;
    if (numPontos >= MAX_PONTOS) novaCostura();
    pisar = true;
    FIO.sons.costuraInicio();
  }
  // Um clique rápido no pedal também cose: a máquina corre mais um pouco.
  function soltarPedal() {
    if (performance.now() - inicioPedal < 300) pedalTemporizador = setTimeout(pararPedal, 900);
    else pararPedal();
  }
  function pararPedal() {
    clearTimeout(pedalTemporizador);
    if (!pisar) return;
    pisar = false;
    FIO.sons.costuraFim();
  }

  sel.registar(maquina, sentar, "máquina");
  sel.registar(cadeira, sentar, "cadeira");
  sel.registar(mesaMaq, sentar, "mesa da máquina");
  sel.registar(pedal, () => {}, "pedal");
  sel.registar(mesa, () => FIO.ui.mensagem("Molde da coleção, cortado em tecido verde-água."), "mesa");
  sel.registar(manequim, () => FIO.ui.mensagem("Saia de tule"), "manequim");

  // Cada volta do volante dá um ponto: a agulha desce no ponto actual e o
  // tecido avança 1 cm (para longe de quem cose, como numa máquina real).
  // Quando a costura chega ao fim, o tecido pára.
  function ponto() {
    if (numPontos >= MAX_PONTOS) return;
    const m = new THREE.Matrix4().makeTranslation(0, 0.0015, numPontos * 0.01);
    pontos.setMatrixAt(numPontos, m);
    numPontos += 1;
    pontos.count = numPontos;
    pontos.instanceMatrix.needsUpdate = true;
    avancoAlvo = numPontos * 0.01;
    FIO.sons.costuraPonto();
    if (numPontos === MAX_PONTOS) {
      pararPedal();
      if (!revelado) {
        revelado = true;
        FIO.sons.sinal();
        setTimeout(() => FIO.ui.painel(FIO.projetos.moda, {
          extra: `<p class="nota">Os croquis nas paredes são desenhados por código, à maneira dos que fiz para a coleção. As fotografias acima são da apresentação final.</p>`
        }), 450);
      }
      FIO.ui.dica("Costura feita · carrega outra vez no pedal para um retalho novo · Esc para te levantares");
    } else {
      FIO.ui.dica(`Pontos: ${numPontos} de ${MAX_PONTOS}`);
    }
  }

  return {
    scene, camera,
    entrar() {
      modo = "pe";
      andar.colocar(ENTRADA, OLHAR_ENTRADA);
      porta.reiniciar();
      FIO.sons.ambienteSala("moda");
      dicaPe();
    },
    sair() { pararPedal(); andar.parar(); FIO.ui.dica(""); },
    atualizar(dt, tempo) {
      if (!viagem.atualizar(dt)) andar.atualizar(dt);
      porta.atualizar(dt, tempo);
      if (modo === "pe" && porta.perto(andar.pos)) porta.abrir();
      if (modo === "sentado" && andar.aMexer()) { andar.teclas.clear(); levantar(); }
      // a velocidade sobe e desce como um motor com inércia
      velocidade += ((pisar ? 1 : 0) - velocidade) * Math.min(1, dt * (pisar ? 3 : 5));
      if (numPontos >= MAX_PONTOS && !pisar) velocidade *= Math.max(0, 1 - dt * 8);
      const antes = fase;
      fase += velocidade * dt * 9;
      barra.position.y = 0.2 + Math.cos(fase * Math.PI * 2) * 0.018;
      volante.rotation.x = -fase * Math.PI * 2;
      tampa.rotation.x = pisar ? -0.05 : -0.18;
      if (Math.floor(fase) > Math.floor(antes) && pisar) ponto();
      // o tecido desliza até à posição do ponto (os dentes só puxam enquanto a agulha está em cima)
      const atual = tecidoMaq.userData.avanco;
      const agulhaEmCima = Math.cos(fase * Math.PI * 2) > 0;
      if (agulhaEmCima || !pisar) tecidoMaq.userData.avanco = atual + (avancoAlvo - atual) * Math.min(1, dt * 14);
      tecidoMaq.position.z = 0.03 - tecidoMaq.userData.avanco;
      lamp.intensity = 2.5 + Math.sin(tempo * 40) * 0.05 * velocidade;
      const posPo = nuvemPo.geometry.attributes.position;
      graos.forEach((g, i) => {
        g.k += g.vel * dt;
        if (g.k > 1) { g.k = -0.15; g.u = Math.random(); g.v = Math.random(); }
        posicaoGrao(g, tempo, tmpGrao);
        posPo.setXYZ(i, tmpGrao.x, tmpGrao.y, tmpGrao.z);
      });
      posPo.needsUpdate = true;
    },
    ponteiro(tipo, x, y, e) {
      if (modo === "viagem") return;
      const olhar = andar.olhar;
      if (tipo === "premir") {
        const h = sel.testar(x, y);
        if (modo === "sentado" && h && h.objeto === pedal) { premirPedal(); return; }
        olhar.premir(e.clientX, e.clientY);
      } else if (tipo === "mover") {
        olhar.mover(e.clientX, e.clientY);
        if (olhar.arrastar) return;
        const h = sel.testar(x, y);
        const util = h && h.objeto !== chaoSala && (modo === "pe" ? h.objeto !== pedal : h.objeto === pedal);
        FIO.ui.cursor(util ? "pointer" : "grab");
      } else {
        if (pisar) { soltarPedal(); return; }
        if (olhar.soltar() < 6) {
          const h = sel.testar(x, y);
          if (h && !(modo === "sentado" && h.objeto === chaoSala)) h.objeto.userData.acao(h);
        }
      }
    },
    roda(d) { if (modo === "pe") andar.roda(d); },
    tecla(codigo, premida) {
      if (codigo === "Enter" && premida && modo === "pe") { sentar(); return true; }
      if (codigo === "Space" && modo === "sentado") { if (premida) premirPedal(); else pararPedal(); return true; }
      return andar.tecla(codigo, premida);
    },
    escape() {
      if (modo === "sentado") { levantar(); return true; }
      return false;
    },
    redimensionar(w, h) { camera.aspect = w / h; camera.updateProjectionMatrix(); },
    // para testes
    _forcarPontos(n) { for (let i = 0; i < n; i += 1) ponto(); },
    _sentar: sentar
  };
};
