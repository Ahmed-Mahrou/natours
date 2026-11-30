/*eslint-disable*/
const btn = document.querySelector('.out');
btn.addEventListener('click', async function () {
  try {
    const res = await axios.get('http://localhost:3000/api/v1/users/logout');
    if (res.data.status === 'success') {
      alert('logout successfuly');
      window.location.reload();
    }
  } catch (err) {
    alert(err.response.data.message);
  }
});
