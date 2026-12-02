// Texturas desenhadas por código com o Canvas 2D: cortiça, esboços de moda,
// tecidos, betão, caixas de cartão e placas com texto. Nenhuma imagem de
// terceiros entra na cena 3D.
window.FIO = window.FIO || {};

FIO.texturas = (() => {
  // Gerador pseudo-aleatório com semente (o mesmo das aulas), para que cada
  // desenho seja sempre igual entre execuções.
  function aleatorio(semente) {
    let s = semente | 0;
    return () => {
      s = (s + 0x6D2B79F5) | 0;
      let v = Math.imul(s ^ (s >>> 15), 1 | s);
      v = (v + Math.imul(v ^ (v >>> 7), 61 | v)) ^ v;
      return ((v ^ (v >>> 14)) >>> 0) / 4294967296;
    };
  }

  function tela(l, a) {
    const c = document.createElement("canvas");
    c.width = l;
    c.height = a;
    return c;
  }

  function textura(canvas, repetir = false) {
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    if (repetir) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  }

  function cortica() {
    const c = tela(512, 512);
    const g = c.getContext("2d");
    const r = aleatorio(11);
    g.fillStyle = "#b98b5a";
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 9000; i += 1) {
      const tom = 120 + r() * 80;
      g.fillStyle = `rgba(${tom + 40},${tom},${tom - 50},${0.35 + r() * 0.4})`;
      const s = 1 + r() * 4;
      g.fillRect(r() * 512, r() * 512, s, s * (0.6 + r()));
    }
    return textura(c, true);
  }

  // Um figurino desenhado a lápis: cabeça, pescoço, corpo alongado (nove
  // cabeças, como nos croquis de moda) e uma peça de roupa diferente por
  // semente. Os traços tremem um pouco para parecer feitos à mão.
  function esboco(semente) {
    const L = 256, A = 384;
    const c = tela(L, A);
    const g = c.getContext("2d");
    const r = aleatorio(semente);
    g.fillStyle = `rgb(${244 + r() * 8},${238 + r() * 8},${226 + r() * 6})`;
    g.fillRect(0, 0, L, A);
    const traco = (pts, larg = 1.4, alpha = 0.75) => {
      g.strokeStyle = `rgba(55,50,48,${alpha})`;
      g.lineWidth = larg;
      g.lineCap = "round";
      for (let passada = 0; passada < 2; passada += 1) {
        g.beginPath();
        pts.forEach(([x, y], i) => {
          const jx = x + (r() - 0.5) * 2.2;
          const jy = y + (r() - 0.5) * 2.2;
          if (i === 0) g.moveTo(jx, jy); else g.lineTo(jx, jy);
        });
        g.stroke();
      }
    };
    const cx = 128 + (r() - 0.5) * 20;
    const cab = 34;
    // cabeça e pescoço
    g.strokeStyle = "rgba(55,50,48,0.8)";
    g.lineWidth = 1.4;
    g.beginPath();
    g.ellipse(cx, 40, 11, 15, 0, 0, Math.PI * 2);
    g.stroke();
    traco([[cx - 3, 55], [cx - 4, 68]]);
    traco([[cx + 3, 55], [cx + 4, 68]]);
    // ombros e corpo
    const ombro = 24 + r() * 6;
    const cintura = 12 + r() * 4;
    traco([[cx - ombro, 76], [cx, 70], [cx + ombro, 76]]);
    traco([[cx - ombro + 4, 78], [cx - cintura, 76 + cab * 1.4]]);
    traco([[cx + ombro - 4, 78], [cx + cintura, 76 + cab * 1.4]]);
    // braços
    const bracoX = r() > 0.5 ? 1 : -1;
    traco([[cx - ombro, 78], [cx - ombro - 8, 130], [cx - ombro - 4 * bracoX, 178]], 1.2);
    traco([[cx + ombro, 78], [cx + ombro + 10, 128], [cx + ombro + 2, 176]], 1.2);
    // pernas
    const yCint = 76 + cab * 1.4;
    traco([[cx - 8, yCint + 60], [cx - 12, 330], [cx - 10, 368]], 1.2, 0.6);
    traco([[cx + 8, yCint + 60], [cx + 14, 330], [cx + 18, 366]], 1.2, 0.6);
    // a peça: saia comprida, vestido evasé, casaco comprido ou calças largas
    const tipo = Math.floor(r() * 4);
    g.fillStyle = `hsla(${[195, 20, 340, 40][tipo] + r() * 20},45%,60%,0.25)`;
    if (tipo === 0 || tipo === 1) {
      const bainha = tipo === 0 ? 330 : 250;
      const roda = tipo === 0 ? 46 : 64;
      g.beginPath();
      g.moveTo(cx - cintura, yCint);
      g.quadraticCurveTo(cx - roda * 0.7, (yCint + bainha) / 2, cx - roda, bainha);
      g.quadraticCurveTo(cx, bainha + 10, cx + roda, bainha);
      g.quadraticCurveTo(cx + roda * 0.7, (yCint + bainha) / 2, cx + cintura, yCint);
      g.closePath();
      g.fill();
      traco([[cx - cintura, yCint], [cx - roda * 0.6, (yCint + bainha) / 2], [cx - roda, bainha]]);
      traco([[cx + cintura, yCint], [cx + roda * 0.6, (yCint + bainha) / 2], [cx + roda, bainha]]);
      traco([[cx - roda, bainha], [cx - roda / 2, bainha + 6], [cx, bainha + 8], [cx + roda / 2, bainha + 6], [cx + roda, bainha]]);
      // rosáceas de tule, como na coleção
      for (let i = 0; i < 6; i += 1) {
        const px = cx + (r() - 0.5) * roda;
        const py = yCint + 20 + r() * (bainha - yCint - 30);
        g.beginPath();
        g.arc(px, py, 4 + r() * 4, 0, Math.PI * 2);
        g.stroke();
      }
    } else if (tipo === 2) {
      traco([[cx - ombro - 4, 78], [cx - ombro - 12, 300]]);
      traco([[cx + ombro + 4, 78], [cx + ombro + 12, 300]]);
      traco([[cx - ombro - 12, 300], [cx + ombro + 12, 300]]);
      traco([[cx, 74], [cx - 4, 150], [cx, 300]], 1, 0.5);
      g.fillRect(cx - ombro - 10, 80, (ombro + 10) * 2, 220);
    } else {
      traco([[cx - cintura, yCint], [cx - 30, 360]]);
      traco([[cx + cintura, yCint], [cx + 32, 360]]);
      traco([[cx - 2, yCint + 20], [cx - 6, 360]]);
      traco([[cx + 2, yCint + 20], [cx + 8, 360]]);
      g.fillRect(cx - 30, yCint, 62, 360 - yCint);
    }
    // anotações a lápis (rabiscos que sugerem texto) e amostra de tecido
    g.fillStyle = "rgba(55,50,48,0.5)";
    for (let l = 0; l < 4; l += 1) {
      let x = 16;
      const y = 300 + l * 12 + r() * 3;
      while (x < 70) {
        const w = 4 + r() * 10;
        g.fillRect(x, y, w, 1.2);
        x += w + 3;
      }
    }
    g.fillStyle = `hsl(${r() * 360},40%,55%)`;
    g.fillRect(190, 300, 46, 40);
    return textura(c);
  }

  // Molde de papel kraft com linhas de giz, para os moldes pregados.
  function molde(semente) {
    const c = tela(256, 256);
    const g = c.getContext("2d");
    const r = aleatorio(semente);
    g.fillStyle = "#d9c39a";
    g.fillRect(0, 0, 256, 256);
    g.strokeStyle = "rgba(60,40,30,0.7)";
    g.setLineDash([6, 5]);
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(40, 30);
    g.lineTo(200, 40 + r() * 20);
    g.quadraticCurveTo(230, 140, 190, 230);
    g.lineTo(50, 220);
    g.quadraticCurveTo(20, 120, 40, 30);
    g.stroke();
    g.setLineDash([]);
    g.font = "16px Georgia, serif";
    g.fillStyle = "rgba(60,40,30,0.8)";
    g.fillText(["FRENTE", "COSTAS", "MANGA", "SAIA"][Math.floor(r() * 4)], 80, 130);
    g.fillText("cortar 2x", 84, 152);
    return textura(c);
  }

  // Tecido: trama e teia como duas ondas cruzadas, com pequenas variações.
  function tecido(cor, escala = 4) {
    const c = tela(256, 256);
    const g = c.getContext("2d");
    const img = g.createImageData(256, 256);
    const base = new THREE.Color(cor);
    const r = aleatorio(5);
    for (let y = 0; y < 256; y += 1) {
      for (let x = 0; x < 256; x += 1) {
        const tramaA = Math.sin(x * escala * Math.PI / 16) * 0.5 + 0.5;
        const tramaB = Math.sin(y * escala * Math.PI / 16) * 0.5 + 0.5;
        const sobre = ((Math.floor(x * escala / 16) + Math.floor(y * escala / 16)) % 2) ? tramaA : tramaB;
        const v = 0.78 + 0.22 * sobre + (r() - 0.5) * 0.06;
        const i = (y * 256 + x) * 4;
        img.data[i] = Math.min(255, base.r * 255 * v);
        img.data[i + 1] = Math.min(255, base.g * 255 * v);
        img.data[i + 2] = Math.min(255, base.b * 255 * v);
        img.data[i + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
    return textura(c, true);
  }

  function betao() {
    const c = tela(512, 512);
    const g = c.getContext("2d");
    const r = aleatorio(21);
    g.fillStyle = "#8d8a86";
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 14000; i += 1) {
      const v = 110 + r() * 60;
      g.fillStyle = `rgba(${v},${v - 2},${v - 6},${0.15 + r() * 0.3})`;
      g.fillRect(r() * 512, r() * 512, 1 + r() * 3, 1 + r() * 3);
    }
    for (let i = 0; i < 25; i += 1) {
      g.fillStyle = `rgba(60,58,55,${0.05 + r() * 0.08})`;
      g.beginPath();
      g.ellipse(r() * 512, r() * 512, 20 + r() * 60, 10 + r() * 40, r() * 3, 0, Math.PI * 2);
      g.fill();
    }
    return textura(c, true);
  }

  // Aço ondulado do contentor, na cor da imagem de referência.
  function acoContentor(cor = "#2f4a78", texto = "") {
    const c = tela(512, 256);
    const g = c.getContext("2d");
    const r = aleatorio(31);
    for (let x = 0; x < 512; x += 1) {
      const onda = Math.sin(x / 512 * Math.PI * 2 * 24);
      const v = 0.75 + 0.25 * onda;
      const base = new THREE.Color(cor);
      g.fillStyle = `rgb(${base.r * 255 * v},${base.g * 255 * v},${base.b * 255 * v})`;
      g.fillRect(x, 0, 1, 256);
    }
    for (let i = 0; i < 300; i += 1) {
      g.fillStyle = `rgba(120,80,50,${r() * 0.18})`;
      g.fillRect(r() * 512, r() * 256, 1 + r() * 6, 1 + r() * 3);
    }
    if (texto) {
      g.fillStyle = "rgba(235,235,235,0.9)";
      g.font = "bold 22px Arial, sans-serif";
      g.fillText(texto, 380, 40);
    }
    return textura(c, true);
  }

  function cartao(etiqueta) {
    const c = tela(128, 128);
    const g = c.getContext("2d");
    g.fillStyle = "#b8925f";
    g.fillRect(0, 0, 128, 128);
    g.fillStyle = "rgba(90,60,30,0.35)";
    g.fillRect(0, 58, 128, 12);
    g.fillStyle = "#f4f1ea";
    g.fillRect(18, 18, 56, 34);
    g.fillStyle = "#222";
    g.font = "bold 16px Arial";
    g.fillText(String(etiqueta), 24, 41);
    return textura(c);
  }

  // Uma placa com texto (título, linhas e cor de fundo), usada no quarto e
  // na oficina.
  function placa(linhas, {fundo = "#f5efe6", cor = "#3a2a22", largura = 1024, altura = 640, titulo = 64, corpo = 34} = {}) {
    const c = tela(largura, altura);
    const g = c.getContext("2d");
    g.fillStyle = fundo;
    g.fillRect(0, 0, largura, altura);
    g.fillStyle = cor;
    let y = 90;
    linhas.forEach((l, i) => {
      const tam = i === 0 ? titulo : corpo;
      g.font = (i === 0 ? "600 " : "400 ") + tam + "px Georgia, serif";
      // quebra de linha simples
      const palavras = l.split(" ");
      let linha = "";
      palavras.forEach(p => {
        const teste = linha ? linha + " " + p : p;
        if (g.measureText(teste).width > largura - 120) {
          g.fillText(linha, 60, y);
          y += tam * 1.25;
          linha = p;
        } else {
          linha = teste;
        }
      });
      g.fillText(linha, 60, y);
      y += tam * (i === 0 ? 1.5 : 1.35);
    });
    return textura(c);
  }

  function etiqueta(texto, {fundo = "#1f2a33", cor = "#f2efe6", l = 256, a = 64, tam = 30} = {}) {
    const c = tela(l, a);
    const g = c.getContext("2d");
    g.fillStyle = fundo;
    g.fillRect(0, 0, l, a);
    g.fillStyle = cor;
    g.font = `600 ${tam}px Arial, sans-serif`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(texto, l / 2, a / 2 + 2);
    return textura(c);
  }

  return {aleatorio, cortica, esboco, molde, tecido, betao, acoContentor, cartao, placa, etiqueta};
})();
