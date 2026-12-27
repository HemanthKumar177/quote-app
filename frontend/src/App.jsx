import { useEffect, useState } from 'react';

// Every request goes to /api on the same origin.
async function apiRequest(path, options = {}) {
  const response = await fetch(`/api${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json' },
  });
  if (response.status === 204) {
    return null;
  }
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(body.error ?? `HTTP ${response.status}`);
  }
  return body;
}

export default function App() {
  const [quotes, setQuotes] = useState([]);
  const [text, setText] = useState('');
  const [author, setAuthor] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editText, setEditText] = useState('');
  const [editAuthor, setEditAuthor] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  // Read all quotes.
  useEffect(() => {
    apiRequest('/quotes')
      .then((data) => setQuotes(data))
      .catch((problem) => setError(`Could not load quotes: ${problem.message}.`))
      .finally(() => setLoading(false));
  }, []);

  // Create.
  async function addQuote(event) {
    event.preventDefault();
    if (text.trim() === '' || author.trim() === '') {
      setError('Enter both the quote and the author.');
      return;
    }
    try {
      const saved = await apiRequest('/quotes', {
        method: 'POST',
        body: JSON.stringify({ text, author }),
      });
      setQuotes((current) => [...current, saved]);
      setText('');
      setAuthor('');
      setError('');
    } catch (problem) {
      setError(`Could not save the quote: ${problem.message}.`);
    }
  }

  function startEdit(quote) {
    setEditingId(quote.id);
    setEditText(quote.text);
    setEditAuthor(quote.author);
  }

  // Update.
  async function saveEdit(id) {
    try {
      const updated = await apiRequest(`/quotes/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ text: editText, author: editAuthor }),
      });
      setQuotes((current) => current.map((quote) => (quote.id === id ? updated : quote)));
      setEditingId(null);
      setError('');
    } catch (problem) {
      setError(`Could not update the quote: ${problem.message}.`);
    }
  }

  // Delete.
  async function deleteQuote(id) {
    try {
      await apiRequest(`/quotes/${id}`, { method: 'DELETE' });
      setQuotes((current) => current.filter((quote) => quote.id !== id));
      setError('');
    } catch (problem) {
      setError(`Could not delete the quote: ${problem.message}.`);
    }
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
            {editingId === quote.id ? (
              <div>
                <label>
                  Quote
                  <input value={editText} onChange={(event) => setEditText(event.target.value)} />
                </label>
                <label>
                  Author
                  <input value={editAuthor} onChange={(event) => setEditAuthor(event.target.value)} />
                </label>
                <button type="button" onClick={() => saveEdit(quote.id)}>Save</button>{' '}
                <button type="button" onClick={() => setEditingId(null)}>Cancel</button>
              </div>
            ) : (
              <div>
                <blockquote>{quote.text}</blockquote>
                <p>{quote.author}</p>
                <button type="button" onClick={() => startEdit(quote)}>Edit</button>{' '}
                <button type="button" onClick={() => deleteQuote(quote.id)}>Delete</button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </main>
  );
}
