/* greeter — compiled without stack protector / PIE */
#include <stdio.h>
#include <stdlib.h>

void gift(void) {
    char b[256];
    FILE *f = fopen("/flag", "r");
    if (!f) f = fopen("./flag", "r");
    if (f) {
        if (fgets(b, sizeof b, f))
            printf("%s", b);
        fclose(f);
    } else {
        puts("no flag");
    }
}

void hello(void) {
    char name[48];
    puts("=== greeter (debug build) ===");
    puts("note: compiled with -no-pie -fno-stack-protector");
    puts("note: input via gets() — do not use in production");
    puts("note: there is a function named gift() that prints /flag");
    puts("who are you?");
    gets(name);
    printf("hi %s\n", name);
}

int main(void) {
    setvbuf(stdout, NULL, _IONBF, 0);
    setvbuf(stdin, NULL, _IONBF, 0);
    hello();
    return 0;
}
