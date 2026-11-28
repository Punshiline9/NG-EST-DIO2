
/* =====================================================
   NG STUDIO — SISTEMA DINÂMICO DO PORTFÓLIO

   Funcionalidades:
   - Carrossel aleatório
   - 3 projetos no computador
   - 2 projetos em tablets
   - 1 projeto em telemóveis
   - Navegação anterior e seguinte
   - Filtros por categoria
   - Imagens e fotografias
   - Vídeos e áudios
   - PDF, Word e Excel
   - IndexedDB
   - Compatibilidade com projetos antigos
   - Visualizador multimédia
===================================================== */

document.addEventListener('DOMContentLoaded', () => {

    'use strict';


    /* =====================================================
       1. CONFIGURAÇÕES
    ===================================================== */

    const STORAGE_KEY = 'portfolios_simulados';

    const DB_NAME = 'NGStudioMediaDB';

    const DB_VERSION = 1;

    const STORE_NAME = 'media';


    const $ = selector => document.querySelector(selector);

    const $$ = selector => document.querySelectorAll(selector);


    /* =====================================================
       2. ELEMENTOS HTML
    ===================================================== */

    const track = $('#portfolio-track');

    const viewport = $('#portfolio-viewport');

    const previousButton = $('#portfolio-prev');

    const nextButton = $('#portfolio-next');

    const visibleCount = $('#portfolio-visible-count');

    const categoryLabel = $('#portfolio-category-label');

    const currentPosition = $('#portfolio-current-position');

    const totalPosition = $('#portfolio-total-position');

    const emptyState = $('#portfolio-empty');


    // Visualizador.

    const viewer = $('#portfolio-viewer');

    const viewerContent = $('#portfolio-viewer-content');

    const viewerTitle = $('#portfolio-viewer-title');

    const viewerCategory = $('#portfolio-viewer-category');

    const viewerDescription = $('#portfolio-viewer-description');

    const viewerClose = $('#portfolio-viewer-close');


    // Confirmar que estamos na página correta.

    if (!track || !viewport) {

        console.warn(
            'NG Studio: estrutura do carrossel não encontrada.'
        );

        return;

    }


    /* =====================================================
       3. ESTADO DA APLICAÇÃO
    ===================================================== */

    let allProjects = [];

    let shuffledProjects = [];

    let currentIndex = 0;

    let visibleCards = 3;

    let activeFilter = 'all';

    let carouselVersion = 0;

    let viewerVersion = 0;

    let previousFocusedElement = null;

    let databasePromise = null;

    const objectURLCache = new Map();


    /* =====================================================
       4. FUNÇÕES AUXILIARES
    ===================================================== */

    function escapeHTML(value = '') {

        return String(value).replace(/[&<>"']/g, char => ({

            '&': '&amp;',

            '<': '&lt;',

            '>': '&gt;',

            '"': '&quot;',

            "'": '&#39;'

        })[char]);

    }


    function createSlug(text = '') {

        return String(text)

            .normalize('NFD')

            .replace(/[\u0300-\u036f]/g, '')

            .toLowerCase()

            .replace(/[^a-z0-9]+/g, '-')

            .replace(/^-|-$/g, '');

    }


    // Algoritmo Fisher-Yates para baralhar projetos.

    function shuffleArray(array) {

        const result = [...array];

        for (let i = result.length - 1; i > 0; i--) {

            const j = Math.floor(Math.random() * (i + 1));

            [result[i], result[j]] = [
                result[j],
                result[i]
            ];

        }

        return result;

    }


    function getVisibleCardCount() {

        if (window.innerWidth <= 600) {

            return 1;

        }

        if (window.innerWidth <= 1000) {

            return 2;

        }

        return 3;

    }


    function readProjects() {

        try {

            const raw = localStorage.getItem(STORAGE_KEY);

            if (!raw) return [];

            const projects = JSON.parse(raw);

            if (!Array.isArray(projects)) {

                console.warn(
                    'NG Studio: os dados do portfólio não são uma lista.'
                );

                return [];

            }

            return projects;

        } catch (error) {

            console.error(
                'NG Studio: erro ao ler projetos:',
                error
            );

            return [];

        }

    }


    /* =====================================================
       5. IDENTIFICAÇÃO DOS FORMATOS
    ===================================================== */

    function detectFileType(project) {

        const declaredType = String(
            project.tipo || project.type || ''
        ).toLowerCase();


        const permittedTypes = [
            'image',
            'video',
            'audio',
            'pdf',
            'document',
            'spreadsheet'
        ];


        if (permittedTypes.includes(declaredType)) {

            return declaredType;

        }


        // Compatibilidade com registos sem tipo declarado.

        const fileName = String(
            project.mediaNome ||
            project.fileName ||
            project.media ||
            project.url ||
            project.imagem ||
            ''
        ).toLowerCase();


        if (/\.(mp4|webm|ogv|mov)(\?.*)?$/i.test(fileName)) {

            return 'video';

        }


        if (/\.(mp3|wav|m4a|aac|ogg)(\?.*)?$/i.test(fileName)) {

            return 'audio';

        }


        if (/\.pdf(\?.*)?$/i.test(fileName)) {

            return 'pdf';

        }


        if (/\.(doc|docx|odt|rtf|txt)(\?.*)?$/i.test(fileName)) {

            return 'document';

        }


        if (/\.(xls|xlsx|csv|ods)(\?.*)?$/i.test(fileName)) {

            return 'spreadsheet';

        }


        return 'image';

    }


    function normalizeProject(project, index) {

        const type = detectFileType(project);


        return {

            ...project,

            id: String(
                project.id || 'project-' + index
            ),

            titulo: String(
                project.titulo ||
                project.title ||
                'Projeto sem título'
            ),

            categoria: String(
                project.categoria ||
                project.category ||
                'Outros'
            ),

            descricao: String(
                project.descricao ||
                project.description ||
                ''
            ),

            tipo: type,

            media: String(
                project.media ||
                project.url ||
                project.imagem ||
                ''
            ),

            imagem: String(
                project.imagem ||
                project.thumbnail ||
                ''
            ),

            mediaNome: String(
                project.mediaNome ||
                project.fileName ||
                ''
            )

        };

    }


    function getProjectSource(project) {

        return (
            project.media ||
            project.url ||
            project.imagem ||
            ''
        );

    }


    function getCoverSource(project) {

        // Para vídeos, áudios e documentos,
        // utilizar a imagem de capa quando existir.

        if (project.imagem) {

            return project.imagem;

        }


        if (project.thumbnail) {

            return project.thumbnail;

        }


        // Se for imagem, o próprio ficheiro pode
        // servir de miniatura.

        if (project.tipo === 'image') {

            return getProjectSource(project);

        }


        return '';

    }


    function getTypeInformation(type) {

        const types = {

            image: {
                label: 'IMAGEM',
                icon: 'fa-image'
            },

            video: {
                label: 'VÍDEO',
                icon: 'fa-play-circle'
            },

            audio: {
                label: 'ÁUDIO',
                icon: 'fa-headphones'
            },

            pdf: {
                label: 'PDF',
                icon: 'fa-file-pdf'
            },

            document: {
                label: 'DOCUMENTO',
                icon: 'fa-file-word'
            },

            spreadsheet: {
                label: 'PLANILHA',
                icon: 'fa-file-excel'
            }

        };


        return types[type] || types.image;

    }


    /* =====================================================
       6. FILTROS POR CATEGORIA
    ===================================================== */

    function categoryMatches(projectCategory, selectedCategory) {

        if (selectedCategory === 'all') {

            return true;

        }


        const category = createSlug(projectCategory);

        const filter = createSlug(selectedCategory);


        // Correspondências diretas.

        if (category === filter) {

            return true;

        }


        // DESIGN.

        if (filter === 'design-grafico') {

            return (
                category.includes('design') ||
                category.includes('grafico')
            );

        }


        // VÍDEO.

        if (filter === 'edicao-de-video') {

            return (
                category.includes('video') ||
                category.includes('edicao')
            );

        }


        // WEB.

        if (filter === 'web-design') {

            return (
                category.includes('web') ||
                category.includes('programacao')
            );

        }


        // REDES SOCIAIS.

        if (filter === 'redes-sociais') {

            return (
                category.includes('rede') ||
                category.includes('social')
            );

        }


        // DOCUMENTOS.

        if (filter === 'documentos') {

            return (
                category.includes('document') ||
                category.includes('word')
            );

        }


        // PLANILHAS.

        if (filter === 'planilhas') {

            return (
                category.includes('planilha') ||
                category.includes('excel')
            );

        }


        return false;

    }


    function getFilterLabel(filter) {

        const labels = {

            all: 'Todas as categorias',

            'Design Gráfico': 'Design Gráfico',

            'Edição de Vídeo': 'Edição de Vídeo',

            'Web Design': 'Web Design',

            'Redes Sociais': 'Redes Sociais',

            'Documentos': 'Documentos',

            'Planilhas': 'Planilhas'

        };


        return labels[filter] || filter;

    }


    function applyFilter(category) {

        activeFilter = category;


        // Manter a ordem aleatória criada ao abrir o site.

        shuffledProjects = allProjects.filter(project =>

            categoryMatches(
                project.categoria,
                category
            )

        );


        currentIndex = 0;


        // Atualizar aparência dos filtros.

        $$('.portfolio-filter').forEach(button => {

            const active =
                button.dataset.filter === category;

            button.classList.toggle(
                'active',
                active
            );

            button.setAttribute(
                'aria-pressed',
                String(active)
            );

        });


        renderCarousel();

    }


    $$('.portfolio-filter').forEach(button => {

        button.addEventListener('click', () => {

            applyFilter(
                button.dataset.filter || 'all'
            );

        });

    });


    /* =====================================================
       7. BASE DE DADOS INDEXEDDB
    ===================================================== */

    function openMediaDatabase() {

        if (databasePromise) {

            return databasePromise;

        }


        databasePromise = new Promise((resolve, reject) => {

            if (!window.indexedDB) {

                reject(
                    new Error(
                        'O navegador não suporta IndexedDB.'
                    )
                );

                return;

            }


            const request = indexedDB.open(
                DB_NAME,
                DB_VERSION
            );


            request.onupgradeneeded = () => {

                const db = request.result;


                if (!db.objectStoreNames.contains(STORE_NAME)) {

                    db.createObjectStore(
                        STORE_NAME,
                        { keyPath: 'id' }
                    );

                }

            };


            request.onsuccess = () => {

                resolve(request.result);

            };


            request.onerror = () => {

                databasePromise = null;

                reject(
                    request.error ||
                    new Error('Erro ao abrir a base de dados.')
                );

            };


        });


        return databasePromise;

    }


    async function getStoredMedia(mediaId) {

        const db = await openMediaDatabase();


        return new Promise((resolve, reject) => {

            let transaction;


            try {

                transaction = db.transaction(
                    STORE_NAME,
                    'readonly'
                );

            } catch (error) {

                reject(error);

                return;

            }


            const store = transaction.objectStore(
                STORE_NAME
            );


            const request = store.get(mediaId);


            request.onsuccess = () => {

                const record = request.result;

                resolve(
                    record?.blob instanceof Blob
                        ? record.blob
                        : null
                );

            };


            request.onerror = () => {

                reject(
                    request.error ||
                    new Error('Não foi possível recuperar o ficheiro.')
                );

            };

        });

    }


    /* =====================================================
       8. RESOLVER ENDEREÇOS DOS FICHEIROS
    ===================================================== */

    async function resolveMediaSource(source) {

        if (
            !source ||
            typeof source !== 'string'
        ) {

            return '';

        }


        const value = source.trim();


        // FICHEIRO GUARDADO NA INDEXEDDB.

        if (value.startsWith('idb:')) {

            if (objectURLCache.has(value)) {

                return objectURLCache.get(value);

            }


            const mediaId = value.slice(4);


            if (!mediaId) {

                return '';

            }


            const blob = await getStoredMedia(mediaId);


            if (!blob) {

                console.error(
                    'NG Studio: ficheiro não encontrado:',
                    mediaId
                );

                return '';

            }


            const objectURL = URL.createObjectURL(blob);


            objectURLCache.set(
                value,
                objectURL
            );


            return objectURL;

        }


        // IMAGENS EM BASE64.

        if (
            /^data:image\//i.test(value) ||
            /^data:video\//i.test(value) ||
            /^data:audio\//i.test(value)
        ) {

            return value;

        }


        // FICHEIROS BLOB TEMPORÁRIOS.

        if (/^blob:/i.test(value)) {

            return value;

        }


        // URLS EXTERNAS E CAMINHOS RELATIVOS.

        try {

            const parsedURL = new URL(
                value,
                document.baseURI
            );


            if (
                parsedURL.protocol === 'http:' ||
                parsedURL.protocol === 'https:'
            ) {

                return parsedURL.href;

            }

        } catch (error) {

            return '';

        }


        return '';

    }


    /* =====================================================
       9. CARTÕES DO CARROSSEL
    ===================================================== */

    function createProjectCard(project, position) {

        const card = document.createElement('article');

        card.className = 'portfolio-project-card';


        // ÁREA VISUAL.

        const visual = document.createElement('div');

        visual.className = 'portfolio-project-visual';


        const typeInfo = getTypeInformation(
            project.tipo
        );


        // PLACEHOLDER.

        const placeholder = document.createElement('div');

        placeholder.className =
            'portfolio-project-placeholder';


        const placeholderIcon = document.createElement('i');

        placeholderIcon.className =
            'fas ' + typeInfo.icon;


        placeholder.appendChild(placeholderIcon);

        visual.appendChild(placeholder);


        // TIPO DE TRABALHO.

        const typeBadge = document.createElement('span');

        typeBadge.className = 'portfolio-project-type';

        typeBadge.innerHTML = `

            <i class="fas ${typeInfo.icon}"></i>

            ${typeInfo.label}

        `;


        visual.appendChild(typeBadge);


        // NÚMERO.

        const number = document.createElement('span');

        number.className = 'portfolio-project-number';

        number.textContent =
            String(position + 1).padStart(2, '0');


        visual.appendChild(number);


        // INFORMAÇÕES.

        const info = document.createElement('div');

        info.className = 'portfolio-project-info';


        const category = document.createElement('span');

        category.className = 'portfolio-project-category';

        category.textContent = project.categoria;


        const title = document.createElement('h3');

        title.textContent = project.titulo;


        const description = document.createElement('p');

        description.textContent =
            project.descricao ||
            'Projeto desenvolvido no NG Studio.';


        // BOTÃO PARA ABRIR.

        const openButton = document.createElement('button');

        openButton.type = 'button';

        openButton.className = 'portfolio-project-open';


        openButton.innerHTML = `

            <span>Ver trabalho completo</span>

            <i class="fas fa-arrow-right"></i>

        `;


        openButton.addEventListener('click', () => {

            openProject(project);

        });


        info.append(
            category,
            title,
            description,
            openButton
        );


        card.append(
            visual,
            info
        );


        return {

            card,

            visual,

            project

        };

    }


    /* =====================================================
       10. CARREGAR MINIATURAS
    ===================================================== */

    async function loadCardThumbnail(item, version) {

        const source = getCoverSource(
            item.project
        );


        if (!source) {

            return;

        }


        try {

            const resolved = await resolveMediaSource(
                source
            );


            // Ignorar resultados de renderizações antigas.

            if (
                version !== carouselVersion ||
                !resolved
            ) {

                return;

            }


            const image = document.createElement('img');

            image.src = resolved;

            image.alt = item.project.titulo;

            image.loading = 'lazy';


            image.onload = () => {

                if (version !== carouselVersion) {

                    image.remove();

                }

            };


            image.onerror = () => {

                image.remove();

            };


            image.onerror = () => {

                image.remove();

            };


            const placeholder = item.visual.querySelector(
                '.portfolio-project-placeholder'
            );


            if (placeholder) {

                placeholder.remove();

            }


            item.visual.insertBefore(
                image,
                item.visual.firstChild
            );


        } catch (error) {

            console.warn(
                'NG Studio: não foi possível carregar miniatura:',
                error
            );

        }

    }


    /* =====================================================
       11. CONTROLAR O CARROSSEL
    ===================================================== */

    function updateCarouselControls() {

        const total = shuffledProjects.length;

        const numberVisible = Math.min(
            total,
            visibleCards
        );


        // CONTAGEM.

        if (visibleCount) {

            visibleCount.textContent =
                total +
                (total === 1 ? ' projeto' : ' projetos');

        }


        // CATEGORIA.

        if (categoryLabel) {

            categoryLabel.textContent =
                getFilterLabel(activeFilter);

        }


        // POSIÇÃO ATUAL.

        if (currentPosition) {

            currentPosition.textContent =
                total
                    ? String(currentIndex + 1).padStart(2, '0')
                    : '00';

        }


        // TOTAL.

        if (totalPosition) {

            totalPosition.textContent =
                String(total).padStart(2, '0');

        }


        // SETAS.

        const canNavigate =
            total > numberVisible;


        if (previousButton) {

            previousButton.disabled = !canNavigate;

        }


        if (nextButton) {

            nextButton.disabled = !canNavigate;

        }


        // ESTADO VAZIO.

        if (emptyState) {

            emptyState.hidden = total !== 0;

        }


        if (viewport) {

            viewport.hidden = total === 0;

        }


        // Mostrar as setas apenas quando existem
        // projetos suficientes para navegar.

        if (previousButton) {

            previousButton.hidden = !canNavigate;

        }


        if (nextButton) {

            nextButton.hidden = !canNavigate;

        }

    }


    /* =====================================================
       12. DESENHAR CARROSSEL
    ===================================================== */

    async function renderCarousel() {

        const version = ++carouselVersion;


        visibleCards = getVisibleCardCount();


        track.replaceChildren();


        const total = shuffledProjects.length;


        // Ajustar posição caso o filtro tenha menos projetos.

        if (total > 0) {

            currentIndex = currentIndex % total;

        } else {

            currentIndex = 0;

        }


        const numberVisible = Math.min(
            visibleCards,
            total
        );


        track.className =
            'portfolio-carousel-track count-' +
            numberVisible;


        updateCarouselControls();


        // SEM PROJETOS.

        if (total === 0) {

            return;

        }


        const visibleItems = [];


        // Mostrar os projetos seguintes.
        // A sequência completa é percorrida antes de reiniciar.

        for (let i = 0; i < numberVisible; i++) {

            const index =
                (currentIndex + i) % total;


            const project = shuffledProjects[index];


            const item = createProjectCard(
                project,
                index
            );


            visibleItems.push(item);

            track.appendChild(item.card);

        }


        // CARREGAR AS MINIATURAS.

        await Promise.all(

            visibleItems.map(item =>

                loadCardThumbnail(
                    item,
                    version
                )

            )

        );

    }


    /* =====================================================
       13. NAVEGAÇÃO ANTERIOR E SEGUINTE
    ===================================================== */

    function nextProjects() {

        const total = shuffledProjects.length;


        if (total <= visibleCards) {

            return;

        }


        currentIndex = (
            currentIndex + 1
        ) % total;


        renderCarousel();

    }


    function previousProjects() {

        const total = shuffledProjects.length;


        if (total <= visibleCards) {

            return;

        }


        currentIndex = (
            currentIndex - 1 + total
        ) % total;


        renderCarousel();

    }


    previousButton?.addEventListener(
        'click',
        previousProjects
    );


    nextButton?.addEventListener(
        'click',
        nextProjects
    );


    /* =====================================================
       14. VISUALIZADOR MULTIMÉDIA
    ===================================================== */

    function showViewer() {

        if (!viewer) return;


        previousFocusedElement = document.activeElement;


        viewer.hidden = false;

        viewer.style.display = 'flex';

        viewer.setAttribute(
            'aria-hidden',
            'false'
        );


        document.body.classList.add(
            'portfolio-viewer-open'
        );


        viewerClose?.focus();

    }


    function hideViewer() {

        if (!viewer) return;


        viewerVersion++;


        viewer.hidden = true;

        viewer.style.display = 'none';

        viewer.setAttribute(
            'aria-hidden',
            'true'
        );


        document.body.classList.remove(
            'portfolio-viewer-open'
        );


        viewerContent.replaceChildren();


        if (
            previousFocusedElement &&
            document.contains(previousFocusedElement)
        ) {

            previousFocusedElement.focus({
                preventScroll: true
            });

        }


        previousFocusedElement = null;

    }


    function createViewerMessage(message) {

        const paragraph = document.createElement('p');

        paragraph.className =
            'portfolio-viewer-message';

        paragraph.textContent = message;

        return paragraph;

    }


    /* =====================================================
       15. PAINEL DE DOWNLOAD DE DOCUMENTOS
    ===================================================== */

    function createFilePanel(project, source) {

        const typeInfo = getTypeInformation(
            project.tipo
        );


        const panel = document.createElement('div');

        panel.className = 'portfolio-file-panel';


        const icon = document.createElement('i');

        icon.className = 'fas ' + typeInfo.icon;


        const heading = document.createElement('h3');

        heading.textContent = project.titulo;


        const paragraph = document.createElement('p');

        paragraph.textContent =
            project.mediaNome ||
            'Ficheiro disponibilizado neste projeto.';


        const actions = document.createElement('div');

        actions.className = 'portfolio-file-actions';


        // ABRIR.

        const openLink = document.createElement('a');

        openLink.href = source;

        openLink.target = '_blank';

        openLink.rel = 'noopener noreferrer';

        openLink.innerHTML = `

            <i class="fas fa-external-link-alt"></i>

            Abrir ficheiro

        `;


        // DESCARREGAR.

        const downloadLink = document.createElement('a');

        downloadLink.href = source;

        downloadLink.className = 'secondary';

        downloadLink.download =
            project.mediaNome ||
            project.titulo ||
            'projeto';


        downloadLink.innerHTML = `

            <i class="fas fa-download"></i>

            Descarregar

        `;


        actions.append(
            openLink,
            downloadLink
        );


        panel.append(
            icon,
            heading,
            paragraph,
            actions
        );


        return panel;

    }


    /* =====================================================
       16. ABRIR UM PROJETO
    ===================================================== */

    async function openProject(project) {

        if (
            !viewer ||
            !viewerContent
        ) {

            return;

        }


        showViewer();


        const version = ++viewerVersion;


        viewerContent.replaceChildren();


        viewerTitle.textContent =
            project.titulo;


        viewerCategory.textContent =
            project.categoria;


        viewerDescription.textContent =
            project.descricao ||
            'Trabalho desenvolvido no NG Studio.';


        viewerContent.appendChild(
            createViewerMessage('A preparar o projeto...')
        );


        const source = await resolveMediaSource(
            getProjectSource(project)
        );


        // Evitar que um ficheiro lento substitua
        // outro projeto que já foi aberto entretanto.

        if (version !== viewerVersion) {

            return;

        }


        viewerContent.replaceChildren();


        if (!source) {

            viewerContent.appendChild(
                createViewerMessage(
                    'Não foi possível encontrar o ficheiro deste projeto.'
                )
            );

            return;

        }


        // IMAGEM.

        if (project.tipo === 'image') {

            const image = document.createElement('img');

            image.src = source;

            image.alt = project.titulo;


            image.onerror = () => {

                if (version !== viewerVersion) return;

                viewerContent.replaceChildren();

                viewerContent.appendChild(
                    createViewerMessage(
                        'Não foi possível apresentar esta imagem.'
                    )
                );

            };


            viewerContent.appendChild(image);

            return;

        }


        // VÍDEO.

        if (project.tipo === 'video') {

            const video = document.createElement('video');

            video.src = source;

            video.controls = true;

            video.playsInline = true;

            video.preload = 'metadata';

            video.setAttribute(
                'aria-label',
                project.titulo
            );


            // Miniatura do vídeo.

            const posterSource = project.imagem
                ? await resolveMediaSource(project.imagem)
                : '';


            if (version !== viewerVersion) return;


            if (posterSource) {

                video.poster = posterSource;

            }


            viewerContent.appendChild(video);

            return;

        }


        // ÁUDIO.

        if (project.tipo === 'audio') {

            const audio = document.createElement('audio');

            audio.src = source;

            audio.controls = true;

            audio.preload = 'metadata';

            audio.setAttribute(
                'aria-label',
                project.titulo
            );


            viewerContent.appendChild(audio);

            return;

        }


        // PDF.

        if (project.tipo === 'pdf') {

            const frame = document.createElement('iframe');

            frame.src = source;

            frame.title = project.titulo;

            frame.loading = 'lazy';


            viewerContent.appendChild(frame);

            return;

        }


        // WORD E EXCEL.

        viewerContent.appendChild(
            createFilePanel(project, source)
        );

    }


    /* =====================================================
       17. FECHAR O VISUALIZADOR
    ===================================================== */

    viewerClose?.addEventListener(
        'click',
        hideViewer
    );


    // Clicar fora da janela.

    viewer?.addEventListener('click', event => {

        if (event.target === viewer) {

            hideViewer();

        }

    });


    // Tecla ESC.

    document.addEventListener('keydown', event => {

        if (
            viewer &&
            !viewer.hidden &&
            event.key === 'Escape'
        ) {

            event.preventDefault();

            hideViewer();

        }

    });


    /* =====================================================
       18. CARREGAR E BARALHAR PROJETOS
    ===================================================== */

    function loadPortfolio(options = {}) {

        const shouldShuffle =
            options.shuffle !== false;


        const stored = readProjects();


        allProjects = stored.map(
            (project, index) => normalizeProject(project, index)
        );


        if (shouldShuffle) {

            allProjects = shuffleArray(allProjects);

        }


        // Atualizar a categoria selecionada.

        applyFilter(activeFilter);

    }


    /* =====================================================
       19. ATUALIZAÇÕES ENTRE SEPARADORES
    ===================================================== */

    window.addEventListener('storage', event => {

        if (
            event.key === STORAGE_KEY ||
            event.key === null
        ) {

            // Quando o painel administrativo guarda
            // ou elimina projetos, atualizar a galeria.

            loadPortfolio({
                shuffle: true
            });

        }

    });


    /* =====================================================
       20. REDIMENSIONAMENTO
    ===================================================== */

    let resizeTimer = null;


    window.addEventListener('resize', () => {

        clearTimeout(resizeTimer);


        resizeTimer = setTimeout(() => {

            const newCount = getVisibleCardCount();


            if (newCount !== visibleCards) {

                renderCarousel();

            }

        }, 150);

    });


    /* =====================================================
       21. LIMPEZA DOS FICHEIROS TEMPORÁRIOS
    ===================================================== */

    window.addEventListener('beforeunload', () => {

        objectURLCache.forEach(url => {

            URL.revokeObjectURL(url);

        });


        objectURLCache.clear();

    });


    /* =====================================================
       22. INICIAR PORTFÓLIO
    ===================================================== */

    loadPortfolio({
        shuffle: true
    });


    console.log(
        'NG Studio: carrossel aleatório iniciado.'
    );

});
