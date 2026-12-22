"""Prueba el paquete real dentro de la imagen oficial de Lambda.

Enciende el emulador de AWS, le envía eventos como los de API Gateway y revisa las respuestas.
"""

import json
import re
import subprocess
import time
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.request import urlopen

URL = "http://127.0.0.1:8080/2015-03-31/functions/function/invocations"
HERE = Path(__file__).parent
EVENT = json.loads((HERE / "event.json").read_text())
# La entrada se lee de la plantilla: si ahí está mal escrita, la prueba falla
HANDLER = re.search(r"Handler: (\S+)", (HERE / "template.yaml").read_text())[1]


def invoke(event: dict) -> dict:
    for _ in range(50):
        try:
            with urlopen(URL, json.dumps(event).encode(), timeout=20) as response:
                return json.load(response)
        except HTTPError as error:
            raise SystemExit("ERROR: la función no pudo arrancar, ver el detalle arriba") from error
        except URLError:  # el emulador todavía está arrancando
            time.sleep(0.1)
    raise SystemExit("ERROR: el emulador de Lambda no arrancó")


def check(name: str, actual: object, expected: object) -> None:
    if actual != expected:
        raise SystemExit(f"ERROR: {name}\n  esperado: {expected}\n  recibido: {actual}")
    print(f"OK    {name}", flush=True)


# Sin esto, el primer pedido tarda más del doble y la API principal deja de esperar
check("viene compilado", any(Path("/var/task/fastapi").rglob("*.pyc")), True)

emulator = subprocess.Popen(["/lambda-entrypoint.sh", HANDLER])
try:
    response = invoke(EVENT)
    check("cotiza un turno", response.get("statusCode"), 200)
    check("calcula el total", json.loads(response["body"])["total_price"], "56000.00")

    response = invoke({**EVENT, "body": '{"base_price": "40000.00"}'})
    check("rechaza un pedido incompleto", response.get("statusCode"), 422)
finally:
    emulator.terminate()
print("Todas las pruebas del paquete de Lambda pasaron.")
