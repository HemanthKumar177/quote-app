import { useEffect, useState } from 'react';

export default function App() {
  const [quotes, setQuotes] = useState([]);
  const [text, setText] = useState('');
  const [author, setAuthor] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  // Load the quotes once when the page opens.
  useEffect(() => {
    fetch('/api/quotes')
      .then((response) => {
        if (!response.ok) {
          throw new Error(`the API returned HTTP ${response.status}`);
        }
        return response.json();
      })
      .then((data) => setQuotes(data))
      .catch((problem) => setError(`Could not load quotes: ${problem.message}.`))
      .finally(() => setLoading(false));
  }, []);

  async function addQuote(event) {
    event.preventDefault();
    if (text.trim() === '' || author.trim() === '') {
      setError('Enter both the quote and the author.');
      return;
    }
    const response = await fetch('/api/quotes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, author }),
    });
    if (!response.ok) {
      setError(`Could not save the quote (HTTP ${response.status}).`);
      return;
    }
    const saved = await response.json();
    setQuotes((current) => [...current, saved]);
    setText('');
    setAuthor('');
    setError('');
  }

  return (
    <main>
      <h1>quote-app</h1>
      <form onSubmit={addQuote}>
        <label>
          Quote
          <input value={text} onChange={(event) => setText(event.target.value)} />
        </label>
        <label>
          Author
          <input value={author} onChange={(event) => setAuthor(event.target.value)} />
        </label>
        <button type="submit">Add quote</button>
      </form>
      {error && <p role="alert">{error}</p>}
      {loading && <p>Loading quotes...</p>}
      <ul>
        {quotes.map((quote) => (
          <li key={quote.id}>
            <blockquote>{quote.text}</blockquote>
            <p>{quote.author}</p>
          </li>
        ))}
      </ul>
    </main>
  );
}
