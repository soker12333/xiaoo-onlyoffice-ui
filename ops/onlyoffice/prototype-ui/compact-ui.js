/* SPDX-License-Identifier: AGPL-3.0-only
 * XiaoO modification 2026-11-24, 2026-12-02, based on ONLYOFFICE by Ascensio System SIA.
 * Reuses native controls, native menu handlers and native selection/lock state.
 * 2026-12-02: one row in the prototype order ("☰ 菜单" first) for editing AND
 * read-only sessions. Which row is built follows only the editor's own mode
 * (editorConfig.mode / document.permissions, reported as appOptions.isEdit);
 * the UI session negotiated with the host carries no permission at all. The
 * read-only row never moves or calls a native editing control: editing tools
 * are inert disabled placeholders and every live entry is a viewer feature
 * (menu, view panel, page jump, find, print, download, file information).
 * 2026-12-02.2 (clone-machine findings on the real editor): 查找 opens the native
 * search bar (the Ctrl+F route; read-only builds it without replace); the layout
 * follows the one-row strip's real height; the style box names the current style;
 * 批注 is one line; pressed buttons keep the accent ring; font boxes are borderless.
 * 2026-12-02.3: editing sessions reach the native replace panel from Ctrl+H, the search
 * bar's advanced button and 菜单 > 文件 > 查找与替换 even where the left column is hidden;
 * the size box keeps one rule: Chinese size names, other sizes as "10 磅".
 * 2026-12-02.4: native dropdowns (size, font, colours, line spacing…) move with their toolbar
 * slot, so opening them no longer breaks the editor; the replace panel shows at its real
 * width under the production layout and closes with ×, Esc or Ctrl+H again.
 */
(()=>{'use strict';
const legalNotice = /* build:legal-notice */ null;
const started=Date.now();const timer=setInterval(async()=>{const main=window.DE?.getController?.('Main'),controller=window.DE?.getController?.('Toolbar');
 if(!main?.appOptions?.customization||!controller?._isDocReady){if(Date.now()-started>60000)clearInterval(timer);return;}
 clearInterval(timer);
 const style = document.createElement('link');
 style.rel = 'stylesheet';
 style.href = new URL('xiaoo/compact-ui.css', location.href).href;
 document.head.append(style);
 installLegalNotice(main.appOptions.customization.xiaooCorrespondingSource);
 if(main.appOptions.customization.xiaooCompactUI?.version!==1)return;
 // Restricted modes (fill forms / comment only) are never issued by XiaoO; keep the native UI for them.
 if(!main.appOptions.isEdit&&main.appOptions.isRestrictedEdit)return;
 const readOnly=!main.appOptions.isEdit;
 const session=main.appOptions.customization.xiaooCompactUI;
 try{
  if(await window.XiaooNegotiateCompactUI?.(session)){
   if(readOnly)installViewer(main,style);
   else install(controller,main,style);
   notifyHostOfStaleSession(main.api,session);
  }
 }catch(error){console.error('Compact editor unavailable',error);window.XiaooCompactUI?.restore?.();document.body.classList.remove('xiaoo-compact-editor','xiaoo-compact-readonly');}
},250);

function nativeAbout() {
 return DE.getController('LeftMenu')?.leftMenu?.btnAbout;
}

function correspondingSource(value) {
 if (typeof value !== 'string') return;
 try {
  const url = new URL(value);
  const localLab = url.protocol === 'http:' && url.hostname === '127.0.0.1' && url.origin === location.origin;
  if ((url.protocol === 'https:' || localLab) && !url.username && !url.password) return url.href;
 } catch { /* An invalid source address must not hide the license notice. */ }
}

function installLegalNotice(sourceValue) {
 const about = nativeAbout()?.panel;
 if (!about) return;
 const source = correspondingSource(sourceValue);
 function addNotice() {
  const panel = about.$el[0];
  if (panel.querySelector('.xiaoo-editor-legal-notice')) return;
  const notice = document.createElement('section');
  notice.className = 'xiaoo-editor-legal-notice';
  notice.setAttribute('aria-label', legalNotice.title);
  const heading = document.createElement('h2');
  heading.textContent = legalNotice.title;
  notice.append(heading);
  for (const text of [legalNotice.attribution, legalNotice.modifiedDates, legalNotice.copyright, legalNotice.warranty]) {
   const paragraph = document.createElement('p');
   paragraph.textContent = text;
   notice.append(paragraph);
  }
  const links = document.createElement('p');
  for (const [label, url] of [[legalNotice.licenseLabel, legalNotice.licenseUrl], ['ONLYOFFICE 对应源码', source]]) {
   if (!url) continue;
   const link = document.createElement('a');
   link.href = url;
   link.target = '_blank';
   link.rel = 'noopener noreferrer';
   link.textContent = label;
   links.append(link);
  }
  notice.append(links);
  panel.prepend(notice);
 }
 about.on('show', addNotice);
 if (about.rendered) addNotice();
}
function notifyHostOfStaleSession(api,session){
 let reported=false;
 api?.asc_registerCallback?.('asc_onError',id=>{
  const sessionToken=window.Asc?.c_oAscError?.ID?.SessionToken;
  if(reported||typeof sessionToken!=='number'||id!==sessionToken)return;
  reported=true;
  parent.postMessage({source:'xiaoo-compact-editor',kind:'session-stale',
   version:session.version,release:session.release,sessionId:session.sessionId},session.hostOrigin);
 });
}

/* 查找: the very route Ctrl+F takes (native LeftMenu shortcut handler -> floating search
 * bar under the toolbar). The left search panel the previous button opened is not shown
 * in this layout, so clicking it did nothing on the real editor (12-02 rehearsal U1).
 * In a view-mode session ONLYOFFICE builds this bar without replace. */
function openNativeFind() {
 const leftMenu = DE.getController('LeftMenu');
 if (typeof leftMenu?.onShortcut === 'function') leftMenu.onShortcut('search');
 else Common.NotificationCenter.trigger('search:show');
}

/* 替换 (12-02 rehearsal U10, U12). ONLYOFFICE replaces only in its left search panel: Ctrl+H,
 * the search bar's ⋮ ("advanced settings") button and the replace entry all end in
 * LeftMenu.onShowHideSearch -> tryToShowLeftMenu() -> showMenu('advancedsearch'), and that
 * panel opens only while the left column is shown. The production editor layout
 * (Viewport.template) hides the column with its own inline style, display AND width locked
 * to 0 with !important, so the panel "opened" 0 px wide: invisible, caret in an unseen field.
 * Edit sessions only: after the native attempt a still-hidden column is shown for the panel —
 * that layout style is switched off while the panel is open (then the native width rules
 * apply), any other hiding is overridden — and everything is put back when the panel closes.
 * The panel closes with its own × button, Esc inside it, or Ctrl+H again; the caret then
 * goes back to the document. While it is open the column's icon strip shows only 搜索 (the
 * layout keeps comments, headings, chat… out of this column). Other native routes that ask
 * for the column keep the layout as it is. A column the editor showed itself is left alone.
 * Read-only sessions never install this (and ONLYOFFICE builds their panel "no-replace"). */
const LAYOUT_HIDE_LEFT_MENU = 'xiaoo-hide-onlyoffice-left-menu';
function installReplace(main) {
 const controller = DE.getController('LeftMenu');
 const view = controller?.leftMenu;
 const column = view?.$el?.[0];
 if (!main.appOptions.isEdit || !column || !view.panelSearch || !view.btnSearchBar ||
     typeof controller.onShortcut !== 'function' || typeof controller.tryToShowLeftMenu !== 'function') return null;
 const nativeTryToShow = controller.tryToShowLeftMenu;
 const doc = column.ownerDocument;
 const forced = ['display', 'width', 'min-width', 'max-width'];
 let revealed = false;
 let layoutStyle = null;
 let widthCheck = 0;
 const boxed = () => column.getClientRects().length > 0;
 const panelOpen = () => !!view.btnSearchBar.pressed;
 function relayout() {
  Common.NotificationCenter.trigger('layout:changed', 'main');
 }
 function reveal() {
  if (boxed()) return;
  revealed = true;
  column.classList.add('xiaoo-replace-column');
  const hide = doc.getElementById(LAYOUT_HIDE_LEFT_MENU);
  if (hide && !hide.disabled) {
   hide.disabled = true;
   layoutStyle = hide;
  }
  view.show();
  if (!boxed()) column.style.setProperty('display', 'block', 'important');
  relayout();
 }
 // After the native panel sized the column (stored width or 300 px), make sure that width is
 // what shows; another rule that pins it to 0 is overridden for as long as the panel is open.
 function ensureWidth() {
  widthCheck = 0;
  if (!revealed || !panelOpen()) return;
  if (column.getBoundingClientRect().width > 40) return;
  const wanted = Math.max(parseInt(column.style.width, 10) || 0, 300);
  column.style.setProperty('width', wanted + 'px', 'important');
  column.style.setProperty('min-width', wanted + 'px', 'important');
  column.style.setProperty('max-width', 'none', 'important');
  relayout();
 }
 function conceal() {
  if (!revealed) return;
  revealed = false;
  for (const name of forced) {
   if (column.style.getPropertyPriority(name) === 'important') column.style.removeProperty(name);
  }
  column.classList.remove('xiaoo-replace-column');
  view.hide();
  if (layoutStyle) layoutStyle.disabled = false;
  layoutStyle = null;
  relayout();
 }
 // Native "editing finished" route: the document holder takes the keyboard focus back.
 function focusDocument() {
  Common.NotificationCenter.trigger('edit:complete', view);
 }
 // The native × button's route.
 function close() {
  if (!panelOpen()) return;
  Common.NotificationCenter.trigger('leftmenu:change', 'hide');
  focusDocument();
 }
 function tryToShowLeftMenu(...args) {
  const result = nativeTryToShow.apply(this, args);
  reveal();
  // Only the search route keeps the column: when this call did not end with the search panel
  // open (another native panel asked for the column), the layout's hiding is put back at once.
  queueMicrotask(() => {
   if (!panelOpen()) conceal();
  });
  return result;
 }
 let disposed = false;
 function onPanelToggle(control, pressed) {
  if (pressed) {
   if (!widthCheck) widthCheck = requestAnimationFrame(ensureWidth);
   return;
  }
  conceal();
  if (disposed) view.btnSearchBar.off?.('toggle', onPanelToggle);
 }
 function onKey(event) {
  if (!panelOpen() || event.defaultPrevented) return;
  const key = event.key?.toLowerCase();
  const again = key === 'h' && (event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey;
  const escape = key === 'escape' && column.contains(event.target) &&
   !event.target.closest?.('.open, .dropdown-menu');
  if (!again && !escape) return;
  event.preventDefault();
  event.stopPropagation();
  close();
 }
 controller.tryToShowLeftMenu = tryToShowLeftMenu;
 view.btnSearchBar.on('toggle', onPanelToggle);
 doc.addEventListener('keydown', onKey, true);
 return {
  // The Ctrl+H route itself (hides the floating bar first and carries its text over).
  open: () => controller.onShortcut('replace'),
  restore() {
   if (controller.tryToShowLeftMenu === tryToShowLeftMenu) controller.tryToShowLeftMenu = nativeTryToShow;
   doc.removeEventListener('keydown', onKey, true);
   disposed = true;
   // A panel still open keeps its column until it is closed, then the column is hidden again.
   if (revealed && panelOpen()) return;
   view.btnSearchBar.off?.('toggle', onPanelToggle);
   conceal();
  },
 };
}

/* The editor lays #toolbar out with the native toolbar height (tabs + controls) cached at
 * start-up; the one-row strip is shorter, which left an empty ~30px band above the ruler
 * (12-02 rehearsal U4). While the strip is mounted, the layout follows the toolbar's real
 * height; restore() puts the native rule back. Layout only: no document or permission state. */
function fitEditorLayout() {
 const panel = DE.getController('Viewport')?.viewport?.vlayout?.getItem?.('toolbar');
 const relayout = () => Common.NotificationCenter.trigger('layout:changed', 'toolbar');
 if (!panel) return {relayout() {}, restore() {}};
 const rely = panel.rely;
 panel.rely = true;
 relayout();
 return {relayout, restore() {
  panel.rely = rely;
  relayout();
 }};
}

const iconPaths = {
 menu: '<circle cx="12" cy="12" r="9"/><path d="M8 9h8m-8 3h8m-8 3h8"/>',
 insert: '<circle cx="12" cy="12" r="9"/><path d="M12 8v8m-4-4h8"/>',
 page: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 8h8m-8 4h8"/>',
 reference: '<path d="M10 7H5v6h4l-2 4m12-10h-5v6h4l-2 4"/>',
 bookmark: '<path d="M6 5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16l-6-4-6 4V5Z"/>',
 borders: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 15h16m-5-11v11"/>',
 tabStop: '<path d="M3 12h13m-5-5 5 5-5 5m9-11v12"/>',
 watermark: '<path d="M12 3c1.8 3.4 6 7.2 6 11a6 6 0 0 1-12 0c0-3.8 4.2-7.6 6-11Z"/><path d="M9 15a3 3 0 0 0 3 3"/>',
 review: '<path d="M12 5H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-4m-9 1 2-5 6-6 3 3-6 6-5 2Z"/>',
 compare: '<rect x="3" y="5" width="7" height="14" rx="1"/><rect x="14" y="5" width="7" height="14" rx="1"/><path d="M5 9h3m-3 4h3m8-4h3m-3 4h3"/>',
 protect: '<path d="M12 3 4 6v5c0 5 3.1 8.2 8 10 4.9-1.8 8-5 8-10V6l-8-3Z"/><path d="m9 12 2 2 4-4"/>',
 view: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="2.5"/>',
 format: '<path d="M4 5h16M12 5v14m-4 0h8"/>',
 file: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/>',
 settings: '<path d="M4 7h6m4 0h6M4 17h2m4 0h10"/><circle cx="12" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
 openLink: '<path d="M14 4h6v6m0-6-9 9m6 0v6H5V7h6"/>',
 removeLink: '<path d="m9 15 6-6m-8 7-1 1a3 3 0 0 1-4-4l3-3m14 2 3-3a3 3 0 0 0-4-4l-1 1M4 4l16 16"/>',
 close: '<path d="m7 7 10 10m0-10L7 17"/>',
 paragraph: '<path d="M7 5h12m-12 0a4 4 0 0 0 0 8h5m0-8v14m4-14v14"/>',
 table: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M3 14h18M9 4v16m6-16v16"/>',
 more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
 chevron: '<path d="m7 10 5 5 5-5"/>',
 next: '<path d="m10 6 6 6-6 6"/>',
 save: '<path d="M5 3h12l4 4v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm3 0v6h8V3m-8 18v-7h8v7"/>',
 print: '<path d="M7 8V3h10v5M7 17H4V9h16v8h-3m-10-4h10v8H7Zm10-2h1"/>',
 info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/>',
 // 2026-12-02: prototype glyphs (Open Design project 9476cd7b, index.html icons) for the row.
 undo: '<path d="M9 5 4 10l5 5M4 10h9a6 6 0 0 1 0 12"/>',
 redo: '<path d="m15 5 5 5-5 5m5-5h-9a6 6 0 0 0 0 12"/>',
 brush: '<path d="M4 3h13v7H4z M17 6h3v8H10v7H7v-9h10"/>',
 eraser: '<path d="M3 14l9-10 9 8-8 9H9z M8 9l9 8 M13 21h9"/>',
 bold: '<path d="M7 4h6a4 4 0 0 1 0 8H7m0-8v16h7a4 4 0 0 0 0-8H7"/>',
 italic: '<path d="M10 4h8M6 20h8M15 4 9 20"/>',
 underline: '<path d="M6 4v7a6 6 0 0 0 12 0V4M4 21h16"/>',
 highlight: '<path d="M4 16l9-12 6 5-9 12z M3 21h8"/>',
 color: '<path d="M5 17l7-14 7 14 M8 12h8 M3 22h18"/>',
 outdent: '<path d="M4 5h16M11 10h9M11 15h9M4 20h16M8 10l-4 2.5L8 15"/>',
 indent: '<path d="M4 5h16M11 10h9M11 15h9M4 20h16M4 10l4 2.5L4 15"/>',
 bullets: '<path d="M8 5h12M8 12h12M8 19h12M3 5h.1M3 12h.1M3 19h.1"/>',
 numbering: '<path d="M9 5h12M9 12h12M9 19h12M3 3h1v5M2 8h4M2 13q4-3 4 0l-4 6h4"/>',
 align: '<path d="M4 5h16M4 10h11M4 15h16M4 20h11"/>',
 lineSpacing: '<path d="M11 6h10M11 12h10M11 18h10M5 4v16M2.5 6.5 5 4l2.5 2.5M2.5 17.5 5 20l2.5-2.5"/>',
 comment: '<path d="M20 14a3 3 0 0 1-3 3H9l-5 4V6a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3zM8 8h8M8 12h5"/>',
 search: '<path d="M20 20l-5-5M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0"/>',
 up: '<path d="m6 14 6-6 6 6"/>',
 download: '<path d="M12 4v11m-5-5 5 5 5-5M5 20h14"/>',
};

// XiaoO Fine Line 20-unit masters. Geometry from prototype-snapshot/fine-line.
const fineLine = {
 undo: '<path d="M7 3.5 2.5 8 7 12.5 M3 8h9a5 5 0 0 1 0 10"/>',
 redo: '<path d="m13 3.5 4.5 4.5-4.5 4.5 M17 8H8a5 5 0 0 0 0 10"/>',
 brush: '<path d="M7 8 13.5 2l3 3L10 11 M7 8l3 3-.5 3.5C9 18 5 18 2.5 16c3-.5 1-3 3-4L7 8Z"/>',
 eraser: '<path d="m12 2.5 5.5 5.5-9 9H5l-3-3 10-11.5Z M7 8l5.5 5.5M8.5 17H18"/>',
 insert: '<path d="M10 3v14M3 10h14"/>',
 settings: '<path d="m8 2.5-.5 1.8-1.5.9-1.8-.5-1.7 3L4 9.1v1.8l-1.5 1.4 1.7 3 1.8-.5 1.5.9.5 1.8h4l.5-1.8 1.5-.9 1.8.5 1.7-3-1.5-1.4V9.1l1.5-1.4-1.7-3-1.8.5-1.5-.9-.5-1.8H8Z"/><circle cx="10" cy="10" r="2.6"/>',
 bold: '<path d="M5.5 3h5a3.5 3.5 0 0 1 0 7h-5V3Z M5.5 10h6a3.5 3.5 0 0 1 0 7h-6v-7Z"/>',
 italic: '<path d="M9 3h6M5 17h6M12 3 8 17"/>',
 underline: '<path d="M5 3v7a5 5 0 0 0 10 0V3 M4 18h12"/>',
 highlight: '<path d="m10 3 7 7-5 5-7-7 5-5Z M5 8l-2 6 3 3 6-2 M3 17l-1 1h7 M11.5 4.5l-5 5"/>',
 color: '<path d="m5 13 5-10 5 10M7 10h6 M3.5 17h13"/>',
 bullets: '<circle cx="3.5" cy="4" r="0.65"/><circle cx="3.5" cy="10" r="0.65"/><circle cx="3.5" cy="16" r="0.65"/><path d="M8 4h9M8 10h9M8 16h9"/>',
 numbering: '<path d="M2.5 3H4v5M2.5 8h3 M2.5 12.5c0-3 4-3 4 0 0 1-3 3-4 4.5h4 M10 4h7M10 10h7M10 16h7"/>',
 align: '<path d="M3 4h14M3 8h9M3 12h14M3 16h9"/>',
 lineSpacing: '<path d="M5 3v14m-2.5-11L5 3l2.5 3m-5 8L5 17l2.5-3 M11 4h6M11 10h6M11 16h6"/>',
 more: '<circle cx="4" cy="10" r="0.65"/><circle cx="10" cy="10" r="0.65"/><circle cx="16" cy="10" r="0.65"/>',
 comment: '<path d="M4 3.5h12A1.5 1.5 0 0 1 17.5 5v8a1.5 1.5 0 0 1-1.5 1.5h-5L7 18v-3.5H4A1.5 1.5 0 0 1 2.5 13V5A1.5 1.5 0 0 1 4 3.5Z"/>',
 review: '<path d="m4 12 10-10 4 4-10 10-5 1 1-5ZM12 4l4 4M11 17.5h6.5"/>',
 search: '<circle cx="8.5" cy="8.5" r="5.75"/><path d="m12.75 12.75 4.5 4.5"/>',
 up: '<g transform="rotate(180 10 10)"><path d="m5 8 5 5 5-5"/></g>',
 menu: '<circle cx="10" cy="10" r="7.5"/><path d="M6.5 7.5h7m-7 2.5h7m-7 2.5h7"/>',
 indent: '<path d="M3 3.5h14M10 8h7M10 12h7M3 16.5h14M3 7l3 3-3 3"/>',
 outdent: '<path d="M3 3.5h14M10 8h7M10 12h7M3 16.5h14M6 7l-3 3 3 3"/>',
 grow: '<path d="M2.5 16.5 7.5 4l5 12.5M4.5 12h6M13 6h5m-2.5-2.5v5"/>',
 shrink: '<path d="M2.5 16.5 7.5 4l5 12.5M4.5 12h6M13 6h5"/>',
 chevron: '<path fill="currentColor" stroke="none" d="m4 7 6 6 6-6z"/>',
};

function icon(name) {
 const wrapper = document.createElement('span');
 wrapper.className = 'xiaoo-editor-icon';
 wrapper.setAttribute('aria-hidden', 'true');
 const fine = fineLine[name];
 const grid = fine ? 20 : 24;
 const stroke = fine ? 1.5 : 1.65;
 wrapper.innerHTML = `<svg viewBox="0 0 ${grid} ${grid}" fill="none" stroke="currentColor" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round">${fine || iconPaths[name]}</svg>`;
 return wrapper;
}
function button(label, action, glyph, arrow) {
 const control = document.createElement('button');
 control.type = 'button';
 control.className = 'xiaoo-editor-action';
 control.title = label;
 control.setAttribute('aria-label', label);
 // Let the SDK hand keyboard focus to the menu instead of the document canvas.
 control.setAttribute('oo_editor_input', 'true');
 if (glyph) control.append(icon(glyph));
 const caption = document.createElement('span');
 caption.textContent = label;
 control.append(caption);
 if (arrow) control.append(icon(arrow));
 control.onmousedown = event => event.preventDefault();
 control.onclick = action;
 return control;
}

/* The "☰ 菜单" popover shared by the editing and the read-only row. Native
 * panels moved into it are put back exactly where they were on close. */
function createMenuShell(root) {
 const popover = document.createElement('div');
 popover.id = 'xiaoo-editor-menu';
 popover.className = 'xiaoo-editor-menu';
 popover.hidden = true;
 popover.setAttribute('role', 'dialog');
 const menuNav = document.createElement('div');
 menuNav.className = 'xiaoo-editor-menu-nav';
 const menuBody = document.createElement('div');
 menuBody.className = 'xiaoo-editor-menu-body';
 popover.append(menuNav, menuBody);
 const slots = [];
 let activeTrigger;
 function moveIntoPopup(element, target) {
  if (!element?.parentNode) return;
  const marker = document.createComment('native menu position');
  element.before(marker);
  slots.push({ marker, element });
  target.append(element);
 }
 function close({ focus = false } = {}) {
  const trigger = activeTrigger;
  activeTrigger = undefined;
  trigger?.setAttribute('aria-expanded', 'false');
  popover.hidden = true;
  for (const {marker, element} of slots.splice(0).reverse()) marker.replaceWith(element);
  menuBody.replaceChildren();
  if (focus && trigger?.isConnected) trigger.focus({preventScroll: true});
 }
 function show(trigger, label, mode) {
  if (!trigger.getClientRects().length) trigger = root.querySelector('[data-xiaoo-overflow]') || trigger;
  activeTrigger = trigger;
  trigger.setAttribute('aria-expanded', 'true');
  popover.setAttribute('aria-label', label);
  popover.dataset.mode = mode;
  popover.hidden = false;
  const bounds = trigger.getBoundingClientRect();
  popover.style.left = Math.max(8, Math.min(bounds.left, innerWidth - popover.offsetWidth - 8)) + 'px';
  popover.style.top = (root.getBoundingClientRect().bottom + 4) + 'px';
 }
 function popupButton(label, glyph, render, {chevron = true} = {}) {
  const trigger = button(label, event => {
   if (activeTrigger === trigger) close();
   else {
    render(trigger);
    if (event.detail === 0) {
     const first = [...popover.querySelectorAll('button:not(:disabled)')].find(control => control.getClientRects().length);
     first?.focus({preventScroll: true});
    }
   }
  }, glyph, chevron ? 'chevron' : undefined);
  trigger.setAttribute('aria-haspopup', 'dialog');
  trigger.setAttribute('aria-controls', popover.id);
  trigger.setAttribute('aria-expanded', 'false');
  return trigger;
 }
 function onOutsideClick(event) {
  if (!popover.hidden && !popover.contains(event.target) && !root.contains(event.target)) close();
 }
 function onEscape(event) {
  if (event.key === 'Escape' && !popover.hidden) close({focus: popover.contains(document.activeElement)});
 }
 document.addEventListener('mousedown', onOutsideClick);
 document.addEventListener('keydown', onEscape);
 return {popover, menuNav, menuBody, moveIntoPopup, close, show, popupButton, active: () => activeTrigger,
  dispose() {
   close();
   popover.remove();
   document.removeEventListener('mousedown', onOutsideClick);
   document.removeEventListener('keydown', onEscape);
  }};
}

/* "收起 / 展开工具栏" (prototype ^): keeps the menu, find and this toggle. */
function collapseToggle(root, onChange) {
 let collapsed = false;
 const control = button('收起工具栏', () => {
  collapsed = !collapsed;
  root.classList.toggle('xiaoo-editor-collapsed', collapsed);
  const label = collapsed ? '展开工具栏' : '收起工具栏';
  control.title = label;
  control.setAttribute('aria-label', label);
  control.setAttribute('aria-expanded', String(!collapsed));
  onChange(collapsed);
 }, 'up');
 control.classList.add('xiaoo-icon-only', 'xiaoo-editor-collapse');
 control.setAttribute('aria-expanded', 'true');
 return {control, collapsed: () => collapsed};
}

function install(controller, main, style) {
 const nativeRoot = document.querySelector('#toolbar > .toolbar');
 const toolbarRoot = document.querySelector('#toolbar');
 if (!nativeRoot || !toolbarRoot) return;
 const toolbar = controller.toolbar;
 let layout;
 const root = document.createElement('div');
 root.className = 'xiaoo-editor-toolbar';
 root.setAttribute('role', 'toolbar');
 root.setAttribute('aria-label', '文档编辑');

 const shell = createMenuShell(root);
 const {popover, menuNav, menuBody, moveIntoPopup, close, show, popupButton} = shell;
 const records = [];
 const nativeGlyphs = {
  btnUndo: 'undo',
  btnRedo: 'redo',
  btnCopyStyle: 'brush',
  btnClearStyle: 'eraser',
  btnIncFontSize: 'grow',
  btnDecFontSize: 'shrink',
  btnBold: 'bold',
  btnItalic: 'italic',
  btnUnderline: 'underline',
  btnHighlightColor: 'highlight',
  btnFontColor: 'color',
  btnMarkers: 'bullets',
  btnNumbers: 'numbering',
  btnDecLeftOffset: 'outdent',
  btnIncLeftOffset: 'indent',
  btnLineSpace: 'lineSpacing',
  btnAddComment: 'comment',
 };
 const decorations = [];

 function elementOf(component) {
  return component?.cmpEl?.[0] || component?.el;
 }
 /* What to move for a native control (12-02 rehearsal U13). A control rendered into a toolbar
  * slot (<span class="btn-slot" id="slot-…">) keeps that slot as its own element and finds its
  * parts through it: the size and font boxes look up their list there when the dropdown opens
  * (ComboBox.alignMenuPosition), mark the selected item there and fill the list there. Moving
  * the inner box alone left those lookups empty — opening the size list threw, the editor
  * showed "使用文档时出错" and later edits were lost. Such controls move with their slot. */
 function hostOf(component) {
  const element = elementOf(component);
  const slot = component?.el;
  if (element && slot?.nodeType === 1 && slot !== element && slot.classList.contains('btn-slot') &&
      slot.firstElementChild === element && slot.childElementCount === 1) return slot;
  return element;
 }
 function group(...classes) {
  const section = document.createElement('div');
  section.className = 'xiaoo-editor-group';
  section.classList.add(...classes);
  root.append(section);
  return section;
 }
 function move(component, target, name) {
  const element = hostOf(component);
  if (!element?.parentNode) return;
  const marker = document.createComment('native toolbar position');
  const anchor = document.createComment('compact toolbar position');
  element.before(marker);
  const face = element.matches('button') ? element : element.querySelector('button');
  const original = face?.querySelector('.icon');
  if (original && nativeGlyphs[name]) {
   const glyph = icon(nativeGlyphs[name]);
   glyph.classList.add('xiaoo-native-glyph');
   original.before(glyph);
   decorations.push(glyph);
  }
  target.append(anchor, element);
  records.push({element, marker, target, name, anchor});
 }
 function moveButtons(names, target) {
  for (const name of names) move(toolbar[name], target, name);
 }
 function openProperties(kind) {
  close();
  window.XiaooOpenProperties?.(kind);
 }
 function iconOnly(control) {
  control.classList.add('xiaoo-icon-only');
  return control;
 }

 const categories = [
  ['ins', '插入', 'insert'], ['layout', '页面', 'page'], ['links', '引用', 'reference'],
  ['review', '审阅', 'review'], ['view', '视图', 'view'], ['home', '格式', 'format'], ['file', '文件', 'file'],
 ];
 // Prototype order: 菜单 | 撤销 重做 格式刷 清除格式 | 插入 | 样式 字体 字体设置 字号 |
 // 加粗 倾斜 下划线 高亮 字色 更多 | 减少缩进 增加缩进 项目符号 编号 对齐 行距 更多 | 批注 修订 | 查找 收起
 const menu = popupButton('菜单', 'menu', trigger => showMain(trigger));
 menu.classList.add('xiaoo-editor-main-menu');
 group('xiaoo-editor-keep').append(menu);
 moveButtons(['btnUndo', 'btnRedo', 'btnCopyStyle', 'btnClearStyle'], group());
 group().append(popupButton('插入', 'insert', trigger => showTab('ins', trigger)));
 const fonts = group();
 moveButtons(['listStyles', 'cmbFontName'], fonts);
 const styleButton = elementOf(toolbar.listStyles?.openButton)?.querySelector('button');
 const nativeStyleLabel = styleButton?.getAttribute('aria-label');
 fonts.append(iconOnly(button('字体设置', () => openProperties('font-settings'), 'settings')));
 moveButtons(['cmbFontSize', 'btnIncFontSize', 'btnDecFontSize'], fonts);
 const format = group();
 moveButtons(['btnBold', 'btnItalic', 'btnUnderline', 'btnHighlightColor', 'btnFontColor'], format);
 format.append(iconOnly(popupButton('更多格式', 'more', trigger => showFormatShelf(trigger))));
 const paragraph = group();
 moveButtons(['btnMarkers', 'btnNumbers', 'btnDecLeftOffset', 'btnIncLeftOffset'], paragraph);
 paragraph.append(iconOnly(popupButton('对齐', 'align', trigger => showAlignShelf(trigger))));
 moveButtons(['btnLineSpace'], paragraph);
 paragraph.append(iconOnly(popupButton('更多段落设置', 'more', trigger => showParagraphShelf(trigger), {chevron: false})));
 const review = group('xiaoo-editor-end');
 move(controller.btnsComment?.[0], review, 'btnAddComment');
 // 批注 is drawn icon-only on one line (CSS); keep its name as the hover hint.
 const commentButton = elementOf(controller.btnsComment?.[0]);
 const nativeCommentTitle = commentButton?.getAttribute('title');
 if (commentButton && !nativeCommentTitle) commentButton.setAttribute('title', '批注');
 review.append(popupButton('修订', 'review', trigger => showTab('review', trigger), {chevron: false}));
 const overflow = iconOnly(popupButton('更多工具', 'more', trigger => showOverflow(trigger)));
 overflow.hidden = true;
 overflow.dataset.xiaooOverflow = 'true';
 const fixed = group('xiaoo-editor-fixed', 'xiaoo-editor-keep');
 // Prototype 查找: the native search bar (Ctrl+F). 替换: Ctrl+H, the bar's ⋮ button, 菜单 > 文件.
 fixed.append(iconOnly(button('查找', () => {
  close();
  openNativeFind();
 }, 'search')));
 const collapse = collapseToggle(root, collapsed => {
  close();
  if (!collapsed) reflow();
 });
 fixed.append(collapse.control, overflow);

 const secondary = [...root.querySelectorAll('.xiaoo-editor-action')].filter(control =>
  !control.closest('.xiaoo-editor-keep'));
 const parked = document.createDocumentFragment();
 const secondaryRecords = secondary.map(element => {
  const anchor = document.createComment('secondary tool');
  element.before(anchor);
  return {element, anchor};
 });
 const api = main.api;
 const styleName = installStyleName();
 const fontSize = installFontSizeRule();
 const replace = installReplace(main);
 const holderController = DE.getController('DocumentHolder');
 // Present the native settings views on request. The same component, selection locks and handlers
 // serve both the context-menu entry and the compact menu. Restore the node when the sheet closes.
 const propertyNames = {Paragraph:'段落属性',Table:'表格属性',Image:'图片大小与环绕',Shape:'形状设置',TextArt:'艺术字设置',MailMerge:'邮件合并设置',Form:'表单设置',Signature:'签名设置',SendForSigning:'发送签名',FillingStatus:'填写状态'};
 const right = DE.getController('RightMenu');
 let closePropertySheet;
 function entryFor(kind) {
  const entry = right?._settings?.[Common.Utils.documentSettingsType[kind]];
  return entry?.panel && entry.btn && !entry.hidden && !entry.locked && !entry.btn.isDisabled() ? entry : null;
 }
 function openObjectProperties(kind) {
  const entry = entryFor(kind);
  if (!entry) return;
  close();
  closePropertySheet?.();
  const panel = document.getElementById(entry.panelId);
  if (!panel) return;
  const marker = document.createComment('native settings location');
  const dialog = document.createElement('dialog');
  dialog.className = 'xiaoo-object-settings';
  dialog.setAttribute('aria-label', propertyNames[kind]);
  const header = document.createElement('header');
  header.append(propertyNames[kind]);
  const closeButton = button('关闭', () => dialog.close(), 'close');
  closeButton.classList.add('xiaoo-icon-only');
  header.append(closeButton);
  const content = document.createElement('div');
  content.className = 'content-box';
  panel.before(marker);
  content.append(panel);
  dialog.append(header,content);
  document.body.append(dialog);
  let wrapPicker, wrapValue;
  const updateWrap = () => {
   const selected = wrapPicker?.getSelectedRec();
   if (wrapValue) wrapValue.textContent = selected?.get('tip') || '';
  };
  let disposed = false;
  const teardown = () => {
   if (disposed) return;
   disposed = true;
   document.removeEventListener('keydown',escape);
   api.asc_unregisterCallback?.('asc_onFocusObject',selectionChanged);
   wrapPicker?.off('item:select', updateWrap);
   wrapValue?.remove();
   marker.replaceWith(panel);
   dialog.remove();
   if (closePropertySheet === closeSheet) closePropertySheet = undefined;
  };
  const closeSheet = () => {
   dialog.close();
   teardown();
  };
  const escape = event => {
   if (event.key === 'Escape' && !dialog.querySelector('.open')) closeSheet();
  };
  const selectionChanged = () => {
   const current = entryFor(kind);
   if (!current) closeSheet();
   else if (current.props && kind !== 'MailMerge' && kind !== 'Signature') {
    current.panel.ChangeSettings(current.props);
    updateWrap();
   }
  };
  document.addEventListener('keydown',escape);
  api.asc_registerCallback('asc_onFocusObject',selectionChanged);
  dialog.addEventListener('close',teardown,{once:true});
  closePropertySheet = closeSheet;
  dialog.show();
  // The native gallery computes its visible items from its width and height.
  // Initialize and refill it only after the panel has a measurable host.
  try {
   entry.panel.ChangeSettings(kind === 'MailMerge' || kind === 'Signature' ? undefined : entry.props);
   for (const control of Object.values(entry.panel)) {
    if (!(control instanceof Common.UI.ComboDataView) || !control.isVisible()) continue;
    control.checkSize();
    const selected = control.menuPicker.getSelectedRec();
    if (selected) control.fillComboView(selected, true, true);
   }
   if (kind === 'Image') {
    wrapPicker = entry.panel.cmbWrapType.menuPicker;
    wrapValue = document.createElement('output');
    wrapValue.className = 'xiaoo-wrap-value';
    const wrap = panel.querySelector('#image-combo-wrap');
    wrap.closest('tr').previousElementSibling.querySelector('label').after(wrapValue);
    wrapPicker.on('item:select', updateWrap);
    updateWrap();
   }
   closeButton.focus();
  } catch (error) {
   closeSheet();
   throw error;
  }
 }
 function appendObjectProperties(tab) {
  const kinds = tab === 'review' ? ['MailMerge','Signature','SendForSigning','FillingStatus'] : ['Paragraph','Table','Image','Shape','TextArt','Form'];
  const shelf = document.createElement('div');
  shelf.className = 'xiaoo-native-shelf';
  for (const kind of kinds) {
   if (!entryFor(kind)) continue;
   shelf.append(button(propertyNames[kind], () => openObjectProperties(kind), 'settings'));
  }
  if (shelf.childElementCount) menuBody.append(shelf);
 }

 const nativeShowPopup = holderController?.showPopupMenu;
 const linkTools = holderController && installLinkTools(api, holderController, button);
 let referenceTerms;
 const contextItems = new Map();
 function addContextItem(nativeMenu, options, available, run) {
  const item = new Common.UI.MenuItem(options);
  const initMenu = nativeMenu.options.initMenu;
  nativeMenu.options.initMenu = function (...args) {
   initMenu.apply(this, args);
   item.setDisabled(!available());
  };
  item.on('click', () => {
   if (!available()) return;
   nativeMenu.hide();
   run();
  });
  nativeMenu.addItem(item);
  const cleanups = contextItems.get(nativeMenu) || [];
  cleanups.push(() => {
   nativeMenu.options.initMenu = initMenu;
   nativeMenu.removeItem(item);
  });
  contextItems.set(nativeMenu, cleanups);
 }
 let cropDialog;
 let headerDialog;
 let notesDialog;
 const logicDocument = () => api.WordControl.m_oLogicDocument;
 function currentTable() {
  if (api.canEdit()) return logicDocument()?.GetCurrentTable();
 }
 function openRepeatHeader() {
  const table = currentTable();
  if (!table || headerDialog?.open) return;
  headerDialog = showRepeatHeader(logicDocument(), currentTable, table);
 }
 function cropTarget() {
  const drawings = api.WordControl.m_oLogicDocument?.DrawingObjects;
  if (!drawings || !api.canEdit() || drawings.selection.cropSelection || drawings.checkSelectedObjectsProtection()) return;
  const picture = drawings.getObjectForCrop();
  if (picture?.getObjectType() === AscDFH.historyitem_type_ImageShape && picture.blipFill?.RasterImageId &&
      picture.spPr?.xfrm?.extX > 0 && picture.spPr.xfrm.extY > 0) return picture;
 }
 function openCrop() {
  const target = cropTarget();
  if (!target || cropDialog?.open) return;
  close();
  cropDialog = showPercentageCrop(api, api.WordControl.m_oLogicDocument.DrawingObjects, cropTarget, target);
 }
 function addFormatCrop() {
  const control = button('裁剪图片…', openCrop, 'settings');
  control.disabled = !cropTarget();
  return control;
 }
 function showContextMenu(nativeMenu, ...args) {
  linkTools?.hide();
  // DocumentHolder creates these menus separately from the toolbar.
  const holder = this.documentHolder;
  if (nativeMenu && !contextItems.has(nativeMenu)) {
   const kinds = nativeMenu === holder.pictureMenu ? ['Image','Shape','TextArt'] : nativeMenu === holder.tableMenu ? ['Table'] : [];
   for (const kind of kinds) addContextItem(nativeMenu,{caption:propertyNames[kind],iconCls:'menu__icon btn-settings'},()=>!!entryFor(kind),()=>openObjectProperties(kind));
   if (nativeMenu === holder.textMenu || nativeMenu === holder.tableMenu) {
    addContextItem(nativeMenu, {caption: '字体设置', iconCls: 'menu__icon btn-fontcolor'},
     () => !toolbar.cmbFontSize.isDisabled() && typeof window.XiaooOpenProperties === 'function',
     () => openProperties('font-settings'));
    if (nativeMenu === holder.tableMenu) {
     addContextItem(nativeMenu, {caption: '重复标题行…', iconCls: 'menu__icon btn-table'},
      () => !!currentTable() && !holder.menuTableAdvanced.isDisabled(), openRepeatHeader);
    }
   } else if (nativeMenu === holder.pictureMenu) {
    addContextItem(nativeMenu, {caption: '裁剪图片…', iconCls: 'menu__icon btn-menu-image'},
     () => !!cropTarget(), openCrop);
   }
  }
  return nativeShowPopup.call(this, nativeMenu, ...args);
 }
 if (nativeShowPopup) holderController.showPopupMenu = showContextMenu;

 /* The native style gallery renders thumbnails that stay blank in a one-row strip
  * (12-02 rehearsal U2). Like the prototype ("正文 ⌄") the box names the current
  * paragraph style; clicking it opens the unchanged native ⌄ gallery, which applies styles. */
 function installStyleName() {
  const combo = elementOf(toolbar.listStyles);
  if (!combo || !styleButton || typeof api?.asc_registerCallback !== 'function') {
   styleButton?.setAttribute('aria-label', '段落样式');
   return;
  }
  const label = document.createElement('span');
  label.className = 'xiaoo-style-name';
  label.setAttribute('aria-hidden', 'true');
  function update(name) {
   const text = name ? main.translationTable?.[name] || name : '';
   label.textContent = text || '样式';
   styleButton.setAttribute('aria-label', text ? '段落样式：' + text : '段落样式');
  }
  label.addEventListener('mousedown', event => event.preventDefault());
  label.addEventListener('click', event => {
   // Bootstrap closes dropdowns on document clicks; open the native menu from this click only.
   event.stopPropagation();
   if (!styleButton.disabled && !combo.classList.contains('disabled')) styleButton.click();
  });
  combo.append(label);
  update(controller._state?.prstyle);
  api.asc_registerCallback('asc_onParaStyleName', update);
  return {restore() {
   api.asc_unregisterCallback?.('asc_onParaStyleName', update);
   label.remove();
  }};
 }

 /* Size box (12-02 rehearsal U11; prototype lists Chinese sizes 初号…小五). In the Chinese
  * list the native box names a size when it has a name (14 -> 四号) and otherwise shows the
  * bare number (10), and after a number is typed or picked it shows bare numbers for the
  * rest of the session. One rule here: a Chinese name whenever the size has one, any other
  * size as "10 磅" (an overlay; the native input stays as it is for typing). Users who chose
  * western sizes in the editor's own settings keep plain numbers. Display only. */
 function installFontSizeRule() {
  const combo = toolbar.cmbFontSize;
  const element = elementOf(combo);
  const state = controller._state;
  if (!element || !combo.store?.findWhere?.({value: '12_str'}) || !state ||
      typeof controller.onApiFontSize !== 'function' || typeof api?.asc_registerCallback !== 'function') return;
  const label = document.createElement('span');
  label.className = 'xiaoo-size-points';
  label.setAttribute('aria-hidden', 'true');
  element.append(label);
  function update(size) {
   const western = !!Common.Utils.InternalSettings.get('de-settings-western-font-size');
   if (!western && state.type_fontsize !== 'string') {
    state.type_fontsize = 'string';
    state.fontsize = undefined;
    controller.onApiFontSize(size);
   }
   const points = !western && typeof size === 'number' && Number.isFinite(size) && !combo.store.findWhere({value: size + '_str'});
   label.textContent = points ? size + ' 磅' : '';
   element.classList.toggle('xiaoo-size-in-points', points);
  }
  const current = parseFloat(state.fontsize);
  if (Number.isFinite(current)) update(current);
  api.asc_registerCallback('asc_onFontSize', update);
  return {restore() {
   api.asc_unregisterCallback?.('asc_onFontSize', update);
   label.remove();
   element.classList.remove('xiaoo-size-in-points');
  }};
 }

 function restore() {
  close();
  layout?.restore();
  styleName?.restore();
  fontSize?.restore();
  closePropertySheet?.();
  replace?.restore();
  if (commentButton && !nativeCommentTitle) commentButton.removeAttribute('title');
  cropDialog?.close();
  headerDialog?.close();
  notesDialog?.close();
  referenceTerms?.restore();
  linkTools?.dispose();
  if (holderController?.showPopupMenu === showContextMenu) holderController.showPopupMenu = nativeShowPopup;
  for (const cleanups of contextItems.values()) {
   for (const remove of cleanups.reverse()) remove();
  }
  contextItems.clear();
  for (const glyph of decorations) glyph.remove();
  if (nativeStyleLabel == null) styleButton?.removeAttribute('aria-label');
  else styleButton?.setAttribute('aria-label', nativeStyleLabel);
  for (const {marker, element} of [...records].reverse()) marker.replaceWith(element);
  observer.disconnect();
  nativeRoot.hidden = false;
  root.remove();
  shell.dispose();
  document.body.classList.remove('xiaoo-compact-editor');
  Common.NotificationCenter.trigger('layout:changed');
 }
 const categoryButtons = categories.map(([id, label, glyph]) => {
  const entry = button(label, () => showMain(menu, id), glyph, 'next');
  entry.addEventListener('pointermove', event => {
   if (event.pointerType === 'mouse' && shell.active() === menu && entry.getAttribute('aria-pressed') !== 'true') {
    showMain(menu, id);
   }
  });
  return {id, entry};
 });
 const fallback = button('原生工具栏', restore);
 fallback.classList.add('xiaoo-editor-fallback');
 const aboutEntry = button(legalNotice.title, () => {
  close();
  const about = nativeAbout();
  if (about && !about.isDisabled()) about.toggle(true);
 }, 'info');
 menuNav.append(...categoryButtons.map(({entry}) => entry), aboutEntry, fallback);
 function showMain(trigger, tab) {
  close();
  for (const {id, entry} of categoryButtons) entry.setAttribute('aria-pressed', String(tab === id));
  if (tab) renderTab(tab);
  show(trigger, '菜单', tab ? 'categories' : 'root');
 }
 function showTab(tab, trigger) {
  close();
  renderTab(tab);
  show(trigger, trigger.getAttribute('aria-label'), 'tab');
 }
 function renderTab(tab) {
  if (tab === 'file') {
   renderFileMenu();
   return;
  }
  if (tab === 'layout' && logicDocument()?.GetDocPosType() === AscCommonWord.docpostype_HdrFtr) {
   const headerFooter = nativeRoot.querySelector('.box-panels > [data-tab="headerfooter"]');
   if (headerFooter) {
    moveIntoPopup(headerFooter, menuBody);
    return;
   }
  }
  if (tab === 'ins') menuBody.append(customInsertTable());
  if (tab === 'home') menuBody.append(addFormatCrop());
  if (tab === 'links') {
   referenceTerms ??= installReferenceTerms(main.appOptions.lang);
   referenceTerms?.applyFields();
   menuBody.append(button('管理脚注和尾注', () => {
    close();
    if (!notesDialog?.open) {
     notesDialog = showNotesManager(api, () => holderController.editComplete());
    }
   }, 'reference'));
  }
  const panel = nativeRoot.querySelector('.box-panels > [data-tab="' + tab + '"]');
  if (!panel) return;
  moveIntoPopup(panel, menuBody);
  if (tab === 'layout') {
   const insert = nativeRoot.querySelector('.box-panels > [data-tab="ins"]');
   const pageTools = document.createElement('div');
   pageTools.className = 'xiaoo-native-shelf';
   for (const selector of ['.slot-headerfooter', '.slot-pagenumbers']) {
    moveIntoPopup(insert?.querySelector(selector), pageTools);
   }
   if (pageTools.childElementCount) menuBody.append(pageTools);
  }
  if (tab === 'review') addAcceptAllShortcut();
  if (tab === 'home' || tab === 'review') appendObjectProperties(tab);
  if (['view', 'layout', 'home', 'review'].includes(tab)) appendNativeShortcuts(tab);
 }
 function canCompare() {
  const current = logicDocument();
  const protection = api.asc_getDocumentProtection()?.asc_getEditType();
  return !!main.appOptions.canFeatureComparison && typeof api.asc_CompareDocumentFile === 'function' &&
   !!current?.CanPerformAction() && current.CollaborativeEditing.Is_SingleUser() &&
   (protection == null || protection === Asc.c_oAscEDocProtect.None);
 }
 function appendNativeShortcuts(tab) {
  const shortcuts = document.createElement('div');
  shortcuts.className = 'xiaoo-native-shelf';
  function add(label, glyph, canOpen, open) {
   const entry = button(label, event => {
    if (!canOpen()) return;
    // The original menu click must not close a native dropdown opened by this shortcut.
    event.stopPropagation();
    close();
    open();
   }, glyph);
   entry.disabled = !canOpen();
   shortcuts.append(entry);
  }
  if (tab === 'review') {
   const review = DE.getController('Common.Controllers.ReviewChanges');
   const compare = review?.getView()?.btnCompare;
   const protection = DE.getController('DocProtection');
   const toggle = protection?.getView()?.btnProtectDoc;
   if (compare)
    add('比较文档…', 'compare', () => !compare.isDisabled() && canCompare(), () => review.onCompareClick('file'));
   if (toggle)
    add(toggle.pressed ? '取消限制编辑' : '限制编辑…', 'protect', () => !toggle.isDisabled(),
     () => protection.onProtectDocClick(!toggle.pressed));
  } else if (tab === 'view') {
   const pageNumber = document.querySelector('.statusbar #label-pages');
   add('跳转页面', 'page', () => api.getCountPages() > 0, () => {
    if (pageNumber?.getClientRects().length) pageNumber.click();
    else showPageJump(api, () => holderController.editComplete());
   });
   const links = DE.getController('Links');
   const bookmark = links?.view?.btnBookmarks;
   add('转到书签', 'bookmark', () => !!bookmark && !bookmark.isDisabled(),
    () => links.onBookmarksClick(bookmark));
  } else if (tab === 'home') {
   const canFormat = () => api.canEdit() && !toolbar.btnAlignJust.isDisabled() &&
    api.getSelectedElements()?.some(item => item.get_ObjectType() === Asc.c_oAscTypeSelectElement.Paragraph);
   const openAdvanced = (index, scopeBorders = false) => {
    const dialog = holderController.advancedParagraphClick({isChart:false});
    if (!dialog) return;
    if (scopeBorders) {
     const apply = dialog.handler;
     dialog.handler = function (result, value) {
      const doc = logicDocument();
      const paragraph = doc?.GetCurrentParagraph();
      if (result !== 'ok' || !value?.paragraphProps?.get_Borders() || !paragraph || doc.IsSelectionUse()) {
       return apply.call(this, result, value);
      }
      // The native command expands a collapsed cursor to the surrounding border group.
      // Select just this paragraph for the original apply handler and restore the caret.
      const state = doc.SaveDocumentState(false);
      paragraph.SelectThisElement(1);
      try { return apply.call(this, result, value); }
      finally { doc.LoadDocumentState(state); }
     };
    }
    dialog.setActiveCategory(index);
   };
   add('段落边框和底纹…', 'borders', canFormat, () => openAdvanced(2, true));
   add('制表位…', 'tabStop', canFormat, () => openAdvanced(4));
  } else {
   const watermark = toolbar.btnWatermark;
   const item = watermark?.menu?.items.find(option => option.value === 'edit');
   add('文字水印…', 'watermark', () => !!item && !watermark.isDisabled() && !item.isDisabled(),
    () => controller.onWatermarkSelect(watermark.menu, item));
  }
  menuBody.append(shortcuts);
 }
 function customInsertTable() {
  const nativeTable = toolbar.btnInsertTable;
  const menu = nativeTable?.menu;
  const item = menu?.items.find(option => option.value === 'custom');
  const disabled = () => !item || nativeTable.isDisabled() || item.isDisabled();
  const entry = button('插入表格…', event => {
   if (disabled()) return;
   close();
   menu.onItemClick(item, event);
  }, 'table');
  entry.disabled = disabled();
  return entry;
 }
 function renderFileMenu() {
  const list = document.createElement('div');
  // Prototype 文件 menu: 查找与替换 (the native replace panel, U10).
  const findReplace = button('查找与替换…', () => {
   close();
   replace?.open();
  }, 'search');
  findReplace.disabled = !replace;
  for (const [label, glyph, native] of [['保存', 'save', toolbar.btnSave], ['打印', 'print', toolbar.btnPrint]]) {
   const entry = button(label, () => {
    if (!native || native.isDisabled()) return;
    close();
    if (label === '保存') controller.tryToSave(native);
    else Common.NotificationCenter.trigger('file:print', toolbar);
   }, glyph);
   entry.disabled = !native || native.isDisabled();
   list.append(entry);
  }
  const leftMenu = DE.getController('LeftMenu')?.leftMenu;
  // Prototype 文件 menu: 下载 / 打印 sit with the native "download as" panel.
  const download = button('下载…', () => {
   close();
   leftMenu?.showMenu('file:saveas');
  }, 'download');
  download.disabled = !leftMenu || !main.appOptions.canDownload;
  list.insertBefore(download, list.lastChild);
  list.append(button('文件与导出…', () => {
   close();
   leftMenu?.showMenu('file');
  }, 'file'));
  list.prepend(findReplace);
  menuBody.append(list);
 }
 function showFormatShelf(trigger) {
  close();
  const shelf = document.createElement('div');
  shelf.className = 'xiaoo-native-shelf';
  for (const name of ['btnStrikeout', 'btnSuperscript', 'btnSubscript', 'btnChangeCase']) {
   moveIntoPopup(hostOf(toolbar[name]), shelf);
  }
  shelf.append(button('字体设置', () => openProperties('font-settings'), 'settings'));
  menuBody.append(shelf);
  show(trigger, '更多格式', 'shelf');
 }
 // Prototype 对齐 ⌄: the four native alignment toggles (their pressed state stays native).
 function showAlignShelf(trigger) {
  close();
  const shelf = document.createElement('div');
  shelf.className = 'xiaoo-native-shelf';
  for (const name of ['btnAlignLeft', 'btnAlignCenter', 'btnAlignRight', 'btnAlignJust']) {
   moveIntoPopup(hostOf(toolbar[name]), shelf);
  }
  menuBody.append(shelf);
  show(trigger, '对齐', 'shelf');
 }
 // Prototype ⋯ after 行距: multilevel list, formatting marks and the paragraph dialog.
 function showParagraphShelf(trigger) {
  close();
  const shelf = document.createElement('div');
  shelf.className = 'xiaoo-native-shelf';
  for (const name of ['btnMultilevels', 'btnShowHidenChars']) moveIntoPopup(hostOf(toolbar[name]), shelf);
  shelf.append(button('段落设置…', () => openProperties('paragraph'), 'paragraph'));
  menuBody.append(shelf);
  show(trigger, '更多段落设置', 'shelf');
 }
 function showOverflow(trigger) {
  close();
  const shelf = document.createElement('div');
  shelf.className = 'xiaoo-native-shelf';
  for (const {element, marker} of records) {
   if (element.parentNode === marker.parentNode) moveIntoPopup(element, shelf);
  }
  for (const {element} of secondaryRecords) {
   if (element.parentNode === parked) moveIntoPopup(element, shelf);
  }
  menuBody.append(shelf);
  show(trigger, '更多工具', 'shelf');
 }
 function addAcceptAllShortcut() {
  const accept = DE.getController('Common.Controllers.ReviewChanges')?.getView()?.btnAccept;
  const menu = accept?.menu;
  const item = menu?.items.find(option => option.value === 'all');
  if (!item || !main.api?.asc_HaveRevisionsChanges) return;
  const available = () => !accept.isDisabled() && !item.isDisabled() && main.api.asc_HaveRevisionsChanges(true);
  const shortcut = button('接受所有修订', event => {
   if (!available()) return;
   close();
   menu.onItemClick(item, event);
  });
  shortcut.classList.add('xiaoo-review-accept-all');
  shortcut.disabled = !available();
  menuBody.prepend(shortcut);
 }
 // Narrow windows move native controls into "更多工具", least used first.
 const priority = [
  'btnIncFontSize', 'btnDecFontSize',
  'btnCopyStyle', 'btnClearStyle', 'btnDecLeftOffset', 'btnIncLeftOffset', 'btnLineSpace',
  'btnHighlightColor', 'btnFontColor', 'btnMarkers', 'btnNumbers', 'listStyles',
  'btnUnderline', 'btnItalic', 'btnBold', 'btnUndo', 'btnRedo', 'cmbFontName', 'cmbFontSize', 'btnAddComment',
 ];
 const ordered = [...records].sort((a, b) => priority.indexOf(a.name) - priority.indexOf(b.name));
 function reflow() {
  if (!root.isConnected) return;
  close();
  for (const {anchor, element} of [...records, ...secondaryRecords]) anchor.after(element);
  for (const group of root.children) group.hidden = false;
  if (collapse.collapsed()) {
   overflow.hidden = true;
   return;
  }
  overflow.hidden = true;
  overflow.hidden = root.scrollWidth <= root.clientWidth + 1;
  if (overflow.hidden) return;
  // Consolidate both ellipsis triggers first. Their complete shelves remain reachable via the rightmost menu.
  for (const {element} of secondaryRecords.filter(({element}) => element.title.startsWith('更多'))) parked.append(element);
  for (const {element, marker, target} of ordered) {
   if (root.scrollWidth <= root.clientWidth + 1) break;
   marker.after(element);
   if (!target.children.length) target.hidden = true;
  }
  for (const {element} of secondaryRecords) {
   if (root.scrollWidth <= root.clientWidth + 1) break;
   parked.append(element);
  }
  for (const section of root.children) if (!section.childElementCount) section.hidden = true;
 }
 const observer = new ResizeObserver(reflow);
 window.XiaooCompactUI = {version: 1, mode: 'edit', restore};
 nativeRoot.hidden = true;
 toolbarRoot.append(root);
 document.body.append(popover);
 document.body.classList.add('xiaoo-compact-editor');
 Common.NotificationCenter.trigger('layout:changed');
 layout = fitEditorLayout();
 style.addEventListener('load', () => {
  reflow();
  layout.relayout();
  Common.NotificationCenter.trigger('layout:changed', 'rightmenu');
 }, {once:true});
 requestAnimationFrame(reflow);
 observer.observe(root);
}

/* Read-only session (editorConfig.mode "view"): the same prototype row.
 * In view mode ONLYOFFICE does not create its editing buttons at all, and this
 * function never looks them up: the editing tools are inert placeholders
 * (disabled, no handler) and the live entries below only open viewer features
 * that the native read-only UI already offers. */
function installViewer(main, style) {
 const nativeRoot = document.querySelector('#toolbar > .toolbar');
 const toolbarRoot = document.querySelector('#toolbar');
 if (!nativeRoot || !toolbarRoot) return;
 const options = main.appOptions;
 const api = main.api;
 const leftMenuController = DE.getController('LeftMenu');
 const leftMenu = leftMenuController?.leftMenu;
 const holder = DE.getController('DocumentHolder');
 let layout;
 const root = document.createElement('div');
 root.className = 'xiaoo-editor-toolbar xiaoo-editor-readonly';
 root.setAttribute('role', 'toolbar');
 root.setAttribute('aria-label', '文档查看（只读）');
 const shell = createMenuShell(root);
 const {menuNav, menuBody, moveIntoPopup, close, show, popupButton} = shell;
 const commands = {
  find: {label: '查找', glyph: 'search', available: () => typeof leftMenuController?.onShortcut === 'function',
   run: () => openNativeFind()},
  print: {label: '打印', glyph: 'print', available: () => !!options.canPrint,
   run: () => Common.NotificationCenter.trigger('file:print')},
  download: {label: '下载…', glyph: 'download', available: () => !!leftMenu && !!options.canDownload,
   run: () => leftMenu.showMenu('file:saveas')},
  fileInfo: {label: '文件信息…', glyph: 'file', available: () => !!leftMenu, run: () => leftMenu.showMenu('file')},
  pageJump: {label: '跳转页面', glyph: 'page', available: () => api?.getCountPages?.() > 0,
   run: () => showPageJump(api, () => holder?.editComplete?.())},
 };
 function command(name) {
  const {label, glyph, available, run} = commands[name];
  const entry = button(label, () => {
   if (!available()) return;
   close();
   run();
  }, glyph);
  entry.disabled = !available();
  entry.dataset.xiaooCommand = name;
  return entry;
 }
 function group(...classes) {
  const section = document.createElement('div');
  section.className = 'xiaoo-editor-group';
  section.classList.add(...classes);
  root.append(section);
  return section;
 }
 // Inert stand-in for an editing tool: disabled, no handler, never a native control.
 function inert(label, glyph, {caption = false, chevron = false, field = false} = {}) {
  const control = button(label, null, glyph, chevron ? 'chevron' : undefined);
  control.disabled = true;
  control.dataset.xiaooInert = 'true';
  control.title = label + '（只读，不能修改）';
  if (field) control.classList.add('xiaoo-editor-field');
  else if (!caption) control.classList.add('xiaoo-icon-only');
  return control;
 }

 const menu = popupButton('菜单', 'menu', trigger => showMain(trigger));
 menu.classList.add('xiaoo-editor-main-menu');
 group('xiaoo-editor-keep').append(menu);
 group('xiaoo-editor-optional').append(inert('撤销', 'undo'), inert('重做', 'redo'), inert('格式刷', 'brush'), inert('清除格式', 'eraser'));
 group('xiaoo-editor-optional').append(inert('插入', 'insert', {caption: true, chevron: true}));
 group('xiaoo-editor-optional').append(inert('样式', null, {field: true, chevron: true}), inert('字体', null, {field: true, chevron: true}),
  inert('字体设置', 'settings'), inert('字号', null, {field: true, chevron: true}), inert('增大字号', 'grow'), inert('减小字号', 'shrink'));
 group('xiaoo-editor-optional').append(inert('加粗', 'bold'), inert('倾斜', 'italic'), inert('下划线', 'underline'),
  inert('文字高亮', 'highlight', {chevron: true}), inert('字体颜色', 'color', {chevron: true}), inert('更多格式', 'more', {chevron: true}));
 group('xiaoo-editor-optional').append(inert('项目符号', 'bullets', {chevron: true}), inert('编号', 'numbering', {chevron: true}),
  inert('减少缩进', 'outdent'), inert('增加缩进', 'indent'), inert('对齐', 'align', {chevron: true}), inert('行距', 'lineSpacing', {chevron: true}),
  inert('更多段落设置', 'more'));
 group('xiaoo-editor-end', 'xiaoo-editor-optional').append(inert('批注', 'comment'), inert('修订', 'review', {caption: true}));
 const fixed = group('xiaoo-editor-fixed', 'xiaoo-editor-keep');
 const find = command('find');
 find.classList.add('xiaoo-icon-only');
 const collapse = collapseToggle(root, collapsed => {
  close();
  if (!collapsed) reflow();
 });
 fixed.append(find, collapse.control);

 // Read-only menu: only 视图 and 文件 (prototype keeps the others but every entry in them edits).
 const categories = [['view', '视图', 'view'], ['file', '文件', 'file']];
 const categoryButtons = categories.map(([id, label, glyph]) => {
  const entry = button(label, () => showMain(menu, id), glyph, 'next');
  entry.addEventListener('pointermove', event => {
   if (event.pointerType === 'mouse' && shell.active() === menu && entry.getAttribute('aria-pressed') !== 'true') showMain(menu, id);
  });
  return {id, entry};
 });
 const aboutEntry = button(legalNotice.title, () => {
  close();
  const about = nativeAbout();
  if (about && !about.isDisabled()) about.toggle(true);
 }, 'info');
 const fallback = button('原生工具栏', restore);
 fallback.classList.add('xiaoo-editor-fallback');
 menuNav.append(...categoryButtons.map(({entry}) => entry), aboutEntry, fallback);
 function showMain(trigger, tab) {
  close();
  for (const {id, entry} of categoryButtons) entry.setAttribute('aria-pressed', String(tab === id));
  if (tab === 'view') {
   // The native read-only 视图 panel: outline, zoom, fit, page view, theme.
   const panel = nativeRoot.querySelector('.box-panels > [data-tab="view"]');
   if (panel) moveIntoPopup(panel, menuBody);
   const shortcuts = document.createElement('div');
   shortcuts.className = 'xiaoo-native-shelf';
   shortcuts.append(command('pageJump'));
   menuBody.append(shortcuts);
  } else if (tab === 'file') {
   const list = document.createElement('div');
   list.append(command('find'), command('download'), command('print'), command('fileInfo'));
   menuBody.append(list);
  }
  show(trigger, '菜单', tab ? 'categories' : 'root');
 }

 const optional = [...root.querySelectorAll('.xiaoo-editor-optional')];
 // Hidden first when the window is narrow (inert, so nothing becomes unreachable).
 // Same order as the prototype at narrower widths: paragraph tools, then history, format, fonts…
 const hideOrder = [5, 1, 4, 3, 2, 6].map(index => root.children[index]).filter(Boolean);
 function reflow() {
  if (!root.isConnected) return;
  close();
  for (const section of optional) section.hidden = false;
  if (collapse.collapsed()) return;
  for (const section of hideOrder) {
   if (root.scrollWidth <= root.clientWidth + 1) break;
   section.hidden = true;
  }
 }
 function restore() {
  observer.disconnect();
  layout?.restore();
  root.remove();
  shell.dispose();
  nativeRoot.hidden = false;
  document.body.classList.remove('xiaoo-compact-editor', 'xiaoo-compact-readonly');
  Common.NotificationCenter.trigger('layout:changed');
 }
 const observer = new ResizeObserver(reflow);
 window.XiaooCompactUI = {version: 1, mode: 'view', restore};
 nativeRoot.hidden = true;
 toolbarRoot.append(root);
 document.body.append(shell.popover);
 document.body.classList.add('xiaoo-compact-editor', 'xiaoo-compact-readonly');
 Common.NotificationCenter.trigger('layout:changed');
 layout = fitEditorLayout();
 style.addEventListener('load', () => {
  reflow();
  layout.relayout();
  Common.NotificationCenter.trigger('layout:changed', 'rightmenu');
 }, {once: true});
 requestAnimationFrame(reflow);
 observer.observe(root);
}

function installLinkTools(api, holder, button) {
 const bar = document.createElement('div');
 bar.className = 'xiaoo-link-tools';
 bar.hidden = true;
 bar.setAttribute('role', 'toolbar');
 bar.setAttribute('aria-label', '链接工具');
 let activeLink;
 const listeners = new AbortController();
 const capture = {capture: true, signal: listeners.signal};

 function currentLink() {
  const selected = api.getSelectedElements();
  if (!selected.some(item => item.get_ObjectType() === Asc.c_oAscTypeSelectElement.Hyperlink)) return;
  const {hyperProps, paraProps, headerProps, tableProps} = holder.fillMenuProps(selected)?.menu_props ?? {};
  const value = hyperProps?.value;
  const link = value?.get_InternalHyperlink();
  if (!link?.IsUseInDocument() || hyperProps.isSeveralLinks) return;
  const protection = holder.documentHolder._docProtection;
  const editable = api.canEdit() && !holder._isDisabled &&
   !protection.isReadOnly && !protection.isFormsOnly && !protection.isCommentsOnly &&
   !paraProps?.locked && !headerProps?.locked && !tableProps?.locked;
  return {value, link, editable};
 }
 function destination(link) {
  const anchor = link.IsTopOfDocument() ? '_top' : link.GetAnchor();
  const url = link.GetValue();
  if (!url) return anchor && '#' + anchor;
  return /^(https?:\/\/|mailto:)/i.test(url) ? url + (anchor ? '#' + anchor : '') : '';
 }
 function hide() {
  activeLink = undefined;
  bar.hidden = true;
 }
 function run(action, event) {
  const current = currentLink();
  if (!current || current.link !== activeLink) {
   hide();
   return;
  }
  hide();
  if (action === 'open') {
   const target = destination(current.link);
   if (target) {
    if (target.startsWith('#')) api.sync_HyperlinkClickCallback(target);
    else window.open(target, '_blank', 'noopener,noreferrer');
   }
   holder.editComplete();
   return;
  }
  if (current.editable) {
   const item = {hyperProps: {value: current.value}};
   if (action === 'edit') holder.editHyperlink(item, event);
   else holder.onRemoveHyperlink(item, event);
  }
 }
 const openLink = button('打开链接', event => run('open', event), 'openLink');
 const editLink = button('编辑链接', event => run('edit', event), 'review');
 const removeLink = button('移除链接', event => run('remove', event), 'removeLink');
 const closeLink = button('关闭链接工具', () => {
  hide();
  holder.editComplete();
 }, 'close');
 closeLink.classList.add('xiaoo-icon-only');
 bar.append(openLink, editLink, removeLink, closeLink);

 document.addEventListener('click', event => {
  if (!event.target.matches('#id_viewer, #id_viewer_overlay') ||
      event.detail !== 1 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  const {m_oLogicDocument: doc, m_oDrawingDocument: drawing} = api.WordControl;
  const pos = drawing.ConvertCoordsFromCursor2(event.clientX, event.clientY);
  if (pos.Page < 0 || doc.IsSelectionUse() || !doc.IsInText(pos.X, pos.Y, pos.Page)) return;
  const current = currentLink();
  if (!current) return;
  activeLink = current.link;
  openLink.disabled = !destination(activeLink);
  editLink.disabled = removeLink.disabled = !current.editable;
  holder.hideScreentip();
  bar.hidden = false;
  const left = Math.max(8, Math.min(event.clientX, innerWidth - bar.offsetWidth - 8));
  const top = event.clientY + 20 + bar.offsetHeight < innerHeight
   ? event.clientY + 20 : Math.max(8, event.clientY - bar.offsetHeight - 12);
  bar.style.left = left + 'px';
  bar.style.top = top + 'px';
 }, capture);
 document.addEventListener('pointerdown', event => {
  if (!bar.contains(event.target)) hide();
 }, capture);
 document.addEventListener('keydown', event => {
  if (bar.hidden) return;
  if (event.key === 'Escape' || !bar.contains(event.target)) {
   const restoreFocus = bar.contains(document.activeElement);
   hide();
   if (restoreFocus) holder.editComplete();
  }
 }, capture);
 document.addEventListener('wheel', hide, {passive: true, ...capture});
 window.addEventListener('resize', hide, capture);
 api.asc_registerCallback('asc_onZoomChange', hide);
 document.body.append(bar);

 return {hide, dispose() {
  listeners.abort();
  api.asc_unregisterCallback('asc_onZoomChange', hide);
  bar.remove();
 }};
}

function installReferenceTerms(language) {
 if (!/^zh($|[-_])/i.test(language ?? '')) return;
 const view = DE.getController('Links')?.view;
 if (!view) return;
 const noteMenus = (view.btnsNotes ?? []).map(button => button.menu).filter(Boolean);
 const contentsMenus = [view.btnContentsUpdate?.menu, view.contentsUpdateMenu].filter(Boolean);
 const noteLabels = {
  textTitle:'脚注和尾注设置', textApplyTo:'应用于', textContinue:'连续编号',
  textDocEnd:'文档结尾', textDocument:'整篇文档', textEachPage:'每页重新编号',
  textEachSection:'每节重新编号', textNumbering:'编号方式', textNumFormat:'编号格式',
  textPageBottom:'页底', textSectEnd:'节的结尾', textSection:'本节',
 };
 const noteCaptions = {settings:'脚注和尾注设置', delele:'删除脚注和尾注', convert:'转换脚注和尾注'};
 const captionDialog = DE.Views.CaptionDialog?.prototype;
 const nativeCaptionSettings = captionDialog?.getSettings;
 const restore = [];

 function setProperties(target, labels) {
  if (!target) return;
  for (const [key, label] of Object.entries(labels)) {
   const original = target[key];
   if (original === label) continue;
   target[key] = label;
   restore.push(() => {if (target[key] === label) target[key] = original;});
  }
 }
 function setCaption(control, label) {
  if (!control || !label || control.caption === label) return;
  const original = control.caption;
  control.setCaption(label);
  restore.push(() => {if (control.caption === label) control.setCaption(original);});
 }
 function setHint(control, label) {
  if (!control || control.hint === label) return;
  const original = control.hint;
  control.updateHint(label);
  restore.push(() => {if (control.hint === label) control.updateHint(original);});
 }
 function applyNotes(menu) {
  // The native locale can finish loading after the compact toolbar is mounted.
  setProperties(DE.Views.NoteSettingsDialog?.prototype, noteLabels);
  setProperties(DE.Views.NotesRemoveDialog?.prototype, {textTitle:'删除脚注和尾注'});
  for (const item of menu.items) setCaption(item, noteCaptions[item.value]);
 }
 function applyContents(menu) {
  setCaption(menu.items.find(item => item.value === 'all'), '更新整个目录');
 }
 function getCaptionSettings() {
  const settings = nativeCaptionSettings.call(this);
  // The native dialog uses a zero-based picker; STYLEREF and SEQ take levels 1–9.
  settings.put_HeadingLvl(settings.get_IncludeChapterNumber() ? settings.get_HeadingLvl() + 1 : null);
  return settings;
 }
 function applyFields() {
  setProperties(captionDialog, {textTitle:'插入题注'});
  if (nativeCaptionSettings) setProperties(captionDialog, {getSettings:getCaptionSettings});
  setProperties(DE.Views.CrossReferenceDialog?.prototype, {
   textWhich:'选择题注', textCaption:'整条题注', textOnlyCaption:'仅题注文本'
  });
  setCaption(view.btnCaption, '题注');
  setHint(view.btnCaption, '插入题注');
  setCaption(view.btnContentsUpdate, '更新目录');
  setHint(view.btnContentsUpdate, '更新目录');
 }

 for (const menu of noteMenus) menu.on('show:after', applyNotes);
 for (const menu of contentsMenus) menu.on('show:after', applyContents);
 return {applyFields, restore() {
  for (const menu of noteMenus) menu.off('show:after', applyNotes);
  for (const menu of contentsMenus) menu.off('show:after', applyContents);
  for (const reset of restore.reverse()) reset();
 }};
}

function showNotesManager(api, restoreFocus) {
 const doc = api.WordControl.m_oLogicDocument;
 const dialog = document.createElement('dialog');
 dialog.className = 'xiaoo-editor-dialog xiaoo-notes-dialog';
 dialog.setAttribute('aria-labelledby', 'xiaoo-notes-title');
 dialog.setAttribute('oo_editor_input', 'true');
 dialog.innerHTML = '<h2 id="xiaoo-notes-title">管理脚注和尾注</h2>'
  + '<label for="xiaoo-note-picker">注释</label><select id="xiaoo-note-picker" oo_editor_input="true"></select>'
  + '<div class="xiaoo-note-text" aria-label="注释内容"></div>'
  + '<p role="status"></p><div class="xiaoo-editor-dialog-buttons">'
  + '<button type="button" data-note-action="delete">删除注释及引用</button>'
  + '<button type="button" data-note-action="reference">定位正文</button>'
  + '<button type="button" data-note-action="edit">编辑注释</button>'
  + '<button type="button" data-note-action="close">关闭</button></div>';
 const select = dialog.querySelector('select');
 const preview = dialog.querySelector('.xiaoo-note-text');
 const status = dialog.querySelector('[role=status]');
 let entries;
 function getNotes() {
  return [
   ...doc.GetFootnotesList(null, null).map(note => ({note, name:'脚注'})),
   ...doc.GetEndnotesList(null, null).map(note => ({note, name:'尾注'})),
  ];
 }
 function updateSelection() {
  const entry = entries[Number(select.value)];
  preview.textContent = entry?.note.GetHint().trim() || (entry ? '注释暂无正文' : '暂无脚注或尾注');
  select.disabled = !entry;
  for (const control of dialog.querySelectorAll('[data-note-action]:not([data-note-action="close"])')) {
   control.disabled = !entry || (control.dataset.noteAction === 'delete' && !api.canEdit());
  }
 }
 function refresh(index = 0) {
  doc.ClearListsCache();
  entries = getNotes();
  select.replaceChildren(...entries.map(({note, name}, i) => {
   const ref = note.GetRef();
   const mark = ref?.GetCustomText() || ref?.private_GetString() || i + 1;
   const text = note.GetHint().replace(/\s+/g, ' ').trim().slice(0, 48);
   return new Option(name + ' ' + mark + (text ? ' · ' + text : ''), String(i));
  }));
  select.selectedIndex = Math.min(index, entries.length - 1);
  updateSelection();
 }
 select.onchange = () => {
  status.textContent = '';
  updateSelection();
 };
 dialog.addEventListener('click', event => {
  const action = event.target.closest('[data-note-action]')?.dataset.noteAction;
  if (!action) return;
  if (action === 'close') {
   dialog.close();
   return;
  }
  const index = Number(select.value);
  const entry = entries[index];
  const ref = entry?.note.GetRef();
  const run = ref?.GetRun();
  const position = run?.GetElementPosition(ref);
  if (!run?.IsUseInDocument() || position < 0 || !getNotes().some(({note}) => note === entry.note)) {
   refresh(index);
   status.textContent = '注释已变化，请重新选择。';
   return;
  }
  doc.RemoveSelection();
  if (action === 'edit') {
   entry.note.MoveCursorToEndPos(false);
   entry.note.GetCurrentParagraph().Document_SetThisElementCurrent(true);
   dialog.close();
   return;
  }
  doc.EndFootnotesEditing();
  doc.EndEndnotesEditing();
  run.SetCursorPosition(position);
  run.Make_ThisElementCurrent(true);
  if (action === 'reference') {
   dialog.close();
   return;
  }
  const target = {Type:AscCommon.changestype_2_ElementsArray_and_Type,
   Elements:[run.GetParagraph()], CheckType:AscCommon.changestype_Paragraph_Content};
  if (!api.canEdit() || doc.Document_Is_SelectionLocked(AscCommon.changestype_None, target, true) !== false) {
   status.textContent = '当前引用无法删除，请检查文档权限。';
   return;
  }
  // Use the same reference removal and style cleanup as the stock notes command.
  doc.StartAction(AscDFH.historydescription_Document_RemoveAllFootnotes);
  run.RemoveElement(ref);
  if (run.GetRStyle() === doc.GetStyles().GetDefaultFootnoteReference()) run.SetRStyle(undefined);
  // Removing a reference can consult the old note list while clearing its content.
  doc.ClearListsCache();
  doc.Recalculate();
  doc.FinalizeAction();
  refresh(index);
 });
 dialog.addEventListener('close', () => {
  dialog.remove();
  restoreFocus();
 }, {once: true});
 refresh();
 document.body.append(dialog);
 dialog.showModal();
 return dialog;
}

function showPageJump(api, restoreFocus) {
 const dialog = document.createElement('dialog');
 dialog.className = 'xiaoo-editor-dialog';
 dialog.setAttribute('aria-labelledby', 'xiaoo-page-jump-title');
 dialog.setAttribute('oo_editor_input', 'true');
 dialog.innerHTML = '<form novalidate><h2 id="xiaoo-page-jump-title">跳转页面</h2>'
  + '<label>页码 <span data-pages></span><input type="number" min="1" step="1" required oo_editor_input="true"></label>'
  + '<p role="status"></p><div class="xiaoo-editor-dialog-buttons">'
  + '<button type="button" data-cancel>取消</button><button type="submit">跳转</button></div></form>';
 const input = dialog.querySelector('input');
 function updatePageCount() {
  const count = api.getCountPages();
  input.max = count;
  dialog.querySelector('[data-pages]').textContent = '（共 ' + count + ' 页）';
  return count;
 }
 updatePageCount();
 input.value = api.getCurrentPage() + 1;
 dialog.querySelector('[data-cancel]').onclick = () => dialog.close();
 dialog.querySelector('form').onsubmit = event => {
  event.preventDefault();
  const page = input.valueAsNumber;
  const count = updatePageCount();
  if (!Number.isInteger(page) || page < 1 || page > count) {
   dialog.querySelector('[role=status]').textContent = '请输入 1–' + count + ' 之间的整数。';
   input.select();
   return;
  }
  dialog.close();
  api.goToPage(page - 1);
 };
 dialog.addEventListener('close', () => {
  dialog.remove();
  restoreFocus();
 }, {once:true});
 document.body.append(dialog);
 dialog.showModal();
 input.select();
}

function showRepeatHeader(doc, currentTable, table) {
 const rows = Array.from({length: table.GetRowsCount()}, (_, index) => table.Get_Row(index));
 const headers = rows.map(row => !!row.IsHeader());
 const dialog = document.createElement('dialog');
 dialog.className = 'xiaoo-editor-dialog';
 dialog.setAttribute('aria-labelledby', 'xiaoo-repeat-header-title');
 dialog.setAttribute('oo_editor_input', 'true');
 dialog.innerHTML = '<form novalidate><h2 id="xiaoo-repeat-header-title">重复标题行</h2>'
  + '<label>从首行开始重复的行数<input type="number" min="0" step="1" required oo_editor_input="true"></label>'
  + '<p>输入 0 可取消重复，表格至少保留一行正文。</p>'
  + '<p role="status"></p><div class="xiaoo-editor-dialog-buttons">'
  + '<button type="button" data-cancel>取消</button><button type="submit">应用</button></div></form>';
 const input = dialog.querySelector('input');
 const status = dialog.querySelector('[role=status]');
 input.max = rows.length - 1;
 input.value = table.GetRowsCountInHeader();
 dialog.querySelector('[data-cancel]').onclick = () => dialog.close();
 dialog.querySelector('form').onsubmit = event => {
  event.preventDefault();
  const count = input.valueAsNumber;
  if (!Number.isInteger(count) || count < 0 || count >= rows.length) {
   status.textContent = '请输入 0–' + input.max + ' 之间的整数。';
   return;
  }
  if (currentTable() !== table || table.GetRowsCount() !== rows.length ||
      rows.some((row, i) => table.Get_Row(i) !== row || !!row.IsHeader() !== headers[i])) {
   status.textContent = '当前表格已变化，请重新打开设置。';
   return;
  }
  // Word SDK value 2 denotes the continuation of a vertically merged cell.
  const firstBodyRow = rows[count];
  for (let cell = 0; count > 0 && cell < firstBodyRow.GetCellsCount(); cell++) {
   if (firstBodyRow.Get_Cell(cell).GetVMerge() === 2) {
    status.textContent = '合并单元格跨越标题边界，请先拆分单元格或调整行数。';
    return;
   }
  }
  if (headers.every((header, index) => header === (index < count))) {
   dialog.close();
   return;
  }
  if (doc.Document_Is_SelectionLocked(AscCommon.changestype_Table_Properties) !== false) {
   status.textContent = '表格当前无法编辑，请检查权限或稍后重试。';
   return;
  }
  doc.StartAction(AscDFH.historydescription_Document_ApplyTablePr);
  rows.forEach((row, index) => {
   if (headers[index] !== (index < count)) row.SetHeader(index < count);
  });
  doc.Recalculate();
  doc.Document_UpdateInterfaceState();
  doc.FinalizeAction();
  dialog.close();
 };
 dialog.addEventListener('close', () => dialog.remove(), {once: true});
 document.body.append(dialog);
 dialog.showModal();
 return dialog;
}

function showPercentageCrop(api, drawings, cropTarget, picture) {
 const fill = picture.blipFill;
 // The serialized transform holds local dimensions even inside a scaled drawing group.
 const transform = picture.spPr.xfrm;
 const {extX: width, extY: height} = transform;
 const source = fill.srcRect;
 const spans = {width: (source?.r ?? 100) - (source?.l ?? 0), height: (source?.b ?? 100) - (source?.t ?? 0)};
 const initial = [source?.t ?? 0, 100 - (source?.b ?? 100), source?.l ?? 0, 100 - (source?.r ?? 100)];
 const labels = ['上侧裁剪（%）', '下侧裁剪（%）', '左侧裁剪（%）', '右侧裁剪（%）'];
 const dialog = document.createElement('dialog');
 dialog.className = 'xiaoo-editor-dialog';
 dialog.setAttribute('aria-labelledby', 'xiaoo-crop-title');
 dialog.setAttribute('oo_editor_input', 'true');
 dialog.innerHTML = '<form novalidate><h2 id="xiaoo-crop-title">裁剪图片</h2>'
  + '<div class="xiaoo-crop-fields">' + labels.map(label => '<label>' + label
   + '<input type="number" min="0" max="90" step="any" required oo_editor_input="true"></label>').join('')
  + '</div><canvas aria-label="图片裁剪预览" hidden></canvas>'
  + '<p role="status"></p><div class="xiaoo-editor-dialog-buttons">'
  + '<button type="button" data-reset>还原完整图片</button>'
  + '<button type="button" data-cancel>取消</button><button type="submit">应用</button></div></form>';
 const inputs = [...dialog.querySelectorAll('input')];
 const canvas = dialog.querySelector('canvas');
 const status = dialog.querySelector('[role=status]');
 const round = value => Math.round(value * 1000) / 1000;
 inputs.forEach((input, index) => { input.value = round(initial[index]); });
 const cachedImage = api.ImageLoader?.map_image_index?.[AscCommon.getFullImageSrc2(fill.RasterImageId)]?.Image;
 const values = () => inputs.map(input => round(input.valueAsNumber));
 const valid = ([top, bottom, left, right]) => [top, bottom, left, right].every(n => n >= 0 && n <= 90)
   && top + bottom < 95 && left + right < 95;
 const invalidMessage = '每侧应为 0–90%，相对两侧合计须小于 95%。';
 function preview() {
  const crop = values();
  const validCrop = valid(crop);
  status.textContent = validCrop ? '' : invalidMessage;
  canvas.hidden = !cachedImage?.naturalWidth || !validCrop;
  if (canvas.hidden) return;
  const [top, bottom, left, right] = crop;
  const srcWidth = cachedImage.naturalWidth * (100 - left - right) / 100;
  const srcHeight = cachedImage.naturalHeight * (100 - top - bottom) / 100;
  const factor = Math.min(280 / srcWidth, 170 / srcHeight, 1);
  canvas.width = Math.max(1, Math.round(srcWidth * factor));
  canvas.height = Math.max(1, Math.round(srcHeight * factor));
  canvas.getContext('2d').drawImage(cachedImage, cachedImage.naturalWidth * left / 100,
   cachedImage.naturalHeight * top / 100, srcWidth, srcHeight, 0, 0, canvas.width, canvas.height);
 }
 dialog.addEventListener('input', preview);
 dialog.querySelector('[data-reset]').onclick = () => {
  inputs.forEach(input => { input.value = '0'; });
  preview();
 };
 dialog.querySelector('[data-cancel]').onclick = () => dialog.close();
 dialog.querySelector('form').onsubmit = event => {
  event.preventDefault();
  const crop = values();
  if (!valid(crop)) {
   status.textContent = invalidMessage;
   return;
  }
  if (cropTarget() !== picture || picture.blipFill !== fill || picture.spPr.xfrm !== transform ||
      transform.extX !== width || transform.extY !== height) {
   status.textContent = '当前图片已变化，请重新打开裁剪设置。';
   return;
  }
  if (crop.every((n, index) => n === round(initial[index]))) {
   dialog.close();
   return;
  }
  const [top, bottom, left, right] = crop;
  const rect = new AscFormat.CSrcRect(left, top, 100 - right, 100 - bottom);
  const newHeight = height * (100 - top - bottom) * spans.width / ((100 - left - right) * spans.height);
  if (!Number.isFinite(newHeight) || newHeight <= 0) {
   status.textContent = '无法读取图片比例，请使用拖动裁剪。';
   return;
  }
  let applied = false;
  drawings.checkSelectedObjectsAndCallback(() => {
   picture.checkSrcRect();
   picture.setSrcRect(rect);
   transform.setExtY(newHeight);
   picture.parent?.CheckWH?.();
   picture.parent?.Check_WrapPolygon?.();
   applied = true;
  }, [], false);
  if (applied) {
   dialog.close();
   api.UpdateInterfaceState();
  } else {
   status.textContent = '图片当前无法编辑，请检查权限或稍后重试。';
  }
 };
 dialog.addEventListener('close', () => dialog.remove(), {once: true});
 document.body.append(dialog);
 dialog.showModal();
 preview();
 return dialog;
}
})();
