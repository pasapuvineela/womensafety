import React, { useState } from 'react';
import API from '../api';
import { useNavigate } from 'react-router-dom';

export default function PostCard({ post, onAction }) {
  const [showComments, setShowComments] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [commentAnonymous, setCommentAnonymous] = useState(true);
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  const userId = (() => {
    try {
      const token = localStorage.getItem('token');
      if (!token) return null;
      // we don't decode token here (to keep dependency light); server returns user info where needed
      return null;
    } catch (e) {
      return null;
    }
  })();

  const authorName = post.anonymous ? 'Anonymous' : (post.user?.name || 'User');

  async function toggleLike() {
    try {
      setBusy(true);
      await API.post(`/community/posts/${post._id}/like`);
      await onAction();
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || 'Like failed');
    } finally {
      setBusy(false);
    }
  }

  async function submitComment(e) {
    e.preventDefault();
    if (!commentText) return;
    try {
      setBusy(true);
      await API.post(`/community/posts/${post._id}/comments`, { content: commentText, anonymous: commentAnonymous });
      setCommentText('');
      setCommentAnonymous(true);
      setShowComments(true);
      await onAction();
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || 'Comment failed');
    } finally {
      setBusy(false);
    }
  }

  async function deletePost() {
    if (!window.confirm('Delete this post?')) return;
    try {
      setBusy(true);
      await API.delete(`/community/posts/${post._id}`);
      await onAction();
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || 'Delete failed');
    } finally {
      setBusy(false);
    }
  }

  async function deleteComment(commentId) {
    if (!window.confirm('Delete this comment?')) return;
    try {
      setBusy(true);
      await API.delete(`/community/posts/${post._id}/comments/${commentId}`);
      await onAction();
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || 'Delete failed');
    } finally {
      setBusy(false);
    }
  }

  async function flagPost() {
    const reason = window.prompt('Reason for flagging (optional):') || '';
    try {
      await API.post(`/community/posts/${post._id}/flag`, { reason });
      alert('Post flagged. Moderators will review it.');
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || 'Flagging failed');
    }
  }

  // determine if current logged-in user is owner (server returns post.user which includes id if not anonymous)
  // we'll attempt to get current user id from /auth/me if needed, but here we rely on server-side checks when deleting.
  // show "Delete" button only when the frontend has user and user's email matches post.user.email (best-effort).
  const currentUserEmail = (() => {
    try {
      const raw = localStorage.getItem('profile'); // optional place to cache user info
      if (!raw) return null;
      const obj = JSON.parse(raw);
      return obj.email;
    } catch (e) {
      return null;
    }
  })();

  const isOwner = currentUserEmail && post.user && (post.user.email === currentUserEmail);

  return (
    <div className="card">
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
        <div>
          <h4 style={{ margin: 0 }}>{post.title}</h4>
          <div className="muted" style={{ fontSize: 12 }}>{authorName} • {new Date(post.createdAt).toLocaleString()}</div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontWeight: 700, color: '#ff5ca8' }}>{post.likes?.length || 0} ❤️</div>
          <div style={{ fontSize: 12 }}><button className="link-btn" onClick={toggleLike} disabled={busy}>Like</button></div>
        </div>
      </div>

      <p style={{ marginTop: 8 }}>{post.content}</p>

      <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
        <button className="link-btn" onClick={() => setShowComments(s => !s)}>
          {showComments ? 'Hide' : `Comments (${post.comments?.length || 0})`}
        </button>
        <button className="link-btn" onClick={flagPost}>Flag</button>
        {isOwner && <button className="link-btn" onClick={deletePost} disabled={busy}>Delete</button>}
      </div>

      {showComments && (
        <div style={{ marginTop: 10 }}>
          <div>
            {post.comments && post.comments.length === 0 && <div className="muted">No comments</div>}
            {post.comments && post.comments.map(c => (
              <div key={c._id} style={{ marginTop: 8, padding: 8, borderRadius: 8, background: '#fafafa' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <div style={{ fontWeight: 700 }}>{c.anonymous ? 'Anonymous' : (c.user?.name || 'User')}</div>
                  <div className="muted" style={{ fontSize: 12 }}>{new Date(c.createdAt).toLocaleString()}</div>
                </div>
                <div style={{ marginTop: 6 }}>{c.content}</div>
                <div style={{ marginTop: 6 }}>
                  <button className="link-btn" onClick={() => deleteComment(c._id)}>Delete</button>
                </div>
              </div>
            ))}
          </div>

          <form onSubmit={submitComment} style={{ marginTop: 10 }}>
            <textarea value={commentText} onChange={e => setCommentText(e.target.value)} placeholder="Write a comment..." />
            <label>
              <input type="checkbox" checked={commentAnonymous} onChange={e => setCommentAnonymous(e.target.checked)} />
              Comment anonymously
            </label>
            <div style={{ marginTop: 6 }}>
              <button className="primary" type="submit" disabled={busy}>Comment</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}