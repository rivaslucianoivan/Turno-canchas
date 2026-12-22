FROM ghcr.io/astral-sh/uv:python3.14-trixie-slim AS deps
WORKDIR /srv
ENV UV_LINK_MODE=copy UV_PYTHON_DOWNLOADS=never
COPY pyproject.toml uv.lock ./
# --locked: falla si uv.lock no coincide con pyproject.toml
RUN uv sync --locked --no-dev

# Imagen con las herramientas de prueba
FROM deps AS test
RUN uv sync --locked
ENV PATH="/srv/.venv/bin:$PATH"
COPY . .
CMD ["sh", "-c", "ruff check . && ruff format --check . && pytest"]

# Imagen final: solo lo necesario para ejecutar, sin herramientas de desarrollo
FROM python:3.14-slim AS runtime
WORKDIR /srv
ENV PATH="/srv/.venv/bin:$PATH" PYTHONUNBUFFERED=1 PYTHONDONTWRITEBYTECODE=1
COPY --from=deps /srv/.venv ./.venv
COPY app ./app
# El servicio no corre como administrador (root)
USER nobody
EXPOSE 8000
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
