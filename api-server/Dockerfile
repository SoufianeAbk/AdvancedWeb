# Image van de API-server (front-end en API Gateway); wordt volledig vanuit deze map gebouwd.
FROM node:26-slim

WORKDIR /app

COPY . .
RUN npm ci --omit=dev

ENV RABBITMQ_URL=amqp://rabbitmq:5672
EXPOSE 3000

CMD ["npm", "start"]
