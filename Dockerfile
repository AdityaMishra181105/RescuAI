FROM node:20-bookworm-slim

# Install Python 3, venv, and OpenCV runtime libraries
RUN apt-get update && apt-get install -y --no-install-recommends \
    python3 \
    python3-pip \
    python3-venv \
    libgl1 \
    libglib2.0-0 \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Install Python AI service dependencies in .venv
COPY ai-service/requirements.txt ./ai-service/requirements.txt
RUN python3 -m venv /app/ai-service/.venv \
    && /app/ai-service/.venv/bin/pip install --no-cache-dir --upgrade pip \
    && /app/ai-service/.venv/bin/pip install --no-cache-dir -r /app/ai-service/requirements.txt

# Install Node.js backend dependencies
COPY backend/package*.json ./backend/
RUN cd /app/backend && npm ci --omit=dev

# Copy backend and AI service source code
COPY backend ./backend
COPY ai-service ./ai-service

RUN mkdir -p /app/ai-service/uploads

ENV NODE_ENV=production
ENV PORT=5000

EXPOSE 5000

CMD ["node", "backend/index.js"]
