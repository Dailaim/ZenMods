/**
 * Zen Split Pins - Sidebar Script
 * Maneja la interfaz del panel de pins
 */

(function() {
  'use strict';

  // Elementos DOM
  const pinsList = document.getElementById('zsp-pins-list');
  const addCurrentBtn = document.getElementById('zsp-add-current');
  const splitBtn = document.getElementById('zsp-split-btn');
  const contextMenu = document.getElementById('zsp-context-menu');

  // Estado
  let pins = [];
  let activeTabId = null;
  let splitViewTabId = null;
  let contextMenuTarget = null;
  let dragSrcEl = null;

  // Inicializar
  async function init() {
    await loadPins();
    setupEventListeners();
    updateActiveTab();
    detectZenSplitView();

    // Actualizar periódicamente el estado
    setInterval(() => {
      updateActiveTab();
      detectZenSplitView();
    }, 1000);
  }

  // Cargar pins desde almacenamiento
  async function loadPins() {
    try {
      const result = await browser.storage.local.get('zenSplitPins');
      pins = result.zenSplitPins || [];
      renderPins();
    } catch (e) {
      console.error('ZSP: Error loading pins:', e);
    }
  }

  // Guardar pins
  async function savePins() {
    try {
      await browser.storage.local.set({ zenSplitPins: pins });
    } catch (e) {
      console.error('ZSP: Error saving pins:', e);
    }
  }

  // Renderizar lista de pins
  function renderPins() {
    pinsList.innerHTML = '';

    pins.forEach((pin, index) => {
      const item = createPinElement(pin, index);
      pinsList.appendChild(item);
    });
  }

  // Crear elemento de pin
  function createPinElement(pin, index) {
    const div = document.createElement('div');
    div.className = 'zsp-pin-item';
    div.dataset.index = index;
    div.dataset.url = pin.url;
    div.draggable = true;

    // Icono
    const icon = document.createElement('img');
    icon.className = 'zsp-pin-icon';
    icon.src = pin.favicon || getFaviconUrl(pin.url);
    icon.alt = '';
    icon.onerror = () => {
      // Fallback a placeholder con inicial
      const placeholder = document.createElement('div');
      placeholder.className = 'zsp-pin-icon-placeholder';
      placeholder.textContent = getInitial(pin.title);
      icon.replaceWith(placeholder);
    };

    // Info
    const info = document.createElement('div');
    info.className = 'zsp-pin-info';

    const title = document.createElement('div');
    title.className = 'zsp-pin-title';
    title.textContent = pin.title || 'Untitled';
    title.title = pin.title || 'Untitled';

    const url = document.createElement('div');
    url.className = 'zsp-pin-url';
    url.textContent = simplifyUrl(pin.url);
    url.title = pin.url;

    info.appendChild(title);
    info.appendChild(url);

    div.appendChild(icon);
    div.appendChild(info);

    // Eventos
    div.addEventListener('click', () => openPin(pin));
    div.addEventListener('contextmenu', (e) => showContextMenu(e, pin, index));

    // Drag & Drop
    div.addEventListener('dragstart', handleDragStart);
    div.addEventListener('dragover', handleDragOver);
    div.addEventListener('drop', handleDrop);
    div.addEventListener('dragend', handleDragEnd);

    return div;
  }

  // Abrir pin
  async function openPin(pin) {
    try {
      // Buscar si ya hay una tab con esta URL
      const tabs = await browser.tabs.query({ url: pin.url });

      if (tabs.length > 0) {
        // Activar tab existente
        await browser.tabs.update(tabs[0].id, { active: true });
      } else {
        // Crear nueva tab
        await browser.tabs.create({ url: pin.url, active: true });
      }
    } catch (e) {
      console.error('ZSP: Error opening pin:', e);
    }
  }

  // Abrir pin en split view (Zen)
  async function openPinInSplit(pin) {
    try {
      // Crear nueva tab
      const tab = await browser.tabs.create({ url: pin.url, active: false });

      // Intentar activar split view usando el sistema de Zen
      // Esto requiere ejecutar código en el contexto del navegador
      try {
        await browser.runtime.sendMessage({
          action: 'activateSplitView',
          tabId: tab.id
        });
      } catch (e) {
        // Fallback: simplemente activar la tab
        await browser.tabs.update(tab.id, { active: true });
      }

      splitViewTabId = tab.id;
      updateSplitButton();
    } catch (e) {
      console.error('ZSP: Error opening split view:', e);
    }
  }

  // Eliminar pin
  async function removePin(index) {
    pins.splice(index, 1);
    await savePins();
    renderPins();
  }

  // Mostrar menú contextual
  function showContextMenu(e, pin, index) {
    e.preventDefault();
    e.stopPropagation();

    contextMenuTarget = { pin, index };
    contextMenu.classList.remove('hidden');

    // Posicionar menú
    const rect = e.target.getBoundingClientRect();
    let x = e.clientX;
    let y = e.clientY;

    // Ajustar si se sale de la pantalla
    const menuRect = contextMenu.getBoundingClientRect();
    if (x + menuRect.width > window.innerWidth) {
      x = window.innerWidth - menuRect.width - 10;
    }
    if (y + menuRect.height > window.innerHeight) {
      y = window.innerHeight - menuRect.height - 10;
    }

    contextMenu.style.left = x + 'px';
    contextMenu.style.top = y + 'px';
  }

  // Ocultar menú contextual
  function hideContextMenu() {
    contextMenu.classList.add('hidden');
    contextMenuTarget = null;
  }

  // Manejar acciones del menú contextual
  function handleContextAction(action) {
    if (!contextMenuTarget) return;

    const { pin, index } = contextMenuTarget;

    switch (action) {
      case 'open':
        openPin(pin);
        break;
      case 'open-new-tab':
        browser.tabs.create({ url: pin.url, active: true });
        break;
      case 'unpin':
        removePin(index);
        break;
    }

    hideContextMenu();
  }

  // Drag & Drop handlers
  function handleDragStart(e) {
    dragSrcEl = this;
    this.classList.add('dragging');
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/html', this.innerHTML);
  }

  function handleDragOver(e) {
    if (e.preventDefault) {
      e.preventDefault();
    }
    e.dataTransfer.dropEffect = 'move';
    this.classList.add('drag-over');
    return false;
  }

  function handleDrop(e) {
    if (e.stopPropagation) {
      e.stopPropagation();
    }

    if (dragSrcEl !== this) {
      const srcIndex = parseInt(dragSrcEl.dataset.index);
      const targetIndex = parseInt(this.dataset.index);

      // Reordenar
      const [removed] = pins.splice(srcIndex, 1);
      pins.splice(targetIndex, 0, removed);

      savePins();
      renderPins();
    }

    return false;
  }

  function handleDragEnd() {
    this.classList.remove('dragging');
    document.querySelectorAll('.zsp-pin-item').forEach(item => {
      item.classList.remove('drag-over');
    });
    dragSrcEl = null;
  }

  // Actualizar tab activa
  async function updateActiveTab() {
    try {
      const tabs = await browser.tabs.query({ active: true, currentWindow: true });
      if (tabs.length > 0) {
        activeTabId = tabs[0].id;
        const url = tabs[0].url;

        // Marcar pin activo
        document.querySelectorAll('.zsp-pin-item').forEach(item => {
          item.classList.toggle('active', item.dataset.url === url);
        });
      }
    } catch (e) {
      // Ignorar errores en sidebar
    }
  }

  // Detectar split view de Zen
  async function detectZenSplitView() {
    try {
      const tabs = await browser.tabs.query({ currentWindow: true });
      const activeTabs = tabs.filter(t => t.active);

      // En Zen split view, hay múltiples tabs activas o visibles
      if (activeTabs.length > 1) {
        document.querySelectorAll('.zsp-pin-item').forEach(item => {
          const isInSplit = activeTabs.some(t => t.url === item.dataset.url);
          item.classList.toggle('split-view', isInSplit);
        });
        splitBtn.classList.add('active');
      } else {
        document.querySelectorAll('.zsp-pin-item').forEach(item => {
          item.classList.remove('split-view');
        });
        splitBtn.classList.remove('active');
      }
    } catch (e) {
      // Ignorar
    }
  }

  // Actualizar botón de split
  function updateSplitButton() {
    splitBtn.classList.toggle('active', splitViewTabId !== null);
  }

  // Configurar event listeners
  function setupEventListeners() {
    // Botón añadir página actual
    addCurrentBtn.addEventListener('click', async () => {
      try {
        const tabs = await browser.tabs.query({ active: true, currentWindow: true });
        if (tabs.length > 0) {
          const tab = tabs[0];
          await addPin(tab.url, tab.title, tab.favIconUrl);
        }
      } catch (e) {
        console.error('ZSP: Error adding current page:', e);
      }
    });

    // Botón split
    splitBtn.addEventListener('click', () => {
      const activePin = document.querySelector('.zsp-pin-item.active');
      if (activePin) {
        const index = parseInt(activePin.dataset.index);
        openPinInSplit(pins[index]);
      }
    });

    // Menú contextual
    contextMenu.querySelectorAll('.zsp-context-item').forEach(item => {
      item.addEventListener('click', () => {
        handleContextAction(item.dataset.action);
      });
    });

    // Ocultar menú contextual al hacer click fuera
    document.addEventListener('click', (e) => {
      if (!contextMenu.contains(e.target)) {
        hideContextMenu();
      }
    });

    // Escuchar mensajes del background
    browser.runtime.onMessage.addListener((message) => {
      switch (message.action) {
        case 'pinAdded':
          loadPins();
          break;
        case 'pinRemoved':
          loadPins();
          break;
        case 'updateActive':
          updateActiveTab();
          break;
      }
    });

    // Escuchar cambios en almacenamiento
    browser.storage.onChanged.addListener((changes, area) => {
      if (area === 'local' && changes.zenSplitPins) {
        pins = changes.zenSplitPins.newValue || [];
        renderPins();
      }
    });
  }

  // Añadir pin
  async function addPin(url, title, favicon) {
    // Verificar si ya existe
    if (pins.some(p => p.url === url)) {
      return;
    }

    pins.push({
      url,
      title: title || 'Untitled',
      favicon: favicon || getFaviconUrl(url),
      dateAdded: Date.now()
    });

    await savePins();
    renderPins();
  }

  // Utilidades
  function getFaviconUrl(url) {
    try {
      const urlObj = new URL(url);
      return `${urlObj.origin}/favicon.ico`;
    } catch {
      return '';
    }
  }

  function simplifyUrl(url) {
    try {
      const urlObj = new URL(url);
      return urlObj.hostname;
    } catch {
      return url;
    }
  }

  function getInitial(title) {
    return (title || 'P').charAt(0).toUpperCase();
  }

  // Iniciar
  init();
})();
