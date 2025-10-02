import React, { useState, useEffect } from 'react';

interface Book {
  id: number;
  title: string;
  authors: Array<{ name: string }>;
  subjects: string[];
  download_count: number;
  formats: { [key: string]: string };
  languages: string[];
}

const LibrarySection: React.FC = () => {
  const [books, setBooks] = useState<Book[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [selectedBook, setSelectedBook] = useState<Book | null>(null);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    loadRecommendedBooks();
  }, []);

  const loadRecommendedBooks = async () => {
    setLoading(true);
    setError('');
    
    try {
      // Load popular books from Project Gutenberg
      const response = await fetch('https://gutendex.com/books/?sort=download_count&page_size=8');
      if (!response.ok) {
        throw new Error('Failed to fetch books');
      }
      
      const data = await response.json();
      setBooks(data.results || []);
    } catch (error: any) {
      console.error('Error loading books:', error);
      setError('Failed to load library books. Please try again later.');
    } finally {
      setLoading(false);
    }
  };

  const searchBooks = async () => {
    if (!searchTerm.trim()) {
      loadRecommendedBooks();
      return;
    }

    setLoading(true);
    setError('');
    
    try {
      const response = await fetch(
        `https://gutendex.com/books/?search=${encodeURIComponent(searchTerm)}&page_size=12`
      );
      if (!response.ok) {
        throw new Error('Search failed');
      }
      
      const data = await response.json();
      setBooks(data.results || []);
      
      if (data.results.length === 0) {
        setError('No books found for your search. Try different keywords.');
      }
    } catch (error: any) {
      console.error('Error searching books:', error);
      setError('Search failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const fetchChemistryBooks = async () => {
    setLoading(true);
    setError('');
    
    try {
      const response = await fetch('https://gutendex.com/books/?search=chemistry&page_size=12');
      if (!response.ok) {
        throw new Error('Failed to fetch chemistry books');
      }
      
      const data = await response.json();
      setBooks(data.results || []);
      
      if (data.results.length === 0) {
        setError('No chemistry books found. Try another search.');
      }
    } catch (error: any) {
      console.error('Error loading chemistry books:', error);
      setError('Failed to load chemistry books. Please try again later.');
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      searchBooks();
    }
  };

  const openBookModal = (book: Book) => {
    setSelectedBook(book);
    setShowModal(true);
  };

  const closeBookModal = () => {
    setSelectedBook(null);
    setShowModal(false);
  };

  const getBookCoverUrl = (book: Book): string => {
    // Try to get cover image from formats
    const coverUrl = book.formats['image/jpeg'] || book.formats['image/png'];
    if (coverUrl) {
      return coverUrl;
    }
    
    // Fallback to a placeholder with book title
    return `https://via.placeholder.com/200x300/4f46e5/ffffff?text=${encodeURIComponent(
      book.title.slice(0, 20) + (book.title.length > 20 ? '...' : '')
    )}`;
  };

  const getDownloadUrl = (book: Book): string => {
    // Prefer HTML format, then plain text, then any available format
    return (
      book.formats['text/html'] ||
      book.formats['text/plain; charset=utf-8'] ||
      book.formats['text/plain'] ||
      Object.values(book.formats)[0] ||
      '#'
    );
  };

  const renderBookModal = () => {
    if (!selectedBook) return null;

    return (
      <div className="modal-overlay" onClick={closeBookModal}>
        <div className="modal-content book-modal" onClick={e => e.stopPropagation()}>
          <div className="modal-header">
            <h3>{selectedBook.title}</h3>
            <button onClick={closeBookModal}>&times;</button>
          </div>
          
          <div className="book-modal-body">
            <div className="book-cover">
              <img src={getBookCoverUrl(selectedBook)} alt={selectedBook.title} />
            </div>
            
            <div className="book-details">
              <div className="detail-section">
                <h4>Authors</h4>
                <p>
                  {selectedBook.authors.length > 0
                    ? selectedBook.authors.map(author => author.name).join(', ')
                    : 'Unknown'
                  }
                </p>
              </div>
              
              <div className="detail-section">
                <h4>Subjects</h4>
                <div className="subjects-list">
                  {selectedBook.subjects.slice(0, 5).map((subject, index) => (
                    <span key={index} className="subject-tag">
                      {subject}
                    </span>
                  ))}
                </div>
              </div>
              
              <div className="detail-section">
                <h4>Languages</h4>
                <p>{selectedBook.languages.join(', ')}</p>
              </div>
              
              <div className="detail-section">
                <h4>Downloads</h4>
                <p>{selectedBook.download_count.toLocaleString()} times</p>
              </div>
              
              <div className="book-actions">
                <a 
                  href={getDownloadUrl(selectedBook)} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="btn primary"
                >
                  Read Online
                </a>
                
                {selectedBook.formats['application/epub+zip'] && (
                  <a 
                    href={selectedBook.formats['application/epub+zip']} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="btn secondary"
                  >
                    Download EPUB
                  </a>
                )}
                
                {selectedBook.formats['application/pdf'] && (
                  <a 
                    href={selectedBook.formats['application/pdf']} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="btn secondary"
                  >
                    Download PDF
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="library-section">
      <div className="library-header">
        <h3>📚 Student Library</h3>
        <p>Access thousands of free books from Project Gutenberg</p>
      </div>

      <div className="search-section">
        <div className="search-bar">
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Search for books, authors, or subjects..."
            className="search-input"
          />
          <button onClick={searchBooks} className="search-button" disabled={loading}>
            {loading ? '🔍' : 'Search'}
          </button>
        </div>
        
        <div className="search-actions">
          <button onClick={loadRecommendedBooks} className="btn secondary small">
            Show Popular Books
          </button>
          <button onClick={() => {
            setSearchTerm('chemistry');
            fetchChemistryBooks();
          }} className="btn secondary small">
            Chemistry Books
          </button>
        </div>
      </div>

      {error && (
        <div className="error-message">
          {error}
        </div>
      )}

      {loading && (
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>Loading books...</p>
        </div>
      )}

      <div className="books-grid">
        {books.map(book => (
          <div key={book.id} className="book-card" onClick={() => openBookModal(book)}>
            <div className="book-cover">
              <img src={getBookCoverUrl(book)} alt={book.title} />
            </div>
            
            <div className="book-info">
              <h4 className="book-title">
                {book.title.length > 50 ? book.title.slice(0, 50) + '...' : book.title}
              </h4>
              
              <p className="book-author">
                {book.authors.length > 0
                  ? book.authors[0].name
                  : 'Unknown Author'
                }
              </p>
              
              <div className="book-stats">
                <span className="download-count">
                  📥 {book.download_count.toLocaleString()}
                </span>
                <span className="language">
                  🌐 {book.languages[0] || 'en'}
                </span>
              </div>
              
              <div className="book-subjects">
                {book.subjects.slice(0, 2).map((subject, index) => (
                  <span key={index} className="subject-badge">
                    {subject.length > 20 ? subject.slice(0, 20) + '...' : subject}
                  </span>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>

      {books.length === 0 && !loading && !error && (
        <div className="empty-state">
          <h4>📖 Welcome to the Library!</h4>
          <p>Search for books or browse our recommended collection.</p>
        </div>
      )}

      {showModal && renderBookModal()}
    </div>
  );
};

export default LibrarySection;