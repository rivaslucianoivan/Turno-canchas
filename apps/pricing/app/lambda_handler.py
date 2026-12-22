"""Entrada para AWS Lambda: recibe el evento de API Gateway y se lo pasa a FastAPI."""

from mangum import Mangum

from app.main import app

# lifespan: tareas de FastAPI al encender y apagar. Este servicio no tiene ninguna.
handler = Mangum(app, lifespan="off")
