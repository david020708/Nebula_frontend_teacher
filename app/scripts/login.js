class LoginManager {
  constructor() {
    this.form = document.getElementById('loginForm');
    this.usernameInput = document.getElementById('username');
    this.passwordInput = document.getElementById('password');
    this.loginButton = this.form.querySelector('.login-button');

    this.init();
  }

  init() {
    this.form.addEventListener('submit', this.handleLogin.bind(this));
    this.addInputValidation();
    this.addKeyboardShortcuts();
  }

  async handleLogin(event) {
    event.preventDefault();

    const username = this.usernameInput.value.trim();
    const password = this.passwordInput.value.trim();

    if (!username || !password) {
      this.showError('请输入用户名和密码');
      return;
    }

    this.setLoading(true);

    try {
      const authResult = await this.authenticateUser(username, password);

      if (!authResult.success) {
        this.showError(authResult.message || '用户名或密码错误');
        return;
      }

      this.storeUserSession(username, authResult.token);
      this.showSuccess('登陆成功！正在跳转...');

      setTimeout(() => {
        this.redirectToMainApp();
      }, 800);
    } catch (error) {
      console.error('Login failed:', error);
      this.showError(error.message || '登陆失败，请稍后重试');
    } finally {
      this.setLoading(false);
    }
  }

  async authenticateUser(username, password) {
    if (!username || username.length < 3) {
      return {
        success: false,
        message: '用户名至少需要3个字符'
      };
    }

    if (!password || password.length < 6) {
      return {
        success: false,
        message: '密码至少需要6个字符'
      };
    }

    if (typeof request === 'undefined') {
      throw new Error('Request API not available');
    }

    let response = null;

    try {
      response = await request.post('/api/auth/login', {
        username,
        password
      });
    } catch (error) {
      if (error && error.status === 404) {
        response = await request.post('/nodejs/api/auth/login', {
          username,
          password
        });
      } else {
        throw error;
      }
    }

    if (!response || !response.success) {
      return {
        success: false,
        message: response?.message || '用户名或密码错误'
      };
    }

    const token =
      response.teacher?.sessionToken ||
      response.token ||
      null;

    return {
      success: true,
      message: response.message || '登录成功',
      token
    };
  }

  getApiBaseUrl() {
    try {
      if (typeof localStorage !== 'undefined') {
        const stored = localStorage.getItem('apiBaseUrl');
        if (stored && stored.trim()) {
          return stored.trim();
        }
      }
    } catch (error) {
      console.warn('Failed to read apiBaseUrl from localStorage:', error);
    }

    if (typeof request !== 'undefined' && request.instance?.defaults?.baseURL) {
      return request.instance.defaults.baseURL;
    }

    return 'https://jcososnvyogo.sealosbja.site';
  }

  storeUserSession(username, token) {
    const sessionData = {
      username,
      loginTime: new Date().toISOString(),
      isAuthenticated: true,
      token: token || null,
      apiBaseUrl: this.getApiBaseUrl()
    };

    localStorage.setItem('nebulaSession', JSON.stringify(sessionData));

    if (token) {
      localStorage.setItem('authToken', token);
    } else {
      localStorage.removeItem('authToken');
    }
  }

  async redirectToMainApp() {
    await this.requestMicrophonePermission();

    if (window.electronAPI) {
      window.electronAPI.navigateToDashboard();
    } else {
      window.location.href = 'dashboard.html';
    }
  }

  async requestMicrophonePermission() {
    try {
      console.log('Microphone permission will be requested when recording starts');
    } catch (error) {
      console.warn('Permission preparation failed:', error);
    }
  }

  setLoading(isLoading) {
    if (isLoading) {
      this.loginButton.classList.add('loading');
      this.loginButton.textContent = '';
      this.loginButton.disabled = true;
    } else {
      this.loginButton.classList.remove('loading');
      this.loginButton.textContent = '登陆';
      this.loginButton.disabled = false;
    }
  }

  showError(message) {
    this.showMessage(message, 'error');
  }

  showSuccess(message) {
    this.showMessage(message, 'success');
  }

  showMessage(message, type) {
    const existingMessages = this.form.querySelectorAll('.error-message, .success-message');
    existingMessages.forEach((msg) => msg.remove());

    const messageElement = document.createElement('div');
    messageElement.className = `${type}-message`;
    messageElement.textContent = message;
    messageElement.style.display = 'block';

    const firstInputGroup = this.form.querySelector('.input-group');
    this.form.insertBefore(messageElement, firstInputGroup);

    if (type === 'error') {
      setTimeout(() => {
        if (messageElement.parentNode) {
          messageElement.remove();
        }
      }, 5000);
    }
  }

  addInputValidation() {
    this.usernameInput.addEventListener('blur', () => {
      this.usernameInput.style.borderColor = this.usernameInput.value.trim().length < 3 ? '#e74c3c' : '';
    });

    this.passwordInput.addEventListener('blur', () => {
      this.passwordInput.style.borderColor = this.passwordInput.value.trim().length < 6 ? '#e74c3c' : '';
    });

    [this.usernameInput, this.passwordInput].forEach((input) => {
      input.addEventListener('input', () => {
        input.style.borderColor = '';
        const errorMessages = this.form.querySelectorAll('.error-message');
        errorMessages.forEach((msg) => msg.remove());
      });
    });
  }

  addKeyboardShortcuts() {
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' && !this.loginButton.disabled) {
        this.form.dispatchEvent(new Event('submit'));
      }
    });
  }
}

function clearExistingSession() {
  localStorage.removeItem('nebulaSession');
  localStorage.removeItem('authToken');
}

document.addEventListener('DOMContentLoaded', () => {
  clearExistingSession();
  new LoginManager();
});

document.addEventListener('DOMContentLoaded', () => {
  const loginForm = document.querySelector('.login-form');
  let animationId;

  function floatAnimation() {
    const time = Date.now() * 0.001;
    const yOffset = Math.sin(time) * 3;
    loginForm.style.transform = `translateY(${yOffset}px)`;
    animationId = requestAnimationFrame(floatAnimation);
  }

  floatAnimation();

  const inputs = document.querySelectorAll('input');
  inputs.forEach((input) => {
    input.addEventListener('focus', () => {
      if (animationId) {
        cancelAnimationFrame(animationId);
        loginForm.style.transform = 'translateY(0px)';
      }
    });

    input.addEventListener('blur', () => {
      if (!document.querySelector('input:focus')) {
        floatAnimation();
      }
    });
  });
});
