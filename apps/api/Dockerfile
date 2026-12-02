FROM python:3.12-slim
# Links the GHCR package to the repository.
LABEL org.opencontainers.image.source=https://github.com/veinsan/kawit
COPY --from=ghcr.io/astral-sh/uv:latest /uv /usr/local/bin/uv
WORKDIR /srv
ENV UV_COMPILE_BYTECODE=1 UV_LINK_MODE=copy
COPY pyproject.toml uv.lock .python-version ./
RUN uv sync --frozen --no-dev --no-install-project
COPY app ./app
# Desk measurement, p95, and the AI evaluation shown on /metodologi (GET /public/methodology).
COPY benchmark/*.json ./benchmark/
EXPOSE 8000
CMD ["/srv/.venv/bin/uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
