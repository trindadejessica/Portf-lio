// O mundo do fio: um tecido ondulado (a paisagem) que o fio cose como um
// pesponto, entrando e saindo da trama. Em quatro pontos o fio sobe e dá um
// nó; cada nó é a porta de um projecto, e o fio muda de material de nó para
// nó: lã, cobre, aço de contentor, madeira.
window.FIO = window.FIO || {};

FIO.criarMundo = (renderer, qualidade) => {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.5, 2000);

  const COR_NEVOA = new THREE.Color(0xf1dccb);
  const LUZ = new THREE.Vector3(-0.45, 0.75, 0.35).normalize();

  // ---------------------------------------------------------------------
  // 1. A altura do tecido. A mesma fórmula existe aqui, em JavaScript, e no
  //    shader do terreno, em GLSL: o fio e a câmara precisam de saber onde
  //    está a superfície sem perguntar ao GPU.
  // ---------------------------------------------------------------------
  function altura(x, z) {
    return 2.6 * Math.sin(x * 0.045 + 1.3) * Math.cos(z * 0.052)
      + 1.4 * Math.sin(x * 0.11 + z * 0.07)
      + 0.7 * Math.sin(z * 0.17 - x * 0.05)
      + 1.1 * Math.abs(Math.sin(x * 0.07 + z * 0.095));
  }
  const GLSL_ALTURA = `
    float altura(vec2 p) {
      return 2.6 * sin(p.x * 0.045 + 1.3) * cos(p.y * 0.052)
        + 1.4 * sin(p.x * 0.11 + p.y * 0.07)
        + 0.7 * sin(p.y * 0.17 - p.x * 0.05)
        + 1.1 * abs(sin(p.x * 0.07 + p.y * 0.095));
    }`;
  const caminhoZ = x => 16 * Math.sin(x * 0.021) + 5 * Math.sin(x * 0.063 + 1.0);

  // Ruído de valor com hash, como na semana 7. Partilhado pelos shaders.
  const GLSL_RUIDO = `
    float hash21(vec2 p) {
      p = fract(p * vec2(123.34, 456.21));
      p += dot(p, p + 45.32);
      return fract(p.x * p.y);
    }
    float ruido(vec2 p) {
      vec2 i = floor(p), f = fract(p);
      vec2 u = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash21(i), hash21(i + vec2(1, 0)), u.x),
                 mix(hash21(i + vec2(0, 1)), hash21(i + vec2(1, 1)), u.x), u.y);
    }
    float fbm(vec2 p) {
      float s = 0.0, a = 0.5;
      for (int i = 0; i < 4; i++) { s += a * ruido(p); p *= 2.03; a *= 0.5; }
      return s;
    }`;

  // ---------------------------------------------------------------------
  // 2. O caminho do fio. Pontos de controlo a cada 6 unidades, alternando
  //    acima e abaixo do tecido (o pesponto). Junto dos nós o fio sobe.
  // ---------------------------------------------------------------------
  const NOS = [
    {id: "moda", nome: "Moda", material: "fio de lã", x: -112},
    {id: "circuito", nome: "Arquitetura de Computadores", material: "fio de cobre", x: -38},
    {id: "contentores", nome: "Planeador de contentores", material: "aço de contentor", x: 36},
    {id: "site", nome: "Site Afagamentos", material: "madeira", x: 110}
  ];
  const ALT_NO = 7.5;

  const controlo = [];
  for (let x = -178, k = 0; x <= 178; x += 6, k += 1) {
    const z = caminhoZ(x);
    const base = altura(x, z);
    // o fio corre sempre por cima do tecido, numa ondulação suave
    let y = base + 1.6 + 0.6 * Math.sin(k * 1.3);
    NOS.forEach(n => {
      const w = Math.exp(-(((x - n.x) / 9) ** 2));
      y = y * (1 - w) + (altura(n.x, caminhoZ(n.x)) + ALT_NO) * w;
    });
    controlo.push(new THREE.Vector3(x, y, z));
  }

  // De Casteljau em 3D, como na semana 14 (lá em 2D): interpolações
  // lineares repetidas até sobrar um ponto.
  function deCasteljau(pontos, t) {
    let nivel = pontos;
    while (nivel.length > 1) {
      const seguinte = [];
      for (let i = 0; i < nivel.length - 1; i += 1) {
        seguinte.push(nivel[i].clone().lerp(nivel[i + 1], t));
      }
      nivel = seguinte;
    }
    return nivel[0];
  }

  // Cada troço entre dois pontos de controlo é uma Bézier cúbica. As
  // tangentes vêm dos vizinhos (a conversão de Catmull-Rom para Bézier),
  // para que a curva passe nos pontos e seja contínua na tangente.
  const AMOSTRAS_POR_TROCO = qualidade.alta ? 22 : 12;
  const centros = [];
  for (let i = 0; i < controlo.length - 1; i += 1) {
    const p0 = controlo[Math.max(0, i - 1)];
    const p1 = controlo[i];
    const p2 = controlo[i + 1];
    const p3 = controlo[Math.min(controlo.length - 1, i + 2)];
    const b1 = p1.clone().add(p2.clone().sub(p0).multiplyScalar(1 / 6));
    const b2 = p2.clone().sub(p3.clone().sub(p1).multiplyScalar(1 / 6));
    const pontos = [p1, b1, b2, p2];
    for (let s = 0; s < AMOSTRAS_POR_TROCO; s += 1) {
      centros.push(deCasteljau(pontos, s / AMOSTRAS_POR_TROCO));
    }
  }
  centros.push(controlo.at(-1).clone());
  // Garantia: nenhuma amostra fica dentro do tecido (raio do fio mais uma
  // margem para a diferença entre a função de altura e a malha do tecido).
  const MARGEM = qualidade.alta ? 1.25 : 1.5; // a barra de aço chega a 0,86 de "raio"
  centros.forEach(c => { c.y = Math.max(c.y, altura(c.x, c.z) + MARGEM); });

  // Comprimento acumulado: o parâmetro t do fio é a fracção do comprimento,
  // não a fracção dos troços, para que a câmara ande a velocidade constante.
  const acumulado = [0];
  for (let i = 1; i < centros.length; i += 1) {
    acumulado.push(acumulado[i - 1] + centros[i].distanceTo(centros[i - 1]));
  }
  const COMPRIMENTO = acumulado.at(-1);
  const tDe = i => acumulado[i] / COMPRIMENTO;

  NOS.forEach(n => {
    let melhor = 0;
    centros.forEach((c, i) => { if (Math.abs(c.x - n.x) < Math.abs(centros[melhor].x - n.x)) melhor = i; });
    n.t = tDe(melhor);
    n.posicao = centros[melhor].clone();
  });

  // Ponto e tangente do fio para um parâmetro t qualquer (pesquisa binária
  // no comprimento acumulado e interpolação linear).
  function noFio(t) {
    const alvo = Math.max(0, Math.min(1, t)) * COMPRIMENTO;
    let a = 0, b = acumulado.length - 1;
    while (b - a > 1) {
      const m = (a + b) >> 1;
      if (acumulado[m] < alvo) a = m; else b = m;
    }
    const f = (alvo - acumulado[a]) / Math.max(1e-6, acumulado[b] - acumulado[a]);
    const p = centros[a].clone().lerp(centros[b], f);
    const tg = centros[b].clone().sub(centros[a]).normalize();
    return {p, tg};
  }

  // ---------------------------------------------------------------------
  // 3. A malha do fio: varrimento de uma secção circular ao longo da curva
  //    com referenciais de transporte paralelo (cada normal é a anterior
  //    projectada no plano perpendicular à nova tangente, o que evita que o
  //    tubo torça sozinho). A forma da secção decide-se no shader.
  // ---------------------------------------------------------------------
  const RADIAIS = qualidade.alta ? 16 : 10;
  const n = centros.length;
  const tangentes = centros.map((c, i) =>
    centros[Math.min(n - 1, i + 1)].clone().sub(centros[Math.max(0, i - 1)]).normalize());
  const normais = [];
  let normal = new THREE.Vector3(0, 1, 0).sub(tangentes[0].clone().multiplyScalar(tangentes[0].y)).normalize();
  for (let i = 0; i < n; i += 1) {
    normal.sub(tangentes[i].clone().multiplyScalar(normal.dot(tangentes[i]))).normalize();
    normais.push(normal.clone());
  }
  const vCentro = [], vN = [], vB = [], vAng = [], vT = [], indices = [];
  for (let i = 0; i < n; i += 1) {
    const bi = new THREE.Vector3().crossVectors(tangentes[i], normais[i]);
    for (let j = 0; j <= RADIAIS; j += 1) {
      vCentro.push(centros[i].x, centros[i].y, centros[i].z);
      vN.push(normais[i].x, normais[i].y, normais[i].z);
      vB.push(bi.x, bi.y, bi.z);
      vAng.push(j / RADIAIS * Math.PI * 2);
      vT.push(tDe(i));
    }
  }
  for (let i = 0; i < n - 1; i += 1) {
    for (let j = 0; j < RADIAIS; j += 1) {
      const a = i * (RADIAIS + 1) + j, b = a + RADIAIS + 1;
      indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const geoFio = new THREE.BufferGeometry();
  geoFio.setAttribute("position", new THREE.Float32BufferAttribute(vCentro, 3));
  geoFio.setAttribute("aN", new THREE.Float32BufferAttribute(vN, 3));
  geoFio.setAttribute("aB", new THREE.Float32BufferAttribute(vB, 3));
  geoFio.setAttribute("aAng", new THREE.Float32BufferAttribute(vAng, 1));
  geoFio.setAttribute("aT", new THREE.Float32BufferAttribute(vT, 1));
  geoFio.setIndex(indices);
  geoFio.computeBoundingSphere();
  geoFio.boundingSphere.radius += 2;

  const uniformesComuns = {
    uTempo: {value: 0},
    uLuz: {value: LUZ},
    uNevoa: {value: COR_NEVOA},
    uDensidade: {value: 0.0042},
    uNos: {value: new THREE.Vector4(...NOS.map(no => no.t))},
    uAtivo: {value: -1},
    uComprimento: {value: COMPRIMENTO}
  };

  // O fragment shader do fio: quatro materiais, escolhidos por zonas de t,
  // com transições suaves a meio caminho entre nós.
  const GLSL_MATERIAIS = `
    ${GLSL_RUIDO}
    uniform vec4 uNos;
    uniform float uTempo;
    uniform vec3 uLuz;
    uniform vec3 uNevoa;
    uniform float uDensidade;
    uniform float uAtivo;
    uniform float uComprimento;

    vec4 pesosZona(float t) {
      float b1 = (uNos.x + uNos.y) * 0.5;
      float b2 = (uNos.y + uNos.z) * 0.5;
      float b3 = (uNos.z + uNos.w) * 0.5;
      float e = 0.018;
      float a = 1.0 - smoothstep(b1 - e, b1 + e, t);
      float b = smoothstep(b1 - e, b1 + e, t) - smoothstep(b2 - e, b2 + e, t);
      float c = smoothstep(b2 - e, b2 + e, t) - smoothstep(b3 - e, b3 + e, t);
      float d = smoothstep(b3 - e, b3 + e, t);
      return vec4(a, b, c, d);
    }

    // Céu aproximado para os reflexos do cobre e do verniz.
    vec3 ceu(vec3 r) {
      // em baixo o tecido (escuro e quente), no horizonte a névoa, em cima o céu
      float h = r.y;
      vec3 c = mix(vec3(0.32, 0.2, 0.17), vec3(0.98, 0.86, 0.76), smoothstep(-0.35, 0.05, h));
      return mix(c, vec3(0.5, 0.62, 0.78), smoothstep(0.05, 0.6, h));
    }

    vec3 sombrear(vec3 P, vec3 N, vec3 V, float t, float ang, float iluminado) {
      vec4 w = pesosZona(t);
      float L = t * uComprimento;
      vec3 H = normalize(uLuz + V);

      // lã: três cabos torcidos e pelo (ruído fino), mate.
      float cabos = sin(ang * 3.0 + L * 2.2);
      float pelo = fbm(vec2(L * 9.0, ang * 4.0));
      vec3 la = vec3(0.86, 0.52, 0.55) * (0.72 + 0.18 * cabos + 0.25 * pelo);
      vec3 nLa = normalize(N + 0.25 * cabos * cross(N, vec3(0.0, 1.0, 0.0)));

      // cobre: sete fios torcidos, metálico, com o céu reflectido.
      float fios = sin(ang * 7.0 + L * 5.0);
      vec3 cobre = vec3(0.93, 0.48, 0.26);

      // aço: nervuras do contentor ao longo do comprimento, tinta azul e
      // alguma ferrugem.
      float nervura = sin(L * 7.0);
      float ferrugem = smoothstep(0.62, 0.8, fbm(vec2(L * 0.9, ang * 2.0)));
      vec3 aco = mix(vec3(0.17, 0.27, 0.45), vec3(0.5, 0.3, 0.18), ferrugem * 0.6) * (0.8 + 0.2 * nervura);

      // madeira: veios ao longo do fio, com anéis deformados por ruído.
      float veio = sin((ang * 0.5 + L * 0.35 + fbm(vec2(L * 0.6, ang)) * 4.0) * 6.2832);
      vec3 madeira = mix(vec3(0.36, 0.18, 0.07), vec3(0.72, 0.46, 0.24), pow(0.5 + 0.5 * veio, 1.5));

      vec3 Nf = normalize(w.x * nLa + w.y * normalize(N + 0.12 * fios * cross(N, vec3(0, 1, 0)))
                        + w.z * normalize(N + vec3(0.0, 0.0, 0.0)) + w.w * N);
      float difuso = max(dot(Nf, uLuz), 0.0) * iluminado;
      vec3 ambiente = mix(vec3(0.34, 0.28, 0.27), vec3(0.55, 0.6, 0.68), Nf.y * 0.5 + 0.5);

      float espLa = 0.0;
      float espCobre = pow(max(dot(Nf, H), 0.0), 60.0);
      float espAco = pow(max(dot(Nf, H), 0.0), 28.0) * 0.35;
      float espMadeira = pow(max(dot(Nf, H), 0.0), 90.0) * 1.1;

      vec3 refl = ceu(reflect(-V, Nf));
      vec3 cLa = la * (ambiente + difuso * vec3(1.0, 0.95, 0.88));
      vec3 cCobre = cobre * (0.12 * ambiente + 0.35 * difuso) + cobre * refl * 0.85 + vec3(1.0, 0.85, 0.7) * espCobre * 1.5;
      vec3 cAco = aco * (ambiente + difuso) + vec3(espAco);
      vec3 cMadeira = madeira * (ambiente + difuso) + vec3(espMadeira) + refl * 0.08;
      return w.x * cLa + w.y * cCobre + w.z * cAco + w.w * cMadeira;
    }

    vec3 nevoa(vec3 cor, float d) {
      return mix(uNevoa, cor, exp(-d * uDensidade));
    }`;

  const matFio = new THREE.ShaderMaterial({
    uniforms: {...uniformesComuns, uRaio: {value: 0.5}},
    vertexShader: `
      attribute vec3 aN;
      attribute vec3 aB;
      attribute float aAng;
      attribute float aT;
      uniform vec4 uNos;
      uniform float uRaio;
      varying vec3 vMundo;
      varying vec3 vNormal;
      varying float vT;
      varying float vAng;
      void main() {
        float b2 = (uNos.y + uNos.z) * 0.5;
        float b3 = (uNos.z + uNos.w) * 0.5;
        // peso da zona do aço: a secção passa de círculo a quadrado de
        // cantos redondos, como uma barra de contentor.
        float wAco = smoothstep(b2 - 0.018, b2 + 0.018, aT) - smoothstep(b3 - 0.018, b3 + 0.018, aT);
        float c = cos(aAng), s = sin(aAng);
        float quadrado = 1.0 / pow(max(abs(c), abs(s)), 0.92);
        float r = uRaio * mix(1.0, min(quadrado, 1.38) * 1.25, wAco);
        vec3 dir = c * aN + s * aB;
        vec3 nQuadrado = abs(c) > abs(s) ? sign(c) * aN : sign(s) * aB;
        vNormal = normalize(mix(dir, normalize(mix(dir, nQuadrado, 0.85)), wAco));
        vec4 mundo = modelMatrix * vec4(position + dir * r, 1.0);
        vMundo = mundo.xyz;
        vT = aT;
        vAng = aAng;
        gl_Position = projectionMatrix * viewMatrix * mundo;
      }`,
    fragmentShader: `
      ${GLSL_MATERIAIS}
      varying vec3 vMundo;
      varying vec3 vNormal;
      varying float vT;
      varying float vAng;
      void main() {
        vec3 V = normalize(cameraPosition - vMundo);
        vec3 cor = sombrear(vMundo, normalize(vNormal), V, vT, vAng, 1.0);
        cor = nevoa(cor, length(cameraPosition - vMundo));
        gl_FragColor = vec4(cor, 1.0);
        #include <colorspace_fragment>
      }`
  });
  const fio = new THREE.Mesh(geoFio, matFio);
  fio.frustumCulled = false;
  scene.add(fio);

  // ---------------------------------------------------------------------
  // 4. Os nós: um nó de toro em cada projecto, no material do fio naquele
  //    ponto, e um anel de luz que pulsa no nó activo.
  // ---------------------------------------------------------------------
  const geoNo = new THREE.TorusKnotGeometry(1.7, 0.42, qualidade.alta ? 160 : 90, qualidade.alta ? 14 : 8, 2, 3);
  const nosMalhas = [];
  NOS.forEach((no, i) => {
    const m = new THREE.ShaderMaterial({
      uniforms: {...uniformesComuns, uTNo: {value: no.t}, uIndice: {value: i}},
      vertexShader: `
        varying vec3 vMundo;
        varying vec3 vNormal;
        varying vec2 vUv;
        void main() {
          vec4 mundo = modelMatrix * vec4(position, 1.0);
          vMundo = mundo.xyz;
          vNormal = normalize(mat3(modelMatrix) * normal);
          vUv = uv;
          gl_Position = projectionMatrix * viewMatrix * mundo;
        }`,
      fragmentShader: `
        ${GLSL_MATERIAIS}
        uniform float uTNo;
        uniform float uIndice;
        varying vec3 vMundo;
        varying vec3 vNormal;
        varying vec2 vUv;
        void main() {
          vec3 V = normalize(cameraPosition - vMundo);
          // O parâmetro ao longo do nó percorre a malha, para os veios e
          // nervuras continuarem a ter sentido.
          float t = uTNo + (vUv.x - 0.5) * 0.004;
          vec3 cor = sombrear(vMundo, normalize(vNormal), V, t, vUv.y * 6.2832, 1.0);
          float ativo = 1.0 - step(0.5, abs(uAtivo - uIndice));
          float pulso = 0.5 + 0.5 * sin(uTempo * 3.0);
          float borda = pow(1.0 - max(dot(normalize(vNormal), V), 0.0), 2.5);
          cor += ativo * borda * (0.35 + 0.35 * pulso) * vec3(1.0, 0.85, 0.7);
          cor = nevoa(cor, length(cameraPosition - vMundo));
          gl_FragColor = vec4(cor, 1.0);
          #include <colorspace_fragment>
        }`
    });
    const malha = new THREE.Mesh(geoNo, m);
    malha.position.copy(no.posicao);
    malha.rotation.set(Math.PI / 2, 0, i * 0.7);
    malha.userData.indice = i;
    scene.add(malha);
    nosMalhas.push(malha);
  });

  // ---------------------------------------------------------------------
  // 5. O tecido: um plano deslocado no vertex shader. No fragment shader,
  //    retalhos com a cor do projecto mais próximo, trama, e a costura
  //    pontilhada entre retalhos (como numa manta acolchoada).
  // ---------------------------------------------------------------------
  const lado = 520;
  const segs = qualidade.alta ? 260 : 130;
  const geoTecido = new THREE.PlaneGeometry(lado, lado, segs, segs);
  geoTecido.rotateX(-Math.PI / 2);
  const matTecido = new THREE.ShaderMaterial({
    uniforms: {
      ...uniformesComuns,
      uNosX: {value: new THREE.Vector4(...NOS.map(no => no.x))}
    },
    vertexShader: `
      ${GLSL_ALTURA}
      varying vec3 vMundo;
      varying vec3 vNormal;
      void main() {
        vec3 p = (modelMatrix * vec4(position, 1.0)).xyz;
        p.y = altura(p.xz);
        // normal por diferenças finitas da própria função de altura
        float e = 0.6;
        float hx = altura(p.xz + vec2(e, 0.0)) - altura(p.xz - vec2(e, 0.0));
        float hz = altura(p.xz + vec2(0.0, e)) - altura(p.xz - vec2(0.0, e));
        vNormal = normalize(vec3(-hx, 2.0 * e, -hz));
        vMundo = p;
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: `
      ${GLSL_RUIDO}
      uniform vec3 uLuz;
      uniform vec3 uNevoa;
      uniform float uDensidade;
      uniform vec4 uNosX;
      varying vec3 vMundo;
      varying vec3 vNormal;

      vec3 corProjecto(int i) {
        if (i == 0) return vec3(0.84, 0.55, 0.57);   // lã rosada
        if (i == 1) return vec3(0.86, 0.6, 0.42);    // cobre
        if (i == 2) return vec3(0.47, 0.57, 0.72);   // aço azul
        return vec3(0.8, 0.63, 0.43);                // madeira
      }

      void main() {
        float TAM = 18.0;
        vec2 celula = floor(vMundo.xz / TAM);
        vec2 local = fract(vMundo.xz / TAM);
        float cx = (celula.x + 0.5) * TAM;

        // mistura das cores dos projectos pela distância do retalho aos nós
        vec4 d = abs(vec4(cx) - uNosX);
        vec4 w = exp(-d * d / (2.0 * 34.0 * 34.0));
        w /= max(w.x + w.y + w.z + w.w, 1e-4);
        vec3 base = w.x * corProjecto(0) + w.y * corProjecto(1) + w.z * corProjecto(2) + w.w * corProjecto(3);

        // cada retalho tem um tom e um padrão próprios
        float h = hash21(celula);
        base *= 0.86 + 0.22 * h;
        float padrao = floor(hash21(celula + 7.0) * 3.0);
        vec2 fp = vMundo.xz;
        float detalhe = 0.0;
        if (padrao < 1.0) detalhe = step(0.5, fract((fp.x + fp.y) * 0.35)) * 0.06;           // riscas
        else if (padrao < 2.0) detalhe = step(0.5, fract(fp.x * 0.5)) * step(0.5, fract(fp.y * 0.5)) * 0.07; // xadrez
        else detalhe = smoothstep(0.35, 0.3, length(fract(fp * 0.4) - 0.5)) * 0.07;           // bolas
        base *= 1.0 - detalhe;

        // trama fina do tecido
        float trama = sin(fp.x * 18.0) * sin(fp.y * 18.0);
        base *= 0.95 + 0.05 * trama;

        // costura pontilhada nas bordas do retalho e uma sombra de vinco
        vec2 borda = min(local, 1.0 - local);
        float bmin = min(borda.x, borda.y);
        float vinco = smoothstep(0.0, 0.06, bmin);
        // pontos de costura ao longo de cada borda, a 5% para dentro
        float dHor = abs(min(local.y, 1.0 - local.y) - 0.05);
        float dVer = abs(min(local.x, 1.0 - local.x) - 0.05);
        float pontoH = step(0.45, fract(local.x * TAM * 0.8)) * (1.0 - smoothstep(0.006, 0.011, dHor));
        float pontoV = step(0.45, fract(local.y * TAM * 0.8)) * (1.0 - smoothstep(0.006, 0.011, dVer));
        float linhaCostura = max(pontoH, pontoV);
        base *= 0.7 + 0.3 * vinco;
        base = mix(base, vec3(0.98, 0.95, 0.9), linhaCostura * 0.7);

        vec3 N = normalize(vNormal);
        float difuso = max(dot(N, uLuz), 0.0);
        vec3 ambiente = mix(vec3(0.3, 0.24, 0.24), vec3(0.5, 0.52, 0.58), N.y * 0.5 + 0.5);
        vec3 cor = base * (ambiente + difuso * vec3(1.0, 0.92, 0.84) * 0.8);

        // fibras soltas: brilho suave de veludo nas encostas viradas à câmara
        vec3 V = normalize(cameraPosition - vMundo);
        cor += base * pow(1.0 - max(dot(N, V), 0.0), 3.0) * 0.25;

        float dist = length(cameraPosition - vMundo);
        cor = mix(uNevoa, cor, exp(-dist * uDensidade));
        gl_FragColor = vec4(cor, 1.0);
        #include <colorspace_fragment>
      }`
  });
  const tecido = new THREE.Mesh(geoTecido, matTecido);
  tecido.frustumCulled = false;
  scene.add(tecido);

  // ---------------------------------------------------------------------
  // 6. Céu: uma esfera vista por dentro, com um gradiente e um sol baixo.
  // ---------------------------------------------------------------------
  const ceu = new THREE.Mesh(
    new THREE.SphereGeometry(900, 32, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {uLuz: {value: LUZ}, uNevoa: {value: COR_NEVOA}},
      vertexShader: `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: `
        uniform vec3 uLuz;
        uniform vec3 uNevoa;
        varying vec3 vDir;
        void main() {
          vec3 d = normalize(vDir);
          float h = clamp(d.y, 0.0, 1.0);
          vec3 cor = mix(uNevoa, vec3(0.58, 0.68, 0.8), pow(h, 0.55));
          float sol = max(dot(d, uLuz), 0.0);
          cor += vec3(1.0, 0.82, 0.62) * (pow(sol, 400.0) * 1.5 + pow(sol, 8.0) * 0.25);
          gl_FragColor = vec4(cor, 1.0);
          #include <colorspace_fragment>
        }`
    })
  );
  scene.add(ceu);

  // ---------------------------------------------------------------------
  // 7. Fibras no ar: pontos que flutuam devagar (o pó de um atelier).
  // ---------------------------------------------------------------------
  const NF = qualidade.alta ? 1800 : 700;
  const pf = new Float32Array(NF * 3), sf = new Float32Array(NF);
  const rnd = FIO.texturas.aleatorio(77);
  for (let i = 0; i < NF; i += 1) {
    pf[i * 3] = (rnd() - 0.5) * 380;
    pf[i * 3 + 1] = 2 + rnd() * 30;
    pf[i * 3 + 2] = (rnd() - 0.5) * 120;
    sf[i] = rnd();
  }
  const geoFibras = new THREE.BufferGeometry();
  geoFibras.setAttribute("position", new THREE.BufferAttribute(pf, 3));
  geoFibras.setAttribute("aSemente", new THREE.BufferAttribute(sf, 1));
  const fibras = new THREE.Points(geoFibras, new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {uTempo: uniformesComuns.uTempo, uEscala: {value: renderer.getPixelRatio() * innerHeight * 0.5}},
    vertexShader: `
      attribute float aSemente;
      uniform float uTempo;
      uniform float uEscala;
      varying float vAlfa;
      void main() {
        vec3 p = position;
        p.x += sin(uTempo * 0.2 + aSemente * 40.0) * 3.0 + uTempo * 0.6 * (0.5 + aSemente);
        p.x = mod(p.x + 190.0, 380.0) - 190.0;
        p.y += sin(uTempo * 0.5 + aSemente * 17.0) * 1.2;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = uEscala * (0.08 + 0.12 * aSemente) / -mv.z;
        vAlfa = 0.25 + 0.4 * aSemente;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      varying float vAlfa;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        if (d > 0.5) discard;
        gl_FragColor = vec4(1.0, 0.97, 0.92, vAlfa * smoothstep(0.5, 0.1, d));
      }`
  }));
  fibras.frustumCulled = false;
  scene.add(fibras);

  // ---------------------------------------------------------------------
  // 8. A câmara anda no fio. sAlvo é para onde o visitante quer ir; s é
  //    onde a câmara está, e persegue o alvo com amortecimento exponencial.
  // ---------------------------------------------------------------------
  const T_INICIO = 0.02;
  let s = T_INICIO;
  let sAlvo = NOS[0].t - 0.06;
  let parado = 0;
  const olhar = new THREE.Vector3();
  const raycaster = new THREE.Raycaster();

  function posicionarCamara(dt, tempo) {
    const k = 1 - Math.exp(-dt * 2.2);
    s += (sAlvo - s) * k;
    const atras = noFio(s - 0.018);
    const frente = noFio(s + 0.022);
    const lado = new THREE.Vector3().crossVectors(atras.tg, new THREE.Vector3(0, 1, 0)).normalize();
    const balanco = FIO.movimentoReduzido ? 0 : Math.sin(tempo * 0.35) * 0.8;
    const pos = atras.p.clone().addScaledVector(lado, 11 + balanco).add(new THREE.Vector3(0, 7.5, 0));
    const chao = altura(pos.x, pos.z) + 3;
    if (pos.y < chao) pos.y = chao;
    camera.position.lerp(pos, Math.min(1, dt * 4));
    olhar.lerp(frente.p.clone().add(new THREE.Vector3(0, 1.5, 0)), Math.min(1, dt * 4));
    camera.lookAt(olhar);
  }

  // ---------------------------------------------------------------------
  // 9. Modo livre: a câmara deixa o fio e voa sobre o tecido (WASD ou
  //    setas, Q e E para descer e subir, arrastar para olhar). Nunca desce
  //    abaixo do tecido nem sai da manta.
  // ---------------------------------------------------------------------
  const livre = {ativo: false, guinada: 0, inclinacao: 0, alvoG: 0, alvoI: 0, teclas: new Set(), arrastar: null};
  function entrarLivre() {
    livre.ativo = true;
    const d = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
    livre.guinada = livre.alvoG = Math.atan2(-d.x, -d.z);
    livre.inclinacao = livre.alvoI = Math.asin(Math.max(-1, Math.min(1, d.y)));
    livre.teclas.clear();
  }
  function sairLivre(i) {
    livre.ativo = false;
    livre.teclas.clear();
    // volta ao fio no nó mais próximo (ou no que foi pedido)
    if (i === undefined || i < 0) {
      let melhor = 0;
      NOS.forEach((no, j) => { if (no.posicao.distanceTo(camera.position) < NOS[melhor].posicao.distanceTo(camera.position)) melhor = j; });
      i = melhor;
    }
    sAlvo = NOS[i].t;
    s = NOS[i].t;
    parado = 0;
  }
  function atualizarLivre(dt) {
    const k = 1 - Math.exp(-dt * 10);
    livre.guinada += (livre.alvoG - livre.guinada) * k;
    livre.inclinacao += (livre.alvoI - livre.inclinacao) * k;
    camera.rotation.set(livre.inclinacao, livre.guinada, 0, "YXZ");
    const frente = new THREE.Vector3(-Math.sin(livre.guinada), 0, -Math.cos(livre.guinada));
    const direita = new THREE.Vector3(-frente.z, 0, frente.x);
    const v = new THREE.Vector3();
    const t = livre.teclas;
    if (t.has("KeyW") || t.has("ArrowUp")) v.add(frente);
    if (t.has("KeyS") || t.has("ArrowDown")) v.sub(frente);
    if (t.has("KeyD") || t.has("ArrowRight")) v.add(direita);
    if (t.has("KeyA") || t.has("ArrowLeft")) v.sub(direita);
    if (t.has("KeyE")) v.y += 1;
    if (t.has("KeyQ")) v.y -= 1;
    const rapido = t.has("ShiftLeft") || t.has("ShiftRight") ? 2.5 : 1;
    if (v.lengthSq() > 0) camera.position.addScaledVector(v.normalize(), 16 * rapido * dt);
    const p = camera.position;
    p.x = Math.max(-240, Math.min(240, p.x));
    p.z = Math.max(-240, Math.min(240, p.z));
    p.y = Math.max(altura(p.x, p.z) + 1.5, Math.min(90, p.y));
  }

  function indiceProximo() {
    if (livre.ativo) {
      let melhor = -1, dist = 22;
      NOS.forEach((no, i) => {
        const d = no.posicao.distanceTo(camera.position);
        if (d < dist) { dist = d; melhor = i; }
      });
      return melhor;
    }
    let melhor = -1, dist = 0.03;
    NOS.forEach((no, i) => {
      const d = Math.abs(no.t - s);
      if (d < dist) { dist = d; melhor = i; }
    });
    return melhor;
  }

  const api = {
    scene, camera, nos: NOS,
    atualizar(dt, tempo) {
      uniformesComuns.uTempo.value = tempo;
      if (livre.ativo) atualizarLivre(dt);
      else {
        parado += dt;
        // Íman: parado perto de um nó, a câmara assenta nele.
        if (parado > 0.9) {
          NOS.forEach(no => { if (Math.abs(no.t - sAlvo) < 0.035) sAlvo += (no.t - sAlvo) * Math.min(1, dt * 3); });
        }
        posicionarCamara(dt, tempo);
      }
      const i = indiceProximo();
      uniformesComuns.uAtivo.value = i;
      nosMalhas.forEach((m, j) => { m.rotation.z += dt * (j === i ? 0.6 : 0.15); });
      return i;
    },
    livre: () => livre.ativo,
    alternarLivre(i) { if (livre.ativo) sairLivre(i); else entrarLivre(); return livre.ativo; },
    sairLivre,
    teclaLivre(codigo, premida) {
      const usadas = ["KeyW", "KeyA", "KeyS", "KeyD", "KeyQ", "KeyE", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "ShiftLeft", "ShiftRight"];
      if (!usadas.includes(codigo)) return false;
      if (premida) livre.teclas.add(codigo); else livre.teclas.delete(codigo);
      return true;
    },
    olharLivre(dx, dy) {
      livre.alvoG -= dx * 0.004;
      livre.alvoI = Math.max(-1.4, Math.min(1.4, livre.alvoI - dy * 0.004));
    },
    rodaLivre(d) {
      const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
      camera.position.addScaledVector(dir, -d * 0.03);
    },
    avancar(delta) {
      if (livre.ativo) return;
      sAlvo = Math.max(T_INICIO, Math.min(0.985, sAlvo + delta));
      parado = 0;
    },
    irPara(i) { if (livre.ativo) sairLivre(i); sAlvo = NOS[i].t; parado = 0; },
    proximoNo(direcao) {
      const lista = NOS.map(no => no.t);
      const alvo = direcao > 0 ? lista.find(t => t > sAlvo + 0.005) : [...lista].reverse().find(t => t < sAlvo - 0.005);
      if (alvo !== undefined) { sAlvo = alvo; parado = 0; }
    },
    clicar(ndcX, ndcY) {
      raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), camera);
      const h = raycaster.intersectObjects(nosMalhas, false)[0];
      return h ? h.object.userData.indice : -1;
    },
    // posição de ecrã de um nó, para a etiqueta HTML
    ecraDoNo(i) {
      const p = NOS[i].posicao.clone().add(new THREE.Vector3(0, 3.6, 0)).project(camera);
      return {x: (p.x * 0.5 + 0.5) * innerWidth, y: (-p.y * 0.5 + 0.5) * innerHeight, visivel: p.z < 1};
    },
    progresso: () => s,
    redimensionar(w, h) {
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      fibras.material.uniforms.uEscala.value = renderer.getPixelRatio() * h * 0.5;
    }
  };
  // Primeira posição sem amortecimento, para não começar dentro do chão.
  posicionarCamara(10, 0);
  return api;
};
