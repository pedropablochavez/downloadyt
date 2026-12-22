# downloadyt

Extensión para Chrome, Edge y Brave que añade un botón **Descargar** debajo del título de los videos de YouTube.

- **MP4** en cualquiera de las calidades que ofrezca el video, hasta 4K u 8K, sin recodificar.
- **MP3** a 320, 192 o 128 kbps.

Los archivos se guardan en tu carpeta `Descargas`.

## Instalación (Windows)

1. Descarga o clona este repositorio en una carpeta que no vayas a mover.
2. Abre PowerShell en esa carpeta y ejecuta:

   ```powershell
   powershell -ExecutionPolicy Bypass -File .\install.ps1
   ```

   El script instala con winget lo que falte (Node.js, ffmpeg y yt-dlp) y registra el host para tu usuario.
3. Abre `chrome://extensions`, activa el **Modo de desarrollador**, pulsa **Cargar descomprimida** y elige la carpeta `extension`.

Si mueves la carpeta, vuelve a ejecutar `install.ps1`.

## Cómo funciona

YouTube sirve el video y el audio de alta calidad por separado, y una extensión no puede unirlos por sí sola. El botón envía la petición a un pequeño programa local (`host/`), que usa [yt-dlp](https://github.com/yt-dlp/yt-dlp) para descargar y ffmpeg para unir o convertir.

## Problemas frecuentes

- **Las descargas dejan de funcionar:** YouTube cambia a menudo. Actualiza con `winget upgrade yt-dlp.yt-dlp`.
- **Un MP4 en 1440p o 4K no se abre:** esas calidades usan VP9 o AV1. Ábrelo con VLC.
- **Videos privados o con restricción de edad:** no son compatibles, porque la extensión no usa tu sesión.

## Pruebas

```powershell
npm test
```

Descarga solo contenido propio o que tengas permiso para guardar.
