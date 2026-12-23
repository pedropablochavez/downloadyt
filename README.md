# downloadyt

Extensión para Chrome, Edge y Brave que añade un botón **Descargar** debajo del título de los videos de YouTube.

- **MP4** en cualquiera de las calidades que ofrezca el video, hasta 4K u 8K, sin recodificar.
- **MP3** a 320, 192 o 128 kbps.

Los archivos se guardan en tu carpeta `Descargas`.

## Instalación (Windows)

1. Abre **PowerShell** desde el menú Inicio, pega esta línea y pulsa Enter:

   ```powershell
   powershell -ExecutionPolicy Bypass -c "irm https://raw.githubusercontent.com/pedropablochavez/downloadyt/main/get.ps1 | iex"
   ```

   Descarga la extensión en la carpeta `downloadyt` de tu usuario, instala lo que falte (Node.js, ffmpeg y yt-dlp) y te muestra la carpeta ya seleccionada. Puedes leer antes [lo que ejecuta](get.ps1).
2. Abre `chrome://extensions`, activa el **Modo de desarrollador** y arrastra esa carpeta a la página.

Recarga YouTube y listo. No borres la carpeta: el navegador la usa.

**Para actualizar**, pega la misma línea y pulsa el botón de recargar de la extensión en `chrome://extensions`.

<details>
<summary>Instalar con el ZIP, sin pegar comandos</summary>

1. [Descarga el ZIP](https://github.com/pedropablochavez/downloadyt/archive/refs/heads/main.zip). Antes de descomprimirlo, haz clic derecho sobre él, entra en **Propiedades**, marca **Desbloquear** (si aparece) y pulsa **Aceptar**.
2. Descomprímelo en un lugar donde lo vayas a dejar y haz doble clic en `instalar.bat`.
3. Arrastra la carpeta que aparece seleccionada a `chrome://extensions`, con el **Modo de desarrollador** activado.

Si mueves la carpeta, repite los pasos 2 y 3.

</details>

## Cómo funciona

YouTube sirve el video y el audio de alta calidad por separado, y una extensión no puede unirlos por sí sola. El botón envía la petición a un pequeño programa local (`host/`), que el instalador registra en tu usuario. Ese programa usa Node.js, [yt-dlp](https://github.com/yt-dlp/yt-dlp) para descargar y ffmpeg para unir o convertir.

## Problemas frecuentes

- **«Control Inteligente de Aplicaciones ha bloqueado un archivo»:** instala con la línea de PowerShell, o desbloquea el ZIP antes de descomprimirlo.
- **Aparece «Falta un paso» o «No se pudo abrir el host»:** repite el paso 1 de la instalación y vuelve a intentarlo.
- **Actualizaste desde una versión que usaba la carpeta `extension`:** quita la extensión anterior y repite la instalación.
- **Las descargas dejan de funcionar:** YouTube cambia a menudo. Actualiza con `winget upgrade yt-dlp.yt-dlp`.
- **Un MP4 en 1440p o 4K no se abre:** esas calidades usan VP9 o AV1. Ábrelo con VLC.
- **Videos privados o con restricción de edad:** no son compatibles, porque la extensión no usa tu sesión.

## Pruebas

```powershell
npm test
```

Descarga solo contenido propio o que tengas permiso para guardar.
