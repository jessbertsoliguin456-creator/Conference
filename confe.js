let micOn = true;
let cameraOn = true;
let isSharing = false;
let screenStream = null;

// Dynamic participants list - starts empty, can add unlimited participants
const participants = [];
const videoGrid = document.getElementById("videoGrid");

// Add initial participant (current user)
function initializeUser() {
  const userData = JSON.parse(sessionStorage.getItem('userData') || '{}');
  const userName = userData.fullname || 'You';
  
  participants.push({
    name: userName,
    mic: true,
    cam: true,
    isCurrentUser: true
  });
  
  renderUsers();
  renderParticipants();
}

function renderUsers() {
  videoGrid.innerHTML = "";
  participants.forEach(user => {
    const initials = user.name.split(' ').map(n => n[0]).join('').toUpperCase();
    const box = document.createElement("div");
    box.className = "video-box";
    box.innerHTML = `
      <div class="avatar">${initials}</div>
      <div>${user.name}${user.isCurrentUser ? ' (You)' : ''}</div>
    `;
    videoGrid.appendChild(box);
  });
}

// Simulate new participants joining (in real app, this would come from server)
function addParticipant(name) {
  participants.push({
    name: name,
    mic: true,
    cam: true,
    isCurrentUser: false
  });
  renderUsers();
  renderParticipants();
  
  // Show notification
  showNotification(`${name} joined the meeting`);
}

// Show notification when someone joins
function showNotification(message) {
  const notification = document.createElement('div');
  notification.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    background: #4CAF50;
    color: white;
    padding: 15px 20px;
    border-radius: 8px;
    box-shadow: 0 4px 12px rgba(0,0,0,0.2);
    z-index: 10000;
    animation: slideIn 0.3s ease-out;
  `;
  notification.textContent = message;
  document.body.appendChild(notification);
  
  setTimeout(() => {
    notification.style.animation = 'slideOut 0.3s ease-out';
    setTimeout(() => notification.remove(), 300);
  }, 3000);
}

function toggleMic() {
  micOn = !micOn;
  document.getElementById("micBtn").innerText = micOn ? "🎤 Mic On" : "🔇 Mic Off";
  
  // Update current user's mic status
  const currentUser = participants.find(p => p.isCurrentUser);
  if (currentUser) {
    currentUser.mic = micOn;
    renderParticipants();
  }
}

function toggleCamera() {
  cameraOn = !cameraOn;
  document.getElementById("camBtn").innerText = cameraOn ? "🎥 Cam On" : "🚫 Cam Off";
  
  // Update current user's camera status
  const currentUser = participants.find(p => p.isCurrentUser);
  if (currentUser) {
    currentUser.cam = cameraOn;
    renderParticipants();
  }
}

let startTime = Date.now();

// Unlimited time display - shows hours if needed
function updateDuration() {
  const now = Date.now();
  const elapsed = new Date(now - startTime);
  const hours = Math.floor(elapsed / 3600000);
  const mins = elapsed.getUTCMinutes().toString().padStart(2, '0');
  const secs = elapsed.getUTCSeconds().toString().padStart(2, '0');
  
  let timeDisplay = '';
  if (hours > 0) {
    timeDisplay = `⏱ ${hours}:${mins}:${secs}`;
  } else {
    timeDisplay = `⏱ ${mins}:${secs}`;
  }
  
  document.getElementById("duration").textContent = timeDisplay;
}

setInterval(updateDuration, 1000);

async function shareScreen() {
  const video = document.getElementById("screenVideo");
  if (!isSharing) {
    try {
      screenStream = await navigator.mediaDevices.getDisplayMedia({ video: true });
      video.srcObject = screenStream;
      video.style.display = "block";
      isSharing = true;
      screenStream.getTracks()[0].onended = stopScreenShare;
    } catch {
      alert("Screen sharing cancelled or failed.");
    }
  } else {
    stopScreenShare();
  }
}

function stopScreenShare() {
  const video = document.getElementById("screenVideo");
  if (screenStream) screenStream.getTracks().forEach(t => t.stop());
  video.srcObject = null;
  video.style.display = "none";
  isSharing = false;
}

function toggleFullscreen() {
  const video = document.getElementById("screenVideo");
  if (video.requestFullscreen) video.requestFullscreen();
}

function toggleChat() {
  document.getElementById("chatBox").classList.toggle("open");
}

function toggleNotes() {
  document.getElementById("notesBox").classList.toggle("open");
}

function downloadNotes() {
  const text = document.getElementById("notesArea").value;
  const blob = new Blob([text], { type: "text/plain" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "meeting_notes.txt";
  a.click();
  URL.revokeObjectURL(url);
}

function clearChat() {
  if (confirm("Clear all chat messages?")) {
    document.getElementById("chatMessages").innerHTML = "";
  }
}

function raiseHand() {
  const currentUser = participants.find(p => p.isCurrentUser);
  const name = currentUser ? currentUser.name : "You";
  const msg = `${name} raised their hand ✋`;
  const messageEl = document.createElement("div");
  messageEl.className = "chat-message";
  messageEl.textContent = msg;
  document.getElementById("chatMessages").appendChild(messageEl);
}

// Calculate current meeting duration in minutes
function getMeetingDuration() {
  const now = Date.now();
  const durationMs = now - startTime;
  return Math.floor(durationMs / 60000); // Convert to minutes
}

// Save meeting participation data
function saveMeetingData(durationMinutes, isCompleted = false) {
  sessionStorage.setItem('meetingDuration', durationMinutes.toString());
  sessionStorage.setItem('meetingJoinedAt', startTime.toString());
  sessionStorage.setItem('meetingLeftAt', Date.now().toString());
  
  // Only mark as completed if meeting officially ended
  if (isCompleted) {
    sessionStorage.setItem('conferenceCompleted', 'true');
  } else {
    sessionStorage.setItem('conferenceCompleted', 'false');
  }
}

// Leave meeting function - EARLY EXIT (no certificate)
function leaveMeeting() {
  const durationMinutes = getMeetingDuration();
  
  if (confirm("Are you sure you want to leave the meeting? You will not receive a certificate if you leave before the meeting officially ends.")) {
    // Save meeting data - mark as NOT completed
    saveMeetingData(durationMinutes, false);
    
    alert(`You left the meeting early (${durationMinutes} minute(s)). No certificate will be issued. You must stay until the host ends the meeting to receive a certificate.`);
    window.location.href = 'landing.html';
  }
}

// Host ends meeting for everyone
function endMeeting() {
  const userData = JSON.parse(sessionStorage.getItem('userData') || '{}');
  const conferenceData = JSON.parse(sessionStorage.getItem('currentConference') || '{}');
  
  // Check if user is the host
  if (userData.id && conferenceData.hostId && userData.id === conferenceData.hostId) {
    if (confirm("End meeting for all participants?")) {
      const durationMinutes = getMeetingDuration();
      
      // Save data for host - MARK AS COMPLETED
      saveMeetingData(durationMinutes, true);
      
      // Mark meeting as officially ended
      sessionStorage.setItem('meetingEnded', 'true');
      sessionStorage.setItem('meetingEndedAt', Date.now().toString());
      sessionStorage.setItem('meetingOfficiallyCompleted', 'true');
      
      // Send end meeting signal to server (if implemented)
      endMeetingOnServer(conferenceData.code);
      
      alert(`Meeting ended successfully! Duration: ${durationMinutes} minutes. All participants can now download their certificates.`);
      
      // Offer certificate to host
      if (confirm('Would you like to download your certificate now?')) {
        window.location.href = 'certificate.html';
      } else {
        window.location.href = 'landing.html';
      }
    }
  } else {
    alert("Only the host can end the meeting for everyone.");
  }
}

// Function to notify server that meeting ended
async function endMeetingOnServer(conferenceCode) {
  try {
    await fetch('http://localhost:5500/end-conference', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        code: conferenceCode,
        endedAt: new Date().toISOString()
      })
    });
  } catch (error) {
    console.error('Failed to notify server:', error);
  }
}

// Check if meeting was ended by host
function checkMeetingStatus() {
  const meetingEnded = sessionStorage.getItem('meetingEnded');
  const meetingOfficiallyCompleted = sessionStorage.getItem('meetingOfficiallyCompleted');
  
  if (meetingEnded === 'true' && meetingOfficiallyCompleted === 'true') {
    const durationMinutes = getMeetingDuration();
    
    // Mark participant as completed since they were present when host ended it
    saveMeetingData(durationMinutes, true);
    
    alert('The host has ended the meeting. You can now download your certificate!');
    
    if (confirm('Would you like to download your certificate now?')) {
      window.location.href = 'certificate.html';
    } else {
      window.location.href = 'landing.html';
    }
  }
}

// Auto-save meeting progress every minute
setInterval(() => {
  const durationMinutes = getMeetingDuration();
  sessionStorage.setItem('currentMeetingDuration', durationMinutes.toString());
}, 60000);

// Handle browser/tab close - NO CERTIFICATE if they close early
window.addEventListener('beforeunload', (e) => {
  const durationMinutes = getMeetingDuration();
  const meetingOfficiallyCompleted = sessionStorage.getItem('meetingOfficiallyCompleted');
  
  // Only mark as completed if meeting officially ended
  if (meetingOfficiallyCompleted === 'true') {
    saveMeetingData(durationMinutes, true);
  } else {
    saveMeetingData(durationMinutes, false);
    // Show warning
    e.preventDefault();
    e.returnValue = 'If you leave now, you will not receive a certificate. Stay until the host ends the meeting.';
    return e.returnValue;
  }
});

// Handle page visibility (user switches tabs)
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) {
    checkMeetingStatus();
  }
});

function toggleParticipants() {
  document.getElementById("participantsBox").classList.toggle("open");
}

function muteAll() {
  alert("All participants have been muted. (Simulated)");
}

function updateClock() {
  document.getElementById("clock").textContent = new Date().toLocaleTimeString();
}

function renderParticipants() {
  const list = document.getElementById("participantList");
  list.innerHTML = "";

  // Add participant count header
  const countHeader = document.createElement("div");
  countHeader.style.cssText = `
    padding: 10px;
    background: #f0f0f0;
    border-radius: 8px;
    margin-bottom: 10px;
    font-weight: 600;
    text-align: center;
  `;
  countHeader.textContent = `Participants: ${participants.length}`;
  list.appendChild(countHeader);

  participants.forEach(p => {
    const initials = p.name.split(" ").map(n => n[0]).join("").toUpperCase();
    const item = document.createElement("li");
    item.className = "participant-item";
    item.innerHTML = `
      <div class="participant-avatar">${initials}</div>
      <div style="flex: 1;">
        <div style="font-weight: 600;">
          ${p.name}${p.isCurrentUser ? ' (You)' : ''}
        </div>
        <div style="font-size: 0.85rem; color: gray;">
          ${p.mic ? "🎤" : "🔇"} ${p.cam ? "📷" : "🚫"}
        </div>
      </div>
    `;
    list.appendChild(item);
  });
}

setInterval(updateClock, 1000);
updateClock();

const notesArea = document.getElementById("notesArea");
notesArea.value = sessionStorage.getItem("conferenceNotes") || "";
notesArea.addEventListener("input", () => {
  sessionStorage.setItem("conferenceNotes", notesArea.value);
});

function sendMessage() {
  const input = document.getElementById("chatInput");
  const msg = input.value.trim();
  if (msg) {
    const chatMessages = document.getElementById("chatMessages");
    const messageEl = document.createElement("div");
    messageEl.className = "chat-message self";
    messageEl.textContent = msg;
    chatMessages.appendChild(messageEl);
    input.value = "";
    setTimeout(() => {
      chatMessages.scrollTop = chatMessages.scrollHeight;
    }, 50);
  }
}

// =============== SHARE LINK FUNCTIONS ===============

function getConferenceCode() {
  const urlParams = new URLSearchParams(window.location.search);
  let code = urlParams.get('code');
  
  if (!code) {
    code = sessionStorage.getItem('conferenceCode');
    if (!code) {
      code = Math.random().toString(36).substring(2, 8).toUpperCase();
      sessionStorage.setItem('conferenceCode', code);
    }
  } else {
    sessionStorage.setItem('conferenceCode', code);
  }
  
  return code;
}

function showShareLink() {
  const code = getConferenceCode();
  const baseUrl = window.location.origin + window.location.pathname.replace('conference.html', '');
  const shareableLink = `${baseUrl}join.html?code=${code}`;
  
  document.getElementById('conferenceCode').textContent = code;
  document.getElementById('codeOnly').textContent = code;
  document.getElementById('shareableLink').value = shareableLink;
  document.getElementById('shareLinkModal').style.display = 'flex';
}

function copyLink() {
  const linkInput = document.getElementById('shareableLink');
  linkInput.select();
  linkInput.setSelectionRange(0, 99999);
  
  try {
    document.execCommand('copy');
    const copyBtn = document.getElementById('copyBtn');
    copyBtn.textContent = '✓ Copied!';
    copyBtn.classList.add('copied');
    
    setTimeout(() => {
      copyBtn.textContent = 'Copy Link';
      copyBtn.classList.remove('copied');
    }, 2000);
  } catch (err) {
    alert('Failed to copy. Please copy manually.');
  }
}

function closeShareModal() {
  document.getElementById('shareLinkModal').style.display = 'none';
}

// =============== INITIALIZATION ===============

window.onload = () => {
  updateClock();
  setInterval(updateClock, 1000);
  
  // Initialize with current user
  initializeUser();
  
  getConferenceCode();
  
  // Record meeting start time
  startTime = Date.now();
  sessionStorage.setItem('meetingStartTime', startTime.toString());
  
  // Check meeting status periodically
  setInterval(checkMeetingStatus, 5000);
  
  const modal = document.getElementById('shareLinkModal');
  if (modal) {
    modal.addEventListener('click', (e) => {
      if (e.target.id === 'shareLinkModal') {
        closeShareModal();
      }
    });
  }
  
  // Simulate participants joining over time (for demo purposes)
  // In real app, this would come from WebSocket/server
  setTimeout(() => addParticipant("Maria Garcia"), 3000);
  setTimeout(() => addParticipant("Juan Dela Cruz"), 7000);
  setTimeout(() => addParticipant("Sofia Rodriguez"), 12000);
};

document.getElementById("chatInput").addEventListener("keypress", function (e) {
  if (e.key === "Enter") sendMessage();
});