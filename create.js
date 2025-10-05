let mediaStream = null;
    let hasCode = false;

    async function requestMediaAccess() {
      const video = document.getElementById('videoPreview');
      const errorMsg = document.getElementById('errorMsg');
      const statusBadge = document.getElementById('statusBadge');

      try {
        mediaStream = await navigator.mediaDevices.getUserMedia({ 
          video: { width: 1280, height: 720 }, 
          audio: true 
        });
        video.srcObject = mediaStream;
        statusBadge.classList.add('active');
        errorMsg.classList.remove('active');
      } catch (err) {
        console.error(err);
        errorMsg.textContent = '⚠️ Camera and microphone access required to create a meeting.';
        errorMsg.classList.add('active');
      }
    }

    function generateMeetingCode(length = 6) {
      const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
      let result = '';
      for (let i = 0; i < length; i++) {
        result += chars.charAt(Math.floor(Math.random() * chars.length));
      }

      const codeDisplay = document.getElementById('meetingCode');
      codeDisplay.textContent = result;
      codeDisplay.classList.remove('empty');
      
      const codeSection = document.getElementById('codeSection');
      codeSection.classList.add('has-code');

      sessionStorage.setItem('conferenceCode', result);
      hasCode = true;

      const baseUrl = window.location.origin + window.location.pathname.replace('create-meeting.html', '');
      const meetingURL = `${baseUrl}confe.html?code=${encodeURIComponent(result)}`;
      
      const linkInput = document.getElementById('meetingLink');
      linkInput.value = meetingURL;
      
      const linkContainer = document.getElementById('linkContainer');
      linkContainer.classList.add('active');

      document.getElementById('joinBtn').disabled = false;
    }

    function copyLink() {
      const linkInput = document.getElementById('meetingLink');
      const copyBtn = document.getElementById('copyBtn');
      
      linkInput.select();
      linkInput.setSelectionRange(0, 99999);
      
      try {
        document.execCommand('copy');
        copyBtn.textContent = '✓ Copied';
        copyBtn.classList.add('copied');
        
        setTimeout(() => {
          copyBtn.textContent = 'Copy';
          copyBtn.classList.remove('copied');
        }, 2000);
      } catch (err) {
        alert('Failed to copy. Please copy manually.');
      }
    }

    function goToConference() {
      const errorMsg = document.getElementById('errorMsg');
      const code = document.getElementById('meetingCode').textContent;

      if (!mediaStream) {
        errorMsg.textContent = '⚠️ Please allow camera and microphone access before proceeding.';
        errorMsg.classList.add('active');
        return;
      }

      if (!hasCode || !code || code.trim() === '') {
        errorMsg.textContent = '⚠️ Please generate a meeting code first.';
        errorMsg.classList.add('active');
        return;
      }

      window.location.href = `confe.html?code=${encodeURIComponent(code)}`;
    }

    window.onload = requestMediaAccess;