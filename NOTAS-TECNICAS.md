# Notas técnicas · três destaques

> Rascunho para rever e reescrever pelas minhas palavras antes da entrega. Os números de desempenho ficam por preencher com medições feitas no meu computador (tecla P).

## 1. O fio: uma curva de Bézier que muda de material e de forma

**O que é.** O fio é uma única malha que atravessa a cena de ponta a ponta. Entra e sai do tecido como um pesponto, sobe nos quatro nós e muda de lã para cobre, de cobre para aço de contentor e de aço para madeira, com transições suaves. Na zona do contentor a secção deixa de ser redonda e passa a quadrada de cantos arredondados, como uma barra de aço.

**Como funciona.**
- *Curva (semana 14).* Os pontos de controlo alternam acima e abaixo da superfície do tecido. Entre cada par de pontos há uma Bézier cúbica avaliada com o algoritmo de De Casteljau (interpolações lineares repetidas), com os pontos interiores calculados a partir dos vizinhos (b1 = p1 + (p2 − p0)/6, b2 = p2 − (p3 − p1)/6). Assim a curva passa pelos pontos e a tangente é contínua.
- *Parâmetro por comprimento.* Guardo o comprimento acumulado ao longo das amostras e uso a fração do comprimento como parâmetro t. A câmara anda no fio a velocidade constante e os materiais mudam em sítios previsíveis.
- *Tubo.* Varro uma secção circular ao longo da curva com referenciais de transporte paralelo: a normal de cada amostra é a anterior projetada no plano perpendicular à nova tangente, o que evita que o tubo torça sozinho.
- *Materiais no shader (semanas 5, 6 e 7).* Cada vértice leva o parâmetro t. O fragment shader calcula quatro pesos com `smoothstep` a meio caminho entre nós e mistura quatro modelos: lã (três cabos torcidos e pelo com ruído fBm, difusa), cobre (sete fios, reflexo do céu e especular forte), aço (nervuras ao longo do comprimento, tinta azul e ferrugem por ruído) e madeira (veios deformados por ruído e verniz).
- *Forma.* No vertex shader o raio depende do ângulo: r = 1/max(|cos θ|, |sin θ|) dá um quadrado, e o peso do aço mistura círculo e quadrado. A normal muda da mesma forma.

**Porque é um risco.** São três ideias da matéria a funcionar juntas numa só malha (curvas, geometria e shading procedural), e qualquer erro aparece logo como torção, costuras ou saltos de cor.

**Desempenho.** Uma chamada de desenho para o fio inteiro. Qualidade alta: ___ triângulos. Mediana ___ ms, P95 ___ ms no meu computador.

## 2. Soalho em espinha com reflexo planar

**O que é.** O chão do quarto é soalho de tacos em espinha, envernizado, onde se vê o reflexo da cama, das mesas e da luz da janela.

**Como funciona.**
- *Padrão (semana 7).* Os tacos são de 1 × 4 unidades (9 cm × 36 cm). Escrevi a espinha como uma "escada" de tacos alternados, horizontal Hₖ = [k, k+4] × [k, k+1] e vertical Vₖ = [k, k+1] × [k+1, k+5], repetida com o vetor (4, −4). Verifiquei antes, num pequeno programa, que esta disposição cobre o plano sem buracos nem sobreposições. No shader, para cada pixel procuro o taco que o contém (três tentativas) e com isso sei a posição dentro do taco, a direção do veio e uma semente para variar o tom. O padrão é rodado 45°, como nos soalhos portugueses.
- *Reflexo (semana 13, render targets).* Antes de desenhar o quarto, desenho a cena uma segunda vez para uma textura, com uma câmara espelhada no plano y = 0 (posição, alvo e vetor "up" espelhados) e um plano de corte para não aparecer nada abaixo do chão. O chão esconde-se durante essa passagem. No shader do chão projeto cada ponto com a matriz da câmara espelhada e leio a textura nessa posição.
- *Verniz.* A força do reflexo segue a aproximação de Schlick ao termo de Fresnel (mais reflexo em ângulos rasantes), as juntas entre tacos refletem menos, e uma pequena ondulação feita com ruído desvia ligeiramente a leitura, como num verniz real. Cinco leituras da textura dão um pequeno desfoque.

**Problema que resolvi.** Na primeira versão a ondulação era demasiado forte e o reflexo parecia água. Para encontrar o problema substituí temporariamente a cor final pelo reflexo sozinho, confirmei que a câmara espelhada estava certa e reduzi a ondulação de 0,02 para 0,005.

**Desempenho.** A cena é desenhada duas vezes. O reflexo usa 60 % da resolução em qualidade alta e 35 % em qualidade baixa. Mediana ___ ms, P95 ___ ms no quarto.

## 3. Raspar a madeira: máscara num render target, cobertura lida da GPU e som que segue o gesto

**O que é.** Ao abrir a caixa, sai uma tábua envernizada. O visitante raspa-a com o rato e por baixo aparece a madeira crua com o texto do projeto. O som de raspar fica mais forte e mais áspero quando o gesto é mais rápido. Quando mais de 60 % está raspado, a tábua revela-se toda.

**Como funciona.**
- *Onde se raspa (semana 10).* Um raio lançado a partir do pixel do rato dá o ponto de interseção com a tábua e as coordenadas de textura (uv) desse ponto.
- *Máscara (semana 13).* A máscara é um render target de 256 × 160 que nunca é limpo enquanto se raspa. Cada movimento do rato desenha "carimbos" circulares ao longo do segmento entre a posição anterior e a atual, com mistura MAX (um pixel raspado nunca volta atrás). As bordas dos carimbos têm ruído para parecer lascas de verniz.
- *Camadas no shader.* O shader da tábua lê a máscara e mistura três camadas: verniz escuro com veios, madeira crua com fibras levantadas e o texto, que aparece como se estivesse pirogravado.
- *Quanto está raspado.* De 0,4 em 0,4 segundos leio os pixels da máscara com `readRenderTargetPixels` e conto os que passam um limiar.
- *Som (Web Audio).* Ruído branco num filtro passa-banda. O volume segue a velocidade do rato em uv por segundo, e desce quando o rato pára.

**Desempenho.** Ler pixels obriga a GPU a sincronizar. Por isso a leitura é pequena (256 × 160) e só acontece enquanto se raspa, poucas vezes por segundo.

---

**Medição (semana 12).** A tecla P mostra a mediana e o percentil 95 dos últimos 300 tempos de frame. Medições no meu computador (preencher):

| Cena | Qualidade | Mediana (ms) | P95 (ms) |
|---|---|---|---|
| Fio | alta | | |
| Fio | baixa | | |
| Quarto | alta | | |
| Armazém | alta | | |
