const username = localStorage.getItem('username') || 'User';
document.getElementById('usernameDisplay').textContent = username;

document.getElementById('joinMeetingBtn').onclick = () => {
  alert('Redirecting to Join Meeting page...');
  window.location.href = 'join.html';
};

document.getElementById('createMeetingBtn').onclick = () => {
  alert('Redirecting to Create Meeting page...');
  window.location.href = 'create.html';
};

document.getElementById('scheduleMeetingBtn').onclick = () => {
  alert('Redirecting to Schedule Meeting page...');
  window.location.href = 'sched.html';
};
