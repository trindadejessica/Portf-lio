// Todos os sons são sintetizados com a Web Audio API: osciladores, ruído e
// filtros. Não há ficheiros de áudio, logo não há licenças de som a declarar.
window.FIO = window.FIO || {};

FIO.sons = (() => {
  let ctx = null;
  let mestre = null;
  let ruidoBuffer = null;
  let ligado = true;

  function iniciar() {
    if (ctx) { if (ctx.state === "suspended") ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    mestre = ctx.createGain();
    mestre.gain.value = 0.8;
    mestre.connect(ctx.destination);
    // Dois segundos de ruído branco, reutilizados por todas as fontes de ruído.
    ruidoBuffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = ruidoBuffer.getChannelData(0);
    for (let i = 0; i < d.length; i += 1) d[i] = Math.random() * 2 - 1;
  }

  function alternar() {
    ligado = !ligado;
    if (mestre) mestre.gain.setTargetAtTime(ligado ? 0.8 : 0, ctx.currentTime, 0.05);
    return ligado;
  }

  function fonteRuido() {
    const s = ctx.createBufferSource();
    s.buffer = ruidoBuffer;
    s.loop = true;
    return s;
  }

  // Um clique de interruptor: um impulso de ruído muito curto, filtrado,
  // e um "toc" grave por baixo.
  function clique(forte = 1) {
    if (!ctx) return;
    const t = ctx.currentTime;
    const n = fonteRuido();
    const f = ctx.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.value = 3200;
    f.Q.value = 1.4;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.9 * forte, t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);
    n.connect(f).connect(g).connect(mestre);
    n.start(t, Math.random());
    n.stop(t + 0.06);
    const o = ctx.createOscillator();
    o.frequency.setValueAtTime(180, t);
    o.frequency.exponentialRampToValueAtTime(60, t + 0.05);
    const g2 = ctx.createGain();
    g2.gain.setValueAtTime(0.35 * forte, t);
    g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
    o.connect(g2).connect(mestre);
    o.start(t);
    o.stop(t + 0.07);
  }

  // Um sinal suave para confirmar uma acção (abrir um nó, revelar um projecto).
  function sinal() {
    if (!ctx) return;
    const t = ctx.currentTime;
    [523.25, 783.99].forEach((freq, i) => {
      const o = ctx.createOscillator();
      o.type = "sine";
      o.frequency.value = freq;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t + i * 0.09);
      g.gain.exponentialRampToValueAtTime(0.18, t + i * 0.09 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.09 + 0.9);
      o.connect(g).connect(mestre);
      o.start(t + i * 0.09);
      o.stop(t + i * 0.09 + 1);
    });
  }

  // Ambiente do fio: vento suave (ruído em passa-baixo, com a frequência a
  // respirar devagar).
  let ambiente = null;
  function ambienteFio(ligar) {
    if (!ctx) return;
    if (ligar && !ambiente) {
      const n = fonteRuido();
      const f = ctx.createBiquadFilter();
      f.type = "lowpass";
      f.frequency.value = 500;
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.07;
      const lfoG = ctx.createGain();
      lfoG.gain.value = 260;
      lfo.connect(lfoG).connect(f.frequency);
      const g = ctx.createGain();
      g.gain.value = 0;
      g.gain.setTargetAtTime(0.09, ctx.currentTime, 1.5);
      n.connect(f).connect(g).connect(mestre);
      n.start();
      lfo.start();
      ambiente = {n, lfo, g};
    } else if (!ligar && ambiente) {
      const a = ambiente;
      ambiente = null;
      a.g.gain.setTargetAtTime(0, ctx.currentTime, 0.4);
      setTimeout(() => { a.n.stop(); a.lfo.stop(); }, 2000);
    }
  }

  // Máquina de costura: um motor (dente de serra filtrado) e uma batida por
  // cada ponto. A velocidade controla as duas coisas ao mesmo tempo.
  let costura = null;
  function costuraInicio() {
    if (!ctx || costura) return;
    const motor = ctx.createOscillator();
    motor.type = "sawtooth";
    motor.frequency.value = 70;
    const f = ctx.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.value = 600;
    const g = ctx.createGain();
    g.gain.value = 0;
    g.gain.setTargetAtTime(0.12, ctx.currentTime, 0.08);
    motor.connect(f).connect(g).connect(mestre);
    motor.start();
    costura = {motor, g};
  }
  function costuraPonto() {
    if (!ctx) return;
    const t = ctx.currentTime;
    const n = fonteRuido();
    const f = ctx.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.value = 1500;
    f.Q.value = 3;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.5, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
    n.connect(f).connect(g).connect(mestre);
    n.start(t, Math.random());
    n.stop(t + 0.06);
  }
  function costuraFim() {
    if (!costura) return;
    const c = costura;
    costura = null;
    c.g.gain.setTargetAtTime(0, ctx.currentTime, 0.06);
    c.motor.frequency.setTargetAtTime(30, ctx.currentTime, 0.1);
    setTimeout(() => c.motor.stop(), 600);
  }

  // Raspar madeira: ruído num filtro passa-banda. O volume e o brilho do som
  // seguem a velocidade do rato, frame a frame.
  let raspar = null;
  function rasparIntensidade(v) {
    if (!ctx) return;
    if (!raspar) {
      const n = fonteRuido();
      const f = ctx.createBiquadFilter();
      f.type = "bandpass";
      f.frequency.value = 2200;
      f.Q.value = 0.9;
      const g = ctx.createGain();
      g.gain.value = 0;
      n.connect(f).connect(g).connect(mestre);
      n.start();
      raspar = {n, f, g};
    }
    const alvo = Math.min(1, v);
    raspar.g.gain.setTargetAtTime(alvo * 0.55, ctx.currentTime, 0.03);
    raspar.f.frequency.setTargetAtTime(1400 + alvo * 2600, ctx.currentTime, 0.05);
  }
  function rasparParar() {
    if (!raspar) return;
    const r = raspar;
    raspar = null;
    r.g.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
    setTimeout(() => r.n.stop(), 400);
  }

  // Empilhador: motor a gasóleo (dois osciladores graves e ruído), com
  // volume e panorâmica conforme a posição relativa ao visitante, e um apito
  // de marcha-atrás.
  let empilhador = null;
  function empilhadorLigar() {
    if (!ctx || empilhador) return;
    const o1 = ctx.createOscillator();
    o1.type = "sawtooth";
    o1.frequency.value = 38;
    const o2 = ctx.createOscillator();
    o2.type = "square";
    o2.frequency.value = 76;
    const n = fonteRuido();
    const fn = ctx.createBiquadFilter();
    fn.type = "lowpass";
    fn.frequency.value = 300;
    const gn = ctx.createGain();
    gn.gain.value = 0.5;
    const f = ctx.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.value = 420;
    const g = ctx.createGain();
    g.gain.value = 0;
    const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    o1.connect(f);
    o2.connect(f);
    n.connect(fn).connect(gn).connect(f);
    if (pan) f.connect(g).connect(pan).connect(mestre);
    else f.connect(g).connect(mestre);
    o1.start(); o2.start(); n.start();
    const bip = ctx.createOscillator();
    bip.type = "square";
    bip.frequency.value = 1050;
    const bipG = ctx.createGain();
    bipG.gain.value = 0;
    if (pan) bip.connect(bipG).connect(pan); else bip.connect(bipG).connect(mestre);
    bip.start();
    empilhador = {o1, o2, n, f, g, pan, bip, bipG, fase: 0};
  }
  function empilhadorAtualizar(distancia, panorama, rotacao, marchaAtras, dt) {
    if (!empilhador) return;
    const e = empilhador;
    const vol = 0.32 / (1 + distancia * distancia * 0.012);
    const t = ctx.currentTime;
    e.g.gain.setTargetAtTime(vol, t, 0.1);
    if (e.pan) e.pan.pan.setTargetAtTime(Math.max(-1, Math.min(1, panorama)), t, 0.1);
    e.o1.frequency.setTargetAtTime(34 + rotacao * 22, t, 0.2);
    e.o2.frequency.setTargetAtTime(68 + rotacao * 44, t, 0.2);
    e.f.frequency.setTargetAtTime(300 + rotacao * 500, t, 0.2);
    e.fase += dt;
    const on = marchaAtras && (e.fase % 0.9) < 0.45;
    e.bipG.gain.setTargetAtTime(on ? vol * 0.5 : 0, t, 0.01);
  }
  function empilhadorDesligar() {
    if (!empilhador) return;
    const e = empilhador;
    empilhador = null;
    e.g.gain.setTargetAtTime(0, ctx.currentTime, 0.2);
    e.bipG.gain.setTargetAtTime(0, ctx.currentTime, 0.02);
    setTimeout(() => { e.o1.stop(); e.o2.stop(); e.n.stop(); e.bip.stop(); }, 1500);
  }

  // Zumbido eléctrico da oficina (50 Hz e harmónicos), muito baixo.
  let zumbido = null;
  function zumbidoLigar(ligar) {
    if (!ctx) return;
    if (ligar && !zumbido) {
      const o = ctx.createOscillator();
      o.type = "sawtooth";
      o.frequency.value = 50;
      const f = ctx.createBiquadFilter();
      f.type = "lowpass";
      f.frequency.value = 220;
      const g = ctx.createGain();
      g.gain.value = 0;
      g.gain.setTargetAtTime(0.035, ctx.currentTime, 0.3);
      o.connect(f).connect(g).connect(mestre);
      o.start();
      zumbido = {o, g};
    } else if (!ligar && zumbido) {
      const z = zumbido;
      zumbido = null;
      z.g.gain.setTargetAtTime(0, ctx.currentTime, 0.1);
      setTimeout(() => z.o.stop(), 800);
    }
  }

  // ---------------------------------------------------------------------
  // Passos, porta, portal e dobradiça.
  // ---------------------------------------------------------------------
  // Um passo: impulso de ruído filtrado. Na madeira é mais agudo e tem um
  // pequeno "toc" ressonante; no betão é mais surdo.
  function passo(piso = "madeira") {
    if (!ctx) return;
    const t = ctx.currentTime;
    const n = fonteRuido();
    const f = ctx.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.value = (piso === "madeira" ? 900 : 420) * (0.85 + Math.random() * 0.3);
    f.Q.value = piso === "madeira" ? 2.5 : 0.9;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(piso === "madeira" ? 0.22 : 0.16, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + (piso === "madeira" ? 0.12 : 0.09));
    n.connect(f).connect(g).connect(mestre);
    n.start(t, Math.random());
    n.stop(t + 0.15);
  }

  // Porta a abrir: um rangido (dente de serra com a frequência a tremer,
  // num filtro estreito) e o trinco.
  function porta() {
    if (!ctx) return;
    clique(0.5);
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    o.type = "sawtooth";
    o.frequency.setValueAtTime(140, t);
    o.frequency.linearRampToValueAtTime(220, t + 0.5);
    o.frequency.linearRampToValueAtTime(170, t + 0.8);
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 23;
    const lfoG = ctx.createGain();
    lfoG.gain.value = 35;
    lfo.connect(lfoG).connect(o.frequency);
    const f = ctx.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.value = 1300;
    f.Q.value = 6;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.12, t + 0.1);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.85);
    o.connect(f).connect(g).connect(mestre);
    o.start(t); lfo.start(t);
    o.stop(t + 0.9); lfo.stop(t + 0.9);
  }

  // Portal: um sopro de ruído com o filtro a subir e um tom que sobe.
  function portal() {
    if (!ctx) return;
    const t = ctx.currentTime;
    const n = fonteRuido();
    const f = ctx.createBiquadFilter();
    f.type = "bandpass";
    f.Q.value = 3;
    f.frequency.setValueAtTime(200, t);
    f.frequency.exponentialRampToValueAtTime(3200, t + 1.1);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.35, t + 0.4);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.4);
    n.connect(f).connect(g).connect(mestre);
    n.start(t);
    n.stop(t + 1.5);
    const o = ctx.createOscillator();
    o.type = "sine";
    o.frequency.setValueAtTime(220, t);
    o.frequency.exponentialRampToValueAtTime(880, t + 1.2);
    const g2 = ctx.createGain();
    g2.gain.setValueAtTime(0.0001, t);
    g2.gain.exponentialRampToValueAtTime(0.08, t + 0.3);
    g2.gain.exponentialRampToValueAtTime(0.0001, t + 1.3);
    o.connect(g2).connect(mestre);
    o.start(t);
    o.stop(t + 1.4);
  }

  // Dobradiça pequena (a tampa da caixa): rangido curto e agudo.
  function dobradica(fechar = false) {
    if (!ctx) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    o.type = "square";
    o.frequency.setValueAtTime(fechar ? 900 : 600, t);
    o.frequency.linearRampToValueAtTime(fechar ? 600 : 1000, t + 0.6);
    const f = ctx.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.value = 2400;
    f.Q.value = 10;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.05, t + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.65);
    o.connect(f).connect(g).connect(mestre);
    o.start(t);
    o.stop(t + 0.7);
    if (fechar) setTimeout(() => clique(0.4), 650);
  }

  // ---------------------------------------------------------------------
  // Ambientes das salas. Cada ambiente tem fontes contínuas (ruído
  // filtrado) e acontecimentos agendados ao acaso (pássaros, relógio,
  // pancadas metálicas ao longe).
  // ---------------------------------------------------------------------
  let ambienteSalaAtual = null;

  function ruidoContinuo(tipo, freq, q, ganho, destino) {
    const n = fonteRuido();
    const f = ctx.createBiquadFilter();
    f.type = tipo;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = ctx.createGain();
    g.gain.value = 0;
    g.gain.setTargetAtTime(ganho, ctx.currentTime, 0.8);
    n.connect(f).connect(g).connect(destino);
    n.start();
    return {parar() { g.gain.setTargetAtTime(0, ctx.currentTime, 0.3); setTimeout(() => n.stop(), 1500); }};
  }

  function piar(destino) {
    // um pássaro lá fora: duas a quatro notas rápidas, filtradas pela janela
    const t0 = ctx.currentTime;
    const notas = 2 + Math.floor(Math.random() * 3);
    const base = 2600 + Math.random() * 1600;
    for (let i = 0; i < notas; i += 1) {
      const t = t0 + i * (0.09 + Math.random() * 0.05);
      const o = ctx.createOscillator();
      o.type = "sine";
      o.frequency.setValueAtTime(base, t);
      o.frequency.exponentialRampToValueAtTime(base * (1.3 + Math.random() * 0.3), t + 0.04);
      o.frequency.exponentialRampToValueAtTime(base * 0.9, t + 0.08);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.03, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.085);
      o.connect(g).connect(destino);
      o.start(t);
      o.stop(t + 0.1);
    }
  }

  function tique(destino, agudo) {
    const t = ctx.currentTime;
    const n = fonteRuido();
    const f = ctx.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.value = agudo ? 4200 : 3100;
    f.Q.value = 8;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.09, t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.03);
    n.connect(f).connect(g).connect(destino);
    n.start(t, Math.random());
    n.stop(t + 0.05);
  }

  function pancada(destino) {
    // metal ao longe num armazém: impulso num filtro ressonante grave
    const t = ctx.currentTime;
    const n = fonteRuido();
    const f = ctx.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.value = 300 + Math.random() * 500;
    f.Q.value = 12;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.25, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
    n.connect(f).connect(g).connect(destino);
    n.start(t, Math.random());
    n.stop(t + 0.8);
  }

  function ambienteSala(tipo) {
    if (!ctx) return;
    if (ambienteSalaAtual) {
      const a = ambienteSalaAtual;
      ambienteSalaAtual = null;
      a.fontes.forEach(f => f.parar());
      a.timers.forEach(clearInterval);
      setTimeout(() => a.saida.disconnect(), 2000);
    }
    if (!tipo) return;
    const saida = ctx.createGain();
    saida.gain.value = 1;
    // eco curto (sala) com uma linha de atraso realimentada
    const atraso = ctx.createDelay(1);
    atraso.delayTime.value = tipo === "armazem" ? 0.16 : 0.05;
    const realim = ctx.createGain();
    realim.gain.value = tipo === "armazem" ? 0.45 : 0.2;
    saida.connect(mestre);
    saida.connect(atraso);
    atraso.connect(realim).connect(atraso);
    atraso.connect(mestre);
    const a = {saida, fontes: [], timers: []};
    const cada = (ms, fn, prob = 1) => a.timers.push(setInterval(() => { if (Math.random() < prob) fn(); }, ms));
    if (tipo === "moda") {
      a.fontes.push(ruidoContinuo("lowpass", 380, 0.7, 0.05, saida));   // rua lá fora
      cada(1000, () => tique(saida, true));
      cada(700, () => piar(saida), 0.22);
    } else if (tipo === "oficina") {
      // zumbido das lâmpadas fluorescentes (100 Hz e harmónicos)
      const o = ctx.createOscillator();
      o.type = "sawtooth";
      o.frequency.value = 100;
      const f = ctx.createBiquadFilter();
      f.type = "bandpass";
      f.frequency.value = 1200;
      f.Q.value = 2;
      const g = ctx.createGain();
      g.gain.value = 0;
      g.gain.setTargetAtTime(0.018, ctx.currentTime, 0.5);
      o.connect(f).connect(g).connect(saida);
      o.start();
      a.fontes.push({parar() { g.gain.setTargetAtTime(0, ctx.currentTime, 0.2); setTimeout(() => o.stop(), 1500); }});
      a.fontes.push(ruidoContinuo("lowpass", 250, 0.7, 0.035, saida)); // ventilação
      cada(500, () => tique(saida, false), 0.06);                      // relés e estalidos
    } else if (tipo === "armazem") {
      a.fontes.push(ruidoContinuo("lowpass", 160, 0.8, 0.12, saida));   // ronco do pavilhão
      a.fontes.push(ruidoContinuo("bandpass", 1800, 0.6, 0.012, saida));
      cada(1000, () => pancada(saida), 0.18);
    } else if (tipo === "quarto") {
      a.fontes.push(ruidoContinuo("lowpass", 600, 0.5, 0.035, saida));  // vento suave na janela
      let alt = false;
      cada(1000, () => { alt = !alt; tique(saida, alt); });
      cada(900, () => piar(saida), 0.15);
    }
    ambienteSalaAtual = a;
  }

  return {
    passo, porta, portal, dobradica, ambienteSala,
    iniciar, alternar, clique, sinal, ambienteFio,
    costuraInicio, costuraPonto, costuraFim,
    rasparIntensidade, rasparParar,
    empilhadorLigar, empilhadorAtualizar, empilhadorDesligar,
    zumbidoLigar
  };
})();
