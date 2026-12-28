# Image van de reviews-service; wordt volledig vanuit deze map gebouwd.
FROM node:26-slim

WORKDIR /app

COPY . .
RUN npm ci --omit=dev

ENV RABBITMQ_URL=amqp://rabbitmq:5672
EXPOSE 3001

CMD ["npm", "start"]
