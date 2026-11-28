document.addEventListener('DOMContentLoaded', async () => {
    // 1. Proteção: Se o Supabase não estiver carregado, para a execução
    if (typeof supabaseClient === 'undefined' || !supabaseClient) {
        console.warn('Supabase não inicializado. A configuração dinâmica não será aplicada.');
        return;
    }

    try {
        // 2. Vai buscar as configurações ao Supabase
        const { data, error } = await supabaseClient
            .from('configuracoes')
            .select('*')
            .eq('id', 1)
            .single();

        if (error) {
            console.error('Erro ao carregar configurações:', error);
            return;
        }

        if (data) {
            // --- ATUALIZAR WHATSAPP ---
            if (data.whatsapp) {
                // Limpa o número (remove espaços, +, traços) para o link funcionar perfeitamente
                const numeroLimpo = data.whatsapp.replace(/\D/g, '');
                const linkWhatsApp = `https://wa.me/${numeroLimpo}`;

                // Atualiza todos os botões/links do WhatsApp
                document.querySelectorAll('.dynamic-whatsapp').forEach(link => {
                    link.href = linkWhatsApp;
                });

                // Atualiza o texto visível do número (ex: na página de contacto)
                document.querySelectorAll('.dynamic-whatsapp-text').forEach(span => {
                    span.textContent = data.whatsapp; // Mostra o número com os espaços que o senhor digitou
                });
            }

            // --- ATUALIZAR E-MAIL ---
            if (data.email) {
                const linkEmail = `mailto:${data.email}`;

                // Atualiza os links de e-mail
                document.querySelectorAll('.dynamic-email').forEach(link => {
                    link.href = linkEmail;
                });

                // Atualiza o texto visível do e-mail
                document.querySelectorAll('.dynamic-email-text').forEach(span => {
                    span.textContent = data.email;
                });
            }

            // --- ATUALIZAR REDES SOCIAIS ---
            // Procura os ícones no cabeçalho/rodapé (ordem: LinkedIn, YouTube, GitHub)
            const socialLinks = document.querySelectorAll('.dynamic-social');
            if (socialLinks.length >= 3) {
                if (data.linkedin) socialLinks[0].href = data.linkedin;
                if (data.youtube) socialLinks[1].href = data.youtube;
                if (data.github) socialLinks[2].href = data.github;
            }
        }
    } catch (err) {
        console.error('Erro inesperado ao aplicar configurações:', err);
    }
});