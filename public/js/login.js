/*eslint-disable*/

document
  .querySelector('.form-login')
  .addEventListener('submit', async function (e) {
    e.preventDefault();
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    try {
      const res = await axios.post('http://localhost:3000/api/v1/users/login', {
        email,
        password,
      });
      if (res.data.status === 'success') {
        alert('login successfuly');
        window.setTimeout(() => {
          location.assign('/');
        }, 1500);
      }
    } catch (err) {
      alert(err.response.data.message);
    }
  });
