#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
assign_ids.py — Da un "id" estable a cada pregunta de test que no lo tenga.

El progreso de la web (aciertos/fallos) se guarda por id de pregunta, así que
con ids estables puedes reordenar, insertar o borrar preguntas de un tema sin
que se desajusten las estadísticas de las demás.

Solo toca archivos en texto plano (los cifrados se saltan: descífralos antes).
build_manifest.py lo ejecuta solo, así que normalmente no hace falta llamarlo.

Uso:
    python scripts/assign_ids.py                 # todos los temas de data/
    python scripts/assign_ids.py data/redes-iii  # una carpeta o un archivo
"""
import os
import sys
import json
import secrets
import string

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ALFABETO = string.ascii_lowercase + string.digits


def nuevo_id(usados):
    while True:
        qid = "q" + "".join(secrets.choice(ALFABETO) for _ in range(6))
        if qid not in usados:
            usados.add(qid)
            return qid


def asignar(ruta):
    """Devuelve el nº de ids añadidos (0 si no hacía falta o está cifrado)."""
    with open(ruta, encoding="utf-8") as f:
        data = json.load(f)
    if data.get("encrypted"):
        return 0
    test = data.get("test", [])
    usados = {q["id"] for q in test if q.get("id")}
    añadidos = 0
    for q in test:
        if not q.get("id"):
            q["id"] = nuevo_id(usados)
            añadidos += 1
    if añadidos:
        # El id va primero en cada pregunta para que se lea bien en el JSON
        data["test"] = [{"id": q["id"], **{k: v for k, v in q.items() if k != "id"}} for q in test]
        with open(ruta, "w", encoding="utf-8", newline="\n") as f:
            json.dump(data, f, ensure_ascii=False, indent=2)
            f.write("\n")
    return añadidos


def archivos(objetivo):
    if os.path.isfile(objetivo):
        return [objetivo]
    out = []
    for dirpath, _d, files in os.walk(objetivo):
        for fn in sorted(files):
            if fn.endswith(".json") and fn != "manifest.json":
                out.append(os.path.join(dirpath, fn))
    return out


def main():
    objetivo = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, "data")
    total = 0
    for ruta in archivos(objetivo):
        n = asignar(ruta)
        if n:
            print(f"  [ids] {os.path.relpath(ruta, ROOT)}: {n} id(s) nuevo(s)")
        total += n
    return total


if __name__ == "__main__":
    main()
