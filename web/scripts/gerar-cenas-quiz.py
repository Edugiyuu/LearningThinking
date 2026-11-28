# Monta as cenas de transição do quiz (ADR-0040) em SVG, para o Figma, usando os quadros de
# gerar-quadros-aqua-quiz.py. Cada aluno é uma Aqua da sua cor; o apelido vai embaixo.
# Uso: python web/scripts/gerar-cenas-quiz.py saida.json
import importlib.util, json, os, sys

aqui = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("quadros", os.path.join(aqui, "gerar-quadros-aqua-quiz.py"))
q = importlib.util.module_from_spec(spec)
sys.argv, argv = [sys.argv[0], os.devnull], sys.argv  # o módulo grava um json ao carregar
spec.loader.exec_module(q)
sys.argv = argv

U = 7  # pixel da cena
LARG, ALT = 1280, 440  # palco
CHAO = 57  # linha do chão do palco, em células (o chão do quadro é a linha 22)
COR = {"Mari": "#F28AB3", "Theo": "#5B8DEF", "Lu": "#F08A3C", "Kaká": "#5FD3DB", "Malu": "#C7B3F2",
       "Bia_07": "#8B7BE8", "Gabi": "#F2C94C", "Pedrão": "#4CC38A", "Rafa": "#E5736F", "Duda": "#99CC4D"}


def quadro(nome, i):
    return dict(q.QUADROS[nome])[i] if isinstance(i, str) else q.QUADROS[nome][i][1]


def sem_chao(celulas):
    # tira o chão e o fundo do quadro; o palco tem o chão dele
    return [c for c in celulas if not (c[4] == q.CLARO and c[2] >= 20)]


def pintar(celulas, cor):
    return [(x, y, w, h, cor if c == q.AQUA else c) for x, y, w, h, c in celulas]


def aqua(apelido, cel, gx, dy=0):
    """Põe um quadro (grade 30 x 24) no palco: gx = coluna do palco, dy = sobe/desce em células."""
    gy = CHAO - 22 + dy
    return [(x + gx, y + gy, w, h, c) for x, y, w, h, c in pintar(sem_chao(cel), COR[apelido])], (apelido, gx + 15, gy + 25)


def palco(itens, chao=True, buraco=False, extra=(), fundo="#F7F7FA", svg_extra="", svg_atras=""):
    rects, nomes = [], []
    for r, n in itens:
        rects += r
        if n: nomes.append(n)
    escuro = fundo != "#F7F7FA"
    partes = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{LARG}" height="{ALT}" viewBox="0 0 {LARG} {ALT}" shape-rendering="crispEdges">',
              f'<rect width="{LARG}" height="{ALT}" rx="24" fill="{fundo}"/>']
    if chao: partes.append(f'<rect x="0" y="{CHAO*U}" width="{LARG}" height="{U}" fill="{"#3A3A3C" if escuro else "#C7C7CC"}"/>')
    if buraco: partes.append(f'<rect x="0" y="{(CHAO-2)*U}" width="{LARG}" height="{ALT-(CHAO-2)*U}" fill="#1D1D1F"/>')
    partes.append(svg_atras)  # o que fica atrás das Aquas (ex.: o X de luz do empate)
    for x, y, w, h, c in list(extra) + rects:
        partes.append(f'<rect x="{x*U}" y="{y*U}" width="{w*U}" height="{h*U}" fill="{c}"/>')
    partes.append(svg_extra)
    cor_nome = "#FFFFFF" if (buraco or escuro) else "#1D1D1F"
    for n, x, y in nomes:
        partes.append(f'<text x="{x*U}" y="{min(y*U + 14, ALT - 10)}" text-anchor="middle" font-family="Inter" font-weight="700" font-size="18" fill="{cor_nome}">{n}</text>')
    partes.append('</svg>')
    return "".join(partes), [(n, x * U, y * U) for n, x, y in nomes]


Q = lambda nome, i: q.QUADROS[nome][i][1]
cenas = {}

# 1 · Só um acertou: quem acertou chuta quem errou (3 tempos)
cenas["chute_a"] = palco([
    aqua("Mari", Q("chutar", 0), 8),
    aqua("Theo", Q("chutada", 0), 52), aqua("Lu", Q("chutada", 0), 82), aqua("Kaká", Q("chutada", 0), 112),
    aqua("Malu", Q("dormindo", 0), 150),
])
cenas["chute_b"] = palco([
    aqua("Mari", Q("chutar", 2), 28),
    aqua("Theo", Q("chutada", 2), 57, dy=-8), aqua("Lu", Q("chutada", 2), 86, dy=-18), aqua("Kaká", Q("chutada", 2), 115, dy=-28),
    aqua("Malu", Q("dormindo", 1), 150),
])
cenas["chute_c"] = palco([
    aqua("Mari", Q("chutar", 3), 68),
    (q.estrela(118, 18) + q.estrela(136, 8) + q.estrela(160, 22), None),
    aqua("Malu", Q("dormindo", 0), 150),
])
# 2 · Todos acertaram: festa
nomes6 = ["Mari", "Theo", "Lu", "Kaká", "Bia_07", "Gabi"]
cenas["festa"] = palco([aqua(n, Q("festa", i % 2), 4 + i * 30) for i, n in enumerate(nomes6)])
# 3 · Ninguém acertou: o buraco gigante engole todas ao mesmo tempo
cenas["buraco"] = palco([aqua(n, Q("buraco", 1), 4 + i * 30) for i, n in enumerate(nomes6)], chao=False, buraco=True)
# 4 · A maioria acertou: quem errou escorrega
cenas["escorregar"] = palco([
    aqua("Mari", Q("chutar", 3), 0), aqua("Bia_07", Q("festa", 0), 26), aqua("Gabi", Q("chutar", 3), 52), aqua("Pedrão", Q("festa", 1), 78),
    aqua("Theo", Q("escorregar", 1), 112), aqua("Lu", Q("escorregar", 2), 146),
])
# 5 · O 1º lugar mudou: quem passou comemora (com a coroa), quem perdeu leva um susto
def coroa(gx):
    y = CHAO - 22 + 8 - 2 - 3  # em cima da cabeça no quadro "comemora" (dy = -2)
    return [(gx + 11, y + 2, 6, 2, "#F5B82E"), (gx + 11, y, 2, 2, "#F5B82E"), (gx + 13, y + 1, 2, 1, "#F5B82E"), (gx + 15, y, 2, 2, "#F5B82E")]
cenas["primeiro"] = palco([aqua("Theo", Q("chutar", 3), 18), (coroa(18), None), aqua("Mari", Q("chutada", 0), 66)])

# 6 · Samurai (pedido do autor): quem ultrapassa some, corta e aparece do outro lado.
# Quem leva o corte é a plaquinha da posição, nunca a Aqua.
def plaquinha(gx, texto, cor="#F5B82E", dx=0, dy=0, giro=0):
    x, y = (gx + 10 + dx) * U, (CHAO - 22 + 3 + dy) * U  # em cima da cabeça
    w, h = 10 * U, 5 * U
    meio = f'translate({x + w / 2} {y + h / 2}) rotate({giro}) translate({-w / 2} {-h / 2})'
    return (f'<g transform="{meio}"><rect width="{w}" height="{h}" rx="6" fill="{cor}"/>'
            f'<text x="{w / 2}" y="{h / 2 + 8}" text-anchor="middle" font-family="Inter" font-weight="800" font-size="22" fill="#1D1D1F">{texto}</text></g>')


def metade(gx, texto, lado, dy, giro):
    """Meia plaquinha caindo depois do corte."""
    w, h = 5 * U, 5 * U
    x, y = (gx + 10 + (0 if lado == "esq" else 5) + (-9 if lado == "esq" else 9)) * U, (CHAO - 22 + 3 + dy) * U
    return (f'<g transform="translate({x + w / 2} {y + h / 2}) rotate({giro}) translate({-w / 2} {-h / 2})">'
            f'<rect width="{w}" height="{h}" rx="4" fill="#F5B82E"/>'
            f'<text x="{w / 2}" y="{h / 2 + 8}" text-anchor="middle" font-family="Inter" font-weight="800" font-size="22" fill="#1D1D1F">{texto}</text></g>')


# o risco passa pelo meio da plaquinha da Mari (x 125, y 40,5 em células)
corte = '<polygon points="200 60 230 52 1240 392 1210 400" fill="#FFFFFF"/>'
cenas["samurai_a"] = palco([aqua("Theo", Q("samurai", 0), 40), aqua("Mari", q.corpo("normal"), 110)],
                           svg_extra=plaquinha(40, "2º", cor="#E5E5EA") + plaquinha(110, "1º"))
cenas["samurai_b"] = palco([aqua("Theo", Q("samurai", 1), 40), aqua("Mari", q.corpo("normal"), 110)],
                           fundo="#1D1D1F", svg_extra=plaquinha(110, "1º") + corte)
cenas["samurai_c"] = palco([aqua("Mari", Q("chutada", 0), 110), aqua("Theo", Q("samurai", 2), 150)],
                           svg_extra=metade(110, "1", "esq", 13, -24) + metade(110, "º", "dir", 14, 30) + plaquinha(150, "1º")
                           + f'<text x="{150 * U}" y="{(CHAO - 22 + 9) * U}" font-family="Inter" font-weight="700" font-size="20" fill="#6E6E73">tchin!</text>')

# 7 · Empate (pedido do autor): o contra-ataque cruzado. As duas socam juntas, cada luva acerta a outra.
def espelhar(cel):
    return [(30 - x - w, y, w, h, c) for x, y, w, h, c in cel]


def raios_x(cx, cy):
    """Dois feixes brancos em X atrás do golpe (o "cruzado")."""
    a = f'<polygon points="{cx - 520} {cy - 170} {cx - 500} {cy - 182} {cx + 520} {cy + 170} {cx + 500} {cy + 182}" fill="#FFFFFF" opacity="0.9"/>'
    b = f'<polygon points="{cx - 520} {cy + 170} {cx - 500} {cy + 182} {cx + 520} {cy - 170} {cx + 500} {cy - 182}" fill="#FFFFFF" opacity="0.9"/>'
    return a + b


GL, GK = 60, 79  # a luva da Lu cai no rosto da Kaká e a da Kaká no rosto da Lu
cenas["counter_a"] = palco([aqua("Lu", Q("counter", 0), 45), aqua("Kaká", espelhar(Q("counter", 0)), 105)],
                           svg_extra=plaquinha(45, "2º", cor="#E5E5EA") + plaquinha(105, "2º", cor="#E5E5EA"))
# o golpe é um quadro congelado com zoom: o pixel da cena dobra (7 → 14) só neste tempo
U, CHAO = 14, 28
GL, GK = 21, 40
cenas["counter_b"] = palco([aqua("Lu", Q("counter", 1), GL), aqua("Kaká", espelhar(Q("counter", 1)), GK),
                            (q.estrela(GL + 26, CHAO - 22 + 8) + q.estrela(GK + 2, CHAO - 22 + 8), None)],
                           fundo="#1D1D1F", svg_atras=raios_x((GL + 24) * U, (CHAO - 22 + 14) * U))
U, CHAO = 7, 57
cenas["counter_c"] = palco([aqua("Lu", Q("counter", 2), 52), aqua("Kaká", espelhar(Q("counter", 2)), 98)],
                           svg_extra=plaquinha(75, "2º =", cor="#E5E5EA"))


def solta(apelido, cel, u=8):
    """Uma Aqua sozinha, sem palco nem fundo (para a contagem e a Hora do power-up)."""
    rects = pintar(sem_chao(cel), COR.get(apelido, q.AQUA))
    partes = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{30*u}" height="{24*u}" viewBox="0 0 {30*u} {24*u}" shape-rendering="crispEdges">']
    partes += [f'<rect x="{x*u}" y="{y*u}" width="{w*u}" height="{h*u}" fill="{c}"/>' for x, y, w, h, c in rects]
    return "".join(partes) + "</svg>", []


COR["Aqua"] = q.AQUA
cenas["solta_aqua_espera"] = solta("Aqua", Q("chutar", 0))  # olhando para o lado, esperando o "já"
cenas["solta_mari"] = solta("Mari", q.corpo("normal"))
cenas["solta_bia"] = solta("Bia_07", Q("festa", 0))
cenas["solta_lu"] = solta("Lu", q.corpo("normal"))
cenas["solta_bia_feliz"] = solta("Bia_07", q.corpo("feliz"), u=6)  # tela "Power-ups nesta pergunta"
cenas["solta_theo_feliz"] = solta("Theo", q.corpo("feliz"), u=6)
cenas["solta_bagunceira"] = solta("Aqua", Q("chutar", 1), u=5)  # a Aqua bagunceira empurrando os botões (tela do aluno)

json.dump(cenas, open(argv[1], "w", encoding="utf-8"), ensure_ascii=False)
sys.stdout.reconfigure(encoding="utf-8")
for k, (s, nomes) in cenas.items():
    print(k, len(s), nomes)
