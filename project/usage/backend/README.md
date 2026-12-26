# usage/backend

| Comando | Qué hace |
| --- | --- |
| `python -m venv .venv && .venv/bin/pip install fastapi uvicorn` | Crea el entorno e instala (una vez) |
| `.venv/bin/uvicorn main:app --port 8199` | Levanta el backend en el puerto 8199 |
| `.venv/bin/uvicorn main:app --port 8199 --reload` | Lo mismo, reiniciando al guardar |
