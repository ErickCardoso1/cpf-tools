"""
Gerador de CPF · API e site (Flask).

Local:   python src/app.py           → http://localhost:5000
Render:  gunicorn --chdir src app:app
"""

import os

from flask import Flask, jsonify, request, send_from_directory

from tools import CPF

app = Flask(__name__, static_folder="static", static_url_path="")
engine = CPF()

MAX_QTD = 100
UFS = {uf for ufs in CPF.stateOrigin.values() for uf in ufs}


# ---------------------------------------------------------------------------
# Regras (todas usam a classe CPF do tools.py)
# ---------------------------------------------------------------------------
def formatar(digitos: list[int]) -> str:
    s = "".join(map(str, digitos))
    return f"{s[:3]}.{s[3:6]}.{s[6:9]}-{s[9:]}"


def regiao(digitos: list[int]) -> dict:
    # Região fiscal a partir do 9º dígito.
    d = digitos[8]
    return {"numero": d or 10, "ufs": list(CPF.stateOrigin[d])}


def gerar(uf: str | None) -> list[int]:
    # Descarta o raríssimo caso de todos os dígitos iguais, que check() recusa.
    while True:
        digitos = engine.generate(uf)
        if engine.check("".join(map(str, digitos))):
            return digitos


def calculo(base: list[int]) -> list[dict]:
    # Passo a passo dos dois dígitos verificadores (módulo 11).
    passos, atual = [], list(base[:9])
    for peso_inicial in (10, 11):
        pesos = list(range(peso_inicial, 1, -1))
        soma = sum(v * p for v, p in zip(atual, pesos))
        digito = engine._generateDigit(peso_inicial, list(atual))
        passos.append({
            "termos": [[v, p] for v, p in zip(atual, pesos)],
            "soma": soma,
            "resto": soma % 11,
            "digito": digito,
        })
        atual.append(digito)
    return passos


def resposta_cpf(digitos: list[int]) -> dict:
    return {
        "numero": "".join(map(str, digitos)),
        "formatado": formatar(digitos),
        "regiao": regiao(digitos),
    }


# ---------------------------------------------------------------------------
# Rotas
# ---------------------------------------------------------------------------
@app.get("/")
def index():
    return send_from_directory(app.static_folder, "index.html")


@app.get("/api/gerar")
def api_gerar():
    uf = (request.args.get("uf") or "").upper() or None
    if uf and uf not in UFS:
        return jsonify(erro="UF inválida."), 400
    try:
        qtd = int(request.args.get("qtd", 1))
    except ValueError:
        return jsonify(erro="Quantidade inválida."), 400
    qtd = max(1, min(qtd, MAX_QTD))

    cpfs = [gerar(uf) for _ in range(qtd)]
    return jsonify(cpfs=[resposta_cpf(c) for c in cpfs], calculo=calculo(cpfs[0]))


@app.get("/api/validar")
def api_validar():
    bruto = (request.args.get("cpf") or "").strip()[:32]
    digitos = [int(c) for c in bruto if c.isdigit()]

    if not bruto:
        return jsonify(erro="Informe um CPF."), 400
    if set(bruto) - set("0123456789.-/ "):
        return jsonify(valido=False, titulo="Formato inválido",
                       motivo="Use apenas números, pontos e hífen.")
    if len(digitos) != 11:
        return jsonify(valido=False, titulo="Quantidade de dígitos incorreta",
                       motivo=f"Um CPF tem 11 dígitos — você informou {len(digitos)}.")
    if len(set(digitos)) == 1:
        return jsonify(valido=False, titulo="CPF inválido",
                       motivo="Sequências de dígitos repetidos não são emitidas.")

    valido = engine.check(bruto)
    esperado = [p["digito"] for p in calculo(digitos)]
    return jsonify(
        valido=valido,
        titulo="CPF válido" if valido else "CPF inválido",
        motivo="Os dois dígitos verificadores conferem." if valido
        else "Os dígitos verificadores não conferem com os 9 primeiros números.",
        dv_informado=f"{digitos[9]}{digitos[10]}",
        dv_esperado="".join(map(str, esperado)),
        **resposta_cpf(digitos),
    )


@app.get("/healthz")
def healthz():
    return "ok"


@app.after_request
def cabecalhos(resp):
    resp.headers.setdefault("X-Content-Type-Options", "nosniff")
    resp.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
    if request.path.startswith("/api/"):
        resp.headers["Cache-Control"] = "no-store"
    return resp


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=int(os.environ.get("PORT", 5000)), debug=True)
