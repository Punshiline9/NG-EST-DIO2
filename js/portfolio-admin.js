
/* =====================================================
   NG STUDIO — GESTÃO ADMINISTRATIVA DO PORTFÓLIO

   Funcionalidades:
   - Adicionar projetos
   - Editar projetos
   - Eliminar projetos
   - Imagens e fotografias
   - Vídeos
   - Áudios
   - Documentos PDF
   - Word e Excel
   - Miniaturas e capas
   - Armazenamento IndexedDB
   - Compatibilidade com admin.js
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

    const MAX_FILE_SIZE = 100 * 1024 * 1024;

    const MAX_COVER_SIZE = 20 * 1024 * 1024;


    const $ = id => document.getElementById(id);


    /* =====================================================
       2. ELEMENTOS DO FORMULÁRIO
    ===================================================== */

    const form = $('form-projeto');

    const projectList = $('lista-projetos');

    const coverInput = $('imagem_file');

    const titleInput = $('titulo');

    const categoryInput = $('categoria');

    const descriptionInput = $('descricao');

    const formContainer = $('form-container');


    if (
        !form ||
        !projectList ||
        !coverInput ||
        !titleInput ||
        !categoryInput ||
        !descriptionInput
    ) {

        console.warn(
            'NG Studio: formulário do portfólio não encontrado.'
        );

        return;

    }


    let editingId = null;

    let databasePromise = null;

    let isSaving = false;


    /* =====================================================
       3. TIPOS DE FICHEIROS SUPORTADOS
    ===================================================== */

    const TYPES = {

        image: {

            label: 'Imagem ou fotografia',

            accept: 'image/*',

            extensions: [
                'jpg',
                'jpeg',
                'png',
                'gif',
                'webp',
                'svg'
            ],

            mime: [
                'image/'
            ]

        },


        video: {

            label: 'Vídeo',

            accept: 'video/mp4,video/webm,video/ogg,.mp4,.webm,.ogv,.mov',

            extensions: [
                'mp4',
                'webm',
                'ogv',
                'mov'
            ],

            mime: [
                'video/'
            ]

        },


        audio: {

            label: 'Áudio',

            accept: 'audio/*',

            extensions: [
                'mp3',
                'wav',
                'm4a',
                'aac',
                'ogg'
            ],

            mime: [
                'audio/'
            ]

        },


        pdf: {

            label: 'Documento PDF',

            accept: '.pdf,application/pdf',

            extensions: [
                'pdf'
            ],

            mime: [
                'application/pdf'
            ]

        },


        document: {

            label: 'Word ou documento',

            accept: '.doc,.docx,.odt,.rtf,.txt',

            extensions: [
                'doc',
                'docx',
                'odt',
                'rtf',
                'txt'
            ],

            mime: [

                'application/msword',

                'application/vnd.openxmlformats-officedocument.wordprocessingml.document',

                'application/vnd.oasis.opendocument.text',

                'application/rtf',

                'text/plain'

            ]

        },


        spreadsheet: {

            label: 'Excel ou planilha',

            accept: '.xls,.xlsx,.csv,.ods',

            extensions: [
                'xls',
                'xlsx',
                'csv',
                'ods'
            ],

            mime: [

                'application/vnd.ms-excel',

                'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',

                'application/vnd.oasis.opendocument.spreadsheet',

                'text/csv'

            ]

        }

    };


    /* =====================================================
       4. FUNÇÕES AUXILIARES
    ===================================================== */

    function readProjects() {

        try {

            const raw = localStorage.getItem(STORAGE_KEY);

            if (!raw) return [];

            const projects = JSON.parse(raw);

            return Array.isArray(projects)
                ? projects
                : [];

        } catch (error) {

            console.error(
                'NG Studio: erro ao ler projetos:',
                error
            );

            return [];

        }

    }


    function safe(value = '') {

        return String(value).replace(/[&<>"']/g, char => ({

            '&': '&amp;',

            '<': '&lt;',

            '>': '&gt;',

            '"': '&quot;',

            "'": '&#39;'

        })[char]);

    }


    function uniqueId(prefix = 'item') {

        return prefix + '-' +
            Date.now() + '-' +
            Math.random().toString(36).slice(2, 9);

    }


    function notify(message) {

        let element = $('ng-admin-toast');


        if (!element) {

            element = document.createElement('div');

            element.id = 'ng-admin-toast';

            element.setAttribute('role', 'status');

            document.body.appendChild(element);

        }


        element.textContent = message;

        element.classList.add('show');


        clearTimeout(notify.timer);


        notify.timer = setTimeout(() => {

            element.classList.remove('show');

        }, 3200);

    }


    function validURL(value) {

        if (!value) return '';


        try {

            const url = new URL(value);

            if (
                url.protocol === 'https:' ||
                url.protocol === 'http:'
            ) {

                return url.href;

            }

        } catch (error) {

            return '';

        }


        return '';

    }


    function fileExtension(fileName) {

        return String(fileName || '')

            .split('.')

            .pop()

            .toLowerCase();

    }


    function getProjectSource(project) {

        if (!project) return '';


        return (
            project.media ||
            project.url ||
            (
                !project.tipo
                    ? project.imagem || ''
                    : ''
            )
        );

    }


    /* =====================================================
       5. VALIDAR FICHEIROS
    ===================================================== */

    function fileMatchesType(file, selectedType) {

        if (!file) return false;


        const config = TYPES[selectedType];

        if (!config) return false;


        const extension = fileExtension(file.name);


        const validExtension =
            config.extensions.includes(extension);


        const validMime = config.mime.some(type => {

            if (type.endsWith('/')) {

                return file.type.startsWith(type);

            }

            return file.type === type;

        });


        return validExtension || validMime;

    }


    function validateFile(file, selectedType) {

        if (!file) return true;


        if (file.size === 0) {

            throw new Error(
                'O ficheiro selecionado está vazio.'
            );

        }


        if (file.size > MAX_FILE_SIZE) {

            throw new Error(
                'O ficheiro ultrapassa o limite de 100 MB.'
            );

        }


        if (!fileMatchesType(file, selectedType)) {

            throw new Error(
                'O formato do ficheiro não corresponde ' +
                'ao tipo de conteúdo selecionado.'
            );

        }


        return true;

    }


    /* =====================================================
       6. AJUSTAR FORMULÁRIO EXISTENTE
    ===================================================== */

    const coverLabel = form.querySelector(
        'label[for="imagem_file"]'
    );


    if (coverLabel) {

        coverLabel.textContent =
            'Imagem de capa ou miniatura (opcional)';

    }


    // Acrescentar a categoria Planilhas, caso não exista.

    if (
        categoryInput &&
        !categoryInput.querySelector('option[value="Planilhas"]')
    ) {

        const option = document.createElement('option');

        option.value = 'Planilhas';

        option.textContent = 'Planilhas';

        categoryInput.appendChild(option);

    }


    /* =====================================================
       7. CRIAR ÁREA MULTIMÉDIA
    ===================================================== */

    let mediaFields = $('portfolio-media-fields');


    if (!mediaFields) {

        mediaFields = document.createElement('div');

        mediaFields.id = 'portfolio-media-fields';


        mediaFields.innerHTML = `

            <div class="portfolio-admin-media-box">

                <div class="portfolio-admin-media-heading">

                    <i class="fas fa-photo-video"></i>

                    <div>

                        <strong>
                            Ficheiro principal do projeto
                        </strong>

                        <p>
                            Escolhe o formato do trabalho e carrega o ficheiro.
                        </p>

                    </div>

                </div>


                <div class="form-row">

                    <div class="input-group">

                        <label for="portfolio-media-type">
                            Tipo de conteúdo
                        </label>

                        <select id="portfolio-media-type">

                            <option value="image">
                                Imagem ou fotografia
                            </option>

                            <option value="video">
                                Vídeo
                            </option>

                            <option value="audio">
                                Áudio
                            </option>

                            <option value="pdf">
                                Documento PDF
                            </option>

                            <option value="document">
                                Word ou documento
                            </option>

                            <option value="spreadsheet">
                                Excel ou planilha
                            </option>

                        </select>

                    </div>


                    <div class="input-group">

                        <label for="portfolio-media-file">
                            Ficheiro principal
                        </label>

                        <input
                            type="file"
                            id="portfolio-media-file"
                            accept="image/*"
                        >

                        <small id="portfolio-media-help">
                            Escolhe uma imagem ou fotografia.
                        </small>

                    </div>

                </div>


                <div class="input-group">

                    <label for="portfolio-media-url">
                        Ou endereço do ficheiro online
                    </label>

                    <input
                        type="url"
                        id="portfolio-media-url"
                        placeholder="https://...">

                    <small>
                        Podes utilizar esta opção para ficheiros
                        alojados noutro serviço.
                    </small>

                </div>


                <div
                    id="portfolio-media-current"
                    class="portfolio-media-current"
                    aria-live="polite">
                </div>


                <p class="portfolio-admin-note">

                    <i class="fas fa-info-circle"></i>

                    Os ficheiros enviados são guardados neste navegador.
                    Para os disponibilizar em todos os dispositivos,
                    será necessário armazenamento online.

                </p>

            </div>

        `;


        const descriptionGroup =
            descriptionInput.closest('.input-group');


        if (descriptionGroup) {

            descriptionGroup.insertAdjacentElement(
                'afterend',
                mediaFields
            );

        } else {

            form.appendChild(mediaFields);

        }

    }


    const typeInput = $('portfolio-media-type');

    const mediaInput = $('portfolio-media-file');

    const mediaURLInput = $('portfolio-media-url');

    const mediaCurrent = $('portfolio-media-current');

    const mediaHelp = $('portfolio-media-help');


    if (
        !typeInput ||
        !mediaInput ||
        !mediaURLInput ||
        !mediaCurrent
    ) {

        console.error(
            'NG Studio: os campos multimédia não foram criados.'
        );

        return;

    }


    /* =====================================================
       8. ATUALIZAR FORMATO DE UPLOAD
    ===================================================== */

    function updateAccept() {

        const type = typeInput.value;

        const config = TYPES[type];


        if (!config) return;


        mediaInput.accept = config.accept;


        const helpMessages = {

            image:
                'Carrega uma fotografia ou imagem.',

            video:
                'Carrega um vídeo em MP4, WebM ou formato compatível.',

            audio:
                'Carrega um ficheiro MP3, WAV, M4A ou formato compatível.',

            pdf:
                'Carrega um documento PDF.',

            document:
                'Carrega um ficheiro Word, DOCX, ODT, RTF ou TXT.',

            spreadsheet:
                'Carrega uma folha Excel, XLSX, XLS, CSV ou ODS.'

        };


        if (mediaHelp) {

            mediaHelp.textContent =
                helpMessages[type];

        }


        mediaInput.value = '';

    }


    typeInput.addEventListener(
        'change',
        updateAccept
    );


    /* =====================================================
       9. BASE INDEXEDDB
    ===================================================== */

    function openDatabase() {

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
                    new Error('Não foi possível abrir a base de dados.')
                );

            };

        });


        return databasePromise;

    }


    /* =====================================================
       10. GUARDAR FICHEIROS
    ===================================================== */

    async function saveMediaFile(id, file) {

        const db = await openDatabase();


        return new Promise((resolve, reject) => {

            const transaction = db.transaction(
                STORE_NAME,
                'readwrite'
            );


            const record = {

                id,

                blob: file,

                name: file.name,

                type: file.type,

                size: file.size,

                savedAt: new Date().toISOString()

            };


            transaction.objectStore(STORE_NAME).put(record);


            transaction.oncomplete = () => {

                resolve('idb:' + id);

            };


            transaction.onerror = () => {

                reject(
                    transaction.error ||
                    new Error('Não foi possível guardar o ficheiro.')
                );

            };


            transaction.onabort = () => {

                reject(
                    transaction.error ||
                    new Error('O armazenamento foi interrompido.')
                );

            };

        });

    }


    /* =====================================================
       11. ELIMINAR FICHEIROS
    ===================================================== */

    async function deleteMediaFile(source) {

        if (
            !source ||
            !source.startsWith('idb:')
        ) {

            return;

        }


        const id = source.slice(4);


        try {

            const db = await openDatabase();


            await new Promise((resolve, reject) => {

                const transaction = db.transaction(
                    STORE_NAME,
                    'readwrite'
                );


                transaction.objectStore(STORE_NAME).delete(id);


                transaction.oncomplete = () => {

                    resolve(true);

                };


                transaction.onerror = () => {

                    reject(transaction.error);

                };

            });


        } catch (error) {

            console.warn(
                'NG Studio: não foi possível eliminar ficheiro antigo:',
                error
            );

        }

    }


    /* =====================================================
       12. PROCESSAR IMAGEM DE CAPA
    ===================================================== */

    function imageToDataURL(file) {

        return new Promise((resolve, reject) => {

            if (!file) {

                resolve('');

                return;

            }


            if (!file.type.startsWith('image/')) {

                reject(
                    new Error(
                        'A imagem de capa precisa de ser uma imagem válida.'
                    )
                );

                return;

            }


            if (file.size > MAX_COVER_SIZE) {

                reject(
                    new Error(
                        'A imagem de capa ultrapassa 20 MB.'
                    )
                );

                return;

            }


            const reader = new FileReader();


            reader.onerror = () => {

                reject(
                    new Error(
                        'Não foi possível ler a imagem de capa.'
                    )
                );

            };


            reader.onload = () => {

                const image = new Image();


                image.onerror = () => {

                    reject(
                        new Error(
                            'Não foi possível processar a imagem de capa.'
                        )
                    );

                };


                image.onload = () => {

                    const maxWidth = 1100;

                    const ratio = Math.min(
                        1,
                        maxWidth / image.width
                    );


                    const canvas = document.createElement('canvas');

                    canvas.width = Math.round(
                        image.width * ratio
                    );

                    canvas.height = Math.round(
                        image.height * ratio
                    );


                    const context = canvas.getContext('2d');


                    if (!context) {

                        reject(
                            new Error(
                                'Não foi possível processar a imagem.'
                            )
                        );

                        return;

                    }


                    context.drawImage(
                        image,
                        0,
                        0,
                        canvas.width,
                        canvas.height
                    );


                    resolve(
                        canvas.toDataURL('image/jpeg', 0.78)
                    );

                };


                image.src = reader.result;

            };


            reader.readAsDataURL(file);

        });

    }


    /* =====================================================
       13. ESTADO DE EDIÇÃO
    ===================================================== */

    function resetMediaFields() {

        editingId = null;

        typeInput.value = 'image';

        mediaInput.value = '';

        mediaURLInput.value = '';

        mediaCurrent.textContent = '';

        updateAccept();

    }


    function loadMediaFields(project) {

        editingId = String(project.id);


        const permittedType = TYPES[project.tipo]
            ? project.tipo
            : 'image';


        typeInput.value = permittedType;

        updateAccept();


        mediaInput.value = '';

        mediaURLInput.value = '';


        const source = getProjectSource(project);


        if (
            source &&
            !source.startsWith('idb:') &&
            !source.startsWith('data:')
        ) {

            mediaURLInput.value = source;

        }


        if (source) {

            mediaCurrent.textContent =
                'Ficheiro atual: ' +
                (
                    source.startsWith('idb:')
                        ? 'guardado neste navegador'
                        : source.startsWith('data:')
                            ? 'imagem guardada no projeto'
                            : source
                );

        } else {

            mediaCurrent.textContent =
                'Este projeto ainda não tem um ficheiro principal.';

        }

    }


    /* =====================================================
       14. DETETAR AÇÕES NO PAINEL
    ===================================================== */

    // Usamos a fase de captura para identificar os
    // botões antes dos controladores do admin.js.

    document.addEventListener('click', event => {

        const target = event.target;

        if (!(target instanceof Element)) return;


        // NOVO PROJETO.

        if (target.closest('#btn-abrir-form')) {

            resetMediaFields();

            return;

        }


        // CANCELAR.

        if (target.closest('#btn-cancelar')) {

            resetMediaFields();

            return;

        }


        // EDITAR PROJETO.

        const editButton = target.closest(
            '[data-project-edit]'
        );


        if (editButton && projectList.contains(editButton)) {

            const id = editButton.dataset.projectEdit;


            const project = readProjects().find(
                item => String(item.id) === String(id)
            );


            if (project) {

                loadMediaFields(project);

            }

            return;

        }


        // ELIMINAR PROJETO.
        // Verificamos depois da ação do admin.js
        // se o projeto foi realmente eliminado.

        const deleteButton = target.closest(
            '[data-project-delete]'
        );


        if (
            deleteButton &&
            projectList.contains(deleteButton)
        ) {

            const id = deleteButton.dataset.projectDelete;


            const oldProject = readProjects().find(
                item => String(item.id) === String(id)
            );


            if (!oldProject) return;


            const oldSource = getProjectSource(oldProject);


            setTimeout(async () => {

                const stillExists = readProjects().some(
                    item => String(item.id) === String(id)
                );


                if (!stillExists) {

                    await deleteMediaFile(oldSource);

                }

            }, 0);

        }

    }, true);


    /* =====================================================
       15. REINICIAR O FORMULÁRIO
    ===================================================== */

    function resetProjectForm() {

        form.reset();

        coverInput.value = '';

        resetMediaFields();

    }


    /* =====================================================
       16. GUARDAR PROJETO
    ===================================================== */

    form.addEventListener('submit', async event => {

        // Este controlador deve substituir o submit
        // antigo do admin.js.

        event.preventDefault();

        event.stopImmediatePropagation();


        if (isSaving) return;

        isSaving = true;


        const submitButton = form.querySelector(
            '[type="submit"]'
        );


        const originalButtonText =
            submitButton?.innerHTML ||
            'Guardar Trabalho';


        if (submitButton) {

            submitButton.disabled = true;

            submitButton.innerHTML =
                '<i class="fas fa-spinner fa-spin"></i> A guardar...';

        }


        let newMediaReference = '';


        try {

            /* -----------------------------------------
               16.1. OBTER DADOS
            ----------------------------------------- */

            const projects = readProjects();


            const old = editingId
                ? projects.find(
                    item => String(item.id) === String(editingId)
                )
                : null;


            const title = titleInput.value.trim();

            const category = categoryInput.value.trim();

            const description = descriptionInput.value.trim();

            const selectedType = typeInput.value;

            const mediaFile = mediaInput.files[0];

            const coverFile = coverInput.files[0];

            const externalURL = mediaURLInput.value.trim();


            if (!title) {

                throw new Error(
                    'Indica o título do projeto.'
                );

            }


            if (!category) {

                throw new Error(
                    'Seleciona a categoria do projeto.'
                );

            }


            if (!TYPES[selectedType]) {

                throw new Error(
                    'Seleciona um tipo de ficheiro válido.'
                );

            }


            /* -----------------------------------------
               16.2. VALIDAR FICHEIRO PRINCIPAL
            ----------------------------------------- */

            if (mediaFile) {

                validateFile(
                    mediaFile,
                    selectedType
                );

            }


            /* -----------------------------------------
               16.3. VALIDAR ALTERAÇÃO DE TIPO
            ----------------------------------------- */

            if (
                old &&
                old.tipo &&
                old.tipo !== selectedType &&
                !mediaFile &&
                !externalURL
            ) {

                throw new Error(
                    'Escolheste outro tipo de conteúdo. ' +
                    'Carrega o novo ficheiro correspondente.'
                );

            }


            /* -----------------------------------------
               16.4. PRESERVAR FICHEIRO ANTIGO
            ----------------------------------------- */

            let media = getProjectSource(old);

            let mediaName =
                old?.mediaNome ||
                old?.fileName ||
                '';


            // Projetos novos ou antigos em edição.
            // Quando uma imagem antiga era apenas a capa,
            // não é necessário duplicar a referência.


            if (
                old &&
                old.tipo === 'image' &&
                !old.media &&
                !old.url
            ) {

                media = '';

            }


            if (
                old &&
                !old.tipo &&
                old.imagem &&
                old.media === undefined &&
                old.url === undefined
            ) {

                media = '';

            }


            /* -----------------------------------------
               16.5. GUARDAR FICHEIRO PRINCIPAL
            ----------------------------------------- */

            if (mediaFile) {

                const mediaId = uniqueId('media');


                newMediaReference = await saveMediaFile(
                    mediaId,
                    mediaFile
                );


                media = newMediaReference;

                mediaName = mediaFile.name;

            }


            /* -----------------------------------------
               16.6. ENDEREÇO EXTERNO
            ----------------------------------------- */

            else if (externalURL) {

                const valid = validURL(externalURL);


                if (!valid) {

                    throw new Error(
                        'Insere um endereço válido começado por http:// ou https://.'
                    );

                }


                media = valid;

                mediaName =
                    valid.split('/').pop() ||
                    'Ficheiro online';

            }


            /* -----------------------------------------
               16.7. CAPA / MINIATURA
            ----------------------------------------- */

            let cover = old?.imagem || '';


            if (coverFile) {

                cover = await imageToDataURL(
                    coverFile
                );

            }


            /* -----------------------------------------
               16.8. VERIFICAR CONTEÚDO
            ----------------------------------------- */

            if (
                !media &&
                !(selectedType === 'image' && cover)
            ) {

                throw new Error(
                    'Carrega o ficheiro principal ou indica ' +
                    'um endereço online para o projeto.'
                );

            }


            /* -----------------------------------------
               16.9. CONSTRUIR PROJETO
            ----------------------------------------- */

            const project = {

                id: old?.id || uniqueId('project'),

                titulo: title,

                categoria: category,

                descricao: description,

                imagem: cover,

                tipo: selectedType,

                media: media,

                mediaNome: mediaName,

                atualizadoEm: new Date().toISOString()

            };


            /* -----------------------------------------
               16.10. GUARDAR NO LOCALSTORAGE
            ----------------------------------------- */

            const updatedProjects = [...projects];


            const existingIndex = updatedProjects.findIndex(
                item => String(item.id) === String(project.id)
            );


            if (existingIndex >= 0) {

                updatedProjects[existingIndex] = project;

            } else {

                updatedProjects.unshift(project);

            }


            try {

                localStorage.setItem(
                    STORAGE_KEY,
                    JSON.stringify(updatedProjects)
                );

            } catch (storageError) {

                throw new Error(
                    'Não foi possível guardar os dados do projeto. ' +
                    'O armazenamento do navegador pode estar cheio.'
                );

            }


            /* -----------------------------------------
               16.11. ELIMINAR FICHEIRO ANTIGO
            ----------------------------------------- */

            const oldSource = getProjectSource(old);


            if (
                oldSource &&
                oldSource !== media &&
                oldSource.startsWith('idb:')
            ) {

                await deleteMediaFile(oldSource);

            }


            /* -----------------------------------------
               16.12. FINALIZAR
            ----------------------------------------- */

            resetProjectForm();


            if (formContainer) {

                formContainer.style.display = 'none';

            }


            // Atualizar a lista do painel administrativo.

            const portfolioMenu = $('menu-portfolio');


            if (portfolioMenu) {

                portfolioMenu.click();

            }


            notify(
                old
                    ? 'Projeto atualizado com sucesso.'
                    : 'Projeto adicionado com sucesso.'
            );


            newMediaReference = '';

        } catch (error) {

            console.error(
                'NG Studio: erro ao guardar projeto:',
                error
            );


            // Se o ficheiro foi guardado, mas o projeto
            // não foi registado, limpar o ficheiro novo.

            if (newMediaReference) {

                await deleteMediaFile(
                    newMediaReference
                );

            }


            alert(
                error.message ||
                'Ocorreu um erro ao guardar o projeto.'
            );

        } finally {

            isSaving = false;


            if (submitButton) {

                submitButton.disabled = false;

                submitButton.innerHTML =
                    originalButtonText;

            }

        }

    }, true);


    /* =====================================================
       17. LIMPEZA INICIAL
    ===================================================== */

    updateAccept();


    console.log(
        'NG Studio: gestão administrativa de projetos carregada.'
    );

});
