const { Schema, model } = require('mongoose');

const userRef = { type: Schema.Types.ObjectId, ref: 'User' };

module.exports = model('User', new Schema({
  username: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  salt: { type: String, required: true },
  handle: { type: String, unique: true, sparse: true }, // onboarding se pehle nahi hota
  name: String,
  bio: { type: String, default: '' },
  followers: [userRef],
  following: [userRef],
  onboarded: { type: Boolean, default: false },
  isAI: { type: Boolean, default: false },
}, { timestamps: true }));
