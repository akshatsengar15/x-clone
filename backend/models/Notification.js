const { Schema, model } = require('mongoose');

const userRef = { type: Schema.Types.ObjectId, ref: 'User', required: true };

module.exports = model('Notification', new Schema({
  user: userRef, // jisko notification milega
  from: userRef, // jisne action kiya
  type: { type: String, enum: ['like', 'repost', 'follow', 'reply', 'mention'], required: true },
  post: { type: Schema.Types.ObjectId, ref: 'Post', default: null },
}, { timestamps: true }));
