document.addEventListener('DOMContentLoaded', () => {
    // --- SERVER CONFIG (from CSV Order) ---
    const SERVER_URL = '/upload';
    let selectedFileN8n = null;

    // --- UI Context & Navigation ---
    const dateDisplay = document.getElementById('current-date');
    if (dateDisplay) {
        const now = new Date();
        const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
        dateDisplay.textContent = now.toLocaleDateString('es-ES', options);
    }

    Chart.defaults.color = '#94a3b8';
    Chart.defaults.borderColor = 'rgba(255, 255, 255, 0.1)';
    const chartInstances = {};

    const navLinks = document.querySelectorAll('.nav-link');
    const sections = document.querySelectorAll('.dashboard-section');
    const viewTitle = document.getElementById('view-title');
    const viewDesc = document.getElementById('view-description');

    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const targetId = link.id;
            const targetSection = targetId.replace('nav-', 'section-');

            navLinks.forEach(l => l.classList.remove('active'));
            link.classList.add('active');

            sections.forEach(s => s.style.display = 'none');
            const activeSection = document.getElementById(targetSection);
            if (activeSection) activeSection.style.display = 'block';

            // Dynamic Header Updates
            if (targetId === 'nav-dashboard') {
                viewTitle.textContent = 'Intelligence Resumen';
                viewDesc.textContent = 'Análisis consolidado de patrones detectados en el scraping.';
            } else if (targetId === 'nav-cleaner') {
                viewTitle.textContent = 'Limpiar Basura CSV';
                viewDesc.textContent = 'Envía tus datos brutos a n8n para estructurar el reporte técnico.';
            } else if (targetId === 'nav-meta') {
                viewTitle.textContent = 'Competencia en Meta';
                viewDesc.textContent = 'Score de Victoria y Longevidad estratégica.';
            }

            Object.values(chartInstances).forEach(chart => chart.resize());
        });
    });

    // --- n8n CONNECTION CHECK (from CSV Order) ---
    const connectionBadge = document.getElementById('connection-badge');
    const badgeText = connectionBadge?.querySelector('.badge-text');

    async function checkN8nConnection() {
        if (!connectionBadge) return;
        try {
            const response = await axios.get('/ping-n8n');
            if (response.data.status === 'online') {
                connectionBadge.className = 'badge badge-online';
                badgeText.textContent = 'n8n LISTO';
            } else {
                connectionBadge.className = 'badge badge-offline';
                badgeText.textContent = 'n8n OFFLINE';
            }
        } catch (error) {
            connectionBadge.className = 'badge badge-offline';
            badgeText.textContent = 'ERROR n8n';
        }
    }
    checkN8nConnection();
    setInterval(checkN8nConnection, 30000); // Cada 30 segundos

    // --- n8n CLEANER LOGIC (CSV Upload) ---
    const dropZoneN8n = document.getElementById('drop-zone-n8n');
    const fileInputN8n = document.getElementById('file-input-n8n');
    const fileNameN8n = document.getElementById('file-name-n8n');
    const convertBtnN8n = document.getElementById('convert-btn-n8n');
    const statusAreaN8n = document.getElementById('n8n-status-area');
    const statusTextN8n = document.getElementById('n8n-status-text');
    const loaderN8n = document.getElementById('n8n-loader');

    dropZoneN8n?.addEventListener('click', () => fileInputN8n.click());

    fileInputN8n?.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file && (file.type === 'text/csv' || file.name.endsWith('.csv'))) {
            selectedFileN8n = file;
            fileNameN8n.innerHTML = `<strong>${file.name}</strong> seleccionado`;
            convertBtnN8n.style.display = 'block';
            convertBtnN8n.disabled = false;
            statusAreaN8n.style.display = 'none';
        }
    });

    convertBtnN8n?.addEventListener('click', async () => {
        if (!selectedFileN8n) return;

        convertBtnN8n.disabled = true;
        statusAreaN8n.style.display = 'block';
        loaderN8n.style.display = 'block';
        statusTextN8n.textContent = 'Enviando a n8n...';
        statusTextN8n.style.color = '#ffffff';

        const formData = new FormData();
        formData.append('data', selectedFileN8n);

        try {
            const response = await axios.post(SERVER_URL, formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            loaderN8n.style.display = 'none';
            statusTextN8n.textContent = '¡Enviado con éxito! Revisa Google Drive.';
            statusTextN8n.style.color = '#00df82';

            // Permitir enviar otro tras 4 segundos
            setTimeout(() => {
                selectedFileN8n = null;
                fileInputN8n.value = '';
                fileNameN8n.innerHTML = '<strong>Haz clic</strong> o arrastra el CSV aquí';
                convertBtnN8n.style.display = 'none';
                statusAreaN8n.style.display = 'none';
            }, 4000);

        } catch (error) {
            loaderN8n.style.display = 'none';
            convertBtnN8n.disabled = false;

            let errorMsg = 'Error en el envío.';
            if (error.response && error.response.data && error.response.data.error) {
                errorMsg = error.response.data.error;
            } else {
                errorMsg = error.message;
            }

            statusTextN8n.textContent = errorMsg;
            statusTextN8n.style.color = '#ff4d4d';
            console.error("n8n Error Detail:", error.response ? error.response.data : error.message);
        }
    });

    // --- EXCEL INTELLIGENCE LOGIC (Dashboard View) ---
    const importModal = document.getElementById('import-modal');
    const openBtn = document.getElementById('open-import');
    const closeBtn = document.getElementById('close-modal');
    const dropZone = document.getElementById('drop-zone');
    const fileInput = document.getElementById('file-input');
    const statusText = document.getElementById('upload-status');

    openBtn?.addEventListener('click', () => importModal.style.display = 'flex');
    closeBtn?.addEventListener('click', () => importModal.style.display = 'none');
    dropZone?.addEventListener('click', () => fileInput.click());

    fileInput?.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            processExcel(file);
            fileInput.value = '';
        }
    });

    const parseMetaDate = (dateStr) => {
        if (!dateStr || typeof dateStr !== 'string') return null;
        const months = {
            'ene': 0, 'feb': 1, 'mar': 2, 'abr': 3, 'may': 4, 'jun': 5,
            'jul': 6, 'ago': 7, 'sep': 8, 'oct': 9, 'nov': 10, 'dic': 11
        };
        const regex = /desde\s+el\s+(\d+)\s+([a-z]+)\.?\s+(?:de\s+)?(\d+)/i;
        const match = dateStr.match(regex);
        if (match) {
            const day = parseInt(match[1]);
            const monthName = match[2].toLowerCase().replace('.', '');
            const month = months[monthName];
            const year = parseInt(match[3]);
            if (month !== undefined) return new Date(year, month, day);
        }
        return null;
    };

    const processExcel = (file) => {
        statusText.style.display = 'block';
        statusText.textContent = `Analizando Excel: "${file.name}"...`;
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const data = new Uint8Array(e.target.result);
                const workbook = XLSX.read(data, { type: 'array' });
                const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
                const rawData = XLSX.utils.sheet_to_json(firstSheet);
                const jsonData = rawData.map(row => {
                    const newRow = {};
                    Object.keys(row).forEach(key => { newRow[key.trim()] = row[key]; });
                    return newRow;
                });
                runIntelligence(jsonData);
                statusText.textContent = "¡Análisis estratégico completado!";
                setTimeout(() => {
                    importModal.style.display = 'none';
                    statusText.style.display = 'none';
                }, 1500);
            } catch (error) {
                statusText.textContent = "Error al procesar el Excel.";
                statusText.style.color = "#ff4d4d";
            }
        };
        reader.readAsArrayBuffer(file);
    };

    const runIntelligence = (data) => {
        const cutoffDate = new Date(2025, 9, 1);
        const now = new Date();
        const analyzedAds = data.map(row => {
            const dateValue = row['Tiempo Circulación'] || row['tiempo circulación'];
            const startDate = parseMetaDate(dateValue);
            if (!startDate || startDate < cutoffDate) return null;
            const longevity = Math.max(1, Math.floor((now - startDate) / (1000 * 60 * 60 * 24)));
            let variants = 1;
            const vRaw = row['Cantidad de Anuncios'] || row['cantidad de anuncios'];
            if (vRaw && !isNaN(parseInt(vRaw))) variants = parseInt(vRaw);
            const trustScore = Math.min(100, (longevity * 0.5) + (variants * 10));
            return { row, processed: { longevity, variants, trustScore, startDate } };
        }).filter(ad => ad !== null);

        if (analyzedAds.length === 0) {
            statusText.textContent = "No se encontraron anuncios válidos (post-Oct 2025).";
            statusText.style.color = "#fbbc05";
        } else {
            updateDashboardUI(analyzedAds);
        }
    };

    const updateDashboardUI = (ads) => {
        const avgTrust = ads.reduce((acc, ad) => acc + ad.processed.trustScore, 0) / ads.length;
        document.getElementById('meta-trust-score').textContent = `${avgTrust.toFixed(1)}/100`;
        document.getElementById('meta-inferred-reach').textContent = `+${(ads.length * 15).toFixed(0)}k Est.`;
        document.getElementById('meta-investment-scale').textContent = ads.length > 10 ? 'Agresivo' : 'Creciente';
        updateCharts(ads);
        renderAdMockups(ads);

        // Guardar automáticamente en SQL (Neru Sync)
        axios.post('/system/data/commit', { ads }).catch(e => console.error("Sync error"));
    };

    const renderAdMockups = (ads) => {
        const container = document.getElementById('fb-ad-container');
        if (!container) return;

        container.innerHTML = '';

        const winners = ads.sort((a, b) => b.processed.trustScore - a.processed.trustScore).slice(0, 6);

        winners.forEach(ad => {
            const row = ad.row;
            const name = row['Anunciante'] || 'Anunciante';
            const desc = row['Descripción'] || 'Sin descripción disponible.';
            const mediaUrl = row['Videos'] || '';
            const pfpUrl = (row['pfp'] && row['pfp'] !== 'N/A') ? row['pfp'] : 'https://i.imgur.com/8K9mS9E.png';
            const isVideo = row['Videos'] && row['Videos'].includes('.mp4');

            const adCard = document.createElement('div');
            adCard.className = 'fb-ad-card';

            let mediaHtml = '';
            if (mediaUrl && mediaUrl !== 'N/A') {
                if (isVideo) {
                    mediaHtml = `<video controls style="width:100%;"><source src="${mediaUrl}" type="video/mp4"></video>`;
                } else {
                    mediaHtml = `<img src="${mediaUrl}" style="width:100%;">`;
                }
            } else {
                mediaHtml = `<div style="padding: 40px; color: #888; text-align: center;">Media no disponible</div>`;
            }

            adCard.innerHTML = `
                <div class="fb-ad-header">
                    <img class="fb-ad-pfp" src="${pfpUrl}">
                    <div class="fb-ad-header-info">
                        <span class="fb-ad-name">${name}</span>
                        <span class="fb-ad-sub">Publicidad · 🌐</span>
                    </div>
                </div>
                <div class="fb-ad-desc">${desc}</div>
                <div class="fb-ad-media">${mediaHtml}</div>
                <div class="fb-ad-footer">
                    <div class="fb-ad-footer-info">
                        <span class="fb-ad-footer-sub">ANUNCIO ACTIVO</span>
                        <span class="fb-ad-footer-title">${name} - Ver más</span>
                    </div>
                    <button class="fb-ad-cta">Detalles</button>
                </div>
            `;
            container.appendChild(adCard);
        });
    };

    const updateCharts = (ads) => {
        const topAds = ads.sort((a, b) => b.processed.longevity - a.processed.longevity).slice(0, 5);
        const mainCtx = document.getElementById('mainChart')?.getContext('2d');
        if (mainCtx) {
            if (chartInstances.main) chartInstances.main.destroy();
            chartInstances.main = new Chart(mainCtx, {
                type: 'bar',
                data: {
                    labels: topAds.length > 0 ? topAds.map(ad => (ad.row['Anunciante'] || 'Anónimo').substring(0, 15)) : ['Sin datos'],
                    datasets: [{ label: 'Días Activo', data: topAds.length > 0 ? topAds.map(ad => ad.processed.longevity) : [0], backgroundColor: '#00df82', borderRadius: 8 }]
                },
                options: { responsive: true, maintainAspectRatio: false }
            });
        }
        const types = ads.reduce((acc, ad) => {
            const type = ad.row['Tipo_Post'] || 'Video/Imagen';
            acc[type] = (acc[type] || 0) + 1;
            return acc;
        }, {});
        const metaCtx = document.getElementById('metaChart')?.getContext('2d');
        if (metaCtx) {
            if (chartInstances.meta) chartInstances.meta.destroy();
            chartInstances.meta = new Chart(metaCtx, {
                type: 'doughnut',
                data: {
                    labels: Object.keys(types).length > 0 ? Object.keys(types) : ['Esperando datos'],
                    datasets: [{ data: Object.values(types).length > 0 ? Object.values(types) : [1], backgroundColor: ['#00df82', '#1877f2', '#ff4d4d', '#fbbc05', '#94a3b8'], borderWidth: 0 }]
                },
                options: { responsive: true, maintainAspectRatio: false }
            });
        }
    };

    updateCharts([]);

    // --- PATCH NOTES MODAL LOGIC ---
    const versionTag = document.querySelector('.ver');
    const patchNotesModal = document.getElementById('patch-notes-modal');
    const closePatchNotes = document.getElementById('close-patch-notes');

    versionTag?.addEventListener('click', () => {
        if (patchNotesModal) patchNotesModal.style.display = 'flex';
    });

    closePatchNotes?.addEventListener('click', () => {
        if (patchNotesModal) patchNotesModal.style.display = 'none';
    });

    window.addEventListener('click', (e) => {
        if (e.target === patchNotesModal) {
            patchNotesModal.style.display = 'none';
        }
    });
});