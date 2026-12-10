FROM python:3.12-slim

WORKDIR /app

RUN pip install --no-cache-dir "mistralai-workflows>=3.10" pydantic

COPY worker/ ./worker/

ENV PYTHONPATH=/app

CMD ["python", "-m", "worker.entrypoints.worker"]
