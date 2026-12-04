# Generador de contraseñas

Genera contraseñas y frases de paso seguras **en el navegador**. No hay servidor: nada se envía ni se guarda.

## Modos
- **Contraseña:** longitud de 8 a 64; minúsculas, mayúsculas, números y símbolos; opción de quitar
  caracteres confusos (`0 O l 1 I |`). Garantiza al menos un carácter de cada tipo marcado.
- **Frase de paso:** de 4 a 12 palabras de la lista larga de la EFF (7776 palabras, ~12,9 bits cada una),
  con separador, mayúscula inicial y número final opcionales.

## Cómo funciona
- Aleatoriedad con `crypto.getRandomValues` y **muestreo por rechazo**, para que no haya sesgo de módulo.
- Entropía estimada: `longitud × log2(tamaño del conjunto)` (contraseña) o `palabras × log2(7776)` (frase).
- Tiempo medio de crackeo suponiendo un ataque offline de 10¹¹ intentos por segundo. Es una
  referencia, no una garantía.
- Atajo: **Espacio** genera otra.

## Créditos
Lista de palabras: [EFF Large Wordlist](https://www.eff.org/deeplinks/2016/07/new-wordlists-random-passphrases)
(Electronic Frontier Foundation, licencia [CC BY 3.0 US](https://creativecommons.org/licenses/by/3.0/us/)),
guardada sin los números de dado en `data/eff_large_wordlist.txt`.
