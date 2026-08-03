# Aplicativo Especialidades

App web para **ver** y **descargar** los archivos de una carpeta pública de Google Drive.

Muestra archivos y subcarpetas, permite navegar entre ellas, buscar por nombre,
ver una vista previa dentro de la misma página y descargar cada archivo.

No necesita servidor: es una página web estática que puedes publicar gratis en
GitHub Pages.

---

## Puesta en marcha (2 pasos)

### 1) Obtener una API key de Google

La app lee la carpeta con la API de Google Drive, que requiere una "API key"
(gratuita). Solo hay que crearla una vez:

1. Entra a <https://console.cloud.google.com/>.
2. Arriba, crea un proyecto nuevo (botón "Proyecto nuevo") o usa uno existente.
3. Ve al menú **APIs y servicios → Biblioteca**, busca **"Google Drive API"**
   y pulsa **Habilitar**.
4. Ve a **APIs y servicios → Credenciales → Crear credenciales → Clave de API**.
5. Copia la clave que aparece (algo como `AIzaSy...`).
6. (Recomendado) Pulsa **Restringir clave** y, en "Restricciones de API",
   selecciona solo **Google Drive API**. Así la clave solo sirve para esto.

### 2) Pegar el ID de la carpeta y la API key

Abre el archivo [`config.js`](./config.js) y rellena los dos valores:

```js
window.APP_CONFIG = {
  FOLDER_ID: "142bg7xXKPkfS2Lafgl5rJgqJiahC8NHw", // ya está puesto
  API_KEY: "AIzaSy...",  // <-- pega aquí tu API key
  TITULO: "Especialidades",
};
```

> El **ID de la carpeta** es la parte final del link de Drive. Para
> `https://drive.google.com/drive/folders/142bg7xXKPkfS2Lafgl5rJgqJiahC8NHw`
> el ID es `142bg7xXKPkfS2Lafgl5rJgqJiahC8NHw` (ya está configurado).

**Importante:** la carpeta de Drive debe estar compartida como
**"Cualquier persona con el enlace"** (rol *Lector*). Si no, la API no podrá
leerla. Para revisarlo: en Drive, clic derecho sobre la carpeta → *Compartir* →
en "Acceso general" elige *Cualquier persona con el enlace*.

---

## Probar en tu computador

Como es una página estática, basta con abrir un pequeño servidor local
(abrir el `index.html` directamente con doble clic puede fallar por seguridad
del navegador). Con Python:

```bash
# dentro de la carpeta del proyecto
python3 -m http.server 8000
```

Luego abre <http://localhost:8000> en el navegador.

---

## Publicar gratis en GitHub Pages

1. Sube estos archivos a tu repositorio de GitHub (ya están en él).
2. En GitHub, ve a **Settings → Pages**.
3. En "Build and deployment", elige **Source: Deploy from a branch**.
4. Selecciona la rama (por ejemplo `main`) y la carpeta `/root`, y **Save**.
5. En un par de minutos tu app estará en:
   `https://<tu-usuario>.github.io/aplicativo-especialidades/`

> Nota: al publicar, la API key queda visible en `config.js`. No es un problema
> grave si la restringiste solo a *Google Drive API* (paso 1.6), porque solo
> sirve para leer carpetas públicas de Drive. Aun así, conviene además
> restringirla por "Referrers HTTP" a tu dominio de GitHub Pages en la consola
> de Google.

---

## Archivos del proyecto

| Archivo        | Para qué sirve                                        |
| -------------- | ----------------------------------------------------- |
| `index.html`   | Estructura de la página.                              |
| `styles.css`   | Estilos (colores, tarjetas, modo claro/oscuro).       |
| `app.js`       | Lógica: lee Drive, muestra archivos, ver y descargar. |
| `config.js`    | **Tu configuración**: ID de carpeta y API key.        |

---

## Preguntas frecuentes

**¿Los usuarios tienen que iniciar sesión?**
No. Al ser una carpeta pública, cualquiera puede ver y descargar sin cuenta.

**¿Se ven las subcarpetas?**
Sí. Puedes entrar a las subcarpetas y volver con la ruta de arriba (migas de pan).

**Un documento de Google (Docs/Sheets/Slides), ¿cómo se descarga?**
Se descarga automáticamente convertido a PDF. Los demás archivos (PDF, imágenes,
Word, Excel, vídeos, etc.) se descargan en su formato original.

**La vista previa de algún archivo sale en blanco.**
Algunos formatos poco comunes no tienen vista previa en Drive. En ese caso usa
el botón **"Abrir en Drive"** dentro del visor, o **Descargar**.
