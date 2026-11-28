document.addEventListener('DOMContentLoaded', () => {
    const container = document.getElementById('lista-contactos-dinamica');
    
    // 1. RENDERIZAR CONTACTOS DINÂMICOS (Incluindo as duas moradas)
    if (container) {
        const config = JSON.parse(localStorage.getItem('config_simulada')) || {
            whatsapp: '2399944660',
            email: 'goncalvesneto59@gmail.com',
            loc1: 'São Tomé e Príncipe',
            loc2: 'Luanda, Angola'
        };

        // Limpa os dados antigos e insere os novos com os ícones elegantes
        container.innerHTML = `
            <div class="info-item">
                <i class="fab fa-whatsapp"></i>
                <div>
                    <h4>WhatsApp</h4>
                    <a href="https://wa.me/${config.whatsapp.replace(/\D/g, '')}" target="_blank">+${config.whatsapp}</a>
                </div>
            </div>

            <div class="info-item">
                <i class="fas fa-envelope"></i>
                <div>
                    <h4>E-mail</h4>
                    <a href="mailto:${config.email}">${config.email}</a>
                </div>
            </div>

            <div class="info-item">
                <i class="fas fa-map-marker-alt"></i>
                <div>
                    <h4>Localização 1</h4>
                    <p>${config.loc1}</p>
                </div>
            </div>

            <div class="info-item">
                <i class="fas fa-map-marker-alt"></i>
                <div>
                    <h4>Localização 2</h4>
                    <p>${config.loc2}</p>
                </div>
            </div>
        `;
    }

    // 2. LÓGICA DO FORMULÁRIO (POP-UP DE SUCESSO)
    const form = document.getElementById('form-contacto');
    const modal = document.getElementById('custom-modal');
    const btnClose = document.getElementById('modal-close');

    if (form) {
        form.addEventListener('submit', (e) => {
            e.preventDefault(); // Impede o recarregamento da página
            
            const btn = document.getElementById('btn-enviar');
            const textoOriginal = btn.innerHTML;

            // Efeito de carregamento no botão
            btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> A enviar...';
            btn.disabled = true;
            
            // Simulação de envio (1 segundo de espera)
            setTimeout(() => {
                if (modal) modal.classList.add('active');
                form.reset();
                btn.innerHTML = textoOriginal;
                btn.disabled = false;
            }, 1000);
        });
    }

    // Fechar o pop-up
    if (btnClose) {
        btnClose.addEventListener('click', () => {
            if (modal) modal.classList.remove('active');
        });
    }
});