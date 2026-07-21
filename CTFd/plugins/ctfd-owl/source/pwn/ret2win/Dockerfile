FROM alpine:3.19
RUN apk add --no-cache gcc musl-dev socat
WORKDIR /app
COPY vuln.c .
RUN gcc -no-pie -fno-stack-protector -o vuln vuln.c && chmod 755 vuln
EXPOSE 9999
CMD ["socat", "TCP-LISTEN:9999,reuseaddr,fork", "EXEC:/app/vuln,stderr"]
