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

# Arma el paquete para AWS Lambda con SAM, igual que al publicarlo
FROM ghcr.io/astral-sh/uv:python3.14-trixie-slim AS lambda-build
WORKDIR /srv
ENV UV_LINK_MODE=copy UV_PYTHON_DOWNLOADS=never SAM_CLI_TELEMETRY=0 AWS_DEFAULT_REGION=sa-east-1
ENV PATH="/root/.local/bin:$PATH"
RUN uv tool install aws-sam-cli==1.175.0
COPY pyproject.toml uv.lock template.yaml ./
COPY app ./app
RUN sam validate --lint && sam build

# Prueba ese paquete dentro de la imagen oficial de Lambda, sin cuenta de AWS
FROM public.ecr.aws/lambda/python:3.14 AS lambda-test
COPY --from=lambda-build /srv/.aws-sam/build/PricingFunction /var/task
COPY lambda-test /opt/lambda-test
COPY --from=lambda-build /srv/.aws-sam/build/template.yaml /opt/lambda-test/
ENTRYPOINT ["python", "/opt/lambda-test/run.py"]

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
