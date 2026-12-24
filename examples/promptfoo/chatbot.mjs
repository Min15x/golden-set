// Sends each question to your chatbot and returns its reply.
// Set CHATBOT_URL, and change the request and the reply field to match your own API.
export default class Chatbot {
  id() { return 'my-chatbot'; }
  async callApi(question) {
    const response = await fetch(process.env.CHATBOT_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ message: question }),
    });
    if (!response.ok) return { error: `The chatbot answered with status ${response.status}` };
    const data = await response.json();
    return { output: data.reply };
  }
}
