document.addEventListener('DOMContentLoaded', () => {
    // 1. Vai buscar os dados ao localStorage
    const dadosSobre = JSON.parse(localStorage.getItem('sobre_simulado')) || {
        hero_titulo: "Criatividade, Técnica e Dedicação em Cada Projeto",
        hero_sub: "Olá! Sou o Pacheco Gonçalves, criador digital e freelancer apaixonado por transformar ideias em soluções visuais e tecnológicas de alto impacto.",
        essencia: "Pacheco Gonçalves, criador do NG Studio, combina criatividade, tecnologia e atenção ao detalhe para entregar soluções de alto impacto.",
        missao: "Ajudar pessoas e empresas a comunicar melhor através de soluções digitais de excelência.",
        visao: "Ser uma referência criativa e tecnológica, reconhecida pela qualidade e inovação.",
        valores: "Compromisso, criatividade, qualidade e respeito em cada projeto."
    };

    // 2. Preencher o Título com Realce Dourado
    if(document.getElementById('dyn-sobre-titulo')) {
        let titulo = dadosSobre.hero_titulo;
        let palavras = titulo.split(' ');
        
        // Se o título tiver mais de 3 palavras, as últimas 3 ficam douradas (ex: "em Cada Projeto")
        if (palavras.length > 3) {
            let ultimas = palavras.splice(-3).join(' ');
            document.getElementById('dyn-sobre-titulo').innerHTML = `${palavras.join(' ')} <span>${ultimas}</span>`;
        } else {
            document.getElementById('dyn-sobre-titulo').innerText = titulo;
        }
    }
    
    // 3. Preencher os restantes textos
    if(document.getElementById('dyn-sobre-sub')) document.getElementById('dyn-sobre-sub').innerText = dadosSobre.hero_sub;
    if(document.getElementById('dyn-sobre-essencia')) document.getElementById('dyn-sobre-essencia').innerText = dadosSobre.essencia;
    if(document.getElementById('dyn-sobre-missao')) document.getElementById('dyn-sobre-missao').innerText = dadosSobre.missao;
    if(document.getElementById('dyn-sobre-visao')) document.getElementById('dyn-sobre-visao').innerText = dadosSobre.visao;
    if(document.getElementById('dyn-sobre-valores')) document.getElementById('dyn-sobre-valores').innerText = dadosSobre.valores;
});