/**
 * Zen Split Pins - Background Script
 * Maneja menús contextuales, almacenamiento y comunicación
 */

(function() {
  'use strict';

  const STORAGE_KEY = 'zenSplitPins';

  // Inicializar
  async function init() {
    await setupContextMenus();
    setupMessageHandlers();
    setupTabListeners();
  }

  // Configurar menús contextuales
  async function setupContextMenus() {
    // Remover menús existentes
    await browser.contextMenus.removeAll();

    // Menú: Pin this page (en páginas web)
    browser.contextMenus.create({
      id: 'zsp-pin-page',
      title: '📌 Pin page',
      contexts: ['page', 'tab'],
      documentUrlPatterns: ['<all_urls>']
    });

    // Menú: Unpin (en páginas que ya están pineadas)
    browser.contextMenus.create({
      id: 'zsp-unpin-page',
      title: '📍 Unpin page',
      contexts: ['page', 'tab'],
      documentUrlPatterns: ['<all_urls>']
    });

    // Menú: Open pin in split view
    browser.contextMenus.create({
      id: 'zsp-split-view',
      title: '⬌ Open in split view',
      contexts: ['page', 'tab'],
      documentUrlPatterns: ['<all_urls>']
    });
  }

  // Manejar clicks en menú contextual
  browser.contextMenus.onClicked.addListener(async (info, tab) => {
    switch (info.menuItemId) {
      case 'zsp-pin-page':
        await pinPage(tab);
        break;
      case 'zsp-unpin-page':
        await unpinPage(tab);
        break;
      case 'zsp-split-view':
        await openInSplitView(tab);
        break;
    }
  });

  // Pin page
  async function pinPage(tab) {
    try {
      const result = await browser.storage.local.get(STORAGE_KEY);
      const pins = result[STORAGE_KEY] || [];

      // Verificar si ya está pineada
      if (pins.some(p => p.url === tab.url)) {
        return;
      }

      pins.push({
        url: tab.url,
        title: tab.title || 'Untitled',
        favicon: tab.favIconUrl || getFaviconUrl(tab.url),
        dateAdded: Date.now()
      });

      await browser.storage.local.set({ [STORAGE_KEY]: pins });

      // Notificar al sidebar
      notifySidebar('pinAdded');

      // Mostrar notificación
      showNotification('Page pinned', tab.title);

    } catch (e) {
      console.error('ZSP: Error pinning page:', e);
    }
  }

  // Unpin page
  async function unpinPage(tab) {
    try {
      const result = await browser.storage.local.get(STORAGE_KEY);
      const pins = result[STORAGE_KEY] || [];

      const newPins = pins.filter(p => p.url !== tab.url);

      await browser.storage.local.set({ [STORAGE_KEY]: newPins });

      // Notificar al sidebar
      notifySidebar('pinRemoved');

      showNotification('Page unpinned', tab.title);

    } catch (e) {
      console.error('ZSP: Error unpinning page:', e);
    }
  }

  // Open in split view
  async function openInSplitView(tab) {
    try {
      // Crear nueva tab
      const newTab = await browser.tabs.create({
        url: tab.url,
        active: false
      });

      // Intentar activar split view en Zen
      // Esto requiere ejecutar script en el contexto del navegador
      try {
        await browser.tabs.executeScript(newTab.id, {
          code: `
            // Intentar activar split view de Zen
            if (typeof window.zenSplitView !== 'undefined') {
              window.zenSplitView.activate(${newTab.id});
            }
          `
        });
      } catch (e) {
        // Zen split view no disponible, activar tab normalmente
        await browser.tabs.update(newTab.id, { active: true });
      }

    } catch (e) {
      console.error('ZSP: Error opening split view:', e);
    }
  }

  // Configurar handlers de mensajes
  function setupMessageHandlers() {
    browser.runtime.onMessage.addListener((message, sender, sendResponse) => {
      (async () => {
        switch (message.action) {
          case 'getPins':
            const result = await browser.storage.local.get(STORAGE_KEY);
            sendResponse({ pins: result[STORAGE_KEY] || [] });
            break;

          case 'addPin':
            await pinPage(message.tab);
            sendResponse({ success: true });
            break;

          case 'removePin':
            await removePinByUrl(message.url);
            sendResponse({ success: true });
            break;

          case 'activateSplitView':
            await activateZenSplitView(message.tabId);
            sendResponse({ success: true });
            break;

          default:
            sendResponse({ error: 'Unknown action' });
        }
      })();
      return true; // Async response
    });
  }

  // Activar split view de Zen
  async function activateZenSplitView(tabId) {
    try {
      // Ejecutar script en la tab para intentar activar split view
      await browser.tabs.executeScript(tabId, {
        code: `
          (function() {
            // Buscar el botón de split view de Zen
            const splitBtn = document.querySelector('#zen-split-view-button, [data-l10n-id="zen-split-view"]');
            if (splitBtn) {
              splitBtn.click();
            }
            
            // Alternativa: enviar evento de teclado
            document.dispatchEvent(new KeyboardEvent('keydown', {
              key: 'F12',
              bubbles: true
            }));
          })();
        `
      });
    } catch (e) {
      console.log('ZSP: Could not activate Zen split view:', e);
    }
  }

  // Remover pin por URL
  async function removePinByUrl(url) {
    try {
      const result = await browser.storage.local.get(STORAGE_KEY);
      const pins = result[STORAGE_KEY] || [];
      const newPins = pins.filter(p => p.url !== url);
      await browser.storage.local.set({ [STORAGE_KEY]: newPins });
      notifySidebar('pinRemoved');
    } catch (e) {
      console.error('ZSP: Error removing pin:', e);
    }
  }

  // Configurar listeners de tabs
  function setupTabListeners() {
    // Actualizar estado cuando cambia la tab activa
    browser.tabs.onActivated.addListener(() => {
      notifySidebar('updateActive');
    });

    // Actualizar título/favicon cuando cambia una tab
    browser.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
      if (changeInfo.title || changeInfo.favIconUrl) {
        updatePinInfo(tab);
      }
    });
  }

  // Actualizar info de pin si la tab cambia
  async function updatePinInfo(tab) {
    try {
      const result = await browser.storage.local.get(STORAGE_KEY);
      const pins = result[STORAGE_KEY] || [];

      const pinIndex = pins.findIndex(p => p.url === tab.url);
      if (pinIndex !== -1) {
        pins[pinIndex].title = tab.title || pins[pinIndex].title;
        if (tab.favIconUrl) {
          pins[pinIndex].favicon = tab.favIconUrl;
        }
        await browser.storage.local.set({ [STORAGE_KEY]: pins });
      }
    } catch (e) {
      // Ignorar
    }
  }

  // Notificar al sidebar
  function notifySidebar(action) {
    browser.runtime.sendMessage({ action }).catch(() => {
      // Sidebar puede no estar abierto, ignorar error
    });
  }

  // Mostrar notificación
  function showNotification(title, message) {
    try {
      browser.notifications.create({
        type: 'basic',
        iconUrl: browser.runtime.getURL('icons/icon.svg'),
        title,
        message
      });
    } catch (e) {
      // Notificaciones pueden no estar soportadas
    }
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

  // Iniciar
  init();
})();
