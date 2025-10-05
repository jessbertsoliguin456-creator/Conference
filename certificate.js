// Check if user is logged in and completed the meeting
function checkUserEligibility() {
  // Get user data from sessionStorage (set during login)
  const userData = sessionStorage.getItem('userData');
  const conferenceCompleted = sessionStorage.getItem('conferenceCompleted');
  const meetingDuration = sessionStorage.getItem('meetingDuration');
  
  if (!userData) {
    alert('You must be logged in to access certificates.');
    window.location.href = 'login.html';
    return false;
  }
  
  const user = JSON.parse(userData);
  
  // Check if user stayed until the host officially ended the meeting
  if (conferenceCompleted !== 'true') {
    alert('Certificate unavailable. You must stay until the host officially ends the meeting to receive a certificate. If you left early, you are not eligible.');
    window.location.href = 'landing.html';
    return false;
  }
  
  return user;
}

// Populate certificate with user data
function populateCertificate() {
  const user = checkUserEligibility();
  if (!user) return;
  
  // Set user's full name
  document.getElementById('certName').textContent = user.fullname || 'Participant';
  
  // Set conference title from session
  const conferenceTitle = sessionStorage.getItem('conferenceTitle') || 
    'DHVSU Virtual Conference 2025: Innovations in Education and Technology';
  document.getElementById('conferenceTitle').textContent = conferenceTitle;
  
  // Set meeting duration
  const meetingDuration = sessionStorage.getItem('meetingDuration') || '0';
  const hours = Math.floor(parseInt(meetingDuration) / 60);
  const mins = parseInt(meetingDuration) % 60;
  let durationText = '';
  if (hours > 0) {
    durationText = `${hours} hour${hours > 1 ? 's' : ''} ${mins} minute${mins !== 1 ? 's' : ''}`;
  } else {
    durationText = `${mins} minute${mins !== 1 ? 's' : ''}`;
  }
  
  // Set current date
  const today = new Date();
  const formattedDate = today.toLocaleDateString('en-US', { 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric' 
  });
  document.getElementById('certDate').textContent = formattedDate;
  
  // Optionally add duration to certificate
  const durationElement = document.getElementById('certDuration');
  if (durationElement) {
    durationElement.textContent = `Duration: ${durationText}`;
  }
}

// Helper function to create clean filename from user's name
function createCertificateFilename(userName) {
  const cleanName = userName
    .trim()
    .split(/\s+/)
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join('_');
  
  const timestamp = new Date().toISOString().split('T')[0];
  
  return `DHVCON_Certificate_${cleanName}_${timestamp}.png`;
}

// Download certificate as image
document.getElementById('downloadBtn').addEventListener('click', async function() {
  const certificate = document.getElementById('certificate');
  const button = this;
  
  // Get user's name from the certificate
  const userData = sessionStorage.getItem('userData');
  const user = userData ? JSON.parse(userData) : null;
  const userName = user?.fullname || document.getElementById('certName').textContent || 'Participant';
  
  // Hide button during capture
  button.style.display = 'none';
  
  try {
    const canvas = await html2canvas(certificate, {
      scale: 2,
      backgroundColor: '#ffffff',
      logging: false,
      useCORS: true
    });
    
    // Convert to image and download
    const link = document.createElement('a');
    link.download = createCertificateFilename(userName);
    link.href = canvas.toDataURL('image/png');
    link.click();
    
    // Show success message
    alert(`Certificate downloaded successfully as:\n${link.download}`);
    
  } catch (error) {
    console.error('Download failed:', error);
    alert('Failed to download certificate. Please try again.');
  } finally {
    // Show button again
    button.style.display = 'block';
  }
});

// Initialize certificate on page load
window.addEventListener('load', populateCertificate);