# Eén image met de API-server, de reviews-service en de mail-service.
FROM node:26-slim

WORKDIR /app

COPY . .
RUN npm ci

ENV RABBITMQ_URL=amqp://rabbitmq:5672
EXPOSE 3000 3002

CMD ["npm", "start"]
