FROM node:22-slim AS web
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build

FROM python:3.12-slim
RUN apt-get update && apt-get install -y --no-install-recommends libreoffice-writer libreoffice-calc libreoffice-impress fonts-dejavu fonts-noto-core libglib2.0-0 && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY backend/requirements.txt backend/
RUN pip install --no-cache-dir -r backend/requirements.txt
COPY backend/main.py backend/payments.py backend/
COPY --from=web /app/dist dist
ENV HOME=/tmp
RUN useradd -m app
USER app
CMD ["sh","-c","uvicorn main:app --app-dir backend --host 0.0.0.0 --port ${PORT:-8000}"]
