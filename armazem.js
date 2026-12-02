// Nó 3, planeador de contentores: um armazém de logística onde o visitante
// anda como operador. Há estantes com paletes, um contentor encostado à
// porta do cais a ser carregado por um empilhador (com som), e um telemóvel
// com a aplicação. Quando o visitante se aproxima, o operador pára e
// pergunta se já usou a aplicação.
window.FIO = window.FIO || {};

FIO.criarArmazem = (renderer, qualidade) => {
  const T = FIO.texturas;
  const scene = new THREE.Scene();
  const COR_CEU = new THREE.Color(0xcfdbe6);
  scene.background = COR_CEU;
  const camera = new THREE.PerspectiveCamera(65, innerWidth / innerHeight, 0.05, 200);
  const olhar = new FIO.Olhar(camera, {limiteGuinada: Math.PI, limiteInclinacao: 1.2});
  const sel = new FIO.Selecionador(camera);

  const W = 48, H = 11, D = 34;
  const X0 = -W / 2, X1 = W / 2, Z0 = -D / 2, Z1 = D / 2;
  const PORTA = {z: 8, largura: 3.4, altura: 3.6};

  // ------------------------------------------------------------------
  // Edifício: chão de betão afagado com linhas amarelas, paredes de chapa,
  // cobertura com asnas e luminárias.
  // ------------------------------------------------------------------
  const texChao = T.betao();
  texChao.repeat.set(10, 7);
  const chao = new THREE.Mesh(new THREE.PlaneGeometry(W, D), FIO.mat(0x9a9590, 0.35, 0, {map: texChao}));
  chao.rotation.x = -Math.PI / 2;
  scene.add(chao);

  const matLinha = new THREE.MeshBasicMaterial({color: 0xe3b51c});
  function linhaChao(x, z, l, a) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(l, a), matLinha);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.004, z);
    m.raycast = () => {};
    scene.add(m);
  }
  // corredores marcados ao longo das estantes e o caminho até ao cais
  linhaChao(0, -0.2, 30, 0.1);
  linhaChao(0, 5.6, 30, 0.1);
  linhaChao(19, PORTA.z - 2.1, 10, 0.1);
  linhaChao(19, PORTA.z + 2.1, 10, 0.1);
  // passadeira de peões (zebra) junto à mesa do telemóvel
  for (let i = 0; i < 7; i += 1) linhaChao(-12, 7 + i * 0.6, 2.4, 0.3);

  const texChapa = T.acoContentor("#b8bfc4");
  texChapa.repeat.set(8, 1);
  const matParede = FIO.mat(0xffffff, 0.7, 0.3, {map: texChapa});
  const paredes = new THREE.Group();
  function painel(l, a, x, y, z, ry) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(l, a), matParede);
    m.position.set(x, y, z);
    m.rotation.y = ry;
    paredes.add(m);
  }
  painel(W, H, 0, H / 2, Z0, 0);
  painel(W, H, 0, H / 2, Z1, Math.PI);
  painel(D, H, X0, H / 2, 0, Math.PI / 2);
  // parede do cais com a abertura da porta
  const zA = PORTA.z - PORTA.largura / 2, zB = PORTA.z + PORTA.largura / 2;
  painel(zA - Z0, H, X1, H / 2, (Z0 + zA) / 2, -Math.PI / 2);
  painel(Z1 - zB, H, X1, H / 2, (zB + Z1) / 2, -Math.PI / 2);
  painel(PORTA.largura, H - PORTA.altura, X1, (H + PORTA.altura) / 2, PORTA.z, -Math.PI / 2);
  scene.add(paredes);
  // faixas amarelas e pretas na moldura da porta
  const matAviso = FIO.mat(0xe3b51c, 0.6);
  scene.add(FIO.caixa(0.2, PORTA.altura, 0.15, matAviso, X1 - 0.08, PORTA.altura / 2, zA - 0.08));
  scene.add(FIO.caixa(0.2, PORTA.altura, 0.15, matAviso, X1 - 0.08, PORTA.altura / 2, zB + 0.08));
  // porta de enrolar recolhida
  scene.add(FIO.cilindro(0.3, 0.3, PORTA.largura + 0.4, FIO.mat(0x7d868c, 0.5, 0.6), X1 - 0.35, PORTA.altura + 0.3, PORTA.z).rotateX(Math.PI / 2));
  // cobertura
  const tecto = new THREE.Mesh(new THREE.PlaneGeometry(W, D), FIO.mat(0x9fa6ab, 0.8, 0.2));
  tecto.rotation.x = Math.PI / 2;
  tecto.position.y = H;
  scene.add(tecto);
  const matAsna = FIO.mat(0x4b5258, 0.5, 0.6);
  for (let x = X0 + 4; x < X1; x += 6) {
    scene.add(FIO.caixa(0.25, 0.4, D, matAsna, x, H - 0.4, 0));
    // luminárias industriais (discos que emitem) penduradas
    for (let z = Z0 + 5; z < Z1; z += 8) {
      const lum = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.6, 0.25, 20, 1, true), FIO.mat(0x50585e, 0.4, 0.7, {side: THREE.DoubleSide}));
      lum.position.set(x + 3, H - 1.6, z);
      scene.add(lum);
      const disco = new THREE.Mesh(new THREE.CircleGeometry(0.42, 20), new THREE.MeshBasicMaterial({color: 0xfffbf0}));
      disco.rotation.x = Math.PI / 2;
      disco.position.set(x + 3, H - 1.72, z);
      scene.add(disco);
    }
  }
  scene.add(new THREE.HemisphereLight(0xfdfaf2, 0x8f8a84, 1.9));
  const luzGeral = new THREE.DirectionalLight(0xffffff, 1.0);
  luzGeral.position.set(-6, 12, 5);
  scene.add(luzGeral);
  const luzCais = new THREE.PointLight(0xfff0d8, 30, 18, 2);
  luzCais.position.set(18, 5, PORTA.z);
  scene.add(luzCais);

  // Lá fora: asfalto e a luz do dia a entrar pela porta.
  const asfalto = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), FIO.mat(0x4a4b4d, 0.9));
  asfalto.rotation.x = -Math.PI / 2;
  asfalto.position.set(X1 + 20, -0.01, PORTA.z);
  scene.add(asfalto);
  const sol = new THREE.DirectionalLight(0xfff2dc, 1.6);
  sol.position.set(X1 + 20, 15, PORTA.z + 6);
  sol.target.position.set(X1 + 6, 0, PORTA.z);
  scene.add(sol, sol.target);

  // ------------------------------------------------------------------
  // Estantes de paletes (instanciadas): montantes azuis, longarinas cor de
  // laranja, paletes de madeira e caixas de cartão.
  // ------------------------------------------------------------------
  const unidade = new THREE.BoxGeometry(1, 1, 1);
  const lotes = {};
  function inst(chave, material, sx, sy, sz, x, y, z, ry = 0) {
    if (!lotes[chave]) lotes[chave] = {material, matrizes: []};
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(sx, sy, sz));
    lotes[chave].matrizes.push(m);
  }
  const matMontante = FIO.mat(0x2453a0, 0.5, 0.4);
  const matLongarina = FIO.mat(0xe0661e, 0.5, 0.3);
  const matPalete = FIO.mat(0xb48a5a, 0.85);
  const matCaixas = [0, 1, 2, 3].map(i => FIO.mat(0xffffff, 0.85, 0, {map: T.cartao(9430 + i * 7)}));
  const matFilme = FIO.mat(0xdfe6ea, 0.2, 0, {transparent: true, opacity: 0.35});
  const rndE = T.aleatorio(404);

  function palete(x, y, z, ry, carga = true) {
    inst("palete", matPalete, 1.2, 0.14, 0.8, x, y + 0.07, z, ry);
    if (!carga) return;
    const alt = 0.6 + Math.floor(rndE() * 3) * 0.3;
    const c = Math.floor(rndE() * 4);
    inst("caixa" + c, matCaixas[c], 1.15, alt, 0.78, x, y + 0.14 + alt / 2, z, ry);
    if (rndE() < 0.5) inst("filme", matFilme, 1.18, alt + 0.02, 0.8, x, y + 0.15 + alt / 2, z, ry);
  }

  const RACK = {x0: -14, x1: 14, baia: 2.8, prof: 1.1, niveis: [0, 1.7, 3.4, 5.1], topo: 6.6};
  const filas = [{z: -13, duplo: false}, {z: -7.2, duplo: true}, {z: -1.4, duplo: true}];
  const obstaculos = []; // caixas AABB no plano XZ para colisões
  filas.forEach(f => {
    const fundos = f.duplo ? [f.z - RACK.prof / 2 - 0.05, f.z + RACK.prof / 2 + 0.05] : [f.z];
    fundos.forEach((zc, lado) => {
      for (let x = RACK.x0; x <= RACK.x1 + 0.01; x += RACK.baia) {
        [-RACK.prof / 2, RACK.prof / 2].forEach(dz => inst("montante", matMontante, 0.09, RACK.topo, 0.09, x, RACK.topo / 2, zc + dz));
        inst("travessa", matMontante, 0.05, 0.05, RACK.prof, x, 0.4, zc);
        inst("travessa", matMontante, 0.05, 0.05, RACK.prof, x, 3.2, zc);
      }
      RACK.niveis.forEach((y, n) => {
        if (n > 0) {
          [-RACK.prof / 2, RACK.prof / 2].forEach(dz =>
            inst("longarina", matLongarina, RACK.x1 - RACK.x0, 0.12, 0.06, 0, y, zc + dz));
        }
        for (let x = RACK.x0 + RACK.baia / 2; x < RACK.x1; x += RACK.baia) {
          [-0.65, 0.65].forEach(dx => {
            if (rndE() < 0.12) return;
            palete(x + dx, y + (n > 0 ? 0.06 : 0), zc, Math.PI / 2 * 0 + 0, true);
          });
        }
      });
    });
    const meia = f.duplo ? RACK.prof + 0.1 : RACK.prof / 2;
    obstaculos.push({x0: RACK.x0 - 0.2, x1: RACK.x1 + 0.2, z0: f.z - meia - 0.1, z1: f.z + meia + 0.1});
  });
  // A baia de onde o empilhador tira paletes fica vazia no nível do chão.

  // ------------------------------------------------------------------
  // O contentor (40 pés), lá fora, com as portas abertas para o cais.
  // ------------------------------------------------------------------
  const CL = 12.19, CA = 2.59, CW = 2.44;
  const CX0 = X1 + 0.4; // boca do contentor
  const contentor = new THREE.Group();
  const texLado = T.acoContentor("#2f4a78", "MUTU 529620 2");
  texLado.repeat.set(3, 1);
  const matLado = FIO.mat(0xffffff, 0.55, 0.4, {map: texLado, side: THREE.DoubleSide});
  const texInterior = T.acoContentor("#3c5a88");
  texInterior.repeat.set(6, 1);
  const matInterior = FIO.mat(0xffffff, 0.7, 0.3, {map: texInterior, side: THREE.DoubleSide});
  const espessura = 0.06;
  [[CL, CA, espessura, CL / 2, CA / 2, -CW / 2], [CL, CA, espessura, CL / 2, CA / 2, CW / 2]].forEach(([l, a, p, x, y, z]) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(l, a, p), [matLado, matLado, matLado, matLado, matInterior, matLado]);
    m.position.set(x, y, z);
    contentor.add(m);
  });
  contentor.add(FIO.caixa(espessura, CA, CW, matLado, CL, CA / 2, 0));
  contentor.add(FIO.caixa(CL, espessura, CW, matLado, CL / 2, CA, 0));
  const soalho = FIO.caixa(CL, 0.05, CW, FIO.mat(0x6b4a33, 0.8), CL / 2, 0.025, 0);
  contentor.add(soalho);
  // portas abertas a 270°, encostadas às paredes laterais do contentor
  [-1, 1].forEach(s => contentor.add(FIO.caixa(CW / 2, CA, 0.05, matLado, CW / 4, CA / 2, s * (CW / 2 + 0.06))));
  contentor.position.set(CX0, 0.0, PORTA.z);
  scene.add(contentor);
  // paredes do contentor como obstáculos (pode-se entrar pela boca)
  obstaculos.push({x0: CX0, x1: CX0 + CL, z0: PORTA.z - CW / 2 - 0.1, z1: PORTA.z - CW / 2 + 0.05});
  obstaculos.push({x0: CX0, x1: CX0 + CL, z0: PORTA.z + CW / 2 - 0.05, z1: PORTA.z + CW / 2 + 0.1});

  // Paletes já carregadas no contentor (crescem com o trabalho do empilhador).
  const carga = new THREE.Group();
  contentor.add(carga);
  const contPor = id => FIO.contentores.find(c => c.id === id);
  const volumesX = contPor("X").volumes;
  let proximoVolume = 0;
  function paleteComEtiqueta(id) {
    const g = new THREE.Group();
    g.add(FIO.caixa(1.2, 0.14, 0.8, matPalete, 0, 0.07, 0));
    const alt = 1.0;
    const m = new THREE.Mesh(new THREE.BoxGeometry(1.15, alt, 0.78),
      FIO.mat(0xffffff, 0.85, 0, {map: T.cartao(id)}));
    m.position.y = 0.14 + alt / 2;
    g.add(m);
    return g;
  }
  const LUGARES = 8;
  function lugarNoContentor(i) {
    // duas paletes lado a lado, do fundo para a boca
    const fila = Math.floor(i / 2), lado = i % 2;
    return new THREE.Vector3(CL - 0.8 - fila * 1.3, 0.05, (lado ? 1 : -1) * 0.55);
  }
  for (let i = 0; i < 3; i += 1) {
    const p = paleteComEtiqueta(volumesX[i % volumesX.length].id);
    const pos = lugarNoContentor(i);
    p.position.copy(pos);
    p.rotation.y = Math.PI / 2;
    carga.add(p);
  }
  proximoVolume = 3;

  // ------------------------------------------------------------------
  // Mesa de expedição com o telemóvel, o computador e etiquetas.
  // ------------------------------------------------------------------
  const MESA = new THREE.Vector3(-12, 0, 11.4);
  const mesa = new THREE.Group();
  mesa.add(FIO.caixa(2.0, 0.05, 0.9, FIO.mat(0xd8d2c6, 0.6), 0, 0.92, 0));
  [[-0.95, -0.4], [0.95, -0.4], [-0.95, 0.4], [0.95, 0.4]].forEach(([x, z]) => mesa.add(FIO.caixa(0.05, 0.9, 0.05, metalMesa(), x, 0.45, z)));
  function metalMesa() { return FIO.mat(0x5e6a70, 0.45, 0.6); }
  // monitor com o planeador aberto
  const monitor = new THREE.Group();
  monitor.add(FIO.caixa(0.62, 0.38, 0.03, FIO.mat(0x1b1b1b, 0.5), 0, 0.25, 0));
  const ecraMonitor = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 0.34), new THREE.MeshBasicMaterial({
    map: T.placa(["Planeador de carregamento", "Contentor X · MUTU 529620/2", "Contentor Y · MUTU 530118/7", "Volumes por carregar: 9"],
      {fundo: "#14324f", cor: "#e7eef6", largura: 768, altura: 450, titulo: 44, corpo: 32})
  }));
  ecraMonitor.position.set(0, 0.25, 0.016);
  monitor.add(ecraMonitor);
  monitor.add(FIO.caixa(0.05, 0.12, 0.05, FIO.mat(0x1b1b1b, 0.5), 0, 0.03, -0.02));
  monitor.position.set(0.45, 0.945, -0.2);
  mesa.add(monitor);
  // rolo de etiquetas e uma pistola de leitura
  const rolo = FIO.cilindro(0.08, 0.08, 0.1, FIO.mat(0xf4f1ea, 0.7), -0.6, 1.0, -0.2, 20).rotateX(Math.PI / 2);
  mesa.add(rolo);
  // o telemóvel
  const telemovel = new THREE.Group();
  telemovel.add(FIO.caixa(0.075, 0.009, 0.155, FIO.mat(0x111111, 0.3, 0.4), 0, 0.0045, 0));
  const ecraTel = new THREE.Mesh(new THREE.PlaneGeometry(0.068, 0.145), new THREE.MeshBasicMaterial({
    map: T.placa(["Planeador", "toca para", "abrir"], {fundo: "#1f4e8c", cor: "#ffffff", largura: 256, altura: 540, titulo: 44, corpo: 34})
  }));
  ecraTel.rotation.x = -Math.PI / 2;
  ecraTel.position.y = 0.0095;
  telemovel.add(ecraTel);
  telemovel.position.set(-0.15, 0.945, 0.1);
  telemovel.rotation.y = 0.3;
  mesa.add(telemovel);
  // halo de chamada de atenção sobre o telemóvel
  const brilho = new THREE.Mesh(new THREE.RingGeometry(0.11, 0.13, 32), new THREE.MeshBasicMaterial({color: 0xffd23a, transparent: true, opacity: 0.8, side: THREE.DoubleSide}));
  brilho.rotation.x = -Math.PI / 2;
  brilho.position.set(-0.15, 0.95, 0.1);
  mesa.add(brilho);
  mesa.position.copy(MESA);
  scene.add(mesa);
  obstaculos.push({x0: MESA.x - 1.05, x1: MESA.x + 1.05, z0: MESA.z - 0.5, z1: MESA.z + 0.5});

  // Paletes soltas no chão perto do cais, à espera de carga.
  for (let i = 0; i < 4; i += 1) palete(14 + (i % 2) * 1.5, 0, 12 + Math.floor(i / 2) * 1.2, 0, true);
  obstaculos.push({x0: 13.2, x1: 16.3, z0: 11.5, z1: 13.7});

  Object.entries(lotes).forEach(([, {material, matrizes}]) => {
    const im = new THREE.InstancedMesh(unidade, material, matrizes.length);
    matrizes.forEach((m, i) => im.setMatrixAt(i, m));
    scene.add(im);
  });

  // Sombras de contacto falsas: planos escuros e suaves sob as estantes.
  const canvasSombra = document.createElement("canvas");
  canvasSombra.width = canvasSombra.height = 64;
  const gs = canvasSombra.getContext("2d");
  const gr = gs.createRadialGradient(32, 32, 4, 32, 32, 32);
  gr.addColorStop(0, "rgba(0,0,0,0.55)");
  gr.addColorStop(1, "rgba(0,0,0,0)");
  gs.fillStyle = gr;
  gs.fillRect(0, 0, 64, 64);
  const texSombra = new THREE.CanvasTexture(canvasSombra);
  const matSombra = new THREE.MeshBasicMaterial({map: texSombra, transparent: true, depthWrite: false});
  function sombra(l, p, x, z) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(l, p), matSombra);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.006, z);
    m.raycast = () => {};
    scene.add(m);
    return m;
  }
  obstaculos.slice(0, 3).forEach(o => sombra(o.x1 - o.x0 + 1, o.z1 - o.z0 + 1, (o.x0 + o.x1) / 2, (o.z0 + o.z1) / 2));

  // ------------------------------------------------------------------
  // O empilhador e o operador.
  // ------------------------------------------------------------------
  const emp = new THREE.Group();
  const amarelo = FIO.mat(0xf2b01e, 0.45, 0.2);
  const preto = FIO.mat(0x1c1c1c, 0.6);
  const cinza = FIO.mat(0x4a4f54, 0.4, 0.7);
  emp.add(FIO.caixa(1.15, 0.7, 1.9, amarelo, 0, 0.6, -0.2));              // chassis
  emp.add(FIO.caixa(1.1, 0.6, 0.6, cinza, 0, 0.7, -1.0));                 // contrapeso
  emp.add(FIO.caixa(0.5, 0.12, 0.5, preto, 0, 1.0, -0.35));               // banco
  emp.add(FIO.caixa(0.5, 0.5, 0.1, preto, 0, 1.25, -0.6));                // costas
  // tejadilho de protecção
  [[-0.5, 0.35], [0.5, 0.35], [-0.5, -0.9], [0.5, -0.9]].forEach(([x, z]) => emp.add(FIO.caixa(0.06, 1.3, 0.06, preto, x, 1.6, z)));
  emp.add(FIO.caixa(1.1, 0.05, 1.35, preto, 0, 2.25, -0.27));
  // rodas
  [[-0.55, 0.45, 0.32], [0.55, 0.45, 0.32], [-0.55, -0.85, 0.27], [0.55, -0.85, 0.27]].forEach(([x, z, r]) => {
    const roda = FIO.cilindro(r, r, 0.25, preto, x, r, z, 20);
    roda.rotation.z = Math.PI / 2;
    emp.add(roda);
  });
  // mastro e garfos (o carro sobe e desce)
  emp.add(FIO.caixa(0.08, 2.3, 0.1, cinza, -0.35, 1.15, 0.85));
  emp.add(FIO.caixa(0.08, 2.3, 0.1, cinza, 0.35, 1.15, 0.85));
  const carro = new THREE.Group();
  carro.add(FIO.caixa(0.9, 0.5, 0.06, cinza, 0, 0.3, 0.95));
  carro.add(FIO.caixa(0.12, 0.05, 1.1, cinza, -0.25, 0.05, 1.5));
  carro.add(FIO.caixa(0.12, 0.05, 1.1, cinza, 0.25, 0.05, 1.5));
  carro.position.y = 0.1;
  emp.add(carro);
  // pirilampo
  const pirilampo = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 8), new THREE.MeshBasicMaterial({color: 0xff9a1a}));
  pirilampo.position.set(0.4, 2.33, -0.6);
  emp.add(pirilampo);
  // o operador: colete refletor, capacete
  const operador = new THREE.Group();
  const pele = FIO.mat(0xc99a7a, 0.7);
  operador.add(FIO.caixa(0.42, 0.55, 0.26, FIO.mat(0xdaf542, 0.6), 0, 1.38, -0.35));   // colete
  operador.add(FIO.caixa(0.36, 0.1, 0.24, FIO.mat(0xd6d6d6, 0.4), 0, 1.38, -0.35));   // faixa reflectora
  const cabeca = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 12), pele);
  cabeca.position.set(0, 1.8, -0.33);
  operador.add(cabeca);
  const capacete = new THREE.Mesh(new THREE.SphereGeometry(0.135, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), FIO.mat(0xffffff, 0.35));
  capacete.position.set(0, 1.83, -0.33);
  operador.add(capacete);
  [-0.26, 0.26].forEach(x => {
    const braco = FIO.caixa(0.1, 0.45, 0.1, FIO.mat(0x2b3a55, 0.7), x, 1.35, -0.15);
    braco.rotation.x = -0.9;
    operador.add(braco);
  });
  [-0.12, 0.12].forEach(x => operador.add(FIO.caixa(0.13, 0.12, 0.5, FIO.mat(0x2b3a55, 0.7), x, 1.05, -0.12)));
  emp.add(operador);
  const sombraEmp = sombra(2.2, 3.2, 0, 0);
  scene.add(emp);

  // A palete que vai nos garfos.
  let paleteGarfos = null;
  function pegarPalete() {
    const id = volumesX[proximoVolume % volumesX.length].id;
    paleteGarfos = paleteComEtiqueta(id);
    paleteGarfos.position.set(0, 0.08, 1.5);
    paleteGarfos.rotation.y = Math.PI / 2;
    carro.add(paleteGarfos);
  }
  function largarPalete() {
    if (!paleteGarfos) return;
    carro.remove(paleteGarfos);
    const n = carga.children.length;
    if (n >= LUGARES) {
      // contentor cheio: fecha-se o lote e começa outro (as paletes somem)
      carga.clear();
    }
    const pos = lugarNoContentor(carga.children.length);
    paleteGarfos.position.copy(pos);
    paleteGarfos.rotation.y = Math.PI / 2;
    carga.add(paleteGarfos);
    paleteGarfos = null;
    proximoVolume += 1;
  }

  // Percurso: pontos onde o empilhador tem de chegar, com o sentido de
  // marcha e o que faz ao chegar. O centro do empilhador fica 1,6 m atrás da
  // ponta dos garfos.
  const BAIA_X = 4.2;
  const FRENTE_RACK = filas[2].z + RACK.prof + 0.15; // face da fila mais à frente
  const percurso = [
    {p: [BAIA_X, FRENTE_RACK + 4.0], re: false},
    {p: [BAIA_X, FRENTE_RACK + 1.7], re: false, garfo: 0.12, acao: "pegar"},
    {p: [BAIA_X, FRENTE_RACK + 4.4], re: true, garfo: 0.3},
    {p: [12, PORTA.z - 0.2], re: false},
    {p: [X1 - 3, PORTA.z], re: false},
    {p: null, re: false, garfo: 0.12, acao: "largar"},   // ponto calculado ao lugar no contentor
    {p: [X1 - 4, PORTA.z], re: true, garfo: 0.3},
    {p: [10, 4.6], re: false},
    {p: [BAIA_X + 2.5, FRENTE_RACK + 4.4], re: false}
  ];
  const npc = {pos: new THREE.Vector2(BAIA_X, FRENTE_RACK + 5), rumo: Math.PI, vel: 0, i: 0, espera: 0, parado: false, garfo: 0.3, pegarVazio: false};

  function alvoAtual() {
    const w = percurso[npc.i];
    if (w.p) return new THREE.Vector2(w.p[0], w.p[1]);
    // largar: a ponta dos garfos tem de chegar ao lugar livre
    const n = carga.children.length >= LUGARES ? 0 : carga.children.length;
    const l = lugarNoContentor(n);
    return new THREE.Vector2(CX0 + l.x - 1.6, PORTA.z + l.z * 0.0);
  }

  function atualizarNPC(dt, jogador) {
    const w = percurso[npc.i];
    const alvo = alvoAtual();
    const dist = alvo.distanceTo(npc.pos);
    // o operador pára quando o visitante está perto
    const dJog = Math.hypot(jogador.x - npc.pos.x, jogador.z - npc.pos.y);
    if (dJog < 4.2) npc.parado = true;
    else if (dJog > 6.0) npc.parado = false;

    let velAlvo = 0;
    if (npc.espera > 0) {
      npc.espera -= dt;
    } else if (!npc.parado) {
      const dir = alvo.clone().sub(npc.pos);
      // rumo desejado: para onde vai (ou o contrário, em marcha-atrás)
      let rumoAlvo = Math.atan2(dir.x, dir.y) + (w.re ? Math.PI : 0);
      let dif = Math.atan2(Math.sin(rumoAlvo - npc.rumo), Math.cos(rumoAlvo - npc.rumo));
      if (dist > 0.3) npc.rumo += Math.sign(dif) * Math.min(Math.abs(dif), dt * 1.6);
      const alinhado = Math.max(0, Math.cos(dif));
      velAlvo = (w.re ? -1 : 1) * Math.min(3.0, dist * 1.2 + 0.3) * alinhado * alinhado;
      if (dist < 0.12) {
        velAlvo = 0;
        if (w.acao === "pegar") pegarPalete();
        if (w.acao === "largar") largarPalete();
        if (w.acao) npc.espera = 1.0;
        npc.i = (npc.i + 1) % percurso.length;
      }
    }
    npc.vel += (velAlvo - npc.vel) * Math.min(1, dt * 2.5);
    npc.pos.x += Math.sin(npc.rumo) * npc.vel * dt;
    npc.pos.y += Math.cos(npc.rumo) * npc.vel * dt;
    // garfos sobem para circular, descem para pegar e largar
    const garfoAlvo = (percurso[npc.i].garfo !== undefined && alvo.distanceTo(npc.pos) < 1.5) ? percurso[npc.i].garfo : 0.3;
    npc.garfo += (garfoAlvo - npc.garfo) * Math.min(1, dt * 2);
    carro.position.y = npc.garfo;
    emp.position.set(npc.pos.x, 0, npc.pos.y);
    emp.rotation.y = npc.rumo;
    sombraEmp.position.set(npc.pos.x, 0.006, npc.pos.y);
    return {marchaAtras: npc.vel < -0.05};
  }

  // ------------------------------------------------------------------
  // O visitante: primeira pessoa, WASD ou setas, arrastar para olhar,
  // clicar no chão para ir até lá. Colisões círculo contra caixas.
  // ------------------------------------------------------------------
  const INICIO = new THREE.Vector3(-17, 1.7, 13);
  const jog = {pos: INICIO.clone(), destino: null, teclas: new Set()};
  const RAIO = 0.35;
  const marcador = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.28, 32),
    new THREE.MeshBasicMaterial({color: 0xffffff, transparent: true, opacity: 0.85, depthWrite: false}));
  marcador.rotation.x = -Math.PI / 2;
  marcador.visible = false;
  marcador.raycast = () => {};
  scene.add(marcador);
  let distPasso = 0;
  function irPara(p) {
    jog.destino = new THREE.Vector3(p.x, 0, p.z);
    marcador.position.set(p.x, 0.012, p.z);
    marcador.visible = true;
  }

  function colidir(p) {
    p.x = Math.max(X0 + RAIO, Math.min(CX0 + CL - 0.3, p.x));
    p.z = Math.max(Z0 + RAIO, Math.min(Z1 - RAIO, p.z));
    // fora do armazém só se entra no contentor (pela boca)
    if (p.x > X1 - RAIO && Math.abs(p.z - PORTA.z) > CW / 2 - RAIO) p.x = X1 - RAIO;
    const lista = obstaculos.concat([{x0: npc.pos.x - 0.75, x1: npc.pos.x + 0.75, z0: npc.pos.y - 0.75, z1: npc.pos.y + 0.75}]);
    // as paletes já carregadas no contentor também são sólidas
    carga.children.forEach(c => {
      const x = contentor.position.x + c.position.x, z = contentor.position.z + c.position.z;
      lista.push({x0: x - 0.42, x1: x + 0.42, z0: z - 0.62, z1: z + 0.62});
    });
    for (const o of lista) {
      const cx = Math.max(o.x0, Math.min(o.x1, p.x));
      const cz = Math.max(o.z0, Math.min(o.z1, p.z));
      const dx = p.x - cx, dz = p.z - cz;
      const d = Math.hypot(dx, dz);
      if (d < RAIO) {
        if (d > 1e-5) { p.x = cx + dx / d * RAIO; p.z = cz + dz / d * RAIO; }
        else p.z = o.z1 + RAIO;
      }
    }
  }

  function moverJogador(dt) {
    const frente = new THREE.Vector3(-Math.sin(olhar.guinada), 0, -Math.cos(olhar.guinada));
    const direita = new THREE.Vector3(-frente.z, 0, frente.x);
    const v = new THREE.Vector3();
    const t = jog.teclas;
    if (t.has("KeyW") || t.has("ArrowUp")) v.add(frente);
    if (t.has("KeyS") || t.has("ArrowDown")) v.sub(frente);
    if (t.has("KeyD") || t.has("ArrowRight")) v.add(direita);
    if (t.has("KeyA") || t.has("ArrowLeft")) v.sub(direita);
    if (v.lengthSq() > 0) jog.destino = null;
    else if (jog.destino) {
      v.set(jog.destino.x - jog.pos.x, 0, jog.destino.z - jog.pos.z);
      if (v.length() < 0.2) { jog.destino = null; v.set(0, 0, 0); }
    }
    if (v.lengthSq() > 0) v.normalize().multiplyScalar(3.2 * dt);
    const antes = jog.pos.clone();
    jog.pos.add(v);
    colidir(jog.pos);
    const andado = jog.pos.distanceTo(antes);
    if (jog.destino && v.lengthSq() > 0 && andado < v.length() * 0.2) jog.destino = null; // caminho bloqueado
    marcador.visible = !!jog.destino;
    if (marcador.visible) marcador.scale.setScalar(1 + 0.15 * Math.sin(performance.now() * 0.008));
    distPasso += andado;
    if (distPasso > 0.8) { distPasso = 0; FIO.sons.passo("betao"); }
    // balanço da passada
    const passo = v.length() > 0 && !FIO.movimentoReduzido ? Math.sin(performance.now() * 0.011) * 0.025 : 0;
    camera.position.set(jog.pos.x, 1.7 + passo, jog.pos.z);
  }

  // ------------------------------------------------------------------
  // O telemóvel (interface HTML): primeiro a ficha do projecto, depois a
  // aplicação simplificada com os contentores X e Y e as listas de volumes.
  // ------------------------------------------------------------------
  const elTel = document.querySelector("#telemovel");
  const ecraHtml = elTel.querySelector(".ecra");
  const hora = () => new Date().toLocaleTimeString("pt-PT", {hour: "2-digit", minute: "2-digit"});
  let usouApp = false;

  function ecraInfo() {
    const p = FIO.projetos.contentores;
    ecraHtml.innerHTML = `
      <div class="barra"><span>${hora()}</span><span>4G ▮▮▮</span></div>
      <div class="corpo">
        <p style="color:#55636f;margin:0">${p.data}</p>
        <h3>${p.titulo}</h3>
        <p><b>O meu papel:</b> ${p.papel}</p>
        <p>${p.texto}</p>
        <button class="acao" data-ir="app">Seguinte</button>
      </div>`;
  }
  function ecraApp(sel = null) {
    const c = {X: contPor("X"), Y: contPor("Y")};
    const cartao = (k) => `
      <button class="contentor ${sel === k ? "sel" : ""}" data-c="${k}">
        <b>Contentor ${k} · ${c[k].codigo}</b>
        <span>${c[k].tipo} · destino ${c[k].destino} · ${c[k].volumes.length} volumes</span>
      </button>`;
    let lista = "";
    if (sel) {
      lista = `<table><thead><tr><th>Volume</th><th>Descrição</th><th>Peso</th><th>Empilha</th></tr></thead><tbody>
        ${c[sel].volumes.map(v => `<tr><td><b>${v.id}</b></td><td>${v.desc}</td><td>${v.peso} kg</td><td>${v.sobrepor ? "sim" : "não"}</td></tr>`).join("")}
      </tbody></table>`;
    }
    ecraHtml.innerHTML = `
      <div class="barra"><span>${hora()}</span><span>4G ▮▮▮</span></div>
      <div class="app-topo">Carregamentos de hoje</div>
      <div class="corpo">
        ${cartao("X")}${cartao("Y")}
        ${lista || `<p style="color:#55636f">Toca num contentor para ver os volumes.</p>`}
        <button class="acao sec" data-ir="info">Voltar à ficha</button>
      </div>`;
  }
  ecraHtml.addEventListener("click", e => {
    const b = e.target.closest("button");
    if (!b) return;
    FIO.sons.clique(0.35);
    if (b.dataset.ir === "app") { usouApp = true; ecraApp(); }
    else if (b.dataset.ir === "info") ecraInfo();
    else if (b.dataset.c) ecraApp(b.dataset.c);
  });
  elTel.querySelector(".pousar").addEventListener("click", pousar);
  function pegarTelemovel() {
    const d = Math.hypot(jog.pos.x - MESA.x, jog.pos.z - MESA.z);
    if (d > 3.5) { irPara(new THREE.Vector3(MESA.x + 0.2, 0, MESA.z + 1.3)); FIO.ui.mensagem("A caminho da mesa…", 1500); return; }
    FIO.sons.clique(0.4);
    ecraInfo();
    elTel.hidden = false;
    brilho.visible = false;
    telemovel.visible = false;
    FIO.ui.esconderMensagem();
  }
  function pousar() {
    if (elTel.hidden) return false;
    elTel.hidden = true;
    telemovel.visible = true;
    return true;
  }

  sel.registar(telemovel, pegarTelemovel, "telemóvel");
  sel.registar(chao, (h) => irPara(h.ponto), "chão");
  sel.registar(rolo, () => FIO.ui.mensagem("Rolo de etiquetas para identificar os volumes (9432, 9433…)."), "rolo");
  sel.registar(mesa, () => FIO.ui.mensagem("Mesa de expedição. O telemóvel é o que tem o anel amarelo."), "mesa");
  sel.registar(emp, () => FIO.ui.mensagem(usouApp ? "O operador está a carregar o contentor X." : "Já usaste a aplicação?", 2400), "empilhador");
  sel.registar(monitor, () => FIO.ui.mensagem("O planeador no computador do escritório. No telemóvel há uma versão simplificada."), "monitor");

  // Balão de fala sobre o operador.
  const elMsg = document.querySelector("#mensagem");
  let balao = false;
  function atualizarBalao() {
    if (npc.parado && elTel.hidden) {
      const p = new THREE.Vector3(npc.pos.x, 2.55, npc.pos.y).project(camera);
      if (p.z < 1 && Math.abs(p.x) < 1.1 && Math.abs(p.y) < 1.1) {
        elMsg.textContent = usouApp ? "Obrigado! Assim sei por onde começar a carregar." : "Já usaste a aplicação?";
        elMsg.hidden = false;
        elMsg.style.left = ((p.x * 0.5 + 0.5) * innerWidth) + "px";
        elMsg.style.top = ((-p.y * 0.5 + 0.5) * innerHeight - 50) + "px";
        balao = true;
        return;
      }
    }
    if (balao) { elMsg.hidden = true; elMsg.style.left = ""; elMsg.style.top = ""; balao = false; }
  }

  const porta = new FIO.Porta(scene, sel, {x: X0 + 0.01, z: 14.5, ry: Math.PI / 2, corFolha: 0x9aa4aa, aoSair: p => FIO.pedirSaida(p)});

  let ativo = false;
  return {
    scene, camera,
    entrar() {
      ativo = true;
      jog.pos.copy(INICIO);
      jog.destino = null;
      jog.teclas.clear();
      olhar.apontar(INICIO, new THREE.Vector3(0, 1.2, 4), true);
      olhar.aplicar(1);
      camera.position.copy(INICIO);
      brilho.visible = telemovel.visible = true;
      porta.reiniciar();
      FIO.sons.empilhadorLigar();
      FIO.sons.ambienteSala("armazem");
      FIO.ui.dica("WASD ou setas para andar, arrastar para olhar · clica no chão para ir · o telemóvel está na mesa à esquerda (E para pegar) · a porta atrás de ti leva de volta ao fio");
    },
    sair() {
      ativo = false;
      jog.destino = null;
      marcador.visible = false;
      FIO.sons.empilhadorDesligar();
      pousar();
      if (balao) { elMsg.hidden = true; elMsg.style.left = ""; elMsg.style.top = ""; balao = false; }
      FIO.ui.dica("");
    },
    atualizar(dt, tempo) {
      olhar.aplicar(dt);
      if (elTel.hidden) moverJogador(dt);
      else camera.position.set(jog.pos.x, 1.7, jog.pos.z);
      porta.atualizar(dt, tempo);
      if (porta.perto(jog.pos)) porta.abrir();
      const {marchaAtras} = atualizarNPC(dt, jog.pos);
      // som do empilhador: distância e lado (esquerda/direita) em relação à câmara
      const rel = new THREE.Vector3(npc.pos.x, 1, npc.pos.y).sub(camera.position);
      const direita = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
      const pan = rel.clone().normalize().dot(direita);
      if (ativo) FIO.sons.empilhadorAtualizar(rel.length(), pan, Math.min(1, Math.abs(npc.vel) / 3), marchaAtras, dt);
      pirilampo.material.color.setHSL(0.08, 1, 0.35 + 0.25 * (Math.sin(tempo * 8) > 0 ? 1 : 0));
      brilho.material.opacity = 0.4 + 0.4 * Math.sin(tempo * 4);
      brilho.scale.setScalar(1 + 0.15 * Math.sin(tempo * 4));
      atualizarBalao();
    },
    ponteiro(tipo, x, y, e) {
      if (tipo === "premir") olhar.premir(e.clientX, e.clientY);
      else if (tipo === "mover") {
        olhar.mover(e.clientX, e.clientY);
        if (!olhar.arrastar) {
          const h = sel.testar(x, y);
          FIO.ui.cursor(h && h.objeto !== chao ? "pointer" : "grab");
        }
      } else if (olhar.soltar() < 6) {
        const h = sel.testar(x, y);
        if (h) h.objeto.userData.acao(h);
      }
    },
    tecla(codigo, premida) {
      if (codigo === "KeyE" && premida) { if (elTel.hidden) pegarTelemovel(); else pousar(); return true; }
      const usadas = ["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"];
      if (!usadas.includes(codigo)) return false;
      if (premida) jog.teclas.add(codigo); else jog.teclas.delete(codigo);
      return true;
    },
    escape() { return pousar(); },
    redimensionar(w, h) { camera.aspect = w / h; camera.updateProjectionMatrix(); },
    _npc: npc, _jog: jog, _pegarTelemovel: pegarTelemovel
  };
};
