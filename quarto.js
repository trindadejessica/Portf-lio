// Nó 4, o site Afagamentos: um quarto com cama de casal, armário e mesas de
// cabeceira. O chão é soalho de madeira em espinha, envernizado, com
// reflexo planar (a cena é desenhada uma segunda vez, vista de baixo do
// chão, para uma textura). Na mesa de cabeceira há uma caixa: abre-se, sai
// uma tábua de madeira e raspa-se para ler o projecto.
window.FIO = window.FIO || {};

FIO.criarQuarto = (renderer, qualidade) => {
  const T = FIO.texturas;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x2b2420);
  const camera = new THREE.PerspectiveCamera(58, innerWidth / innerHeight, 0.03, 40);
  const sel = new FIO.Selecionador(camera);

  const L = 5.4, A = 2.8, F = 4.6;
  const X0 = -L / 2, X1 = L / 2, Z0 = -F / 2, Z1 = F / 2;

  // Ruído e madeira em GLSL, partilhados pelo chão e pela tábua.
  const GLSL_MADEIRA = `
    float hash21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float ruido(vec2 p) {
      vec2 i = floor(p), f = fract(p);
      vec2 u = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash21(i), hash21(i + vec2(1, 0)), u.x), mix(hash21(i + vec2(0, 1)), hash21(i + vec2(1, 1)), u.x), u.y);
    }
    float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { s += a * ruido(p); p *= 2.03; a *= 0.5; } return s; }
    // p.x ao longo do veio (comprimento da tábua), p.y ao través.
    vec3 madeira(vec2 p, float s) {
      float desvio = fbm(vec2(p.x * 0.35, p.y * 2.0) + s * 17.0) * 3.0;
      float anel = 0.5 + 0.5 * sin((p.y * 9.0 + desvio + s * 6.0) * 3.14159);
      anel = pow(anel, 3.0);
      float poros = fbm(vec2(p.x * 2.5, p.y * 60.0) + s * 3.0);
      vec3 claro = vec3(0.62, 0.38, 0.19);
      vec3 escuro = vec3(0.36, 0.19, 0.08);
      vec3 c = mix(claro, escuro, anel * 0.55 + poros * 0.35);
      return c * (0.85 + 0.3 * hash21(vec2(s, s * 1.7)));
    }`;

  // ------------------------------------------------------------------
  // Luzes (as mesmas posições são passadas ao shader do chão).
  // ------------------------------------------------------------------
  // direcção para o sol: vem de fora da janela (parede da direita, +x)
  const DIR_JANELA = new THREE.Vector3(0.75, 0.5, 0.15).normalize();
  scene.add(new THREE.HemisphereLight(0xfff1e0, 0x8a7060, 1.0));
  const luzJanela = new THREE.DirectionalLight(0xfff0dd, 2.4);
  luzJanela.position.copy(DIR_JANELA).multiplyScalar(7);
  luzJanela.castShadow = qualidade.alta;
  luzJanela.shadow.mapSize.set(2048, 2048);
  Object.assign(luzJanela.shadow.camera, {left: -4, right: 4, top: 4, bottom: -4, near: 0.5, far: 14});
  luzJanela.shadow.bias = -0.0006;
  scene.add(luzJanela);
  const POS_CANDEEIRO = new THREE.Vector3(-1.62, 1.02, Z0 + 0.32);
  const luzCandeeiro = new THREE.PointLight(0xffc88a, 2.2, 5, 1.6);
  luzCandeeiro.position.copy(POS_CANDEEIRO);
  scene.add(luzCandeeiro);

  // ------------------------------------------------------------------
  // Paredes, tecto, rodapés, janela com cortinas.
  // ------------------------------------------------------------------
  const matParede = FIO.mat(0xe6dccf, 0.95);
  const matCabeceira = FIO.mat(0x9fae9a, 0.95); // parede da cama, verde-sálvia
  function parede(l, a, x, y, z, ry, mat) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(l, a), mat);
    m.position.set(x, y, z);
    m.rotation.y = ry;
    m.receiveShadow = true;
    m.castShadow = true; // as paredes tapam o sol: só entra pela janela
    scene.add(m);
  }
  parede(L, A, 0, A / 2, Z0, 0, matCabeceira);
  parede(L, A, 0, A / 2, Z1, Math.PI, matParede);
  parede(F, A, X0, A / 2, 0, Math.PI / 2, matParede);
  // parede da janela (direita) em pedaços, com o vão
  const JZ0 = -0.9, JZ1 = 0.9, JY0 = 0.9, JY1 = 2.3;
  parede(JZ0 - Z0, A, X1, A / 2, (Z0 + JZ0) / 2, -Math.PI / 2, matParede);
  parede(Z1 - JZ1, A, X1, A / 2, (JZ1 + Z1) / 2, -Math.PI / 2, matParede);
  parede(JZ1 - JZ0, JY0, X1, JY0 / 2, 0, -Math.PI / 2, matParede);
  parede(JZ1 - JZ0, A - JY1, X1, (A + JY1) / 2, 0, -Math.PI / 2, matParede);
  const vidro = new THREE.Mesh(new THREE.PlaneGeometry(JZ1 - JZ0, JY1 - JY0), new THREE.MeshBasicMaterial({color: 0xf3f6f8}));
  vidro.position.set(X1 + 0.08, (JY0 + JY1) / 2, 0);
  vidro.rotation.y = -Math.PI / 2;
  scene.add(vidro);
  const caixilho = FIO.mat(0xf4f1ea, 0.5);
  scene.add(FIO.caixa(0.08, 0.05, JZ1 - JZ0, caixilho, X1 + 0.02, JY0, 0));
  scene.add(FIO.caixa(0.08, 0.05, JZ1 - JZ0, caixilho, X1 + 0.02, JY1, 0));
  scene.add(FIO.caixa(0.08, JY1 - JY0, 0.05, caixilho, X1 + 0.02, (JY0 + JY1) / 2, 0));
  // cortinas de linho (planos ondulados)
  [-1, 1].forEach(s => {
    const geo = new THREE.PlaneGeometry(0.6, 2.4, 24, 1);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i += 1) pos.setZ(i, Math.sin(pos.getX(i) * 22) * 0.04);
    geo.computeVertexNormals();
    const c = new THREE.Mesh(geo, FIO.mat(0xf2ebe0, 0.95, 0, {side: THREE.DoubleSide, transparent: true, opacity: 0.92}));
    c.position.set(X1 - 0.12, 1.4, s * 1.15);
    c.rotation.y = -Math.PI / 2;
    c.castShadow = true;
    scene.add(c);
  });
  scene.add(FIO.cilindro(0.015, 0.015, 3.0, FIO.mat(0x2e2b2a, 0.4, 0.6), X1 - 0.12, 2.62, 0).rotateX(Math.PI / 2));
  const tecto = new THREE.Mesh(new THREE.PlaneGeometry(L, F), FIO.mat(0xf7f3ec, 1));
  tecto.rotation.x = Math.PI / 2;
  tecto.position.y = A;
  tecto.castShadow = true;
  scene.add(tecto);
  const matRodape = FIO.mat(0xf4f1ea, 0.6);
  scene.add(FIO.caixa(L, 0.1, 0.015, matRodape, 0, 0.05, Z0 + 0.008));
  scene.add(FIO.caixa(L, 0.1, 0.015, matRodape, 0, 0.05, Z1 - 0.008));
  scene.add(FIO.caixa(0.015, 0.1, F, matRodape, X0 + 0.008, 0.05, 0));
  // quadro na parede (uma pequena paisagem abstracta)
  const quadroT = document.createElement("canvas");
  quadroT.width = 256; quadroT.height = 192;
  const gq = quadroT.getContext("2d");
  const ceuG = gq.createLinearGradient(0, 0, 0, 192);
  ceuG.addColorStop(0, "#e9d3bd"); ceuG.addColorStop(1, "#c9876c");
  gq.fillStyle = ceuG; gq.fillRect(0, 0, 256, 192);
  gq.fillStyle = "#6f7c63"; gq.beginPath(); gq.moveTo(0, 130); gq.quadraticCurveTo(90, 90, 160, 125); gq.quadraticCurveTo(210, 145, 256, 115); gq.lineTo(256, 192); gq.lineTo(0, 192); gq.fill();
  gq.fillStyle = "#4b5443"; gq.beginPath(); gq.moveTo(0, 160); gq.quadraticCurveTo(120, 135, 256, 165); gq.lineTo(256, 192); gq.lineTo(0, 192); gq.fill();
  const texQuadro = new THREE.CanvasTexture(quadroT);
  texQuadro.colorSpace = THREE.SRGBColorSpace;
  const quadro = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.72), FIO.mat(0xffffff, 0.8, 0, {map: texQuadro}));
  quadro.position.set(-0.25, 1.85, Z0 + 0.03);
  scene.add(quadro);
  scene.add(FIO.caixa(1.06, 0.78, 0.03, FIO.mat(0x2e2b2a, 0.5), -0.25, 1.85, Z0 + 0.012));

  // ------------------------------------------------------------------
  // Cama de casal, mesas de cabeceira, candeeiro, armário.
  // ------------------------------------------------------------------
  const madeiraClara = FIO.mat(0xb48a5e, 0.5);
  const madeiraEscura = FIO.mat(0x6e4a30, 0.5);
  const CAMA_X = -0.25;
  const cama = new THREE.Group();
  cama.add(FIO.caixa(1.72, 0.28, 2.08, madeiraClara, 0, 0.22, 0));                   // estrado
  [[-0.8, -0.98], [0.8, -0.98], [-0.8, 0.98], [0.8, 0.98]].forEach(([x, z]) => cama.add(FIO.caixa(0.08, 0.1, 0.08, madeiraClara, x, 0.05, z)));
  cama.add(FIO.caixa(1.64, 0.22, 2.0, FIO.mat(0xf6f3ee, 0.9), 0, 0.47, 0));          // colchão
  // edredão de linho cor de terracota: tampo e abas que caem pelos lados
  const texLinho = T.tecido(0xc98f72, 10);
  texLinho.repeat.set(3, 3);
  const matLinho = FIO.mat(0xffffff, 0.95, 0, {map: texLinho});
  cama.add(FIO.caixa(1.74, 0.07, 1.5, matLinho, 0, 0.615, 0.27));
  [-1, 1].forEach(s => cama.add(FIO.caixa(0.03, 0.34, 1.5, matLinho, s * 0.875, 0.48, 0.27)));
  cama.add(FIO.caixa(1.78, 0.34, 0.03, matLinho, 0, 0.48, 1.03));
  cama.add(FIO.caixa(1.74, 0.05, 0.3, FIO.mat(0xeee6dc, 0.95), 0, 0.66, -0.35));     // lençol dobrado
  [-0.42, 0.42].forEach(x => {
    const almofada = new THREE.Mesh(new THREE.SphereGeometry(0.3, 24, 12), FIO.mat(0xf8f5f0, 0.95));
    almofada.scale.set(1.25, 0.32, 0.65);
    almofada.position.set(x, 0.68, -0.78);
    almofada.rotation.x = -0.25;
    almofada.castShadow = true;
    cama.add(almofada);
  });
  // cabeceira estofada (gomos verticais)
  for (let i = 0; i < 7; i += 1) {
    const gomo = FIO.cilindro(0.12, 0.12, 0.85, FIO.mat(0xffffff, 0.95, 0, {map: T.tecido(0xd9cbb7, 8)}), -0.72 + i * 0.24, 0.95, -1.06, 16);
    gomo.scale.z = 0.4;
    cama.add(gomo);
  }
  cama.position.set(CAMA_X, 0, Z0 + 1.1);
  cama.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  scene.add(cama);

  function mesaCabeceira(x) {
    const g = new THREE.Group();
    g.add(FIO.caixa(0.48, 0.5, 0.4, madeiraEscura, 0, 0.35, 0));
    g.add(FIO.caixa(0.44, 0.18, 0.01, madeiraClara, 0, 0.45, 0.2));                  // gaveta
    g.add(FIO.caixa(0.08, 0.015, 0.02, FIO.mat(0xc8a46a, 0.3, 1), 0, 0.45, 0.215));  // puxador
    [[-0.2, -0.16], [0.2, -0.16], [-0.2, 0.16], [0.2, 0.16]].forEach(([dx, dz]) => g.add(FIO.cilindro(0.015, 0.012, 0.1, madeiraEscura, dx, 0.05, dz, 8)));
    g.position.set(x, 0, Z0 + 0.32);
    g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    scene.add(g);
    return g;
  }
  mesaCabeceira(CAMA_X - 1.15);
  const mesaDireita = mesaCabeceira(CAMA_X + 1.15);
  // candeeiro na mesa da esquerda
  const candeeiro = new THREE.Group();
  candeeiro.add(FIO.cilindro(0.07, 0.08, 0.2, FIO.mat(0xe7dfd2, 0.4), 0, 0.7, 0, 20));
  const abajur = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 0.2, 24, 1, true),
    new THREE.MeshStandardMaterial({color: 0xfff1dc, emissive: 0xffcf96, emissiveIntensity: 0.7, side: THREE.DoubleSide, roughness: 1}));
  abajur.position.y = 0.9;
  candeeiro.add(abajur);
  candeeiro.position.set(CAMA_X - 1.15 - 0.05, 0, Z0 + 0.32);
  scene.add(candeeiro);
  // livros na mesa da esquerda, ao lado do candeeiro (a da direita fica só com a caixa)
  [0x7d3c3c, 0x2f4a6b, 0xd9b26a].forEach((c, i) => scene.add(FIO.caixa(0.15, 0.03, 0.21, FIO.mat(c, 0.8), CAMA_X - 1.0, 0.615 + i * 0.03, Z0 + 0.38 + i * 0.01)));

  // armário de duas portas na parede esquerda
  const armario = new THREE.Group();
  armario.add(FIO.caixa(0.6, 2.2, 1.6, madeiraClara, 0, 1.1, 0));
  [-0.4, 0.4].forEach(z => {
    armario.add(FIO.caixa(0.02, 2.05, 0.78, FIO.mat(0xc79d70, 0.45), 0.31, 1.1, z));
    armario.add(FIO.cilindro(0.01, 0.01, 0.3, FIO.mat(0xc8a46a, 0.3, 1), 0.34, 1.15, z > 0 ? 0.05 : -0.05, 10));
  });
  armario.add(FIO.caixa(0.62, 0.06, 1.62, madeiraEscura, 0, 2.23, 0));
  armario.position.set(X0 + 0.31, 0, 0.9);
  armario.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  scene.add(armario);
  // banco aos pés da cama
  const banco = new THREE.Group();
  banco.add(FIO.caixa(1.2, 0.12, 0.4, FIO.mat(0xffffff, 0.95, 0, {map: T.tecido(0xa9b49d, 8)}), 0, 0.42, 0));
  [[-0.55, -0.15], [0.55, -0.15], [-0.55, 0.15], [0.55, 0.15]].forEach(([x, z]) => banco.add(FIO.cilindro(0.02, 0.015, 0.36, madeiraEscura, x, 0.18, z, 8)));
  banco.position.set(CAMA_X, 0, Z0 + 2.45);
  banco.traverse(o => { if (o.isMesh) o.castShadow = true; });
  scene.add(banco);

  // ------------------------------------------------------------------
  // A caixa na mesa de cabeceira, com a tampa numa dobradiça.
  // ------------------------------------------------------------------
  const CX = CAMA_X + 1.15 + 0.03, CZ = Z0 + 0.3, CY = 0.6;
  const caixa = new THREE.Group();
  const matCaixa = FIO.mat(0x8a5634, 0.35);
  const lb = 0.26, ab = 0.09, pb = 0.18, e = 0.012;
  caixa.add(FIO.caixa(lb, e, pb, matCaixa, 0, e / 2, 0));
  caixa.add(FIO.caixa(lb, ab, e, matCaixa, 0, ab / 2, -pb / 2 + e / 2));
  caixa.add(FIO.caixa(lb, ab, e, matCaixa, 0, ab / 2, pb / 2 - e / 2));
  caixa.add(FIO.caixa(e, ab, pb, matCaixa, -lb / 2 + e / 2, ab / 2, 0));
  caixa.add(FIO.caixa(e, ab, pb, matCaixa, lb / 2 - e / 2, ab / 2, 0));
  caixa.add(FIO.caixa(lb - 2 * e, 0.004, pb - 2 * e, FIO.mat(0x7a1f2b, 1), 0, e + 0.002, 0)); // forro de veludo
  const dobradica = new THREE.Group();   // eixo na aresta de trás
  dobradica.position.set(0, ab, -pb / 2);
  const tampa = FIO.caixa(lb + 0.006, 0.02, pb + 0.006, matCaixa, 0, 0.01, pb / 2);
  dobradica.add(tampa);
  dobradica.add(FIO.caixa(0.03, 0.012, 0.006, FIO.mat(0xc8a46a, 0.3, 1), 0, 0.006, pb + 0.004)); // fecho
  // tampa com marchetaria: um losango mais claro
  const losango = new THREE.Mesh(new THREE.CircleGeometry(0.05, 4), FIO.mat(0xd9b07a, 0.35));
  losango.rotation.x = -Math.PI / 2;
  losango.position.set(0, 0.0205, pb / 2);
  dobradica.add(losango);
  caixa.add(dobradica);
  caixa.position.set(CX, CY, CZ);
  caixa.rotation.y = -0.25;
  caixa.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  scene.add(caixa);
  const brilhoCaixa = new THREE.PointLight(0xffe0b0, 0, 0.8, 2);
  brilhoCaixa.position.set(CX, CY + 0.25, CZ + 0.15);
  scene.add(brilhoCaixa);

  // ------------------------------------------------------------------
  // A tábua que se raspa. A máscara do que já foi raspado é uma textura
  // de render target onde se acumulam pinceladas (círculos suaves).
  // ------------------------------------------------------------------
  const p = FIO.projetos.site;
  const texInfo = T.placa([p.titulo, p.data, "O meu papel: " + p.papel, p.texto],
    {fundo: "#f4ecdf", cor: "#3a2a22", largura: 1024, altura: 640, titulo: 52, corpo: 27});
  const MASK_L = 256, MASK_A = 160;
  const mascara = new THREE.WebGLRenderTarget(MASK_L, MASK_A);
  const cenaPincel = new THREE.Scene();
  const camPincel = new THREE.OrthographicCamera(0, 1, 1, 0, -1, 1);
  const matPincel = new THREE.ShaderMaterial({
    transparent: true,
    blending: THREE.CustomBlending,
    blendEquation: THREE.MaxEquation,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneFactor,
    depthTest: false,
    depthWrite: false,
    uniforms: {uSemente: {value: 0}},
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      uniform float uSemente;
      varying vec2 vUv;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + uSemente) * 43758.5453); }
      void main() {
        float d = length(vUv - 0.5) * 2.0;
        // borda irregular, como lascas de verniz a saltar
        float bordo = 0.75 + 0.25 * hash(floor(vUv * 18.0));
        float a = smoothstep(bordo, bordo - 0.35, d);
        gl_FragColor = vec4(a, a, a, 1.0);
      }`
  });
  const pincel = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), matPincel);
  cenaPincel.add(pincel);
  const RAIO_PINCEL = 0.075; // em fracção da largura da tábua
  let pinceladas = [];
  let limparMascara = true;

  const matTabua = new THREE.ShaderMaterial({
    uniforms: {
      tInfo: {value: texInfo},
      tMascara: {value: mascara.texture},
      uRevelar: {value: 0},
      uLuz: {value: DIR_JANELA},
      uTempo: {value: 0}
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vMundo;
      void main() {
        vUv = uv;
        vNormal = normalize(mat3(modelMatrix) * normal);
        vec4 m = modelMatrix * vec4(position, 1.0);
        vMundo = m.xyz;
        gl_Position = projectionMatrix * viewMatrix * m;
      }`,
    fragmentShader: `
      ${GLSL_MADEIRA}
      uniform sampler2D tInfo;
      uniform sampler2D tMascara;
      uniform float uRevelar;
      uniform vec3 uLuz;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vMundo;
      void main() {
        float m = max(texture2D(tMascara, vUv).r, uRevelar);
        vec3 info = texture2D(tInfo, vUv).rgb;
        // camada de cima: madeira escura envernizada
        vec3 verniz = madeira(vec2(vUv.x * 6.0, vUv.y * 1.2), 3.0) * 0.8;
        // zona raspada: madeira crua e clara, com fibras levantadas
        vec3 crua = mix(vec3(0.86, 0.72, 0.55), vec3(0.74, 0.58, 0.4), fbm(vec2(vUv.x * 30.0, vUv.y * 300.0)));
        float lasca = smoothstep(0.15, 0.45, m) * (1.0 - smoothstep(0.55, 0.85, m));
        vec3 cor = mix(verniz, crua, smoothstep(0.1, 0.4, m));
        // o texto aparece por baixo da madeira crua, como se estivesse pirogravado
        cor = mix(cor, info * mix(vec3(1.0), crua * 1.1, 0.35), smoothstep(0.5, 0.85, m));
        cor *= 1.0 - lasca * 0.25 * fbm(vUv * 80.0);
        vec3 N = normalize(vNormal);
        vec3 V = normalize(cameraPosition - vMundo);
        float dif = 0.55 + 0.45 * max(dot(N, uLuz), 0.0);
        float esp = pow(max(dot(N, normalize(uLuz + V)), 0.0), 60.0) * (1.0 - smoothstep(0.1, 0.4, m)) * 0.6;
        gl_FragColor = vec4(cor * dif + esp, 1.0);
        #include <colorspace_fragment>
      }`
  });
  const TAB_L = 0.56, TAB_A = 0.35;
  const tabua = new THREE.Group();
  const faceTabua = new THREE.Mesh(new THREE.PlaneGeometry(TAB_L, TAB_A), matTabua);
  faceTabua.position.z = 0.0105;
  tabua.add(faceTabua);
  tabua.add(FIO.caixa(TAB_L + 0.02, TAB_A + 0.02, 0.02, FIO.mat(0x5b3720, 0.5), 0, 0, 0));
  tabua.visible = false;
  scene.add(tabua);
  // posição de partida (dentro da caixa) e final (a flutuar à frente)
  const TAB_INI = new THREE.Vector3(CX, CY + 0.05, CZ);
  const TAB_FIM = new THREE.Vector3(CX - 0.18, CY + 0.42, CZ + 0.42);
  const CAM_LER = new THREE.Vector3(CX - 0.3, CY + 0.5, CZ + 1.02);

  // ------------------------------------------------------------------
  // O chão: espinha de madeira, verniz e reflexo planar.
  // ------------------------------------------------------------------
  const escalaReflexo = qualidade.alta ? 0.6 : 0.35;
  const tamR = new THREE.Vector2();
  renderer.getDrawingBufferSize(tamR);
  const reflexo = new THREE.WebGLRenderTarget(Math.round(tamR.x * escalaReflexo), Math.round(tamR.y * escalaReflexo),
    {type: THREE.HalfFloatType});
  const camReflexo = new THREE.PerspectiveCamera();
  const matrizTextura = new THREE.Matrix4();
  const planoCorte = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.002);

  const matChao = new THREE.ShaderMaterial({
    uniforms: {
      tReflexo: {value: reflexo.texture},
      uMatrizTextura: {value: matrizTextura},
      uLuz: {value: DIR_JANELA},
      uCandeeiro: {value: POS_CANDEEIRO},
      uSomJanela: {value: new THREE.Vector3(X1, 1.6, 0)},
      uJanela: {value: new THREE.Vector4(JZ0, JZ1, JY0, JY1)},
      uTexel: {value: new THREE.Vector2(1 / reflexo.width, 1 / reflexo.height)}
    },
    vertexShader: `
      uniform mat4 uMatrizTextura;
      varying vec3 vMundo;
      varying vec4 vProj;
      void main() {
        vec4 m = modelMatrix * vec4(position, 1.0);
        vMundo = m.xyz;
        vProj = uMatrizTextura * m;
        gl_Position = projectionMatrix * viewMatrix * m;
      }`,
    fragmentShader: `
      ${GLSL_MADEIRA}
      uniform sampler2D tReflexo;
      uniform vec3 uLuz;
      uniform vec3 uCandeeiro;
      uniform vec3 uSomJanela;
      uniform vec4 uJanela;
      uniform vec2 uTexel;
      varying vec3 vMundo;
      varying vec4 vProj;

      // Espinha: tacos de 1 x 4 (largura 9 cm). Os tacos formam escadas
      // H_k = [k, k+4] x [k, k+1] e V_k = [k, k+1] x [k+1, k+5]; a escada
      // repete-se com o vector (4, -4). Procura-se o taco que contém p.
      const float LT = 4.0;
      vec4 espinha(vec2 p, out float horizontal) {
        float b0 = floor((p.x - p.y) / (2.0 * LT));
        for (int db = -1; db <= 1; db++) {
          float b = b0 + float(db);
          vec2 q = p - b * vec2(LT, -LT);
          float k = floor(q.y);
          if (q.x >= k && q.x < k + LT) { horizontal = 1.0; return vec4(q.x - k, q.y - k, b, k); }
          k = floor(q.x);
          if (q.y >= k + 1.0 && q.y < k + 1.0 + LT) { horizontal = 0.0; return vec4(q.y - k - 1.0, q.x - k, b + 100.0, k); }
        }
        horizontal = 1.0;
        return vec4(0.0);
      }

      void main() {
        // padrão rodado 45 graus, como nos soalhos portugueses em espinha
        vec2 pw = vMundo.xz / 0.09;
        vec2 p = vec2(pw.x + pw.y, pw.y - pw.x) * 0.70710678;
        float hz;
        vec4 t = espinha(p, hz);
        float semente = hash21(t.zw * 0.37 + 1.7);
        vec3 base = madeira(vec2(t.x, t.y + semente * 5.0), semente * 10.0);
        // juntas escuras entre tacos
        float jx = min(t.x, LT - t.x), jy = min(t.y, 1.0 - t.y);
        float junta = 1.0 - smoothstep(0.0, 0.035, min(jx / LT * 4.0, jy));
        base *= 1.0 - junta * 0.55;

        vec3 N = vec3(0.0, 1.0, 0.0);
        // pequena ondulação do verniz (desvia o reflexo)
        vec2 ond = vec2(fbm(vMundo.xz * 3.0), fbm(vMundo.xz * 3.0 + 9.0)) - 0.5;
        N = normalize(N + vec3(ond.x, 0.0, ond.y) * 0.015);
        vec3 V = normalize(cameraPosition - vMundo);

        // luz: o sol só chega onde o raio do chão até ao sol passa pelo vão
        // da janela (mancha de sol exacta, com bordas suaves), mais o
        // candeeiro (pontual) e a luz difusa da sala.
        float tJ = (uSomJanela.x - vMundo.x) / uLuz.x;
        vec2 naJanela = vec2(vMundo.z + tJ * uLuz.z, tJ * uLuz.y);
        float dentro = smoothstep(uJanela.x, uJanela.x + 0.08, naJanela.x) * smoothstep(uJanela.y, uJanela.y - 0.08, naJanela.x)
                     * smoothstep(uJanela.z, uJanela.z + 0.08, naJanela.y) * smoothstep(uJanela.w, uJanela.w - 0.08, naJanela.y);
        float dif = max(dot(N, uLuz), 0.0) * 1.6 * dentro;
        vec3 Lc = uCandeeiro - vMundo;
        float dc = length(Lc);
        vec3 corCand = vec3(1.0, 0.78, 0.54) * max(dot(N, Lc / dc), 0.0) * 1.4 / (1.0 + dc * dc * 0.9);
        vec3 luz = vec3(0.5, 0.43, 0.38) + vec3(1.0, 0.94, 0.85) * dif + corCand;
        vec3 cor = base * luz;

        // reflexo: amostragem projectiva com um pequeno desfoque (5 toques)
        vec2 uvR = vProj.xy / vProj.w + ond * 0.005;
        vec3 r = texture2D(tReflexo, uvR).rgb * 0.4;
        r += texture2D(tReflexo, uvR + vec2(uTexel.x * 2.0, 0.0)).rgb * 0.15;
        r += texture2D(tReflexo, uvR - vec2(uTexel.x * 2.0, 0.0)).rgb * 0.15;
        r += texture2D(tReflexo, uvR + vec2(0.0, uTexel.y * 2.0)).rgb * 0.15;
        r += texture2D(tReflexo, uvR - vec2(0.0, uTexel.y * 2.0)).rgb * 0.15;
        float fresnel = 0.06 + 0.94 * pow(1.0 - max(dot(N, V), 0.0), 5.0);
        float brilho = mix(0.3, 0.95, fresnel) * (1.0 - junta * 0.7);
        cor = mix(cor, r, brilho * 0.62) + r * 0.12;

        // brilho especular do verniz (janela e candeeiro)
        cor += vec3(1.0, 0.95, 0.85) * pow(max(dot(N, normalize(uLuz + V)), 0.0), 120.0) * 1.2 * dentro;
        cor += vec3(1.0, 0.8, 0.55) * pow(max(dot(N, normalize(Lc / dc + V)), 0.0), 80.0) * 0.6;
        gl_FragColor = vec4(cor, 1.0);
        #include <colorspace_fragment>
      }`
  });
  const chao = new THREE.Mesh(new THREE.PlaneGeometry(L, F), matChao);
  chao.rotation.x = -Math.PI / 2;
  scene.add(chao);
  // sombras na madeira: um plano que só recebe sombras, por cima do chão
  if (qualidade.alta) {
    const somb = new THREE.Mesh(new THREE.PlaneGeometry(L, F), new THREE.ShadowMaterial({opacity: 0.35}));
    somb.rotation.x = -Math.PI / 2;
    somb.position.y = 0.001;
    somb.receiveShadow = true;
    somb.raycast = () => {};
    scene.add(somb);
  }

  // Desenhar o reflexo: câmara espelhada no plano y = 0, com o vector "up"
  // também espelhado (como no Reflector do Three.js), e um plano de corte
  // para não reflectir o que está por baixo do chão.
  const tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3();
  function desenharReflexo() {
    camera.updateMatrixWorld();
    const pos = tmpA.setFromMatrixPosition(camera.matrixWorld);
    const dir = tmpB.set(0, 0, -1).applyQuaternion(camera.quaternion);
    const alvo = pos.clone().add(dir);
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
    camReflexo.position.set(pos.x, -pos.y, pos.z);
    camReflexo.up.set(up.x, -up.y, up.z);
    camReflexo.lookAt(alvo.x, -alvo.y, alvo.z);
    camReflexo.fov = camera.fov;
    camReflexo.aspect = camera.aspect;
    camReflexo.near = camera.near;
    camReflexo.far = camera.far;
    camReflexo.updateProjectionMatrix();
    camReflexo.updateMatrixWorld();
    // matriz que leva um ponto do mundo às coordenadas [0,1] da textura
    matrizTextura.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
    matrizTextura.multiply(camReflexo.projectionMatrix).multiply(camReflexo.matrixWorldInverse);

    chao.visible = false;
    const sombrasAntes = renderer.shadowMap.autoUpdate;
    renderer.shadowMap.autoUpdate = false;
    renderer.clippingPlanes = [planoCorte];
    renderer.setRenderTarget(reflexo);
    renderer.clear();
    renderer.render(scene, camReflexo);
    renderer.clippingPlanes = [];
    renderer.shadowMap.autoUpdate = sombrasAntes;
    chao.visible = true;
  }
  planoCorte.constant = 0.0; // mantém só o que está acima do chão (y >= 0)

  // Pinceladas pendentes → máscara.
  function desenharPinceladas() {
    if (!limparMascara && pinceladas.length === 0) return;
    const autoClear = renderer.autoClear;
    renderer.setRenderTarget(mascara);
    if (limparMascara) {
      renderer.setClearColor(0x000000, 1);
      renderer.clear();
      limparMascara = false;
    }
    renderer.autoClear = false;
    pinceladas.forEach(([u, v]) => {
      pincel.position.set(u, v, 0);
      pincel.scale.set(RAIO_PINCEL * 2, RAIO_PINCEL * 2 * TAB_L / TAB_A, 1);
      pincel.rotation.z = Math.random() * 6.28;
      matPincel.uniforms.uSemente.value = Math.random() * 100;
      renderer.render(cenaPincel, camPincel);
    });
    pinceladas = [];
    renderer.autoClear = autoClear;
  }

  // Medir a fracção raspada lendo a máscara (como na semana 13).
  const pixeis = new Uint8Array(MASK_L * MASK_A * 4);
  function cobertura() {
    renderer.readRenderTargetPixels(mascara, 0, 0, MASK_L, MASK_A, pixeis);
    let n = 0;
    for (let i = 0; i < pixeis.length; i += 4) if (pixeis[i] > 140) n += 1;
    return n / (MASK_L * MASK_A);
  }

  // ------------------------------------------------------------------
  // Estado e interacção: andar pelo quarto, ir à caixa, abri-la de perto,
  // raspar, fechar a caixa e continuar a andar, sair pela porta.
  // ------------------------------------------------------------------
  const obstaculos = [
    {x0: CAMA_X - 0.9, x1: CAMA_X + 0.9, z0: Z0, z1: Z0 + 2.18},                 // cama
    {x0: CAMA_X - 1.15 - 0.26, x1: CAMA_X - 1.15 + 0.26, z0: Z0, z1: Z0 + 0.54},  // mesas de cabeceira
    {x0: CAMA_X + 1.15 - 0.26, x1: CAMA_X + 1.15 + 0.26, z0: Z0, z1: Z0 + 0.54},
    {x0: X0, x1: X0 + 0.64, z0: 0.9 - 0.82, z1: 0.9 + 0.82},                     // armário
    {x0: CAMA_X - 0.62, x1: CAMA_X + 0.62, z0: Z0 + 2.45 - 0.22, z1: Z0 + 2.45 + 0.22} // banco
  ];
  const andar = new FIO.Andar(camera, scene, {limites: {x0: X0, x1: X1, z0: Z0, z1: Z1}, obstaculos, piso: "madeira"});
  const viagem = new FIO.Viagem(camera, andar.olhar);
  const porta = new FIO.Porta(scene, sel, {x: 1.75, z: Z1 - 0.01, ry: Math.PI, corFolha: 0xf0ebe2, aoSair: pt => FIO.pedirSaida(pt)});
  sel.registar(chao, h => andar.ir(h.ponto), "chão");

  const ENTRADA = new THREE.Vector3(1.3, 1.62, 0.9);
  const OLHAR_ENTRADA = new THREE.Vector3(-0.3, 0.45, Z0 + 0.8);
  // de perto, a olhar a caixa ligeiramente de cima e de frente
  const CAM_CAIXA = new THREE.Vector3(CX - 0.08, CY + 0.36, CZ + 0.42);
  const OLHAR_CAIXA = new THREE.Vector3(CX, CY + 0.06, CZ);
  const DE_PE = new THREE.Vector3(CX - 0.2, 1.62, CZ + 1.25);

  let fase = "quarto";     // quarto → aproximar → abrir → ler → fechar → quarto
  let tAbrir = 0;
  let viagemLer = false;
  let raspando = false;
  let ultimoUv = null;
  let ultimoTempoUv = 0;
  let tempoMedir = 0;
  let revelado = false;
  let revelar = 0;
  let painelMostrado = false;

  const suave = x => x * x * (3 - 2 * x);
  // abertura com um pequeno ressalto no fim, como uma tampa de madeira
  const comRessalto = x => { const c = 1.7; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };

  function posicionarCaixa(tampa, tab) {
    dobradica.rotation.x = -1.95 * tampa;
    const k = suave(Math.max(0, Math.min(1, tab)));
    tabua.visible = k > 0.001;
    tabua.position.lerpVectors(TAB_INI, TAB_FIM, k);
    tabua.scale.setScalar(0.3 + 0.7 * k);
    const alvoRot = Math.atan2(CAM_LER.x - TAB_FIM.x, CAM_LER.z - TAB_FIM.z);
    tabua.rotation.set(-Math.PI / 2 * (1 - k) - 0.15 * k, alvoRot * k, 0);
  }

  function abrirCaixa() {
    if (fase !== "quarto") return;
    fase = "aproximar";
    andar.ativo = false;
    andar.parar();
    FIO.ui.dica("");
    viagem.ir(CAM_CAIXA, OLHAR_CAIXA, 1.5, () => {
      fase = "abrir";
      tAbrir = 0;
      viagemLer = false;
      FIO.sons.clique(0.35);
      setTimeout(() => FIO.sons.dobradica(false), 150);
    });
  }
  function fecharCaixa() {
    if (fase !== "ler") return;
    fase = "fechar";
    raspando = false;
    FIO.sons.rasparParar();
    FIO.ui.fecharPainel();
    tAbrir = 1;
    viagem.ir(DE_PE, new THREE.Vector3(CX - 0.6, 0.9, CZ - 0.2), 1.6);
  }
  sel.registar(caixa, abrirCaixa, "caixa");
  sel.registar(faceTabua, () => {}, "tábua");
  sel.registar(armario, () => FIO.ui.mensagem("O armário está fechado. A caixa na mesa de cabeceira não."), "armário");
  sel.registar(cama, () => FIO.ui.mensagem("O chão foi afagado e envernizado, repara no brilho."), "cama");

  function mostrarPainel() {
    painelMostrado = true;
    FIO.ui.painel(p, {extra: `<p class="nota">O soalho deste quarto é desenhado num shader: tacos em espinha, veios com ruído, verniz com reflexo planar e fresnel.</p>`});
  }
  function dicaLer() {
    FIO.ui.dica(revelado ? "Esc, WASD ou clique fora da tábua para fechar a caixa e voltar ao quarto"
      : "Arrasta sobre a madeira para raspar (ou barra de espaço) · Esc para fechar a caixa");
  }
  function dicaQuarto() {
    FIO.ui.dica("WASD ou setas para andar · arrastar para olhar · clica na caixa da mesa de cabeceira · a porta leva de volta ao fio");
  }

  return {
    scene, camera,
    entrar() {
      andar.colocar(ENTRADA, OLHAR_ENTRADA);
      porta.reiniciar();
      fase = "quarto";
      posicionarCaixa(0, 0);
      revelado = false;
      revelar = 0;
      matTabua.uniforms.uRevelar.value = 0;
      limparMascara = true;
      painelMostrado = false;
      brilhoCaixa.intensity = 0;
      FIO.sons.ambienteSala("quarto");
      dicaQuarto();
    },
    sair() { FIO.sons.rasparParar(); andar.parar(); FIO.ui.dica(""); },
    antesDeRenderizar(r) {
      desenharPinceladas();
      desenharReflexo();
    },
    atualizar(dt, tempo) {
      if (!viagem.atualizar(dt)) andar.atualizar(dt);
      porta.atualizar(dt, tempo);
      if (fase === "quarto" && porta.perto(andar.pos)) porta.abrir();
      brilhoCaixa.intensity = fase === "quarto" ? 0.25 + 0.2 * Math.sin(tempo * 2.5) : (fase === "abrir" ? 0.4 : 0);
      if (fase === "ler" && andar.aMexer()) { andar.teclas.clear(); fecharCaixa(); }
      if (fase === "abrir") {
        tAbrir = Math.min(1, tAbrir + dt / 2.8);
        // a tampa abre devagar (0 a 40%), a tábua sai depois (40 a 100%)
        const a = Math.min(1, tAbrir / 0.4);
        posicionarCaixa(comRessalto(a), (tAbrir - 0.42) / 0.58);
        if (tAbrir > 0.5 && !viagemLer) { viagemLer = true; viagem.ir(CAM_LER, TAB_FIM, 1.3); }
        if (tAbrir >= 1 && !viagem.ativa) {
          fase = "ler";
          dicaLer();
          if (revelado && !painelMostrado) mostrarPainel();
        }
      } else if (fase === "fechar") {
        tAbrir = Math.max(0, tAbrir - dt / 1.6);
        // ao contrário: a tábua volta para a caixa e só depois a tampa fecha
        posicionarCaixa(suave(Math.min(1, tAbrir / 0.4)), (tAbrir - 0.42) / 0.58);
        if (tAbrir < 0.4 && tAbrir + dt / 1.6 >= 0.4) FIO.sons.dobradica(true);
        if (tAbrir <= 0 && !viagem.ativa) {
          fase = "quarto";
          andar.retomar();
          dicaQuarto();
        }
      }
      if (revelado && revelar < 1) {
        revelar = Math.min(1, revelar + dt * 0.8);
        matTabua.uniforms.uRevelar.value = revelar * revelar;
        if (revelar >= 1 && !painelMostrado && fase === "ler") mostrarPainel();
      }
      // o som esmorece quando o rato pára
      if (raspando && performance.now() - ultimoTempoUv > 80) FIO.sons.rasparIntensidade(0);
      tempoMedir += dt;
      if (fase === "ler" && !revelado && tempoMedir > 0.4) {
        tempoMedir = 0;
        const c = cobertura();
        if (c > 0.02) FIO.ui.dica(`Arrasta sobre a madeira para raspar · ${Math.round(Math.min(1, c / 0.6) * 100)}% · Esc para fechar a caixa`);
        if (c > 0.6) {
          revelado = true;
          raspando = false;
          FIO.sons.rasparParar();
          FIO.sons.sinal();
          dicaLer();
        }
      }
    },
    ponteiro(tipo, x, y, e) {
      if (fase === "aproximar" || fase === "abrir" || fase === "fechar") return;
      const olhar = andar.olhar;
      if (tipo === "premir") {
        if (fase === "ler" && !revelado) {
          const h = sel.testar(x, y);
          if (h && h.objeto === faceTabua) { raspando = true; ultimoUv = h.uv.clone(); ultimoTempoUv = performance.now(); return; }
        }
        olhar.premir(e.clientX, e.clientY);
      } else if (tipo === "mover") {
        if (raspando) {
          const h = sel.testar(x, y);
          if (!h || h.objeto !== faceTabua) return;
          const uv = h.uv;
          // pinceladas ao longo do segmento desde a última posição
          const d = uv.distanceTo(ultimoUv);
          const passos = Math.max(1, Math.ceil(d / (RAIO_PINCEL * 0.35)));
          for (let i = 1; i <= passos; i += 1) {
            pinceladas.push([ultimoUv.x + (uv.x - ultimoUv.x) * i / passos, ultimoUv.y + (uv.y - ultimoUv.y) * i / passos]);
          }
          const agora = performance.now();
          const vel = d / Math.max(1, agora - ultimoTempoUv) * 1000;
          FIO.sons.rasparIntensidade(Math.min(1, vel * 0.9));
          ultimoTempoUv = agora;
          ultimoUv = uv.clone();
          return;
        }
        olhar.mover(e.clientX, e.clientY);
        if (!olhar.arrastar) {
          const h = sel.testar(x, y);
          if (fase === "ler") FIO.ui.cursor(h && h.objeto === faceTabua && !revelado ? "crosshair" : "grab");
          else FIO.ui.cursor(h && h.objeto !== chao ? "pointer" : "grab");
        }
      } else {
        if (raspando) { raspando = false; FIO.sons.rasparParar(); return; }
        if (olhar.soltar() < 6) {
          const h = sel.testar(x, y);
          if (fase === "ler") {
            // clicar fora da tábua fecha a caixa
            if (!h || h.objeto !== faceTabua) fecharCaixa();
            else if (revelado && !painelMostrado) mostrarPainel();
            return;
          }
          if (h) h.objeto.userData.acao(h);
        }
      }
    },
    roda(d) { if (fase === "quarto") andar.roda(d); },
    // Sem rato: Enter abre a caixa e a barra de espaço raspa um pouco.
    tecla(codigo, premida) {
      if (codigo === "Space") {
        if (!premida) { FIO.sons.rasparParar(); return true; }
        if (fase === "ler" && !revelado) {
          const r = Math.random;
          const u = r(), v = r();
          for (let i = 0; i < 12; i += 1) pinceladas.push([u + (r() - 0.5) * 0.25, v + (r() - 0.5) * 0.25]);
          FIO.sons.rasparIntensidade(0.7);
        }
        return true;
      }
      if (codigo === "Enter" && premida && fase === "quarto") { abrirCaixa(); return true; }
      return andar.tecla(codigo, premida);
    },
    escape() {
      if (fase === "ler") { fecharCaixa(); return true; }
      return fase !== "quarto"; // durante as animações o Esc não faz sair
    },
    redimensionar(w, h) {
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.getDrawingBufferSize(tamR);
      reflexo.setSize(Math.round(tamR.x * escalaReflexo), Math.round(tamR.y * escalaReflexo));
      matChao.uniforms.uTexel.value.set(1 / reflexo.width, 1 / reflexo.height);
    },
    _raspar(n = 400) {
      const r = T.aleatorio(5);
      for (let i = 0; i < n; i += 1) pinceladas.push([r(), r()]);
    },
    _abrir: abrirCaixa,
    _cobertura: () => cobertura()
  };
};
