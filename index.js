// Toggle between Login and Register forms
const container = document.getElementById('container');
const toggleBtn = document.getElementById('toggleBtn');
const loginForm = document.getElementById('loginForm');
const registerForm = document.getElementById('registerForm');
const overlayTitle = document.getElementById('overlayTitle');
const overlayText = document.getElementById('overlayText');

let isLogin = true;

toggleBtn.addEventListener('click', () => {
  isLogin = !isLogin;
  container.classList.toggle('active');
  
  if (isLogin) {
    // Show Login Form
    setTimeout(() => {
      loginForm.style.display = 'block';
      registerForm.style.display = 'none';
    }, 300);
    overlayTitle.textContent = 'Welcome Back!';
    overlayText.textContent = 'To keep connected with us please login with your personal info';
    toggleBtn.textContent = 'Register';
  } else {
    // Show Register Form
    setTimeout(() => {
      loginForm.style.display = 'none';
      registerForm.style.display = 'block';
    }, 300);
    overlayTitle.textContent = 'Hello, Friend!';
    overlayText.textContent = 'Enter your personal details and start your journey with us';
    toggleBtn.textContent = 'Login';
  }
});

// ========== LOGIN HANDLER ==========
loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  
  const formData = new FormData(loginForm);
  const email = formData.get('email');
  const password = formData.get('password');
  
  try {
    const response = await fetch('http://localhost:5500/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ email, password })
    });
    
    const data = await response.json();
    
    if (!response.ok) {
      throw new Error(data.message || 'Login failed');
    }
    
    // Store token
    sessionStorage.setItem('authToken', data.token);
    
    // Fetch user profile - FIXED PORT TO 5500
    const userResponse = await fetch('http://localhost:5500/user-profile', {
      headers: { 
        'Authorization': `Bearer ${data.token}`,
        'Content-Type': 'application/json'
      }
    });
    
    if (userResponse.ok) {
      const userData = await userResponse.json();
      sessionStorage.setItem('userData', JSON.stringify(userData));
      
      alert(`Welcome back, ${userData.fullname}!`);
      window.location.href = 'landing.html';
    } else {
      throw new Error('Failed to fetch user profile');
    }
    
  } catch (error) {
    console.error('Login error:', error);
    alert(error.message || 'Login failed. Please check your credentials.');
  }
});

// ========== REGISTER HANDLER ==========
registerForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  
  const formData = new FormData(registerForm);
  const fullname = formData.get('fullname');
  const email = formData.get('email');
  const password = formData.get('password');
  
  // Basic validation
  if (!fullname || !email || !password) {
    alert('All fields are required');
    return;
  }
  
  if (password.length < 6) {
    alert('Password must be at least 6 characters long');
    return;
  }
  
  try {
    const response = await fetch('http://localhost:5500/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fullname, email, password })
    });
    
    const data = await response.json();
    
    if (!response.ok) {
      throw new Error(data.message || 'Registration failed');
    }
    
    alert('Registration successful! Please login.');
    
    // Switch to login form
    registerForm.reset();
    isLogin = true;
    loginForm.style.display = 'block';
    registerForm.style.display = 'none';
    overlayTitle.textContent = 'Welcome Back!';
    overlayText.textContent = 'To keep connected with us please login with your personal info';
    toggleBtn.textContent = 'Register';
    
  } catch (error) {
    console.error('Registration error:', error);
    alert(error.message || 'Registration failed. Please try again.');
  }
});