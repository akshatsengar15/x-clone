const { Schema, model } = require('mongoose');

const userRef = { type: Schema.Types.ObjectId, ref: 'User' };
const postRef = { type: Schema.Types.ObjectId, ref: 'Post', default: null };

module.exports = model('Post', new Schema({
  author: { ...userRef, required: true },
  text: { type: String, required: true, maxlength: 280 },
  parentPostId: postRef, // reply ho to parent post ki id
  repostOf: postRef,
  likes: [userRef],
  reposts: [userRef],
  bookmarks: [userRef],
  hashtags: [String],
  mentions: [String],
  views: { type: Number, default: 0 },
}, { timestamps: true }));
