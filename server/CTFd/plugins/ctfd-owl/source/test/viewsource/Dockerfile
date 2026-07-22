FROM php:7.4-cli-alpine
WORKDIR /var/www/html
COPY ./html /var/www/html
RUN chmod -R 755 /var/www/html
EXPOSE 80
CMD ["php", "-S", "0.0.0.0:80", "-t", "/var/www/html"]
