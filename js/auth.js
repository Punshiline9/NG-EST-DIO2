document.addEventListener('DOMContentLoaded', async () => {
    
    // ==========================================
    // 1. LÓGICA DO OLHO DA PASSWORD (VER/OCULTAR)
    // ==========================================
    const togglePassword = document.getElementById('toggle-password');
    const passwordInput = document.getElementById('password');

    if (togglePassword && passwordInput) {
        togglePassword.addEventListener('click', function() {
            // Alternar entre "password" (escondido) e "text" (visível)
            const type = passwordInput.getAttribute('type') === 'password' ? 'text' : 'password';
            passwordInput.setAttribute('type', type);
            
            // Alternar o ícone (olho aberto / olho riscado)
            this.classList.toggle('fa-eye');
            this.classList.toggle('fa-eye-slash');
        });
    }

    // ==========================================
    // 2. LÓGICA DO POP-UP ELEGANTE (MODAL)
    // ==========================================
    const modal = document.getElementById('custom-modal');
    const modalTitle = document.getElementById('modal-title');
    const modalMessage = document.getElementById('modal-message');
    const modalClose = document.getElementById('modal-close');
    const modalCard = document.querySelector('.modal-card');
    const modalIcon = document.getElementById('modal-icon');

    function mostrarPopUp(titulo, mensagem, isErro = true) {
        if (!modal) return alert(mensagem); // Se o HTML falhar, usa o alert normal

        modalTitle.textContent = titulo;
        modalMessage.textContent = mensagem;
        
        // Configurar visual de erro (vermelho) ou sucesso (verde)
        if (isErro) {
            modalCard.classList.remove('success');
            modalIcon.innerHTML = '<i class="fas fa-times"></i>';
        } else {
            modalCard.classList.add('success');
            modalIcon.innerHTML = '<i class="fas fa-check"></i>';
        }

        // Mostrar o modal
        modal.classList.add('active');
    }

    // Fechar o modal ao clicar no botão "Entendido"
    if (modalClose) {
        modalClose.addEventListener('click', () => {
            modal.classList.remove('active');
        });
    }

    // ==========================================
    // 3. LÓGICA DO FORMULÁRIO DE LOGIN (SIMULAÇÃO)
    // ==========================================
    const loginForm = document.getElementById('login-form');

    if (loginForm) {
        loginForm.addEventListener('submit', (e) => {
            e.preventDefault(); // Impede o recarregamento da página
            
            const email = document.getElementById('email').value;
            const password = document.getElementById('password').value;
            const btnLogin = document.querySelector('.btn-login');

            // Mudar o botão para indicar que está a carregar
            btnLogin.textContent = 'A entrar...';
            btnLogin.disabled = true;

            // Simular um pequeno atraso (como se estivesse a ligar ao servidor)
            setTimeout(() => {
                // Verificação simples para simular erro ou sucesso
                if (password.length < 4) {
                    mostrarPopUp("Falha no Login", "A palavra-passe deve ter pelo menos 4 caracteres.", true);
                    btnLogin.textContent = 'Entrar no Painel';
                    btnLogin.disabled = false;
                } else {
                    // LOGIN COM SUCESSO (SIMULADO)
                    mostrarPopUp("Sucesso!", "A entrar no seu painel...", false);
                    
                    // Guardar a sessão no navegador
                    localStorage.setItem('adminLoggedIn', 'true');
                    
                    // Redirecionar após 1 segundo para o utilizador ver o pop-up
                    setTimeout(() => {
                        window.location.href = 'admin.html';
                    }, 1000);
                }
            }, 800); // 800 milissegundos de atraso
        });
    }

    // ==========================================
    // 4. PROTEÇÃO DO PAINEL ADMIN E LOGOUT
    // ==========================================
    // Se o utilizador estiver na página admin.html
    if (window.location.pathname.includes('admin.html')) {
        
        // Verificar se está logado
        if (localStorage.getItem('adminLoggedIn') !== 'true') {
            // Se não estiver, expulsa para o login
            window.location.href = 'login.html';
            return;
        }

        // Configurar o botão de Terminar Sessão (Logout)
        const btnLogout = document.getElementById('btn-logout');
        if (btnLogout) {
            btnLogout.addEventListener('click', () => {
                localStorage.removeItem('adminLoggedIn');
                window.location.href = 'login.html';
            });
        }
    }
});