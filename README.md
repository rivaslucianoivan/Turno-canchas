# TurnoCancha

[![CI](https://github.com/rivaslucianoivan/Turno-canchas/actions/workflows/ci.yml/badge.svg)](https://github.com/rivaslucianoivan/Turno-canchas/actions/workflows/ci.yml)

Sistema de reservas de canchas de fútbol y pádel. Los clientes ven los turnos libres con su precio, reservan y cancelan; el administrador maneja la agenda y las canchas. Es un proyecto de aprendizaje fullstack con Python y Node.js.

> **Estado:** en desarrollo. Ya se puede usar completo en una PC. El servicio de precios está preparado para AWS Lambda y probado en el emulador oficial; falta publicarlo.

![Turnos de un sábado, con el precio de cada horario y los ocupados tachados](docs/capturas/inicio.png)

| Turnos en el celular | Confirmar una reserva | Mis reservas |
|---|---|---|
| ![Turnos de pádel en un celular](docs/capturas/celular-turnos.png) | ![Resumen del turno antes de confirmarlo](docs/capturas/celular-reservar.png) | ![Lista de reservas propias con el botón para cancelar](docs/capturas/celular-mis-reservas.png) |

<details>
<summary>Ver la agenda del administrador</summary>

![Agenda de un día con horario, cancha, cliente y precio de cada reserva](docs/capturas/agenda.png)

</details>

## Tecnologías

| Parte | Tecnologías | Carpeta |
|---|---|---|
| Web | Next.js, React, TypeScript, HTML y CSS | [apps/web](apps/web) |
| API principal | Node.js, NestJS, TypeORM | [apps/api](apps/api) |
| Servicio de precios | Python, FastAPI | [apps/pricing](apps/pricing) |
| Base de datos | PostgreSQL, migraciones en SQL | [db](db) |
| Pruebas | pytest, Vitest, Supertest | En cada parte |
| Integración continua | Docker, GitHub Actions | [.github/workflows](.github/workflows) |
| Nube | AWS Lambda, API Gateway, AWS SAM | [template.yaml](apps/pricing/template.yaml) |

## Arquitectura

```mermaid
flowchart LR
    browser["Navegador"] --> web["Web<br/>Next.js"]
    web -->|REST| api["API principal<br/>NestJS"]
    api --> db[("PostgreSQL")]
    api -->|REST| pricing["Servicio de precios<br/>FastAPI"]
```

## Cómo levantarlo

Necesitás [Docker Desktop](https://www.docker.com/products/docker-desktop/).

1. Descargá el proyecto y entrá a su carpeta:

```
git clone https://github.com/rivaslucianoivan/Turno-canchas.git
cd Turno-canchas
```

2. Copiá `.env.example` como `.env` y cambiá la contraseña y `JWT_SECRET`.
3. Levantá los servicios y prepará los datos:

```
docker compose up -d --wait
docker compose run --rm migrate
docker compose run --rm seed
```

4. Entrá a <http://localhost:3000>.

| Comando | Qué hace |
|---|---|
| `docker compose run --rm db-test` | Prueba las reglas de la base sin dejar datos |
| `docker compose run --rm --build web-test` | Revisa estilo y tipos, y corre las pruebas unitarias de la web |
| `docker compose run --rm --build api-test` | Revisa estilo y tipos, y corre las pruebas de la API en una base aparte |
| `docker compose run --rm --build pricing-test` | Revisa el estilo y corre las pruebas del servicio de precios |
| `docker compose run --rm --build lambda-test` | Arma el paquete para AWS Lambda y lo prueba en el emulador oficial, sin cuenta de AWS |
| `docker compose up -d --build` | Aplica los cambios hechos en el código |
| `docker compose exec db psql -U turnocancha turnocancha` | Abre una consola SQL (salís con `\q`) |
| `docker compose down` | Apaga los servicios y conserva los datos |

## Integración continua

En cada pull request y en cada cambio a `main`, [GitHub Actions](.github/workflows/ci.yml) ejecuta estas tareas en paralelo, cada una en una máquina limpia:

| Tarea | Qué comprueba |
|---|---|
| `pricing-test` | Estilo y pruebas del servicio de precios |
| `lambda-test` | Que la plantilla de AWS sea válida y el paquete funcione en la imagen oficial de Lambda |
| `api-test` | Estilo, tipos y pruebas de la API, con PostgreSQL y el servicio de precios reales |
| `web-test` | Estilo, tipos y pruebas unitarias de la web |
| `sistema-completo` | Que siguiendo este README el sistema arranque, la base cumpla sus reglas y la web muestre las canchas |

Son los mismos comandos de la tabla anterior, así que un error se puede repetir en cualquier PC.

## Web

| Página | Quién puede verla | Qué permite |
|---|---|---|
| `/` | Cualquiera | Ver turnos y precios por día y deporte |
| `/ingresar`, `/registrarse` | Cualquiera | Iniciar sesión o crear una cuenta |
| `/reservar` | Con sesión | Revisar y confirmar un turno |
| `/mis-reservas` | Con sesión | Ver y cancelar las reservas propias |
| `/admin` | Administrador | Ver y cancelar las reservas de un día |
| `/admin/canchas` | Administrador | Agregar, modificar y desactivar canchas |

## API principal

Con el proyecto levantado, la documentación interactiva está en <http://localhost:3001/docs>.

| Ruta | Quién puede usarla | Qué hace |
|---|---|---|
| `POST /v1/auth/register` | Cualquiera | Crea una cuenta de cliente |
| `POST /v1/auth/login` | Cualquiera | Inicia sesión y devuelve un token |
| `GET /v1/auth/me` | Con sesión | Datos de la cuenta |
| `GET /v1/courts` | Cualquiera | Canchas activas |
| `GET /v1/courts/:id/availability?date=` | Cualquiera | Turnos de un día, con precio |
| `POST /v1/bookings` | Con sesión | Reserva un turno |
| `GET /v1/bookings/mine` | Con sesión | Reservas propias |
| `POST /v1/bookings/:id/cancel` | Dueño o administrador | Cancela una reserva |
| `GET /v1/bookings?date=` | Administrador | Reservas de un día |
| `GET /v1/courts/all` | Administrador | Todas las canchas, también las desactivadas |
| `POST /v1/courts`, `PATCH /v1/courts/:id` | Administrador | Crea o modifica canchas |

Para tener un administrador, registrate como cliente, cambiá tu rol con este comando y volvé a iniciar sesión:

```
docker compose exec db psql -U turnocancha turnocancha -c "UPDATE users SET role = 'admin' WHERE email = 'tu@email.com'"
```

## Servicio de precios

Con el proyecto levantado, la documentación interactiva está en <http://localhost:8001/docs>.

`POST /v1/quotes` recibe el precio base, el inicio del turno y el momento de la reserva:

```json
{
  "base_price": "40000.00",
  "starts_at": "2030-01-12T20:00:00-03:00",
  "booked_at": "2030-01-10T15:00:00-03:00"
}
```

Devuelve el total y el detalle de cada ajuste:

```json
{
  "base_price": "40000.00",
  "adjustments": [
    { "code": "peak_hours", "percent": 25, "amount": "10000.00" },
    { "code": "weekend", "percent": 15, "amount": "6000.00" }
  ],
  "total_price": "56000.00"
}
```

| Regla | Ajuste |
|---|---|
| El turno empieza desde las 18:00 y antes de las 23:00 | +25 % |
| Sábado o domingo | +15 % |
| Se reserva con 7 días (168 horas) o más de anticipación | −10 % |

Los porcentajes se suman y se aplican sobre el precio base, según la hora local de la cancha.

`POST /v1/quotes/batch` cotiza hasta 100 turnos de una cancha en un solo pedido.

### En AWS

El mismo código puede correr en AWS sin un servidor encendido:

```mermaid
flowchart LR
    api["API principal"] -->|HTTPS| gateway["API Gateway"]
    gateway -->|evento| mangum["Mangum"]
    subgraph lambda ["Función Lambda"]
        mangum --> app["FastAPI"]
    end
```

- [template.yaml](apps/pricing/template.yaml) describe lo que se crea: la entrada pública, la función y sus registros.
- [lambda_handler.py](apps/pricing/app/lambda_handler.py) conecta Lambda con FastAPI.
- `PRICING_URL`, en el archivo `.env`, le indica a la API principal qué servicio de precios usar.

## Modelo de datos

```mermaid
erDiagram
    users ||--o{ bookings : hace
    courts ||--o{ bookings : recibe
    users {
        uuid id PK
        citext email UK
        text full_name
        text password_hash
        text role "customer o admin"
    }
    courts {
        uuid id PK
        text name UK
        text sport "football o padel"
        numeric base_price
        time opens_at
        time closes_at
        int slot_minutes
        boolean is_active
    }
    bookings {
        uuid id PK
        uuid court_id FK
        uuid user_id FK
        timestamptz starts_at
        timestamptz ends_at
        numeric total_price
        text status "confirmed o cancelled"
        timestamptz cancelled_at
    }
```

La base impide que una cancha tenga dos reservas confirmadas que se superpongan, aunque lleguen al mismo tiempo. Los motivos de esta y otras elecciones están en [docs/decisiones.md](docs/decisiones.md).

## Etapas

- [x] 1. Repositorio, Docker y modelo de datos
- [x] 2. Servicio de precios: FastAPI y pytest
- [x] 3. API principal: NestJS (usuarios, canchas y reservas)
- [x] 4. Web: Next.js, React y TypeScript
- [x] 5. Integración continua con GitHub Actions
- [ ] 6. Servicio de precios en AWS Lambda y API Gateway
