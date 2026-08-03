(function () {
  "use strict";

  const cfg = window.APP_CONFIG || {};
  const FOLDER_MIME = "application/vnd.google-apps.folder";
  const GOOGLE_DOC_MIMES = {
    "application/vnd.google-apps.document": "application/pdf",
    "application/vnd.google-apps.spreadsheet": "application/pdf",
    "application/vnd.google-apps.presentation": "application/pdf",
    "application/vnd.google-apps.drawing": "application/pdf",
  };

  const els = {
    title: document.getElementById("app-title"),
    content: document.getElementById("content"),
    breadcrumb: document.getElementById("breadcrumb"),
    search: document.getElementById("search"),
    viewer: document.getElementById("viewer"),
    viewerFrame: document.getElementById("viewer-frame"),
    viewerTitle: document.getElementById("viewer-title"),
    viewerOpen: document.getElementById("viewer-open"),
  };

  // Ruta de navegación: [{id, name}]
  let path = [];
  // Cache de items por carpeta para no repetir peticiones.
  const cache = {};
  let currentItems = [];

  document.title = cfg.TITULO || "Archivos";
  els.title.textContent = cfg.TITULO || "Archivos";

  // ---------- Validación de configuración ----------
  function configError() {
    if (!cfg.FOLDER_ID || cfg.FOLDER_ID.indexOf("PEGA_AQUI") === 0) {
      return "Falta el ID de la carpeta. Edita config.js y coloca el ID de tu carpeta de Google Drive.";
    }
    if (!cfg.API_KEY || cfg.API_KEY.indexOf("PEGA_AQUI") === 0) {
      return "Falta la API key. Edita config.js y coloca tu API key de Google (ver README.md).";
    }
    return null;
  }

  // ---------- Peticiones a la API de Drive ----------
  async function fetchFolder(folderId) {
    if (cache[folderId]) return cache[folderId];

    const files = [];
    let pageToken = "";
    do {
      const params = new URLSearchParams({
        q: `'${folderId}' in parents and trashed = false`,
        key: cfg.API_KEY,
        fields:
          "nextPageToken, files(id, name, mimeType, size, modifiedTime, thumbnailLink, webViewLink, iconLink)",
        pageSize: "1000",
        orderBy: "folder,name_natural",
        supportsAllDrives: "true",
        includeItemsFromAllDrives: "true",
      });
      if (pageToken) params.set("pageToken", pageToken);

      const res = await fetch(
        "https://www.googleapis.com/drive/v3/files?" + params.toString()
      );
      const data = await res.json();
      if (!res.ok) {
        const msg =
          (data.error && data.error.message) || "Error al leer la carpeta.";
        throw new Error(msg);
      }
      files.push(...(data.files || []));
      pageToken = data.nextPageToken || "";
    } while (pageToken);

    cache[folderId] = files;
    return files;
  }

  // ---------- Utilidades ----------
  function isFolder(item) {
    return item.mimeType === FOLDER_MIME;
  }

  function formatSize(bytes) {
    if (!bytes) return "";
    const b = Number(bytes);
    if (isNaN(b)) return "";
    const units = ["B", "KB", "MB", "GB", "TB"];
    let i = 0,
      n = b;
    while (n >= 1024 && i < units.length - 1) {
      n /= 1024;
      i++;
    }
    return `${n.toFixed(n < 10 && i > 0 ? 1 : 0)} ${units[i]}`;
  }

  function formatDate(iso) {
    if (!iso) return "";
    try {
      return new Date(iso).toLocaleDateString("es", {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
    } catch (e) {
      return "";
    }
  }

  function iconFor(item) {
    const m = item.mimeType || "";
    if (isFolder(item)) return "📁";
    if (m.startsWith("image/")) return "🖼️";
    if (m.startsWith("video/")) return "🎬";
    if (m.startsWith("audio/")) return "🎵";
    if (m === "application/pdf") return "📕";
    if (m.includes("document") || m.includes("word")) return "📄";
    if (m.includes("spreadsheet") || m.includes("excel")) return "📊";
    if (m.includes("presentation") || m.includes("powerpoint")) return "📽️";
    if (m.includes("zip") || m.includes("compressed")) return "🗜️";
    return "📎";
  }

  function downloadUrl(item) {
    const exportMime = GOOGLE_DOC_MIMES[item.mimeType];
    if (exportMime) {
      // Documentos nativos de Google -> exportar a PDF.
      return `https://www.googleapis.com/drive/v3/files/${item.id}/export?mimeType=${encodeURIComponent(
        exportMime
      )}&key=${encodeURIComponent(cfg.API_KEY)}`;
    }
    // Archivos normales -> descarga directa.
    return `https://drive.google.com/uc?export=download&id=${item.id}`;
  }

  function previewUrl(item) {
    // /preview funciona para la mayoría de tipos (PDF, imágenes, Office, Google Docs, vídeo).
    return `https://drive.google.com/file/d/${item.id}/preview`;
  }

  // ---------- Renderizado ----------
  function renderBreadcrumb() {
    els.breadcrumb.innerHTML = "";
    const root = document.createElement("button");
    root.textContent = "🏠 Inicio";
    root.disabled = path.length === 0;
    root.addEventListener("click", () => navigateTo(0));
    els.breadcrumb.appendChild(root);

    path.forEach((p, idx) => {
      const sep = document.createElement("span");
      sep.className = "sep";
      sep.textContent = "›";
      els.breadcrumb.appendChild(sep);

      const b = document.createElement("button");
      b.textContent = p.name;
      b.disabled = idx === path.length - 1;
      b.addEventListener("click", () => navigateTo(idx + 1));
      els.breadcrumb.appendChild(b);
    });
  }

  function cardFor(item) {
    const card = document.createElement("div");
    card.className = "card" + (isFolder(item) ? " folder" : "");

    const top = document.createElement("div");
    top.className = "card-top";

    const thumb = document.createElement("div");
    thumb.className = "thumb";
    if (item.thumbnailLink && !isFolder(item)) {
      const img = document.createElement("img");
      img.loading = "lazy";
      img.alt = "";
      img.src = item.thumbnailLink;
      img.addEventListener("error", () => {
        thumb.textContent = iconFor(item);
      });
      thumb.appendChild(img);
    } else {
      thumb.textContent = iconFor(item);
    }

    const info = document.createElement("div");
    info.className = "card-info";
    const name = document.createElement("div");
    name.className = "card-name";
    name.textContent = item.name;
    const meta = document.createElement("div");
    meta.className = "card-meta";
    if (isFolder(item)) {
      meta.textContent = "Carpeta";
    } else {
      const parts = [formatSize(item.size), formatDate(item.modifiedTime)].filter(
        Boolean
      );
      meta.textContent = parts.join(" · ");
    }
    info.appendChild(name);
    info.appendChild(meta);

    top.appendChild(thumb);
    top.appendChild(info);
    card.appendChild(top);

    if (isFolder(item)) {
      card.addEventListener("click", () => enterFolder(item));
    } else {
      const actions = document.createElement("div");
      actions.className = "card-actions";

      const view = document.createElement("button");
      view.className = "btn btn-primary";
      view.innerHTML = "👁️ Ver";
      view.addEventListener("click", () => openViewer(item));

      const dl = document.createElement("a");
      dl.className = "btn";
      dl.innerHTML = "⬇️ Descargar";
      dl.href = downloadUrl(item);
      dl.setAttribute("download", item.name);
      dl.target = "_blank";
      dl.rel = "noopener";

      actions.appendChild(view);
      actions.appendChild(dl);
      card.appendChild(actions);
    }
    return card;
  }

  function renderItems(items) {
    els.content.innerHTML = "";

    if (!items.length) {
      showState("Esta carpeta está vacía.", false, "Sin archivos");
      return;
    }

    const folders = items.filter(isFolder);
    const files = items.filter((i) => !isFolder(i));

    if (folders.length) {
      const label = document.createElement("div");
      label.className = "section-label";
      label.textContent = "Carpetas";
      els.content.appendChild(label);
      const grid = document.createElement("div");
      grid.className = "grid";
      folders.forEach((f) => grid.appendChild(cardFor(f)));
      els.content.appendChild(grid);
    }

    if (files.length) {
      const label = document.createElement("div");
      label.className = "section-label";
      label.textContent = "Archivos";
      if (folders.length) label.style.marginTop = "26px";
      els.content.appendChild(label);
      const grid = document.createElement("div");
      grid.className = "grid";
      files.forEach((f) => grid.appendChild(cardFor(f)));
      els.content.appendChild(grid);
    }
  }

  function applySearch() {
    const q = els.search.value.trim().toLowerCase();
    if (!q) {
      renderItems(currentItems);
      return;
    }
    const filtered = currentItems.filter((i) =>
      i.name.toLowerCase().includes(q)
    );
    if (!filtered.length) {
      showState(`No se encontró "${els.search.value}".`, false, "Sin resultados");
    } else {
      renderItems(filtered);
    }
  }

  // ---------- Estados ----------
  function showLoader() {
    els.content.innerHTML =
      '<div class="state"><div class="spinner"></div><p>Cargando archivos…</p></div>';
  }

  function showState(message, isError, heading, detail) {
    const div = document.createElement("div");
    div.className = "state" + (isError ? " error" : "");
    if (heading) {
      const h = document.createElement("h2");
      h.textContent = heading;
      div.appendChild(h);
    }
    const p = document.createElement("p");
    p.textContent = message;
    div.appendChild(p);
    if (detail) {
      const pre = document.createElement("pre");
      pre.textContent = detail;
      div.appendChild(pre);
    }
    els.content.innerHTML = "";
    els.content.appendChild(div);
  }

  // ---------- Navegación ----------
  async function loadCurrent() {
    const folderId = path.length ? path[path.length - 1].id : cfg.FOLDER_ID;
    renderBreadcrumb();
    showLoader();
    els.search.value = "";
    try {
      const items = await fetchFolder(folderId);
      currentItems = items;
      renderItems(items);
    } catch (err) {
      showState(
        "No se pudieron cargar los archivos. Revisa la configuración y que la carpeta sea pública.",
        true,
        "Error",
        String(err.message || err)
      );
    }
  }

  function enterFolder(folder) {
    path.push({ id: folder.id, name: folder.name });
    loadCurrent();
    window.scrollTo({ top: 0 });
  }

  function navigateTo(depth) {
    // depth 0 = raíz; depth n = quedarse con los primeros n de path.
    path = path.slice(0, depth);
    loadCurrent();
  }

  // ---------- Visor ----------
  function openViewer(item) {
    els.viewerTitle.textContent = item.name;
    els.viewerFrame.src = previewUrl(item);
    els.viewerOpen.href = item.webViewLink || previewUrl(item);
    els.viewer.hidden = false;
    document.body.style.overflow = "hidden";
  }

  function closeViewer() {
    els.viewer.hidden = true;
    els.viewerFrame.src = "about:blank";
    document.body.style.overflow = "";
  }

  els.viewer.addEventListener("click", (e) => {
    if (e.target.hasAttribute("data-close")) closeViewer();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !els.viewer.hidden) closeViewer();
  });
  els.search.addEventListener("input", applySearch);

  // ---------- Arranque ----------
  const err = configError();
  if (err) {
    renderBreadcrumb();
    showState(err, true, "Configuración incompleta");
  } else {
    loadCurrent();
  }
})();
