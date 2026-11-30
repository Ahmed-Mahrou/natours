/*eslint-disable*/

document
  .querySelector('.form-user-data')
  .addEventListener('submit', async function (e) {
    e.preventDefault();
    const name = document.getElementById('name').value;
    const email = document.getElementById('email').value;
    try {
      const res = await axios.patch(
        'http://localhost:3000/api/v1/users/updateMe',
        {
          name,
          email,
        },
      );
      if (res.data.status === 'success') {
        alert('updated successfuly');
        location.assign('/me');
      }
    } catch (err) {
      console.log(err.response);
      alert(err.response.data.message);
    }
  });
