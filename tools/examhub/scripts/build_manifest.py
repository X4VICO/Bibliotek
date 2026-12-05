#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
build_manifest.py — Escanea data/ y genera data/manifest.json.

El manifest es el índice que lee la web (index.html) para saber qué
asignaturas y temas existen, sin tener que listar el contenido de la
carpeta desde el navegador (GitHub Pages no permite listar directorios).

Ejecútalo cada vez que añadas, borres o cambies un archivo JSON de
preguntas en /data. Si usas el workflow de GitHub Actions incluido
(.github/workflows/build-manifest.yml) esto se hace solo al hacer
push, así que en la práctica solo necesitas: crear el JSON, git push.

Uso:
    python scripts/build_manifest.py           # asigna ids que falten y regenera
    python scripts/build_manifest.py --check   # solo comprueba que está al día (CI)
"""
import os
import sys
import json
from datetime import datetime, timezone

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_DIR = os.path.join(ROOT, "data")
MANIFEST_PATH = os.path.join(DATA_DIR, "manifest.json")

REQUIRED_KEYS = ("asignatura", "asignatura_slug", "tema", "tema_id", "test", "redaccion")
REQUIRED_KEYS_ENCRYPTED = ("asignatura", "asignatura_slug", "tema", "tema_id", "salt", "iv", "ciphertext")


def ids_de(data):
    """Lista de ids de las preguntas de test, o None si alguna no tiene."""
    if data.get("encrypted"):
        ids = data.get("test_ids")
    else:
        ids = [q.get("id") for q in data.get("test", [])]
    if not ids or not all(ids):
        return None
    return ids


def idiomas_de(data):
    """Idiomas de las preguntas del tema: ["es"] o p. ej. ["es", "en"]."""
    if data.get("encrypted"):
        return data.get("idiomas") or ["es"]
    extra = sorted({lang for q in data.get("test", []) for lang in (q.get("i18n") or {})})
    return ["es"] + [l for l in extra if l != "es"]


def validar_tema(data, ruta):
    errores = []
    if data.get("encrypted"):
        for k in REQUIRED_KEYS_ENCRYPTED:
            if k not in data:
                errores.append(f"falta la clave '{k}' (tema cifrado)")
        for k in ("test_count", "redaccion_count"):
            if k not in data:
                errores.append(f"falta la clave '{k}' (necesaria para mostrar el catálogo sin descifrar)")
        ids = data.get("test_ids")
        if ids is not None and len(ids) != data.get("test_count"):
            errores.append("test_ids no coincide con test_count")
        return errores
    for k in REQUIRED_KEYS:
        if k not in data:
            errores.append(f"falta la clave '{k}'")
    for i, p in enumerate(data.get("test", [])):
        tipo = p.get("tipo", "opcion")
        if tipo in ("matching_table", "matching_image"):
            continue
        correctas = sum(1 for o in p.get("opciones", []) if o.get("correcta"))
        if correctas == 0:
            errores.append(f"test[{i}] no tiene ninguna opción marcada como correcta")
    for i, p in enumerate(data.get("test", [])):
        for lang, tr in (p.get("i18n") or {}).items():
            if "opciones" in tr and len(tr["opciones"]) != len(p.get("opciones", [])):
                errores.append(f"test[{i}] i18n.{lang}: opciones no tiene las mismas que el original")
            if "tabla" in tr and len(tr["tabla"]) != len(p.get("tabla", [])):
                errores.append(f"test[{i}] i18n.{lang}: tabla no tiene las mismas filas que el original")
    ids = [q.get("id") for q in data.get("test", []) if q.get("id")]
    if len(ids) != len(set(ids)):
        errores.append("hay ids de pregunta repetidos en este tema")
    return errores


def main():
    check = "--check" in sys.argv
    if not check:
        sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
        from assign_ids import main as asignar_ids
        asignar_ids()

    asignaturas = {}  # slug -> {"nombre":..., "temas":[...]}
    total_test = 0
    total_red = 0
    archivos_procesados = 0
    hubo_errores = False

    for dirpath, _dirnames, filenames in os.walk(DATA_DIR):
        for fname in sorted(filenames):
            if not fname.endswith(".json") or fname == "manifest.json":
                continue
            ruta = os.path.join(dirpath, fname)
            rel = os.path.relpath(ruta, ROOT).replace(os.sep, "/")
            try:
                with open(ruta, encoding="utf-8") as f:
                    data = json.load(f)
            except Exception as e:
                print(f"  [error] {rel}: JSON inválido ({e})")
                hubo_errores = True
                continue

            errores = validar_tema(data, ruta)
            if errores:
                print(f"  [error] {rel}:")
                for e in errores:
                    print(f"      - {e}")
                hubo_errores = True
                continue

            slug = data["asignatura_slug"]
            if slug not in asignaturas:
                asignaturas[slug] = {"slug": slug, "nombre": data["asignatura"], "temas": []}

            if data.get("encrypted"):
                n_test = data.get("test_count", 0)
                n_red = data.get("redaccion_count", 0)
            else:
                n_test = len(data.get("test", []))
                n_red = len(data.get("redaccion", []))

            tema = {
                "tema_id": data["tema_id"],
                "nombre": data["tema"],
                "orden": data.get("orden", 0),
                "file": rel,
                "test_count": n_test,
                "redaccion_count": n_red,
                "encrypted": bool(data.get("encrypted")),
            }
            idiomas = idiomas_de(data)
            if idiomas != ["es"]:
                tema["idiomas"] = idiomas
            ids = ids_de(data)
            if ids:
                tema["test_ids"] = ids
            asignaturas[slug]["temas"].append(tema)
            total_test += n_test
            total_red += n_red
            archivos_procesados += 1
            if not check:
                print(f"  [ok] {rel}  ({n_test} test, {n_red} redacción)")

    if hubo_errores:
        print("\nHay errores en algunos archivos de tema. Corrígelos antes de publicar.")
        print("(el manifest se genera igualmente con los temas válidos)\n")

    lista_asignaturas = sorted(asignaturas.values(), key=lambda a: a["nombre"].lower())
    for a in lista_asignaturas:
        a["temas"].sort(key=lambda t: (t["orden"], t["nombre"]))

    manifest = {
        "generated_at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "asignaturas": lista_asignaturas,
        "totals": {
            "asignaturas": len(lista_asignaturas),
            "temas": archivos_procesados,
            "test": total_test,
            "redaccion": total_red,
        },
    }

    if check:
        try:
            with open(MANIFEST_PATH, encoding="utf-8") as f:
                actual = json.load(f)
        except Exception:
            actual = {}
        actual.pop("generated_at", None)
        esperado = dict(manifest)
        esperado.pop("generated_at", None)
        if actual != esperado or hubo_errores:
            print("data/manifest.json NO está al día (o hay temas con errores).")
            print("Ejecuta: python tools/examhub/scripts/build_manifest.py  y haz commit del resultado.")
            sys.exit(1)
        print("manifest.json al día.")
        return

    with open(MANIFEST_PATH, "w", encoding="utf-8", newline="\n") as f:
        json.dump(manifest, f, ensure_ascii=False, indent=2)
        f.write("\n")

    print(f"\nManifest generado: {len(lista_asignaturas)} asignatura(s), "
          f"{archivos_procesados} tema(s), {total_test} preguntas test, "
          f"{total_red} preguntas de redacción.")
    print(f"-> {os.path.relpath(MANIFEST_PATH, ROOT)}")


if __name__ == "__main__":
    main()