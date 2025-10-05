// Get video preview
const videoPreview = document.getElementById('videoPreview');
const inputCode = document.getElementById('inputCode');
const joinBtn = document.getElementById('joinBtn');
const errorMsg = document.getElementById('errorMsg');

// Start camera preview
async function startCamera() {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
    videoPreview.srcObject = stream;
  } catch (err) {
    console.error('Camera access denied:', err);
    errorMsg.textContent = 'Camera access denied. You can still join without video.';
  }
}

// Check if code is in URL (from shareable link)
function checkURLForCode() {
  const urlParams = new URLSearchParams(window.location.search);
  const code = urlParams.get('code');
  
  if (code) {
    inputCode.value = code.toUpperCase();
    // Optionally show a message
    errorMsg.style.color = '#4CAF50';
    errorMsg.textContent = '✓ Conference code detected! Click Join to enter.';
  }
}

// Validate meeting code
function validateCode(code) {
  // Basic validation: code should be 4-12 characters, alphanumeric
  const codeRegex = /^[A-Z0-9]{4,12}$/;
  return codeRegex.test(code);
}

// Join meeting
async function joinMeeting() {
  const code = inputCode.value.trim().toUpperCase();
  
  // Clear previous errors
  errorMsg.textContent = '';
  errorMsg.style.color = '#f44336';
  
  // Validate code
  if (!code) {
    errorMsg.textContent = 'Please enter a meeting code';
    inputCode.focus();
    return;
  }
  
  if (!validateCode(code)) {
    errorMsg.textContent = 'Invalid meeting code format';
    inputCode.focus();
    return;
  }
  
  // Show loading state
  joinBtn.disabled = true;
  joinBtn.textContent = 'Joining...';
  
  try {
    // Optional: Verify code with backend
    const response = await fetch('http://localhost:3000/verify-conference', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code })
    });
    
    if (!response.ok) {
      throw new Error('Invalid conference code');
    }
    
    const data = await response.json();
    
    // Store conference info
    sessionStorage.setItem('conferenceCode', code);
    if (data.conference && data.conference.title) {
      sessionStorage.setItem('conferenceTitle', data.conference.title);
    }
    
    // Stop camera before redirecting
    if (videoPreview.srcObject) {
      videoPreview.srcObject.getTracks().forEach(track => track.stop());
    }
    
    // Redirect to conference room
    window.location.href = `conference.html?code=${code}`;
    
  } catch (error) {
    console.error('Join error:', error);
    errorMsg.textContent = error.message || 'Failed to join meeting. Please check the code.';
    joinBtn.disabled = false;
    joinBtn.textContent = 'Join';
  }
}

// Event listeners
joinBtn.addEventListener('click', joinMeeting);

inputCode.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') {
    joinMeeting();
  }
});

// Auto-uppercase input
inputCode.addEventListener('input', (e) => {
  e.target.value = e.target.value.toUpperCase();
  // Clear error when typing
  if (errorMsg.textContent && errorMsg.style.color !== 'rgb(76, 175, 80)') {
    errorMsg.textContent = '';
  }
});

// Initialize on page load
window.addEventListener('load', () => {
  startCamera();
  checkURLForCode();
});