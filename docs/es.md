# SecurPost

Conecte su buzón inteligente SecurPost a Gladys

## Instalación

1. En Gladys, abra **Integraciones** y luego la tienda de integraciones externas.
2. Busque **SecurPost** y haga clic en **Instalar**.
3. Espere a que arranque el contenedor: la integración aparece en la lista.

## Configuración

Abra la pestaña **Configuración** y rellene:

- **Token de API**: el token personal de su cuenta SecurPost.
- **Id del buzón**: el identificador de su buzón en SecurPost. Cambiarlo crea un nuevo dispositivo.
- **Dirección de la API**: deje el valor por defecto salvo indicación contraria.
- **Intervalo de actualización**: frecuencia de lectura del buzón (mínimo 60 s).

Guarde y use **Probar la conexión**. La integración funciona a través de la nube de SecurPost, así que el buzón necesita conexión a internet.

## Uso

Una vez configurada, lance una búsqueda: aparece el dispositivo **SecurPost mailbox** con tres funciones: correo presente, puerta abierta y batería. Añádalo a sus paneles.

## Escenas y paneles

- **Disparadores**: _Correo recibido_, _Buzón vaciado_, _Batería baja_ y _Buzón desconectado_, emitidos cuando el buzón cambia de estado (variable: `battery`).
- **Acción**: _Revisar el buzón_ lee el buzón ahora y devuelve `mail_present`, `door_open` y `battery`. Nunca emite un disparador.
- **Widget**: _Buzón_ muestra la presencia de correo y la batería, con un botón de actualización.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abra un issue en el [repositorio de GitHub](https://github.com/gboulvin/gladys-securpost/issues).
