=========================================================================
      AVENTURA ENTRE ZONAS - CARPETA DE AUDIO PERSONALIZADO
=========================================================================

En esta carpeta puedes colocar tus propios archivos de audio para modificar los efectos de sonido y música de las interacciones del juego en formato .mp3 o .wav.

El juego está diseñado con una arquitectura híbrida: si colocas los archivos correspondientes a continuación, el motor cargará tus sonidos externos y los reproducirá. Si decides dejarlos vacíos o borrarlos, el juego utilizará automáticamente el sintetizador de audio procedimental integrado en la Web Audio API (evitando errores de carga y asegurando que siempre se escuchen efectos).

-------------------------------------------------------------------------
1. NOMBRES DE ARCHIVOS Y FORMATOS COMPATIBLES
-------------------------------------------------------------------------

Coloca tus archivos con los siguientes nombres exactos dentro de esta carpeta (assets/audio/):

- click.mp3    : Sonido para clicks de menús y botones.
- move.mp3     : Sonido para el movimiento de la ficha tras tirar el dado.
- hit.mp3      : Sonido para golpes y ataques en combate.
- shield.mp3   : Sonido al defenderse o generar escudos de combate.
- heal.mp3     : Sonido para sanación con pociones y compras de tienda.
- levelup.mp3  : Sonido al subir de nivel o al lograr un golpe crítico.
- death.mp3    : Sonido de Game Over al ser derrotado.

Formatos recomendados: .mp3, .wav o .ogg.

-------------------------------------------------------------------------
2. NOTAS DE COMPATIBILIDAD
-------------------------------------------------------------------------
- Asegúrate de que los archivos sean cortos (los sonidos de efectos suelen durar menos de 2 segundos).
- Si usas un servidor web local (ej. npm run dev), los archivos se cargarán de forma asíncrona mediante peticiones HTTP. Si abres el index.html directamente con doble clic en ciertos navegadores estrictos sin un servidor activo, las políticas de seguridad (CORS) podrían impedir la carga de archivos locales; en ese caso, el sintetizador de fallback tomará el control automáticamente sin interrumpir el juego.
