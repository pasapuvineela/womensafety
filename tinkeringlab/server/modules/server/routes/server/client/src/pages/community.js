import React, { useEffect, useState } from 'react';
import API from '../api';
import PostCard from '../components/PostCard';

export default function Community() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [anonymous, setAnonymous] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);

  async function fetchPosts(p = 1) {
    setLoading(true);
    try {
      const res = await API.get('/community/posts', { params: { page: p, limit: 30 } });
      setPosts(res.data.posts || []);
      setPage(res.data.page || 1);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchPosts();
  }, []);

  async function submitPost(e) {
    e.preventDefault();
    setError('');
    if (!title || !content) {
      setError('Title and content are required');
      return;
    }
    try {
      await API.post('/community/posts', { title, content, anonymous });
      setTitle('');
      setContent('');
      setAnonymous(true);
      await fetchPosts(1);
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || 'Failed to create post');
    }
  }

  // optimistic local update helper (refresh after actions)
  async function refresh() {
    await fetchPosts(page);
  }

  return (
    <main className="container">
      <h2>Community Forum</h2>

      <section className="auth">
        <h3>Create a post</h3>
        <form onSubmit={submitPost}>
          <input value={title} onChange={e => setTitle(e.target.value)} placeholder="Title" />
          <textarea value={content} onChange={e => setContent(e.target.value)} placeholder="Share your experience, ask for help..." />
          <label>
            <input type="checkbox" checked={anonymous} onChange={e => setAnonymous(e.target.checked)} />
            Post anonymously
          </label>
          {error && <div className="error">{error}</div>}
          <div style={{ marginTop: 10 }}>
            <button className="primary" type="submit">Post</button>
          </div>
        </form>
      </section>

      <section style={{ marginTop: 22 }}>
        <h3>Recent posts</h3>
        {loading && <p className="muted">Loading posts...</p>}
        {!loading && posts.length === 0 && <p className="muted">No posts yet</p>}
        <div className="card-list">
          {posts.map(p => (
            <PostCard key={p._id} post={p} onAction={refresh} />
          ))}
        </div>
      </section>
    </main>
  );
}