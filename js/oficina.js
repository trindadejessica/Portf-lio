// Nó 2, Arquitetura de Computadores: uma oficina de electrónica com o
// circuito de controlo de acessos montado numa placa sobre a bancada. A
// placa funciona: liga-se e desliga-se (com clique), escolhe-se um código de
// 4 bits nos interruptores e valida-se. É uma versão simplificada do circuito
// do Digital Works, com a mesma ideia:
//   - relógio com divisor por 10 a alimentar um contador de 4 bits (0 a 9),
//   - validação com um XOR por bit e um OR de 4 entradas (CE = erro,
//     CC = /CE, código certo),
//   - máquina de estados com dois flip-flops (Y1 Y0): espera, acesso,
//     bloqueado; o contador marca o tempo e T10 devolve à espera.
window.FIO = window.FIO || {};

FIO.criarOficina = (renderer, qualidade) => {
  const T = FIO.texturas;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x1d1f22);
  const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.03, 40);
  const sel = new FIO.Selecionador(camera);

  const L = 8, A = 3.1, F = 7;
  const texChao = T.betao();
  texChao.repeat.set(2, 2);
  const {grupo: sala, chao: chaoSala} = FIO.divisao(L, A, F, {
    chao: FIO.mat(0x8e9496, 0.6, 0, {map: texChao}),
    parede: FIO.mat(0xb9c4c8, 0.9),
    tecto: FIO.mat(0xd9dcdc, 1)
  });
  scene.add(sala);
  // faixa de parede pintada mais escura (a meia altura, como nas oficinas)
  const faixa = FIO.mat(0x5d7480, 0.85);
  scene.add(FIO.caixa(L, 1.1, 0.01, faixa, 0, 0.55, -F / 2 + 0.01));
  scene.add(FIO.caixa(0.01, 1.1, F, faixa, -L / 2 + 0.01, 0.55, 0));
  scene.add(FIO.caixa(0.01, 1.1, F, faixa, L / 2 - 0.01, 0.55, 0));

  // Luz. Todas as fontes estão à vista: duas armaduras fluorescentes no
  // tecto (luzes de foco viradas para baixo, a de cima da bancada faz
  // sombras) e o candeeiro articulado sobre a bancada. A hemisférica só
  // levanta um pouco as sombras.
  scene.add(new THREE.HemisphereLight(0xe8f0ff, 0x8a8680, 0.8));
  const matArmadura = FIO.mat(0xc9ced2, 0.4, 0.6);
  function armadura(z, intensidade, sombras) {
    const g = new THREE.Group();
    g.add(FIO.caixa(1.4, 0.08, 0.28, matArmadura, 0, 0, 0));
    const difusor = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.02, 0.2), new THREE.MeshBasicMaterial({color: 0xf5fbff}));
    difusor.position.y = -0.05;
    g.add(difusor);
    g.position.set(0, A - 0.05, z);
    g.children[0].castShadow = false;
    scene.add(g);
    const luz = new THREE.SpotLight(0xf2f6ff, intensidade, 9, 1.25, 0.9, 2);
    luz.position.set(0, A - 0.12, z);
    luz.target.position.set(0, 0, z);
    luz.castShadow = sombras && qualidade.alta;
    luz.shadow.mapSize.set(1024, 1024);
    luz.shadow.bias = -0.0004;
    luz.shadow.camera.near = 0.3;
    scene.add(luz, luz.target);
    return luz;
  }
  armadura(-1.8, 9, true);
  armadura(1.6, 7, false);

  // Candeeiro articulado preso à bancada; a luz sai da cabeça, onde se vê
  // a lâmpada.
  const BZc = -2.0;
  const pretoMate = FIO.mat(0x2b2b2b, 0.5, 0.3);
  // um cilindro entre dois pontos (os braços do candeeiro)
  function barra(a, b, r) {
    const d = b.clone().sub(a);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 10), pretoMate);
    m.position.copy(a).addScaledVector(d, 0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    m.castShadow = true;
    scene.add(m);
  }
  const BASE_C = new THREE.Vector3(-0.85, 0.91, BZc - 0.3);
  const COTOVELO = new THREE.Vector3(-0.85, 1.42, BZc - 0.12);
  const CABECA = new THREE.Vector3(-0.6, 1.5, BZc + 0.12);
  const ALVO_C = new THREE.Vector3(-0.2, 0.92, BZc);
  scene.add(FIO.cilindro(0.08, 0.09, 0.03, pretoMate, BASE_C.x, BASE_C.y + 0.015, BASE_C.z));
  barra(BASE_C, COTOVELO, 0.012);
  barra(COTOVELO, CABECA, 0.012);
  const cabeca = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.14, 20, 1, true), FIO.mat(0x2b2b2b, 0.5, 0.3, {side: THREE.DoubleSide}));
  cabeca.position.copy(CABECA);
  // o cone aponta (com a boca) para a placa
  cabeca.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), ALVO_C.clone().sub(CABECA).normalize());
  scene.add(cabeca);
  const lampadaBancada = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 8), new THREE.MeshBasicMaterial({color: 0xffe9c4}));
  lampadaBancada.position.copy(CABECA).addScaledVector(ALVO_C.clone().sub(CABECA).normalize(), 0.05);
  scene.add(lampadaBancada);
  const luzBancada = new THREE.SpotLight(0xffe2b8, 2.2, 3, 0.75, 0.6, 2);
  luzBancada.position.copy(lampadaBancada.position);
  luzBancada.target.position.copy(ALVO_C);
  luzBancada.castShadow = qualidade.alta;
  luzBancada.shadow.mapSize.set(1024, 1024);
  luzBancada.shadow.bias = -0.0004;
  scene.add(luzBancada, luzBancada.target);

  // ------------------------------------------------------------------
  // Bancada, painel de ferramentas e prateleiras.
  // ------------------------------------------------------------------
  const BZ = -2.0; // centro da bancada
  const madeira = FIO.mat(0xa77d55, 0.65);
  const metal = FIO.mat(0x5e6a70, 0.45, 0.6);
  scene.add(FIO.caixa(3.2, 0.06, 0.9, madeira, 0, 0.88, BZ));
  [[-1.5, -0.38], [1.5, -0.38], [-1.5, 0.38], [1.5, 0.38]].forEach(([x, z]) =>
    scene.add(FIO.caixa(0.06, 0.85, 0.06, metal, x, 0.425, BZ + z)));
  scene.add(FIO.caixa(3.0, 0.03, 0.75, metal, 0, 0.25, BZ));
  // bloco de gavetas: o móvel e as três frentes com puxador
  scene.add(FIO.caixa(0.66, 0.52, 0.84, FIO.mat(0x6f7f86, 0.5, 0.5), 1.05, 0.58, BZ + 0.03));
  for (let i = 0; i < 3; i += 1) {
    scene.add(FIO.caixa(0.6, 0.14, 0.02, FIO.mat(0x7a8a90, 0.5, 0.5), 1.05, 0.74 - i * 0.16, BZ + 0.46));
    scene.add(FIO.caixa(0.12, 0.015, 0.02, FIO.mat(0xcccccc, 0.3, 1), 1.05, 0.74 - i * 0.16, BZ + 0.48));
  }

  // Painel perfurado com ferramentas.
  const canvasPeg = document.createElement("canvas");
  canvasPeg.width = canvasPeg.height = 256;
  const gp = canvasPeg.getContext("2d");
  gp.fillStyle = "#c9b28f";
  gp.fillRect(0, 0, 256, 256);
  gp.fillStyle = "#5a4a38";
  for (let y = 8; y < 256; y += 16) for (let x = 8; x < 256; x += 16) { gp.beginPath(); gp.arc(x, y, 2.2, 0, 7); gp.fill(); }
  const texPeg = new THREE.CanvasTexture(canvasPeg);
  texPeg.colorSpace = THREE.SRGBColorSpace;
  texPeg.wrapS = texPeg.wrapT = THREE.RepeatWrapping;
  texPeg.repeat.set(6, 2.5);
  const peg = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 1.2), FIO.mat(0xffffff, 0.85, 0, {map: texPeg}));
  peg.position.set(0, 1.65, -F / 2 + 0.02);
  scene.add(peg);
  const ferramentas = new THREE.Group();
  const cabos = [0xd0352b, 0xf0c419, 0x2f6fb5, 0x1f1f1f, 0xd0352b];
  // alicates, chaves de fendas, x-acto e um rolo de solda
  for (let i = 0; i < 9; i += 1) {
    const x = -1.3 + i * 0.32;
    const f = new THREE.Group();
    if (i % 3 === 0) {
      f.add(FIO.caixa(0.03, 0.18, 0.02, FIO.mat(cabos[i % 5], 0.6), -0.02, -0.06, 0));
      f.add(FIO.caixa(0.03, 0.18, 0.02, FIO.mat(cabos[i % 5], 0.6), 0.02, -0.06, 0));
      f.add(FIO.caixa(0.05, 0.08, 0.02, FIO.mat(0x9aa2a8, 0.3, 1), 0, 0.07, 0));
      f.children[0].rotation.z = 0.12;
      f.children[1].rotation.z = -0.12;
    } else if (i % 3 === 1) {
      f.add(FIO.cilindro(0.016, 0.016, 0.11, FIO.mat(cabos[(i + 2) % 5], 0.5), 0, 0.05, 0, 10));
      f.add(FIO.cilindro(0.004, 0.004, 0.14, FIO.mat(0xb8c0c6, 0.25, 1), 0, -0.08, 0, 6));
    } else {
      const rolo = FIO.cilindro(0.05, 0.05, 0.035, FIO.mat(0xb9bec2, 0.3, 1), 0, 0, 0, 24);
      rolo.rotation.x = Math.PI / 2;
      f.add(rolo);
    }
    f.position.set(x, 1.65 + (i % 2) * 0.25, -F / 2 + 0.05);
    ferramentas.add(f);
  }
  scene.add(ferramentas);

  // prateleira com caixas de componentes e uma fonte de alimentação
  scene.add(FIO.caixa(1.8, 0.03, 0.35, madeira, 2.6, 1.6, -F / 2 + 0.18));
  for (let i = 0; i < 5; i += 1) {
    scene.add(FIO.caixa(0.28, 0.16, 0.25, FIO.mat([0x2f6fb5, 0xd0352b, 0xf0c419, 0x27ae60, 0x7f8c8d][i], 0.6), 1.9 + i * 0.34, 1.695, -F / 2 + 0.18));
  }
  const fonte = new THREE.Group();
  fonte.add(FIO.caixa(0.36, 0.16, 0.26, FIO.mat(0x2a2d30, 0.5, 0.3), 0, 0.08, 0));
  const visor = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.05), new THREE.MeshBasicMaterial({map: T.etiqueta("5.00 V", {fundo: "#0c1a12", cor: "#59f38a", l: 256, a: 96, tam: 60})}));
  visor.position.set(-0.07, 0.11, 0.131);
  fonte.add(visor);
  [[0.08, 0xd0352b], [0.14, 0x1f1f1f]].forEach(([x, c]) => fonte.add(FIO.cilindro(0.012, 0.012, 0.02, FIO.mat(c, 0.4), x, 0.05, 0.14, 12).rotateX(Math.PI / 2)));
  fonte.position.set(1.05, 0.91, BZ - 0.15);
  scene.add(fonte);
  // ferro de soldar no suporte
  const ferro = new THREE.Group();
  ferro.add(FIO.cilindro(0.05, 0.06, 0.03, FIO.mat(0x333333, 0.5), 0, 0.015, 0));
  const espiral = new THREE.Mesh(new THREE.TorusKnotGeometry(0.03, 0.004, 64, 6, 1, 8), FIO.mat(0xaaaaaa, 0.3, 1));
  espiral.position.set(0, 0.08, 0);
  espiral.rotation.x = Math.PI / 2;
  ferro.add(espiral);
  const caneta = FIO.cilindro(0.012, 0.016, 0.22, FIO.mat(0x2f6fb5, 0.5), 0, 0.12, 0, 12);
  caneta.rotation.z = 1.0;
  ferro.add(caneta);
  ferro.position.set(-1.15, 0.91, BZ - 0.1);
  scene.add(ferro);

  // ------------------------------------------------------------------
  // A placa do circuito.
  // ------------------------------------------------------------------
  const placa = new THREE.Group();
  placa.position.set(0, 0.915, BZ);
  const pcb = FIO.caixa(1.0, 0.016, 0.6, FIO.mat(0x1f5f3a, 0.45, 0.1), 0, 0, 0);
  placa.add(pcb);
  // furos/ilhas de cobre em grelha (pontos instanciados)
  const geoIlha = new THREE.CylinderGeometry(0.003, 0.003, 0.002, 8);
  const ilhas = new THREE.InstancedMesh(geoIlha, FIO.mat(0xd38a55, 0.3, 1), 40 * 24);
  let k = 0;
  const mtx = new THREE.Matrix4();
  for (let i = 0; i < 40; i += 1) for (let j = 0; j < 24; j += 1) {
    mtx.makeTranslation(-0.48 + i * 0.0246, 0.009, -0.28 + j * 0.0244);
    ilhas.setMatrixAt(k++, mtx);
  }
  placa.add(ilhas);

  function rotulo(texto, x, z, l = 0.08, a = 0.02, cor = "#f2efe6", fundo = "#1f5f3a") {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(l, a),
      new THREE.MeshBasicMaterial({map: T.etiqueta(texto, {fundo, cor, l: 512, a: Math.round(512 * a / l), tam: Math.round(512 * a / l * 0.62)}), transparent: false}));
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.0095, z);
    placa.add(m);
    return m;
  }

  // circuitos integrados (DIP de 14 pinos) com a referência TTL
  function chip(ref, x, z) {
    const g = new THREE.Group();
    g.add(FIO.caixa(0.1, 0.012, 0.035, FIO.mat(0x161616, 0.5), 0, 0.016, 0));
    for (let p = 0; p < 7; p += 1) {
      [-1, 1].forEach(s => g.add(FIO.caixa(0.005, 0.012, 0.006, FIO.mat(0xcfd3d6, 0.25, 1), -0.039 + p * 0.013, 0.008, s * 0.02)));
    }
    const et = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.016),
      new THREE.MeshBasicMaterial({map: T.etiqueta(ref, {fundo: "#161616", cor: "#d8d8d8", l: 256, a: 58, tam: 34})}));
    et.rotation.x = -Math.PI / 2;
    et.position.y = 0.0225;
    g.add(et);
    g.position.set(x, 0.008, z);
    placa.add(g);
    return g;
  }
  chip("74HC86 XOR", -0.25, -0.05);
  chip("74HC32 OR", -0.1, -0.05);
  chip("74HC04 NOT", 0.05, -0.05);
  chip("74HC74 FF-D", 0.2, -0.05);
  chip("74HC161 CONT", -0.05, -0.18);
  chip("74HC08 AND", 0.12, -0.18);
  chip("CLOCK", -0.25, -0.18);

  // LEDs: corpo translúcido, cor emissiva quando ligados, e um halo aditivo.
  const canvasHalo = document.createElement("canvas");
  canvasHalo.width = canvasHalo.height = 64;
  const gh = canvasHalo.getContext("2d");
  const grad = gh.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.25, "rgba(255,255,255,0.45)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  gh.fillStyle = grad;
  gh.fillRect(0, 0, 64, 64);
  const texHalo = new THREE.CanvasTexture(canvasHalo);
  const leds = {};
  function led(nome, cor, x, z, rot) {
    const g = new THREE.Group();
    const matLed = new THREE.MeshStandardMaterial({color: cor, emissive: cor, emissiveIntensity: 0, roughness: 0.2, transparent: true, opacity: 0.85});
    const corpoLed = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.014, 16), matLed);
    corpoLed.position.y = 0.016;
    const cupulaLed = new THREE.Mesh(new THREE.SphereGeometry(0.008, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), matLed);
    cupulaLed.position.y = 0.023;
    g.add(corpoLed, cupulaLed);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({map: texHalo, color: cor, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0}));
    halo.scale.set(0.08, 0.08, 1);
    halo.position.y = 0.025;
    halo.raycast = () => {};
    g.add(halo);
    g.position.set(x, 0.008, z);
    placa.add(g);
    if (rot) rotulo(rot, x, z + 0.028, 0.06, 0.016);
    leds[nome] = {mat: matLed, halo, aceso: false};
  }
  function acender(nome, v) {
    const l = leds[nome];
    if (l.aceso === v) return;
    l.aceso = v;
    l.mat.emissiveIntensity = v ? 3.2 : 0;
    l.mat.opacity = v ? 1 : 0.8;
    l.halo.material.opacity = v ? 0.85 : 0;
  }
  led("clk", 0xffd23a, -0.36, -0.18, "CLK");
  ["q3", "q2", "q1", "q0"].forEach((n, i) => led(n, 0xff3b2f, 0.26 + i * 0.045, -0.2, n.toUpperCase()));
  led("y1", 0x3aa0ff, 0.3, 0.1, "Y1");
  led("y0", 0x3aa0ff, 0.35, 0.1, "Y0");
  led("acesso", 0x2bff6a, 0.3, 0.2, "ACESSO");
  led("erro", 0xff2b2b, 0.4, 0.2, "ERRO");
  led("cc", 0xffffff, -0.02, 0.1, "CC");
  const luzAcesso = new THREE.PointLight(0x2bff6a, 0, 0.6, 2);
  luzAcesso.position.set(0.3, 0.98, BZ + 0.2);
  const luzErro = new THREE.PointLight(0xff2b2b, 0, 0.6, 2);
  luzErro.position.set(0.4, 0.98, BZ + 0.2);
  scene.add(luzAcesso, luzErro);

  // Interruptores: o de alimentação (alavanca) e quatro do código.
  const matAlavanca = FIO.mat(0xd0d4d8, 0.25, 1);
  function interruptor(x, z, nome, larg = 0.035) {
    const g = new THREE.Group();
    g.add(FIO.caixa(larg, 0.014, 0.03, FIO.mat(0x2a2a2a, 0.5), 0, 0.015, 0));
    const alavanca = FIO.cilindro(0.003, 0.004, 0.03, matAlavanca, 0, 0.032, 0, 8);
    alavanca.geometry.translate(0, 0.012, 0);
    alavanca.position.y = 0.02;
    g.add(alavanca);
    g.position.set(x, 0.008, z);
    g.userData.alavanca = alavanca;
    placa.add(g);
    rotulo(nome, x, z + 0.032, 0.05, 0.016);
    return g;
  }
  const chaveLigar = interruptor(-0.4, 0.18, "LIGAR", 0.045);
  const chavesCodigo = ["C3", "C2", "C1", "C0"].map((n, i) => interruptor(-0.27 + i * 0.06, 0.18, n));
  // botão de validar
  const botao = new THREE.Group();
  botao.add(FIO.caixa(0.03, 0.01, 0.03, FIO.mat(0x2a2a2a, 0.5), 0, 0.013, 0));
  const tampaBotao = FIO.cilindro(0.009, 0.009, 0.008, FIO.mat(0xd0352b, 0.4), 0, 0.022, 0, 16);
  botao.add(tampaBotao);
  botao.position.set(0.05, 0.008, 0.18);
  placa.add(botao);
  rotulo("VALIDAR", 0.05, 0.212, 0.06, 0.016);
  rotulo("CONTROLO DE ACESSOS · 21010", -0.2, -0.27, 0.36, 0.024);

  // Pistas de cobre e fios: tubos curvos entre componentes.
  const matCobre = FIO.mat(0xd38a55, 0.28, 1);
  const matFio = [FIO.mat(0xd0352b, 0.5), FIO.mat(0x1f1f1f, 0.5), FIO.mat(0xf0c419, 0.5), FIO.mat(0x2f6fb5, 0.5)];
  function pista(pts, mat = matCobre, r = 0.0016) {
    const curva = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
    const m = new THREE.Mesh(new THREE.TubeGeometry(curva, 24, r, 5), mat);
    placa.add(m);
  }
  // interruptores de código para o XOR
  chavesCodigo.forEach((c, i) => pista([[c.position.x, 0.01, 0.16], [c.position.x, 0.01, 0.06], [-0.28 + i * 0.013, 0.01, 0.0], [-0.28 + i * 0.013, 0.01, -0.028]]));
  pista([[-0.2, 0.01, -0.05], [-0.15, 0.01, -0.05]]);
  pista([[-0.05, 0.01, -0.05], [0.0, 0.01, -0.05]]);
  pista([[0.1, 0.01, -0.05], [0.15, 0.01, -0.05]]);
  pista([[0.05, 0.01, -0.03], [0.0, 0.01, 0.05], [-0.02, 0.01, 0.1]]);
  pista([[-0.2, 0.01, -0.18], [-0.1, 0.01, -0.18]]);
  pista([[0.0, 0.01, -0.18], [0.07, 0.01, -0.18]]);
  pista([[0.17, 0.01, -0.18], [0.26, 0.01, -0.2]]);
  pista([[0.25, 0.01, -0.03], [0.3, 0.01, 0.08]]);
  pista([[0.25, 0.01, -0.03], [0.35, 0.01, 0.08]]);
  pista([[0.05, 0.01, 0.16], [0.1, 0.01, 0.05], [0.2, 0.01, -0.03]]);
  pista([[-0.4, 0.01, 0.16], [-0.4, 0.01, -0.25], [0.4, 0.01, -0.25], [0.45, 0.01, 0.0], [0.45, 0.01, 0.2]]);
  // fios da fonte de alimentação para a placa
  const fonteMundo = new THREE.Vector3(1.05, 0.96, BZ - 0.01);
  [[0, 0.0], [1, 0.06]].forEach(([i, dx]) => {
    const curva = new THREE.CatmullRomCurve3([
      new THREE.Vector3(fonteMundo.x + 0.08 + dx, fonteMundo.y, fonteMundo.z),
      new THREE.Vector3(0.85, 0.93, BZ + 0.1 + dx),
      new THREE.Vector3(0.6, 0.94, BZ + 0.05),
      new THREE.Vector3(0.48, 0.93, BZ - 0.1 + dx)
    ]);
    scene.add(new THREE.Mesh(new THREE.TubeGeometry(curva, 30, 0.004, 6), matFio[i]));
  });
  placa.traverse(o => { if (o.isMesh) o.castShadow = true; });
  scene.add(placa);

  // Prancheta com a ficha do projecto (para voltar a abrir a informação),
  // e um post-it com o código certo.
  const prancheta = new THREE.Group();
  prancheta.add(FIO.caixa(0.24, 0.01, 0.32, FIO.mat(0x8b5e3c, 0.6), 0, 0.005, 0));
  const folhaFicha = new THREE.Mesh(new THREE.PlaneGeometry(0.21, 0.28), new THREE.MeshStandardMaterial({
    map: T.placa(["Controlo de acessos", "Contador 4 bits", "Validação XOR", "Máquina de estados", "(clica para ler)"], {largura: 512, altura: 680, titulo: 46, corpo: 34})
  }));
  folhaFicha.rotation.x = -Math.PI / 2;
  folhaFicha.position.y = 0.011;
  prancheta.add(folhaFicha);
  prancheta.add(FIO.caixa(0.08, 0.02, 0.03, FIO.mat(0xbfc3c7, 0.3, 1), 0, 0.015, -0.15));
  prancheta.position.set(-0.75, 0.91, BZ + 0.1);
  prancheta.rotation.y = 0.25;
  scene.add(prancheta);
  const cPost = document.createElement("canvas");
  cPost.width = cPost.height = 256;
  const gPost = cPost.getContext("2d");
  gPost.fillStyle = "#f7e463";
  gPost.fillRect(0, 0, 256, 256);
  gPost.fillStyle = "#2a2a2a";
  gPost.textAlign = "center";
  gPost.font = "italic 40px Georgia, serif";
  gPost.fillText("código", 128, 80);
  gPost.font = "bold 64px Georgia, serif";
  gPost.fillText("1 0 1 1", 128, 175);
  const texPost = new THREE.CanvasTexture(cPost);
  texPost.colorSpace = THREE.SRGBColorSpace;
  const postit = new THREE.Mesh(new THREE.PlaneGeometry(0.085, 0.085), new THREE.MeshStandardMaterial({map: texPost}));
  postit.rotation.set(-Math.PI / 2, 0, -0.2);
  postit.position.set(-0.56, 0.9195, BZ + 0.28);
  scene.add(postit);

  // ------------------------------------------------------------------
  // Simulação lógica (avança a cada impulso de relógio).
  // ------------------------------------------------------------------
  const CODIGO = [1, 0, 1, 1];
  const sim = {
    ligado: false, codigo: [0, 0, 0, 0], clk: 0, div: 0, conta: 0,
    y1: 0, y0: 0,            // 00 espera · 01 acesso · 10 bloqueado
    validar: false, acumulador: 0
  };
  const CLK_HZ = 16;

  function cc() {
    // CE = OR(C3^K3, C2^K2, C1^K1, C0^K0); CC = /CE
    const ce = sim.codigo.reduce((o, c, i) => o | (c ^ CODIGO[i]), 0);
    return ce ? 0 : 1;
  }

  // Um flanco ascendente do relógio: os flip-flops D carregam o próximo
  // estado e o contador avança quando o divisor chega a 10.
  function flanco() {
    sim.div = (sim.div + 1) % 10;
    const t10 = sim.conta === 9;
    const ativo = sim.y1 || sim.y0;
    let d1 = sim.y1, d0 = sim.y0;
    if (!ativo && sim.validar) {
      // espera → acesso (01) se CC = 1, bloqueado (10) se CC = 0
      d1 = cc() ? 0 : 1;
      d0 = cc() ? 1 : 0;
      sim.validar = false;
    } else if (ativo && t10 && sim.div === 0) {
      d1 = 0; d0 = 0;
    }
    const mudou = d1 !== sim.y1 || d0 !== sim.y0;
    // contador com enable (só conta fora da espera) e reset síncrono
    if (!ativo || mudou) sim.conta = 0;
    else if (sim.div === 0) sim.conta = (sim.conta + 1) % 10;
    sim.y1 = d1;
    sim.y0 = d0;
    if (mudou) {
      if (d0) FIO.sons.sinal();
      else if (d1) FIO.sons.clique(1);
    }
  }

  function mostrarLeds() {
    const on = sim.ligado;
    acender("clk", on && sim.clk === 1);
    ["q3", "q2", "q1", "q0"].forEach((n, i) => acender(n, on && ((sim.conta >> (3 - i)) & 1) === 1));
    acender("y1", on && sim.y1 === 1);
    acender("y0", on && sim.y0 === 1);
    acender("acesso", on && sim.y0 === 1);
    acender("erro", on && sim.y1 === 1);
    acender("cc", on && cc() === 1);
    luzAcesso.intensity = on && sim.y0 ? 0.4 : 0;
    luzErro.intensity = on && sim.y1 ? 0.4 : 0;
  }

  function posicaoAlavanca(g, v) { g.userData.alavanca.rotation.x = v ? -0.5 : 0.5; }
  posicaoAlavanca(chaveLigar, false);
  chavesCodigo.forEach(c => posicaoAlavanca(c, false));

  let jaMostrou = false;
  function alternarLigar() {
    sim.ligado = !sim.ligado;
    posicaoAlavanca(chaveLigar, sim.ligado);
    FIO.sons.clique(1);
    FIO.sons.zumbidoLigar(sim.ligado);
    if (!sim.ligado) { sim.y1 = sim.y0 = 0; sim.conta = 0; sim.div = 0; sim.validar = false; }
    atualizarDica();
    if (sim.ligado && !jaMostrou) {
      jaMostrou = true;
      setTimeout(mostrarPainel, 900);
    }
  }
  function mostrarPainel() {
    FIO.ui.painel(FIO.projetos.circuito, {extra: `<p class="nota">A placa nesta oficina é uma simulação simplificada do circuito: relógio com divisor por 10, contador de 4 bits, validação do código com XOR e OR (CC = /CE) e uma máquina de estados com dois flip-flops. O circuito completo está no ficheiro do Digital Works.</p>`});
  }
  function atualizarDica() {
    if (!sim.ligado) FIO.ui.dica("Liga o interruptor LIGAR da placa (ou tecla L) · clica na placa (ou T) para a ver de cima · WASD para andar");
    else FIO.ui.dica("Escolhe o código em C3 a C0 (teclas 1 a 4) e carrega em VALIDAR (V) · T para ver de cima · a prancheta reabre a ficha");
  }

  sel.registar(chaveLigar, alternarLigar, "ligar");
  chavesCodigo.forEach((c, i) => sel.registar(c, () => {
    sim.codigo[i] ^= 1;
    posicaoAlavanca(c, sim.codigo[i]);
    FIO.sons.clique(0.5);
  }, "C" + (3 - i)));
  sel.registar(botao, () => {
    FIO.sons.clique(0.7);
    tampaBotao.position.y = 0.016;
    setTimeout(() => { tampaBotao.position.y = 0.022; }, 160);
    if (!sim.ligado) { FIO.ui.mensagem("A placa está desligada."); return; }
    sim.validar = true;
  }, "validar");
  sel.registar(prancheta, mostrarPainel, "prancheta");
  sel.registar(postit, () => FIO.ui.mensagem("O código certo é 1011."), "post-it");

  // Andar livremente, porta de saída e vista de cima da placa.
  const obstaculos = [{x0: -1.65, x1: 1.65, z0: BZ - 0.5, z1: BZ + 0.5}];
  const andar = new FIO.Andar(camera, scene, {limites: {x0: -L / 2, x1: L / 2, z0: -F / 2, z1: F / 2}, obstaculos, piso: "betao"});
  const viagem = new FIO.Viagem(camera, andar.olhar);
  const porta = new FIO.Porta(scene, sel, {x: 2.4, z: F / 2 - 0.01, ry: Math.PI, corFolha: 0x4f6670, aoSair: p => FIO.pedirSaida(p)});
  sel.registar(chaoSala, h => andar.ir(h.ponto), "chão");
  const POS = new THREE.Vector3(0, 1.62, BZ + 0.85);
  const ALVO = new THREE.Vector3(0, 0.9, BZ - 0.05);
  const CIMA = new THREE.Vector3(0, 1.86, BZ + 0.02);
  const ALVO_CIMA = new THREE.Vector3(0, 0.9, BZ - 0.02);
  let modo = "pe"; // "pe" | "viagem" | "cima"

  function vistaDeCima() {
    if (modo === "cima") { voltarDePe(); return; }
    if (modo !== "pe") return;
    modo = "viagem";
    andar.ativo = false;
    andar.parar();
    viagem.ir(CIMA, ALVO_CIMA, 1.0, () => {
      modo = "cima";
      FIO.ui.dica("Vista de cima · clica nos interruptores e no botão · T, Esc ou WASD para voltar");
    });
  }
  function voltarDePe() {
    if (modo !== "cima") return;
    modo = "viagem";
    viagem.ir(POS, ALVO, 0.9, () => { modo = "pe"; andar.retomar(); atualizarDica(); });
  }
  sel.registar(placa, vistaDeCima, "placa");

  return {
    scene, camera,
    entrar() {
      modo = "pe";
      andar.colocar(POS, ALVO);
      porta.reiniciar();
      FIO.sons.ambienteSala("oficina");
      atualizarDica();
      mostrarLeds();
    },
    sair() {
      FIO.sons.zumbidoLigar(false);
      FIO.ui.dica("");
      andar.parar();
      if (sim.ligado) { sim.ligado = false; posicaoAlavanca(chaveLigar, false); }
    },
    atualizar(dt, tempo) {
      if (!viagem.atualizar(dt)) andar.atualizar(dt);
      porta.atualizar(dt, tempo);
      if (modo === "pe" && porta.perto(andar.pos)) porta.abrir();
      if (modo === "cima" && andar.aMexer()) { andar.teclas.clear(); voltarDePe(); }
      if (sim.ligado) {
        sim.acumulador += dt * CLK_HZ * 2;
        while (sim.acumulador >= 1) {
          sim.acumulador -= 1;
          sim.clk ^= 1;
          if (sim.clk === 1) flanco();
        }
      }
      mostrarLeds();
    },
    ponteiro(tipo, x, y, e) {
      if (modo === "viagem") return;
      const olhar = andar.olhar;
      if (tipo === "premir") olhar.premir(e.clientX, e.clientY);
      else if (tipo === "mover") {
        olhar.mover(e.clientX, e.clientY);
        if (olhar.arrastar) return;
        const h = sel.testar(x, y);
        FIO.ui.cursor(h && h.objeto !== chaoSala ? "pointer" : "grab");
      } else if (olhar.soltar() < 6) {
        const h = sel.testar(x, y);
        if (!h) return;
        if (h.objeto === chaoSala && modo !== "pe") return;
        h.objeto.userData.acao(h);
      }
    },
    roda(d) { if (modo === "pe") andar.roda(d); },
    tecla(codigo, premida) {
      if (premida) {
        if (codigo === "KeyL") { alternarLigar(); return true; }
        if (codigo === "KeyT") { vistaDeCima(); return true; }
        const n = {Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3}[codigo];
        if (n !== undefined) { chavesCodigo[n].userData.acao(); return true; }
        if (codigo === "KeyV" || codigo === "Enter") { botao.userData.acao(); return true; }
      }
      return andar.tecla(codigo, premida);
    },
    escape() {
      if (modo === "cima") { voltarDePe(); return true; }
      return false;
    },
    redimensionar(w, h) { camera.aspect = w / h; camera.updateProjectionMatrix(); },
    _sim: sim, _ligar: alternarLigar, _cima: vistaDeCima
  };
};
