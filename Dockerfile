# Usar Node como base
FROM node:20-slim

# Instalar Python y dependencias de sistema
RUN apt-get update && apt-get install -y python3 python3-pip python3-venv && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Instalar dependencias de Node
COPY package*.json ./
RUN npm install --production

# Instalar dependencias de Python
COPY requirements.txt .
RUN python3 -m venv venv && ./venv/bin/pip install -r requirements.txt

# Copiar el resto del código
COPY . .

# Railway usa la variable PORT automáticamente
ENV PORT=3000

# Crear script de arranque dual
RUN echo "#!/bin/bash\n./venv/bin/python detonator.py & \nnpm start" > start.sh && chmod +x start.sh

CMD ["./start.sh"]
