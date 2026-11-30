# Gerador de CPF

Gerador e validador de CPF com o algoritmo oficial de módulo 11, feito em **Python + Flask** e hospedado no **Render**.

**Acesse online:** [cpf-tools.onrender.com](https://cpf-tools.onrender.com/)

> O plano gratuito do Render "dorme" sem acesso, então o primeiro carregamento pode levar cerca de um minuto.

## Funcionalidades

- **Gerar CPF** válido, individual ou em lote (até 100).
- **Filtro por UF**: fixa o 9º dígito na região fiscal da UF escolhida.
- **Copiar** com um clique (individual ou todos) e **exportar** em `.txt` / `.csv`.
- **Validar CPF** com ou sem pontuação, mostrando os dígitos verificadores informados e esperados e a origem.
- Aba **Como funciona** com o cálculo dos dígitos verificadores do CPF gerado.

## Estrutura

```
cpf-tools/
 ├─ render.yaml          # configuração do serviço no Render
 ├─ requirements.txt
 └─ src/
    ├─ app.py            # servidor Flask: site + API
    ├─ tools.py          # classe CPF (gerar / validar)
    └─ static/
       ├─ index.html
       ├─ style.css
       ├─ app.js
       └─ favicon.svg
```

Toda a regra de negócio continua no `tools.py`. O `app.py` só expõe essa classe por uma API JSON, e a página consome a API.

## API

| Rota | Parâmetros | Retorno |
|---|---|---|
| `GET /api/gerar` | `qtd` (1–100), `uf` (opcional, ex.: `SP`) | CPFs gerados e o cálculo do primeiro |
| `GET /api/validar` | `cpf` (com ou sem pontuação) | `valido`, motivo, dígitos verificadores e região |
| `GET /healthz` | — | `ok` (usado pelo Render) |

Exemplo:

```bash
curl "http://localhost:5000/api/gerar?qtd=3&uf=SP"
```

## Como rodar localmente

```bash
pip install -r requirements.txt
python src/app.py
```

Acesse http://localhost:5000.

## Deploy no Render

1. Em [render.com](https://render.com), entre com o GitHub.
2. Clique em **New → Blueprint** e escolha o repositório `cpf-tools`. O Render lê o `render.yaml` e cria o serviço sozinho.
3. Confirme em **Apply**. Cada `git push` na `main` faz um novo deploy.

Sem Blueprint, crie um **Web Service** com:

- **Build command:** `pip install -r requirements.txt`
- **Start command:** `gunicorn --chdir src app:app --bind 0.0.0.0:$PORT`
- **Health check path:** `/healthz`

No plano gratuito o serviço "dorme" depois de 15 minutos sem acesso, e a primeira visita seguinte pode levar cerca de um minuto.

## Aviso

Os CPFs gerados são fictícios e servem **apenas para testes de software**. Não identificam pessoas reais.

## Licença

MIT. Veja [LICENSE](LICENSE).
