
/* =====================================================
   NG STUDIO — VISUALIZADOR DE COMPETÊNCIAS
   Competência > Galeria > Visualizador de trabalhos

   Compatível com:
   - ng_competencia_exemplos (localStorage)
   - NGStudioMediaDB (IndexedDB)
   - Imagens, vídeos e áudios
   - URLs externas e ficheiros locais guardados
===================================================== */

document.addEventListener('DOMContentLoaded', () => {

    'use strict';


    /* =====================================================
       1. CONFIGURAÇÕES
    ===================================================== */

    const STORAGE_KEY = 'ng_competencia_exemplos';

    const MEDIA_DB_NAME = 'NGStudioMediaDB';

    const MEDIA_DB_VERSION = 1;

    const MEDIA_STORE = 'media';

    const $ = selector => document.querySelector(selector);


    let lastCard = null;

    let currentSkill = {
        id: '',
        title: ''
    };

    let renderGeneration = 0;

    const activeObjectURLs = new Set();

    let mediaDatabasePromise = null;


    /* =====================================================
       2. FUNÇÕES DE APOIO
    ===================================================== */

    function createSlug(text) {

        return String(text || 'competencia')

            .normalize('NFD')

            .replace(/[\u0300-\u036f]/g, '')

            .toLowerCase()

            .replace(/[^a-z0-9]+/g, '-')

            .replace(/^-|-$/g, '');

    }


    function getExamples(skillId, skillTitle = '') {

        try {

            const database = JSON.parse(
                localStorage.getItem(STORAGE_KEY) || '{}'
            );

            if (
                !database ||
                typeof database !== 'object' ||
                Array.isArray(database)
            ) {
                return [];
            }


            // Procurar pelo identificador da competência.

            if (Array.isArray(database[skillId])) {

                return database[skillId];

            }


            // Alternativa: procurar pelo nome em formato slug.

            const titleSlug = createSlug(skillTitle);

            if (Array.isArray(database[titleSlug])) {

                return database[titleSlug];

            }


            return [];

        } catch (error) {

            console.error(
                'NG Studio: erro ao carregar exemplos:',
                error
            );

            return [];

        }

    }


    function getCurrentExamples() {

        return getExamples(
            currentSkill.id,
            currentSkill.title
        );

    }


    function getMediaType(example) {

        const permittedTypes = [
            'image',
            'video',
            'audio'
        ];

        if (
            example.type &&
            permittedTypes.includes(
                String(example.type).toLowerCase()
            )
        ) {

            return String(example.type).toLowerCase();

        }


        const source = String(
            example.src || example.url || ''
        );


        if (/\.(mp4|webm|ogv)(\?.*)?$/i.test(source)) {

            return 'video';

        }


        if (/\.(mp3|wav|m4a|aac|ogg)(\?.*)?$/i.test(source)) {

            return 'audio';

        }


        return 'image';

    }


    function createIcon(className) {

        const icon = document.createElement('i');

        icon.className = className;

        return icon;

    }


    function createButton(className, text, iconClass = '') {

        const button = document.createElement('button');

        button.type = 'button';

        button.className = className;


        if (iconClass) {

            button.appendChild(
                createIcon(iconClass)
            );

        }


        const label = document.createElement('span');

        label.textContent = text;

        button.appendChild(label);

        return button;

    }


    function clearObjectURLs() {

        activeObjectURLs.forEach(url => {

            URL.revokeObjectURL(url);

        });

        activeObjectURLs.clear();

    }


    function registerObjectURL(blob) {

        const url = URL.createObjectURL(blob);

        activeObjectURLs.add(url);

        return url;

    }


    /* =====================================================
       3. LIGAÇÃO À BASE INDEXEDDB
    ===================================================== */

    function openMediaDatabase() {

        if (mediaDatabasePromise) {

            return mediaDatabasePromise;

        }


        mediaDatabasePromise = new Promise((resolve, reject) => {

            if (!window.indexedDB) {

                reject(
                    new Error(
                        'O navegador não suporta IndexedDB.'
                    )
                );

                return;

            }


            const request = indexedDB.open(
                MEDIA_DB_NAME,
                MEDIA_DB_VERSION
            );


            request.onupgradeneeded = () => {

                const db = request.result;

                // Manter a mesma estrutura utilizada pelo admin.js.

                if (!db.objectStoreNames.contains(MEDIA_STORE)) {

                    db.createObjectStore(
                        MEDIA_STORE,
                        { keyPath: 'id' }
                    );

                }

            };


            request.onsuccess = () => {

                resolve(request.result);

            };


            request.onerror = () => {

                mediaDatabasePromise = null;

                reject(
                    request.error ||
                    new Error('Não foi possível abrir a base multimédia.')
                );

            };


            request.onblocked = () => {

                console.warn(
                    'NG Studio: a base multimédia está bloqueada por outra janela.'
                );

            };

        });


        return mediaDatabasePromise;

    }


    async function getStoredMedia(mediaId) {

        const db = await openMediaDatabase();


        return new Promise((resolve, reject) => {

            if (!db.objectStoreNames.contains(MEDIA_STORE)) {

                resolve(null);

                return;

            }


            let transaction;

            try {

                transaction = db.transaction(
                    MEDIA_STORE,
                    'readonly'
                );

            } catch (error) {

                reject(error);

                return;

            }


            const store = transaction.objectStore(MEDIA_STORE);

            const request = store.get(mediaId);


            request.onsuccess = () => {

                const record = request.result;

                if (!record) {

                    resolve(null);

                    return;

                }


                // O admin.js guarda o ficheiro na propriedade "blob".

                const blob = record.blob;

                if (blob instanceof Blob) {

                    resolve(blob);

                } else {

                    resolve(null);

                }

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
       4. RESOLVER ENDEREÇOS DOS FICHEIROS
    ===================================================== */

    function validExternalURL(value) {

        if (
            !value ||
            typeof value !== 'string'
        ) {

            return '';

        }


        const url = value.trim();


        try {

            // Imagens, vídeos e áudios em Base64.

            if (
                /^data:image\//i.test(url) ||
                /^data:video\//i.test(url) ||
                /^data:audio\//i.test(url)
            ) {

                return url;

            }


            // URLs temporárias.

            if (/^blob:/i.test(url)) {

                return url;

            }


            // Endereços externos e caminhos relativos.

            const parsedURL = new URL(
                url,
                document.baseURI
            );


            if (
                parsedURL.protocol === 'http:' ||
                parsedURL.protocol === 'https:'
            ) {

                return parsedURL.href;

            }


            return '';

        } catch (error) {

            return '';

        }

    }


    async function resolveMediaSource(value, generation) {

        if (
            !value ||
            typeof value !== 'string'
        ) {

            return '';

        }


        const source = value.trim();


        // FICHEIRO GUARDADO NA INDEXEDDB.

        if (source.startsWith('idb:')) {

            const mediaId = source.slice(4);


            if (!mediaId) {

                return '';

            }


            try {

                const blob = await getStoredMedia(mediaId);


                // Impedir que uma operação antiga
                // altere uma visualização mais recente.

                if (generation !== renderGeneration) {

                    return '';

                }


                if (!blob) {

                    console.warn(
                        'NG Studio: ficheiro não encontrado:',
                        mediaId
                    );

                    return '';

                }


                return registerObjectURL(blob);

            } catch (error) {

                console.error(
                    'NG Studio: erro ao recuperar ficheiro:',
                    error
                );

                return '';

            }

        }


        return validExternalURL(source);

    }


    /* =====================================================
       5. CRIAR JANELA DE VISUALIZAÇÃO
    ===================================================== */

    const modal = document.createElement('div');

    modal.className = 'ngcv-overlay';

    modal.id = 'ng-competencia-viewer';

    modal.hidden = true;

    modal.style.display = 'none';


    modal.innerHTML = `

        <div class="ngcv-window"
             role="dialog"
             aria-modal="true"
             aria-labelledby="ngcv-title">

            <header class="ngcv-header">

                <div class="ngcv-heading">

                    <span>NG STUDIO</span>

                    <h2 id="ngcv-title">
                        Exemplos de trabalho
                    </h2>

                </div>


                <button type="button"
                        class="ngcv-close"
                        id="ngcv-close"
                        aria-label="Fechar visualização">

                    <i class="fas fa-times"></i>

                </button>

            </header>


            <main class="ngcv-content"
                  id="ngcv-content">

            </main>


            <footer class="ngcv-footer">

                <span>

                    <i class="fas fa-gem"></i>

                    NG Studio — Portfólio profissional

                </span>

            </footer>

        </div>

    `;


    document.body.appendChild(modal);


    const modalContent = $('#ngcv-content');

    const modalTitle = $('#ngcv-title');

    const closeButton = $('#ngcv-close');


    /* =====================================================
       6. ABRIR E FECHAR JANELA
    ===================================================== */

    function showModal() {

        modal.hidden = false;

        modal.style.display = 'flex';

        modal.setAttribute('aria-hidden', 'false');

        document.body.classList.add('ngcv-open');

    }


    function hideModal() {

        renderGeneration++;

        clearObjectURLs();

        modal.hidden = true;

        modal.style.display = 'none';

        modal.setAttribute('aria-hidden', 'true');

        document.body.classList.remove('ngcv-open');

        modalContent.replaceChildren();


        currentSkill = {

            id: '',

            title: ''

        };


        if (
            lastCard &&
            document.contains(lastCard)
        ) {

            lastCard.focus({
                preventScroll: true
            });

        }


        lastCard = null;

    }


    /* =====================================================
       7. ABRIR GALERIA
    ===================================================== */

    function openGallery(skill, card) {

        lastCard = card;


        currentSkill = {

            id: String(skill.id),

            title: String(skill.title)

        };


        const state = {

            ngCompetenceViewer: true,

            screen: 'gallery',

            skillId: currentSkill.id,

            skillTitle: currentSkill.title

        };


        history.pushState(
            state,
            '',
            location.href
        );


        renderGallery();

    }


    async function renderGallery() {

        showModal();


        const generation = ++renderGeneration;

        clearObjectURLs();


        modalTitle.textContent =
            'Exemplos de ' + currentSkill.title;


        modalContent.replaceChildren();


        const examples = getCurrentExamples();


        // SEM EXEMPLOS.

        if (examples.length === 0) {

            const empty = document.createElement('div');

            empty.className = 'ngcv-empty';


            const emptyIcon = document.createElement('div');

            emptyIcon.className = 'ngcv-empty-icon';

            emptyIcon.appendChild(
                createIcon('fas fa-images')
            );


            const heading = document.createElement('h3');

            heading.textContent =
                'Ainda não existem exemplos disponíveis';


            const paragraph = document.createElement('p');

            paragraph.textContent =
                'Os trabalhos desta competência serão apresentados aqui quando forem carregados no painel administrativo.';


            const back = createButton(
                'ngcv-back',
                'Voltar às competências',
                'fas fa-arrow-left'
            );


            back.addEventListener('click', closeViewer);


            empty.append(
                emptyIcon,
                heading,
                paragraph,
                back
            );


            modalContent.appendChild(empty);

            return;

        }


        // INTRODUÇÃO.

        const introduction = document.createElement('p');

        introduction.className = 'ngcv-intro';

        introduction.textContent =
            'Seleciona um trabalho para abrir a visualização completa.';

        modalContent.appendChild(introduction);


        // GRELHA.

        const grid = document.createElement('div');

        grid.className = 'ngcv-gallery';


        const cards = [];


        examples.forEach((example, index) => {

            const type = getMediaType(example);


            const button = document.createElement('button');

            button.type = 'button';

            button.className = 'ngcv-example-card';


            // MINIATURA.

            const thumb = document.createElement('div');

            thumb.className = 'ngcv-thumb';


            const placeholder = document.createElement('div');

            placeholder.className = 'ngcv-media-placeholder';


            let iconClass = 'fas fa-image';

            if (type === 'video') {

                iconClass = 'fas fa-play-circle';

            } else if (type === 'audio') {

                iconClass = 'fas fa-music';

            }


            placeholder.appendChild(
                createIcon(iconClass)
            );

            thumb.appendChild(placeholder);


            // IDENTIFICAÇÃO DO TIPO.

            const mediaType = document.createElement('span');

            mediaType.className = 'ngcv-media-type';


            if (type === 'video') {

                mediaType.innerHTML =
                    '<i class="fas fa-play"></i> VÍDEO';

            } else if (type === 'audio') {

                mediaType.innerHTML =
                    '<i class="fas fa-headphones"></i> ÁUDIO';

            } else {

                mediaType.innerHTML =
                    '<i class="fas fa-image"></i> IMAGEM';

            }


            thumb.appendChild(mediaType);


            // INFORMAÇÕES.

            const info = document.createElement('div');

            info.className = 'ngcv-card-info';


            const title = document.createElement('h3');

            title.textContent =
                example.title || 'Trabalho ' + (index + 1);


            const description = document.createElement('p');

            description.textContent =
                example.description || 'Ver trabalho';


            const action = document.createElement('span');

            action.textContent = 'Visualizar';

            action.appendChild(
                createIcon('fas fa-arrow-right')
            );


            info.append(
                title,
                description,
                action
            );


            button.append(
                thumb,
                info
            );


            button.addEventListener('click', () => {

                openPlayer(index);

            });


            grid.appendChild(button);


            cards.push({

                example,

                type,

                thumb

            });

        });


        modalContent.appendChild(grid);


        // BOTÃO DE REGRESSO.

        const back = createButton(
            'ngcv-back',
            'Voltar às competências',
            'fas fa-arrow-left'
        );


        back.addEventListener('click', closeViewer);

        modalContent.appendChild(back);


        // CARREGAR MINIATURAS.

        await Promise.all(

            cards.map(async item => {

                const example = item.example;

                const type = item.type;


                // Só mostra a imagem principal como miniatura
                // quando a competência é do tipo imagem.

                // Vídeos e áudios podem ter uma propriedade thumbnail.

                const thumbnailSource =
                    example.thumbnail ||
                    (
                        type === 'image'
                            ? example.src || example.url
                            : ''
                    );


                if (!thumbnailSource) {

                    return;

                }


                const resolvedSource = await resolveMediaSource(
                    thumbnailSource,
                    generation
                );


                if (
                    generation !== renderGeneration ||
                    !resolvedSource
                ) {

                    return;

                }


                const image = document.createElement('img');

                image.src = resolvedSource;

                image.alt =
                    example.title || 'Miniatura do trabalho';

                image.loading = 'lazy';


                item.thumb.replaceChildren(image);


                const typeLabel = document.createElement('span');

                typeLabel.className = 'ngcv-media-type';


                if (type === 'video') {

                    typeLabel.innerHTML =
                        '<i class="fas fa-play"></i> VÍDEO';

                } else if (type === 'audio') {

                    typeLabel.innerHTML =
                        '<i class="fas fa-headphones"></i> ÁUDIO';

                } else {

                    typeLabel.innerHTML =
                        '<i class="fas fa-image"></i> IMAGEM';

                }


                item.thumb.appendChild(typeLabel);

            })

        );

    }


    /* =====================================================
       8. ABRIR VISUALIZADOR COMPLETO
    ===================================================== */

    function openPlayer(index) {

        const examples = getCurrentExamples();

        if (!examples[index]) return;


        const state = {

            ngCompetenceViewer: true,

            screen: 'player',

            skillId: currentSkill.id,

            skillTitle: currentSkill.title,

            exampleIndex: index

        };


        history.pushState(
            state,
            '',
            location.href
        );


        renderPlayer(index);

    }


    async function renderPlayer(index) {

        showModal();


        const generation = ++renderGeneration;

        clearObjectURLs();


        const examples = getCurrentExamples();

        const example = examples[index];


        if (!example) {

            renderGallery();

            return;

        }


        const type = getMediaType(example);


        modalTitle.textContent =
            example.title || 'Visualização do trabalho';


        modalContent.replaceChildren();


        // INFORMAÇÕES DO TRABALHO.

        const details = document.createElement('div');

        details.className = 'ngcv-player-details';


        const skillLabel = document.createElement('span');

        skillLabel.textContent = currentSkill.title;


        const description = document.createElement('p');

        description.textContent =
            example.description || '';


        details.append(
            skillLabel,
            description
        );


        modalContent.appendChild(details);


        // ÁREA MULTIMÉDIA.

        const stage = document.createElement('div');

        stage.className = 'ngcv-stage';


        const loading = document.createElement('p');

        loading.textContent = 'A carregar trabalho...';

        stage.appendChild(loading);

        modalContent.appendChild(stage);


        // OBTER O FICHEIRO.

        const rawSource =
            example.src || example.url || '';


        const source = await resolveMediaSource(
            rawSource,
            generation
        );


        // VERIFICAR SE A VISUALIZAÇÃO CONTINUA ATUAL.

        if (generation !== renderGeneration) {

            return;

        }


        stage.replaceChildren();


        if (!source) {

            const unavailable = document.createElement('p');

            unavailable.textContent =
                'Não foi possível encontrar ou carregar o ficheiro deste trabalho.';

            stage.appendChild(unavailable);

        } else if (type === 'video') {


            // PLAYER DE VÍDEO.

            const video = document.createElement('video');

            video.src = source;

            video.controls = true;

            video.playsInline = true;

            video.preload = 'metadata';

            video.setAttribute(
                'aria-label',
                example.title || 'Vídeo'
            );


            if (example.thumbnail) {

                const poster = await resolveMediaSource(
                    example.thumbnail,
                    generation
                );


                if (
                    generation !== renderGeneration
                ) {

                    return;

                }


                if (poster) {

                    video.poster = poster;

                }

            }


            stage.appendChild(video);


        } else if (type === 'audio') {


            // PLAYER DE ÁUDIO.

            const audio = document.createElement('audio');

            audio.src = source;

            audio.controls = true;

            audio.preload = 'metadata';

            audio.setAttribute(
                'aria-label',
                example.title || 'Áudio'
            );


            const audioInfo = document.createElement('div');

            audioInfo.className = 'ngcv-audio-info';

            audioInfo.appendChild(
                createIcon('fas fa-headphones')
            );


            const audioTitle = document.createElement('p');

            audioTitle.textContent =
                example.title || 'Reprodução de áudio';


            audioInfo.appendChild(audioTitle);


            stage.append(
                audioInfo,
                audio
            );


        } else {


            // VISUALIZADOR DE IMAGEM.

            const image = document.createElement('img');

            image.src = source;

            image.alt =
                example.title || 'Trabalho do portfólio';

            image.className = 'ngcv-full-image';

            image.loading = 'eager';


            image.onerror = () => {

                if (generation !== renderGeneration) return;

                const message = document.createElement('p');

                message.textContent =
                    'Não foi possível apresentar esta imagem.';

                stage.replaceChildren(message);

            };


            stage.appendChild(image);

        }


        // NAVEGAÇÃO ENTRE TRABALHOS.

        const navigation = document.createElement('div');

        navigation.className = 'ngcv-player-navigation';


        // ANTERIOR.

        const previous = createButton(
            'ngcv-back',
            'Anterior',
            'fas fa-chevron-left'
        );

        previous.disabled = index === 0;


        previous.addEventListener('click', () => {

            changeExample(index - 1);

        });


        // CONTADOR.

        const counter = document.createElement('span');

        counter.className = 'ngcv-counter';

        counter.textContent =
            `${index + 1} de ${examples.length}`;


        // SEGUINTE.

        const next = createButton(
            'ngcv-next',
            'Seguinte',
            'fas fa-chevron-right'
        );

        next.disabled =
            index >= examples.length - 1;


        next.addEventListener('click', () => {

            changeExample(index + 1);

        });


        navigation.append(
            previous,
            counter,
            next
        );

        modalContent.appendChild(navigation);


        // VOLTAR À GALERIA.

        const back = createButton(
            'ngcv-back',
            'Voltar aos exemplos',
            'fas fa-arrow-left'
        );


        back.addEventListener('click', () => {

            history.back();

        });


        modalContent.appendChild(back);

    }


    /* =====================================================
       9. NAVEGAR ENTRE TRABALHOS
    ===================================================== */

    function changeExample(index) {

        const examples = getCurrentExamples();


        if (
            index < 0 ||
            index >= examples.length
        ) {

            return;

        }


        const state = {

            ngCompetenceViewer: true,

            screen: 'player',

            skillId: currentSkill.id,

            skillTitle: currentSkill.title,

            exampleIndex: index

        };


        // Não criar uma entrada adicional no histórico.

        history.replaceState(
            state,
            '',
            location.href
        );


        renderPlayer(index);

    }


    /* =====================================================
       10. FECHAR E VOLTAR
    ===================================================== */

    function closeViewer() {

        const state = history.state;


        if (!state?.ngCompetenceViewer) {

            hideModal();

            return;

        }


        if (state.screen === 'player') {

            // Player > Galeria > Página das competências.

            history.go(-2);

        } else {

            // Galeria > Página das competências.

            history.back();

        }

    }


    closeButton.addEventListener(
        'click',
        closeViewer
    );


    // CLICAR FORA DA JANELA.

    modal.addEventListener('click', event => {

        if (event.target === modal) {

            closeViewer();

        }

    });


    // BOTÃO VOLTAR DO NAVEGADOR.

    window.addEventListener('popstate', event => {

        const state = event.state;


        if (state?.ngCompetenceViewer) {

            currentSkill = {

                id: state.skillId,

                title: state.skillTitle

            };


            if (state.screen === 'player') {

                renderPlayer(state.exampleIndex);

            } else {

                renderGallery();

            }

        } else {

            hideModal();

        }

    });


    /* =====================================================
       11. TECLADO
    ===================================================== */

    document.addEventListener('keydown', event => {

        if (modal.hidden) return;


        // ESC — FECHAR.

        if (event.key === 'Escape') {

            event.preventDefault();

            closeViewer();

            return;

        }


        if (history.state?.screen !== 'player') {

            return;

        }


        const index = history.state.exampleIndex;


        // SETA ESQUERDA — ANTERIOR.

        if (event.key === 'ArrowLeft') {

            event.preventDefault();

            if (index > 0) {

                changeExample(index - 1);

            }

        }


        // SETA DIREITA — SEGUINTE.

        if (event.key === 'ArrowRight') {

            event.preventDefault();

            const examples = getCurrentExamples();

            if (index < examples.length - 1) {

                changeExample(index + 1);

            }

        }

    });


    /* =====================================================
       12. TORNAR COMPETÊNCIAS CLICÁVEIS
    ===================================================== */

    function prepareCards() {

        document.querySelectorAll(
            '.comp-skill-card'
        ).forEach(card => {

            const title = card.querySelector('h3')
                ?.textContent.trim();


            if (!title) return;


            card.tabIndex = 0;

            card.setAttribute(
                'role',
                'button'
            );


            card.setAttribute(
                'aria-label',
                'Ver exemplos de ' + title
            );


            if (!card.dataset.skillId) {

                card.dataset.skillId =
                    createSlug(title);

            }


            card.dataset.skillTitle = title;

        });

    }


    // Preparar os cartões existentes.

    prepareCards();


    // CLIQUE NOS CARTÕES.

    document.addEventListener('click', event => {

        const target = event.target;

        if (!(target instanceof Element)) return;


        const card = target.closest(
            '.comp-skill-card'
        );


        if (!card) return;


        if (card.classList.contains('is-hidden')) {

            return;

        }


        if (modal.contains(card)) return;


        const titleElement = card.querySelector('h3');


        const title =
            card.dataset.skillTitle ||
            titleElement?.textContent.trim() ||
            'Competência';


        const skillId =
            card.dataset.skillId ||
            createSlug(title);


        openGallery({

            id: skillId,

            title: title

        }, card);

    });


    // ACESSO POR TECLADO.

    document.addEventListener('keydown', event => {

        if (!modal.hidden) return;


        const target = event.target;

        if (!(target instanceof Element)) return;


        if (
            target.classList.contains('comp-skill-card') &&
            (
                event.key === 'Enter' ||
                event.key === ' '
            )
        ) {

            event.preventDefault();

            target.click();

        }

    });


    console.log(
        'NG Studio: visualizador multimédia preparado.'
    );

});
