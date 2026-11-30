# Gera os quadros novos da Aqua para as cenas do quiz (ADR-0040) em SVG, para o Figma.
# Mesma grade do código (web/components/aqua-animada.tsx): 30 x 24, corpo 16 x 10 em OX=5, OY=10.
# Uso: python web/scripts/gerar-quadros-aqua-quiz.py saida.json   (SVG para o Figma)
#      python web/scripts/gerar-quadros-aqua-quiz.py web/components/quiz/cenas/quadros.ts   (as células para o código)
import json, sys

AQUA = "#5ED3DB"; OLHO = "#06363A"; PORTA = "#0E7C86"
CINZA = "#6E6E73"; CLARO = "#C7C7CC"; AMARELO = "#F5B82E"; VERMELHO = "#E5736F"
PRETO = "#1D1D1F"; POCA = "#BFE9F5"; CONF = ["#F08A3C", "#8B7BE8", "#4CC38A", "#F28AB3", "#F5B82E"]
COLS, ROWS, U = 30, 24, 6
OX, OY = 5, 10


def pts(lista, cor):
    return [(x, y, 1, 1, cor) for x, y in lista]


def olhos(tipo, ox, oy):
    e, d, y = ox + 6, ox + 12, oy + 2
    if tipo == "normal": return [(e, y, 2, 4, OLHO), (d, y, 2, 4, OLHO)]
    if tipo == "cima": return [(e, y - 1, 2, 3, OLHO), (d, y - 1, 2, 3, OLHO)]
    if tipo == "lado": return [(e + 1, y, 2, 4, OLHO), (d + 1, y, 2, 4, OLHO)]
    if tipo == "feliz": return pts([(e - 1, y + 2), (e, y + 1), (e + 1, y + 1), (e + 2, y + 2), (d - 1, y + 2), (d, y + 1), (d + 1, y + 1), (d + 2, y + 2)], OLHO)
    if tipo == "meio": return [(e, y + 2, 2, 2, OLHO), (d, y + 2, 2, 2, OLHO), (e - 1, y + 1, 4, 1, OLHO), (d - 1, y + 1, 4, 1, OLHO)]
    if tipo == "duvida": return [(e, y, 2, 4, OLHO), (d, y + 2, 2, 2, OLHO), (d - 1, y, 3, 1, OLHO)]
    if tipo == "fechado": return [(e - 1, y + 3, 4, 1, OLHO), (d - 1, y + 3, 4, 1, OLHO)]
    if tipo == "baixo": return [(e, y + 2, 2, 2, OLHO), (d, y + 2, 2, 2, OLHO)]
    if tipo == "xis":  # tonta, depois do chute
        return pts([(e - 1, y), (e + 1, y), (e, y + 1), (e - 1, y + 2), (e + 1, y + 2),
                    (d, y), (d + 2, y), (d + 1, y + 1), (d, y + 2), (d + 2, y + 2)], OLHO)
    if tipo == "festa":  # > <, comemorando como o Clawd
        return pts([(e - 1, y), (e, y + 1), (e + 1, y + 2), (e, y + 3), (e - 1, y + 4),
                    (d + 2, y), (d + 1, y + 1), (d, y + 2), (d + 1, y + 3), (d + 2, y + 4)], OLHO)
    raise ValueError(tipo)


def corpo(olho="normal", esq=4, dir=4, amassa=0, dx=0, dy=0, pernas=((4, 10), (14, 10))):
    ox, oy = OX + dx, OY + dy
    c = [(ox + 2 - amassa, oy + amassa, 16 + 2 * amassa, 10 - amassa, AQUA)] + olhos(olho, ox, oy)
    if esq is not None: c.append((ox - amassa, oy + esq, 2, 2, PORTA))
    if dir is not None: c.append((ox + 18 + amassa, oy + dir, 2, 2, PORTA))
    for px, py in pernas:
        c.append((ox + px, oy + py, 2, 2, AQUA))
    return c


def chao(): return [(0, 22, COLS, 1, CLARO)]


def estrela(x, y, cor=AMARELO):
    return pts([(x + 1, y), (x, y + 1), (x + 1, y + 1), (x + 2, y + 1), (x + 1, y + 2)], cor)


def confete(lista): return [(x, y, 1, 1, CONF[i % len(CONF)]) for i, (x, y) in enumerate(lista)]


def deitada_voando():
    # a Aqua de lado (girada): corpo 10 x 16 em pé na grade, olhos deitados, bracinhos em cima e embaixo
    x0, y0 = 12, 3
    c = [(x0, y0, 10, 16, AQUA)]
    c += pts([(x0 + 3, y0 + 4), (x0 + 5, y0 + 4), (x0 + 4, y0 + 5), (x0 + 3, y0 + 6), (x0 + 5, y0 + 6)], OLHO)
    c += pts([(x0 + 3, y0 + 10), (x0 + 5, y0 + 10), (x0 + 4, y0 + 11), (x0 + 3, y0 + 12), (x0 + 5, y0 + 12)], OLHO)
    c += [(x0 + 4, y0 - 2, 2, 2, PORTA), (x0 + 4, y0 + 16, 2, 2, PORTA)]
    c += [(x0 - 2, y0 + 3, 2, 2, AQUA), (x0 - 2, y0 + 11, 2, 2, AQUA)]
    c += [(2, 6, 6, 1, CLARO), (1, 10, 8, 1, CLARO), (3, 14, 5, 1, CLARO)]  # linhas de velocidade
    return c


def no_buraco(fase):
    # um buraco gigante: o chão some de ponta a ponta, embaixo de todas as Aquas de uma vez
    buraco = [(0, 20, COLS, 4, PRETO)]
    if fase == 2:
        # metade do corpo já dentro: só a parte de cima aparece, bracinhos no alto do corpo
        ox, oy = OX, OY + 6
        c = [(ox + 2, oy, 16, 4, AQUA), (ox + 6, oy + 1, 2, 2, OLHO), (ox + 12, oy + 1, 2, 2, OLHO)]
        c += [(ox, oy, 2, 2, PORTA), (ox + 18, oy, 2, 2, PORTA)]
        return c + buraco
    if fase == 3:
        return buraco + [(10, 20, 2, 2, PORTA), (18, 20, 2, 2, PORTA)]
    # o chão racha embaixo dela
    rachas = pts([(2, 22), (3, 23), (8, 22), (9, 23), (14, 22), (15, 23), (16, 22), (21, 22), (22, 23), (27, 22), (28, 23)], PRETO)
    return chao() + rachas + corpo("baixo")


LAMINA = "#B8C2CC"


def espada_em_pe(ox, oy):
    # a espada na mão direita (a porta 2 x 2), lâmina para cima: cabo, guarda amarela e lâmina fina
    return [(ox + 18, oy + 3, 2, 1, PRETO), (ox + 17, oy + 2, 4, 1, AMARELO), (ox + 19, oy - 7, 1, 9, LAMINA)]


def samurai(fase):
    ox, oy = OX, OY
    if fase == 1:  # em guarda, olhando para quem vai ser ultrapassado
        return chao() + corpo("lado") + espada_em_pe(ox, oy)
    if fase == 2:  # sumiu: fica só o contorno (o rastro) e as linhas de velocidade
        rastro = [(ox + 2, oy, 16, 1, CLARO), (ox + 2, oy + 9, 16, 1, CLARO), (ox + 2, oy, 1, 10, CLARO), (ox + 17, oy, 1, 10, CLARO)]
        return chao() + rastro + [(ox + 20, oy + 3, 6, 1, CLARO), (ox + 21, oy + 6, 7, 1, CLARO)]
    # de costas, guardando a espada na bainha (sem olhos: é a parte de trás)
    c = [(ox + 2, oy, 16, 10, AQUA), (ox, oy + 4, 2, 2, PORTA), (ox + 18, oy + 4, 2, 2, PORTA), (ox + 4, oy + 10, 2, 2, AQUA), (ox + 14, oy + 10, 2, 2, AQUA)]
    c += [(ox - 5, oy + 7, 7, 2, PRETO), (ox + 2, oy + 6, 1, 4, AMARELO), (ox + 3, oy + 7, 3, 2, PRETO)]
    return chao() + c + estrela(ox - 8, oy + 2)


LUVA, PUNHO = "#E5484D", "#FFFFFF"


def luva(x, y):
    # luva de boxe 3 x 4 com o punho branco embaixo (é um objeto; o bracinho continua 2 x 2)
    return [(x, y, 3, 3, LUVA), (x, y + 3, 3, 1, PUNHO)]


def counter(fase):
    """O empate (contra-ataque cruzado). Desenhado olhando para a direita; a cena espelha a outra Aqua."""
    if fase == 1:  # em guarda, luvas na altura do rosto
        return chao() + corpo("lado") + luva(2, 12) + luva(25, 12)
    if fase == 2:  # o soco: o corpo vai um pouco para a frente e a luva da direita sai
        return chao() + corpo("festa", dx=1) + luva(3, 12) + luva(27, 11) + [(24, 9, 2, 1, CLARO), (23, 16, 3, 1, CLARO)]
    # os dois acertaram: tonta, sentada, luvas no chão, estrelinhas
    return chao() + corpo("xis", amassa=1) + luva(1, 18) + luva(26, 18) + estrela(6, 5) + estrela(20, 4)


def letra_z(x, y, s, cor):
    diagonal = [(x + s - 1 - i, y + i) for i in range(1, s - 1)]
    return [(x, y, s, 1, cor), (x, y + s - 1, s, 1, cor)] + pts(diagonal, cor)


QUADROS = {
    "chutar": [
        ("1 mira", chao() + corpo("lado")),
        ("2 preparo", chao() + corpo("lado", amassa=1, pernas=((4, 10), (11, 10)))),
        ("3 chute", chao() + corpo("festa", dy=-1, pernas=((4, 10), (18, 9))) + estrela(26, 16) + pts([(25, 14), (28, 15), (27, 20)], AMARELO)),
        ("4 comemora", chao() + corpo("feliz", esq=0, dir=0, dy=-2) + confete([(3, 3), (8, 1), (14, 4), (21, 2), (26, 5), (2, 9), (27, 10)])),
    ],
    "chutada": [
        ("1 susto", chao() + corpo("cima") + [(14, 2, 2, 4, VERMELHO), (14, 7, 2, 1, VERMELHO)]),
        ("2 o chute", chao() + corpo("xis", amassa=1, dx=2) + estrela(3, 13) + estrela(6, 7)),
        ("3 voando", deitada_voando()),
        ("4 fora da tela", chao() + estrela(24, 3) + pts([(22, 6), (27, 7)], AMARELO)),
    ],
    "escorregar": [
        ("1 andando", chao() + corpo("lado") + [(21, 21, 7, 1, POCA), (22, 20, 5, 1, POCA)]),
        ("2 escorregou", chao() + corpo("cima", dy=-4, dx=2, esq=1, dir=1, pernas=((16, 9), (18, 7))) + [(21, 21, 7, 1, POCA)] + pts([(4, 6), (6, 4)], POCA)),
        ("3 no chão", chao() + corpo("xis", amassa=2, dy=2, pernas=()) + estrela(5, 8) + estrela(22, 7)),
    ],
    "buraco": [
        ("1 o chão racha", no_buraco(1)),
        ("2 caindo", no_buraco(2)),
        ("3 sumiu", no_buraco(3)),
    ],
    # quem ultrapassa alguém no placar (pedido do autor)
    "samurai": [
        ("1 em guarda", samurai(1)),
        ("2 sumiu (rastro)", samurai(2)),
        ("3 de costas, guarda a espada", samurai(3)),
    ],
    # empate: as duas socam ao mesmo tempo (pedido do autor)
    "counter": [
        ("1 em guarda", counter(1)),
        ("2 o soco", counter(2)),
        ("3 tonta", counter(3)),
    ],
    # igual ao "dormindo" de web/components/aqua-animada.tsx (respira e solta os Z)
    "dormindo": [
        ("1 respira", chao() + corpo("fechado", esq=6, dir=6, amassa=1) + letra_z(OX + 20, OY - 4, 4, CINZA)),
        ("2 solta o Z", chao() + corpo("fechado", esq=6, dir=6) + letra_z(OX + 20, OY - 6, 4, CINZA) + letra_z(OX + 22, OY - 10, 3, CLARO)),
    ],
    # parada, olhando para a frente (o começo das cenas)
    "parada": [
        ("1 parada", chao() + corpo("normal")),
    ],
    "festa": [
        ("1 pulo", chao() + corpo("feliz", esq=0, dir=0, dy=-3) + confete([(2, 2), (7, 5), (12, 1), (19, 3), (25, 1), (28, 6), (4, 12), (26, 13)])),
        ("2 aterrissa", chao() + corpo("festa", amassa=1) + confete([(3, 6), (9, 3), (15, 2), (22, 5), (27, 8), (2, 15), (28, 16)])),
    ],
}


def svg(celulas):
    partes = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{COLS*U}" height="{ROWS*U}" viewBox="0 0 {COLS*U} {ROWS*U}" shape-rendering="crispEdges">',
              f'<rect width="{COLS*U}" height="{ROWS*U}" rx="12" fill="#FAFAFC"/>']
    for x, y, w, h, cor in celulas:
        partes.append(f'<rect x="{x*U}" y="{y*U}" width="{w*U}" height="{h*U}" fill="{cor}"/>')
    partes.append('</svg>')
    return "".join(partes)


def ts(quadros):
    """As células de cada quadro para web/components/quiz/cenas/quadros.ts (sem o chão: o palco tem o dele)."""
    linhas = [
        "// Gerado por web/scripts/gerar-quadros-aqua-quiz.py. Não edite à mão: mude o script e rode de novo.",
        "// Os quadros da Aqua para as cenas do quiz (ADR-0040), na grade 30 x 24 de aqua-animada.tsx.",
        "// A cor da Aqua (#5ED3DB) vira a cor de cada aluno na hora de desenhar.",
        "",
        'import type { Celula } from "@/components/mascote";',
        "",
        f"export type GrupoDeQuadros = {' | '.join(json.dumps(k) for k in quadros)};",
        "",
        "export const QUADROS: Record<GrupoDeQuadros, Celula[][]> = {",
    ]
    for k, v in quadros.items():
        linhas.append(f"  {k}: [")
        for nome, celulas in v:
            sem_chao = [c for c in celulas if not (c[4] == CLARO and c[2] >= 20)]
            cels = ", ".join(f'[{x}, {y}, {w}, {h}, "{cor}"]' for x, y, w, h, cor in sem_chao)
            linhas.append(f"    // {nome}")
            linhas.append(f"    [{cels}],")
        linhas.append("  ],")
    linhas.append("};")
    return "\n".join(linhas) + "\n"


if sys.argv[1].endswith(".ts"):
    open(sys.argv[1], "w", encoding="utf-8", newline="\n").write(ts(QUADROS))
else:
    saida = {k: [(nome, svg(c)) for nome, c in v] for k, v in QUADROS.items()}
    json.dump(saida, open(sys.argv[1], "w", encoding="utf-8"), ensure_ascii=False)
    for k, v in saida.items():
        for nome, s in v:
            print(k, nome, len(s))
