/*eslint-disable*/
const stripe = Stripe(
  'pk_test_51UgbF873jMPCPWI40kyyYSKAkUqYLlYZ5h3tYWUSeUqNQ2GoSV8ipIeWxkvVJHTP0l96lCekyJMOyfsLSsJmWr4k00YupXzl7Z',
);
document
  .getElementById('book-tour')
  .addEventListener('click', async function (e) {
    //1)get checkout session from an api
    const tourId = e.currentTarget.dataset.tourId;
    const session = await axios.get(
      `/api/v1/booking/checkout-session/${tourId}`,
    );
    console.log(session);

    //2)create a checkout form + charge a credit card
    await stripe.redirectToCheckout({
      sessionId: session.data.session.id,
    });
  });
