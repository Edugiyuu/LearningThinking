# As animações da Aqua nas cenas do quiz (ADR-0040), quadro a quadro, a 30 quadros por segundo.
# Usa as poses de gerar-quadros-aqua-quiz.py (mesma grade 30 x 24, mesmo corpo) e desenha os
# quadros do meio: antecipação, amassa e estica, ease (a distância entre um quadro e outro muda),
# partículas (confete, Z, estrelinhas girando) e borrão de movimento (smear) nos golpes rápidos.
#
# Uso: python web/scripts/animar-aqua-quiz.py web/components/quiz/cenas/quadros.ts   (o código)
#      python web/scripts/animar-aqua-quiz.py saida.json                              (as tiras para o Figma)
import importlib.util, json, math, os, sys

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


def rachaduras(alcance):
    """O chão racha do meio para fora (alcance em colunas, a partir da coluna 15)."""
    zigue = [(15, 22), (14, 23), (16, 23), (13, 22), (17, 22), (12, 23), (18, 23), (11, 22), (19, 22), (10, 23), (20, 22), (9, 23),
             (21, 23), (8, 22), (22, 22), (7, 23), (23, 23), (6, 22), (24, 22), (5, 23), (25, 23), (4, 22), (26, 22), (3, 23), (27, 23), (2, 22), (28, 22)]
    return p.pts([(x, y) for x, y in zigue if abs(x - 15) <= alcance], PRETO)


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


def anim(nome, quadros, laco=False, cena=""):
    A[nome] = {"quadros": quadros, "laco": laco, "cena": cena}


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


anim("susto", [susto(k) for k in range(12)], cena="chute · samurai · akuma")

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


anim("chute_corre", [correndo(k) for k in range(6)], laco=True, cena="chute")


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

# ---------- C3 · buraco ----------


def racha(k):
    # o chão racha do meio para fora; ela olha para baixo, treme, e depois olha para quem assiste
    olho = "baixo" if k < 12 else "cima"
    tremendo = 1 if 2 <= k < 10 and k % 2 else 0
    c = aqua(olho, 5 if k >= 12 else 4, 5 if k >= 12 else 4, amassa=1 if 4 <= k < 12 else 0, dx=tremendo)
    return rachaduras(r(ease_out(min(1, k / 12)) * 13)) + c


anim("buraco_racha", [racha(k) for k in range(18)], cena="buraco")


def cai(k):
    # o chão some: um instante parada no ar (de desenho animado), estica e cai acelerando no buraco;
    # no fim só os bracinhos ficam para fora, acenando
    BORDA = 20  # a linha de cima do buraco, na grade do quadro
    if k < 4: return aqua("cima" if k != 2 else "baixo", 4, 4, pernas=())
    if k < 6: return aqua("cima", -1, -1, amassa=-1, pernas=())
    t = min(1, (k - 6) / 10)
    dy = r(ease_in(t) * 11)
    corpo = aqua("cima", -3, -3, amassa=-1 if t < 1 else 0, dy=dy, pernas=())
    if t >= 1:  # tchau: os bracinhos sobem e descem
        sobe = 1 if (k // 4) % 2 else 0
        corpo = aqua("cima", -3 - sobe, -3 + sobe - 1, dy=11, pernas=())
    return cortar(corpo, BORDA)


anim("buraco_cai", [cai(k) for k in range(16)], cena="buraco")
anim("buraco_tchau", [cai(16 + k) for k in range(8)], laco=True, cena="buraco")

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
        "// de aqua-animada.tsx. A cor da Aqua (#5ED3DB) vira a cor de cada aluno na hora de desenhar.",
        "",
        'import type { Celula } from "@/components/mascote";',
        "",
        "/** Quadros por segundo de todas as animações. */",
        f"export const FPS = {FPS};",
        "",
        f"export type Animacao = {' | '.join(json.dumps(k) for k in A)};",
        "",
        "/** desenhos: cada desenho diferente; sequencia: qual desenho em cada 1/30 s; laco: repete. */",
        "export const ANIMACOES: Record<Animacao, { laco: boolean; sequencia: number[]; desenhos: Celula[][] }> = {",
    ]
    for nome, a in A.items():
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


def tira(cena, u=4, por_linha=16):
    """A tira de quadros de uma cena para o Figma: cada animação numa fileira, um quadro a cada 1/30 s."""
    nomes = [n for n, a in A.items() if cena in a["cena"].split(" · ")]
    lw, lh, gap, rot, topo = 30 * u, 24 * u, 10, 22, 0
    blocos = []
    y = 0
    for n in nomes:
        qs = A[n]["quadros"]
        linhas = math.ceil(len(qs) / por_linha)
        blocos.append((n, y, qs))
        y += rot + linhas * (lh + 22) + 18
    largura = por_linha * (lw + gap)
    partes = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{largura}" height="{y}" viewBox="0 0 {largura} {y}" shape-rendering="crispEdges">']
    for n, y0, qs in blocos:
        laco = " (em laço)" if A[n]["laco"] else ""
        partes.append(f'<text x="0" y="{y0 + 16}" font-family="Inter" font-weight="700" font-size="16" fill="#1D1D1F">{n}{laco} · {len(qs)} quadros = {len(qs) / FPS:.2f} s</text>')
        for i, q in enumerate(qs):
            gx = (i % por_linha) * (lw + gap)
            gy = y0 + rot + (i // por_linha) * (lh + 22)
            partes.append(f'<rect x="{gx}" y="{gy}" width="{lw}" height="{lh}" rx="6" fill="#F7F7FA"/>')
            partes.append(f'<rect x="{gx}" y="{gy + 22 * u}" width="{lw}" height="{u}" fill="#C7C7CC"/>')
            if n == "akuma_golpe":
                partes.append(f'<rect x="{gx}" y="{gy}" width="{lw}" height="{lh}" rx="6" fill="#1D1D1F"/>')
            if "buraco_cai" in n or "buraco_tchau" in n:
                partes.append(f'<rect x="{gx}" y="{gy + 20 * u}" width="{lw}" height="{4 * u}" fill="#1D1D1F"/>')
            if n in ("anda", "escorrega"):
                partes.append(f'<rect x="{gx + 21 * u}" y="{gy + 21 * u}" width="{7 * u}" height="{u}" fill="{POCA}"/><rect x="{gx + 22 * u}" y="{gy + 20 * u}" width="{5 * u}" height="{u}" fill="{POCA}"/>')
            for x, yy, w, h, c in q:  # recorta no quadro (o que sai da grade não aparece na tira)
                a0, b0, a1, b1 = max(x, 0), max(yy, 0), min(x + w, 30), min(yy + h, 24)
                if a1 > a0 and b1 > b0:
                    partes.append(f'<rect x="{gx + a0 * u}" y="{gy + b0 * u}" width="{(a1 - a0) * u}" height="{(b1 - b0) * u}" fill="{c}"/>')
            partes.append(f'<text x="{gx + 4}" y="{gy + lh + 15}" font-family="Inter" font-size="12" fill="#86868B">{i + 1}</text>')
    partes.append('</svg>')
    return "".join(partes)


CENAS = ["todas", "chute", "festa", "buraco", "escorregar", "samurai", "empate", "akuma"]

if __name__ == "__main__":
    destino = sys.argv[1]
    if destino.endswith(".ts"):
        open(destino, "w", encoding="utf-8", newline="\n").write(ts())
        for n, a in A.items():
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
