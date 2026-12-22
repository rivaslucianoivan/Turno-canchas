# Decisiones técnicas

## Las reservas superpuestas las rechaza la base de datos

Si la API consultara "¿está libre?" y después insertara, dos pedidos simultáneos podrían ver el turno libre y guardarse los dos. La restricción `bookings_no_overlap` hace que PostgreSQL acepte uno solo. Las reservas canceladas no cuentan, así que cancelar libera el horario.

**Costo:** requiere la extensión `btree_gist` y ata el proyecto a PostgreSQL.

## Dos backends

Para una aplicación de este tamaño alcanzaría con uno. Se separaron para practicar NestJS y FastAPI, y la comunicación entre servicios. El cálculo de precios es la parte más fácil de separar porque no guarda datos: recibe información y devuelve un precio. Por eso también se adapta bien a AWS Lambda.

**Costo:** más configuración, y la API tiene que contemplar que el servicio de precios no responda.

## Migraciones en SQL

Los cambios de la base se escriben en SQL y los aplica [dbmate](https://github.com/amacneil/dbmate). Así el esquema no depende de Node ni de Python, y se pueden usar funciones propias de PostgreSQL, como la restricción anterior.

Una migración ya publicada no se modifica: se agrega otra.

## Fechas con zona horaria, dinero sin decimales flotantes

- `timestamptz` guarda el instante exacto; la hora local se resuelve al mostrarla.
- `numeric` evita los errores de redondeo de `float`.
- `bookings.total_price` guarda el precio del momento de la reserva, para que un cambio de tarifa no altere las anteriores.

## Las reglas de precio no conocen HTTP

`app/pricing.py` solo calcula, `app/schemas.py` valida los datos y `app/main.py` los conecta con FastAPI. Así las reglas se prueban sin levantar un servidor, y el mismo código corre en un contenedor y en AWS Lambda.

Los precios viajan como texto (`"56000.00"`) porque JSON no distingue decimales exactos y algunos lenguajes, como JavaScript, los leerían como `float`.

**Costo:** los porcentajes están en el código, así que cambiarlos requiere publicar una versión nueva.

## La API no pregunta si el turno está libre: intenta guardarlo

Al reservar, la API guarda directamente y, si `bookings_no_overlap` lo rechaza, responde `409 Conflict`. Una prueba envía 10 pedidos simultáneos y verifica que se acepte uno solo.

## Toda ruta es privada salvo que se indique lo contrario

Dos controles se aplican a toda la API: uno verifica la sesión y otro, el rol. Las rutas abiertas se marcan con `@Public()`. Si alguien olvida una marca, la ruta queda cerrada y no expuesta.

Las contraseñas se guardan con Argon2id, y las sesiones son tokens JWT firmados que vencen en una hora.

**Costo:** el rol viaja en el token, así que un cambio de rol se aplica recién al volver a iniciar sesión.

## Un pedido de precios por día, no uno por turno

La disponibilidad de un día necesita hasta 14 precios con las canchas de ejemplo. Se piden todos juntos con `/v1/quotes/batch`, en lugar de hacer una llamada por cada uno.

Si el servicio de precios falla o tarda más de 2 segundos, la API responde `503` y no guarda la reserva.

## El navegador nunca ve el token de sesión

La web guarda el token en una cookie `httpOnly`, que el JavaScript de la página no puede leer. Los pedidos a la API los hace el servidor de Next.js, así que la API no necesita aceptar pedidos desde el navegador (CORS).

Ocultar el panel a quien no es administrador es solo una comodidad: el permiso lo controla la API en cada pedido.

**Costo:** cada pedido pasa por un servidor más.

## Las páginas se arman en el servidor

Los turnos cambian todo el tiempo, así que cada visita pide datos nuevos y no se guardan copias. Solo son componentes de cliente los que necesitan interacción, como los formularios y el menú. El día y el deporte elegidos van en la dirección, para poder compartir el enlace.

## CSS propio en lugar de una librería

Cada componente tiene su archivo de estilos (CSS Modules), y los colores y tamaños comunes son variables. Se eligió para practicar CSS.

## Pruebas contra servicios reales

Las pruebas de punta a punta usan PostgreSQL y el servicio de precios de verdad, porque las reglas más importantes viven ahí. Corren en una base separada, `turnocancha_test`.

**Costo:** son más lentas que con reemplazos simulados.

## Solo el servicio de precios va a Lambda

Lambda ejecuta el código cuando llega un pedido y cobra por ese uso, sin un servidor encendido todo el tiempo. Se adapta bien al servicio de precios porque responde rápido y no guarda datos.

La API principal mantiene conexiones abiertas con PostgreSQL. En Lambda cada copia de la función abriría las suyas y podría agotar las que admite la base, así que haría falta sumar otra pieza para administrarlas.

**Costo:** si nadie la usó por un rato, la función tarda más en responder el primer pedido (arranque en frío).

## El paquete lleva Python precompilado

La API principal espera el precio hasta 2 segundos. En el emulador, con el procesador limitado a lo que Lambda asigna con 1024 MB, la función arrancó en 1,3 segundos con Python precompilado y en 3 sin precompilar. Por eso `UvCompileBytecode` está activado y una prueba controla que siga así.

**Costo:** el paquete pesa más. La medición es local: el tiempo real en AWS todavía no se midió.

## GitHub ejecuta los mismos comandos que una PC

El workflow no instala Node ni Python: usa `docker compose`, igual que el README. Así las versiones son las mismas en los dos lados y un error se puede repetir sin adivinar. Una de las tareas levanta el sistema completo desde cero, así que también avisa si las instrucciones del README dejan de funcionar.

El workflow solo tiene permiso para leer el código y no usa contraseñas reales: toma los valores de `.env.example`.

**Costo:** arma las imágenes de Docker en cada ejecución, y eso tarda más que instalar las herramientas directamente.

## Límites conocidos

- No hay límite de intentos de inicio de sesión. Haría falta antes de publicarlo en internet.
- En AWS, el servicio de precios sería público: no pide identificación. No expone datos privados, y API Gateway limita la cantidad de pedidos.
- La sesión vence en una hora y no se renueva sola.
- Los listados no tienen paginación.
- La web tiene pruebas unitarias, pero no pruebas automáticas en un navegador. El recorrido completo se revisó a mano.
- Una cancha no puede cerrar después de medianoche.
- La base no controla que la reserva esté dentro del horario de la cancha. Esa validación la hace la API.
