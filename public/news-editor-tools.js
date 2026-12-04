(function () {
  'use strict';
  let catalog;
  window.HJNewsEditor = {
    catalog() {
      if (!catalog) {
        const pending = HJ.api('/api/admin/news-catalog').then(({ news }) => news).catch((error) => {
          if (catalog === pending) catalog = null;
          throw error;
        });
        catalog = pending;
      }
      return catalog;
    },
    refreshCatalog() { catalog = null; },
  };

  const dialog = document.getElementById('read-report');
  if (!dialog) return;
  const open = document.getElementById('open-read-report');
  const status = document.getElementById('read-report-status');
  const total = document.getElementById('read-report-total');
  const body = document.getElementById('read-report-rows');
  const table = body.closest('table');
  const format = new Intl.NumberFormat('hu-HU');
  const date = new Intl.DateTimeFormat('hu-HU', { dateStyle: 'medium', timeZone: 'UTC' });
  let activeRequest = 0;
  let period = '7';

  async function load() {
    const current = ++activeRequest;
    status.textContent = 'Olvasottság betöltése…';
    total.textContent = '';
    table.hidden = true;
    body.replaceChildren();
    for (const button of dialog.querySelectorAll('[data-report-days]')) {
      button.setAttribute('aria-pressed', String(button.dataset.reportDays === period));
    }
    try {
      const report = await HJ.api('/api/admin/article-read-report?nap=' + period);
      if (current !== activeRequest || !dialog.open) return;
      const start = date.format(new Date(report.start));
      const end = date.format(new Date(report.end));
      total.textContent = start + ' – ' + end + ' · ' + format.format(report.reads) + ' mért olvasás';
      status.textContent = report.rows.length ? '' : 'Ebben az időszakban még nincs mért olvasás.';
      for (const entry of report.rows) {
        const row = body.insertRow();
        const title = document.createElement('a');
        title.href = entry.url;
        title.textContent = entry.title;
        row.insertCell().append(title);
        row.insertCell().textContent = entry.individual ? 'Önálló hír' : 'Térképes hír';
        row.insertCell().textContent = format.format(entry.reads);
      }
      table.hidden = report.rows.length === 0;
    } catch {
      if (current === activeRequest && dialog.open) status.textContent = 'Az olvasottsági adatok most nem érhetők el.';
    }
  }

  open.addEventListener('click', () => { dialog.showModal(); load(); });
  dialog.addEventListener('close', () => { activeRequest++; open.focus(); });
  dialog.querySelector('[data-report-close]').addEventListener('click', () => dialog.close());
  for (const button of dialog.querySelectorAll('[data-report-days]')) {
    button.addEventListener('click', () => { period = button.dataset.reportDays; load(); });
  }
})();
