import { initShell } from './ui.js';

const activePage = document.body.dataset.page || '';
initShell(activePage);
