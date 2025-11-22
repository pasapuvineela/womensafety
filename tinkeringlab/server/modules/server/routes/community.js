const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const CommunityPost = require('../models/CommunityPost');
const User = require('../models/User');

// GET /api/community/posts?limit=20&page=1
router.get('/posts', async (req, res) => {
  try {
    const limit = Math.min(parseInt(req.query.limit || '20', 10), 100);
    const page = Math.max(parseInt(req.query.page || '1', 10), 1);
    const skip = (page - 1) * limit;

    const posts = await CommunityPost.find()
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('user', 'name email');

    res.json({ posts, page, limit });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET single post
router.get('/posts/:id', async (req, res) => {
  try {
    const post = await CommunityPost.findById(req.params.id).populate('user', 'name email');
    if (!post) return res.status(404).json({ message: 'Post not found' });
    res.json(post);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Create post (must be logged in)
router.post('/posts', auth, async (req, res) => {
  try {
    const { title, content, anonymous } = req.body;
    if (!title || !content) return res.status(400).json({ message: 'Missing fields' });

    const post = new CommunityPost({
      title,
      content,
      anonymous: !!anonymous,
      user: req.user._id
    });
    await post.save();
    const populated = await post.populate('user', 'name email');
    res.json(populated);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update post (owner only)
router.put('/posts/:id', auth, async (req, res) => {
  try {
    const post = await CommunityPost.findById(req.params.id);
    if (!post) return res.status(404).json({ message: 'Post not found' });
    if (!post.user.equals(req.user._id)) return res.status(403).json({ message: 'Forbidden' });

    const { title, content, anonymous } = req.body;
    if (title) post.title = title;
    if (content) post.content = content;
    if (typeof anonymous === 'boolean') post.anonymous = anonymous;
    await post.save();
    res.json(post);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Delete post (owner only)
router.delete('/posts/:id', auth, async (req, res) => {
  try {
    const post = await CommunityPost.findById(req.params.id);
    if (!post) return res.status(404).json({ message: 'Post not found' });
    if (!post.user.equals(req.user._id)) return res.status(403).json({ message: 'Forbidden' });

    await post.deleteOne();
    res.json({ message: 'Post deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Add a comment to a post
router.post('/posts/:id/comments', auth, async (req, res) => {
  try {
    const { content, anonymous } = req.body;
    if (!content) return res.status(400).json({ message: 'Content required' });

    const post = await CommunityPost.findById(req.params.id);
    if (!post) return res.status(404).json({ message: 'Post not found' });

    const comment = {
      user: req.user._id,
      content,
      anonymous: !!anonymous
    };
    post.comments.push(comment);
    await post.save();

    // return the newly added comment (last in array)
    const added = post.comments[post.comments.length - 1];
    res.json(added);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Delete a comment (comment owner or post owner can delete)
router.delete('/posts/:postId/comments/:commentId', auth, async (req, res) => {
  try {
    const { postId, commentId } = req.params;
    const post = await CommunityPost.findById(postId);
    if (!post) return res.status(404).json({ message: 'Post not found' });

    const comment = post.comments.id(commentId);
    if (!comment) return res.status(404).json({ message: 'Comment not found' });

    const isCommentOwner = comment.user && comment.user.equals(req.user._id);
    const isPostOwner = post.user && post.user.equals(req.user._id);

    if (!isCommentOwner && !isPostOwner) return res.status(403).json({ message: 'Forbidden' });

    comment.remove();
    await post.save();
    res.json({ message: 'Comment deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Like/unlike a post (toggle)
router.post('/posts/:id/like', auth, async (req, res) => {
  try {
    const post = await CommunityPost.findById(req.params.id);
    if (!post) return res.status(404).json({ message: 'Post not found' });

    const idx = post.likes.findIndex(id => id.equals(req.user._id));
    if (idx >= 0) {
      post.likes.splice(idx, 1);
    } else {
      post.likes.push(req.user._id);
    }
    await post.save();
    res.json({ likesCount: post.likes.length, liked: idx < 0 });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Flag a post for moderation
router.post('/posts/:id/flag', auth, async (req, res) => {
  try {
    const { reason } = req.body;
    const post = await CommunityPost.findById(req.params.id);
    if (!post) return res.status(404).json({ message: 'Post not found' });

    post.flags.push({ user: req.user._id, reason: reason || '' });
    await post.save();
    res.json({ message: 'Post flagged for review' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;