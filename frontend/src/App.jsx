import { useState } from 'react';

const starterQuotes = [
  { id: 1, text: 'Small steps still move the project forward.', author: 'Team' },
];

export default function App() {
  const [quotes, setQuotes] = useState(starterQuotes);
  const [text, setText] = useState('');
  const [author, setAuthor] = useState('');
  const [error, setError] = useState('');

  function addQuote(event) {
    event.preventDefault();
    if (text.trim() === '' || author.trim() === '') {
      setError('Enter both the quote and the author.');
      return;
    }
    setQuotes([...quotes, { id: Date.now(), text: text.trim(), author: author.trim() }]);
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
