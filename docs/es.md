# SecurPost

Conecte su buzón inteligente SecurPost a Gladys

## Instalación

1. En Gladys, abra **Integraciones** y luego la tienda de integraciones externas.
2. Busque **SecurPost** y haga clic en **Instalar**.
3. Espere a que arranque el contenedor: la integración aparece en la lista.

## Configuración

> **Limitación actual.** SecurPost aún no ofrece un inicio de sesión para Gladys ni una forma documentada de obtener un token de API. Mientras tanto, la integración solo funciona para quienes ya tienen un token de acceso a la API de SecurPost, y ese token caduca. Un botón «Conectar» lo sustituirá en cuanto SecurPost lo permita.

Abra la pestaña **Configuración** y rellene:

- **Token de acceso**: un token de acceso temporal a la API de SecurPost. Sustitúyalo cuando caduque.
- **Solo este buzón (id)**: opcional. Déjelo vacío para encontrar todos los buzones de su cuenta.
- **Dirección de la API**: deje el valor por defecto salvo indicación contraria.
- **Intervalo de actualización**: frecuencia de lectura del buzón (mínimo 60 s).

Guarde y use **Probar la conexión**. La integración funciona a través de la nube de SecurPost, así que Gladys necesita conexión a internet.

## Uso

Una vez configurada, lance una búsqueda: cada buzón de su cuenta aparece con su nombre de SecurPost. Añádalo a Gladys para obtener:

- **Mail present** (correo presente) y **Mail waiting** (número de entregas en espera);
- **Content** (contenido): la última detección, `letter` (carta), `parcel` (paquete), `empty` (vacío) o `unknown` (desconocido);
- **Door open** (puerta abierta), según el último evento del buzón;
- **Battery** (batería) y **Battery low** (batería baja).

La insignia del dispositivo pasa a «inaccesible» cuando el buzón pierde la conexión con SecurPost.

¿Añadió el buzón con la versión 1.1.0? Lance una búsqueda y actualice el dispositivo para obtener las nuevas funciones.

## Escenas y paneles

- **Disparadores**: _Correo recibido_ (con cada nueva entrega, con un filtro carta / paquete), _Buzón vaciado_, _Batería baja_ y _Buzón desconectado_. Variables: `battery`, `mail_count` y `content`.
- **Acción**: _Revisar el buzón_ lee el buzón ahora y devuelve `mail_present`, `door_open`, `battery`, `mail_count` y `content`. Elija el buzón si tiene varios. Nunca emite un disparador.
- **Widget**: _Buzón_ muestra los correos en espera, la batería, la última detección y un botón de actualización. Elija el buzón en sus ajustes.

El buzón se lee según el intervalo de actualización: un disparador puede llegar con ese retraso, y el correo entregado y retirado entre dos lecturas no se detecta.

## Solución de problemas

- **«SecurPost ha rechazado el token de acceso»**: el token es incorrecto o ha caducado, indique uno nuevo.
- **«No se puede acceder a la nube de SecurPost»**: compruebe la conexión a internet de Gladys. La integración vuelve a intentarlo cada minuto.
- **No se encuentra ningún buzón**: compruebe que está vinculado en la aplicación de SecurPost y que el id del buzón está vacío.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abra un issue en el [repositorio de GitHub](https://github.com/gboulvin/gladys-securpost/issues).
