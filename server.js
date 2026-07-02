const express = require('express');
const path = require('path');
const app = express();
const PORT = 3000;

app.use(express.json());
app.use(express.static(__dirname));

// --- IN-MEMORY DATABASE ---
let users = {
    1: { id: 1, username: 'alice', bio: 'Coding enthusiast 💻', following: [2] },
    2: { id: 2, username: 'bob', bio: 'Coffee & Pixels ☕', following: [] }
};

let posts = [
    {
        id: 1,
        userId: 2,
        username: 'bob',
        content: 'Hello World! This is my first post on this awesome new platform.',
        likes: [1], // User IDs who liked this post
        comments: [{ id: 1, username: 'alice', text: 'Welcome Bob!' }]
    }
];

// Current logged-in mock user context
const CURRENT_USER_ID = 1; 

// --- API ENDPOINTS ---

// 1. Get Feed (All posts with current user's interaction state)
app.get('/api/posts', (req, res) => {
    const formattedPosts = posts.map(post => ({
        ...post,
        likedByMe: post.likes.includes(CURRENT_USER_ID)
    }));
    res.json(formattedPosts);
});

// 2. Create Post
app.post('/api/posts', (req, res) => {
    const { content } = req.body;
    if (!content) return res.status(400).json({ error: 'Content is required' });

    const newPost = {
        id: posts.length + 1,
        userId: CURRENT_USER_ID,
        username: users[CURRENT_USER_ID].username,
        content,
        likes: [],
        comments: []
    };
    posts.unshift(newPost); // Add to the top of the feed
    res.status(201).json(newPost);
});

// 3. Like / Unlike Post
app.post('/api/posts/:id/like', (req, res) => {
    const postId = parseInt(req.params.id);
    const post = posts.find(p => p.id === postId);
    if (!post) return res.status(404).json({ error: 'Post not found' });

    const likeIndex = post.likes.indexOf(CURRENT_USER_ID);
    if (likeIndex > -1) {
        post.likes.splice(likeIndex, 1); // Unlike
    } else {
        post.likes.push(CURRENT_USER_ID); // Like
    }
    res.json({ likesCount: post.likes.length, likedByMe: !likeIndex > -1 });
});

// 4. Add Comment
app.post('/api/posts/:id/comment', (req, res) => {
    const postId = parseInt(req.params.id);
    const { text } = req.body;
    const post = posts.find(p => p.id === postId);
    if (!post) return res.status(404).json({ error: 'Post not found' });
    if (!text) return res.status(400).json({ error: 'Comment text is required' });

    const newComment = {
        id: post.comments.length + 1,
        username: users[CURRENT_USER_ID].username,
        text
    };
    post.comments.push(newComment);
    res.status(201).json(newComment);
});

// 5. Get User Profile Data
app.get('/api/users/:id', (req, res) => {
    const userId = parseInt(req.params.id);
    const user = users[userId];
    if (!user) return res.status(404).json({ error: 'User not found' });

    const userPosts = posts.filter(p => p.userId === userId);
    const isFollowing = users[CURRENT_USER_ID].following.includes(userId);

    res.json({
        id: user.id,
        username: user.username,
        bio: user.bio,
        followingCount: user.following.length,
        isFollowing,
        posts: userPosts
    });
});

// 6. Follow / Unfollow User
app.post('/api/users/:id/follow', (req, res) => {
    const targetId = parseInt(req.params.id);
    if (targetId === CURRENT_USER_ID) return res.status(400).json({ error: "You can't follow yourself" });

    const currentUser = users[CURRENT_USER_ID];
    const followIndex = currentUser.following.indexOf(targetId);

    if (followIndex > -1) {
        currentUser.following.splice(followIndex, 1); // Unfollow
    } else {
        currentUser.following.push(targetId); // Follow
    }
    res.json({ isFollowing: currentUser.following.includes(targetId) });
});

// Fallback to HTML UI
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));