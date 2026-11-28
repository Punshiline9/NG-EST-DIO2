
/* =========================================================
   NG STUDIO — PAINEL ADMINISTRATIVO
   Gestão do site, competências e exemplos multimédia.
   Mantém os IDs e funcionalidades existentes.
========================================================= */

document.addEventListener('DOMContentLoaded', () => {

    'use strict';

    const $ = id => document.getElementById(id);

    const KEYS = {
        portfolio: 'portfolios_simulados',
        about: 'sobre_simulado',
        config: 'config_simulada',
        profile: 'ng_perfil',
        brand: 'ng_marca',
        home: 'ng_inicio',
        services: 'ng_servicos',
        skills: 'ng_competencias',
        examples: 'ng_competencia_exemplos',
        socials: 'ng_redes_sociais',
        messages: 'ng_mensagens'
    };

    // Os ficheiros multimédia são armazenados em IndexedDB.
    // Os registos e as informações dos trabalhos ficam no localStorage.

    const MEDIA_DB_NAME = 'NGStudioMediaDB';
    const MEDIA_DB_VERSION = 1;
    const MEDIA_STORE = 'media';


    /* =====================================================
       1. DADOS PADRÃO
    ===================================================== */

    const DEFAULTS = {

        profile: {
            name: 'Pacheco Gonçalves',
            role: 'Digital Creator & Freelancer',
            image: '',
            footer: 'Transformando ideias em realidade!'
        },

        brand: {
            name: 'NG Studio',
            logo: '',
            gold: '#d4af37',
            dark: '#120702',
            cream: '#fdf8f2'
        },

        home: {
            badge: 'CRIATIVIDADE, TÉCNICA E DEDICAÇÃO',
            title: 'Criatividade, Técnica e Dedicação em Cada Projeto',
            text: 'Transformo ideias em soluções visuais e tecnológicas.',
            button: 'Fale comigo no WhatsApp',
            image: ''
        },

        about: {
            hero_titulo: 'Criatividade, Técnica e Dedicação em Cada Projeto',
            hero_sub: 'Olá! Sou o Pacheco Gonçalves, criador digital e freelancer.',
            essencia: 'Combino criatividade, tecnologia e atenção ao detalhe para entregar soluções digitais.',
            missao: 'Ajudar pessoas e empresas através de soluções digitais de qualidade.',
            visao: 'Ser uma referência criativa e tecnológica.',
            valores: 'Compromisso, criatividade, qualidade e respeito.'
        },

        config: {
            whatsapp: '2399944660',
            email: 'goncalvesneto59@gmail.com',
            loc1: 'São Tomé e Príncipe',
            loc2: 'Luanda, Angola'
        },

        socials: {
            instagram: '',
            facebook: '',
            linkedin: '',
            youtube: '',
            github: '',
            tiktok: ''
        }

    };


    /* =====================================================
       2. FUNÇÕES GERAIS
    ===================================================== */

    function clone(value) {

        return JSON.parse(JSON.stringify(value));

    }


    function read(key, fallback = {}) {

        try {

            const raw = localStorage.getItem(key);

            return raw === null
                ? clone(fallback)
                : JSON.parse(raw);

        } catch (error) {

            console.error(
                'NG Studio: erro ao ler dados:',
                key,
                error
            );

            return clone(fallback);

        }

    }


    function save(key, value) {

        try {

            localStorage.setItem(
                key,
                JSON.stringify(value)
            );

            return true;

        } catch (error) {

            console.error(
                'NG Studio: erro ao guardar:',
                key,
                error
            );

            alert(
                'Não foi possível guardar os dados. ' +
                'Verifica o espaço disponível no navegador.'
            );

            return false;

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


    function slug(text = '') {

        return String(text)

            .normalize('NFD')

            .replace(/[\u0300-\u036f]/g, '')

            .toLowerCase()

            .replace(/[^a-z0-9]+/g, '-')

            .replace(/^-|-$/g, '');

    }


    function uniqueId(prefix = 'item') {

        return prefix + '-' +
            Date.now() + '-' +
            Math.random().toString(36).slice(2, 8);

    }


    function toast(message) {

        let el = $('ng-admin-toast');

        if (!el) {

            el = document.createElement('div');

            el.id = 'ng-admin-toast';

            el.setAttribute('role', 'status');

            document.body.appendChild(el);

        }

        el.textContent = message;

        el.classList.add('show');

        clearTimeout(toast.timer);

        toast.timer = setTimeout(() => {

            el.classList.remove('show');

        }, 3000);

    }


    /* =====================================================
       3. COMPRIMIR IMAGENS
    ===================================================== */

    function imageAsDataURL(
        file,
        maxWidth = 1000,
        quality = 0.8
    ) {

        return new Promise((resolve, reject) => {

            if (!file || !file.type.startsWith('image/')) {

                reject(
                    new Error('Escolhe uma imagem válida.')
                );

                return;

            }

            const reader = new FileReader();

            reader.onerror = () => {

                reject(
                    new Error('Não foi possível ler a imagem.')
                );

            };

            reader.onload = () => {

                const img = new Image();

                img.onerror = () => {

                    reject(
                        new Error('Imagem inválida.')
                    );

                };

                img.onload = () => {

                    const ratio = Math.min(
                        1,
                        maxWidth / img.width
                    );

                    const canvas = document.createElement('canvas');

                    canvas.width = Math.round(
                        img.width * ratio
                    );

                    canvas.height = Math.round(
                        img.height * ratio
                    );

                    const context = canvas.getContext('2d');

                    if (!context) {

                        reject(
                            new Error('Não foi possível processar a imagem.')
                        );

                        return;

                    }

                    context.drawImage(
                        img,
                        0,
                        0,
                        canvas.width,
                        canvas.height
                    );

                    resolve(
                        canvas.toDataURL('image/jpeg', quality)
                    );

                };

                img.src = reader.result;

            };

            reader.readAsDataURL(file);

        });

    }


    /* =====================================================
       4. BASE DE DADOS DOS FICHEIROS MULTIMÉDIA
    ===================================================== */

    function openMediaDB() {

        return new Promise((resolve, reject) => {

            if (!window.indexedDB) {

                reject(
                    new Error(
                        'Este navegador não suporta o armazenamento de ficheiros necessário.'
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

                reject(
                    request.error ||
                    new Error('Não foi possível abrir a base de dados.')
                );

            };

        });

    }


    async function saveMediaFile(id, file) {

        const db = await openMediaDB();

        return new Promise((resolve, reject) => {

            const transaction = db.transaction(
                MEDIA_STORE,
                'readwrite'
            );

            const store = transaction.objectStore(MEDIA_STORE);

            store.put({

                id: id,

                blob: file,

                name: file.name,

                type: file.type,

                size: file.size,

                savedAt: new Date().toISOString()

            });

            transaction.oncomplete = () => {

                db.close();

                resolve(id);

            };

            transaction.onerror = () => {

                db.close();

                reject(
                    transaction.error ||
                    new Error('Não foi possível guardar o ficheiro.')
                );

            };

            transaction.onabort = () => {

                db.close();

                reject(
                    transaction.error ||
                    new Error('O armazenamento foi interrompido.')
                );

            };

        });

    }


    async function deleteMediaFile(id) {

        if (!id) return;

        const db = await openMediaDB();

        return new Promise((resolve, reject) => {

            const transaction = db.transaction(
                MEDIA_STORE,
                'readwrite'
            );

            transaction.objectStore(MEDIA_STORE).delete(id);

            transaction.oncomplete = () => {

                db.close();

                resolve(true);

            };

            transaction.onerror = () => {

                db.close();

                reject(transaction.error);

            };

        });

    }


    async function deleteMediaReference(source) {

        if (
            typeof source !== 'string' ||
            !source.startsWith('idb:')
        ) {
            return;
        }

        const id = source.slice(4);

        try {

            await deleteMediaFile(id);

        } catch (error) {

            console.error(
                'Erro ao eliminar ficheiro multimédia:',
                error
            );

        }

    }


    // Disponibiliza uma função para o visualizador público.
    // O ficheiro correspondente é recuperado através do seu ID.

    window.NGStudioMedia = window.NGStudioMedia || {};

    window.NGStudioMedia.get = async function (id) {

        const db = await openMediaDB();

        return new Promise((resolve, reject) => {

            const transaction = db.transaction(
                MEDIA_STORE,
                'readonly'
            );

            const request = transaction
                .objectStore(MEDIA_STORE)
                .get(id);

            request.onsuccess = () => {

                db.close();

                resolve(request.result?.blob || null);

            };

            request.onerror = () => {

                db.close();

                reject(request.error);

            };

        });

    };


    /* =====================================================
       5. EXEMPLOS DE COMPETÊNCIAS
    ===================================================== */

    function getExamplesDatabase() {

        return read(KEYS.examples, {});

    }


    function getSkillExamples(skillId) {

        const database = getExamplesDatabase();

        return Array.isArray(database[skillId])
            ? database[skillId]
            : [];

    }


    function saveSkillExamples(skillId, examples) {

        const database = getExamplesDatabase();

        database[skillId] = examples;

        return save(KEYS.examples, database);

    }


    async function deleteAllSkillExamples(skillId) {

        const examples = getSkillExamples(skillId);

        for (const example of examples) {

            await deleteMediaReference(example.src);

        }

        const database = getExamplesDatabase();

        delete database[skillId];

        save(KEYS.examples, database);

    }


    function validExternalURL(value) {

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


    function mediaTypeFromFile(file) {

        if (!file) return '';

        if (file.type.startsWith('image/')) {
            return 'image';
        }

        if (file.type.startsWith('video/')) {
            return 'video';
        }

        if (file.type.startsWith('audio/')) {
            return 'audio';
        }

        return '';

    }


    function mediaTypeLabel(type) {

        const labels = {

            image: 'Imagem',
            video: 'Vídeo',
            audio: 'Áudio'

        };

        return labels[type] || 'Ficheiro';

    }


    /* =====================================================
       6. CRIAR SECÇÕES AUTOMATICAMENTE
    ===================================================== */

    function createSection(id, title, menuText, icon) {

        let section = $('seccao-' + id);

        if (!section) {

            section = document.createElement('section');

            section.id = 'seccao-' + id;

            section.className = 'admin-section';

            section.style.display = 'none';

            document
                .querySelector('.content-area')
                ?.appendChild(section);

        }

        let host = section.querySelector('.ng-dynamic-content');

        if (!host) {

            section.innerHTML = `

                <h3>${safe(title)}</h3>

                <div class="ng-dynamic-content"></div>

            `;

            host = section.querySelector('.ng-dynamic-content');

        }

        const menu = document.querySelector('.sidebar-menu');

        if (menu && !$('menu-' + id)) {

            const li = document.createElement('li');

            const link = document.createElement('a');

            link.href = '#';

            link.id = 'menu-' + id;

            link.innerHTML = `

                <i class="fas ${icon}"></i>

                ${safe(menuText)}

            `;

            li.appendChild(link);

            menu.appendChild(li);

        }

    }


    [

        ['perfil', 'Perfil e Fotografia', 'Meu Perfil', 'fa-user-circle'],

        ['marca', 'Identidade do NG Studio', 'Marca e Logótipo', 'fa-gem'],

        ['inicio', 'Editar Página Inicial', 'Página Inicial', 'fa-house'],

        ['servicos', 'Gestão de Serviços', 'Serviços', 'fa-list-check'],

        ['competencias', 'Gestão de Competências', 'Competências', 'fa-star'],

        ['redes', 'Redes Sociais', 'Redes Sociais', 'fa-share-nodes']

    ].forEach(args => createSection(...args));


    /* =====================================================
       7. NAVEGAÇÃO DO PAINEL
    ===================================================== */

    const tabs = [

        'portfolio',
        'sobre',
        'mensagens',
        'config',
        'perfil',
        'marca',
        'inicio',
        'servicos',
        'competencias',
        'redes'

    ];


    const tabTitles = {

        portfolio: 'Gestão do Portfólio',

        sobre: 'Página Sobre Mim',

        mensagens: 'Mensagens Recebidas',

        config: 'Configurações',

        perfil: 'Perfil e Fotografia',

        marca: 'Identidade do NG Studio',

        inicio: 'Página Inicial',

        servicos: 'Gestão de Serviços',

        competencias: 'Gestão de Competências',

        redes: 'Redes Sociais'

    };


    function openTab(id) {

        tabs.forEach(tab => {

            const section = $('seccao-' + tab);

            const link = $('menu-' + tab);

            if (section) {

                section.style.display =
                    tab === id ? 'block' : 'none';

            }

            if (link) {

                link.classList.toggle(
                    'active',
                    tab === id
                );

            }

        });


        const title = document.querySelector('.topbar h2');

        if (title) {

            title.textContent =
                tabTitles[id] || 'Painel de Controlo';

        }


        const loaders = {

            portfolio: loadPortfolio,

            sobre: loadAbout,

            mensagens: loadMessages,

            config: loadConfig,

            perfil: loadProfile,

            marca: loadBrand,

            inicio: loadHome,

            servicos: () => loadCollection('services'),

            competencias: () => loadCollection('skills'),

            redes: loadSocials

        };


        if (loaders[id]) {

            loaders[id]();

        }

    }


    tabs.forEach(id => {

        const button = $('menu-' + id);

        button?.addEventListener('click', event => {

            event.preventDefault();

            openTab(id);

        });

    });


    /* =====================================================
       8. PORTFÓLIO
    ===================================================== */

    let editingProject = null;

    const projectForm = $('form-projeto');


    $('btn-abrir-form')?.addEventListener('click', () => {

        editingProject = null;

        projectForm?.reset();

        if ($('form-container')) {

            $('form-container').style.display = 'block';

        }

    });


    $('btn-cancelar')?.addEventListener('click', () => {

        projectForm?.reset();

        editingProject = null;

        if ($('form-container')) {

            $('form-container').style.display = 'none';

        }

    });


    function getProjects() {

        return read(KEYS.portfolio, []);

    }


    projectForm?.addEventListener('submit', async event => {

        event.preventDefault();

        const records = getProjects();

        const old = records.find(
            project => project.id === editingProject
        );

        const item = {

            id: editingProject || uniqueId('project'),

            titulo: $('titulo')?.value.trim() || '',

            categoria: $('categoria')?.value || '',

            descricao: $('descricao')?.value.trim() || '',

            imagem: old?.imagem || ''

        };


        const file = $('imagem_file')?.files?.[0];

        if (file) {

            try {

                item.imagem = await imageAsDataURL(
                    file,
                    1200,
                    0.8
                );

            } catch (error) {

                alert(error.message);

                return;

            }

        }


        const index = records.findIndex(
            project => project.id === item.id
        );

        if (index >= 0) {

            records[index] = item;

        } else {

            records.unshift(item);

        }


        if (save(KEYS.portfolio, records)) {

            projectForm.reset();

            if ($('form-container')) {

                $('form-container').style.display = 'none';

            }

            editingProject = null;

            loadPortfolio();

            toast('Trabalho guardado.');

        }

    });


    function loadPortfolio() {

        const list = $('lista-projetos');

        if (!list) return;

        const records = getProjects();

        list.replaceChildren();


        if (!records.length) {

            list.innerHTML = `

                <tr>

                    <td colspan="4" class="ng-empty">

                        Nenhum trabalho adicionado ainda.

                    </td>

                </tr>

            `;

            return;

        }


        records.forEach(project => {

            const tr = document.createElement('tr');

            tr.innerHTML = `

                <td>

                    ${project.imagem
                        ? `<img class="ng-table-thumb"
                                src="${safe(project.imagem)}"
                                alt="Imagem do projeto">`
                        : '—'}

                </td>

                <td>
                    <strong>${safe(project.titulo)}</strong>
                </td>

                <td>${safe(project.categoria)}</td>

                <td class="ng-actions">

                    <button
                        type="button"
                        class="btn-secondary"
                        data-project-edit="${safe(project.id)}">

                        <i class="fas fa-pen"></i>

                    </button>


                    <button
                        type="button"
                        class="btn-danger"
                        data-project-delete="${safe(project.id)}">

                        <i class="fas fa-trash"></i>

                    </button>

                </td>

            `;

            list.appendChild(tr);

        });


        list.querySelectorAll('[data-project-edit]').forEach(btn => {

            btn.addEventListener('click', () => {

                const project = getProjects().find(
                    item => item.id === btn.dataset.projectEdit
                );

                if (!project) return;

                editingProject = project.id;

                $('titulo').value = project.titulo || '';

                $('categoria').value =
                    project.categoria || 'Design Gráfico';

                $('descricao').value =
                    project.descricao || '';

                $('imagem_file').value = '';

                $('form-container').style.display = 'block';

                $('form-container').scrollIntoView({
                    behavior: 'smooth'
                });

            });

        });


        list.querySelectorAll('[data-project-delete]').forEach(btn => {

            btn.addEventListener('click', () => {

                if (!confirm('Apagar este trabalho?')) return;

                const updated = getProjects().filter(
                    item => item.id !== btn.dataset.projectDelete
                );

                if (save(KEYS.portfolio, updated)) {

                    loadPortfolio();

                    toast('Trabalho eliminado.');

                }

            });

        });

    }


    /* =====================================================
       9. SOBRE MIM
    ===================================================== */

    function loadAbout() {

        const data = {

            ...DEFAULTS.about,

            ...read(KEYS.about, {})

        };


        const map = {

            s_hero_titulo: 'hero_titulo',

            s_hero_sub: 'hero_sub',

            s_essencia: 'essencia',

            s_missao: 'missao',

            s_visao: 'visao',

            s_valores: 'valores'

        };


        Object.entries(map).forEach(([id, key]) => {

            if ($(id)) {

                $(id).value = data[key] || '';

            }

        });

    }


    $('form-sobre')?.addEventListener('submit', event => {

        event.preventDefault();

        const data = {

            hero_titulo: $('s_hero_titulo')?.value || '',

            hero_sub: $('s_hero_sub')?.value || '',

            essencia: $('s_essencia')?.value || '',

            missao: $('s_missao')?.value || '',

            visao: $('s_visao')?.value || '',

            valores: $('s_valores')?.value || ''

        };


        if (save(KEYS.about, data)) {

            toast('Página Sobre guardada.');

        }

    });


    /* =====================================================
       10. CONTACTOS E LOCALIZAÇÕES
    ===================================================== */

    function loadConfig() {

        const data = {

            ...DEFAULTS.config,

            ...read(KEYS.config, {})

        };


        [

            ['c_whatsapp', 'whatsapp'],

            ['c_email', 'email'],

            ['c_loc1', 'loc1'],

            ['c_loc2', 'loc2']

        ].forEach(([id, key]) => {

            if ($(id)) {

                $(id).value = data[key] || '';

            }

        });

    }


    $('form-config')?.addEventListener('submit', event => {

        event.preventDefault();

        const data = {

            whatsapp: $('c_whatsapp')?.value.trim() || '',

            email: $('c_email')?.value.trim() || '',

            loc1: $('c_loc1')?.value.trim() || '',

            loc2: $('c_loc2')?.value.trim() || ''

        };


        if (save(KEYS.config, data)) {

            toast('Contactos e localizações guardados.');

        }

    });


    /* =====================================================
       11. PERFIL: NOME E FOTOGRAFIA
    ===================================================== */

    function applyProfile(data) {

        const profile = {

            ...DEFAULTS.profile,

            ...data

        };


        const name = document.querySelector('.user-profile span');

        const photo = document.querySelector('.user-profile img');

        const footerName = document.querySelector(
            '.admin-footer-name h1'
        );

        const footerText = document.querySelector(
            '.admin-footer-name p'
        );


        if (name) {

            name.textContent = profile.name;

        }

        if (photo && profile.image) {

            photo.src = profile.image;

        }

        if (footerName) {

            footerName.textContent = profile.name;

        }

        if (footerText && profile.footer) {

            footerText.textContent = profile.footer;

        }


        document.querySelectorAll(
            '[data-ng-profile-name]'
        ).forEach(el => {

            el.textContent = profile.name;

        });


        document.querySelectorAll(
            '[data-ng-profile-image]'
        ).forEach(el => {

            if (profile.image) {

                el.src = profile.image;

            }

        });

    }


    function loadProfile() {

        const section = $('seccao-perfil');

        const host = section?.querySelector('.ng-dynamic-content');

        if (!host) return;


        const profile = {

            ...DEFAULTS.profile,

            ...read(KEYS.profile, {})

        };


        host.innerHTML = `

            <div class="ng-profile-preview">

                <img
                    id="profile-preview"
                    src="${safe(profile.image || 'https://via.placeholder.com/120?text=Perfil')}"
                    alt="Pré-visualização">

                <div>

                    <strong id="profile-preview-name">
                        ${safe(profile.name)}
                    </strong>

                    <p>${safe(profile.role)}</p>

                </div>

            </div>


            <form id="form-profile">

                <div class="form-row">

                    <div class="input-group">

                        <label for="profile-name">
                            Nome
                        </label>

                        <input
                            id="profile-name"
                            value="${safe(profile.name)}"
                            required>

                    </div>


                    <div class="input-group">

                        <label for="profile-role">
                            Profissão / cargo
                        </label>

                        <input
                            id="profile-role"
                            value="${safe(profile.role)}">

                    </div>

                </div>


                <div class="input-group">

                    <label for="profile-footer">
                        Frase do rodapé
                    </label>

                    <input
                        id="profile-footer"
                        value="${safe(profile.footer)}">

                </div>


                <div class="input-group">

                    <label for="profile-image">
                        Fotografia de perfil
                    </label>

                    <input
                        id="profile-image"
                        type="file"
                        accept="image/*">

                </div>


                <button class="btn-primary" type="submit">
                    Guardar perfil
                </button>

            </form>

        `;


        $('profile-name').addEventListener('input', event => {

            $('profile-preview-name').textContent =
                event.target.value;

        });


        $('profile-image').addEventListener('change', async event => {

            const file = event.target.files[0];

            if (!file) return;

            try {

                const url = await imageAsDataURL(
                    file,
                    700,
                    0.82
                );

                $('profile-preview').src = url;

                $('profile-preview').dataset.newImage = url;

            } catch (error) {

                alert(error.message);

            }

        });


        $('form-profile').addEventListener('submit', event => {

            event.preventDefault();

            const old = {

                ...DEFAULTS.profile,

                ...read(KEYS.profile, {})

            };


            const next = {

                name: $('profile-name').value.trim(),

                role: $('profile-role').value.trim(),

                footer: $('profile-footer').value.trim(),

                image:
                    $('profile-preview').dataset.newImage ||
                    old.image

            };


            if (save(KEYS.profile, next)) {

                applyProfile(next);

                toast('Perfil atualizado.');

            }

        });

    }


    /* =====================================================
       12. IDENTIDADE DA MARCA
    ===================================================== */

    function applyBrand(data) {

        const brand = {

            ...DEFAULTS.brand,

            ...data

        };


        document.documentElement.style.setProperty(
            '--gold',
            brand.gold
        );

        document.documentElement.style.setProperty(
            '--bg-dark',
            brand.dark
        );

        document.documentElement.style.setProperty(
            '--bg-cream',
            brand.cream
        );


        document.querySelectorAll(
            '[data-ng-brand-name]'
        ).forEach(el => {

            el.textContent = brand.name;

        });


        document.querySelectorAll(
            '[data-ng-brand-logo]'
        ).forEach(el => {

            if (brand.logo) {

                el.src = brand.logo;

            }

        });

    }


    function loadBrand() {

        const section = $('seccao-marca');

        const host = section?.querySelector('.ng-dynamic-content');

        if (!host) return;


        const brand = {

            ...DEFAULTS.brand,

            ...read(KEYS.brand, {})

        };


        host.innerHTML = `

            <div class="ng-logo-preview">

                ${brand.logo

                    ? `<img
                            id="brand-logo-preview"
                            src="${safe(brand.logo)}"
                            alt="Logótipo">`

                    : `<span id="brand-logo-text">
                            ${safe(brand.name)}
                       </span>`

                }

            </div>


            <form id="form-brand">

                <div class="form-row">

                    <div class="input-group">

                        <label for="brand-name">
                            Nome da marca
                        </label>

                        <input
                            id="brand-name"
                            value="${safe(brand.name)}"
                            required>

                    </div>


                    <div class="input-group">

                        <label for="brand-logo">
                            Logótipo
                        </label>

                        <input
                            id="brand-logo"
                            type="file"
                            accept="image/*">

                    </div>

                </div>


                <div class="form-row">

                    <div class="input-group">

                        <label for="brand-gold">
                            Dourado
                        </label>

                        <input
                            id="brand-gold"
                            type="color"
                            value="${safe(brand.gold)}">

                    </div>


                    <div class="input-group">

                        <label for="brand-dark">
                            Castanho escuro
                        </label>

                        <input
                            id="brand-dark"
                            type="color"
                            value="${safe(brand.dark)}">

                    </div>


                    <div class="input-group">

                        <label for="brand-cream">
                            Creme
                        </label>

                        <input
                            id="brand-cream"
                            type="color"
                            value="${safe(brand.cream)}">

                    </div>

                </div>


                <button class="btn-primary" type="submit">
                    Guardar identidade
                </button>

            </form>

        `;


        $('brand-logo').addEventListener('change', async event => {

            const file = event.target.files[0];

            if (!file) return;

            try {

                const url = await imageAsDataURL(
                    file,
                    900,
                    0.84
                );

                const preview = section.querySelector(
                    '.ng-logo-preview'
                );

                preview.innerHTML = `

                    <img
                        id="brand-logo-preview"
                        data-new-image="${safe(url)}"
                        src="${safe(url)}"
                        alt="Logótipo">

                `;

            } catch (error) {

                alert(error.message);

            }

        });


        $('form-brand').addEventListener('submit', event => {

            event.preventDefault();

            const old = {

                ...DEFAULTS.brand,

                ...read(KEYS.brand, {})

            };


            const next = {

                name: $('brand-name').value.trim(),

                logo:
                    $('brand-logo-preview')?.dataset.newImage ||
                    old.logo,

                gold: $('brand-gold').value,

                dark: $('brand-dark').value,

                cream: $('brand-cream').value

            };


            if (save(KEYS.brand, next)) {

                applyBrand(next);

                toast('Identidade visual guardada.');

            }

        });

    }


    /* =====================================================
       13. PÁGINA INICIAL
    ===================================================== */

    function loadHome() {

        const section = $('seccao-inicio');

        const host = section?.querySelector('.ng-dynamic-content');

        if (!host) return;


        const home = {

            ...DEFAULTS.home,

            ...read(KEYS.home, {})

        };


        host.innerHTML = `

            <form id="form-home">

                <div class="input-group">

                    <label for="home-badge">
                        Etiqueta
                    </label>

                    <input
                        id="home-badge"
                        value="${safe(home.badge)}">

                </div>


                <div class="input-group">

                    <label for="home-title">
                        Título principal
                    </label>

                    <textarea
                        id="home-title"
                        rows="2">${safe(home.title)}</textarea>

                </div>


                <div class="input-group">

                    <label for="home-text">
                        Texto de apresentação
                    </label>

                    <textarea
                        id="home-text"
                        rows="3">${safe(home.text)}</textarea>

                </div>


                <div class="input-group">

                    <label for="home-button">
                        Texto do botão
                    </label>

                    <input
                        id="home-button"
                        value="${safe(home.button)}">

                </div>


                <div class="input-group">

                    <label for="home-image">
                        Imagem principal
                    </label>

                    <input
                        id="home-image"
                        type="file"
                        accept="image/*">

                </div>


                <img
                    class="ng-wide-preview"
                    id="home-preview"
                    src="${safe(home.image || 'https://via.placeholder.com/640x240?text=Imagem+principal')}"
                    alt="Pré-visualização">


                <button class="btn-primary" type="submit">
                    Guardar página inicial
                </button>

            </form>

        `;


        $('home-image').addEventListener('change', async event => {

            const file = event.target.files[0];

            if (!file) return;

            try {

                const url = await imageAsDataURL(
                    file,
                    1400,
                    0.8
                );

                $('home-preview').src = url;

                $('home-preview').dataset.newImage = url;

            } catch (error) {

                alert(error.message);

            }

        });


        $('form-home').addEventListener('submit', event => {

            event.preventDefault();

            const old = {

                ...DEFAULTS.home,

                ...read(KEYS.home, {})

            };


            const next = {

                badge: $('home-badge').value,

                title: $('home-title').value,

                text: $('home-text').value,

                button: $('home-button').value,

                image:
                    $('home-preview').dataset.newImage ||
                    old.image

            };


            if (save(KEYS.home, next)) {

                toast('Página inicial guardada.');

            }

        });

    }


    /* =====================================================
       14. SERVIÇOS E COMPETÊNCIAS
    ===================================================== */

    const DEFAULT_SKILLS = [

        {
            id: 'design-grafico',
            title: 'Design Gráfico',
            category: 'Design',
            description: 'Criação de logótipos, cartazes, flyers, identidade visual e materiais promocionais.',
            level: 80
        },

        {
            id: 'html5',
            title: 'HTML5',
            category: 'Web',
            description: 'Estruturação de páginas web, criação de formulários e organização de conteúdos.',
            level: 80
        },

        {
            id: 'css3',
            title: 'CSS3',
            category: 'Web',
            description: 'Criação de interfaces modernas, animações e páginas responsivas.',
            level: 75
        },

        {
            id: 'javascript',
            title: 'JavaScript',
            category: 'Web',
            description: 'Desenvolvimento de funcionalidades, interatividade e manipulação de conteúdos.',
            level: 65
        },

        {
            id: 'word-documentos',
            title: 'Word e Documentos',
            category: 'Administração',
            description: 'Criação, formatação e edição de documentos profissionais.',
            level: 75
        },

        {
            id: 'excel-planilhas',
            title: 'Excel e Planilhas',
            category: 'Administração',
            description: 'Organização de dados, tabelas, cálculos e controlo de informações.',
            level: 70
        },

        {
            id: 'edicao-video',
            title: 'Edição de Vídeo',
            category: 'Multimédia',
            description: 'Edição de conteúdos audiovisuais, cortes e vídeos promocionais.',
            level: 65
        },

        {
            id: 'redes-sociais',
            title: 'Redes Sociais',
            category: 'Multimédia',
            description: 'Criação de conteúdos, gestão de páginas e apresentação de marcas.',
            level: 75
        }

    ];


    const COLLECTIONS = {

        services: {

            key: KEYS.services,

            heading: 'Serviço',

            defaultItems: [

                {
                    id: 'srv1',
                    title: 'Design Gráfico',
                    category: 'Design',
                    description: 'Criação de logótipos, flyers e identidade visual.'
                },

                {
                    id: 'srv2',
                    title: 'Criação de Websites',
                    category: 'Web',
                    description: 'Desenvolvimento de páginas modernas e responsivas.'
                }

            ]

        },


        skills: {

            key: KEYS.skills,

            heading: 'Competência',

            defaultItems: DEFAULT_SKILLS

        }

    };


    function loadCollection(type) {

        const config = COLLECTIONS[type];

        if (!config) return;


        const sectionId = type === 'skills'
            ? 'competencias'
            : 'servicos';

        const section = $('seccao-' + sectionId);

        const host = section?.querySelector('.ng-dynamic-content');

        if (!host) return;


        host.innerHTML = `

            <form
                id="form-${type}"
                class="ng-editor-form">

                <input
                    type="hidden"
                    id="${type}-id">


                <div class="form-row">

                    <div class="input-group">

                        <label for="${type}-title">
                            ${config.heading}
                        </label>

                        <input
                            id="${type}-title"
                            required>

                    </div>


                    <div class="input-group">

                        <label for="${type}-category">
                            Categoria
                        </label>

                        <input
                            id="${type}-category"
                            placeholder="Ex.: Design"
                            required>

                    </div>

                </div>


                <div class="form-row">

                    <div class="input-group">

                        <label for="${type}-description">
                            Descrição
                        </label>

                        <textarea
                            id="${type}-description"
                            rows="2"></textarea>

                    </div>


                    ${type === 'skills' ? `

                        <div class="input-group">

                            <label for="${type}-level">
                                Nível de domínio (%)
                            </label>

                            <input
                                id="${type}-level"
                                type="number"
                                min="0"
                                max="100"
                                value="70">

                        </div>

                    ` : ''}

                </div>


                <button
                    class="btn-primary"
                    id="${type}-save"
                    type="submit">

                    Adicionar

                </button>


                <button
                    class="btn-secondary"
                    id="${type}-cancel"
                    type="button">

                    Limpar

                </button>

            </form>


            <div
                class="ng-collection-list"
                id="${type}-list">

            </div>

        `;


        const form = $('form-' + type);

        const list = $(type + '-list');


        function getItems() {

            return read(
                config.key,
                config.defaultItems
            );

        }


        function draw() {

            const items = getItems();

            list.replaceChildren();


            if (!items.length) {

                list.innerHTML = `

                    <p class="ng-empty">

                        Ainda não existem registos.

                    </p>

                `;

                return;

            }


            items.forEach(item => {

                const card = document.createElement('article');

                card.className = 'ng-item-card';


                const level = type === 'skills'

                    ? Math.max(
                        0,
                        Math.min(
                            100,
                            Number(item.level) || 0
                        )
                    )

                    : 0;


                card.innerHTML = `

                    <div class="ng-item-card-main">

                        <h4>${safe(item.title)}</h4>

                        <span>${safe(item.category)}</span>

                        <p>${safe(item.description)}</p>


                        ${type === 'skills' ? `

                            <div class="ng-skill-track">

                                <span style="width:${level}%"></span>

                            </div>

                            <small>${level}%</small>

                        ` : ''}

                    </div>


                    <div class="ng-actions">

                        ${type === 'skills' ? `

                            <button
                                class="btn-primary"
                                type="button"
                                data-examples="${safe(item.id)}">

                                <i class="fas fa-images"></i>
                                Exemplos

                            </button>

                        ` : ''}


                        <button
                            class="btn-secondary"
                            type="button"
                            data-edit="${safe(item.id)}">

                            <i class="fas fa-pen"></i>

                            Editar

                        </button>


                        <button
                            class="btn-danger"
                            type="button"
                            data-delete="${safe(item.id)}">

                            <i class="fas fa-trash"></i>

                        </button>

                    </div>

                `;


                list.appendChild(card);

            });


            // EDITAR REGISTO

            list.querySelectorAll('[data-edit]').forEach(btn => {

                btn.addEventListener('click', () => {

                    const item = getItems().find(
                        record => record.id === btn.dataset.edit
                    );

                    if (!item) return;


                    $(type + '-id').value = item.id;

                    $(type + '-title').value = item.title;

                    $(type + '-category').value =
                        item.category || '';

                    $(type + '-description').value =
                        item.description || '';


                    if (type === 'skills') {

                        $(type + '-level').value =
                            item.level ?? 70;

                    }


                    $(type + '-save').textContent =
                        'Guardar alterações';

                    form.scrollIntoView({
                        behavior: 'smooth'
                    });

                });

            });


            // ABRIR GESTÃO DOS EXEMPLOS

            if (type === 'skills') {

                list.querySelectorAll('[data-examples]').forEach(btn => {

                    btn.addEventListener('click', () => {

                        const skill = getItems().find(
                            record => record.id === btn.dataset.examples
                        );

                        if (skill) {

                            renderExamplesManager(skill);

                        }

                    });

                });

            }


            // ELIMINAR REGISTO

            list.querySelectorAll('[data-delete]').forEach(btn => {

                btn.addEventListener('click', async () => {

                    if (!confirm('Eliminar este registo?')) return;

                    const id = btn.dataset.delete;

                    const updated = getItems().filter(
                        item => item.id !== id
                    );


                    if (save(config.key, updated)) {

                        if (type === 'skills') {

                            await deleteAllSkillExamples(id);

                        }

                        draw();

                        toast('Registo eliminado.');

                    }

                });

            });

        }


        // GUARDAR SERVIÇO OU COMPETÊNCIA

        form.addEventListener('submit', event => {

            event.preventDefault();

            const items = getItems();

            const oldId = $(type + '-id').value;

            const title = $(type + '-title').value.trim();

            const id = oldId || (
                slug(title) + '-' + Date.now()
            );


            const item = {

                id,

                title,

                category: $(type + '-category').value.trim(),

                description: $(type + '-description').value.trim()

            };


            if (type === 'skills') {

                item.level = Math.max(
                    0,
                    Math.min(
                        100,
                        Number($(type + '-level').value) || 0
                    )
                );

            }


            const index = items.findIndex(
                record => record.id === id
            );

            if (index >= 0) {

                items[index] = item;

            } else {

                items.unshift(item);

            }


            if (save(config.key, items)) {

                form.reset();

                $(type + '-id').value = '';

                if (type === 'skills') {

                    $(type + '-level').value = 70;

                }

                $(type + '-save').textContent = 'Adicionar';

                draw();

                toast('Registo guardado.');

            }

        });


        // LIMPAR FORMULÁRIO

        $(type + '-cancel').addEventListener('click', () => {

            form.reset();

            $(type + '-id').value = '';

            if (type === 'skills') {

                $(type + '-level').value = 70;

            }

            $(type + '-save').textContent = 'Adicionar';

        });


        draw();

    }


    /* =====================================================
       15. GESTÃO DOS EXEMPLOS DE CADA COMPETÊNCIA
    ===================================================== */

    function renderExamplesManager(skill) {

        const section = $('seccao-competencias');

        const host = section?.querySelector('.ng-dynamic-content');

        if (!host) return;


        const examples = getSkillExamples(skill.id);


        host.innerHTML = `

            <div class="ng-examples-manager">

                <button
                    type="button"
                    class="btn-secondary"
                    id="ng-examples-back">

                    <i class="fas fa-arrow-left"></i>

                    Voltar às competências

                </button>


                <div class="ng-examples-heading">

                    <span>GESTÃO DE PORTFÓLIO</span>

                    <h3>
                        Exemplos de ${safe(skill.title)}
                    </h3>

                    <p>

                        Adiciona imagens, vídeos ou áudios
                        que demonstrem os teus trabalhos nesta área.

                    </p>

                </div>


                <form
                    id="ng-example-form"
                    class="ng-example-form">

                    <input
                        type="hidden"
                        id="ng-example-id">


                    <div class="input-group">

                        <label for="ng-example-title">
                            Título do trabalho
                        </label>

                        <input
                            id="ng-example-title"
                            placeholder="Ex.: Logótipo de uma marca"
                            required>

                    </div>


                    <div class="input-group">

                        <label for="ng-example-description">
                            Descrição
                        </label>

                        <textarea
                            id="ng-example-description"
                            rows="3"
                            placeholder="Descreve este trabalho..."></textarea>

                    </div>


                    <div class="input-group">

                        <label for="ng-example-type">
                            Tipo de conteúdo
                        </label>

                        <select
                            id="ng-example-type"
                            required>

                            <option value="image">
                                Imagem
                            </option>

                            <option value="video">
                                Vídeo
                            </option>

                            <option value="audio">
                                Áudio
                            </option>

                        </select>

                    </div>


                    <div class="input-group">

                        <label for="ng-example-file">
                            Carregar ficheiro do computador
                        </label>

                        <input
                            id="ng-example-file"
                            type="file"
                            accept="image/*,video/*,audio/*">

                        <small>
                            Podes carregar uma imagem, um vídeo ou um áudio.
                        </small>

                    </div>


                    <div class="input-group">

                        <label for="ng-example-url">
                            Ou inserir um endereço de ficheiro
                        </label>

                        <input
                            id="ng-example-url"
                            type="url"
                            placeholder="https://...">

                        <small>
                            Utiliza esta opção quando o ficheiro já estiver alojado online.
                        </small>

                    </div>


                    <div
                        id="ng-example-current"
                        class="ng-example-current">

                    </div>


                    <div class="ng-example-form-actions">

                        <button
                            class="btn-primary"
                            id="ng-example-submit"
                            type="submit">

                            <i class="fas fa-cloud-upload-alt"></i>

                            Guardar trabalho

                        </button>


                        <button
                            class="btn-secondary"
                            id="ng-example-cancel"
                            type="button">

                            Cancelar

                        </button>

                    </div>

                </form>


                <div class="ng-examples-list-section">

                    <h3>
                        Trabalhos adicionados
                        (<span id="ng-example-count">0</span>)
                    </h3>

                    <div
                        id="ng-examples-list"
                        class="ng-examples-list">

                    </div>

                </div>

            </div>

        `;


        $('ng-examples-back').addEventListener('click', () => {

            loadCollection('skills');

        });


        const exampleForm = $('ng-example-form');

        const exampleList = $('ng-examples-list');


        function refreshExamples() {

            const records = getSkillExamples(skill.id);

            $('ng-example-count').textContent = records.length;

            exampleList.replaceChildren();


            if (!records.length) {

                exampleList.innerHTML = `

                    <p class="ng-empty">

                        Ainda não adicionaste trabalhos
                        a esta competência.

                    </p>

                `;

                return;

            }


            records.forEach((example, index) => {

                const card = document.createElement('article');

                card.className = 'ng-example-admin-card';


                const icon = example.type === 'video'
                    ? 'fa-video'
                    : example.type === 'audio'
                        ? 'fa-headphones'
                        : 'fa-image';


                card.innerHTML = `

                    <div class="ng-example-admin-info">

                        <div class="ng-example-admin-icon">

                            <i class="fas ${icon}"></i>

                        </div>

                        <div>

                            <h4>
                                ${safe(example.title || 'Trabalho ' + (index + 1))}
                            </h4>

                            <span>
                                ${mediaTypeLabel(example.type)}
                            </span>

                            <p>
                                ${safe(example.description || 'Sem descrição')}
                            </p>

                        </div>

                    </div>


                    <div class="ng-actions">

                        <button
                            type="button"
                            class="btn-secondary"
                            data-example-edit="${safe(example.id)}">

                            <i class="fas fa-pen"></i>

                            Editar

                        </button>


                        <button
                            type="button"
                            class="btn-danger"
                            data-example-delete="${safe(example.id)}">

                            <i class="fas fa-trash"></i>

                            Eliminar

                        </button>

                    </div>

                `;


                exampleList.appendChild(card);

            });


            // EDITAR EXEMPLO

            exampleList.querySelectorAll(
                '[data-example-edit]'
            ).forEach(btn => {

                btn.addEventListener('click', () => {

                    const item = getSkillExamples(skill.id).find(
                        example => example.id === btn.dataset.exampleEdit
                    );

                    if (!item) return;


                    $('ng-example-id').value = item.id;

                    $('ng-example-title').value =
                        item.title || '';

                    $('ng-example-description').value =
                        item.description || '';

                    $('ng-example-type').value =
                        item.type || 'image';

                    $('ng-example-file').value = '';

                    $('ng-example-url').value =
                        item.src && !item.src.startsWith('idb:')
                            ? item.src
                            : '';


                    $('ng-example-current').textContent =
                        'Ficheiro atual: ' +
                        (item.src?.startsWith('idb:')
                            ? 'guardado no navegador'
                            : item.src || 'não definido');


                    $('ng-example-submit').innerHTML = `

                        <i class="fas fa-save"></i>

                        Guardar alterações

                    `;


                    exampleForm.scrollIntoView({
                        behavior: 'smooth'
                    });

                });

            });


            // ELIMINAR EXEMPLO

            exampleList.querySelectorAll(
                '[data-example-delete]'
            ).forEach(btn => {

                btn.addEventListener('click', async () => {

                    if (!confirm('Eliminar este trabalho?')) return;

                    const records = getSkillExamples(skill.id);

                    const item = records.find(
                        example => example.id === btn.dataset.exampleDelete
                    );

                    const updated = records.filter(
                        example => example.id !== btn.dataset.exampleDelete
                    );


                    if (saveSkillExamples(skill.id, updated)) {

                        if (item) {

                            await deleteMediaReference(item.src);

                        }

                        refreshExamples();

                        toast('Exemplo eliminado.');

                    }

                });

            });

        }


        // GUARDAR OU EDITAR EXEMPLO

        exampleForm.addEventListener('submit', async event => {

            event.preventDefault();


            const records = getSkillExamples(skill.id);

            const oldId = $('ng-example-id').value;

            const old = records.find(
                example => example.id === oldId
            );


            const title = $('ng-example-title').value.trim();

            const description =
                $('ng-example-description').value.trim();

            const type = $('ng-example-type').value;

            const file = $('ng-example-file').files[0];

            const urlValue = $('ng-example-url').value.trim();


            let source = old?.src || '';


            // VALIDAR O FICHEIRO CARREGADO

            if (file) {

                const detectedType = mediaTypeFromFile(file);

                if (detectedType !== type) {

                    alert(
                        'O tipo do ficheiro não corresponde ' +
                        'ao tipo de conteúdo selecionado.'
                    );

                    return;

                }

                try {

                    const mediaId = uniqueId('media');

                    await saveMediaFile(mediaId, file);

                    source = 'idb:' + mediaId;

                } catch (error) {

                    console.error(error);

                    alert(
                        'Não foi possível guardar o ficheiro. ' +
                        'Verifica o espaço disponível no navegador.'
                    );

                    return;

                }

            } else if (urlValue) {

                const validURL = validExternalURL(urlValue);

                if (!validURL) {

                    alert(
                        'Insere um endereço válido começado por http:// ou https://.'
                    );

                    return;

                }

                source = validURL;

            }


            if (!source) {

                alert(
                    'Carrega um ficheiro ou insere um endereço ' +
                    'para o trabalho.'
                );

                return;

            }


            const item = {

                id: oldId || uniqueId('example'),

                title,

                description,

                type,

                src: source

            };


            const updated = [...records];

            const index = updated.findIndex(
                example => example.id === item.id
            );

            if (index >= 0) {

                updated[index] = item;

            } else {

                updated.unshift(item);

            }


            if (saveSkillExamples(skill.id, updated)) {

                // Ao substituir um ficheiro carregado,
                // eliminar a versão antiga.

                if (
                    old?.src &&
                    old.src !== source &&
                    old.src.startsWith('idb:')
                ) {

                    await deleteMediaReference(old.src);

                }


                exampleForm.reset();

                $('ng-example-id').value = '';

                $('ng-example-current').textContent = '';

                $('ng-example-submit').innerHTML = `

                    <i class="fas fa-cloud-upload-alt"></i>

                    Guardar trabalho

                `;


                refreshExamples();

                toast('Trabalho guardado com sucesso.');

            } else if (
                source.startsWith('idb:') &&
                source !== old?.src
            ) {

                // Evita deixar um ficheiro sem registo.

                await deleteMediaReference(source);

            }

        });


        // LIMPAR O FORMULÁRIO

        $('ng-example-cancel').addEventListener('click', () => {

            exampleForm.reset();

            $('ng-example-id').value = '';

            $('ng-example-current').textContent = '';

            $('ng-example-submit').innerHTML = `

                <i class="fas fa-cloud-upload-alt"></i>

                Guardar trabalho

            `;

        });


        refreshExamples();

    }


    /* =====================================================
       16. REDES SOCIAIS
    ===================================================== */

    function loadSocials() {

        const section = $('seccao-redes');

        const host = section?.querySelector('.ng-dynamic-content');

        if (!host) return;


        const data = {

            ...DEFAULTS.socials,

            ...read(KEYS.socials, {})

        };


        const labels = {

            instagram: 'Instagram',

            facebook: 'Facebook',

            linkedin: 'LinkedIn',

            youtube: 'YouTube',

            github: 'GitHub',

            tiktok: 'TikTok'

        };


        host.innerHTML = `

            <form id="form-socials">

                ${Object.entries(labels).map(([key, label]) => `

                    <div class="input-group">

                        <label for="social-${key}">
                            ${label}
                        </label>

                        <input
                            id="social-${key}"
                            type="url"
                            value="${safe(data[key])}"
                            placeholder="https://...">

                    </div>

                `).join('')}


                <button class="btn-primary" type="submit">

                    Guardar redes sociais

                </button>

            </form>

        `;


        $('form-socials').addEventListener('submit', event => {

            event.preventDefault();

            const next = {};


            Object.keys(labels).forEach(key => {

                next[key] = $('social-' + key).value.trim();

            });


            if (save(KEYS.socials, next)) {

                toast('Redes sociais guardadas.');

            }

        });

    }


    /* =====================================================
       17. MENSAGENS
    ===================================================== */

    function loadMessages() {

        const list = $('lista-mensagens');

        if (!list) return;


        const messages = read(KEYS.messages, []);


        if (!messages.length) {

            list.innerHTML = `

                <p class="ng-empty">

                    Não existem mensagens guardadas neste navegador.

                    <br>

                    Para receber mensagens reais, o formulário de
                    contacto precisa de estar ligado a um serviço
                    de envio ou servidor.

                </p>

            `;

            return;

        }


        list.innerHTML = messages.map((message, index) => `

            <article class="ng-message">

                <strong>
                    ${safe(message.nome || 'Visitante')}
                </strong>

                (${safe(message.email || '')})


                <p>

                    <b>Assunto:</b>

                    ${safe(message.assunto || '')}

                </p>


                <p>
                    ${safe(message.msg || message.mensagem || '')}
                </p>


                <button
                    class="btn-danger"
                    data-msg-delete="${index}"
                    type="button">

                    Eliminar

                </button>

            </article>

        `).join('');


        list.querySelectorAll('[data-msg-delete]').forEach(btn => {

            btn.addEventListener('click', () => {

                if (!confirm('Eliminar esta mensagem?')) return;


                const all = read(KEYS.messages, []);

                all.splice(
                    Number(btn.dataset.msgDelete),
                    1
                );


                if (save(KEYS.messages, all)) {

                    loadMessages();

                    toast('Mensagem eliminada.');

                }

            });

        });

    }


    /* =====================================================
       18. APLICAR PERFIL E MARCA
    ===================================================== */

    applyProfile({

        ...DEFAULTS.profile,

        ...read(KEYS.profile, {})

    });


    applyBrand({

        ...DEFAULTS.brand,

        ...read(KEYS.brand, {})

    });


    /* =====================================================
       19. INICIAR PAINEL
    ===================================================== */

    loadPortfolio();

    openTab('portfolio');


    console.log(
        'NG Studio: painel administrativo iniciado.'
    );

});
