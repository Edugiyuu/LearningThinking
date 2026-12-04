# As animações da Aqua nas cenas do quiz (ADR-0040), quadro a quadro, a 30 quadros por segundo.
# Usa as poses de gerar-quadros-aqua-quiz.py (mesma grade 30 x 24, mesmo corpo) e desenha os
# quadros do meio: antecipação, amassa e estica, ease (a distância entre um quadro e outro muda),
# partículas (confete, Z, estrelinhas girando) e borrão de movimento (smear) nos golpes rápidos.
#
# Uso: python web/scripts/animar-aqua-quiz.py web/components/quiz/cenas/quadros.ts   (o código)
#      python web/scripts/animar-aqua-quiz.py saida.json                              (as tiras para o Figma)
import importlib.util, json, math, os, random, sys

aqui = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("poses", os.path.join(aqui, "gerar-quadros-aqua-quiz.py"))
p = importlib.util.module_from_spec(spec)
sys.argv, argv = [sys.argv[0], os.devnull], sys.argv  # o módulo grava um json ao carregar
spec.loader.exec_module(p)
sys.argv = argv

AQUA, OLHO, PORTA, PRETO, CLARO, CINZA = p.AQUA, p.OLHO, p.PORTA, p.PRETO, p.CLARO, p.CINZA
AMARELO, VERMELHO, POCA, LAMINA, BRANCO = p.AMARELO, p.VERMELHO, p.POCA, p.LAMINA, "#FFFFFF"
OX, OY = p.OX, p.OY
FPS = 30
PERNAS = ((4, 10), (14, 10))
PALCO = (183, 63)  # as animações que desenham o palco inteiro (a titã, o buraco), não a grade 30 x 24


def r(v):
    return int(math.floor(v + 0.5))


def ease_in(t): return t * t
def ease_out(t): return 1 - (1 - t) ** 2
def ease_io(t): return t * t * (3 - 2 * t)


def aqua(olho="normal", esq=4, dir=4, amassa=0, dx=0, dy=0, pernas=PERNAS, olho_dy=None):
    """O corpo de sempre (gerar-quadros-aqua-quiz.py), agora também esticando (amassa < 0).
    Esticada: 2 colunas mais estreita, 1 linha mais alta, e os olhos sobem junto com o topo."""
    ox, oy = OX + dx, OY + dy
    if olho_dy is None:
        olho_dy = -1 if amassa < 0 else max(0, amassa - 2)
    c = [(ox + 2 - amassa, oy + amassa, 16 + 2 * amassa, 10 - amassa, AQUA)] + p.olhos(olho, ox, oy + olho_dy)
    if esq is not None: c.append((ox - amassa, oy + esq, 2, 2, PORTA))
    if dir is not None: c.append((ox + 18 + amassa, oy + dir, 2, 2, PORTA))
    for px, py in pernas:
        c.append((ox + px, oy + py, 2, 2, AQUA))
    return c


def cortar(celulas, ate_linha):
    """Só o que está acima da linha (a Aqua entrando no buraco)."""
    out = []
    for x, y, w, h, c in celulas:
        h2 = min(y + h, ate_linha) - y
        if h2 > 0: out.append((x, y, w, h2, c))
    return out


def girar(celulas, vezes, cx=15, cy=15):
    """Gira 90° (sentido horário) em volta de (cx, cy), 'vezes' vezes. Pixel girado 90° continua pixel."""
    for _ in range(vezes % 4):
        celulas = [(cx + cy - y - h, cy + x - cx, h, w, c) for x, y, w, h, c in celulas]
    return celulas


def estrela(x, y, cor=AMARELO): return p.estrela(x, y, cor)


def estrelona(x, y, cor=AMARELO):
    # estrela 5 x 5 (o impacto, no quadro do golpe)
    return p.pts([(x + 2, y), (x + 2, y + 1), (x, y + 2), (x + 1, y + 2), (x + 2, y + 2), (x + 3, y + 2), (x + 4, y + 2), (x + 2, y + 3), (x + 2, y + 4),
                  (x + 1, y + 1), (x + 3, y + 1), (x + 1, y + 3), (x + 3, y + 3)], cor)


def faiscas(cx, cy, raio, n=6, cor=AMARELO):
    return p.pts([(cx + r(raio * math.cos(2 * math.pi * i / n)), cy + r(raio * 0.7 * math.sin(2 * math.pi * i / n))) for i in range(n)], cor)


def estrelas_girando(k, n, cx, cy, rx=7, ry=2, quantas=3):
    """Estrelinhas em volta da cabeça (tonta). Devolve (atrás, na frente): a de trás some atrás da Aqua."""
    atras, frente = [], []
    for j in range(quantas):
        a = 2 * math.pi * (k / n + j / quantas)
        cel = estrela(cx + r(rx * math.cos(a)) - 1, cy + r(ry * math.sin(a)) - 1)
        (frente if math.sin(a) >= 0 else atras).extend(cel)
    return atras, frente


def linhas_de_velocidade(x, comprimentos, linhas=(4, 7, 11), cor=CLARO):
    """Riscos atrás de quem corre (x é onde começam; crescem para a esquerda)."""
    return [(x - n, OY + y, n, 1, cor) for y, n in zip(linhas, comprimentos) if n > 0]


# ---------- os ciclos que se repetem ----------

def pulo(k, olho="feliz", alto=4, bracos=True):
    """Pulo de comemoração em 16 quadros: amassa (antecipação), estica e sobe, para no alto,
    cai esticada e amassa ao tocar o chão. Começa e termina parada, então dá para repetir."""
    k %= 16
    cima = 0 if bracos else 4
    if k in (0, 1): return aqua(olho, 6, 6, amassa=1)  # agacha (antecipação)
    if k == 2: return aqua(olho, cima, cima, amassa=-1, dy=-1)  # sai do chão esticada
    if k <= 8:  # sobe devagarzinho no fim (ease out)
        t = (k - 2) / 6
        return aqua(olho, cima, cima, amassa=-1 if k < 5 else 0, dy=-1 - r(ease_out(t) * (alto - 1)))
    if k <= 12:  # cai acelerando (ease in)
        t = (k - 8) / 4
        return aqua(olho, cima + 1, cima + 1, amassa=-1 if k >= 11 else 0, dy=-alto + r(ease_in(t) * alto))
    if k == 13: return aqua(olho, 6, 6, amassa=2)  # amassa ao tocar o chão
    if k == 14: return aqua(olho, 5, 5, amassa=1)
    return aqua(olho)


def confete_caindo(k, n, sementes, de=-2, ate=24):
    """Confete que cai e balança, em laço de n quadros (cada pedacinho começa numa altura)."""
    out = []
    for i, (x0, fase) in enumerate(sementes):
        t = ((k / n) + fase) % 1
        y = de + r(t * (ate - de))
        x = x0 + r(1.5 * math.sin(2 * math.pi * (t * 2 + fase)))
        out.append((x, y, 1, 1, p.CONF[i % len(p.CONF)]))
    return out


def zzz(k, n=42):
    """Os Z de quem dorme: nascem pequenos perto da cabeça, sobem balançando, crescem e somem."""
    out = []
    for fase in (0, 0.5):
        t = (k / n + fase) % 1
        if t > 0.85: continue
        x = OX + 19 + r(t * 5 + math.sin(t * 2 * math.pi) * 1.2)
        y = OY - 3 - r(t * 9)
        out += p.letra_z(x, y, 3 if t < 0.4 else 4, CINZA if t < 0.6 else CLARO)
    return out


# ---------- as animações ----------
# Cada uma é uma lista de quadros (um a cada 1/30 s). "laco": repete enquanto a cena pedir;
# sem laço, toca uma vez e fica no último quadro.

A = {}


def anim(nome, quadros, laco=False, cena="", grade=(30, 24), codigo=True):
    """grade: (colunas, linhas). A Aqua usa 30 x 24; a titã da muralha desenha o palco inteiro (183 x 63).
    codigo=False: só para a tira do Figma (não vai para o quadros.ts)."""
    A[nome] = {"quadros": quadros, "laco": laco, "cena": cena, "grade": grade, "codigo": codigo}


anim("parada", [aqua("normal")], cena="todas")

# quem não respondeu: respira (amassa e volta) e solta os Z, 1,4 s por volta
anim("dormindo", [aqua("fechado", 6, 6, amassa=1 if k < 21 else 0) + zzz(k) for k in range(42)], laco=True, cena="todas")

# comemorar: o pulo em laço (0,53 s por pulo)
anim("comemora", [pulo(k) for k in range(16)], laco=True, cena="chute · escorregar")


def exclamacao(dy=0):
    return [(14, 1 + dy, 2, 4, VERMELHO), (14, 6 + dy, 2, 1, VERMELHO)]


def susto(k):
    # leva um susto: encolhe, pula de olhos arregalados e volta; o "!" aparece no alto do pulo
    if k < 2: return aqua("cima", 5, 5, amassa=1)
    if k == 2: return aqua("cima", 2, 2, amassa=-1, dy=-1)
    alturas = {3: -2, 4: -3, 5: -3, 6: -2, 7: -1}
    if k in alturas: return aqua("cima", 2, 2, dy=alturas[k]) + exclamacao(-1 if k < 5 else 0)
    if k in (8, 9): return aqua("cima", 5, 5, amassa=1) + exclamacao()
    return aqua("cima") + exclamacao()


anim("susto", [susto(k) for k in range(12)], cena="chute · samurai · akuma · titan")

# ---------- C1 · chute ----------


def preparo(k):
    # vai para trás e puxa a perna (antecipação do chute)
    t = ease_io(min(1, k / 7))
    return aqua("lado", 4 - r(t), 4 + r(t), amassa=1 if t > 0.4 else 0, dx=-r(2 * t), pernas=((4, 10), (14 - r(4 * t), 10)))


anim("chute_preparo", [preparo(k) for k in range(10)], cena="chute")


def correndo(k, olho="lado"):
    # corrida: as perninhas trocam de lugar e o corpo sobe quando elas se cruzam; riscos atrás
    a = 2 * math.pi * k / 6
    pe = lambda base, fase: (base + r(2.5 * math.cos(a + fase)), 9 if math.sin(a + fase) > 0.3 else 10)
    dy = -1 if abs(math.cos(a)) < 0.6 else 0
    c = aqua(olho, 3, 5, amassa=-1 if dy else 0, dx=1, dy=dy, pernas=(pe(5, 0), pe(13, math.pi)))
    return c + linhas_de_velocidade(OX + 2, (4 + k % 3, 7 - k % 3, 3 + (k + 1) % 3))


anim("chute_corre", [correndo(k) for k in range(6)], laco=True, cena="chute · empurrao")


def chute(k):
    if k == 0:  # borrão: a perna esticada passa rápido (smear)
        return aqua("festa", 3, 3, dy=-1, pernas=((4, 10), (16, 9))) + [(OX + 18, OY + 9, 4, 1, CLARO), (OX + 17, OY + 11, 5, 1, CLARO)]
    perna = ((4, 10), (18, 9)) if k < 6 else ((4, 10), (18 - r((k - 5) / 6 * 4), 10 if k > 8 else 9))
    corpo = aqua("festa" if k < 8 else "feliz", 3, 3, dy=-1 if k < 9 else 0, pernas=perna)
    if k == 1: return corpo + estrelona(25, 14)
    if k == 2: return corpo + estrelona(25, 14) + faiscas(27, 16, 4)
    if k <= 5: return corpo + estrela(26, 15) + faiscas(27, 16, 4 + k)
    return corpo


anim("chute_chute", [chute(k) for k in range(12)], cena="chute")


def acertada(k):
    # o chute acerta: amassa de lado, olhos × ×, estrelinhas
    return aqua("xis", 2, 6, amassa=1, dx=2 + (k % 2)) + estrela(3 + k, 13 - k) + estrela(6, 7 - k)


anim("chutada", [acertada(k) for k in range(3)], cena="chute")


def voando(k):
    # voando de lado (a pose "voando" do Figma, sem girar: girando parecia um ventilador),
    # bracinhos e perninhas se debatendo e os riscos de velocidade tremendo
    bate = k % 6 < 3
    corpo = aqua("xis", 1 if bate else 3, 7 if bate else 5, pernas=((3, 10), (15, 9)) if bate else ((5, 9), (13, 10)))
    riscos = [(0, 7 + (k % 2), 5, 1, CLARO), (1, 12, 4 + (k % 2), 1, CLARO), (0, 17 - (k % 2), 6, 1, CLARO)]
    return riscos + girar(corpo, 3)


anim("voando", [voando(k) for k in range(6)], laco=True, cena="chute")

# ---------- C2 · festa ----------

SEMENTES = [(2, 0.0), (6, 0.55), (10, 0.2), (14, 0.8), (18, 0.35), (22, 0.65), (26, 0.1), (28, 0.45), (4, 0.9), (24, 0.3)]
anim("festa", [pulo(k, "feliz" if k < 16 else "festa", alto=5) + confete_caindo(k, 32, SEMENTES) for k in range(32)], laco=True, cena="festa")

# ---------- C3 · buraco: vista de três quartos (decisão 30) ----------
# O buraco é visto de cima, meio de lado (a vista dos RPGs em pixel). Estas animações desenham o palco
# inteiro (183 x 63, pixel 7), como a titã: o chão é uma camada e cada Aqua é outra, já no lugar dela.
# A queda vira profundidade: a Aqua fica menor (mesmo pixel, desenho menor) e vai para o meio do buraco.
# Os quadros-chave são os aprovados no Figma (seção "ADR-0040 · Buraco v3"): K1 a K7.

B_PAREDE, B_RODAPE, B_PISO, B_SOMBRA = "#E5E5EA", "#C7C7CC", "#F2F2F5", "#D1D1D6"
B_ESC, B_CAMADA, B_CAMADA2, B_POEIRA = "#2C2C2E", "#3A3A3C", "#48484A", "#8E8E93"
AQUA_TOPO = "#A6E6EB"  # o topo da Aqua (a cor dela 45% mais clara); no código vira o topo da cor de cada aluno
B_LINHA_PAREDE = 9  # onde a parede de trás encontra o piso
# onde cada uma fica no piso (canto de cima à esquerda do corpo): 3 atrás, 3 na frente, desencontradas
B_LUGARES = [(30, 18), (82, 16), (134, 19), (52, 38), (106, 40), (156, 37)]
# a pilha no fundo do buraco (K7), de baixo para cima; a primeira é a do meio
B_PILHA = [(83, 39), (60, 38), (106, 38), (71, 27), (95, 28), (83, 17)]
BX0, BX1, BY0, BY1 = 14, 172, 13, 58  # o buraco
B_CX, B_CY = (BX0 + BX1) // 2, (BY0 + BY1) // 2 + 4  # o fundo, lá longe


def clarear(c, f=0.45):
    rr, g, b = (int(c[i:i + 2], 16) for i in (1, 3, 5))
    return "#%02X%02X%02X" % tuple(int(v + (255 - v) * f) for v in (rr, g, b))


assert clarear(AQUA) == AQUA_TOPO


def sala():
    """A parede de trás (em cima) e o piso liso."""
    return [(0, 0, 183, B_LINHA_PAREDE, B_PAREDE), (0, B_LINHA_PAREDE - 1, 183, 1, B_RODAPE), (0, B_LINHA_PAREDE, 183, 63 - B_LINHA_PAREDE, B_PISO)]


def aqua34(x, y, olho="normal", bracos="lado", tam=3, sombra=True, troca=False):
    """A Aqua vista de cima meio de lado: o topo (mais claro) e a frente com os olhos. (x, y) = canto de
    cima à esquerda do corpo. tam 3 = normal (16 de largura); 2, 1 e 0 = mais longe, dentro do buraco.
    troca: os bracinhos para cima trocam de altura (se debatendo)."""
    c = []
    if tam == 3:
        w, ht, hf = 16, 3, 9
        if sombra: c.append((x - 1, y + ht + hf, w + 2, 2, B_SOMBRA))
        c += [(x, y, w, ht, AQUA_TOPO), (x, y + ht, w, hf, AQUA)]
        e, d, oy = x + 4, x + 10, y + ht + 2
        if olho == "normal": c += [(e, oy, 2, 3, OLHO), (d, oy, 2, 3, OLHO)]
        elif olho == "baixo": c += [(e, oy + 2, 2, 2, OLHO), (d, oy + 2, 2, 2, OLHO)]
        elif olho == "cima": c += [(e, oy - 1, 2, 2, OLHO), (d, oy - 1, 2, 2, OLHO)]
        elif olho == "xis":
            for ox in (e - 1, d - 1):
                c += [(ox, oy, 1, 1, OLHO), (ox + 2, oy, 1, 1, OLHO), (ox + 1, oy + 1, 1, 1, OLHO), (ox, oy + 2, 1, 1, OLHO), (ox + 2, oy + 2, 1, 1, OLHO)]
        by = {"lado": y + ht + 3, "cima": y - 2, "medo": y + ht + 1}[bracos]
        be, bd = (by + 1, by) if troca else (by, by + (1 if bracos == "medo" else 0))
        c += [(x - 2, be, 2, 2, PORTA), (x + w, bd, 2, 2, PORTA)]
        if bracos == "lado": c += [(x + 3, y + ht + hf, 2, 1, AQUA), (x + 11, y + ht + hf, 2, 1, AQUA)]  # os pezinhos
        return c
    if tam == 2:
        w = 10
        oy = y + 3 if olho != "cima" else y + 2
        c += [(x, y, w, 2, AQUA_TOPO), (x, y + 2, w, 6, AQUA), (x + 2, oy, 2, 2, OLHO), (x + 6, oy, 2, 2, OLHO)]
        e, d = (-2, -1) if bracos == "cima" else (-1, -1)
        if troca: e, d = d, e
        return c + [(x - 2, y + e, 2, 2, PORTA), (x + w, y + d, 2, 2, PORTA)]
    if tam == 1:
        return [(x, y, 6, 1, AQUA_TOPO), (x, y + 1, 6, 4, AQUA), (x + 1, y + 2, 1, 1, OLHO), (x + 4, y + 2, 1, 1, OLHO)]
    return [(x, y, 3, 1, AQUA_TOPO), (x, y + 1, 3, 1, AQUA)]


def degraus(n, seed, passo=(5, 9)):
    """Um deslocamento de -1, 0 ou 1 que só muda a cada 5 a 9 pixels: a linha anda em degraus, sem pontilhado."""
    rnd = random.Random(seed)
    out, v = [], 0
    while len(out) < n:
        out += [v] * rnd.randint(*passo)
        v = max(-1, min(1, v + rnd.choice([-1, 1])))
    return out[:n]


def chanfro(v, sinal, canto=(5, 3, 2, 1, 1)):
    """Os cantos chanfrados: a rachadura faz curva em vez de canto reto."""
    v = list(v)
    for i, d in enumerate(canto):
        v[i] += sinal * d; v[-1 - i] += sinal * d
    return v


B_TOPO = chanfro(degraus(BX1 - BX0, 11), 1)
B_BAIXO = chanfro(degraus(BX1 - BX0, 12), -1)
B_ESQ = chanfro(degraus(BY1 - BY0, 13, (3, 6)), 1)
B_DIR = chanfro(degraus(BY1 - BY0, 14, (3, 6)), -1)


def contorno():
    """O caminho da rachadura em volta do buraco, pixel a pixel e sem falhas na linha: começa no meio da
    borda da frente e dá a volta pelos dois lados (para crescer do meio para as pontas)."""
    def linha(pts):
        out = [pts[0]]
        for x, y in pts[1:]:
            px, py = out[-1]
            while abs(x - px) > 1 or abs(y - py) > 1:  # liga os degraus com pixels no meio
                px += (x > px) - (x < px); py += (y > py) - (y < py)
                out.append((px, py))
            out.append((x, y))
        return out
    cima = [(BX0 + i, BY0 + d) for i, d in enumerate(B_TOPO)]
    baixo = [(BX0 + i, BY1 + d) for i, d in enumerate(B_BAIXO)]
    esq = [(BX0 + d, BY0 + j) for j, d in enumerate(B_ESQ)]
    dire = [(BX1 + d, BY0 + j) for j, d in enumerate(B_DIR)]
    meio = len(baixo) // 2
    a = linha(baixo[meio::-1] + esq[::-1] + cima[:len(cima) // 2])
    b = linha(baixo[meio:] + dire[::-1] + cima[:len(cima) // 2 - 1:-1])
    return a, b


def galhos(seed=21):
    """Rachadinhas curtas que saem da rachadura grande (em diagonal, 3 a 5 pixels)."""
    rnd = random.Random(seed)
    cel = []
    for lado in contorno():
        for k in range(12, len(lado) - 12, 23):
            x, y = lado[k]
            dx, dy = rnd.choice([-1, 1]), rnd.choice([-1, 1])
            for j in range(1, rnd.randint(3, 5)):
                cel.append((x + dx * j, y + dy * ((j + 1) // 2), 1, 1, PRETO))
    return cel


def rachadura(alcance, com_galhos=False):
    """A rachadura no formato do buraco que vai abrir: nasce no meio da frente e corre pelos dois lados
    até se fechar atrás (alcance de 0 a 1)."""
    c = [(x, y, 1, 1, PRETO) for lado in contorno() for x, y in lado[: int(len(lado) * alcance)]]
    c += galhos() if com_galhos else []
    return sorted(set(c), key=lambda v: (v[1], v[0]))


def boca(cor=None):
    """O buraco, com o mesmo contorno da rachadura: preto por dentro; a parede de dentro do lado de lá
    aparece em cima, em camadas. cor: o piso afundando (tudo de uma cor só, antes de virar buraco)."""
    c = []
    for j in range(BY0 - 1, BY1 + 2):
        for i, x in enumerate(range(BX0, BX1 + 1)):
            k = min(i, len(B_TOPO) - 1)
            if j < BY0 + B_TOPO[k] or j > BY1 + B_BAIXO[k]: continue
            jj = min(max(j - BY0, 0), len(B_ESQ) - 1)
            if x < BX0 + B_ESQ[jj] or x > BX1 + B_DIR[jj]: continue
            fundo = j - BY0 - B_TOPO[k]
            c.append((x, j, 1, 1, cor or ([B_CAMADA2, B_CAMADA, B_CAMADA2, B_CAMADA, B_ESC, B_ESC][fundo] if fundo < 6 else PRETO)))
    return juntar(c)


def juntar(cel):
    """Junta os pixels vizinhos da mesma cor na mesma linha (menos retângulos; o desenho é o mesmo)."""
    out = []
    for x, y, w, h, c in cel:
        if out and h == 1 and out[-1][1] == y and out[-1][3] == 1 and out[-1][4] == c and out[-1][0] + out[-1][2] == x:
            out[-1] = (out[-1][0], y, out[-1][2] + w, 1, c)
        else:
            out.append((x, y, w, h, c))
    return out


def pedacos(t, seed=3):
    """Pedaços do piso caindo dentro do buraco: encolhem e vão para o meio."""
    rnd = random.Random(seed)
    cel = []
    for _ in range(8):
        x, y = rnd.randrange(BX0 + 4, BX1 - 4), rnd.choice([BY0 + 7, BY1 - 4])
        x2, y2 = int(x + (B_CX - x) * t), int(y + (B_CY - y) * t)
        tam = max(1, int(4 * (1 - t)))
        cel += [(x2, y2, tam, max(1, tam // 2), B_PISO), (x2, y2 + max(1, tam // 2), tam, 1, B_RODAPE)]
    return cel


def puf(k):
    """O puf de poeira quando elas chegam no fundo (K6), abrindo para os lados e sumindo."""
    if k > 8: return []
    a = k // 3
    return [(B_CX - 19 - a, B_CY + 6, 2, 1, B_POEIRA), (B_CX + 16 + a, B_CY + 6, 2, 1, B_POEIRA),
            (B_CX - 21 - a, B_CY + 4 - (a + 1) // 2, 1, 1, B_POEIRA), (B_CX + 19 + a, B_CY + 4 - (a + 1) // 2, 1, 1, B_POEIRA)]


def fundo_do_buraco(k, n=24):
    """K7, o corte para perto: o fundo do buraco; a luz lá de cima faz um quadrado claro no chão, e três
    estrelinhas giram em cima da pilha (a de trás passa por trás das outras)."""
    rnd = random.Random(4)
    c = [(0, 0, 183, 63, B_ESC)]
    for _ in range(40):
        c.append((rnd.randrange(183), rnd.randrange(63), rnd.choice([2, 3, 4]), 1, rnd.choice([B_CAMADA, B_CAMADA2])))
    c += [(46, 6, 91, 54, B_CAMADA), (50, 9, 83, 48, B_CAMADA2), (56, 13, 71, 40, "#55555A")]
    for j in range(3):
        a = 2 * math.pi * (k / n + j / 3)
        c += estrela(89 + r(19 * math.cos(a)) - 1, 8 + r(3 * math.sin(a)) - 1)
    c += [(52, 52, 3, 1, B_POEIRA), (128, 52, 3, 1, B_POEIRA), (50, 50, 1, 1, B_POEIRA), (132, 50, 1, 1, B_POEIRA)]
    return c


# o chão: parado (K1), racha (K2), afunda e vira buraco (K3), o puf no fundo (K6) e o corte (K7)
CHAO_ABRE = 2  # quadros do piso afundando antes de virar buraco
anim("buraco34_chao", [sala()], cena="buraco", grade=PALCO)
anim("buraco34_racha", [sala() + rachadura(ease_out((k + 1) / 16)) for k in range(16)], cena="buraco", grade=PALCO)
anim("buraco34_rachado", [sala() + rachadura(1, com_galhos=True)], cena="buraco", grade=PALCO)
anim("buraco34_abre", [sala() + boca(cor) for cor in ("#C7C7CC", B_POEIRA)] + [sala() + boca() + pedacos(0.15 + 0.05 * k) for k in range(7)] + [sala() + boca()],
     cena="buraco", grade=PALCO)
anim("buraco34_pouso", [sala() + boca() + puf(k) for k in range(10)], cena="buraco", grade=PALCO)
anim("buraco34_fundo", [fundo_do_buraco(k) for k in range(24)], laco=True, cena="buraco", grade=PALCO)

# Quando cada pose aparece, em quadros desde que o chão some (3,3 s): K3 no ar, K4 caindo, K5 bem longe, K6 no fundo.
NO_AR, K4, K5, K6 = 6, 18, 40, 51


def onde_cai(s, k):
    """Onde a Aqua do lugar s está (canto de cima à esquerda) e de que tamanho, k quadros depois que o chão some."""
    x, y = B_LUGARES[s]
    t4 = 0.45 + 0.05 * (s % 3)
    p3 = (x, y - 2)
    p4 = (int(x + (B_CX - 8 - x) * t4), int(y + (B_CY - 6 - y) * t4))
    p5 = (B_CX - 14 + s * 5 + (s % 2), B_CY - 3 + (s % 3) * 2)
    p6 = (B_CX - 15 + s * 5, B_CY + 2 - (1 if s in (1, 4) else 0))
    longe = 1 if s % 3 else 0  # em K5, umas já estão mais longe que as outras
    if k <= NO_AR: return p3, 3
    if k >= K6: return p6, 1
    for (k0, a, ta), (k1, b, tb), muda in (((NO_AR, p3, 3), (K4, p4, 2), 0.25), ((K4, p4, 2), (K5, p5, longe), 0.45), ((K5, p5, longe), (K6, p6, 1), 1)):
        if k0 <= k <= k1:
            u = (k - k0) / (k1 - k0)
            uu = ease_in(u) if k0 == NO_AR else u  # sai do lugar devagar e vai acelerando
            pos = (r(a[0] + (b[0] - a[0]) * uu), r(a[1] + (b[1] - a[1]) * uu))
            tam = ta if u < muda else tb
            if k0 == K4 and tam == 0 and u < 0.8: tam = 1  # quem vai mais longe passa pelo 1 antes do 0
            return pos, tam


def cai34(s, k):
    (x, y), tam = onde_cai(s, k)
    if k < NO_AR: return aqua34(x, y, "cima", "cima", sombra=False)  # K3: um instante parada no ar
    if k >= K6: return aqua34(x, y, tam=1)  # K6: chegou no fundo
    return aqua34(x, y, "cima", "cima", tam=tam, sombra=False, troca=(k // 3) % 2 == 1)


for s, (x, y) in enumerate(B_LUGARES):
    anim(f"buraco34_parada{s}", [aqua34(x, y)], cena="buraco", grade=PALCO)
    # K2: olham para baixo com medo, tremendo 1 pixel (cada lugar num ponto do tremor)
    anim(f"buraco34_medo{s}", [aqua34(x + (1 if (k // 2 + s) % 2 else 0), y, "baixo", "medo") for k in range(4)], laco=True, cena="buraco", grade=PALCO)
    anim(f"buraco34_cai{s}", [cai34(s, k) for k in range(K6 + 1)], cena="buraco", grade=PALCO)
for j, (x, y) in enumerate(B_PILHA):
    # K7: amontoadas e tontas (olhos em X); só as de baixo têm sombra
    anim(f"buraco34_pilha{j}", [aqua34(x, y, "xis", "lado", sombra=j < 3)], cena="buraco", grade=PALCO)

# ---------- C4 · escorregar ----------

def anda(k):
    # caminhada em 8 quadros: um pé de cada vez sobe e vai para a frente; os bracinhos balançam
    passo = k % 4 in (1, 2)
    vai_esq = k < 4
    pe_e = (5, 9) if vai_esq and passo else (4, 10)
    pe_d = (15, 9) if not vai_esq and passo else (14, 10)
    return aqua("lado", 3 if vai_esq else 5, 5 if vai_esq else 3, pernas=(pe_e, pe_d))


anim("anda", [anda(k) for k in range(8)], laco=True, cena="escorregar")


def respingos(t):
    # gotinhas da poça subindo e caindo
    return p.pts([(22 + i * 2, 20 - r(4 * math.sin(math.pi * t)) - (i % 2)) for i in range(3)], POCA) if 0 < t < 1 else []


def escorrega(k):
    if k < 2:  # o pé da frente desliza
        return aqua("cima", 4, 4, dx=k, pernas=((4, 10), (16 + k, 10)))
    if k < 8:  # pés para cima, braços para todo lado, sobe
        t = (k - 2) / 5
        flail = k % 2
        return aqua("cima", 1 + flail, 2 - flail, amassa=-1 if k < 5 else 0, dx=2, dy=-r(ease_out(t) * 4), pernas=((16, 8), (18, 6))) + respingos(t)
    if k < 13:  # cai acelerando
        t = (k - 8) / 4
        return aqua("cima", 0, 0, dx=2, dy=-4 + r(ease_in(t) * 5), pernas=((16, 8), (18, 6)))
    if k == 13:  # bate no chão: amassa bem, poeira dos lados
        return aqua("xis", 7, 7, amassa=3, dy=2, pernas=()) + [(2, 20, 2, 1, CLARO), (26, 20, 2, 1, CLARO), (3, 19, 1, 1, CLARO), (26, 19, 1, 1, CLARO)]
    if k < 16:
        return aqua("xis", 6, 6, amassa=1, dy=1, pernas=()) + [(1, 19, 2, 1, CLARO), (27, 19, 2, 1, CLARO)]
    return aqua("xis", 7, 7, amassa=2, dy=2, pernas=())


anim("escorrega", [escorrega(k) for k in range(20)], cena="escorregar")


def tonta(k, n=24, **corpo):
    atras, frente = estrelas_girando(k, n, 15, OY)
    return atras + aqua("xis", 7, 7, amassa=2, dy=2, pernas=(), **corpo) + frente


anim("tonta", [tonta(k) for k in range(24)], laco=True, cena="escorregar")

# ---------- C6 · samurai ----------


def espada(ox, oy, brilho=None):
    c = p.espada_em_pe(ox, oy)
    if brilho is not None and 0 <= brilho < 9:
        c.append((ox + 19, oy + 1 - brilho, 1, 1, BRANCO))
    return c


def em_guarda(k):
    # parada, firme: só o brilho passando pela lâmina e uma piscada
    olho = "fechado" if k in (22, 23) else "lado"
    return aqua(olho) + espada(OX, OY, brilho=k if k < 9 else None)


anim("samurai_guarda", [em_guarda(k) for k in range(30)], laco=True, cena="samurai")


def some(k):
    ox, oy = OX, OY
    rastro = p.samurai(2)[1:]  # o contorno (sem o chão)
    if k == 0: return aqua("lado", 5, 5, amassa=1) + espada(OX, OY + 1)  # agacha
    if k == 1: return [(ox, oy + 3, 24, 5, AQUA)] + [(ox - 6, oy + 4, 5, 1, CLARO), (ox - 8, oy + 7, 6, 1, CLARO)]  # borrão esticado
    if k == 2: return [(ox + 6, oy + 5, 26, 2, AQUA)] + linhas_de_velocidade(ox + 6, (10, 0, 12), linhas=(3, 6, 8))
    linhas = [(ox + 20, oy + 3, 6 - (k - 3), 1, CLARO), (ox + 21, oy + 6, 7 - (k - 3), 1, CLARO)] if k < 8 else []
    return [c for c in rastro if c[1] < oy + 3 or c[0] < ox + 20] + linhas


anim("samurai_some", [some(k) for k in range(10)], cena="samurai")


def volta(k):
    # chega do outro lado de costas e guarda a espada devagar; "tchic" com a estrelinha no fim
    ox, oy = OX, OY
    costas = [(ox + 2, oy + (1 if k in (1, 2) else 0), 16, 10 - (1 if k in (1, 2) else 0), AQUA), (ox, oy + 4, 2, 2, PORTA), (ox + 18, oy + 4, 2, 2, PORTA),
              (ox + 4, oy + 10, 2, 2, AQUA), (ox + 14, oy + 10, 2, 2, AQUA)]
    if k == 0:
        return [(0, oy + 4, ox + 4, 2, CLARO), (ox + 4, oy + 1, 14, 9, AQUA)]  # o borrão chegando
    folga = r(9 * (1 - ease_io(min(1, max(0, (k - 3) / 12)))))
    bainha = [(ox - 5, oy + 7, 7, 2, PRETO)]
    lamina = [(ox + 2, oy + 7, folga, 1, LAMINA)] if folga else []
    cabo = [(ox + 2 + folga, oy + 6, 1, 4, AMARELO), (ox + 3 + folga, oy + 7, 3, 2, PRETO)]
    c = costas + bainha + lamina + cabo
    if k >= 16:
        c += estrela(ox - 8, oy + 2) if k >= 18 else p.pts([(ox - 7, oy + 3)], AMARELO)
    return c


anim("samurai_volta", [volta(k) for k in range(22)], cena="samurai")

# ---------- C7 · contra-ataque cruzado (desenhado olhando para a direita; a cena espelha a outra) ----------


def guarda_boxe(k):
    # gingado de boxe: sobe e desce, os bracinhos na altura do rosto, um de cada vez
    a = 2 * math.pi * k / 16
    dy = -1 if math.sin(a) > 0.2 else 0
    frente = 1 if math.sin(a) < -0.2 else 2
    return aqua("lado", 2, frente, dy=dy)


anim("boxe_guarda", [guarda_boxe(k) for k in range(16)], laco=True, cena="empate")
anim("boxe_corre", [correndo(k) for k in range(6)], laco=True, cena="empate")


def soco(k):
    if k == 0: return aqua("lado", 2, 4, dx=-1)  # puxa o braço
    if k == 1:  # o borrão do soco
        return aqua("festa", 2, None, dx=1) + [(OX + 19, OY + 3, 6, 1, CLARO), (OX + 20, OY + 5, 5, 1, CLARO), (OX + 25, OY + 2, 2, 2, PORTA)]
    return p.counter(2)[1:]  # o golpe (fica congelado no zoom)


anim("boxe_soco", [soco(k) for k in range(3)], cena="empate")


def nocaute(k):
    # os dois golpes acertam: vai para trás num pulinho e cai sentada
    if k < 6:
        t = k / 5
        return aqua("xis", 1, 1, dx=-r(2 * t), dy=-r(math.sin(math.pi * t) * 2))
    if k == 6: return aqua("xis", 8, 8, amassa=2, dy=1, dx=-2)
    return aqua("xis", 7, 7, amassa=1, dx=-2)


anim("boxe_nocaute", [nocaute(k) for k in range(9)], cena="empate")


def boxe_tonta(k, n=24):
    atras, frente = estrelas_girando(k, n, 13, OY - 3)
    return atras + aqua("xis", 7, 7, amassa=1, dx=-2) + frente


anim("boxe_tonta", [boxe_tonta(k) for k in range(24)], laco=True, cena="empate")

# ---------- C8 · o golpe com o símbolo (a outra cena de ultrapassar, no lugar do samurai) ----------
# Referência ao golpe especial dos jogos de luta (pedido do autor): desliza sem andar, a tela
# apaga, só se veem os golpes no escuro, e quando a luz volta quem passou está de costas com o
# símbolo brilhando nas costas.

SIMBOLO = "#D63B3B"
SIMBOLO_FORTE = "#FF6A5E"
AURA = ("#7A2430", "#B5473F")
# o símbolo (o ideograma "céu"), 7 x 7
TEN = [".XXXXX.", "...X...", "XXXXXXX", "...X...", "..X.X..", ".X...X.", "X.....X"]


def simbolo(x0, y0, cor):
    return p.pts([(x0 + i, y0 + j) for j, linha in enumerate(TEN) for i, ch in enumerate(linha) if ch == "X"], cor)


def aura(k, n=12):
    """Brasas escuras subindo pelos lados e por cima da cabeça."""
    brasas = [(OX - 1, OY + 9, 0.0), (OX + 20, OY + 9, 0.5), (OX + 1, OY + 4, 0.3), (OX + 19, OY + 3, 0.8), (OX + 7, OY - 1, 0.15), (OX + 13, OY - 1, 0.65)]
    out = []
    for i, (x, y0, fase) in enumerate(brasas):
        t = (k / n + fase) % 1
        if t > 0.8: continue
        out.append((x + (1 if (k // 2 + i) % 3 == 0 else 0), y0 - r(t * 7), 1, 1, AURA[0] if t < 0.45 else AURA[1]))
    return out


def akuma_guarda(k):
    return aura(k) + aqua("meio", 6, 6)


anim("akuma_guarda", [akuma_guarda(k) for k in range(12)], laco=True, cena="akuma")


def contorno(dx, cor):
    x, y = OX + 2 + dx, OY
    return [(x, y, 16, 1, cor), (x, y + 9, 16, 1, cor), (x, y, 1, 10, cor), (x + 15, y, 1, 10, cor)]


def desliza(k):
    # vai para a frente sem mexer as pernas (desliza), deixando dois rastros de si
    treme = k % 2
    return contorno(-7 - treme, "#C7C7CC") + contorno(-14 - treme, "#E5E5EA") + aura(k * 2) + aqua("meio", 6, 6, pernas=((6, 10), (12, 10)))


anim("akuma_desliza", [desliza(k) for k in range(6)], laco=True, cena="akuma")


def golpe_no_escuro(k):
    """Na tela apagada só se veem os golpes: estrelas brancas, riscos e faíscas vermelhas, cada
    quadro num lugar (sorteio com semente fixa, então o desenho é sempre o mesmo). No fim, silêncio."""
    import random
    if k >= 20: return []
    rnd = random.Random(k * 31 + 7)
    out = []
    for _ in range(3 if k % 4 else 6):
        x, y = rnd.randint(3, 24), rnd.randint(4, 17)
        tipo = rnd.random()
        if tipo < 0.4:
            out += estrelona(x, y, BRANCO)
        elif tipo < 0.75:
            n, sobe = rnd.randint(5, 9), rnd.random() < 0.5
            out += p.pts([(x + i, y + (i // 2 if sobe else -(i // 2))) for i in range(n)], BRANCO)
        else:
            out += faiscas(x + 2, y + 2, 3, n=5, cor=SIMBOLO_FORTE)
    return out


anim("akuma_golpe", [golpe_no_escuro(k) for k in range(24)], cena="akuma")


def costas(amassa=0):
    ox, oy = OX, OY
    return [(ox + 2, oy + amassa, 16, 10 - amassa, AQUA), (ox, oy + 6, 2, 2, PORTA), (ox + 18, oy + 6, 2, 2, PORTA), (ox + 4, oy + 10, 2, 2, AQUA), (ox + 14, oy + 10, 2, 2, AQUA)]


def akuma_costas(k):
    # a luz volta: ela está de costas; o símbolo acende branco, com raios, e fica vermelho
    c = aura(k) + costas(1 if k < 2 else 0)
    x0, y0 = OX + 7, OY + 2
    if 3 <= k < 6:
        raios = [(x0 - 3, y0 - 2, 2, 1, BRANCO), (x0 + 8, y0 - 2, 2, 1, BRANCO), (x0 - 3, y0 + 7, 2, 1, BRANCO), (x0 + 8, y0 + 7, 2, 1, BRANCO)] if k < 5 else []
        return c + simbolo(x0, y0, BRANCO) + raios
    if k >= 6: c += simbolo(x0, y0, SIMBOLO_FORTE if k < 9 else SIMBOLO)
    return c


anim("akuma_costas", [akuma_costas(k) for k in range(12)], cena="akuma")
# depois, o símbolo pulsa devagar e a aura continua subindo
anim("akuma_simbolo", [aura(k) + costas() + simbolo(OX + 7, OY + 2, SIMBOLO_FORTE if k % 24 < 3 else SIMBOLO) for k in range(24)], laco=True, cena="akuma")


def caida(k, n=24):
    # quem foi passado: deitada, olhos × ×, fumacinha subindo
    fumaca = []
    for fase, x in ((0, OX + 6), (0.5, OX + 13)):
        t = (k / n + fase) % 1
        if t < 0.8: fumaca.append((x + r(math.sin(t * 6.28)), OY + 3 - r(t * 6), 2 if t < 0.4 else 1, 1, CLARO))
    return aqua("xis", 7, 7, amassa=3, dy=2, pernas=()) + fumaca


anim("caida", [caida(k) for k in range(24)], laco=True, cena="akuma")

# ---------- H3 · quem usou o power-up: a titã na muralha (pedido do autor) ----------
# Quem usou aparece gigante atrás de uma muralha, como um titã espiando por cima dela, e as outras
# Aquas, no chão na frente da muralha, olham para cima com medo. A titã é a mesma Aqua com o pixel
# 4 vezes maior (4 x 4 células do palco), então o desenho dela continua com um tamanho de pixel só.
# A cabeça quase sai pelo alto da tela; da muralha para baixo ela fica escondida.
# Estas animações desenham o palco inteiro (183 x 63, pixel 7), não a grade 30 x 24.

G = 4                       # o pixel da titã, em células do palco
TOPO_MURO = 33              # a primeira linha da muralha (as ameias ficam em 31 e 32)
CHAO_PALCO = 57
# só o Dobro ou nada usa a titã (o "Sua vez!" tem a cena do empurrão, decisão 24)
CEU = {"dobro": ("#FFF1E3", "#FFE6CF", "#FFD9B8")}
SIMB = {"dobro": ("#CE6A1F", "#FF9F55")}
GLIFO = {
    "dobro": [".....XXX.", "X.X.....X", ".X....XX.", "X.X..X...", ".....XXXX"],   # × 2
}
PEDRA, REJUNTE, BORDA, RACHA = "#D1D1D6", "#AEAEB2", "#8E8E93", "#636366"
CORPO_X = 91 - 8 * G        # o corpo (16 pixels da titã) centrado no palco
MAO_ESQ, MAO_DIR = CORPO_X - 2 * G, CORPO_X + 16 * G  # as mãos (2 x 2 pixels da titã) segurando a muralha
MAOS_NO_MURO = TOPO_MURO - G  # a linha das mãos quando seguram o topo da muralha


def ceu(tipo):
    a, b, c = CEU[tipo]
    return [(0, 0, 183, 10, a), (0, 10, 183, 10, b), (0, 20, 183, 13, c)]


def muralha(rachada=False):
    out = [(x, 31, 7, 2, BORDA) for x in range(0, 183, 12)]          # as ameias
    out.append((0, TOPO_MURO, 183, 2, BORDA))                          # o topo
    out.append((0, 35, 183, CHAO_PALCO - 35, PEDRA))
    for i, y in enumerate(range(38, CHAO_PALCO, 4)):                   # as fileiras de pedra
        out.append((0, y, 183, 1, REJUNTE))
        for x in range(5 if i % 2 else 0, 183, 10):
            out.append((x, y - 3, 1, 3, REJUNTE))
    out.append((0, 35, 1, 2, REJUNTE))
    return out + (rachaduras_do_muro() if rachada else [])


def rachaduras_do_muro():
    """Onde as mãos bateram (desenhadas por cima da muralha)."""
    out = []
    for cx in (MAO_ESQ + 2, MAO_DIR + 3):
        out += p.pts([(cx, 37), (cx + 1, 38), (cx, 39), (cx - 1, 40), (cx - 1, 41), (cx, 42), (cx + 1, 43), (cx - 2, 39), (cx - 3, 40)], RACHA)
    return out


def titan(tipo, topo, amassa=0, dx=0, olho=None):
    """O corpo da titã (sem pernas e sem mãos: as mãos vêm depois da muralha, por cima dela)."""
    olho = olho or "meio"
    corpo = [(MAO_ESQ + dx + (x - OX) * G, topo + (y - OY) * G, w * G, h * G, c)
             for x, y, w, h, c in aqua(olho, None, None, amassa=amassa, pernas=())]
    return cortar(corpo, TOPO_MURO + 2)  # da muralha para baixo ela não aparece


def maos(linha_esq, linha_dir=None, abre=0):
    linha_dir = linha_esq if linha_dir is None else linha_dir
    return [(MAO_ESQ - abre, linha_esq, 2 * G, 2 * G, PORTA), (MAO_DIR + abre, linha_dir, 2 * G, 2 * G, PORTA)]


def glifo(tipo, forte=False):
    cor = SIMB[tipo][1 if forte else 0]
    gp = 2  # o símbolo é um objeto à parte, com o pixel dele (2 células)
    return [(12 + i * gp, 6 + j * gp, gp, gp, cor) for j, linha in enumerate(GLIFO[tipo]) for i, ch in enumerate(linha) if ch == "X"]


def vapor(k, n=24):
    """O vapor subindo de trás da muralha, dos dois lados da titã (ação secundária)."""
    out = []
    for i, (x, fase, lado) in enumerate([(MAO_ESQ - 4, 0.0, -1), (MAO_ESQ + 2, 0.5, -1), (MAO_DIR + 10, 0.25, 1), (MAO_DIR + 4, 0.75, 1)]):
        t = (k / n + fase) % 1
        y = TOPO_MURO - 2 - r(t * 26)
        s = 3 if t < 0.35 else 2 if t < 0.7 else 1
        out.append((x + lado * r(t * 6), y, s, s, BRANCO))
    return out


def poeira(t, cx, cy):
    """A poeira da batida das mãos, abrindo em volta e sumindo."""
    if t > 5: return []
    d, s, m = 2 + t, 2 if t < 3 else 1, 2 * G
    return [(cx - d - 2, cy - 1, s, s, CLARO), (cx + m + d, cy - 1, s, s, CLARO), (cx - d, cy - 3 - t // 2, s, s, CLARO), (cx + m - 2 + d, cy - 3 - t // 2, s, s, CLARO)]


PEDRINHAS = [(MAO_ESQ - 1, -1), (MAO_ESQ + 4, 0), (MAO_ESQ + 8, 1), (MAO_DIR - 1, -1), (MAO_DIR + 4, 0), (MAO_DIR + 9, 1)]


def pedrinhas(t):
    """Pedrinhas que se soltam da muralha e caem com gravidade (ease_in) até o chão, onde ficam."""
    out = []
    for i, (x, vx) in enumerate(PEDRINHAS):
        tt = max(0, t - i % 3)
        y = min(CHAO_PALCO - 1, TOPO_MURO + 2 + r(0.22 * tt * tt))
        out.append((x + vx * (tt // 4), y, 1, 1, BORDA))
    return out


def titan_sobe(k, tipo):
    """36 quadros (1,2 s): o chão treme e sai vapor; a titã sobe de trás da muralha (esticada no
    começo, devagar no fim); levanta as mãos (antecipação) e bate na muralha: amassa, poeira,
    rachaduras, pedrinhas caindo e o símbolo acende.
    Devolve duas camadas: o que fica atrás da muralha e o que fica na frente dela."""
    c = ceu(tipo) + glifo(tipo, forte=23 <= k <= 26)
    BATE = 23
    if k < 6:
        corpo, m = [], []
    elif k < 20:
        t = ease_out((k - 6) / 13)
        corpo, m = titan(tipo, 36 - r(38 * t), amassa=-1 if k < 12 else 0), []
    elif k < BATE:
        linha = {20: 20, 21: 16, 22: 25}[k]  # sobe as mãos (antecipação) e desce rápido, com os riscos de velocidade
        corpo, m = titan(tipo, -2), maos(linha)
        if k == 22: m += [(MAO_ESQ + 2, 13, 1, 11, CLARO), (MAO_ESQ + 5, 15, 1, 9, CLARO), (MAO_DIR + 2, 13, 1, 11, CLARO), (MAO_DIR + 5, 15, 1, 9, CLARO)]
    else:
        t = k - BATE
        a = 1 if t < 2 else 0
        corpo, m = titan(tipo, -2, amassa=a), maos(MAOS_NO_MURO, abre=G * a)
        m += poeira(t, MAO_ESQ, MAOS_NO_MURO) + poeira(t, MAO_DIR, MAOS_NO_MURO) + pedrinhas(t)
    return c + corpo + (vapor(k) if k >= 2 else []), (rachaduras_do_muro() if k >= BATE else []) + m


def titan_olha(k, tipo):
    """24 quadros, em laço: o vapor continua; ela pisca e tamborila os dedos na muralha (uma mão de
    cada vez)."""
    olho = "fechado" if k in (16, 17) else "meio"
    m = maos(MAOS_NO_MURO - G if k in (4, 5) else MAOS_NO_MURO, MAOS_NO_MURO - G if k in (10, 11) else MAOS_NO_MURO)
    return ceu(tipo) + glifo(tipo, forte=k < 3) + titan(tipo, -2, olho=olho) + vapor(k), rachaduras_do_muro() + m + pedrinhas(40)


# No código a cena tem três camadas: o que fica atrás da muralha (céu, símbolo, a titã, o vapor),
# a muralha parada (um desenho só, para o quadros.ts não repetir as pedras em todo quadro) e o que
# fica na frente (rachaduras, mãos, poeira, pedrinhas). Para o Figma, as três juntas.
anim("muralha", [muralha()], cena="codigo", grade=PALCO)
for tipo in ("dobro",):
    for nome, fn, n, laco in (("sobe", titan_sobe, 36, False), ("olha", titan_olha, 24, True)):
        camadas = [fn(k, tipo) for k in range(n)]
        anim(f"titan_{nome}_{tipo}", [a + muralha() + f for a, f in camadas], laco=laco, cena="titan", grade=PALCO, codigo=False)
        anim(f"titan_{nome}_{tipo}_atras", [a for a, _ in camadas], laco=laco, cena="codigo", grade=PALCO)
        anim(f"titan_{nome}_{tipo}_frente", [f for _, f in camadas], laco=laco, cena="codigo", grade=PALCO)


SUOR = "#4FA9D9"


def gota(t, x0, y0, lado):
    """Uma gota de suor que pula da cabeça para o lado, num arco, e some (t de 0 a 1)."""
    if t > 0.8: return []
    x = x0 + lado * r(t * 5)
    y = y0 - r(math.sin(math.pi * min(t / 0.8, 1)) * 3) + r(t * 2)
    return [(x, y, 2, 2, SUOR)] if t < 0.3 else [(x, y, 1, 1, SUOR)]


def medo(k, n=24):
    """24 quadros (0,8 s), em laço. Arrepiada (esticada, dura) e tremendo 1 pixel a cada quadro (o tremor
    rápido); os joelhos batem (pernas juntam e abrem a cada 2 quadros); os bracinhos tremem na
    altura do rosto, um sobe quando o outro desce; os olhos (os de sempre) ficam presos na titã, com uma
    olhadinha nervosa para o lado no meio; engole seco (desce 1 linha por 2 quadros); gotas
    de suor pulam da cabeça para os dois lados; riscos de tremor dos lados."""
    vib = k % 2
    a = 0 if k in (16, 17) else -1         # esticada; engole seco nos quadros 17 e 18
    ox, oy = OX + vib, OY
    c = [(ox + 2 - a, oy + a, 16 + 2 * a, 10 - a, AQUA)]
    # os olhos de sempre, olhando para cima (2 x 3), virados para a titã (+1); a olhadinha para o lado (-1)
    olhar = -1 if 10 <= k < 14 else 1
    e, d, y = ox + 6 + olhar, ox + 12 + olhar, oy + a + 1
    c += [(e, y, 2, 3, OLHO), (d, y, 2, 3, OLHO)]
    sobe = (k // 2) % 2
    c += [(ox - a, oy + a + (1 if sobe else 2), 2, 2, PORTA), (ox + 18 + a, oy + a + (2 if sobe else 1), 2, 2, PORTA)]
    pernas = ((5, 10), (13, 10)) if (k // 2) % 2 else ((3, 10), (15, 10))  # os joelhos batendo
    c += [(ox + px, oy + py, 2, 2, AQUA) for px, py in pernas]
    c += gota((k % 12) / 12, ox + 3, oy + a - 1, -1) + gota(((k + 6) % 12) / 12, ox + 16, oy + a - 1, 1)
    lado = [(OX - 3, OY + 3, 1, 2, CLARO), (OX - 4, OY + 7, 1, 2, CLARO)] if k % 4 < 2 else [(OX + 23, OY + 3, 1, 2, CLARO), (OX + 24, OY + 7, 1, 2, CLARO)]
    return c + lado


anim("olhando_cima", [aqua("cima")], cena="titan")
anim("medo", [medo(k) for k in range(24)], laco=True, cena="titan")


# ---------- H3c · "Sua vez!": quem usou empurra a sorteada para a frente (decisão 24) ----------
# Quem usou vem correndo (chute_corre), empurra e fica acenando; a sorteada leva o empurrão, sai
# tropeçando para a frente, freia debaixo do holofote e fica nervosa, olhando para os lados.


def empurra(k):
    """18 quadros: antecipação (vai para trás, amassa), o empurrão (o corpo vai para a frente,
    esticado, a perna de trás estica, olhos de força) e volta comemorando."""
    if k < 4:  # antecipação
        t = ease_io(k / 3)
        return aqua("lado", 4, 4 + r(2 * t), amassa=1 if t > 0.3 else 0, dx=-r(2 * t))
    if k == 4:  # borrão: vai rápido para a frente
        return aqua("fechado", 4, 3, amassa=-1, dx=2, pernas=((2, 10), (14, 10))) + [(OX - 1, OY + 3, 4, 1, CLARO), (OX - 2, OY + 7, 5, 1, CLARO)]
    if k < 10:  # o empurrão: encostado, fazendo força
        c = aqua("fechado", 4, 3, amassa=-1, dx=3, pernas=((1, 10), (14, 10)))
        if k < 7: c += estrela(OX + 22, OY + 1) + faiscas(OX + 23, OY + 3, 2 + k - 5)
        return c
    t = ease_out((k - 10) / 7)
    return aqua("feliz", 1, 1, dx=3 - r(2 * t), dy=-1 if k in (11, 12) else 0)


anim("empurra", [empurra(k) for k in range(18)], cena="empurrao")


def acena(k):
    """16 quadros, em laço: dá tchau para a sorteada (o bracinho da frente sobe e desce)."""
    return aqua("feliz", 4, 1 if (k // 4) % 2 == 0 else 3, dx=1, dy=-1 if k % 8 == 0 else 0)


anim("empurra_acena", [acena(k) for k in range(16)], laco=True, cena="empurrao")


def empurrada(k):
    """24 quadros: leva o empurrão (amassa, "!"), sai tropeçando para a frente (perninhas
    trocando rápido, bracinhos para cima, riscos e poeira atrás), freia e fica de pé, olhando
    para cima (o holofote acende em cima dela)."""
    if k < 2:
        return aqua("cima", 2, 2, amassa=1, dx=1) + exclamacao(-1)
    if k < 14:  # tropeçando
        troca = k % 2
        pernas = ((2, 10), (15, 9)) if troca else ((6, 9), (12, 10))
        c = aqua("lado", 1 if troca else 0, 0 if troca else 1, amassa=-1, dy=-1 if troca else 0, pernas=pernas)
        c += linhas_de_velocidade(OX + 1, (3 + troca, 5 - troca, 2 + troca))
        if k % 4 < 2: c += [(OX - 1, OY + 11, 2, 1, CLARO), (OX - 3, OY + 10, 1, 1, CLARO)]
        return c
    if k < 17:  # freia: os pés na frente, amassa, poeira na frente
        return aqua("lado", 4, 4, amassa=1, pernas=((7, 10), (15, 10))) + [(OX + 20, OY + 11, 2, 1, CLARO), (OX + 22, OY + 10, 1, 1, CLARO)]
    if k < 19:
        return aqua("cima", 2, 2, amassa=-1, dy=-1)
    return aqua("cima")


anim("empurrada", [empurrada(k) for k in range(24)], cena="empurrao")


def nervosa(k, n=24):
    """24 quadros, em laço: debaixo do holofote, olha para um lado e para o outro (os olhos de
    sempre, 2 x 4, indo de -1 a +1), treme 1 pixel a cada 2 quadros, os joelhos juntos, os
    bracinhos baixos, engole seco no fim e solta uma gota de suor."""
    vib = (k // 2) % 2
    a = 1 if k in (20, 21) else 0              # engole seco
    olhar = -1 if k < 8 else 1 if k < 16 else 0
    ox, oy = OX + vib, OY
    c = [(ox + 2 - a, oy + a, 16 + 2 * a, 10 - a, AQUA)]
    e, d, y = ox + 6 + olhar, ox + 12 + olhar, oy + 2 + a
    c += [(e, y, 2, 4, OLHO), (d, y, 2, 4, OLHO)]
    c += [(ox - a, oy + 6, 2, 2, PORTA), (ox + 18 + a, oy + 6, 2, 2, PORTA)]
    c += [(ox + 6, oy + 10, 2, 2, AQUA), (ox + 12, oy + 10, 2, 2, AQUA)]
    return c + gota((k % 24) / 16, ox + 16, oy - 1, 1)


anim("nervosa", [nervosa(k) for k in range(24)], laco=True, cena="empurrao")

HOLOFOTE = ("#FFF4CC", "#FFE38A")
CENTRO_DO_HOLOFOTE = 120     # a coluna do palco onde a sorteada para


def holofote_aceso():
    """O cone de luz do alto até o chão (degraus de 3 linhas, para ficar pixel) e a poça no chão."""
    out = []
    for y in range(0, CHAO_PALCO, 3):
        meia = 4 + r(y * 16 / CHAO_PALCO)
        out.append((CENTRO_DO_HOLOFOTE - meia, y, 2 * meia, 3, HOLOFOTE[0]))
    for i, meia in enumerate((14, 20, 22, 20)):
        out.append((CENTRO_DO_HOLOFOTE - meia, CHAO_PALCO - 2 + i, 2 * meia, 1, HOLOFOTE[1]))
    return out


# acende piscando (como lâmpada de palco) e fica aceso
anim("holofote", [holofote_aceso() if k in (2, 4, 5) or k >= 7 else [] for k in range(9)], cena="empurrao", grade=PALCO)


# ---------- C9 · a final disputada: a cutscene antes do pódio (decisão 31) ----------
# Só toca quando o 1º e o 2º terminam com até 1000 pontos de diferença; em tela cheia, e depois o pódio.
# Fluida (autor, 2026-12-04: "quero 30 quadros por segundo pra ficar fluido tipo o da festa"): o desenho
# muda a cada 1/30 s, sem ficar parado. Seis camadas do palco inteiro (183 x 63, pixel 7), de trás para
# a frente: o clarão do soco, o ar (vento, poeira, o grão do filme), as cópias que o 2º deixa, o 2º, o 1º
# e as faixas pretas da câmera lenta. Cada Aqua tem camadas só dela, porque a cor (#5ED3DB) vira a cor
# de cada aluno. Os cortes para perto já vêm com o pixel dobrado (como o zoom do palco). Os quadros-chave
# K1 a K8 estão no Figma ("ADR-0040 · Cutscene da final disputada"); a faixa quadro a quadro, na CENAS.

F_ESCURO, F_CHAO, F_BRILHO, F_CINZA = "#1D1D1F", "#3A3A3C", "#2C2C2E", "#48484A"
F_BRANCO, F_CLARO, F_PRETO, F_LUZ = "#FFFFFF", "#F7F7FA", "#000000", "#FFF4CC"
F_TOPO = CHAO_PALCO - 22   # o topo da grade 30 x 24 de uma Aqua no palco (o chão da grade em cima do chão)
F_APAGADAS = (0.25, 0.4, 0.55)  # as cópias que o 2º deixa para trás, da mais velha para a mais nova
F_INTERROGA = [".XXX.", "X...X", "....X", "...X.", "..X..", ".....", "..X.."]
F_DURACAO = {"longe": 60, "perto2": 45, "perto1": 45, "quadros": 120, "lento": 60, "soco": 30, "voa": 45}


def misturar(c, fundo, f):
    a = [int(c[i:i + 2], 16) for i in (1, 3, 5)]
    b = [int(fundo[i:i + 2], 16) for i in (1, 3, 5)]
    return "#%02X%02X%02X" % tuple(r(x * f + y * (1 - f)) for x, y in zip(a, b))


def no_palco(cel, ax, espelho=False, dy=0, troca=None):
    """A grade 30 x 24 de uma Aqua no palco, na coluna ax (espelhada: olhando para a esquerda)."""
    out = []
    for x, y, w, h, c in cel:
        if espelho: x = 30 - x - w
        out.append((ax + x, F_TOPO + y + dy, w, h, troca(c) if troca else c))
    return out


def silhueta(cor, olho=None):
    return lambda c: olho if olho and c == OLHO else cor


def apagar(f):
    return lambda c: misturar(c, F_ESCURO, f)


def zoom(cel, cx, cy=58):
    """O corte para perto: o pixel da cena dobra em volta de (cx, cy) e cx vai para o meio do palco.
    x pode ser quebrado (meia célula): aí a Aqua anda uma célula do palco por vez, mais suave."""
    return [(r((x - cx) * 2 + 183 / 2), r((y - cy) * 2 + cy), w * 2, h * 2, c) for x, y, w, h, c in cel]


def glifo(linhas, x0, y0, cor):
    return [(x0 + i, y0 + j, 1, 1, cor) for j, l in enumerate(linhas) for i, ch in enumerate(l) if ch == "X"]


def moldura(ax, cor=F_CLARO, furo=F_ESCURO, roda=0):
    """A moldura de filme em volta de uma pose congelada: borda dupla e os furinhos em cima e embaixo.
    roda: os furinhos andam (o filme correndo)."""
    x0, y0, w, h = ax + 2, F_TOPO + 4, 26, 19
    c = [(x0, y0, w, 2, cor), (x0, y0 + h - 2, w, 2, cor), (x0, y0, 1, h, cor), (x0 + w - 1, y0, 1, h, cor)]
    for i in range(2 + roda % 3, w - 2, 3):
        c += [(x0 + i, y0, 1, 1, furo), (x0 + i, y0 + h - 1, 1, 1, furo)]
    return c


def corre_pose(k):
    """A corrida congelada (o 2º não anda: pula de pose em pose)."""
    a = 2 * math.pi * k / 6
    pe = lambda base, fase: (base + r(2.5 * math.cos(a + fase)), 9 if math.sin(a + fase) > 0.3 else 10)
    dy = -1 if abs(math.cos(a)) < 0.6 else 0
    return aqua("lado", 3, 5, amassa=-1 if dy else 0, dx=1, dy=dy, pernas=(pe(5, 0), pe(13, math.pi)))


def investida():
    """A última pose: o corpo para a frente e o bracinho já esticado para o soco."""
    return aqua("festa", 3, None, dx=1, dy=-1, pernas=((3, 10), (16, 9))) + [(OX + 20, OY + 3, 3, 2, PORTA)]


def respira(k, fase=0, n=48):
    """Respira devagar: amassa um pouco por 10 quadros a cada n."""
    return 1 if (k + fase) % n < 10 else 0


def particulas(k, sementes, caixa, cor, tam=1):
    """Pontinhos que andam devagar (vx, vy em células por quadro) e dão a volta na caixa (x0, y0, x1, y1).
    Velocidades diferentes: a cada quadro pelo menos um anda."""
    x0, y0, x1, y1 = caixa
    out = []
    for sx, sy, vx, vy in sementes:
        x = x0 + int(sx + vx * k) % (x1 - x0)
        y = y0 + int(sy + vy * k) % (y1 - y0)
        out.append((x, y, tam, tam, cor))
    return out


anim("final_vazio", [[]], cena="final", grade=PALCO)


# --- 0–2 s · escuro: os dois de longe, só a silhueta, respirando; o "?" (os pontos escondidos) cai do alto
# e quica em 0,4 s; o vento passa no fundo e a poeira anda no chão
QUEDA_DO_INTERROGA = [-8, -6, -3, 0, -2, -3, -2, 0, -1, 0]


def longe(ax, espelho, k, fase):
    c = no_palco(aqua("lado", amassa=respira(k, fase, 40)), ax, espelho, troca=silhueta(F_CINZA))
    q = k - 12
    if q >= 0:
        c += glifo(F_INTERROGA, ax + 13, 36 + (QUEDA_DO_INTERROGA[q] if q < len(QUEDA_DO_INTERROGA) else 0), F_BRANCO)
    return c


VENTO = [(0, 10, 12, 3.0), (60, 18, 8, 2.5), (120, 26, 14, 3.5), (30, 31, 9, 2.0), (150, 50, 10, 3.0)]


def vento(k, cor=F_BRILHO):
    """Riscos de vento passando para a esquerda, cada um numa velocidade."""
    return [(183 - int(x + v * k) % 205, y, w, 1, cor) for x, y, w, v in VENTO]


anim("final_b_longe", [longe(22, False, k, 0) for k in range(F_DURACAO["longe"])], cena="final", grade=PALCO)
anim("final_a_longe", [longe(131, True, k, 20) for k in range(F_DURACAO["longe"])], cena="final", grade=PALCO)
anim("final_ar_longe", [vento(k) + particulas(k, [(5, 0, 0.5, 0), (70, 1, 0.33, 0), (140, 0, 0.6, 0), (100, 1, 0.25, 0)], (0, 55, 183, 57), F_CHAO)
                        for k in range(F_DURACAO["longe"])], cena="final", grade=PALCO)

# --- 2–3,5 s · corte no 2º: agachado em guarda, tremendo a cada quadro e gingando; os risquinhos da
# cor dele sobem sem parar (laço de 24 quadros)
F_RISCOS = [(42, 41, 3), (68, 39, 4), (45, 34, 2), (66, 33, 2), (55, 31, 2), (71, 45, 3), (39, 46, 2)]


def b_perto(k):
    ginga = -1 if math.sin(2 * math.pi * k / 24) > 0.3 else 0
    cena = [(0, CHAO_PALCO, 183, 1, F_CHAO), (40, CHAO_PALCO - 1, 30, 1, F_BRILHO)]
    for i, (x, y, h) in enumerate(F_RISCOS):  # sobem uma célula por quadro e voltam para baixo
        cena.append((x, y - (k + 3 * i) % 8, 1, h, misturar(AQUA, F_ESCURO, 0.55)))
    cena += no_palco(aqua("lado", 2, 2, amassa=1, dx=k % 2, dy=ginga, pernas=((3, 10), (15, 10))), 40)
    return zoom(cena, 55)


anim("final_b_perto", [b_perto(k) for k in range(24)], laco=True, cena="final", grade=PALCO)

# --- 3,5–5 s · corte no 1º: parado, olhos fechados, bracinhos soltos, respirando uma vez; a poeira
# flutua devagar e uma brisa passa atrás. A calma: o corpo quase não mexe, o ar sim.


def a_perto(k):
    cena = [(0, CHAO_PALCO, 183, 1, F_CHAO), (113, CHAO_PALCO - 1, 30, 1, F_BRILHO)]
    cena += no_palco(aqua("fechado", 5, 5, amassa=1 if 18 <= k < 30 else 0), 113, True)
    return zoom(cena, 128)


def ar_perto1(k):
    brisa = [(183 + 20 - int(x + 4 * k) % 230, y, w, 2, F_BRILHO) for x, y, w in [(0, 20, 24), (90, 34, 16), (170, 12, 30)]]
    poeira = particulas(k, [(10, 30, 0.5, -0.25), (60, 10, 0.25, -0.5), (100, 40, -0.5, -0.33), (150, 20, 0.33, -0.25), (30, 5, -0.25, -0.5), (130, 48, 0.5, -0.5)],
                        (0, 0, 183, 54), F_CINZA, 2)
    return brisa + poeira


anim("final_a_perto", [a_perto(k) for k in range(F_DURACAO["perto1"])], cena="final", grade=PALCO)
anim("final_ar_perto1", [ar_perto1(k) for k in range(F_DURACAO["perto1"])], cena="final", grade=PALCO)

# --- 5–9 s · o 2º avança em quadros congelados. Cada pose nova pisca branca por 2 quadros (o "flash" do
# quadro de filme) e um risco liga à pose de antes e vai apagando; as de trás ficam como cópias, cada vez
# mais apagadas. O filme corre: os furinhos da moldura andam e o grão (riscos e pontinhos) pisca a cada
# quadro. O 1º espera, de olhos fechados, respirando.
F_POSES = [(0, 4, lambda: corre_pose(0)), (36, 34, lambda: corre_pose(2)), (66, 64, lambda: corre_pose(4)), (90, 94, investida)]


def pose_atual(k):
    return max(i for i, (q, _, _) in enumerate(F_POSES) if q <= k)


def copias(k):
    atual, c = pose_atual(k), []
    for i in range(atual):  # quanto mais velha, mais apagada
        f = F_APAGADAS[len(F_APAGADAS) - (atual - i)]
        q, ax, pose = F_POSES[i]
        c += moldura(ax, misturar(F_CLARO, F_ESCURO, f)) + no_palco(pose(), ax, troca=apagar(f))
    return c


def b_quadros(k):
    atual = pose_atual(k)
    q, ax, pose = F_POSES[atual]
    if k - q < 2:  # o flash
        return moldura(ax, F_BRANCO, F_BRANCO) + no_palco(pose(), ax, troca=silhueta(F_BRANCO))
    c = []
    if atual and k - q < 8:  # o risco que liga à pose de antes, apagando
        antes = F_POSES[atual - 1][1]
        cor = (F_CLARO, F_CINZA, F_CINZA, F_BRILHO, F_BRILHO, F_BRILHO)[k - q - 2]
        c += [(antes + 28, F_TOPO + 12, ax - antes - 26, 1, cor), (antes + 28, F_TOPO + 16, ax - antes - 26, 1, cor)]
    # o filme treme na janela do projetor (gate weave): a moldura e a pose pulam 1 célula de vez em quando
    treme = random.Random(9000 + k).choice((0, 0, -1, 1))
    return c + [(x, y + treme, w, h, cor) for x, y, w, h, cor in moldura(ax, roda=k // 2) + no_palco(pose(), ax)]


def grao(k):
    """O grão do filme: dois riscos e três pontinhos em lugares novos a cada quadro."""
    rnd = random.Random(7000 + k)
    c = [(rnd.randrange(183), rnd.randrange(2, 40), 1, rnd.randrange(4, 12), F_CHAO) for _ in range(2)]
    return c + [(rnd.randrange(183), rnd.randrange(56), 1, 1, F_CINZA) for _ in range(3)]


anim("final_copias", [copias(k) for k in range(F_DURACAO["quadros"])], cena="final", grade=PALCO)
anim("final_b_quadros", [b_quadros(k) for k in range(F_DURACAO["quadros"])], cena="final", grade=PALCO)
anim("final_ar_quadros", [grao(k) for k in range(F_DURACAO["quadros"])], cena="final", grade=PALCO)
anim("final_a_espera", [no_palco(aqua("fechado", 5, 5, amassa=respira(k, 6)), 142, True) for k in range(F_DURACAO["quadros"])], cena="final", grade=PALCO)

# --- 9–11 s · câmera lenta (faixas pretas, perto): o 2º no ar, chegando devagar (uma célula do palco por
# vez), as perninhas se mexendo devagar e os riscos ficando para trás; a poeira quase parada no ar. Em
# 10,3 s o 1º abre os olhos e o brilho acende, cresce e some.
LENTO, ABRE = F_DURACAO["lento"], 39
F_BRILHO_NO_OLHO = {0: "ponto", 1: "mais", 2: "grande", 3: "grande", 4: "grande", 5: "mais", 6: "mais", 7: "mais", 8: "mais", 9: "mais", 10: "mais", 11: "mais",
                    12: "ponto", 13: "ponto", 14: "ponto"}


def b_lento(k):
    ax = 79 + 4.5 * ease_io(k / (LENTO - 1))
    passo = (k // 10) % 2
    riscos = [(OX - 4 - (k // 3) % 3, OY + 2, 4, 1, F_CINZA), (OX - 5 - (k // 3 + 1) % 3, OY + 6, 5, 1, F_CINZA)]
    pernas = ((3, 9), (16, 9)) if passo == 0 else ((4, 10), (15, 9))
    cena = no_palco(aqua("festa", 3, None, dx=1, pernas=pernas) + [(OX + 20, OY + 3, 3, 2, PORTA)] + riscos, ax, dy=-3)
    return zoom(cena, 107)


def a_lento(k):
    cena = no_palco(aqua("fechado" if k < ABRE else "normal", 4, 4), 106, True)
    x, y = 117, F_TOPO + OY - 2
    b = F_BRILHO_NO_OLHO.get(k - ABRE)
    if b == "ponto": cena.append((x, y, 1, 1, F_BRANCO))
    elif b == "mais": cena += [(x, y - 1, 1, 3, F_BRANCO), (x - 1, y, 3, 1, F_BRANCO)]
    elif b == "grande": cena += [(x, y - 2, 1, 5, F_BRANCO), (x - 2, y, 5, 1, F_BRANCO), (x - 1, y - 1, 3, 3, F_BRANCO)]
    return zoom(cena, 107)


def faixas(k):
    h = (1, 2, 4, 5, 6, 7)[min(k, 5)]
    return [(0, 0, 183, h, F_PRETO), (0, 63 - h, 183, h, F_PRETO)]


def ar_lento(k):
    # devagar, mas dois deles andam meia célula por quadro, um nos quadros pares e o outro nos ímpares
    return particulas(k, [(20, 15, 0.25, 0.1), (60.5, 40, -0.5, 0), (150, 25.5, 0, 0.5), (175, 45, -0.25, 0.1), (100, 10, 0.2, -0.15), (40, 30, -0.15, 0.2), (130, 50, 0.1, -0.2)],
                      (0, 7, 183, 56), F_CINZA, 2)


anim("final_b_lento", [b_lento(k) for k in range(LENTO)], cena="final", grade=PALCO)
anim("final_a_lento", [a_lento(k) for k in range(LENTO)], cena="final", grade=PALCO)
anim("final_ar_lento", [ar_lento(k) for k in range(LENTO)], cena="final", grade=PALCO)
anim("final_faixas", [faixas(k) for k in range(6)], cena="final", grade=PALCO)

# --- 11–12 s · o soco: 3 quadros de impacto (tela branca, os dois em preto, os riscos crescendo a partir
# do soco); depois a cor volta: quem levou vai para trás balançando, amassada, com estrelinhas; o 1º
# segura o braço esticado e depois recolhe; a estrela e as faíscas do soco abrem. A tela treme (o palco).
IMPACTO = 3


def riscos_do_impacto(k):
    c = []
    for ang in range(0, 360, 30):
        a = math.radians(ang + 15)
        for d in range(10, 14 + 4 * k, 2):
            c.append((r(97 + d * math.cos(a)), r(48 + d * 0.6 * math.sin(a)), 1, 1, F_ESCURO))
    return c


def clarao(k):
    return [(0, 0, 183, 63, F_BRANCO)] + zoom(riscos_do_impacto(k), 101) if k < IMPACTO else []


def b_soco(k):
    if k < IMPACTO:
        return zoom(no_palco(aqua("xis", 1, 7, amassa=2, dx=2), 74, dy=-2, troca=silhueta(F_ESCURO, F_BRANCO)), 101)
    t = ease_out(min(1, (k - IMPACTO) / 12))
    amassa = (2 if (k // 2) % 2 == 0 else 1) if k < 20 else 1
    cena = [(0, CHAO_PALCO, 183, 1, F_CHAO)] + no_palco(aqua("xis", 1, 7, amassa=amassa, dx=2), 74 - 5 * t, dy=-2 + r(2 * t))
    if k >= 8:
        atras, frente = estrelas_girando(k, 12, 74 - 5 * t + 15, F_TOPO + OY - 3, rx=5, ry=1, quantas=2)
        cena = atras + cena + frente
    return zoom(cena, 101)


def a_soco(k):
    if k < IMPACTO:
        return zoom(no_palco(aqua("festa", 2, None, dx=1) + [(OX + 20, OY + 3, 4, 2, PORTA)], 102, True, troca=silhueta(F_ESCURO, F_BRANCO)), 101)
    braco = 4 if k < 15 else max(0, 4 - (k - 14))
    corpo = aqua("normal", 2, None if braco else 4, dx=1 if k < 18 else 0) + ([(OX + 20, OY + 3, braco, 2, PORTA)] if braco else [])
    cena = no_palco(corpo, 102, True)
    s = k - IMPACTO
    if s < 10:  # a estrela do soco girando e as faíscas abrindo
        cena += estrelona(97, F_TOPO + OY + 1) if s % 2 == 0 else estrela(98, F_TOPO + OY + 2)
        cena += faiscas(99, F_TOPO + OY + 3, 3 + s)
    return zoom(cena, 101)


anim("final_clarao", [clarao(k) for k in range(IMPACTO + 1)], cena="final", grade=PALCO)
anim("final_b_soco", [b_soco(k) for k in range(F_DURACAO["soco"])], cena="final", grade=PALCO)
anim("final_a_soco", [a_soco(k) for k in range(F_DURACAO["soco"])], cena="final", grade=PALCO)

# --- 12–13,5 s · de longe: o 2º voa de lado (sem girar, se debatendo), passa pelo alto e cai lá atrás
# (o tombo em 13,33 s, com poeira); os pedaços das molduras caem; o 1º termina o soco, recolhe o braço
# e dá um passo
VOA, NO_ALTO, NO_CHAO = F_DURACAO["voa"], 20, 40
F_PEDACOS = [(92, 36, 2, 1), (96, 40, 3, 1), (104, 38, 1, 2), (100, 44, 1, 3), (90, 47, 1, 2), (98, 50, 3, 1)]
F_RASTRO = [(78, 24), (62, 26), (70, 30), (85, 33), (66, 38)]


def b_voa(k):
    c = []
    for i, (x, y, w, h) in enumerate(F_PEDACOS):  # caem girando devagar; somem no chão
        yy = y + r((k - NO_ALTO) * 0.5 + (i % 2) * 0.5)  # metade cai nos quadros pares, metade nos ímpares
        xx = x + r((k - NO_ALTO) * (0.2 if i % 2 else -0.2))
        if (k // 3 + i) % 2: w, h = h, w
        if yy + h <= CHAO_PALCO: c.append((xx, yy, w, h, misturar(F_CLARO, F_ESCURO, 0.6)))
    if k < NO_ALTO:
        t = ease_out(k / NO_ALTO)
        ax, dy = r(88 + (30 - 88) * t), r(-4 - 10 * t)
    elif k < NO_CHAO:
        t = ease_in((k - NO_ALTO) / (NO_CHAO - NO_ALTO))
        ax, dy = r(30 - 10 * t), r(-14 + 14 * t)
    else:
        assentou = k - NO_CHAO
        poeira = [(16 - assentou, CHAO_PALCO - 1 - assentou // 2, 2, 1, F_CINZA), (42 + assentou, CHAO_PALCO - 1 - assentou // 2, 2, 1, F_CINZA)]
        return c + poeira + no_palco(aqua("xis", 8, 8, amassa=2, dy=1, dx=-2) if assentou < 2 else aqua("xis", 7, 7, amassa=1, dx=-2), 20)
    if 12 <= k <= 24:  # o rastro, atrás de quem voa
        c += [(x + ax - 30, y, 6, 1, F_CINZA) for x, y in F_RASTRO]
    bate = k % 6 < 3
    voa = girar(aqua("xis", 1 if bate else 3, 7 if bate else 5, pernas=((3, 10), (15, 9)) if bate else ((5, 9), (13, 10))), 3)
    return c + no_palco(voa, ax, True, dy=dy)


def a_fim_soco(k):
    if k <= 20: return no_palco(aqua("lado", 2, None, dx=1) + [(OX + 20, OY + 3, 3, 2, PORTA)], 118, True)
    if k <= 26: return no_palco(aqua("lado", 4, 4), 118, True)
    if k <= 30: return no_palco(aqua("normal", 4, 4), 119 if k <= 28 else 120, True)
    return no_palco(aqua("normal", 4, 4, amassa=respira(k, 0, 30)), 120, True)


anim("final_b_voa", [b_voa(k) for k in range(VOA)], cena="final", grade=PALCO)
anim("final_a_fim_soco", [a_fim_soco(k) for k in range(VOA)], cena="final", grade=PALCO)

# --- 13,5 s em diante · o fim: o 2º caído e tonto (as estrelinhas giram, em laço, até a cena acabar);
# a luz acende em cima do 1º piscando, como a do holofote, e depois caem brilhinhos dentro dela, em laço


def b_tonta(k, n=24):
    """Duas estrelinhas girando em cima da cabeça; começam onde estão no quadro-chave K8 (-30°)."""
    c = []
    for j in range(2):
        a = 2 * math.pi * (k / n + j / 2) - math.pi / 6
        c += estrela(35 + r(5.774 * math.cos(a)) - 1, F_TOPO + OY - 2 + r(math.sin(a)) - 1)
    return no_palco(aqua("xis", 7, 7, amassa=1, dx=-2), 20) + c


def luz_do_vencedor():
    return [(118, 0, 34, CHAO_PALCO - 1, F_BRILHO), (114, CHAO_PALCO - 1, 42, 1, F_CINZA)]


def a_brilho(k, n=30):
    """Os brilhinhos caindo dentro da luz (uma célula por quadro) e o 1º respirando, feliz."""
    pontos = [(121, 0), (147, 10), (133, 22), (126, 35), (141, 44), (137, 4)]
    brilho = [(x, (y + k * 2) % 54, 1, 1, F_LUZ) for x, y in pontos]
    return luz_do_vencedor() + brilho + no_palco(aqua("feliz", 4, 4, amassa=1 if 10 <= k < 20 else 0), 120, True)


anim("final_b_tonta", [b_tonta(k) for k in range(24)], laco=True, cena="final", grade=PALCO)
anim("final_a_vence", [(luz_do_vencedor() if k in (2, 4, 5) or k >= 7 else []) + no_palco(aqua("feliz", 4, 4), 120, True) for k in range(9)],
     cena="final", grade=PALCO)
anim("final_a_brilho", [a_brilho(k) for k in range(27)], laco=True, cena="final", grade=PALCO)


# ---------- saída ----------

def unicos(quadros):
    """Desenhos sem repetir e a sequência (qual desenho em cada 1/30 s)."""
    desenhos, seq, vistos = [], [], {}
    for q in quadros:
        chave = tuple(q)
        if chave not in vistos:
            vistos[chave] = len(desenhos)
            desenhos.append(q)
        seq.append(vistos[chave])
    return desenhos, seq


def ts():
    linhas = [
        "// Gerado por web/scripts/animar-aqua-quiz.py. Não edite à mão: mude o script e rode de novo.",
        "// As animações da Aqua nas cenas do quiz (ADR-0040), a 30 quadros por segundo, na grade 30 x 24",
        "// de aqua-animada.tsx. A cor da Aqua (#5ED3DB) vira a cor de cada aluno na hora de desenhar, e o topo",
        "// da Aqua vista de cima (#A6E6EB, no buraco) vira a cor do aluno mais clara.",
        "",
        'import type { Celula } from "@/components/mascote";',
        "",
        "/** Quadros por segundo de todas as animações. */",
        f"export const FPS = {FPS};",
        "",
        "/** O buraco (C3): onde cada Aqua fica no piso, em células do palco (canto de cima à esquerda do corpo, 16 de largura). */",
        f"export const LUGARES_DO_BURACO = {json.dumps(B_LUGARES)} as const;",
        "",
        "/** A final disputada (C9): as cópias apagadas do 2º. Cada cor é a Aqua (#5ED3DB) misturada com o fundo escuro",
        "    (#1D1D1F) nessa fração; na hora de desenhar, vira a cor do aluno misturada do mesmo jeito. */",
        f"export const APAGADAS: Record<string, number> = {json.dumps({misturar(AQUA, F_ESCURO, f): f for f in F_APAGADAS})};",
        "",
        f"export type Animacao = {' | '.join(json.dumps(k) for k, a in A.items() if a['codigo'])};",
        "",
        "/** desenhos: cada desenho diferente; sequencia: qual desenho em cada 1/30 s; laco: repete. */",
        "export const ANIMACOES: Record<Animacao, { laco: boolean; sequencia: number[]; desenhos: Celula[][] }> = {",
    ]
    for nome, a in A.items():
        if not a["codigo"]: continue
        desenhos, seq = unicos(a["quadros"])
        linhas.append(f"  {nome}: {{")
        linhas.append(f"    laco: {'true' if a['laco'] else 'false'},")
        linhas.append(f"    sequencia: [{', '.join(map(str, seq))}],")
        linhas.append("    desenhos: [")
        for d in desenhos:
            linhas.append("      [" + ", ".join(f'[{x}, {y}, {w}, {h}, "{c}"]' for x, y, w, h, c in d) + "],")
        linhas.append("    ],")
        linhas.append("  },")
    linhas.append("};")
    return "\n".join(linhas) + "\n"


def tira(cena, u=4, por_linha=16, so=None):
    """A tira de quadros de uma cena para o Figma: cada animação numa fileira, um quadro a cada 1/30 s.
    so: só estas animações (a titã desenha o palco inteiro e a tira dela sai grande)."""
    nomes = [n for n, a in A.items() if cena in a["cena"].split(" · ") and (so is None or n in so)]
    gap, rot = 10, 22
    u0, pl0 = u, por_linha

    def medidas(n):  # o palco inteiro (titã) sai menor e com menos quadros por fileira
        cols, rows = A[n]["grade"]
        uu, pl = (u0, pl0) if cols == 30 else (2, 5)
        return cols, rows, uu, pl, cols * uu, rows * uu

    blocos = []
    y, largura = 0, 0
    for n in nomes:
        qs = A[n]["quadros"]
        cols, rows, uu, pl, lw, lh = medidas(n)
        linhas = math.ceil(len(qs) / pl)
        blocos.append((n, y, qs))
        y += rot + linhas * (lh + 22) + 18
        largura = max(largura, pl * (lw + gap))
    partes = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{largura}" height="{y}" viewBox="0 0 {largura} {y}" shape-rendering="crispEdges">']
    for n, y0, qs in blocos:
        cols, rows, u, por_linha, lw, lh = medidas(n)
        chao = 22 if cols == 30 else CHAO_PALCO
        laco = " (em laço)" if A[n]["laco"] else ""
        partes.append(f'<text x="0" y="{y0 + 16}" font-family="Inter" font-weight="700" font-size="16" fill="#1D1D1F">{n}{laco} · {len(qs)} quadros = {len(qs) / FPS:.2f} s</text>')
        for i, q in enumerate(qs):
            gx = (i % por_linha) * (lw + gap)
            gy = y0 + rot + (i // por_linha) * (lh + 22)
            partes.append(f'<rect x="{gx}" y="{gy}" width="{lw}" height="{lh}" rx="6" fill="#F7F7FA"/>')
            partes.append(f'<rect x="{gx}" y="{gy + chao * u}" width="{lw}" height="{u}" fill="#C7C7CC"/>')
            if n == "akuma_golpe":
                partes.append(f'<rect x="{gx}" y="{gy}" width="{lw}" height="{lh}" rx="6" fill="#1D1D1F"/>')
            if n in ("anda", "escorrega"):
                partes.append(f'<rect x="{gx + 21 * u}" y="{gy + 21 * u}" width="{7 * u}" height="{u}" fill="{POCA}"/><rect x="{gx + 22 * u}" y="{gy + 20 * u}" width="{5 * u}" height="{u}" fill="{POCA}"/>')
            for x, yy, w, h, c in q:  # recorta no quadro (o que sai da grade não aparece na tira)
                a0, b0, a1, b1 = max(x, 0), max(yy, 0), min(x + w, cols), min(yy + h, rows)
                if a1 > a0 and b1 > b0:
                    partes.append(f'<rect x="{gx + a0 * u}" y="{gy + b0 * u}" width="{(a1 - a0) * u}" height="{(b1 - b0) * u}" fill="{c}"/>')
            partes.append(f'<text x="{gx + 4}" y="{gy + lh + 15}" font-family="Inter" font-size="12" fill="#86868B">{i + 1}</text>')
    partes.append('</svg>')
    return "".join(partes)


CENAS = ["todas", "chute", "festa", "buraco", "escorregar", "samurai", "empate", "akuma", "titan", "empurrao", "final"]

if __name__ == "__main__":
    destino = sys.argv[1]
    if destino.endswith(".ts"):
        open(destino, "w", encoding="utf-8", newline="\n").write(ts())
        for n, a in A.items():
            if not a["codigo"]: continue
            d, s = unicos(a["quadros"])
            print(f"{n}: {len(s)} quadros, {len(d)} desenhos")
    else:
        saida = {c: tira(c) for c in CENAS}
        json.dump(saida, open(destino, "w", encoding="utf-8"), ensure_ascii=False)
        if len(sys.argv) > 2:  # uma página para ver as tiras no navegador
            html = "".join(f"<h2>{c}</h2>{s}" for c, s in saida.items())
            open(sys.argv[2], "w", encoding="utf-8").write(f"<!doctype html><meta charset=utf-8><body style='font-family:sans-serif'>{html}</body>")
        for c, s in saida.items():
            print(c, len(s))
