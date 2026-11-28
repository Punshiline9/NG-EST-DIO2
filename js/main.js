
/* =====================================================
   NG STUDIO — SISTEMA GLOBAL DO SITE

   Menu | Temas | FAQ | Perfil | Marca
   Página Inicial | Sobre | Contactos
   Portfólio | Serviços | Competências

   Compatível com:
   admin.js
   competencias.js
===================================================== */

document.addEventListener('DOMContentLoaded', () => {

    'use strict';


    /* =================================================
       1. SELETORES
    ================================================= */

    const $ = selector => document.querySelector(selector);

    const $$ = selector => document.querySelectorAll(selector);


    /* =================================================
       2. CHAVES DE ARMAZENAMENTO
    ================================================= */

    const STORAGE = {

        profile: 'ng_perfil',

        brand: 'ng_marca',

        home: 'ng_inicio',

        about: 'sobre_simulado',

        config: 'config_simulada',

        portfolio: 'portfolios_simulados',

        services: 'ng_servicos',

        skills: 'ng_competencias',

        socials: 'ng_redes_sociais',

        examples: 'ng_competencia_exemplos'

    };


    /* =================================================
       3. GUARDAR O CONTEÚDO ORIGINAL DAS PÁGINAS
    ================================================= */

    // Estas cópias permitem restaurar o conteúdo original
    // quando os dados forem removidos do armazenamento.

    const initialSkillsMarkup =
        $('.comp-skills-grid')?.innerHTML || '';

    const initialPortfolioMarkup =
        $('.portfolio-grid')?.innerHTML || '';

    const initialServicesMarkup =
        Array.from($$('.services-grid')).map(grid => grid.innerHTML);


    /* =================================================
       4. FUNÇÕES AUXILIARES
    ================================================= */

    function readData(key, fallback = {}) {

        try {

            const value = localStorage.getItem(key);

            return value === null
                ? fallback
                : JSON.parse(value);

        } catch (error) {

            console.error(
                'NG Studio: erro ao carregar:',
                key,
                error
            );

            return fallback;

        }

    }


    function hasStoredData(key) {

        try {

            return localStorage.getItem(key) !== null;

        } catch (error) {

            console.error(error);

            return false;

        }

    }


    function escapeHTML(value = '') {

        return String(value).replace(/[&<>"']/g, char => ({

            '&': '&amp;',

            '<': '&lt;',

            '>': '&gt;',

            '"': '&quot;',

            "'": '&#39;'

        })[char]);

    }


    function createSlug(text) {

        return String(text || '')

            .normalize('NFD')

            .replace(/[\u0300-\u036f]/g, '')

            .toLowerCase()

            .replace(/[^a-z0-9]+/g, '-')

            .replace(/^-|-$/g, '');

    }


    function createEmptyMessage(message) {

        const paragraph = document.createElement('p');

        paragraph.className = 'ng-empty';

        paragraph.textContent = message;

        return paragraph;

    }


    /* =================================================
       5. MENU MOBILE
    ================================================= */

    const mobileMenuBtn = $('#mobile-menu');

    const navbar = $('.navbar');


    if (mobileMenuBtn && navbar) {

        mobileMenuBtn.addEventListener('click', () => {

            navbar.classList.toggle('active');

            const icon = mobileMenuBtn.querySelector('i');


            if (icon) {

                icon.classList.toggle(
                    'fa-bars',
                    !navbar.classList.contains('active')
                );

                icon.classList.toggle(
                    'fa-times',
                    navbar.classList.contains('active')
                );

            }

        });


        $$('.nav-links a').forEach(link => {

            link.addEventListener('click', () => {

                if (window.innerWidth <= 768) {

                    navbar.classList.remove('active');

                    const icon = mobileMenuBtn.querySelector('i');


                    if (icon) {

                        icon.classList.remove('fa-times');

                        icon.classList.add('fa-bars');

                    }

                }

            });

        });

    }


    /* =================================================
       6. MODO CLARO / ESCURO
    ================================================= */

    const themeToggleBtn = $('#theme-toggle');

    const htmlElement = document.documentElement;


    function atualizarIconeModo(theme) {

        if (!themeToggleBtn) return;

        const icon = themeToggleBtn.querySelector('i');

        if (!icon) return;


        icon.classList.toggle(
            'fa-sun',
            theme === 'light'
        );


        icon.classList.toggle(
            'fa-moon',
            theme !== 'light'
        );

    }


    function aplicarTema(theme) {

        if (theme === 'light') {

            htmlElement.setAttribute(
                'data-theme',
                'light'
            );

        } else {

            htmlElement.removeAttribute('data-theme');

        }


        atualizarIconeModo(theme);

    }


    const savedTheme =
        localStorage.getItem('theme') || 'dark';


    aplicarTema(savedTheme);


    if (themeToggleBtn) {

        themeToggleBtn.addEventListener('click', event => {

            event.preventDefault();

            const current =
                htmlElement.getAttribute('data-theme');


            const next =
                current === 'light' ? 'dark' : 'light';


            localStorage.setItem('theme', next);

            aplicarTema(next);

        });

    }


    /* =================================================
       7. IDENTIDADE VISUAL DA MARCA
    ================================================= */

    function aplicarMarca() {

        const brand = readData(STORAGE.brand, {});


        if (brand.name) {

            $$('.highlight-brand, [data-ng-brand-name]')

                .forEach(element => {

                    element.textContent = brand.name;

                });

        }


        if (brand.logo) {

            $$('.logo-img, [data-ng-brand-logo]')

                .forEach(image => {

                    image.src = brand.logo;

                    image.style.display = 'block';

                });

        }


        if (brand.gold) {

            htmlElement.style.setProperty(
                '--gold',
                brand.gold
            );

        }


        if (brand.dark) {

            htmlElement.style.setProperty(
                '--bg-dark',
                brand.dark
            );

        }


        if (brand.cream) {

            htmlElement.style.setProperty(
                '--bg-cream',
                brand.cream
            );

        }

    }


    /* =================================================
       8. PERFIL PROFISSIONAL
       Nome | Fotografia | Profissão | Rodapé
    ================================================= */

    function aplicarPerfil() {

        const profile = readData(STORAGE.profile, {});


        if (profile.name) {

            $$('[data-ng-profile-name]')

                .forEach(element => {

                    element.textContent = profile.name;

                });


            // Compatibilidade com páginas antigas.

            $$('.footer-text .highlight-name')

                .forEach(element => {

                    element.textContent = profile.name;

                });

        }


        if (profile.role) {

            $$('.hero-role')

                .forEach(element => {

                    element.textContent = profile.role;

                });

        }


        if (profile.image) {

            $$('[data-ng-profile-image], .hero-image img')

                .forEach(image => {

                    image.src = profile.image;

                });

        }


        if (profile.footer) {

            $$('[data-ng-profile-footer]')

                .forEach(element => {

                    element.textContent = profile.footer;

                });

        }

    }


    /* =================================================
       9. PÁGINA INICIAL
       Título | Texto | Botão | Imagem
    ================================================= */

    function alterarTextoBotao(element, text) {

        if (!element || !text) return;


        const textNode = Array.from(element.childNodes).find(node =>

            node.nodeType === Node.TEXT_NODE &&

            node.textContent.trim().length > 0

        );


        if (textNode) {

            textNode.textContent = ' ' + text + ' ';

        } else {

            element.insertBefore(

                document.createTextNode(' ' + text + ' '),

                element.lastChild

            );

        }

    }


    function aplicarInicio() {

        const home = readData(STORAGE.home, {});


        // ETIQUETA PRINCIPAL.

        if (home.badge) {

            const badge = $('.hero-subtitle-top');

            if (badge && $('.hero-image')) {

                badge.textContent = home.badge;

            }

        }


        // TÍTULO.

        if (home.title) {

            $$('[data-ng-home-title]')

                .forEach(element => {

                    element.textContent = home.title;

                });

        }


        // TEXTO E TÍTULO DA APRESENTAÇÃO.

        if (home.title || home.text) {

            const description = $('.hero-desc');


            if (description && $('.hero-image')) {

                description.replaceChildren();


                if (home.title) {

                    const title = document.createElement('strong');

                    title.textContent = home.title;

                    description.appendChild(title);


                    description.appendChild(
                        document.createElement('br')
                    );

                }


                if (home.text) {

                    description.appendChild(
                        document.createTextNode(home.text)
                    );

                }

            }

        }


        // ELEMENTOS COM ATRIBUTOS DINÂMICOS.

        if (home.text) {

            $$('[data-ng-home-text]')

                .forEach(element => {

                    element.textContent = home.text;

                });

        }


        // BOTÃO WHATSAPP.

        if (home.button) {

            alterarTextoBotao(

                $('.hero-content .btn-whatsapp-hero'),

                home.button

            );

        }


        // IMAGEM DA PÁGINA INICIAL.

        if (home.image) {

            $$('[data-ng-home-image]')

                .forEach(image => {

                    image.src = home.image;

                });

        }

    }


    /* =================================================
       10. PÁGINA SOBRE MIM
    ================================================= */

    function aplicarSobre() {

        const about = readData(STORAGE.about, {});


        const fields = {

            'dyn-sobre-sub': 'hero_sub',

            'dyn-sobre-essencia': 'essencia',

            'dyn-sobre-missao': 'missao',

            'dyn-sobre-visao': 'visao',

            'dyn-sobre-valores': 'valores'

        };


        Object.entries(fields).forEach(([id, key]) => {

            const element = document.getElementById(id);


            if (element && about[key]) {

                element.textContent = about[key];

            }

        });


        // TÍTULO.

        if (about.hero_titulo) {

            $$('[data-ng-about-title]')

                .forEach(element => {

                    element.textContent = about.hero_titulo;

                });

        }


        // SUBTÍTULO.

        if (about.hero_sub) {

            $$('[data-ng-about-subtitle]')

                .forEach(element => {

                    element.textContent = about.hero_sub;

                });

        }


        // ESSÊNCIA.

        if (about.essencia) {

            $$('[data-ng-essencia]')

                .forEach(element => {

                    element.textContent = about.essencia;

                });

        }


        // MISSÃO, VISÃO E VALORES.

        ['missao', 'visao', 'valores'].forEach(key => {

            $$(`[data-ng-about-${key}]`)

                .forEach(element => {

                    if (about[key]) {

                        element.textContent = about[key];

                    }

                });

        });

    }


    /* =================================================
       11. CONTACTOS
    ================================================= */

    function aplicarContactos() {

        const config = readData(STORAGE.config, {});


        // WHATSAPP.

        if (config.whatsapp) {

            const phone = String(config.whatsapp)

                .replace(/\D/g, '');


            $$('a[href*="wa.me/"], [data-ng-whatsapp]')

                .forEach(link => {

                    link.href = 'https://wa.me/' + phone;

                });

        }


        // EMAIL.

        if (config.email) {

            $$('a[href^="mailto:"], [data-ng-email]')

                .forEach(link => {

                    link.href = 'mailto:' + config.email;


                    if (link.hasAttribute('data-ng-email')) {

                        link.textContent = config.email;

                    }

                });

        }


        // LOCALIZAÇÕES.

        if (config.loc1) {

            $$('[data-ng-location="1"]')

                .forEach(element => {

                    element.textContent = config.loc1;

                });

        }


        if (config.loc2) {

            $$('[data-ng-location="2"]')

                .forEach(element => {

                    element.textContent = config.loc2;

                });

        }

    }


    /* =================================================
       12. REDES SOCIAIS
    ================================================= */

    function aplicarRedesSociais() {

        const socials = readData(STORAGE.socials, {});


        const selectors = {

            instagram: '.fa-instagram',

            facebook: '.fa-facebook, .fa-facebook-f',

            linkedin: '.fa-linkedin-in, .fa-linkedin',

            youtube: '.fa-youtube, .fa-youtube-play',

            github: '.fa-github',

            tiktok: '.fa-tiktok'

        };


        Object.entries(selectors).forEach(([network, selector]) => {

            $$('.header-social ' + selector)

                .forEach(icon => {

                    const link = icon.closest('a');

                    if (!link) return;


                    if (socials[network]) {

                        link.href = socials[network];

                        link.target = '_blank';

                        link.rel = 'noopener noreferrer';

                    }

                });

        });

    }


    /* =================================================
       13. PORTFÓLIO DINÂMICO
    ================================================= */

    function aplicarPortfolio() {

        const grid = $('.portfolio-grid');

        if (!grid) return;


        // Sem dados guardados: manter o conteúdo do HTML.

        if (!hasStoredData(STORAGE.portfolio)) {

            grid.innerHTML = initialPortfolioMarkup;

            return;

        }


        const projects = readData(STORAGE.portfolio, []);


        if (!Array.isArray(projects)) {

            return;

        }


        grid.replaceChildren();


        if (!projects.length) {

            grid.appendChild(

                createEmptyMessage(
                    'Ainda não existem trabalhos publicados.'
                )

            );

            return;

        }


        projects.forEach(project => {

            if (!project.imagem) return;


            const image = document.createElement('img');

            image.src = project.imagem;

            image.alt =
                project.titulo || 'Trabalho do portfólio';

            image.loading = 'lazy';


            grid.appendChild(image);

        });


        if (!grid.children.length) {

            grid.appendChild(

                createEmptyMessage(
                    'Os trabalhos adicionados ainda não têm imagens.'
                )

            );

        }

    }


    /* =================================================
       14. SERVIÇOS DINÂMICOS
    ================================================= */

    function aplicarServicos() {

        const grids = $$('.services-grid');

        if (!grids.length) return;


        // Sem dados guardados: manter serviços originais.

        if (!hasStoredData(STORAGE.services)) {

            grids.forEach((grid, index) => {

                grid.innerHTML =
                    initialServicesMarkup[index] || '';

            });

            return;

        }


        const services = readData(STORAGE.services, []);

        if (!Array.isArray(services)) return;


        const config = readData(STORAGE.config, {});


        const phone = String(

            config.whatsapp || '2399944660'

        ).replace(/\D/g, '');


        function getServiceIcon(category) {

            const value = createSlug(category);


            if (value.includes('design')) {

                return 'fa-palette';

            }


            if (
                value.includes('video') ||
                value.includes('multimedia')
            ) {

                return 'fa-video';

            }


            if (
                value.includes('web') ||
                value.includes('program')
            ) {

                return 'fa-code';

            }


            if (value.includes('rede')) {

                return 'fa-share-alt';

            }


            if (
                value.includes('excel') ||
                value.includes('planilha')
            ) {

                return 'fa-file-excel';

            }


            if (
                value.includes('document') ||
                value.includes('word')
            ) {

                return 'fa-file-word';

            }


            return 'fa-star';

        }


        grids.forEach(grid => {

            grid.replaceChildren();


            if (!services.length) {

                grid.appendChild(

                    createEmptyMessage(
                        'Ainda não existem serviços publicados.'
                    )

                );

                return;

            }


            services.forEach(service => {

                const card = document.createElement('article');

                card.className = 'service-card';


                const icon = getServiceIcon(service.category);


                card.innerHTML = `

                    <div class="service-img-wrapper">

                        <div class="service-icon"
                            style="position:static;margin:auto;">

                            <i class="fas ${icon}"></i>

                        </div>

                    </div>


                    <div class="service-content">

                        <h3>${escapeHTML(service.title)}</h3>

                        <p>
                            ${escapeHTML(service.description || '')}
                        </p>


                        <a
                            href="https://wa.me/${phone}"
                            class="btn-card"
                            target="_blank"
                            rel="noopener noreferrer">

                            Solicitar Serviço

                            <i class="fas fa-arrow-right"></i>

                        </a>

                    </div>

                `;


                grid.appendChild(card);

            });

        });

    }


    /* =================================================
       15. CATEGORIAS DAS COMPETÊNCIAS
    ================================================= */

    function getSkillCategory(category) {

        const value = createSlug(category);


        // DESIGN.

        if (value.includes('design')) {

            return 'design';

        }


        // DESENVOLVIMENTO WEB.

        if (
            value.includes('web') ||
            value.includes('program')
        ) {

            return 'web';

        }


        // ADMINISTRAÇÃO E FERRAMENTAS.

        if (
            value.includes('admin') ||
            value.includes('document') ||
            value.includes('excel') ||
            value.includes('ferramenta') ||
            value.includes('digital') ||
            value.includes('office')
        ) {

            return 'administracao';

        }


        // MULTIMÉDIA.

        if (
            value.includes('video') ||
            value.includes('multimedia') ||
            value.includes('social')
        ) {

            return 'multimedia';

        }


        // COMPETÊNCIAS PESSOAIS E OUTRAS.
        // Estas aparecem em "Todas".

        return 'todos';

    }


    /* =================================================
       16. ÍCONES DAS COMPETÊNCIAS
    ================================================= */

    function getSkillIcon(category) {

        const value = createSlug(category);


        if (value.includes('design')) {

            return 'fa-palette';

        }


        if (
            value.includes('web') ||
            value.includes('program')
        ) {

            return 'fa-code';

        }


        if (value.includes('excel')) {

            return 'fa-file-excel';

        }


        if (value.includes('document')) {

            return 'fa-file-word';

        }


        if (
            value.includes('admin') ||
            value.includes('ferramenta') ||
            value.includes('digital')
        ) {

            return 'fa-laptop';

        }


        if (value.includes('video')) {

            return 'fa-video';

        }


        if (
            value.includes('multimedia') ||
            value.includes('social')
        ) {

            return 'fa-share-alt';

        }


        return 'fa-star';

    }


    /* =================================================
       17. FILTROS DAS COMPETÊNCIAS
    ================================================= */

    function filtrarCompetencias(selected = 'todos') {

        const cards = $$('.comp-skill-card');


        cards.forEach(card => {

            const category = card.dataset.category || 'todos';


            const hidden =
                selected !== 'todos' &&
                category !== selected;


            card.classList.toggle(
                'is-hidden',
                hidden
            );

        });

    }


    function configurarFiltrosCompetencias() {

        const filterButtons = $$('.comp-filter');


        filterButtons.forEach(button => {

            // onclick evita acumular vários eventos
            // quando os dados são atualizados.

            button.onclick = () => {

                filterButtons.forEach(btn => {

                    btn.classList.remove('active');

                });


                button.classList.add('active');


                filtrarCompetencias(
                    button.dataset.filter || 'todos'
                );

            };

        });


        const activeButton = $('.comp-filter.active');

        filtrarCompetencias(
            activeButton?.dataset.filter || 'todos'
        );

    }


    /* =================================================
       18. COMPETÊNCIAS DINÂMICAS
       Liga os cartões aos exemplos do visualizador.
    ================================================= */

    function aplicarCompetencias() {

        const grid = $('.comp-skills-grid');

        if (!grid) return;


        // Se ainda não existem dados guardados,
        // manter os cartões estáticos do competencias.html.

        if (!hasStoredData(STORAGE.skills)) {

            grid.innerHTML = initialSkillsMarkup;

            configurarFiltrosCompetencias();

            return;

        }


        const skills = readData(STORAGE.skills, []);


        if (!Array.isArray(skills)) {

            configurarFiltrosCompetencias();

            return;

        }


        // Limpar a grelha antes de gerar os novos cartões.

        grid.replaceChildren();


        // Se todas as competências forem eliminadas.

        if (!skills.length) {

            grid.appendChild(

                createEmptyMessage(
                    'Ainda não existem competências publicadas.'
                )

            );

            configurarFiltrosCompetencias();

            return;

        }


        skills.forEach((skill, index) => {

            const level = Math.max(

                0,

                Math.min(
                    100,
                    Number(skill.level) || 0
                )

            );


            const card = document.createElement('article');


            card.className = 'comp-skill-card';


            // IDENTIFICADOR DA COMPETÊNCIA.
            // É este ID que liga a galeria aos trabalhos
            // guardados no painel administrativo.

            card.dataset.skillId = String(

                skill.id || createSlug(skill.title)

            );


            card.dataset.skillTitle = String(

                skill.title || 'Competência'

            );


            card.dataset.category = getSkillCategory(
                skill.category
            );


            const icon = getSkillIcon(
                skill.category
            );


            card.innerHTML = `

                <div class="comp-skill-header">

                    <div class="comp-skill-icon">

                        <i class="fas ${icon}"></i>

                    </div>

                    <span>
                        ${String(index + 1).padStart(2, '0')}
                    </span>

                </div>


                <h3>${escapeHTML(skill.title)}</h3>


                <p>
                    ${escapeHTML(skill.description || '')}
                </p>


                <div class="comp-progress">

                    <div class="comp-progress-info">

                        <span>Nível de domínio</span>

                        <strong>${level}%</strong>

                    </div>


                    <div class="comp-progress-track">

                        <div
                            class="comp-progress-bar"
                            style="width:${level}%">

                        </div>

                    </div>

                </div>


                <div class="comp-skill-action">

                    <span>Ver exemplos de trabalhos</span>

                    <i class="fas fa-arrow-right"></i>

                </div>

            `;


            grid.appendChild(card);

        });


        // Reativar os filtros depois de criar os cartões.

        configurarFiltrosCompetencias();

    }


    /* =================================================
       19. PERGUNTAS FREQUENTES
    ================================================= */

    const faqQuestions = $$('.faq-question');


    faqQuestions.forEach(question => {

        question.addEventListener('click', () => {

            const currentItem = question.parentElement;


            $$('.faq-item').forEach(item => {

                if (item !== currentItem) {

                    item.classList.remove('active');

                }

            });


            currentItem.classList.toggle('active');

        });

    });


    /* =================================================
       20. ATUALIZAR TODO O SITE
    ================================================= */

    function atualizarSite() {

        aplicarMarca();

        aplicarPerfil();

        aplicarInicio();

        aplicarSobre();

        aplicarContactos();

        aplicarRedesSociais();

        aplicarPortfolio();

        aplicarServicos();

        aplicarCompetencias();

    }


    /* =================================================
       21. CARREGAR CONTEÚDOS AO ABRIR A PÁGINA
    ================================================= */

    atualizarSite();


    /* =================================================
       22. SINCRONIZAÇÃO ENTRE SEPARADORES
    ================================================= */

    window.addEventListener('storage', event => {

        // Alterações nos dados do site.

        if (
            event.key === null ||
            Object.values(STORAGE).includes(event.key)
        ) {

            atualizarSite();

        }


        // Alteração do tema.

        if (event.key === 'theme') {

            aplicarTema(event.newValue || 'dark');

        }

    });


    /* =================================================
       23. CONFIRMAÇÃO
    ================================================= */

    console.log(
        'NG Studio — Sistema global carregado com sucesso.'
    );

});
