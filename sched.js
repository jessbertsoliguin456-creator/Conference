document.getElementById('conferenceForm').addEventListener('submit', function(e) {
      e.preventDefault();
      
      // Simple validation
      let isValid = true;
      const title = document.getElementById('title').value.trim();
      const name = document.getElementById('name').value.trim();
      const email = document.getElementById('email').value.trim();

      if (!title) {
        document.getElementById('titleError').classList.add('active');
        isValid = false;
      } else {
        document.getElementById('titleError').classList.remove('active');
      }

      if (!name) {
        document.getElementById('nameError').classList.add('active');
        isValid = false;
      } else {
        document.getElementById('nameError').classList.remove('active');
      }

      if (!email || !email.includes('@')) {
        document.getElementById('emailError').classList.add('active');
        isValid = false;
      } else {
        document.getElementById('emailError').classList.remove('active');
      }

      if (isValid) {
        document.getElementById('successMsg').classList.add('active');
        this.reset();
        
        setTimeout(() => {
          document.getElementById('successMsg').classList.remove('active');
        }, 3000);
      }
    });